import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getForm, getResponses } from '@/lib/storage';
import type { ParsedForm, FormResponse } from '@/lib/types';

function generateCSV(form: ParsedForm, responses: FormResponse[]): string {
  const header = ['Worker Name', 'Submitted At', 'Section', 'Room', 'Question', 'Answer', 'Comment'];
  const rows: string[][] = [header];
  for (const r of responses) {
    for (const sec of r.responses) {
      const section = form.sections.find(s => s.id === sec.sectionId);
      for (const room of sec.rooms) {
        for (const ans of room.answers) {
          if (!ans.value) continue;
          const question = section?.questions.find(q => q.id === ans.questionId);
          rows.push([r.workerName, new Date(r.submittedAt).toLocaleString(), sec.sectionName, room.roomName, question?.label ?? ans.questionId, ans.value, ans.comment ?? '']);
        }
      }
    }
  }
  return rows.map(row => row.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
}

export default function ResultsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [form, setForm] = useState<ParsedForm | null>(null);
  const [responses, setResponses] = useState<FormResponse[]>([]);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!id) { navigate('/'); return; }
    const f = getForm(id);
    if (!f) { navigate('/'); return; }
    setForm(f);
    setResponses(getResponses(id));
  }, [id, navigate]);

  if (!form) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-orange-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  function downloadCSV() {
    const csv = generateCSV(form!, responses);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${form!.name.replace(/\s+/g, '-')}-responses.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="bg-[#1B4F72] text-white py-4 px-6 shadow-md">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate(`/preview/${id}`)} className="text-white/70 hover:text-white text-sm flex items-center gap-1">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Back
            </button>
            <svg className="w-7 h-7 text-orange-400 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <span className="text-xl font-bold">FormBuilder</span>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Responses</h1>
            <p className="text-gray-500 text-sm mt-1">{form.name} · {responses.length} submission{responses.length !== 1 ? 's' : ''}</p>
          </div>
          {responses.length > 0 && (
            <button
              onClick={downloadCSV}
              className="flex items-center gap-2 px-4 py-2 bg-[#1B4F72] text-white rounded-xl text-sm font-semibold hover:bg-[#154060] transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Export CSV
            </button>
          )}
        </div>

        {responses.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
            <div className="w-14 h-14 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-7 h-7 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <p className="text-lg font-semibold text-gray-600">No responses yet</p>
            <p className="text-sm text-gray-400 mt-1">Share the form link with workers to collect responses</p>
            <button onClick={() => navigate(`/preview/${id}`)} className="mt-5 px-5 py-2.5 bg-orange-500 text-white rounded-xl text-sm font-semibold hover:bg-orange-600 transition-colors">
              Go to Share Link
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {responses.map(response => (
              <div key={response.id} className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm">
                <button
                  className="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-50 transition-colors text-left"
                  onClick={() => setExpanded(e => ({ ...e, [response.id]: !e[response.id] }))}
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-[#1B4F72] rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                      {response.workerName.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-800">{response.workerName}</p>
                      <p className="text-xs text-gray-400">{new Date(response.submittedAt).toLocaleString()}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-gray-400">{response.responses.length} section{response.responses.length !== 1 ? 's' : ''}</span>
                    <svg className={`w-5 h-5 text-gray-400 transition-transform ${expanded[response.id] ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </button>

                {expanded[response.id] && (
                  <div className="border-t border-gray-100">
                    {response.responses.map(secResp => {
                      const section = form.sections.find(s => s.id === secResp.sectionId);
                      return (
                        <div key={secResp.sectionId} className="px-5 py-4 border-b border-gray-50 last:border-0">
                          <p className="font-semibold text-gray-700 text-sm mb-3">{secResp.sectionName}</p>
                          {secResp.rooms.map(room => (
                            <div key={room.roomName} className="mb-4">
                              {secResp.rooms.length > 1 && (
                                <p className="text-xs font-semibold text-blue-600 mb-2 uppercase tracking-wide">{room.roomName}</p>
                              )}
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {room.answers.filter(a => a.value).map(ans => {
                                  const question = section?.questions.find(q => q.id === ans.questionId);
                                  return (
                                    <div key={ans.questionId} className="flex items-start gap-2 text-sm">
                                      <span className="text-gray-500 min-w-0 flex-1">{question?.label ?? '—'}</span>
                                      <span className="font-medium text-gray-800 flex-shrink-0 text-right">
                                        {ans.value}
                                        {ans.comment && <span className="block text-xs text-gray-400 font-normal">{ans.comment}</span>}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
