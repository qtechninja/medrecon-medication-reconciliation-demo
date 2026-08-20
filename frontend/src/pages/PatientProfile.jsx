import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, User, Calendar, Hash, Stethoscope, ClipboardList, History } from 'lucide-react';
import Layout from '../components/Layout';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import StatusBadge from '../components/ui/StatusBadge';
import { api } from '../lib/api';

function formatDate(str) {
  if (!str) return '—';
  return new Date(str).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

function formatAge(dob) {
  if (!dob) return '—';
  const diff = Date.now() - new Date(dob).getTime();
  return Math.floor(diff / (365.25 * 24 * 3600 * 1000));
}

export default function PatientProfile() {
  const { id } = useParams();
  const [patient, setPatient] = useState(null);
  const [meds, setMeds] = useState([]);
  const [discrepancies, setDiscrepancies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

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
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, [id]);

  if (loading) return <Layout><LoadingSpinner message="Loading patient..." /></Layout>;
  if (error) return (
    <Layout>
      <div className="text-center py-20">
        <p className="text-red-600 mb-4">{error}</p>
        <button className="btn-secondary" onClick={load}>Retry</button>
      </div>
    </Layout>
  );
  if (!patient) return null;

  const homeMeds = meds.filter(m => m.source === 'home');
  const currentMeds = meds.filter(m => m.source === 'current');
  const activeDiscs = discrepancies.filter(d => d.status === 'active');

  return (
    <Layout>
      <div className="space-y-6">
        {/* Back + Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <Link to="/" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </Link>
          <div className="flex gap-3">
            <Link to={`/patients/${id}/review`} className="btn-primary">
              <ClipboardList className="w-4 h-4 mr-2" />
              Reconciliation Review
            </Link>
            <Link to={`/patients/${id}/audit`} className="btn-secondary">
              <History className="w-4 h-4 mr-2" />
              Audit Trail
            </Link>
          </div>
        </div>

        {/* Patient Info */}
        <div className="card card-body">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center shrink-0">
                <User className="w-6 h-6 text-primary-600" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{patient.name}</h1>
                <div className="flex flex-wrap gap-4 mt-2 text-sm text-gray-500">
                  <span className="flex items-center gap-1">
                    <Hash className="w-3.5 h-3.5" /> {patient.mrn}
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" /> DOB: {formatDate(patient.dob)} ({formatAge(patient.dob)} yrs)
                  </span>
                  <span className="flex items-center gap-1">
                    <Stethoscope className="w-3.5 h-3.5" /> {patient.assigned_clinician}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <StatusBadge value={patient.reconciliation_status} />
            </div>
          </div>

          {activeDiscs.length > 0 && (
            <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-center gap-2">
              <span className="text-amber-700 text-sm font-medium">
                {activeDiscs.length} active discrepanc{activeDiscs.length === 1 ? 'y' : 'ies'} require attention
              </span>
              <Link to={`/patients/${id}/review`} className="text-sm text-amber-700 underline hover:no-underline ml-auto">
                Review now →
              </Link>
            </div>
          )}
        </div>

        {/* Side-by-side Medication Comparison */}
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Medication Comparison</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <MedList title="Home Medications" subtitle="Reported prior to admission" meds={homeMeds} color="amber" />
            <MedList title="Current Orders" subtitle="Active inpatient medications" meds={currentMeds} color="primary" />
          </div>
        </div>

        {/* Active Discrepancies Summary */}
        {discrepancies.length > 0 && (
          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Flagged Discrepancies</h2>
            <div className="space-y-3">
              {discrepancies.map(d => (
                <div key={d.id} className={`card card-body border-l-4 ${d.status === 'resolved' ? 'border-l-emerald-400' : 'border-l-amber-400'}`}>
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <StatusBadge value={d.type} />
                      <StatusBadge value={d.status} />
                      {d.medication_name && (
                        <span className="text-sm font-medium text-gray-900">{d.medication_name} {d.dose}</span>
                      )}
                    </div>
                    <span className="text-xs text-gray-400 shrink-0">{formatDate(d.created_at)}</span>
                  </div>
                  {d.note && <p className="mt-2 text-sm text-gray-600">{d.note}</p>}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}

function MedList({ title, subtitle, meds, color }) {
  const borderColor = color === 'amber' ? 'border-amber-200' : 'border-primary-200';
  const headerBg = color === 'amber' ? 'bg-amber-50' : 'bg-primary-50';
  const headerText = color === 'amber' ? 'text-amber-800' : 'text-primary-800';

  return (
    <div className={`card overflow-hidden border ${borderColor}`}>
      <div className={`px-6 py-4 ${headerBg} border-b ${borderColor}`}>
        <h3 className={`font-semibold ${headerText}`}>{title}</h3>
        <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>
      </div>
      {meds.length === 0 ? (
        <div className="card-body text-center text-sm text-gray-500">No medications recorded</div>
      ) : (
        <div className="divide-y divide-gray-100">
          {meds.map(m => (
            <div key={m.id} className="px-6 py-3">
              <div className="font-medium text-gray-900 text-sm">{m.name}</div>
              <div className="text-xs text-gray-500 mt-0.5">
                {m.dose} · {m.route} · {m.frequency}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
