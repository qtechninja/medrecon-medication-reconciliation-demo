function seedDatabase(db) {
  const count = db.prepare('SELECT COUNT(*) as n FROM patients').get().n;
  if (count > 0) return;

  const patients = [
    { name: 'Eleanor Vance', dob: '1948-03-12', mrn: 'MRN-001234', status: 'Pending', clinician: 'Dr. Sarah Kim' },
    { name: 'Marcus Webb', dob: '1962-07-25', mrn: 'MRN-002891', status: 'In Progress', clinician: 'Dr. James Obi' },
    { name: 'Priya Nair', dob: '1955-11-08', mrn: 'MRN-003567', status: 'Reconciled', clinician: 'Dr. Sarah Kim' },
    { name: 'James Thornton', dob: '1971-04-30', mrn: 'MRN-004122', status: 'Pending', clinician: 'Dr. Luis Vera' },
    { name: 'Sofia Reyes', dob: '1980-09-17', mrn: 'MRN-005788', status: 'In Progress', clinician: 'Dr. James Obi' },
    { name: 'Owen Park', dob: '1943-01-22', mrn: 'MRN-006340', status: 'Reconciled', clinician: 'Dr. Luis Vera' },
    { name: 'Linda Chen', dob: '1967-06-05', mrn: 'MRN-007915', status: 'Pending', clinician: 'Dr. Sarah Kim' },
    { name: 'Robert Kline', dob: '1959-12-14', mrn: 'MRN-008463', status: 'In Progress', clinician: 'Dr. James Obi' },
  ];

  const insertPatient = db.prepare(
    `INSERT INTO patients (name, dob, mrn, reconciliation_status, assigned_clinician, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  );

  const insertMed = db.prepare(
    `INSERT INTO medications (patient_id, name, dose, route, frequency, source, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );

  const insertDisc = db.prepare(
    `INSERT INTO discrepancies (patient_id, medication_id, type, note, status, resolved_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );

  const insertSession = db.prepare(
    `INSERT INTO reconciliation_sessions (patient_id, clinician, status, completed_at, created_at)
     VALUES (?, ?, ?, ?, ?)`
  );

  const insertAudit = db.prepare(
    `INSERT INTO audit_entries (patient_id, action, actor, detail, created_at)
     VALUES (?, ?, ?, ?, ?)`
  );

  const seedAll = db.transaction(() => {
    // Patient 1 – Eleanor Vance – Pending
    const p1 = insertPatient.run('Eleanor Vance', '1948-03-12', 'MRN-001234', 'Pending', 'Dr. Sarah Kim', '2026-08-18T08:00:00').lastInsertRowid;
    const p1m1 = insertMed.run(p1, 'Lisinopril', '10 mg', 'PO', 'Daily', 'home', '2026-08-18T08:01:00').lastInsertRowid;
    const p1m2 = insertMed.run(p1, 'Metformin', '1000 mg', 'PO', 'Twice daily', 'home', '2026-08-18T08:01:00').lastInsertRowid;
    const p1m3 = insertMed.run(p1, 'Atorvastatin', '40 mg', 'PO', 'Daily at bedtime', 'home', '2026-08-18T08:01:00').lastInsertRowid;
    const p1m4 = insertMed.run(p1, 'Aspirin', '81 mg', 'PO', 'Daily', 'home', '2026-08-18T08:01:00').lastInsertRowid;
    insertMed.run(p1, 'Lisinopril', '20 mg', 'PO', 'Daily', 'current', '2026-08-18T08:02:00');
    insertMed.run(p1, 'Metformin', '1000 mg', 'PO', 'Twice daily', 'current', '2026-08-18T08:02:00');
    insertMed.run(p1, 'Atorvastatin', '40 mg', 'PO', 'Daily at bedtime', 'current', '2026-08-18T08:02:00');
    insertMed.run(p1, 'Insulin Glargine', '20 units', 'SC', 'Daily at bedtime', 'current', '2026-08-18T08:02:00');
    insertDisc.run(p1, p1m1, 'dosage_mismatch', 'Home dose is 10 mg; current order is 20 mg. Verify with attending.', 'active', null, '2026-08-18T08:05:00');
    insertDisc.run(p1, p1m4, 'omission', 'Aspirin 81 mg taken at home is not on the current med list.', 'active', null, '2026-08-18T08:06:00');
    insertAudit.run(p1, 'patient_admitted', 'System', 'Patient admitted; reconciliation started', '2026-08-18T08:00:00');
    insertAudit.run(p1, 'medications_imported', 'Dr. Sarah Kim', 'Home medication list imported from patient interview', '2026-08-18T08:03:00');
    insertAudit.run(p1, 'discrepancy_flagged', 'Dr. Sarah Kim', 'Dosage mismatch flagged on Lisinopril', '2026-08-18T08:05:00');
    insertAudit.run(p1, 'discrepancy_flagged', 'Dr. Sarah Kim', 'Omission flagged: Aspirin 81 mg missing from current orders', '2026-08-18T08:06:00');

    // Patient 2 – Marcus Webb – In Progress
    const p2 = insertPatient.run('Marcus Webb', '1962-07-25', 'MRN-002891', 'In Progress', 'Dr. James Obi', '2026-08-17T14:00:00').lastInsertRowid;
    const p2m1 = insertMed.run(p2, 'Metoprolol Succinate', '50 mg', 'PO', 'Daily', 'home', '2026-08-17T14:05:00').lastInsertRowid;
    const p2m2 = insertMed.run(p2, 'Amlodipine', '5 mg', 'PO', 'Daily', 'home', '2026-08-17T14:05:00').lastInsertRowid;
    insertMed.run(p2, 'Omeprazole', '20 mg', 'PO', 'Daily before breakfast', 'home', '2026-08-17T14:05:00');
    insertMed.run(p2, 'Warfarin', '5 mg', 'PO', 'Daily', 'home', '2026-08-17T14:05:00');
    insertMed.run(p2, 'Metoprolol Tartrate', '100 mg', 'PO', 'Twice daily', 'current', '2026-08-17T14:10:00');
    insertMed.run(p2, 'Amlodipine', '10 mg', 'PO', 'Daily', 'current', '2026-08-17T14:10:00');
    insertMed.run(p2, 'Omeprazole', '20 mg', 'PO', 'Daily before breakfast', 'current', '2026-08-17T14:10:00');
    insertMed.run(p2, 'Heparin', '5000 units', 'SC', 'Every 8 hours', 'current', '2026-08-17T14:10:00');
    insertDisc.run(p2, p2m1, 'duplication', 'Metoprolol Tartrate (IR) ordered; patient takes Succinate (ER). Different formulations — check therapeutic intent.', 'active', null, '2026-08-17T14:15:00');
    insertDisc.run(p2, p2m2, 'dosage_mismatch', 'Amlodipine home dose 5 mg; current order 10 mg. Confirm with cardiology.', 'active', null, '2026-08-17T14:16:00');
    insertSession.run(p2, 'Dr. James Obi', 'in_progress', null, '2026-08-17T14:30:00');
    insertAudit.run(p2, 'patient_admitted', 'System', 'Patient admitted; reconciliation started', '2026-08-17T14:00:00');
    insertAudit.run(p2, 'reconciliation_started', 'Dr. James Obi', 'Reconciliation session opened', '2026-08-17T14:30:00');
    insertAudit.run(p2, 'discrepancy_flagged', 'Dr. James Obi', 'Duplication flagged: Metoprolol formulation mismatch', '2026-08-17T14:15:00');
    insertAudit.run(p2, 'discrepancy_flagged', 'Dr. James Obi', 'Dosage mismatch flagged: Amlodipine 5 mg vs 10 mg', '2026-08-17T14:16:00');

    // Patient 3 – Priya Nair – Reconciled
    const p3 = insertPatient.run('Priya Nair', '1955-11-08', 'MRN-003567', 'Reconciled', 'Dr. Sarah Kim', '2026-08-15T09:00:00').lastInsertRowid;
    const p3m1 = insertMed.run(p3, 'Levothyroxine', '50 mcg', 'PO', 'Daily on empty stomach', 'home', '2026-08-15T09:05:00').lastInsertRowid;
    insertMed.run(p3, 'Sertraline', '100 mg', 'PO', 'Daily', 'home', '2026-08-15T09:05:00');
    insertMed.run(p3, 'Calcium Carbonate', '500 mg', 'PO', 'Twice daily with meals', 'home', '2026-08-15T09:05:00');
    insertMed.run(p3, 'Levothyroxine', '50 mcg', 'PO', 'Daily on empty stomach', 'current', '2026-08-15T09:10:00');
    insertMed.run(p3, 'Sertraline', '100 mg', 'PO', 'Daily', 'current', '2026-08-15T09:10:00');
    insertMed.run(p3, 'Calcium Carbonate', '500 mg', 'PO', 'Twice daily with meals', 'current', '2026-08-15T09:10:00');
    insertMed.run(p3, 'Ondansetron', '4 mg', 'PO', 'Every 6 hours PRN nausea', 'current', '2026-08-15T09:10:00');
    const d3 = insertDisc.run(p3, p3m1, 'omission', 'Levothyroxine was initially omitted; corrected and added to current orders.', 'resolved', '2026-08-15T11:00:00', '2026-08-15T09:30:00').lastInsertRowid;
    insertSession.run(p3, 'Dr. Sarah Kim', 'completed', '2026-08-15T11:30:00', '2026-08-15T09:20:00');
    insertAudit.run(p3, 'patient_admitted', 'System', 'Patient admitted; reconciliation started', '2026-08-15T09:00:00');
    insertAudit.run(p3, 'reconciliation_started', 'Dr. Sarah Kim', 'Reconciliation session opened', '2026-08-15T09:20:00');
    insertAudit.run(p3, 'discrepancy_flagged', 'Dr. Sarah Kim', 'Omission flagged: Levothyroxine missing from initial orders', '2026-08-15T09:30:00');
    insertAudit.run(p3, 'discrepancy_resolved', 'Dr. Sarah Kim', 'Levothyroxine added to current orders; discrepancy resolved', '2026-08-15T11:00:00');
    insertAudit.run(p3, 'reconciliation_completed', 'Dr. Sarah Kim', 'Reconciliation signed off and locked', '2026-08-15T11:30:00');

    // Patient 4 – James Thornton – Pending
    const p4 = insertPatient.run('James Thornton', '1971-04-30', 'MRN-004122', 'Pending', 'Dr. Luis Vera', '2026-08-20T07:30:00').lastInsertRowid;
    const p4m1 = insertMed.run(p4, 'Losartan', '50 mg', 'PO', 'Daily', 'home', '2026-08-20T07:35:00').lastInsertRowid;
    const p4m2 = insertMed.run(p4, 'Gabapentin', '300 mg', 'PO', 'Three times daily', 'home', '2026-08-20T07:35:00').lastInsertRowid;
    insertMed.run(p4, 'Furosemide', '40 mg', 'PO', 'Daily', 'home', '2026-08-20T07:35:00');
    insertMed.run(p4, 'Losartan', '50 mg', 'PO', 'Daily', 'current', '2026-08-20T07:40:00');
    insertMed.run(p4, 'Furosemide', '80 mg', 'PO', 'Daily', 'current', '2026-08-20T07:40:00');
    insertMed.run(p4, 'Potassium Chloride', '20 mEq', 'PO', 'Daily', 'current', '2026-08-20T07:40:00');
    insertDisc.run(p4, p4m2, 'omission', 'Gabapentin 300 mg TID taken at home is missing from current orders.', 'active', null, '2026-08-20T07:45:00');
    insertAudit.run(p4, 'patient_admitted', 'System', 'Patient admitted; reconciliation started', '2026-08-20T07:30:00');
    insertAudit.run(p4, 'medications_imported', 'Dr. Luis Vera', 'Medication history reviewed with patient', '2026-08-20T07:35:00');
    insertAudit.run(p4, 'discrepancy_flagged', 'Dr. Luis Vera', 'Omission flagged: Gabapentin not in current orders', '2026-08-20T07:45:00');

    // Patient 5 – Sofia Reyes – In Progress
    const p5 = insertPatient.run('Sofia Reyes', '1980-09-17', 'MRN-005788', 'In Progress', 'Dr. James Obi', '2026-08-19T16:00:00').lastInsertRowid;
    const p5m1 = insertMed.run(p5, 'Albuterol', '90 mcg', 'Inhaled', '2 puffs every 4-6 hours PRN', 'home', '2026-08-19T16:05:00').lastInsertRowid;
    const p5m2 = insertMed.run(p5, 'Fluticasone', '100 mcg', 'Inhaled', 'Twice daily', 'home', '2026-08-19T16:05:00').lastInsertRowid;
    insertMed.run(p5, 'Cetirizine', '10 mg', 'PO', 'Daily', 'home', '2026-08-19T16:05:00');
    insertMed.run(p5, 'Albuterol', '2.5 mg', 'Nebulized', 'Every 4 hours', 'current', '2026-08-19T16:10:00');
    insertMed.run(p5, 'Fluticasone', '100 mcg', 'Inhaled', 'Twice daily', 'current', '2026-08-19T16:10:00');
    insertMed.run(p5, 'Ipratropium', '0.5 mg', 'Nebulized', 'Every 6 hours', 'current', '2026-08-19T16:10:00');
    insertMed.run(p5, 'Methylprednisolone', '40 mg', 'IV', 'Every 6 hours', 'current', '2026-08-19T16:10:00');
    insertDisc.run(p5, p5m1, 'route_mismatch', 'Home: Albuterol inhaler 90 mcg. Current: nebulized 2.5 mg. Different delivery — confirm intent for discharge planning.', 'active', null, '2026-08-19T16:20:00');
    insertDisc.run(p5, p5m2, 'frequency_mismatch', 'Cetirizine 10 mg daily taken at home is not on current orders.', 'active', null, '2026-08-19T16:21:00');
    insertSession.run(p5, 'Dr. James Obi', 'in_progress', null, '2026-08-19T16:30:00');
    insertAudit.run(p5, 'patient_admitted', 'System', 'Patient admitted with acute asthma exacerbation', '2026-08-19T16:00:00');
    insertAudit.run(p5, 'reconciliation_started', 'Dr. James Obi', 'Reconciliation session opened', '2026-08-19T16:30:00');
    insertAudit.run(p5, 'discrepancy_flagged', 'Dr. James Obi', 'Route mismatch flagged: Albuterol inhaler vs nebulizer', '2026-08-19T16:20:00');
    insertAudit.run(p5, 'discrepancy_flagged', 'Dr. James Obi', 'Omission flagged: Cetirizine not in current orders', '2026-08-19T16:21:00');

    // Patient 6 – Owen Park – Reconciled
    const p6 = insertPatient.run('Owen Park', '1943-01-22', 'MRN-006340', 'Reconciled', 'Dr. Luis Vera', '2026-08-14T11:00:00').lastInsertRowid;
    const p6m1 = insertMed.run(p6, 'Digoxin', '0.125 mg', 'PO', 'Daily', 'home', '2026-08-14T11:05:00').lastInsertRowid;
    insertMed.run(p6, 'Furosemide', '80 mg', 'PO', 'Daily', 'home', '2026-08-14T11:05:00');
    insertMed.run(p6, 'Carvedilol', '12.5 mg', 'PO', 'Twice daily', 'home', '2026-08-14T11:05:00');
    insertMed.run(p6, 'Spironolactone', '25 mg', 'PO', 'Daily', 'home', '2026-08-14T11:05:00');
    insertMed.run(p6, 'Digoxin', '0.125 mg', 'PO', 'Daily', 'current', '2026-08-14T11:10:00');
    insertMed.run(p6, 'Furosemide', '80 mg', 'IV', 'Twice daily', 'current', '2026-08-14T11:10:00');
    insertMed.run(p6, 'Carvedilol', '12.5 mg', 'PO', 'Twice daily', 'current', '2026-08-14T11:10:00');
    insertMed.run(p6, 'Spironolactone', '25 mg', 'PO', 'Daily', 'current', '2026-08-14T11:10:00');
    const d6 = insertDisc.run(p6, p6m1, 'route_mismatch', 'Furosemide switched from PO to IV for acute decompensation; resolved per attending order.', 'resolved', '2026-08-14T14:00:00', '2026-08-14T11:30:00').lastInsertRowid;
    insertSession.run(p6, 'Dr. Luis Vera', 'completed', '2026-08-14T14:30:00', '2026-08-14T11:20:00');
    insertAudit.run(p6, 'patient_admitted', 'System', 'Patient admitted with decompensated heart failure', '2026-08-14T11:00:00');
    insertAudit.run(p6, 'reconciliation_started', 'Dr. Luis Vera', 'Reconciliation session opened', '2026-08-14T11:20:00');
    insertAudit.run(p6, 'discrepancy_flagged', 'Dr. Luis Vera', 'Route mismatch flagged: Furosemide PO vs IV', '2026-08-14T11:30:00');
    insertAudit.run(p6, 'discrepancy_resolved', 'Dr. Luis Vera', 'IV Furosemide confirmed per attending for acute decompensation', '2026-08-14T14:00:00');
    insertAudit.run(p6, 'reconciliation_completed', 'Dr. Luis Vera', 'Reconciliation signed off and locked', '2026-08-14T14:30:00');

    // Patient 7 – Linda Chen – Pending
    const p7 = insertPatient.run('Linda Chen', '1967-06-05', 'MRN-007915', 'Pending', 'Dr. Sarah Kim', '2026-08-20T06:00:00').lastInsertRowid;
    const p7m1 = insertMed.run(p7, 'Metformin', '500 mg', 'PO', 'Twice daily', 'home', '2026-08-20T06:05:00').lastInsertRowid;
    const p7m2 = insertMed.run(p7, 'Glipizide', '5 mg', 'PO', 'Daily before breakfast', 'home', '2026-08-20T06:05:00').lastInsertRowid;
    insertMed.run(p7, 'Lisinopril', '5 mg', 'PO', 'Daily', 'home', '2026-08-20T06:05:00');
    insertMed.run(p7, 'Metformin', '500 mg', 'PO', 'Twice daily', 'current', '2026-08-20T06:10:00');
    insertMed.run(p7, 'Lisinopril', '5 mg', 'PO', 'Daily', 'current', '2026-08-20T06:10:00');
    insertMed.run(p7, 'Insulin Regular', '10 units', 'SC', 'Three times daily before meals', 'current', '2026-08-20T06:10:00');
    insertDisc.run(p7, p7m2, 'omission', 'Glipizide 5 mg daily held during admission (insulin initiated); verify plan at discharge.', 'active', null, '2026-08-20T06:20:00');
    insertAudit.run(p7, 'patient_admitted', 'System', 'Patient admitted with hyperglycemia', '2026-08-20T06:00:00');
    insertAudit.run(p7, 'medications_imported', 'Dr. Sarah Kim', 'Medication list obtained from patient and pharmacy records', '2026-08-20T06:08:00');
    insertAudit.run(p7, 'discrepancy_flagged', 'Dr. Sarah Kim', 'Omission flagged: Glipizide held; insulin initiated', '2026-08-20T06:20:00');

    // Patient 8 – Robert Kline – In Progress
    const p8 = insertPatient.run('Robert Kline', '1959-12-14', 'MRN-008463', 'In Progress', 'Dr. James Obi', '2026-08-18T20:00:00').lastInsertRowid;
    const p8m1 = insertMed.run(p8, 'Clopidogrel', '75 mg', 'PO', 'Daily', 'home', '2026-08-18T20:05:00').lastInsertRowid;
    const p8m2 = insertMed.run(p8, 'Atorvastatin', '80 mg', 'PO', 'Daily at bedtime', 'home', '2026-08-18T20:05:00').lastInsertRowid;
    insertMed.run(p8, 'Aspirin', '325 mg', 'PO', 'Daily', 'home', '2026-08-18T20:05:00');
    insertMed.run(p8, 'Nitroglycerin', '0.4 mg', 'SL', 'PRN chest pain', 'home', '2026-08-18T20:05:00');
    insertMed.run(p8, 'Clopidogrel', '75 mg', 'PO', 'Daily', 'current', '2026-08-18T20:10:00');
    insertMed.run(p8, 'Aspirin', '325 mg', 'PO', 'Daily', 'current', '2026-08-18T20:10:00');
    insertMed.run(p8, 'Atorvastatin', '40 mg', 'PO', 'Daily at bedtime', 'current', '2026-08-18T20:10:00');
    insertMed.run(p8, 'Heparin', '60 units/kg', 'IV', 'Bolus then infusion', 'current', '2026-08-18T20:10:00');
    insertDisc.run(p8, p8m2, 'dosage_mismatch', 'Atorvastatin home dose 80 mg; current order 40 mg. Patient was on high-intensity statin — review with cardiology.', 'active', null, '2026-08-18T20:20:00');
    insertDisc.run(p8, p8m1, 'omission', 'Nitroglycerin SL PRN from home not included in current orders.', 'active', null, '2026-08-18T20:21:00');
    insertSession.run(p8, 'Dr. James Obi', 'in_progress', null, '2026-08-18T21:00:00');
    insertAudit.run(p8, 'patient_admitted', 'System', 'Patient admitted with NSTEMI', '2026-08-18T20:00:00');
    insertAudit.run(p8, 'reconciliation_started', 'Dr. James Obi', 'Reconciliation session opened', '2026-08-18T21:00:00');
    insertAudit.run(p8, 'discrepancy_flagged', 'Dr. James Obi', 'Dosage mismatch: Atorvastatin 80 mg vs 40 mg', '2026-08-18T20:20:00');
    insertAudit.run(p8, 'discrepancy_flagged', 'Dr. James Obi', 'Omission: Nitroglycerin SL PRN not in current orders', '2026-08-18T20:21:00');
  });

  seedAll();
  console.log('Database seeded with sample data.');
}

module.exports = { seedDatabase };
