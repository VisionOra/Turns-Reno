import { BrowserRouter, Routes, Route } from 'react-router-dom';
import LandingPage from '@/pages/LandingPage';
import AdminPage from '@/pages/AdminPage';
import WorkerPage from '@/pages/WorkerPage';
import PreviewPage from '@/pages/PreviewPage';
import FormPage from '@/pages/FormPage';
import ResultsPage from '@/pages/ResultsPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/worker" element={<WorkerPage />} />
        <Route path="/preview/:id" element={<PreviewPage />} />
        <Route path="/form/:id" element={<FormPage />} />
        <Route path="/results/:id" element={<ResultsPage />} />
      </Routes>
    </BrowserRouter>
  );
}
