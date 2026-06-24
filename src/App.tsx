import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from '@/components/Layout';
import DashboardPage from '@/pages/DashboardPage';
import TemplatesPage from '@/pages/TemplatesPage';
import TemplateEditorPage from '@/pages/TemplateEditorPage';
import FormsPage from '@/pages/FormsPage';
import FormDetailPage from '@/pages/FormDetailPage';
import ResponsesPage from '@/pages/ResponsesPage';
import FormPage from '@/pages/FormPage';
import WorkerPage from '@/pages/WorkerPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<DashboardPage />} />
          <Route path="/templates" element={<TemplatesPage />} />
          <Route path="/templates/new" element={<TemplateEditorPage />} />
          <Route path="/templates/:id/edit" element={<TemplateEditorPage />} />
          <Route path="/forms" element={<FormsPage />} />
          <Route path="/forms/:id" element={<FormDetailPage />} />
          <Route path="/forms/:id/responses" element={<ResponsesPage />} />
        </Route>
        <Route path="/form/:id" element={<FormPage />} />
        <Route path="/worker" element={<WorkerPage />} />
      </Routes>
    </BrowserRouter>
  );
}
