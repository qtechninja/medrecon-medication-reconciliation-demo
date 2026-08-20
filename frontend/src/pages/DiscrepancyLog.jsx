import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, History, User, Clock, FileText } from 'lucide-react';
import Layout from '../components/Layout';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import EmptyState from '../components/ui/EmptyState';
import { api } from '../lib/api';

const ACTION_META = {
  patient_admitted:          { label: 'Patient Admitted',        color: 'bg-gray-400' },
  medications_imported:      { label: 'Medications Imported',    color: 'bg-primary-500' },
  reconciliation_started:    { label: 'Review Started',          color: 'bg-primary-500' },
  discrepancy_flagged:       { label: 'Discrepancy Flagged',     color: 'bg-amber-500' },
  discrepancy_resolved:      { label: 'Discrepancy Resolved',    color: 'bg-emerald-500' },
  reconciliation_completed:  { label: 'Reconciliation Complete', color: 'bg-emerald-600' },
};

function formatDateTime(str) {
  if (!str) return '—';
  return new Date(str).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

export default function DiscrepancyLog() {
  const { id } = useParams();
  const [patient, setPatient] = useState(null);
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  function load() {
    setLoading(true);
    setError(null);
    Promise.all([
      api.get(`/patients/${id}`),
      api.get(`/patients/${id}/audit`),
    ])
      .then(([p, a]) => { setPatient(p.data); setEntries(a.data); })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, [id]);

  if (loading) return <Layout><LoadingSpinner message="Loading audit trail..." /></Layout>;
  if (error) return (
    <Layout>
      <div className="text-center py-20">
        <p className="text-red-600 mb-4">{error}</p>
        <button className="btn-secondary" onClick={load}>Retry</button>
      </div>
    </Layout>
  );

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Link to={`/patients/${id}`} className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900 transition-colors mb-1">
              <ArrowLeft className="w-4 h-4" /> Back to Patient Profile
            </Link>
            <h1 className="text-2xl font-bold text-gray-900">Audit Trail</h1>
            {patient && <p className="text-sm text-gray-500">{patient.name} · {patient.mrn}</p>}
          </div>
          <Link to={`/patients/${id}/review`} className="btn-primary self-start sm:self-auto">
            <FileText className="w-4 h-4 mr-2" /> Reconciliation Review
          </Link>
        </div>

        <div className="card card-body">
          <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
            <History className="w-4 h-4" />
            <span>{entries.length} event{entries.length !== 1 ? 's' : ''} recorded</span>
          </div>
        </div>

        {entries.length === 0 ? (
          <EmptyState
            icon={History}
            title="No audit entries"
            message="Events will appear here as reconciliation progresses."
          />
        ) : (
          <div className="card overflow-hidden">
            <div className="relative">
              {/* Timeline line */}
              <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gray-200" />

              <div className="divide-y divide-gray-100">
                {entries.map((entry, i) => {
                  const meta = ACTION_META[entry.action] || { label: entry.action, color: 'bg-gray-400' };
                  return (
                    <div key={entry.id} className="flex gap-6 px-6 py-4 relative">
                      {/* Dot */}
                      <div className="shrink-0 relative z-10">
                        <div className={`w-4 h-4 rounded-full ${meta.color} border-2 border-white shadow-sm mt-1`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                          <p className="text-sm font-semibold text-gray-900">{meta.label}</p>
                          <span className="text-xs text-gray-400 shrink-0 flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {formatDateTime(entry.created_at)}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 mt-0.5">
                          <User className="w-3 h-3 text-gray-400" />
                          <span className="text-xs text-gray-500">{entry.actor}</span>
                        </div>
                        {entry.detail && (
                          <p className="text-sm text-gray-600 mt-1">{entry.detail}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
