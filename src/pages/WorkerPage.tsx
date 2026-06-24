import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function WorkerPage() {
  const navigate = useNavigate();
  const [formId, setFormId] = useState('');
  const [error, setError] = useState('');

  function handleOpen() {
    const raw = formId.trim();
    if (!raw) { setError('Enter a form ID or paste the full link'); return; }
    const match = raw.match(/\/form\/([a-f0-9-]{36})/);
    const id = match ? match[1] : raw;
    if (!/^[a-f0-9-]{36}$/.test(id)) {
      setError('Invalid format — paste the full link or the form ID');
      return;
    }
    navigate(`/form/${id}`);
  }

  return (
    <main className="min-h-screen bg-gray-50 flex flex-col">
      <header className="bg-[#1B4F72] text-white px-6 py-4">
        <div className="max-w-xl mx-auto flex items-center gap-3">
          <button onClick={() => navigate('/')} className="text-white/60 hover:text-white mr-1">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </button>
          <svg className="w-6 h-6 text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <span className="font-bold text-lg">Turns & Reno</span>
        </div>
      </header>

      <div className="flex-1 flex items-center justify-center px-6">
        <div className="w-full max-w-sm">
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-orange-500 rounded-3xl flex items-center justify-center mx-auto mb-5 shadow-lg shadow-orange-200">
              <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-gray-800">Open Your Form</h1>
            <p className="text-gray-500 mt-2 text-sm">Paste the link or ID your supervisor shared with you</p>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            <label className="block text-sm font-semibold text-gray-700 mb-2">Form Link or ID</label>
            <input
              type="text"
              value={formId}
              onChange={e => { setFormId(e.target.value); setError(''); }}
              onKeyDown={e => e.key === 'Enter' && handleOpen()}
              placeholder="Paste link or form ID here"
              className="w-full border border-gray-300 rounded-xl px-4 py-3 text-gray-700 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent"
              autoFocus
            />
            {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
            <button
              onClick={handleOpen}
              className="w-full mt-4 bg-orange-500 text-white py-3.5 rounded-xl font-semibold hover:bg-orange-600 transition-colors"
            >
              Open Form →
            </button>
          </div>

          <div className="mt-6 bg-blue-50 rounded-2xl p-4 border border-blue-100">
            <div className="flex items-start gap-3">
              <svg className="w-5 h-5 text-blue-500 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div>
                <p className="text-sm font-semibold text-blue-800">Got a QR code?</p>
                <p className="text-xs text-blue-600 mt-0.5">Scan it with your phone camera — it will open the form directly.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
