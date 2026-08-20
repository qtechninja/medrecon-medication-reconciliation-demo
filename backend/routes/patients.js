const express = require('express');
const router = express.Router({ mergeParams: true });

// GET /api/patients
router.get('/', (req, res) => {
  try {
    const db = req.app.locals.db;
    const { search, status } = req.query;
    let query = 'SELECT * FROM patients';
    const params = [];
    const conditions = [];

    if (search) {
      conditions.push("(name LIKE ? OR mrn LIKE ?)");
      params.push(`%${search}%`, `%${search}%`);
    }
    if (status) {
      conditions.push("reconciliation_status = ?");
      params.push(status);
    }
    if (conditions.length) query += ' WHERE ' + conditions.join(' AND ');
    query += ' ORDER BY created_at DESC';

    const patients = db.prepare(query).all(...params);
    res.json({ data: patients });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch patients' });
  }
});

// GET /api/patients/:id
router.get('/:id', (req, res) => {
  try {
    const db = req.app.locals.db;
    const patient = db.prepare('SELECT * FROM patients WHERE id = ?').get(req.params.id);
    if (!patient) return res.status(404).json({ error: 'Patient not found' });
    res.json({ data: patient });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch patient' });
  }
});

// GET /api/patients/:id/medications
router.get('/:id/medications', (req, res) => {
  try {
    const db = req.app.locals.db;
    const patient = db.prepare('SELECT id FROM patients WHERE id = ?').get(req.params.id);
    if (!patient) return res.status(404).json({ error: 'Patient not found' });

    const meds = db.prepare('SELECT * FROM medications WHERE patient_id = ? ORDER BY source, name').all(req.params.id);
    res.json({ data: meds });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch medications' });
  }
});

// GET /api/patients/:id/discrepancies
router.get('/:id/discrepancies', (req, res) => {
  try {
    const db = req.app.locals.db;
    const discrepancies = db.prepare(`
      SELECT d.*, m.name as medication_name, m.dose, m.route, m.frequency, m.source
      FROM discrepancies d
      LEFT JOIN medications m ON d.medication_id = m.id
      WHERE d.patient_id = ?
      ORDER BY d.created_at DESC
    `).all(req.params.id);
    res.json({ data: discrepancies });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch discrepancies' });
  }
});

// POST /api/patients/:id/discrepancies
router.post('/:id/discrepancies', (req, res) => {
  try {
    const db = req.app.locals.db;
    const { medication_id, type, note } = req.body;

    const validTypes = ['omission', 'duplication', 'dosage_mismatch', 'route_mismatch', 'frequency_mismatch'];
    if (!type || !validTypes.includes(type)) {
      return res.status(400).json({ error: `type must be one of: ${validTypes.join(', ')}` });
    }

    const patient = db.prepare('SELECT id, reconciliation_status FROM patients WHERE id = ?').get(req.params.id);
    if (!patient) return res.status(404).json({ error: 'Patient not found' });
    if (patient.reconciliation_status === 'Reconciled') {
      return res.status(400).json({ error: 'Cannot add discrepancies to a reconciled record' });
    }

    const now = new Date().toISOString();
    const result = db.prepare(
      `INSERT INTO discrepancies (patient_id, medication_id, type, note, status, created_at)
       VALUES (?, ?, ?, ?, 'active', ?)`
    ).run(req.params.id, medication_id || null, type, note || null, now);

    // Update patient status to In Progress if still Pending
    if (patient.reconciliation_status === 'Pending') {
      db.prepare("UPDATE patients SET reconciliation_status = 'In Progress' WHERE id = ?").run(req.params.id);
    }

    db.prepare(
      `INSERT INTO audit_entries (patient_id, action, actor, detail, created_at) VALUES (?, 'discrepancy_flagged', ?, ?, ?)`
    ).run(req.params.id, req.body.actor || 'Clinician', `Flagged ${type.replace(/_/g, ' ')}${note ? ': ' + note : ''}`, now);

    const discrepancy = db.prepare('SELECT * FROM discrepancies WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ data: discrepancy });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create discrepancy' });
  }
});

// PATCH /api/patients/:id/discrepancies/:discrepancyId
router.patch('/:id/discrepancies/:discrepancyId', (req, res) => {
  try {
    const db = req.app.locals.db;
    const { status, note, actor } = req.body;

    const disc = db.prepare('SELECT * FROM discrepancies WHERE id = ? AND patient_id = ?').get(req.params.discrepancyId, req.params.id);
    if (!disc) return res.status(404).json({ error: 'Discrepancy not found' });

    const now = new Date().toISOString();
    const newStatus = status || disc.status;
    const resolvedAt = newStatus === 'resolved' ? now : disc.resolved_at;
    const newNote = note !== undefined ? note : disc.note;

    db.prepare(
      `UPDATE discrepancies SET status = ?, note = ?, resolved_at = ? WHERE id = ?`
    ).run(newStatus, newNote, resolvedAt, disc.id);

    if (newStatus === 'resolved' && disc.status !== 'resolved') {
      db.prepare(
        `INSERT INTO audit_entries (patient_id, action, actor, detail, created_at) VALUES (?, 'discrepancy_resolved', ?, ?, ?)`
      ).run(req.params.id, actor || 'Clinician', `Discrepancy #${disc.id} resolved`, now);
    }

    const updated = db.prepare('SELECT * FROM discrepancies WHERE id = ?').get(disc.id);
    res.json({ data: updated });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update discrepancy' });
  }
});

// POST /api/patients/:id/reconcile
router.post('/:id/reconcile', (req, res) => {
  try {
    const db = req.app.locals.db;
    const { clinician } = req.body;
    if (!clinician || !clinician.trim()) {
      return res.status(400).json({ error: 'clinician name is required' });
    }

    const patient = db.prepare('SELECT * FROM patients WHERE id = ?').get(req.params.id);
    if (!patient) return res.status(404).json({ error: 'Patient not found' });
    if (patient.reconciliation_status === 'Reconciled') {
      return res.status(400).json({ error: 'Record already reconciled' });
    }

    const now = new Date().toISOString();
    db.prepare("UPDATE patients SET reconciliation_status = 'Reconciled' WHERE id = ?").run(req.params.id);

    // Upsert session
    const existing = db.prepare("SELECT id FROM reconciliation_sessions WHERE patient_id = ? AND status = 'in_progress'").get(req.params.id);
    if (existing) {
      db.prepare("UPDATE reconciliation_sessions SET status = 'completed', completed_at = ? WHERE id = ?").run(now, existing.id);
    } else {
      db.prepare(
        `INSERT INTO reconciliation_sessions (patient_id, clinician, status, completed_at, created_at) VALUES (?, ?, 'completed', ?, ?)`
      ).run(req.params.id, clinician.trim(), now, now);
    }

    db.prepare(
      `INSERT INTO audit_entries (patient_id, action, actor, detail, created_at) VALUES (?, 'reconciliation_completed', ?, ?, ?)`
    ).run(req.params.id, clinician.trim(), 'Reconciliation signed off and locked', now);

    res.json({ data: { success: true, completedAt: now, clinician: clinician.trim() } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to complete reconciliation' });
  }
});

// GET /api/patients/:id/audit
router.get('/:id/audit', (req, res) => {
  try {
    const db = req.app.locals.db;
    const patient = db.prepare('SELECT id FROM patients WHERE id = ?').get(req.params.id);
    if (!patient) return res.status(404).json({ error: 'Patient not found' });

    const entries = db.prepare(
      'SELECT * FROM audit_entries WHERE patient_id = ? ORDER BY created_at DESC'
    ).all(req.params.id);
    res.json({ data: entries });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch audit trail' });
  }
});

module.exports = router;
