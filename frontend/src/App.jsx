import { Routes, Route } from 'react-router-dom';
import { ToastProvider } from './components/ui/Toast';
import Dashboard from './pages/Dashboard';
import PatientProfile from './pages/PatientProfile';
import ReconciliationReview from './pages/ReconciliationReview';
import DiscrepancyLog from './pages/DiscrepancyLog';

export default function App() {
  return (
    <ToastProvider>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/patients/:id" element={<PatientProfile />} />
        <Route path="/patients/:id/review" element={<ReconciliationReview />} />
        <Route path="/patients/:id/audit" element={<DiscrepancyLog />} />
      </Routes>
    </ToastProvider>
  );
}
