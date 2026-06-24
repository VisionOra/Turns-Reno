import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAllTemplates, getAllDeployedForms, getTotalResponseCount } from '@/lib/storage';
import type { Template, DeployedForm } from '@/lib/types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [forms, setForms] = useState<DeployedForm[]>([]);
  const [responseCount, setResponseCount] = useState(0);

  useEffect(() => {
    const t = getAllTemplates();
    const f = getAllDeployedForms();
    setTemplates(t);
    setForms(f);
    setResponseCount(getTotalResponseCount());
  }, []);

  const recentTemplates = templates.slice(-3).reverse();
  const recentForms = forms.slice(-3).reverse();

  const totalItems = templates.reduce(
    (sum, t) => sum + t.rooms.reduce((rs, r) => rs + r.items.length, 0),
    0
  );

  return (
    <div className="p-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 mt-1">Turns & Reno Inspection Manager</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <StatCard label="Templates" value={templates.length} sub={`${totalItems} inspection items`} color="orange" />
        <StatCard label="Active Forms" value={forms.length} sub="deployed to workers" color="blue" />
        <StatCard label="Responses" value={responseCount} sub="total submissions" color="green" />
      </div>

      {templates.length === 0 ? (
        <EmptyState navigate={navigate} />
      ) : (
        <div className="grid grid-cols-2 gap-8">
          {/* Recent Templates */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-gray-800">Recent Templates</h2>
              <button
                onClick={() => navigate('/templates')}
                className="text-sm text-orange-600 hover:underline"
              >
                View all
              </button>
            </div>
            <div className="space-y-3">
              {recentTemplates.map(t => (
                <div
                  key={t.id}
                  className="bg-white rounded-xl border border-gray-200 p-4 flex items-center justify-between hover:shadow-sm transition-shadow"
                >
                  <div>
                    <p className="font-medium text-gray-900 text-sm">{t.name}</p>
                    <p className="text-gray-400 text-xs mt-0.5">
                      {t.version} · {t.rooms.length} rooms · {t.rooms.reduce((s, r) => s + r.items.length, 0)} items
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => navigate(`/templates/${t.id}/edit`)}
                      className="text-xs px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => navigate('/forms')}
                      className="text-xs px-3 py-1.5 rounded-lg bg-orange-500 text-white hover:bg-orange-600"
                    >
                      Deploy
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Recent Forms */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-gray-800">Recent Forms</h2>
              <button
                onClick={() => navigate('/forms')}
                className="text-sm text-orange-600 hover:underline"
              >
                View all
              </button>
            </div>
            {recentForms.length === 0 ? (
              <div className="bg-white rounded-xl border border-gray-200 p-6 text-center">
                <p className="text-gray-400 text-sm">No forms deployed yet</p>
                <button
                  onClick={() => navigate('/forms')}
                  className="mt-3 text-sm text-orange-600 hover:underline"
                >
                  Deploy your first form →
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {recentForms.map(f => (
                  <div
                    key={f.id}
                    className="bg-white rounded-xl border border-gray-200 p-4 flex items-center justify-between hover:shadow-sm transition-shadow"
                  >
                    <div>
                      <p className="font-medium text-gray-900 text-sm">{f.address}</p>
                      <p className="text-gray-400 text-xs mt-0.5">
                        {f.templateName} · {f.inspectionDate}
                      </p>
                    </div>
                    <button
                      onClick={() => navigate(`/forms/${f.id}/responses`)}
                      className="text-xs px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50"
                    >
                      Responses
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
  color,
}: {
  label: string;
  value: number;
  sub: string;
  color: 'orange' | 'blue' | 'green';
}) {
  const accent =
    color === 'orange'
      ? 'text-orange-600 bg-orange-50'
      : color === 'blue'
      ? 'text-blue-600 bg-blue-50'
      : 'text-green-600 bg-green-50';
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <div className={`inline-flex px-2.5 py-1 rounded-md text-xs font-semibold mb-3 ${accent}`}>
        {label}
      </div>
      <p className="text-3xl font-bold text-gray-900">{value}</p>
      <p className="text-gray-400 text-sm mt-1">{sub}</p>
    </div>
  );
}

function EmptyState({ navigate }: { navigate: ReturnType<typeof useNavigate> }) {
  return (
    <div className="bg-white rounded-2xl border-2 border-dashed border-gray-200 p-12 text-center">
      <div className="w-14 h-14 bg-orange-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
        <svg className="w-7 h-7 text-orange-500" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      </div>
      <h2 className="text-lg font-semibold text-gray-900 mb-2">No templates yet</h2>
      <p className="text-gray-500 text-sm mb-6 max-w-sm mx-auto">
        Create your first inspection template to start sending forms to field workers.
      </p>
      <button
        onClick={() => navigate('/templates/new')}
        className="px-6 py-2.5 bg-orange-500 text-white rounded-lg font-medium hover:bg-orange-600 transition-colors"
      >
        Create First Template
      </button>
    </div>
  );
}
