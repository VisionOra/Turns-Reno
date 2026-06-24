import { useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { parseExcel } from '@/lib/parser';
import { saveForm, getForm, getAllFormIds, getResponses } from '@/lib/storage';
import type { ParsedForm } from '@/lib/types';

interface FormSummary {
  form: ParsedForm;
  responseCount: number;
}

export default function AdminPage() {
  const navigate = useNavigate();
  const [forms, setForms] = useState<FormSummary[]>([]);
  const [showUpload, setShowUpload] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [shareId, setShareId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const ids = getAllFormIds();
    const loaded: FormSummary[] = [];
    for (const id of ids) {
      const form = getForm(id);
      if (form) loaded.push({ form, responseCount: getResponses(id).length });
    }
    setForms(loaded.reverse());
  }, []);

  const onDrop = useCallback(async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setUploading(true);
    setUploadError('');
    try {
      const buffer = await file.arrayBuffer();
      const form = parseExcel(buffer);
      const id = saveForm(form);
      setForms(prev => [{ form: { ...form, id }, responseCount: 0 }, ...prev]);
      setShowUpload(false);
      navigate(`/preview/${id}`);
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : 'Failed to parse template');
    } finally {
      setUploading(false);
    }
  }, [navigate]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls'],
    },
    maxFiles: 1,
  });

  function copyLink(id: string) {
    navigator.clipboard.writeText(`${window.location.origin}/form/${id}`);
    setCopied(true);
    setShareId(id);
    setTimeout(() => { setCopied(false); setShareId(null); }, 2000);
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="bg-[#1B4F72] text-white px-6 py-4 shadow-md">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate('/')} className="text-white/60 hover:text-white transition-colors mr-1">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            </button>
            <svg className="w-7 h-7 text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <span className="text-xl font-bold">Admin Dashboard</span>
          </div>
          <button
            onClick={() => setShowUpload(true)}
            className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-xl text-sm font-semibold transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Upload Template
          </button>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Total Forms', value: forms.length, color: 'text-blue-700' },
            { label: 'Total Responses', value: forms.reduce((s, f) => s + f.responseCount, 0), color: 'text-green-700' },
            { label: 'Active Forms', value: forms.length, color: 'text-orange-700' },
            { label: 'Templates Available', value: 1, color: 'text-purple-700' },
          ].map(stat => (
            <div key={stat.label} className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
              <p className="text-gray-500 text-xs font-medium">{stat.label}</p>
              <p className={`text-3xl font-bold mt-1 ${stat.color}`}>{stat.value}</p>
            </div>
          ))}
        </div>

        {forms.length === 0 ? (
          <div className="bg-white rounded-3xl border-2 border-dashed border-gray-200 p-16 text-center">
            <div className="w-16 h-16 bg-orange-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-gray-700 mb-2">No forms yet</h3>
            <p className="text-gray-400 mb-6">Upload your first Excel template to get started</p>
            <button
              onClick={() => setShowUpload(true)}
              className="bg-orange-500 text-white px-6 py-3 rounded-xl font-semibold hover:bg-orange-600 transition-colors"
            >
              Upload Your First Template
            </button>
            <div className="mt-6">
              <a href="/templates/construction-turnover-v1.xlsx" download className="text-sm text-gray-400 hover:text-orange-500 underline">
                Download sample template
              </a>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-gray-800">Your Forms</h2>
              <span className="text-sm text-gray-400">{forms.length} form{forms.length !== 1 ? 's' : ''}</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {forms.map(({ form, responseCount }) => (
                <div key={form.id} className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                  <div className="bg-gradient-to-r from-[#1B4F72] to-[#2980b9] px-5 py-4">
                    <h3 className="text-white font-bold text-base leading-snug">{form.name}</h3>
                    <p className="text-blue-200 text-xs mt-1">
                      {new Date(form.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </p>
                  </div>
                  <div className="px-5 py-4 flex items-center gap-5 border-b border-gray-100">
                    <div className="text-center">
                      <p className="text-2xl font-bold text-gray-800">{form.sections.length}</p>
                      <p className="text-xs text-gray-400">sections</p>
                    </div>
                    <div className="h-8 w-px bg-gray-200" />
                    <div className="text-center">
                      <p className="text-2xl font-bold text-gray-800">
                        {form.sections.reduce((s, sec) => s + sec.questions.length, 0)}
                      </p>
                      <p className="text-xs text-gray-400">questions</p>
                    </div>
                    <div className="h-8 w-px bg-gray-200" />
                    <div className="text-center">
                      <p className="text-2xl font-bold text-green-600">{responseCount}</p>
                      <p className="text-xs text-gray-400">responses</p>
                    </div>
                  </div>
                  <div className="px-5 py-3 flex gap-2">
                    <button
                      onClick={() => navigate(`/preview/${form.id}`)}
                      className="flex-1 py-2 text-xs font-semibold text-[#1B4F72] bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                    >
                      Preview
                    </button>
                    <button
                      onClick={() => navigate(`/results/${form.id}`)}
                      className="flex-1 py-2 text-xs font-semibold text-green-700 bg-green-50 hover:bg-green-100 rounded-lg transition-colors relative"
                    >
                      Results
                      {responseCount > 0 && (
                        <span className="absolute -top-1.5 -right-1 w-4 h-4 bg-green-500 text-white text-[9px] rounded-full flex items-center justify-center font-bold">
                          {responseCount}
                        </span>
                      )}
                    </button>
                    <button
                      onClick={() => copyLink(form.id)}
                      className="flex-1 py-2 text-xs font-semibold text-orange-700 bg-orange-50 hover:bg-orange-100 rounded-lg transition-colors"
                    >
                      {copied && shareId === form.id ? '✓ Copied!' : 'Share Link'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {showUpload && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={() => { if (!uploading) setShowUpload(false); }}>
          <div className="bg-white rounded-3xl p-8 w-full max-w-lg shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-800">Upload Template</h3>
              <button onClick={() => setShowUpload(false)} className="text-gray-400 hover:text-gray-600">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all ${isDragActive ? 'border-orange-400 bg-orange-50' : 'border-gray-200 hover:border-orange-400 hover:bg-orange-50'}`}
            >
              <input {...getInputProps()} />
              {uploading ? (
                <div className="flex flex-col items-center gap-3">
                  <div className="w-10 h-10 border-4 border-orange-400 border-t-transparent rounded-full animate-spin" />
                  <p className="text-gray-600 font-medium">Parsing template…</p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2">
                  <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
                    <svg className="w-6 h-6 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                    </svg>
                  </div>
                  <p className="font-semibold text-gray-700">{isDragActive ? 'Drop here' : 'Drag & drop your Excel file'}</p>
                  <p className="text-sm text-gray-400">or click to browse · .xlsx supported</p>
                </div>
              )}
            </div>
            {uploadError && (
              <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">{uploadError}</div>
            )}
            <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between">
              <span className="text-sm text-gray-400">Need a template?</span>
              <a href="/templates/construction-turnover-v1.xlsx" download className="text-sm font-medium text-orange-600 hover:text-orange-700 flex items-center gap-1">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                Download Construction Checklist
              </a>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
