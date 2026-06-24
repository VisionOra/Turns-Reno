import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getDeployedForm, getFormResponses } from '@/lib/storage';
import QRCodeDisplay from '@/components/QRCodeDisplay';
import type { DeployedForm } from '@/lib/types';

export default function FormDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [form, setForm] = useState<DeployedForm | null>(null);
  const [responseCount, setResponseCount] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!id) return;
    const f = getDeployedForm(id);
    if (!f) { navigate('/forms'); return; }
    setForm(f);
    setResponseCount(getFormResponses(id).length);
  }, [id, navigate]);

  if (!form) return null;

  const workerUrl = `${window.location.origin}/form/${form.id}`;

  function copyLink() {
    navigator.clipboard.writeText(workerUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const tmpl = form.templateSnapshot;
  const totalItems = tmpl.rooms.reduce((s, r) => s + r.items.length, 0);

  return (
    <div className="p-8 max-w-3xl mx-auto">
      {/* Back */}
      <button
        onClick={() => navigate('/forms')}
        className="flex items-center gap-1.5 text-gray-500 hover:text-gray-800 text-sm mb-6"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
        Active Forms
      </button>

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{form.address}</h1>
        <p className="text-gray-500 mt-1">{form.templateName} · {form.inspectionDate}</p>
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* QR Card */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 flex flex-col items-center">
          <p className="text-sm font-semibold text-gray-700 mb-4">Worker QR Code</p>
          <QRCodeDisplay url={workerUrl} />
          <p className="text-xs text-gray-400 mt-3 text-center">
            Workers scan this to open the inspection form on their phone
          </p>
        </div>

        {/* Info Card */}
        <div className="space-y-4">
          {/* Stats */}
          <div className="bg-white rounded-2xl border border-gray-200 p-5">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-2xl font-bold text-gray-900">{responseCount}</p>
                <p className="text-sm text-gray-500">Responses</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{tmpl.rooms.length}</p>
                <p className="text-sm text-gray-500">Rooms</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{totalItems}</p>
                <p className="text-sm text-gray-500">Items</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{tmpl.conditionCodes.length}</p>
                <p className="text-sm text-gray-500">Conditions</p>
              </div>
            </div>
          </div>

          {/* Link */}
          <div className="bg-white rounded-2xl border border-gray-200 p-5">
            <p className="text-sm font-semibold text-gray-700 mb-2">Worker Link</p>
            <div className="flex gap-2">
              <input
                readOnly
                value={workerUrl}
                className="flex-1 text-xs bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-gray-600 outline-none"
              />
              <button
                onClick={copyLink}
                className={`px-3 py-2 text-xs rounded-lg font-medium transition-colors ${
                  copied ? 'bg-green-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {copied ? '✓ Copied' : 'Copy'}
              </button>
            </div>
          </div>

          {/* Actions */}
          <button
            onClick={() => navigate(`/forms/${form.id}/responses`)}
            className="w-full py-3 bg-orange-500 text-white rounded-xl font-medium hover:bg-orange-600 transition-colors"
          >
            View Responses ({responseCount})
          </button>
          <button
            onClick={() => window.open(`/form/${form.id}`, '_blank')}
            className="w-full py-3 border border-gray-200 text-gray-600 rounded-xl font-medium hover:bg-gray-50 transition-colors text-sm"
          >
            Open Worker Form
          </button>
        </div>
      </div>

      {/* Condition Codes */}
      <div className="mt-6 bg-white rounded-2xl border border-gray-200 p-5">
        <p className="text-sm font-semibold text-gray-700 mb-3">Condition Codes</p>
        <div className="flex flex-wrap gap-2">
          {tmpl.conditionCodes.map(cc => (
            <div key={cc.id} className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-gray-100">
              <span
                className="w-6 h-6 rounded text-xs font-bold text-white flex items-center justify-center flex-shrink-0"
                style={{ backgroundColor: cc.color }}
              >
                {cc.code}
              </span>
              <span className="text-sm text-gray-700">{cc.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
