import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getForm } from '@/lib/storage';
import type { ParsedForm } from '@/lib/types';
import QRCodeDisplay from '@/components/QRCodeDisplay';

export default function PreviewPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [form, setForm] = useState<ParsedForm | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [showQR, setShowQR] = useState(false);
  const [copied, setCopied] = useState(false);
  const [formUrl, setFormUrl] = useState('');

  useEffect(() => {
    if (!id) { navigate('/'); return; }
    const f = getForm(id);
    if (!f) { navigate('/'); return; }
    setForm(f);
    setFormUrl(`${window.location.origin}/form/${id}`);
    if (f.sections.length > 0) setExpanded({ [f.sections[0].id]: true });
  }, [id, navigate]);

  if (!form) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-orange-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const totalQuestions = form.sections.reduce((s, sec) => s + sec.questions.length, 0);

  function copyLink() {
    navigator.clipboard.writeText(formUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="bg-[#1B4F72] text-white py-4 px-6 shadow-md">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate('/admin')} className="text-white/70 hover:text-white text-sm flex items-center gap-1">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Dashboard
            </button>
            <svg className="w-7 h-7 text-orange-400 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <span className="text-xl font-bold">FormBuilder</span>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-6 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">✓ Parsed successfully</span>
            <h1 className="text-2xl font-bold text-gray-800 mt-2">{form.name}</h1>
            <p className="text-gray-500 text-sm mt-1">{form.sections.length} sections · {totalQuestions} questions</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => navigate(`/results/${id}`)}
              className="px-4 py-2 border border-gray-300 bg-white rounded-xl text-gray-700 hover:bg-gray-50 text-sm font-medium transition-colors"
            >
              View Responses
            </button>
            <button
              onClick={() => setShowQR(true)}
              className="px-4 py-2 bg-orange-500 text-white rounded-xl hover:bg-orange-600 text-sm font-semibold transition-colors"
            >
              Publish & Share →
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {form.sections.map((section, secIdx) => (
            <div key={section.id} className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm">
              <button
                className="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-50 transition-colors text-left"
                onClick={() => setExpanded(e => ({ ...e, [section.id]: !e[section.id] }))}
              >
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="w-6 h-6 bg-[#1B4F72] text-white text-xs rounded-full flex items-center justify-center font-bold flex-shrink-0">{secIdx + 1}</span>
                  <span className="font-semibold text-gray-800">{section.name}</span>
                  {section.isRepeatable && <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">per room</span>}
                  <span className="text-sm text-gray-400">{section.questions.length} questions</span>
                </div>
                <svg className={`w-5 h-5 text-gray-400 transition-transform flex-shrink-0 ${expanded[section.id] ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {expanded[section.id] && (
                <div className="border-t border-gray-100">
                  {section.questions.map((q, qIdx) => (
                    <div key={q.id} className="px-5 py-3 flex items-start gap-4 border-b border-gray-50 last:border-0">
                      <span className="text-xs text-gray-400 w-5 text-right mt-1 flex-shrink-0">{qIdx + 1}</span>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-700">{q.label}</p>
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {q.options.map(opt => (
                            <span key={opt.value} className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full">{opt.label}</span>
                          ))}
                          {q.allowComment && <span className="text-xs bg-blue-50 text-blue-600 px-2.5 py-1 rounded-full">+ comment</span>}
                          {q.allowPhoto && <span className="text-xs bg-purple-50 text-purple-600 px-2.5 py-1 rounded-full">+ photo</span>}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {showQR && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={() => setShowQR(false)}>
          <div className="bg-white rounded-3xl p-8 max-w-sm w-full text-center shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-1">Form Published!</h3>
            <p className="text-gray-500 text-sm mb-5">Workers scan this QR code to fill the form on their phone</p>
            <QRCodeDisplay url={formUrl} />
            <p className="text-xs text-gray-400 mt-4 break-all font-mono">{formUrl}</p>
            <div className="flex gap-2 mt-5">
              <button onClick={copyLink} className="flex-1 px-3 py-2.5 border border-gray-300 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
                {copied ? '✓ Copied!' : 'Copy Link'}
              </button>
              <button onClick={() => { setShowQR(false); navigate(`/form/${id}`); }} className="flex-1 px-3 py-2.5 bg-[#1B4F72] text-white rounded-xl text-sm font-semibold hover:bg-[#154060] transition-colors">
                Preview Form
              </button>
            </div>
            <button onClick={() => setShowQR(false)} className="mt-4 text-sm text-gray-400 hover:text-gray-600">Close</button>
          </div>
        </div>
      )}
    </main>
  );
}
