import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getForm, saveResponse } from '@/lib/storage';
import type { ParsedForm, FormSection, SectionResponse, RoomResponse, WorkerAnswer } from '@/lib/types';

type Step = 'name' | 'filling' | 'done';

interface Answer {
  value: string;
  comment: string;
}

export default function FormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [form, setForm] = useState<ParsedForm | null>(null);
  const [step, setStep] = useState<Step>('name');
  const [workerName, setWorkerName] = useState('');
  const [sectionIdx, setSectionIdx] = useState(0);
  const [roomName, setRoomName] = useState('');
  const [customRoom, setCustomRoom] = useState('');
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [sectionResponses, setSectionResponses] = useState<SectionResponse[]>([]);
  const [nameError, setNameError] = useState('');

  useEffect(() => {
    if (!id) { navigate('/'); return; }
    const f = getForm(id);
    if (!f) { navigate('/'); return; }
    setForm(f);
  }, [id, navigate]);

  if (!form) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-orange-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const currentSection: FormSection = form.sections[sectionIdx];
  const isLastSection = sectionIdx === form.sections.length - 1;
  const answeredCount = currentSection?.questions.filter(q => answers[q.id]?.value).length ?? 0;
  const totalInSection = currentSection?.questions.length ?? 0;
  const effectiveRoom = roomName === 'Other' ? customRoom : roomName;

  function startFilling() {
    if (!workerName.trim()) { setNameError('Please enter your name'); return; }
    setNameError('');
    const first = form!.sections[0];
    setRoomName(first?.isRepeatable && first.roomOptions.length > 0 ? first.roomOptions[0] : '');
    setStep('filling');
  }

  function setAnswer(qId: string, value: string) {
    setAnswers(prev => ({ ...prev, [qId]: { value, comment: prev[qId]?.comment ?? '' } }));
  }

  function setComment(qId: string, comment: string) {
    setAnswers(prev => ({ ...prev, [qId]: { value: prev[qId]?.value ?? '', comment } }));
  }

  function collectCurrent(): SectionResponse[] {
    const workerAnswers: WorkerAnswer[] = currentSection.questions.map(q => ({
      questionId: q.id,
      value: answers[q.id]?.value ?? '',
      comment: answers[q.id]?.comment || undefined,
    }));
    const room: RoomResponse = { roomName: effectiveRoom || currentSection.name, answers: workerAnswers };
    const existing = sectionResponses.findIndex(s => s.sectionId === currentSection.id);
    if (existing >= 0) {
      return sectionResponses.map((s, i) => i === existing ? { ...s, rooms: [...s.rooms, room] } : s);
    }
    return [...sectionResponses, { sectionId: currentSection.id, sectionName: currentSection.name, rooms: [room] }];
  }

  function handleNext() {
    const updated = collectCurrent();
    if (isLastSection) {
      saveResponse({ formId: id!, workerName, responses: updated, submittedAt: new Date().toISOString() });
      setStep('done');
      window.scrollTo({ top: 0 });
    } else {
      setSectionResponses(updated);
      const next = form!.sections[sectionIdx + 1];
      setRoomName(next?.isRepeatable && next.roomOptions.length > 0 ? next.roomOptions[0] : '');
      setCustomRoom('');
      setAnswers({});
      setSectionIdx(i => i + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  if (step === 'name') {
    return (
      <main className="min-h-screen bg-[#0f1923] flex items-center justify-center px-4">
        <div className="w-full max-w-sm">
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-[#1B4F72] rounded-3xl flex items-center justify-center mx-auto mb-5 shadow-xl">
              <svg className="w-10 h-10 text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-white">{form.name}</h1>
            <p className="text-gray-400 text-sm mt-2">
              {form.sections.length} sections · {form.sections.reduce((s, sec) => s + sec.questions.length, 0)} questions
            </p>
          </div>

          <div className="bg-[#1a2736] rounded-2xl border border-[#2a3f55] p-6">
            <label className="block text-sm font-semibold text-gray-300 mb-2">Your Name</label>
            <input
              type="text"
              value={workerName}
              onChange={e => { setWorkerName(e.target.value); setNameError(''); }}
              onKeyDown={e => e.key === 'Enter' && startFilling()}
              placeholder="e.g. John Smith"
              className="w-full bg-[#0f1923] border border-[#2a3f55] rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent"
              autoFocus
            />
            {nameError && <p className="text-red-400 text-sm mt-2">{nameError}</p>}
            <button onClick={startFilling} className="w-full mt-4 bg-orange-500 text-white py-4 rounded-xl font-bold text-lg hover:bg-orange-600 transition-colors">
              Start Inspection →
            </button>
          </div>

          <div className="mt-5 space-y-1.5">
            {form.sections.map((sec, i) => (
              <div key={sec.id} className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-[#1a2736]/50 border border-[#2a3f55]/50">
                <span className="w-6 h-6 bg-[#2a3f55] text-gray-400 text-xs rounded-full flex items-center justify-center font-bold flex-shrink-0">{i + 1}</span>
                <span className="text-gray-300 text-sm">{sec.name}</span>
                <span className="ml-auto text-gray-500 text-xs">{sec.questions.length}q</span>
              </div>
            ))}
          </div>
        </div>
      </main>
    );
  }

  if (step === 'done') {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="w-full max-w-sm text-center">
          <div className="bg-white rounded-3xl border border-gray-200 p-10 shadow-lg">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-5">
              <svg className="w-10 h-10 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-gray-800">All Done!</h2>
            <p className="text-gray-500 mt-2">Thanks <strong>{workerName}</strong> — your inspection has been recorded.</p>
            <div className="mt-6 pt-6 border-t border-gray-100">
              <div className="grid grid-cols-2 gap-3 text-center mb-6">
                <div className="bg-gray-50 rounded-xl p-3">
                  <p className="text-xl font-bold text-gray-800">{form.sections.length}</p>
                  <p className="text-xs text-gray-400">sections completed</p>
                </div>
                <div className="bg-gray-50 rounded-xl p-3">
                  <p className="text-xl font-bold text-gray-800">{form.sections.reduce((s, sec) => s + sec.questions.length, 0)}</p>
                  <p className="text-xs text-gray-400">questions answered</p>
                </div>
              </div>
              <button
                onClick={() => { setStep('name'); setWorkerName(''); setSectionIdx(0); setSectionResponses([]); setAnswers({}); setRoomName(''); }}
                className="w-full bg-orange-500 text-white py-3.5 rounded-xl font-semibold hover:bg-orange-600 transition-colors"
              >
                Start Another Inspection
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 pb-28">
      <header className="bg-[#1B4F72] text-white sticky top-0 z-20 shadow-lg">
        <div className="max-w-2xl mx-auto px-4 pt-3 pb-3">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-orange-500 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">
                {workerName.charAt(0).toUpperCase()}
              </div>
              <span className="text-sm font-medium text-white/90">{workerName}</span>
            </div>
            <span className="text-sm text-white/70">{answeredCount}/{totalInSection} answered</span>
          </div>

          <div className="flex items-center gap-1.5">
            {form.sections.map((sec, i) => {
              const isCurrent = i === sectionIdx;
              const isDone = i < sectionIdx;
              return (
                <div key={sec.id} className="flex items-center gap-1.5 flex-1">
                  <div className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${isDone ? 'bg-orange-400' : isCurrent ? 'bg-orange-300' : 'bg-white/20'}`} />
                  {i === form.sections.length - 1 && (
                    <div className={`w-2 h-2 rounded-full flex-shrink-0 transition-all ${isDone ? 'bg-orange-400' : isCurrent ? 'bg-orange-300' : 'bg-white/20'}`} />
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-2 flex items-center justify-between">
            <span className="text-xs text-white/60 font-medium uppercase tracking-wider">Section {sectionIdx + 1} of {form.sections.length}</span>
            <span className="text-xs text-orange-300 font-semibold">{currentSection.name}</span>
          </div>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 pt-5">
        <div className="bg-white rounded-2xl border border-gray-200 p-5 mb-4 shadow-sm">
          <h2 className="text-xl font-bold text-gray-800">{currentSection.name}</h2>
          <p className="text-gray-400 text-sm mt-1">{totalInSection} items to inspect</p>

          {currentSection.isRepeatable && currentSection.roomOptions.length > 1 && (
            <div className="mt-4 pt-4 border-t border-gray-100">
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Which room?</label>
              <div className="flex flex-wrap gap-2">
                {currentSection.roomOptions.map(r => (
                  <button
                    key={r}
                    onClick={() => { setRoomName(r); setCustomRoom(''); }}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium border-2 transition-all ${roomName === r ? 'border-[#1B4F72] bg-[#1B4F72] text-white' : 'border-gray-200 text-gray-600 hover:border-gray-300'}`}
                  >
                    {r}
                  </button>
                ))}
                <button
                  onClick={() => setRoomName('Other')}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium border-2 transition-all ${roomName === 'Other' ? 'border-orange-500 bg-orange-500 text-white' : 'border-gray-200 text-gray-600 hover:border-gray-300'}`}
                >
                  Other…
                </button>
              </div>
              {roomName === 'Other' && (
                <input
                  type="text"
                  value={customRoom}
                  onChange={e => setCustomRoom(e.target.value)}
                  placeholder="Enter room name"
                  className="mt-2 w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                  autoFocus
                />
              )}
            </div>
          )}
        </div>

        <div className="space-y-3">
          {currentSection.questions.map((q, idx) => {
            const selected = answers[q.id]?.value ?? '';
            const comment = answers[q.id]?.comment ?? '';
            const isAnswered = !!selected;

            return (
              <div key={q.id} className={`bg-white rounded-2xl border-2 transition-all duration-200 ${isAnswered ? 'border-green-200 shadow-sm shadow-green-50' : 'border-gray-100'}`}>
                <div className="p-4">
                  <div className="flex items-start gap-3 mb-3">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 transition-all ${isAnswered ? 'bg-green-500' : 'bg-gray-100'}`}>
                      {isAnswered ? (
                        <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      ) : (
                        <span className="text-gray-400 text-xs font-bold">{idx + 1}</span>
                      )}
                    </div>
                    <span className={`font-semibold text-sm leading-snug ${isAnswered ? 'text-gray-700' : 'text-gray-800'}`}>{q.label}</span>
                  </div>

                  <div className="flex flex-wrap gap-2 pl-9">
                    {q.options.map(opt => (
                      <button
                        key={opt.value}
                        onClick={() => setAnswer(q.id, opt.label)}
                        className={`px-4 py-2 rounded-full text-sm font-medium border-2 transition-all active:scale-95 ${selected === opt.label ? 'border-[#1B4F72] bg-[#1B4F72] text-white shadow-md' : 'border-gray-200 text-gray-600 hover:border-[#1B4F72]/50 hover:text-[#1B4F72]'}`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {q.allowComment && selected && (
                  <div className="px-4 pb-4 pl-[52px]">
                    <textarea
                      value={comment}
                      onChange={e => setComment(q.id, e.target.value)}
                      placeholder="Add a comment (optional)…"
                      rows={2}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-orange-300 resize-none bg-gray-50"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-sm border-t border-gray-200 px-4 py-4 shadow-2xl z-10">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center gap-2 mb-3">
            <div className="flex-1 bg-gray-100 rounded-full h-1.5">
              <div
                className="bg-orange-400 h-1.5 rounded-full transition-all duration-500"
                style={{ width: `${totalInSection > 0 ? (answeredCount / totalInSection) * 100 : 0}%` }}
              />
            </div>
            <span className="text-xs text-gray-400 font-medium">{answeredCount}/{totalInSection}</span>
          </div>
          <button
            onClick={handleNext}
            className={`w-full py-4 rounded-2xl font-bold text-base transition-all ${answeredCount === totalInSection ? 'bg-orange-500 hover:bg-orange-600 text-white shadow-lg shadow-orange-200' : 'bg-gray-800 hover:bg-gray-700 text-white'}`}
          >
            {isLastSection
              ? answeredCount === totalInSection ? 'Submit Inspection ✓' : `Submit (${totalInSection - answeredCount} unanswered)`
              : `Next: ${form.sections[sectionIdx + 1]?.name ?? 'Next'} →`
            }
          </button>
        </div>
      </div>
    </main>
  );
}
