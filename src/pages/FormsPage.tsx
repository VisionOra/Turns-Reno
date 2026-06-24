import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  getAllDeployedForms,
  getAllTemplates,
  saveDeployedForm,
  deleteDeployedForm,
  getFormResponses,
} from '@/lib/storage';
import type { DeployedForm, Template } from '@/lib/types';

export default function FormsPage() {
  const navigate = useNavigate();
  const [forms, setForms] = useState<DeployedForm[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [address, setAddress] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [responseCounts, setResponseCounts] = useState<Record<string, number>>({});

  function reload() {
    const f = getAllDeployedForms().reverse();
    setForms(f);
    const counts: Record<string, number> = {};
    for (const form of f) {
      counts[form.id] = getFormResponses(form.id).length;
    }
    setResponseCounts(counts);
  }

  useEffect(() => {
    reload();
    const t = getAllTemplates();
    setTemplates(t);
    if (t.length > 0) setSelectedTemplateId(t[0].id);
  }, []);

  function handleDeploy() {
    const tmpl = templates.find(t => t.id === selectedTemplateId);
    if (!tmpl || !address.trim()) return;
    const id = saveDeployedForm({
      templateId: tmpl.id,
      templateName: tmpl.name,
      templateSnapshot: tmpl,
      address: address.trim(),
      inspectionDate: date,
      createdAt: new Date().toISOString(),
    });
    setShowModal(false);
    setAddress('');
    navigate(`/forms/${id}`);
  }

  function handleDelete(id: string) {
    if (!confirm('Delete this form and all its responses?')) return;
    deleteDeployedForm(id);
    reload();
  }

  const workerBase = `${window.location.origin}/form/`;

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Active Forms</h1>
          <p className="text-gray-500 mt-1">{forms.length} form{forms.length !== 1 ? 's' : ''} deployed</p>
        </div>
        <button
          onClick={() => templates.length > 0 ? setShowModal(true) : navigate('/templates/new')}
          className="flex items-center gap-2 px-4 py-2.5 bg-orange-500 text-white rounded-lg font-medium hover:bg-orange-600 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          Deploy New Form
        </button>
      </div>

      {forms.length === 0 ? (
        <div className="bg-white rounded-2xl border-2 border-dashed border-gray-200 p-12 text-center">
          <div className="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <svg className="w-7 h-7 text-blue-500" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold text-gray-900 mb-2">No forms deployed</h2>
          <p className="text-gray-500 text-sm mb-6">
            {templates.length === 0
              ? 'Create a template first, then deploy it as a form for workers.'
              : 'Deploy a template to generate a QR code for field workers.'}
          </p>
          <button
            onClick={() => templates.length > 0 ? setShowModal(true) : navigate('/templates/new')}
            className="px-6 py-2.5 bg-orange-500 text-white rounded-lg font-medium hover:bg-orange-600"
          >
            {templates.length === 0 ? 'Create Template First' : 'Deploy First Form'}
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {forms.map(form => {
            const count = responseCounts[form.id] ?? 0;
            const workerUrl = `${workerBase}${form.id}`;
            return (
              <div
                key={form.id}
                className="bg-white rounded-xl border border-gray-200 p-5 flex items-center gap-4"
              >
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-900">{form.address}</h3>
                  <p className="text-sm text-gray-500 mt-0.5">
                    {form.templateName} · {form.inspectionDate}
                  </p>
                  <p className="text-xs text-gray-400 mt-1 truncate">{workerUrl}</p>
                </div>

                <div className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 rounded-lg">
                  <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  <span className="text-sm font-semibold text-gray-700">{count}</span>
                  <span className="text-xs text-gray-400">responses</span>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => navigate(`/forms/${form.id}`)}
                    className="px-3 py-2 text-sm border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50"
                    title="QR Code & Share"
                  >
                    QR
                  </button>
                  <button
                    onClick={() => navigate(`/forms/${form.id}/responses`)}
                    className="px-3 py-2 text-sm bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100"
                  >
                    Responses
                  </button>
                  <button
                    onClick={() => handleDelete(form.id)}
                    className="p-2 rounded-lg border border-red-100 text-red-400 hover:text-red-600 hover:bg-red-50"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Deploy Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-5">Deploy New Form</h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Template</label>
                <select
                  value={selectedTemplateId}
                  onChange={e => setSelectedTemplateId(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                >
                  {templates.map(t => (
                    <option key={t.id} value={t.id}>{t.name} ({t.version})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Property Address *</label>
                <input
                  type="text"
                  value={address}
                  onChange={e => setAddress(e.target.value)}
                  placeholder="e.g. 123 Maple St, Unit 4B"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Inspection Date</label>
                <input
                  type="date"
                  value={date}
                  onChange={e => setDate(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 py-2.5 rounded-lg border border-gray-200 text-gray-600 text-sm hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDeploy}
                disabled={!address.trim()}
                className="flex-1 py-2.5 rounded-lg bg-orange-500 text-white text-sm font-medium hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Deploy & Get QR
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
