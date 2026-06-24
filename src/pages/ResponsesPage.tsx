import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getDeployedForm, getFormResponses, updateFormResponses } from '@/lib/storage';
import { exportResponsesCsv } from '@/lib/exporter';
import type { DeployedForm, WorkerResponse } from '@/lib/types';

export default function ResponsesPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [form, setForm] = useState<DeployedForm | null>(null);
  const [responses, setResponses] = useState<WorkerResponse[]>([]);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!id) return;
    const f = getDeployedForm(id);
    if (!f) { navigate('/forms'); return; }
    setForm(f);
    setResponses(getFormResponses(id));
  }, [id, navigate]);

  if (!form) return null;

  function toggle(rid: string) {
    setExpanded(prev => {
      const next = new Set(prev);
      if (next.has(rid)) next.delete(rid); else next.add(rid);
      return next;
    });
  }

  function toggleBillable(responseId: string, roomId: string, itemId: string) {
    if (!id) return;
    const updated = responses.map(resp => {
      if (resp.id !== responseId) return resp;
      return {
        ...resp,
        rooms: resp.rooms.map(room => {
          if (room.roomId !== roomId) return room;
          return {
            ...room,
            items: room.items.map(item => {
              if (item.itemId !== itemId) return item;
              return { ...item, billable: !item.billable };
            }),
          };
        }),
      };
    });
    setResponses(updated);
    updateFormResponses(id, updated);
  }

  function completionPct(resp: WorkerResponse): number {
    const total = resp.rooms.reduce((s, r) => s + r.items.length, 0);
    const answered = resp.rooms.reduce(
      (s, r) => s + r.items.filter(i => i.conditionCodeId !== null).length, 0
    );
    return total === 0 ? 0 : Math.round((answered / total) * 100);
  }

  function billableCount(resp: WorkerResponse): number {
    return resp.rooms.reduce((s, r) => s + r.items.filter(i => i.billable).length, 0);
  }

  const tmpl = form.templateSnapshot;
  const totalBillable = responses.reduce((s, r) => s + billableCount(r), 0);

  return (
    <div className="p-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <button
            onClick={() => navigate(`/forms/${form.id}`)}
            className="flex items-center gap-1.5 text-gray-500 hover:text-gray-800 text-sm mb-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Form Detail
          </button>
          <h1 className="text-2xl font-bold text-gray-900">{form.address}</h1>
          <p className="text-gray-500 mt-1">
            {form.templateName} · {form.inspectionDate} · {responses.length} response{responses.length !== 1 ? 's' : ''}
          </p>
        </div>
        {responses.length > 0 && (
          <button
            onClick={() => exportResponsesCsv(form.address, responses)}
            className="flex items-center gap-2 px-4 py-2.5 border border-gray-200 text-gray-600 rounded-lg text-sm hover:bg-gray-50"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Export Excel
          </button>
        )}
      </div>

      {/* Billable summary banner */}
      {totalBillable > 0 && (
        <div className="bg-orange-50 border border-orange-200 rounded-xl px-5 py-3 mb-5 flex items-center gap-3">
          <svg className="w-5 h-5 text-orange-500 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-sm text-orange-800">
            <span className="font-bold">{totalBillable} billable item{totalBillable !== 1 ? 's' : ''}</span> marked across all responses
          </p>
        </div>
      )}

      {responses.length === 0 ? (
        <div className="bg-white rounded-2xl border-2 border-dashed border-gray-200 p-12 text-center">
          <p className="text-lg font-semibold text-gray-500 mb-2">No responses yet</p>
          <p className="text-sm text-gray-400">Workers haven't submitted any inspections yet.</p>
          <button
            onClick={() => navigate(`/forms/${form.id}`)}
            className="mt-4 text-sm text-orange-600 hover:underline"
          >
            View QR code to share →
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {responses.map(resp => {
            const pct = completionPct(resp);
            const billable = billableCount(resp);
            const isOpen = expanded.has(resp.id);
            return (
              <div key={resp.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                {/* Response header */}
                <button
                  className="w-full flex items-center gap-4 p-5 hover:bg-gray-50 transition-colors text-left"
                  onClick={() => toggle(resp.id)}
                >
                  <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-orange-600 font-bold text-sm">{resp.workerName.charAt(0).toUpperCase()}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900">{resp.workerName}</p>
                    <p className="text-sm text-gray-500">
                      {new Date(resp.submittedAt).toLocaleString('en-US', {
                        month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
                      })}
                    </p>
                  </div>
                  <div className="flex items-center gap-5">
                    <div className="text-center">
                      <p className="text-lg font-bold text-gray-900">{pct}%</p>
                      <p className="text-xs text-gray-400">complete</p>
                    </div>
                    <div className="text-center">
                      <p className={`text-lg font-bold ${billable > 0 ? 'text-orange-600' : 'text-gray-300'}`}>{billable}</p>
                      <p className="text-xs text-gray-400">billable</p>
                    </div>
                  </div>
                  <svg
                    className={`w-5 h-5 text-gray-400 transition-transform flex-shrink-0 ${isOpen ? 'rotate-180' : ''}`}
                    fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {/* Expanded rooms */}
                {isOpen && (
                  <div className="border-t border-gray-100">
                    {/* Billable instruction */}
                    <div className="px-5 py-2 bg-orange-50 border-b border-orange-100">
                      <p className="text-xs text-orange-700">
                        Check the <strong>Billable</strong> column to mark items for billing. Changes save automatically.
                      </p>
                    </div>

                    {resp.rooms.map(room => (
                      <div key={room.roomId} className="border-b border-gray-100 last:border-b-0">
                        <div className="px-5 py-2.5 bg-gray-50">
                          <p className="text-sm font-semibold text-gray-700">{room.roomName}</p>
                        </div>
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="text-xs text-gray-400 uppercase tracking-wider">
                              <th className="px-5 py-2 text-left font-medium">Item</th>
                              <th className="px-4 py-2 text-left font-medium">Condition</th>
                              <th className="px-4 py-2 text-left font-medium">Note / Photo</th>
                              <th className="px-4 py-2 text-center font-medium">Billable</th>
                            </tr>
                          </thead>
                          <tbody>
                            {room.items.map(item => {
                              const cc = item.conditionCodeId
                                ? tmpl.conditionCodes.find(c => c.id === item.conditionCodeId)
                                : null;
                              return (
                                <tr key={item.itemId} className="border-t border-gray-50 hover:bg-gray-50/50">
                                  <td className="px-5 py-2.5 text-gray-800 text-sm">{item.itemName}</td>
                                  <td className="px-4 py-2.5">
                                    {cc ? (
                                      <span
                                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold text-white"
                                        style={{ backgroundColor: cc.color }}
                                      >
                                        {cc.code} {cc.label}
                                      </span>
                                    ) : (
                                      <span className="text-gray-300 text-xs">—</span>
                                    )}
                                  </td>
                                  <td className="px-4 py-2.5 max-w-[240px]">
                                    <div className="space-y-1.5">
                                      {item.note && (
                                        <p className="text-xs text-gray-500 italic">"{item.note}"</p>
                                      )}
                                      {item.imageBase64 && (
                                        <ImageThumb src={item.imageBase64} />
                                      )}
                                      {!item.note && !item.imageBase64 && (
                                        <span className="text-gray-200 text-xs">—</span>
                                      )}
                                    </div>
                                  </td>
                                  <td className="px-4 py-2.5 text-center">
                                    <label className="inline-flex items-center justify-center cursor-pointer">
                                      <input
                                        type="checkbox"
                                        checked={item.billable}
                                        onChange={() => toggleBillable(resp.id, room.roomId, item.itemId)}
                                        className="w-4 h-4 accent-orange-500 rounded cursor-pointer"
                                      />
                                    </label>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Image thumbnail with expand ─────────────────────────────────────────────

function ImageThumb({ src }: { src: string }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <>
      <button onClick={() => setExpanded(true)} className="block">
        <img
          src={src}
          alt="Inspection photo"
          className="h-14 w-20 object-cover rounded-lg border border-gray-200 hover:opacity-90 transition-opacity"
        />
      </button>
      {expanded && (
        <div
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
          onClick={() => setExpanded(false)}
        >
          <img
            src={src}
            alt="Inspection photo"
            className="max-w-full max-h-full rounded-xl object-contain"
          />
        </div>
      )}
    </>
  );
}
