import { useNavigate } from 'react-router-dom';

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <main className="min-h-screen bg-[#0f1923] flex flex-col">
      <header className="px-8 py-5 flex items-center gap-3">
        <svg className="w-7 h-7 text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        <span className="text-white text-xl font-bold tracking-tight">FormBuilder</span>
      </header>

      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-white mb-4 leading-tight">
            Construction<br />
            <span className="text-orange-400">Inspection Forms</span>
          </h1>
          <p className="text-gray-400 text-lg max-w-md mx-auto">
            Digital forms for field workers. Upload templates, share with your team, collect responses.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-2xl">
          <button
            onClick={() => navigate('/admin')}
            className="group bg-[#1a2736] hover:bg-[#1e3045] border border-[#2a3f55] hover:border-[#1B4F72] rounded-3xl p-8 text-left transition-all duration-200 hover:shadow-2xl hover:shadow-blue-900/20 hover:-translate-y-0.5"
          >
            <div className="w-14 h-14 bg-[#1B4F72] rounded-2xl flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <h2 className="text-white text-2xl font-bold mb-2">Admin</h2>
            <p className="text-gray-400 text-sm leading-relaxed mb-6">
              Upload Excel templates, manage forms, and view worker responses & reports.
            </p>
            <div className="flex items-center text-[#4a9edd] text-sm font-semibold">
              Enter Dashboard
              <svg className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </button>

          <button
            onClick={() => navigate('/worker')}
            className="group bg-[#1a2736] hover:bg-[#221f16] border border-[#2a3f55] hover:border-orange-900 rounded-3xl p-8 text-left transition-all duration-200 hover:shadow-2xl hover:shadow-orange-900/20 hover:-translate-y-0.5"
          >
            <div className="w-14 h-14 bg-orange-500 rounded-2xl flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
            <h2 className="text-white text-2xl font-bold mb-2">Field Worker</h2>
            <p className="text-gray-400 text-sm leading-relaxed mb-6">
              Fill out inspection forms on your phone. Use the link or QR code from your supervisor.
            </p>
            <div className="flex items-center text-orange-400 text-sm font-semibold">
              Open Form
              <svg className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </button>
        </div>
      </div>
    </main>
  );
}
