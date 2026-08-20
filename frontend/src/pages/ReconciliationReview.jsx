import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Flag, CheckCircle, Lock, AlertTriangle, Pill } from 'lucide-react';
import Layout from '../components/Layout';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import EmptyState from '../components/ui/EmptyState';
import StatusBadge from '../components/ui/StatusBadge';
import Modal from '../components/ui/Modal';
import { useToast } from '../components/ui/Toast';
import { api } from '../lib/api';

const DISCREPANCY_TYPES = [
  { value: 'omission', label: 'Omission', desc: 'Medication missing from current orders' },
  { value: 'duplication', label: 'Duplication', desc: 'Same drug ordered under different names' },
  { value: 'dosage_mismatch', label: 'Dosage Mismatch', desc: 'Different dose than home medication' },
  { value: 'route_mismatch', label: 'Route Mismatch', desc: 'Different administration route' },
  { value: 'frequency_mismatch', label: 'Frequency Mismatch', desc: 'Different dosing frequency' },
];

function formatDateTime(str) {
  if (!str) return '—';
  return new Date(str).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function ReconciliationReview() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [patient, setPatient] = useState(null);
  const [meds, setMeds] = useState([]);
  const [discrepancies, setDiscrepancies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Flag modal
  const [flagModal, setFlagModal] = useState(false);
  const [flagMed, setFlagMed] = useState(null);
  const [flagType, setFlagType] = useState('omission');
  const [flagNote, setFlagNote] = useState('');
  const [flagActor, setFlagActor] = useState('');
  const [flagLoading, setFlagLoading] = useState(false);
  const [flagErrors, setFlagErrors] = useState({});

  // Sign-off modal
  const [signOffModal, setSignOffModal] = useState(false);
  const [clinician, setClinician] = useState('');
  const [signOffLoading, setSignOffLoading] = useState(false);
  const [clinicianError, setClinicianError] = useState('');

  function load() {
    setLoading(true);
    setError(null);
    Promise.all([
      api.get(`/patients/${id}`),
      api.get(`/patients/${id}/medications`),
      api.get(`/patients/${id}/discrepancies`),
    ])
      .then(([p, m, d]) => {
        setPatient(p.data);
        setMeds(m.data);
        setDiscrepancies(d.data);
        if (p.data.assigned_clinician) setFlagActor(p.data.assigned_clinician);
        if (p.data.assigned_clinician) setClinician(p.data.assigned_clinician);
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, [id]);

  function openFlagModal(med) {
    setFlagMed(med);
    setFlagType('omission');
    setFlagNote('');
    setFlagErrors({});
    setFlagModal(true);
  }

  async function submitFlag() {
    const errors = {};
    if (!flagActor.trim()) errors.actor = 'Clinician name is required';
    if (Object.keys(errors).length) { setFlagErrors(errors); return; }

    setFlagLoading(true);
    try {
      await api.post(`/patients/${id}/discrepancies`, {
        medication_id: flagMed?.id || null,
        type: flagType,
        note: flagNote.trim() || null,
        actor: flagActor.trim(),
      });
      toast('Discrepancy flagged successfully');
      setFlagModal(false);
      load();
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setFlagLoading(false);
    }
  }

  async function resolveDisc(discId) {
    try {
      await api.patch(`/patients/${id}/discrepancies/${discId}`, { status: 'resolved', actor: flagActor || 'Clinician' });
      toast('Discrepancy marked as resolved');
      load();
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  async function submitSignOff() {
    if (!clinician.trim()) { setClinicianError('Clinician name is required'); return; }
    setSignOffLoading(true);
    try {
      await api.post(`/patients/${id}/reconcile`, { clinician: clinician.trim() });
      toast('Reconciliation completed and locked');
      setSignOffModal(false);
      navigate(`/patients/${id}`);
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setSignOffLoading(false);
    }
  }

  if (loading) return <Layout><LoadingSpinner message="Loading reconciliation..." /></Layout>;
  if (error) return (
    <Layout>
      <div className="text-center py-20">
        <p className="text-red-600 mb-4">{error}</p>
        <button className="btn-secondary" onClick={load}>Retry</button>
      </div>
    </Layout>
  );
  if (!patient) return null;

  const isLocked = patient.reconciliation_status === 'Reconciled';
  const homeMeds = meds.filter(m => m.source === 'home');
  const currentMeds = meds.filter(m => m.source === 'current');
  const activeDiscs = discrepancies.filter(d => d.status === 'active');
  const resolvedDiscs = discrepancies.filter(d => d.status === 'resolved');

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Link to={`/patients/${id}`} className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900 transition-colors mb-1">
              <ArrowLeft className="w-4 h-4" /> Back to Patient Profile
            </Link>
            <h1 className="text-2xl font-bold text-gray-900">Reconciliation Review</h1>
            <p className="text-sm text-gray-500">{patient.name} · {patient.mrn}</p>
          </div>
          <div className="flex items-center gap-3">
            <StatusBadge value={patient.reconciliation_status} />
            {!isLocked && (
              <button className="btn-primary" onClick={() => setSignOffModal(true)}>
                <CheckCircle className="w-4 h-4 mr-2" />
                Sign Off
              </button>
            )}
            {isLocked && (
              <div className="flex items-center gap-2 text-emerald-700 text-sm font-medium">
                <Lock className="w-4 h-4" /> Reconciled — Record Locked
              </div>
            )}
          </div>
        </div>

        {activeDiscs.length > 0 && !isLocked && (
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-amber-800">{activeDiscs.length} unresolved discrepanc{activeDiscs.length === 1 ? 'y' : 'ies'}</p>
              <p className="text-xs text-amber-700 mt-0.5">Review and resolve all discrepancies before signing off.</p>
            </div>
          </div>
        )}

        {/* Medication Tables */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <MedTable
            title="Home Medications"
            meds={homeMeds}
            locked={isLocked}
            onFlag={openFlagModal}
            source="home"
          />
          <MedTable
            title="Current Orders"
            meds={currentMeds}
            locked={isLocked}
            onFlag={openFlagModal}
            source="current"
          />
        </div>

        {/* Discrepancies */}
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Discrepancies
            {activeDiscs.length > 0 && (
              <span className="ml-2 badge badge-danger">{activeDiscs.length} active</span>
            )}
          </h2>

          {discrepancies.length === 0 ? (
            <EmptyState
              icon={Flag}
              title="No discrepancies flagged"
              message="Flag any medication discrepancies using the buttons in the medication tables above."
            />
          ) : (
            <div className="space-y-3">
              {discrepancies.map(d => (
                <div key={d.id} className={`card card-body border-l-4 ${d.status === 'resolved' ? 'border-l-emerald-400 opacity-75' : 'border-l-red-400'}`}>
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <StatusBadge value={d.type} />
                        <StatusBadge value={d.status} />
                        {d.medication_name && (
                          <span className="text-sm font-medium text-gray-900">{d.medication_name} {d.dose}</span>
                        )}
                      </div>
                      {d.note && <p className="text-sm text-gray-600">{d.note}</p>}
                      <p className="text-xs text-gray-400">Flagged {formatDateTime(d.created_at)}</p>
                      {d.resolved_at && (
                        <p className="text-xs text-emerald-600">Resolved {formatDateTime(d.resolved_at)}</p>
                      )}
                    </div>
                    {!isLocked && d.status === 'active' && (
                      <button
                        onClick={() => resolveDisc(d.id)}
                        className="btn-secondary text-emerald-700 border-emerald-300 hover:bg-emerald-50 shrink-0 self-start"
                      >
                        <CheckCircle className="w-4 h-4 mr-1.5" /> Resolve
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Flag Discrepancy Modal */}
        <Modal
          open={flagModal}
          onClose={() => setFlagModal(false)}
          title={flagMed ? `Flag Discrepancy — ${flagMed.name}` : 'Flag Discrepancy'}
          footer={
            <>
              <button className="btn-secondary" onClick={() => setFlagModal(false)}>Cancel</button>
              <button className="btn-primary" onClick={submitFlag} disabled={flagLoading}>
                {flagLoading ? 'Saving...' : 'Flag Discrepancy'}
              </button>
            </>
          }
        >
          <div className="space-y-4">
            {flagMed && (
              <div className="p-3 bg-gray-50 rounded-lg text-sm">
                <p className="font-medium text-gray-900">{flagMed.name}</p>
                <p className="text-gray-500">{flagMed.dose} · {flagMed.route} · {flagMed.frequency}</p>
                <span className="badge badge-warning mt-1">{flagMed.source === 'home' ? 'Home Medication' : 'Current Order'}</span>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Discrepancy Type</label>
              <div className="space-y-2">
                {DISCREPANCY_TYPES.map(t => (
                  <label key={t.value} className="flex items-start gap-3 p-3 rounded-lg border border-gray-200 cursor-pointer hover:bg-gray-50 transition-colors">
                    <input
                      type="radio"
                      name="discType"
                      value={t.value}
                      checked={flagType === t.value}
                      onChange={() => setFlagType(t.value)}
                      className="mt-0.5"
                    />
                    <div>
                      <p className="text-sm font-medium text-gray-900">{t.label}</p>
                      <p className="text-xs text-gray-500">{t.desc}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Clinician Note</label>
              <textarea
                className="input-field resize-none"
                rows={3}
                placeholder="Add a clinical note or clarification..."
                value={flagNote}
                onChange={e => setFlagNote(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Your Name</label>
              <input
                type="text"
                className={`input-field ${flagErrors.actor ? 'border-red-300' : ''}`}
                placeholder="Dr. Jane Smith"
                value={flagActor}
                onChange={e => { setFlagActor(e.target.value); setFlagErrors({}); }}
              />
              {flagErrors.actor && <p className="text-xs text-red-600 mt-1">{flagErrors.actor}</p>}
            </div>
          </div>
        </Modal>

        {/* Sign Off Modal */}
        <Modal
          open={signOffModal}
          onClose={() => setSignOffModal(false)}
          title="Sign Off Reconciliation"
          footer={
            <>
              <button className="btn-secondary" onClick={() => setSignOffModal(false)}>Cancel</button>
              <button className="btn-primary" onClick={submitSignOff} disabled={signOffLoading}>
                {signOffLoading ? 'Signing off...' : 'Confirm & Lock Record'}
              </button>
            </>
          }
        >
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              By signing off, you confirm that the medication reconciliation for <strong>{patient.name}</strong> is complete. This action will lock the record.
            </p>
            {activeDiscs.length > 0 && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800">
                <AlertTriangle className="w-4 h-4 inline mr-1" />
                {activeDiscs.length} active discrepanc{activeDiscs.length === 1 ? 'y' : 'ies'} will remain unresolved.
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Clinician Name *</label>
              <input
                type="text"
                className={`input-field ${clinicianError ? 'border-red-300' : ''}`}
                placeholder="Dr. Jane Smith"
                value={clinician}
                onChange={e => { setClinician(e.target.value); setClinicianError(''); }}
              />
              {clinicianError && <p className="text-xs text-red-600 mt-1">{clinicianError}</p>}
            </div>
            <div className="p-3 bg-gray-50 rounded-lg text-xs text-gray-500">
              Timestamp: {new Date().toLocaleString()}
            </div>
          </div>
        </Modal>
      </div>
    </Layout>
  );
}

function MedTable({ title, meds, locked, onFlag, source }) {
  const isHome = source === 'home';
  const headerBg = isHome ? 'bg-amber-50' : 'bg-primary-50';
  const headerText = isHome ? 'text-amber-800' : 'text-primary-800';
  const borderColor = isHome ? 'border-amber-200' : 'border-primary-200';

  return (
    <div className={`card overflow-hidden border ${borderColor}`}>
      <div className={`px-6 py-4 ${headerBg} border-b ${borderColor} flex items-center justify-between`}>
        <div>
          <h3 className={`font-semibold ${headerText}`}>{title}</h3>
          <p className="text-xs text-gray-500 mt-0.5">{meds.length} medication{meds.length !== 1 ? 's' : ''}</p>
        </div>
        {!locked && (
          <button
            onClick={() => onFlag(null)}
            className="text-xs btn-secondary py-1.5 px-2.5"
          >
            <Flag className="w-3.5 h-3.5 mr-1" /> Flag
          </button>
        )}
      </div>
      {meds.length === 0 ? (
        <EmptyState icon={Pill} title="No medications" message="No medications recorded for this category." />
      ) : (
        <div className="divide-y divide-gray-100">
          {meds.map(m => (
            <div key={m.id} className="px-6 py-3 flex items-center justify-between gap-3 group hover:bg-gray-50 transition-colors">
              <div className="min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{m.name}</p>
                <p className="text-xs text-gray-500">{m.dose} · {m.route} · {m.frequency}</p>
              </div>
              {!locked && (
                <button
                  onClick={() => onFlag(m)}
                  className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity text-xs btn-secondary py-1 px-2"
                >
                  <Flag className="w-3 h-3 mr-1" /> Flag
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
