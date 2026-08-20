const STATUS_STYLES = {
  'Pending': 'badge-warning',
  'In Progress': 'badge-primary',
  'Reconciled': 'badge-success',
  'active': 'badge-danger',
  'resolved': 'badge-success',
  'omission': 'badge-danger',
  'duplication': 'badge-warning',
  'dosage_mismatch': 'badge-warning',
  'route_mismatch': 'badge-primary',
  'frequency_mismatch': 'badge-primary',
};

const LABELS = {
  'dosage_mismatch': 'Dosage Mismatch',
  'route_mismatch': 'Route Mismatch',
  'frequency_mismatch': 'Frequency Mismatch',
};

export default function StatusBadge({ value }) {
  const cls = STATUS_STYLES[value] || 'badge-primary';
  const label = LABELS[value] || value;
  return <span className={cls}>{label}</span>;
}
