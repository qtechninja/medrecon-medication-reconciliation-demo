# MVP Plan: MedRecon — Medication Reconciliation Demo

## Description
A web demo showing a clinician workflow for reviewing patient medication lists, flagging discrepancies, and marking reconciliation status.

## Tech Stack
- **frontend**: React + Vite + Tailwind CSS
- **backend**: Node.js + Express
- **database**: SQLite (better-sqlite3)
- **testing**: Playwright

## Features
1. Patient dashboard — searchable list of patients with reconciliation status badges (Pending / In Progress / Reconciled)
2. Medication list view — side-by-side comparison of home medications vs. current/prescribed medications
3. Discrepancy flagging — one-click flag on any medication row with type selector (omission, duplication, dosage mismatch) and clinician note
4. Reconciliation sign-off — mark session complete, log clinician name + timestamp, lock the record
5. Audit trail panel — chronological log of all changes, flags, and sign-offs per patient

## Pages
- Dashboard
- Patient Profile
- Reconciliation Review
- Discrepancy Log

## API Endpoints
- GET /api/patients
- GET /api/patients/:id
- GET /api/patients/:id/medications
- POST /api/patients/:id/discrepancies
- PATCH /api/patients/:id/discrepancies/:discrepancyId
- POST /api/patients/:id/reconcile
- GET /api/patients/:id/audit

## Data Models
### Patient
Fields: id, name, dob, mrn, reconciliationStatus, assignedClinician, createdAt

### Medication
Fields: id, patientId, name, dose, route, frequency, source, createdAt

### Discrepancy
Fields: id, patientId, medicationId, type, note, resolvedAt, createdAt

### ReconciliationSession
Fields: id, patientId, clinician, status, completedAt, createdAt

### AuditEntry
Fields: id, patientId, action, actor, detail, createdAt
