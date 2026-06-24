import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getDeployedForm, saveWorkerResponse } from '@/lib/storage';
import type {
  DeployedForm,
  InspectionItem,
  ItemResponse,
  Room,
  RoomResponse,
} from '@/lib/types';

type Phase = 'name' | 'filling' | 'done';

interface ItemState {
  conditionCodeId: string | null;
  note: string;
  billable: boolean;
  imageBase64: string;
}

type FormState = Record<string, Record<string, ItemState>>;

function initState(rooms: Room[]): FormState {
  const state: FormState = {};
  for (const room of rooms) {
    state[room.id] = {};
    for (const item of room.items) {
      state[room.id][item.id] = { conditionCodeId: null, note: '', billable: false, imageBase64: '' };
    }
  }
  return state;
}

export default function FormPage() {
  const { id } = useParams<{ id: string }>();
  const [form, setForm] = useState<DeployedForm | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [phase, setPhase] = useState<Phase>('name');
  const [workerName, setWorkerName] = useState('');
  const [roomIndex, setRoomIndex] = useState(0);
  const [formState, setFormState] = useState<FormState>({});

  useEffect(() => {
    if (!id) return;
    const f = getDeployedForm(id);
    if (!f) { setNotFound(true); return; }
    setForm(f);
    setFormState(initState(f.templateSnapshot.rooms));
  }, [id]);

  if (notFound) return <NotFound />;
  if (!form) return null;

  const tmpl = form.templateSnapshot;
  const rooms = tmpl.rooms;
  const currentRoom = rooms[roomIndex];

  function setItemState(roomId: string, itemId: string, patch: Partial<ItemState>) {
    setFormState(prev => ({
      ...prev,
      [roomId]: {
        ...prev[roomId],
        [itemId]: { ...prev[roomId][itemId], ...patch },
      },
    }));
  }

  function roomAnsweredCount(room: Room): number {
    return room.items.filter(i => formState[room.id]?.[i.id]?.conditionCodeId !== null).length;
  }

  function totalAnswered(): number {
    return rooms.reduce((s, r) => s + roomAnsweredCount(r), 0);
  }

  function totalItemCount(): number {
    return rooms.reduce((s, r) => s + r.items.length, 0);
  }

  function submit() {
    if (!form) return;
    const roomResponses: RoomResponse[] = rooms.map(room => ({
      roomId: room.id,
      roomName: room.name,
      items: room.items.map((item): ItemResponse => {
        const s = formState[room.id]?.[item.id];
        const cc = s?.conditionCodeId
          ? tmpl.conditionCodes.find(c => c.id === s.conditionCodeId)
          : null;
        return {
          itemId: item.id,
          itemName: item.name,
          conditionCodeId: s?.conditionCodeId ?? null,
          conditionCode: cc?.code ?? '',
          conditionLabel: cc?.label ?? '',
          note: s?.note ?? '',
          billable: s?.billable ?? false,
          imageBase64: s?.imageBase64 || undefined,
        };
      }),
    }));

    saveWorkerResponse({
      formId: form.id,
      workerName: workerName.trim(),
      rooms: roomResponses,
      submittedAt: new Date().toISOString(),
    });
    setPhase('done');
  }

  if (phase === 'name') {
    return (
      <NameScreen
        form={form}
        workerName={workerName}
        onNameChange={setWorkerName}
        onStart={() => { if (workerName.trim()) setPhase('filling'); }}
      />
    );
  }

  if (phase === 'done') {
    return (
      <DoneScreen
        totalAnswered={totalAnswered()}
        totalItems={totalItemCount()}
        billable={rooms.reduce(
          (s, r) => s + r.items.filter(i => formState[r.id]?.[i.id]?.billable).length,
          0
        )}
        onRestart={() => {
          setPhase('name');
          setWorkerName('');
          setRoomIndex(0);
          setFormState(initState(rooms));
        }}
      />
    );
  }

  return (
    <FillingScreen
      form={form}
      workerName={workerName}
      rooms={rooms}
      roomIndex={roomIndex}
      currentRoom={currentRoom}
      formState={formState}
      onSetItem={setItemState}
      onPrev={() => setRoomIndex(i => Math.max(0, i - 1))}
      onNext={() => {
        if (roomIndex < rooms.length - 1) {
          setRoomIndex(i => i + 1);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          submit();
        }
      }}
      roomAnsweredCount={roomAnsweredCount}
    />
  );
}

// ─── Name Screen ──────────────────────────────────────────────────────────────

function NameScreen({
  form,
  workerName,
  onNameChange,
  onStart,
}: {
  form: DeployedForm;
  workerName: string;
  onNameChange: (n: string) => void;
  onStart: () => void;
}) {
  return (
    <div className="min-h-screen bg-[#0f1923] flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-3 mb-10 justify-center">
          <div className="w-10 h-10 bg-orange-500 rounded-xl flex items-center justify-center">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <div>
            <p className="text-white font-bold text-lg leading-tight">Turns & Reno</p>
            <p className="text-slate-400 text-xs">Inspection Form</p>
          </div>
        </div>

        <div className="bg-white/5 rounded-2xl p-4 mb-6 border border-white/10">
          <p className="text-white font-semibold">{form.address}</p>
          <p className="text-slate-400 text-sm mt-0.5">
            {form.templateSnapshot.name} · {form.inspectionDate}
          </p>
          <div className="flex gap-3 mt-3">
            <span className="text-xs text-slate-400 bg-white/5 rounded px-2 py-1">
              {form.templateSnapshot.rooms.length} rooms
            </span>
            <span className="text-xs text-slate-400 bg-white/5 rounded px-2 py-1">
              {form.templateSnapshot.rooms.reduce((s, r) => s + r.items.length, 0)} items
            </span>
          </div>
        </div>

        <div className="mb-4">
          <label className="block text-sm text-slate-300 mb-2">Your Name</label>
          <input
            type="text"
            value={workerName}
            onChange={e => onNameChange(e.target.value)}
            placeholder="Enter your name"
            onKeyDown={e => e.key === 'Enter' && onStart()}
            autoFocus
            className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400"
          />
        </div>

        <button
          onClick={onStart}
          disabled={!workerName.trim()}
          className="w-full py-3.5 bg-orange-500 text-white rounded-xl font-semibold text-sm hover:bg-orange-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          Start Inspection →
        </button>

        <div className="mt-8">
          <p className="text-xs text-slate-500 uppercase tracking-wider mb-3">Rooms to inspect</p>
          <div className="space-y-1.5">
            {form.templateSnapshot.rooms.map((room, i) => (
              <div key={room.id} className="flex items-center gap-3 text-slate-400 text-sm">
                <span className="w-5 h-5 rounded-full bg-white/5 text-xs flex items-center justify-center flex-shrink-0">
                  {i + 1}
                </span>
                {room.name}
                <span className="ml-auto text-xs text-slate-600">{room.items.length} items</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Filling Screen ───────────────────────────────────────────────────────────

function FillingScreen({
  form,
  workerName,
  rooms,
  roomIndex,
  currentRoom,
  formState,
  onSetItem,
  onPrev,
  onNext,
  roomAnsweredCount,
}: {
  form: DeployedForm;
  workerName: string;
  rooms: Room[];
  roomIndex: number;
  currentRoom: Room;
  formState: FormState;
  onSetItem: (roomId: string, itemId: string, patch: Partial<ItemState>) => void;
  onPrev: () => void;
  onNext: () => void;
  roomAnsweredCount: (room: Room) => number;
}) {
  const tmpl = form.templateSnapshot;
  const answered = roomAnsweredCount(currentRoom);
  const total = currentRoom.items.length;
  const isLast = roomIndex === rooms.length - 1;

  return (
    <div className="min-h-screen bg-gray-50 pb-28">
      <header className="bg-white border-b border-gray-200 px-4 py-3 sticky top-0 z-10 shadow-sm">
        <div className="max-w-lg mx-auto">
          <div className="flex items-center justify-between mb-2">
            <div>
              <p className="text-xs text-gray-400">Room {roomIndex + 1} of {rooms.length}</p>
              <p className="font-bold text-gray-900 text-lg leading-tight">{currentRoom.name}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-500 font-medium">{workerName}</p>
              <p className="text-xs text-gray-400 truncate max-w-[140px]">{form.address}</p>
            </div>
          </div>
          <div className="flex gap-1">
            {rooms.map((room, i) => {
              const cnt = roomAnsweredCount(room);
              const tot = room.items.length;
              const done = cnt === tot && tot > 0;
              const active = i === roomIndex;
              return (
                <div
                  key={room.id}
                  className={`h-1.5 rounded-full flex-1 transition-colors ${
                    done ? 'bg-green-400' : active ? 'bg-orange-400' : 'bg-gray-200'
                  }`}
                />
              );
            })}
          </div>
        </div>
      </header>

      <div className="max-w-lg mx-auto px-4 py-4 space-y-3">
        {currentRoom.items.map((item, idx) => (
          <ItemCard
            key={item.id}
            item={item}
            index={idx}
            conditionCodes={tmpl.conditionCodes}
            state={formState[currentRoom.id]?.[item.id] ?? { conditionCodeId: null, note: '', billable: false, imageBase64: '' }}
            onChange={patch => onSetItem(currentRoom.id, item.id, patch)}
          />
        ))}
      </div>

      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-4 py-3 z-10">
        <div className="max-w-lg mx-auto">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs text-gray-500">{answered}/{total} answered</p>
            <div className="w-32 h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-orange-400 rounded-full transition-all"
                style={{ width: `${total > 0 ? (answered / total) * 100 : 0}%` }}
              />
            </div>
          </div>
          <div className="flex gap-3">
            {roomIndex > 0 && (
              <button
                onClick={onPrev}
                className="px-5 py-3 border border-gray-200 rounded-xl text-gray-600 text-sm font-medium hover:bg-gray-50"
              >
                ← Back
              </button>
            )}
            <button
              onClick={onNext}
              className={`flex-1 py-3 rounded-xl text-white text-sm font-semibold transition-colors ${
                answered === total && total > 0
                  ? 'bg-orange-500 hover:bg-orange-600'
                  : 'bg-gray-700 hover:bg-gray-800'
              }`}
            >
              {isLast
                ? `Submit${answered < total ? ` (${total - answered} unanswered)` : ' ✓'}`
                : `Next: ${rooms[roomIndex + 1]?.name ?? ''} →`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Item Card ────────────────────────────────────────────────────────────────

function ItemCard({
  item,
  index,
  conditionCodes,
  state,
  onChange,
}: {
  item: InspectionItem;
  index: number;
  conditionCodes: DeployedForm['templateSnapshot']['conditionCodes'];
  state: ItemState;
  onChange: (patch: Partial<ItemState>) => void;
}) {
  const activeCodes = conditionCodes.filter(c => item.conditionCodeIds.includes(c.id));
  const isAnswered = state.conditionCodeId !== null;

  return (
    <div
      className={`bg-white rounded-xl border p-4 transition-colors ${
        isAnswered ? 'border-green-200' : 'border-gray-200'
      }`}
    >
      <div className="flex items-start gap-3 mb-3">
        <div
          className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 text-xs font-bold transition-colors ${
            isAnswered ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'
          }`}
        >
          {isAnswered ? '✓' : index + 1}
        </div>
        <p className="font-medium text-gray-900 text-sm leading-snug">{item.name}</p>
      </div>

      <div className="flex flex-wrap gap-2 mb-2">
        {activeCodes.map(cc => {
          const selected = state.conditionCodeId === cc.id;
          return (
            <button
              key={cc.id}
              onClick={() => onChange({ conditionCodeId: selected ? null : cc.id })}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border-2 transition-all active:scale-95 ${
                selected ? 'text-white shadow-sm border-transparent' : 'bg-white border-current'
              }`}
              style={
                selected
                  ? { backgroundColor: cc.color, borderColor: cc.color }
                  : { color: cc.color }
              }
            >
              <span className="font-bold">{cc.code}</span>
              <span className="ml-1.5 font-normal opacity-90 hidden sm:inline">{cc.label}</span>
            </button>
          );
        })}
      </div>

      {isAnswered && item.allowNote && (
        <textarea
          value={state.note}
          onChange={e => onChange({ note: e.target.value })}
          placeholder="Add a note (optional)"
          rows={2}
          className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 mt-1 resize-none focus:outline-none focus:ring-1 focus:ring-orange-300 text-gray-700 placeholder-gray-300"
        />
      )}

      {isAnswered && item.allowPhoto && (
        <ImageUpload
          imageBase64={state.imageBase64}
          onChange={imageBase64 => onChange({ imageBase64 })}
        />
      )}
    </div>
  );
}

// ─── Image Upload ─────────────────────────────────────────────────────────────

function ImageUpload({
  imageBase64,
  onChange,
}: {
  imageBase64: string;
  onChange: (b64: string) => void;
}) {
  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const result = ev.target?.result;
      if (typeof result === 'string') onChange(result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  return (
    <div className="mt-2">
      {imageBase64 ? (
        <div className="relative inline-block">
          <img
            src={imageBase64}
            alt="Inspection photo"
            className="w-full max-w-xs rounded-lg border border-gray-200 object-cover"
            style={{ maxHeight: 200 }}
          />
          <button
            onClick={() => onChange('')}
            className="absolute top-1.5 right-1.5 w-6 h-6 bg-black/50 rounded-full text-white text-xs flex items-center justify-center hover:bg-black/70"
          >
            ✕
          </button>
        </div>
      ) : (
        <label className="flex items-center gap-2 px-3 py-2 border border-dashed border-gray-300 rounded-lg text-sm text-gray-500 cursor-pointer hover:border-violet-400 hover:text-violet-600 hover:bg-violet-50 transition-colors w-fit">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          Take / Upload Photo
          <input type="file" accept="image/*" capture="environment" onChange={handleFile} className="hidden" />
        </label>
      )}
    </div>
  );
}

// ─── Done Screen ──────────────────────────────────────────────────────────────

function DoneScreen({
  totalAnswered,
  totalItems,
  billable,
  onRestart,
}: {
  totalAnswered: number;
  totalItems: number;
  billable: number;
  onRestart: () => void;
}) {
  return (
    <div className="min-h-screen bg-[#0f1923] flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-sm text-center">
        <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h1 className="text-2xl font-bold text-white mb-2">Inspection Complete!</h1>
        <p className="text-slate-400 mb-8">Your responses have been submitted.</p>
        <div className="grid grid-cols-2 gap-3 mb-8">
          <div className="bg-white/5 rounded-xl p-4">
            <p className="text-2xl font-bold text-white">{totalAnswered}</p>
            <p className="text-slate-400 text-sm">of {totalItems} answered</p>
          </div>
          <div className="bg-white/5 rounded-xl p-4">
            <p className="text-2xl font-bold text-orange-400">{billable}</p>
            <p className="text-slate-400 text-sm">billable items</p>
          </div>
        </div>
        <button
          onClick={onRestart}
          className="w-full py-3.5 border border-white/20 text-white rounded-xl font-medium hover:bg-white/5 transition-colors text-sm"
        >
          Start Another Inspection
        </button>
      </div>
    </div>
  );
}

// ─── Not Found ────────────────────────────────────────────────────────────────

function NotFound() {
  return (
    <div className="min-h-screen bg-[#0f1923] flex flex-col items-center justify-center p-6 text-center">
      <p className="text-white text-xl font-semibold mb-2">Form not found</p>
      <p className="text-slate-400 text-sm">
        This form link may be invalid or expired. Ask your supervisor for the correct link.
      </p>
    </div>
  );
}
