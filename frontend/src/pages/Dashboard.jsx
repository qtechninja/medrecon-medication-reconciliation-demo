import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, Users, Clock, CheckCircle, AlertCircle, ChevronRight } from 'lucide-react';
import Layout from '../components/Layout';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import EmptyState from '../components/ui/EmptyState';
import StatusBadge from '../components/ui/StatusBadge';
import { api } from '../lib/api';

function formatDate(str) {
  if (!str) return '—';
  return new Date(str).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatAge(dob) {
  if (!dob) return '—';
  const diff = Date.now() - new Date(dob).getTime();
  return Math.floor(diff / (365.25 * 24 * 3600 * 1000)) + ' yrs';
}

const STATUS_FILTERS = ['All', 'Pending', 'In Progress', 'Reconciled'];

export default function Dashboard() {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  function load() {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (statusFilter !== 'All') params.set('status', statusFilter);
    api.get(`/patients?${params}`)
      .then(r => setPatients(r.data))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, [search, statusFilter]);

  const counts = {
    total: patients.length,
    pending: patients.filter(p => p.reconciliation_status === 'Pending').length,
    inProgress: patients.filter(p => p.reconciliation_status === 'In Progress').length,
    reconciled: patients.filter(p => p.reconciliation_status === 'Reconciled').length,
  };

  // Use unfiltered stats — refetch all for stat cards
  const [allPatients, setAllPatients] = useState([]);
  useEffect(() => {
    api.get('/patients').then(r => setAllPatients(r.data)).catch(() => {});
  }, []);
  const stats = {
    total: allPatients.length,
    pending: allPatients.filter(p => p.reconciliation_status === 'Pending').length,
    inProgress: allPatients.filter(p => p.reconciliation_status === 'In Progress').length,
    reconciled: allPatients.filter(p => p.reconciliation_status === 'Reconciled').length,
  };

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Patient Dashboard</h1>
          <p className="text-sm text-gray-500 mt-1">Review and manage medication reconciliation for active patients</p>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon={Users} label="Total Patients" value={stats.total} color="text-gray-700" bg="bg-gray-100" />
          <StatCard icon={Clock} label="Pending" value={stats.pending} color="text-amber-700" bg="bg-amber-50" />
          <StatCard icon={AlertCircle} label="In Progress" value={stats.inProgress} color="text-primary-700" bg="bg-primary-50" />
          <StatCard icon={CheckCircle} label="Reconciled" value={stats.reconciled} color="text-emerald-700" bg="bg-emerald-50" />
        </div>

        {/* Search + Filter */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              className="input-field pl-9"
              placeholder="Search by name or MRN..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            {STATUS_FILTERS.map(s => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-2 text-sm rounded-lg font-medium transition-colors ${
                  statusFilter === s
                    ? 'bg-primary-600 text-white'
                    : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="card overflow-hidden">
          {loading ? (
            <LoadingSpinner message="Loading patients..." />
          ) : error ? (
            <div className="card-body text-center">
              <p className="text-red-600 mb-3">{error}</p>
              <button className="btn-secondary" onClick={load}>Retry</button>
            </div>
          ) : patients.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No patients found"
              message="Try adjusting your search or filter."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="text-left px-6 py-3 font-medium text-gray-600">Patient</th>
                    <th className="text-left px-6 py-3 font-medium text-gray-600 hidden md:table-cell">MRN</th>
                    <th className="text-left px-6 py-3 font-medium text-gray-600 hidden sm:table-cell">Age</th>
                    <th className="text-left px-6 py-3 font-medium text-gray-600">Status</th>
                    <th className="text-left px-6 py-3 font-medium text-gray-600 hidden lg:table-cell">Clinician</th>
                    <th className="text-left px-6 py-3 font-medium text-gray-600 hidden lg:table-cell">Admitted</th>
                    <th className="px-6 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {patients.map(p => (
                    <tr key={p.id} className="hover:bg-gray-50 transition-colors group">
                      <td className="px-6 py-4">
                        <div className="font-medium text-gray-900">{p.name}</div>
                        <div className="text-xs text-gray-400 md:hidden">{p.mrn}</div>
                      </td>
                      <td className="px-6 py-4 text-gray-600 hidden md:table-cell">{p.mrn}</td>
                      <td className="px-6 py-4 text-gray-600 hidden sm:table-cell">{formatAge(p.dob)}</td>
                      <td className="px-6 py-4">
                        <StatusBadge value={p.reconciliation_status} />
                      </td>
                      <td className="px-6 py-4 text-gray-600 hidden lg:table-cell">{p.assigned_clinician}</td>
                      <td className="px-6 py-4 text-gray-600 hidden lg:table-cell">{formatDate(p.created_at)}</td>
                      <td className="px-6 py-4">
                        <Link
                          to={`/patients/${p.id}`}
                          className="inline-flex items-center gap-1 text-primary-600 hover:text-primary-800 font-medium text-sm transition-colors"
                        >
                          View <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}

function StatCard({ icon: Icon, label, value, color, bg }) {
  return (
    <div className="card card-body flex items-center gap-4">
      <div className={`w-10 h-10 rounded-lg ${bg} flex items-center justify-center shrink-0`}>
        <Icon className={`w-5 h-5 ${color}`} />
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
        <p className="text-xs text-gray-500">{label}</p>
      </div>
    </div>
  );
}
