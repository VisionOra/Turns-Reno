import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  getAllTemplates,
  deleteTemplate,
  duplicateTemplate,
  saveDeployedForm,
} from '@/lib/storage';
import type { Template } from '@/lib/types';

export default function TemplatesPage() {
  const navigate = useNavigate();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [deployTarget, setDeployTarget] = useState<Template | null>(null);
  const [deployAddress, setDeployAddress] = useState('');
  const [deployDate, setDeployDate] = useState(() => new Date().toISOString().slice(0, 10));

  useEffect(() => {
    setTemplates(getAllTemplates());
  }, []);

  function handleDelete(id: string) {
    if (!confirm('Delete this template?')) return;
    deleteTemplate(id);
    setTemplates(getAllTemplates());
  }

  function handleDuplicate(id: string) {
    duplicateTemplate(id);
    setTemplates(getAllTemplates());
  }

  function handleDeploy() {
    if (!deployTarget || !deployAddress.trim()) return;
    const formId = saveDeployedForm({
      templateId: deployTarget.id,
      templateName: deployTarget.name,
      templateSnapshot: deployTarget,
      address: deployAddress.trim(),
      inspectionDate: deployDate,
      createdAt: new Date().toISOString(),
    });
    setDeployTarget(null);
    setDeployAddress('');
    navigate(`/forms/${formId}`);
  }

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Templates</h1>
          <p className="text-gray-500 mt-1">{templates.length} inspection template{templates.length !== 1 ? 's' : ''}</p>
        </div>
        <button
          onClick={() => navigate('/templates/new')}
          className="flex items-center gap-2 px-4 py-2.5 bg-orange-500 text-white rounded-lg font-medium hover:bg-orange-600 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          New Template
        </button>
      </div>

      {templates.length === 0 ? (
        <div className="bg-white rounded-2xl border-2 border-dashed border-gray-200 p-12 text-center">
          <div className="w-14 h-14 bg-orange-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <svg className="w-7 h-7 text-orange-500" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold text-gray-900 mb-2">No templates yet</h2>
          <p className="text-gray-500 text-sm mb-6">Create a template or import from an Excel file.</p>
          <button
            onClick={() => navigate('/templates/new')}
            className="px-6 py-2.5 bg-orange-500 text-white rounded-lg font-medium hover:bg-orange-600"
          >
            Create First Template
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {templates.map(t => {
            const itemCount = t.rooms.reduce((s, r) => s + r.items.length, 0);
            const updatedDate = new Date(t.updatedAt).toLocaleDateString('en-US', {
              month: 'short', day: 'numeric', year: 'numeric',
            });
            return (
              <div
                key={t.id}
                className="bg-white rounded-xl border border-gray-200 p-5 flex flex-col hover:shadow-sm transition-shadow"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-900 truncate">{t.name}</h3>
                    <span className="inline-block mt-1 px-2 py-0.5 bg-orange-50 text-orange-700 text-xs rounded-md font-medium">
                      {t.version}
                    </span>
                  </div>
                </div>

                <div className="flex gap-4 mb-4 text-sm text-gray-500">
                  <span>{t.rooms.length} rooms</span>
                  <span>{itemCount} items</span>
                </div>

                <div className="flex flex-wrap gap-1 mb-4">
                  {t.conditionCodes.slice(0, 6).map(cc => (
                    <span
                      key={cc.id}
                      className="px-2 py-0.5 rounded text-xs font-bold text-white"
                      style={{ backgroundColor: cc.color }}
                    >
                      {cc.code}
                    </span>
                  ))}
                </div>

                <p className="text-xs text-gray-400 mb-4">Updated {updatedDate}</p>

                <div className="flex gap-2 mt-auto">
                  <button
                    onClick={() => navigate(`/templates/${t.id}/edit`)}
                    className="flex-1 py-2 text-sm rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => setDeployTarget(t)}
                    className="flex-1 py-2 text-sm rounded-lg bg-orange-500 text-white hover:bg-orange-600 transition-colors"
                  >
                    Deploy
                  </button>
                  <button
                    onClick={() => handleDuplicate(t.id)}
                    className="p-2 rounded-lg border border-gray-200 text-gray-400 hover:text-gray-600 hover:bg-gray-50"
                    title="Duplicate"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                  </button>
                  <button
                    onClick={() => handleDelete(t.id)}
                    className="p-2 rounded-lg border border-red-100 text-red-400 hover:text-red-600 hover:bg-red-50"
                    title="Delete"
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
      {deployTarget && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-1">Deploy Form</h2>
            <p className="text-sm text-gray-500 mb-5">Using template: <span className="font-medium text-gray-700">{deployTarget.name}</span></p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Property Address *</label>
                <input
                  type="text"
                  value={deployAddress}
                  onChange={e => setDeployAddress(e.target.value)}
                  placeholder="e.g. 123 Maple St, Unit 4B"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Inspection Date</label>
                <input
                  type="date"
                  value={deployDate}
                  onChange={e => setDeployDate(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setDeployTarget(null)}
                className="flex-1 py-2.5 rounded-lg border border-gray-200 text-gray-600 text-sm hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDeploy}
                disabled={!deployAddress.trim()}
                className="flex-1 py-2.5 rounded-lg bg-orange-500 text-white text-sm font-medium hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Deploy & Get QR Code
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
