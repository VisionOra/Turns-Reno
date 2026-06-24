import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { v4 as uuidv4 } from 'uuid';
import {
  getTemplate,
  saveTemplate,
  updateTemplate,
  getAllTemplates,
} from '@/lib/storage';
import { exportTemplate } from '@/lib/exporter';
import { parseExcel } from '@/lib/parser';
import {
  STANDARD_ROOM_NAMES,
  makeStandardRoom,
  makeDefaultTemplate,
} from '@/lib/defaults';
import type { Template, Room, InspectionItem, ConditionCode } from '@/lib/types';

export default function TemplateEditorPage() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const isNew = !id;

  const [template, setTemplate] = useState<Template>(() => {
    const defaults = makeDefaultTemplate();
    return { id: '', ...defaults, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  });
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [unsaved, setUnsaved] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  const [showRoomsModal, setShowRoomsModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showUploadGuide, setShowUploadGuide] = useState(false);
  const [showStructureGuide, setShowStructureGuide] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (id) {
      const t = getTemplate(id);
      if (t) {
        setTemplate(t);
        setSelectedRoomId(t.rooms[0]?.id ?? null);
      } else {
        navigate('/templates');
      }
    } else {
      const defaults = makeDefaultTemplate();
      const t: Template = { id: '', ...defaults, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      setTemplate(t);
      setSelectedRoomId(t.rooms[0]?.id ?? null);
      setUnsaved(true);
    }
  }, [id, navigate]);

  const selectedRoom = template.rooms.find(r => r.id === selectedRoomId) ?? null;

  function mutate(fn: (t: Template) => Template) {
    setTemplate(prev => fn(prev));
    setUnsaved(true);
  }

  function save() {
    const updated = { ...template, updatedAt: new Date().toISOString() };
    if (isNew || !template.id) {
      const newId = saveTemplate(updated);
      setTemplate(prev => ({ ...prev, id: newId }));
      navigate(`/templates/${newId}/edit`, { replace: true });
    } else {
      updateTemplate(template.id, updated);
    }
    setUnsaved(false);
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 2000);
  }

  function addStandardRoom(name: string) {
    const existing = template.rooms.find(r => r.name === name);
    if (existing) { setSelectedRoomId(existing.id); setShowRoomsModal(false); return; }
    const room = makeStandardRoom(name);
    mutate(t => ({ ...t, rooms: [...t.rooms, room] }));
    setSelectedRoomId(room.id);
    setShowRoomsModal(false);
  }

  function addCustomRoom() {
    const room: Room = { id: uuidv4(), name: 'New Room', items: [] };
    mutate(t => ({ ...t, rooms: [...t.rooms, room] }));
    setSelectedRoomId(room.id);
  }

  function importRooms(rooms: Room[]) {
    const copied = rooms.map(r => ({
      ...r,
      id: uuidv4(),
      items: r.items.map(i => ({ ...i, id: uuidv4() })),
    }));
    mutate(t => ({ ...t, rooms: [...t.rooms, ...copied] }));
    if (copied.length > 0) setSelectedRoomId(copied[0].id);
    setShowImportModal(false);
  }

  function deleteRoom(roomId: string) {
    if (template.rooms.length <= 1) return;
    mutate(t => ({ ...t, rooms: t.rooms.filter(r => r.id !== roomId) }));
    const other = template.rooms.find(r => r.id !== roomId);
    setSelectedRoomId(other?.id ?? null);
  }

  function updateRoomName(roomId: string, name: string) {
    mutate(t => ({ ...t, rooms: t.rooms.map(r => r.id === roomId ? { ...r, name } : r) }));
  }

  function addItem(roomId: string) {
    const item: InspectionItem = {
      id: uuidv4(),
      name: 'New Item',
      conditionCodeIds: template.conditionCodes.map(c => c.id),
      allowNote: true,
      allowPhoto: false,
      isBillable: true,
    };
    mutate(t => ({
      ...t,
      rooms: t.rooms.map(r => r.id === roomId ? { ...r, items: [...r.items, item] } : r),
    }));
  }

  function updateItem(roomId: string, itemId: string, patch: Partial<InspectionItem>) {
    mutate(t => ({
      ...t,
      rooms: t.rooms.map(r =>
        r.id === roomId
          ? { ...r, items: r.items.map(i => i.id === itemId ? { ...i, ...patch } : i) }
          : r
      ),
    }));
  }

  function toggleConditionCode(roomId: string, itemId: string, codeId: string) {
    const room = template.rooms.find(r => r.id === roomId);
    const item = room?.items.find(i => i.id === itemId);
    if (!item) return;
    const has = item.conditionCodeIds.includes(codeId);
    updateItem(roomId, itemId, {
      conditionCodeIds: has
        ? item.conditionCodeIds.filter(id => id !== codeId)
        : [...item.conditionCodeIds, codeId],
    });
  }

  function addConditionCode(roomId: string, itemId: string, label: string) {
    if (!label.trim()) return;
    const words = label.trim().split(/\s+/);
    const code = words.map(w => w[0]?.toUpperCase() ?? '').join('').slice(0, 3) || 'CC';
    const existing = template.conditionCodes.find(c => c.label.toLowerCase() === label.trim().toLowerCase());
    if (existing) {
      updateItem(roomId, itemId, {
        conditionCodeIds: [...(template.rooms.find(r => r.id === roomId)?.items.find(i => i.id === itemId)?.conditionCodeIds ?? []), existing.id],
      });
      return;
    }
    const newCode: ConditionCode = { id: uuidv4(), code, label: label.trim(), color: '#6B7280' };
    mutate(t => {
      const updated = {
        ...t,
        conditionCodes: [...t.conditionCodes, newCode],
        rooms: t.rooms.map(r =>
          r.id === roomId
            ? { ...r, items: r.items.map(i => i.id === itemId ? { ...i, conditionCodeIds: [...i.conditionCodeIds, newCode.id] } : i) }
            : r
        ),
      };
      return updated;
    });
  }

  function deleteItem(roomId: string, itemId: string) {
    mutate(t => ({
      ...t,
      rooms: t.rooms.map(r =>
        r.id === roomId ? { ...r, items: r.items.filter(i => i.id !== itemId) } : r
      ),
    }));
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      let result;
      if (file.name.toLowerCase().endsWith('.csv')) {
        const text = await file.text();
        result = parseExcel(text, file.name);
      } else {
        const buffer = await file.arrayBuffer();
        result = parseExcel(buffer, file.name);
      }
      mutate(t => ({
        ...t,
        name: result.name || t.name,
        version: result.version || t.version,
        rooms: result.rooms.length > 0 ? result.rooms : t.rooms,
        conditionCodes: result.conditionCodes.length > 0 ? result.conditionCodes : t.conditionCodes,
      }));
      if (result.rooms.length > 0) setSelectedRoomId(result.rooms[0].id);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to parse file');
    }
    e.target.value = '';
    setShowUploadGuide(false);
  }

  return (
    <div className="flex flex-col h-screen bg-[#F8F7F4]">
      {/* Toolbar */}
      <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center gap-4 flex-shrink-0">
        <button
          onClick={() => navigate('/templates')}
          className="flex items-center gap-1.5 text-gray-500 hover:text-gray-800 text-sm"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Templates
        </button>
        <div className="h-5 w-px bg-gray-200" />
        <input
          value={template.name}
          onChange={e => mutate(t => ({ ...t, name: e.target.value }))}
          className="font-semibold text-gray-900 bg-transparent border-none outline-none text-sm focus:ring-0 min-w-0 flex-1"
          placeholder="Template name"
        />
        <input
          value={template.version}
          onChange={e => mutate(t => ({ ...t, version: e.target.value }))}
          className="text-sm text-gray-500 bg-transparent border border-gray-200 rounded-md px-2 py-1 outline-none focus:ring-1 focus:ring-orange-400 w-24 text-center"
          placeholder="Version"
        />
        <div className="flex items-center gap-2 ml-auto">
          <button
            onClick={() => setShowUploadGuide(true)}
            className="flex items-center gap-2 px-3 py-1.5 text-sm border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
            Upload Excel
          </button>
          <button
            onClick={() => exportTemplate({ ...template, id: template.id || 'draft' })}
            className="flex items-center gap-2 px-3 py-1.5 text-sm border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Download Excel
          </button>
          <button
            onClick={save}
            className={`flex items-center gap-2 px-4 py-1.5 text-sm rounded-lg font-medium transition-colors ${
              savedFlash ? 'bg-green-500 text-white'
              : unsaved ? 'bg-orange-500 text-white hover:bg-orange-600'
              : 'bg-gray-100 text-gray-500 cursor-default'
            }`}
          >
            {savedFlash ? '✓ Saved' : unsaved ? 'Save' : 'Saved'}
          </button>
        </div>
        <input ref={fileInputRef} type="file" accept=".xlsx,.xls,.csv" onChange={handleFileUpload} className="hidden" />
      </header>

      {/* Body */}
      <div className="flex flex-1 overflow-hidden">
        {/* Room sidebar */}
        <aside className="w-64 bg-white border-r border-gray-200 flex flex-col flex-shrink-0">
          <div className="px-4 py-3 border-b border-gray-100">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
              Rooms ({template.rooms.length})
            </p>
          </div>
          <div className="flex-1 overflow-y-auto py-2">
            {template.rooms.map(room => (
              <RoomRow
                key={room.id}
                room={room}
                isSelected={room.id === selectedRoomId}
                onClick={() => setSelectedRoomId(room.id)}
                onDelete={() => deleteRoom(room.id)}
              />
            ))}
          </div>
          <div className="p-3 border-t border-gray-100 space-y-2">
            <button
              onClick={() => setShowRoomsModal(true)}
              className="w-full flex items-center justify-center gap-2 py-2 text-sm text-orange-600 bg-orange-50 rounded-lg hover:bg-orange-100 font-medium"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              Add Standard Room
            </button>
            <button
              onClick={() => setShowImportModal(true)}
              className="w-full flex items-center justify-center gap-2 py-2 text-sm text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 font-medium"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              Import from Template
            </button>
            <button
              onClick={addCustomRoom}
              className="w-full py-2 text-sm text-gray-500 border border-gray-200 rounded-lg hover:bg-gray-50"
            >
              Add Custom Room
            </button>
          </div>
        </aside>

        {/* Item editor */}
        <section className="flex-1 overflow-y-auto">
          {selectedRoom ? (
            <ItemEditor
              room={selectedRoom}
              conditionCodes={template.conditionCodes}
              onRoomNameChange={name => updateRoomName(selectedRoom.id, name)}
              onAddItem={() => addItem(selectedRoom.id)}
              onUpdateItem={(itemId, patch) => updateItem(selectedRoom.id, itemId, patch)}
              onToggleCode={(itemId, codeId) => toggleConditionCode(selectedRoom.id, itemId, codeId)}
              onAddConditionCode={(itemId, label) => addConditionCode(selectedRoom.id, itemId, label)}
              onDeleteItem={itemId => deleteItem(selectedRoom.id, itemId)}
            />
          ) : (
            <div className="flex items-center justify-center h-full text-gray-400">
              <div className="text-center">
                <svg className="w-12 h-12 mx-auto mb-3 text-gray-200" fill="none" stroke="currentColor" strokeWidth={1} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                </svg>
                <p>Select a room to edit items</p>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Standard Rooms Modal */}
      {showRoomsModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-gray-900">Add Standard Room</h2>
              <button onClick={() => setShowRoomsModal(false)} className="text-gray-400 hover:text-gray-600">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <p className="text-sm text-gray-500 mb-4">Pre-loaded with standard inspection items for each room type.</p>
            <div className="grid grid-cols-2 gap-2">
              {STANDARD_ROOM_NAMES.map(name => {
                const alreadyAdded = template.rooms.some(r => r.name === name);
                return (
                  <button
                    key={name}
                    onClick={() => addStandardRoom(name)}
                    className={`py-2.5 px-3 text-sm rounded-lg border text-left transition-colors ${
                      alreadyAdded
                        ? 'bg-green-50 border-green-200 text-green-700'
                        : 'border-gray-200 text-gray-700 hover:bg-orange-50 hover:border-orange-200 hover:text-orange-700'
                    }`}
                  >
                    {alreadyAdded && <span className="mr-1">✓</span>}
                    {name}
                  </button>
                );
              })}
            </div>
            <button onClick={() => setShowRoomsModal(false)} className="mt-4 w-full py-2 text-sm text-gray-500 border border-gray-200 rounded-lg hover:bg-gray-50">
              Done
            </button>
          </div>
        </div>
      )}

      {/* Import from Template Modal */}
      {showImportModal && (
        <ImportFromTemplateModal
          currentTemplateId={template.id}
          onImport={importRooms}
          onClose={() => setShowImportModal(false)}
        />
      )}

      {/* Upload Guide Modal */}
      {showUploadGuide && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-xl p-6 my-4">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-gray-900">Upload Excel Template</h2>
              <button onClick={() => { setShowUploadGuide(false); setShowStructureGuide(false); }} className="text-gray-400 hover:text-gray-600">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Recommended path */}
            <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 mb-5">
              <p className="text-sm font-semibold text-orange-800 mb-1">Easiest approach</p>
              <p className="text-xs text-orange-700">
                Click <strong>"Download First"</strong> → edit that file in Excel → re-upload. The format is already correct.
              </p>
            </div>

            {/* Format guide — collapsible */}
            <div className="mb-5 border border-gray-100 rounded-xl overflow-hidden">
              <button
                onClick={() => setShowStructureGuide(v => !v)}
                className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors"
              >
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">How to structure your file</p>
                <svg
                  className={`w-4 h-4 text-gray-400 transition-transform ${showStructureGuide ? 'rotate-180' : ''}`}
                  fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {showStructureGuide && (
                <div className="px-4 py-4 space-y-3">
                  {/* Rooms */}
                  <div className="flex gap-3">
                    <div className="w-6 h-6 rounded-full bg-slate-100 text-slate-600 text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">1</div>
                    <div>
                      <p className="text-sm font-medium text-gray-800">Rooms = Sections</p>
                      <p className="text-xs text-gray-500 mt-0.5">Column A: write <code className="bg-gray-100 px-1 rounded">SECTION</code> → Column B: room name</p>
                      <div className="mt-1.5 bg-gray-50 rounded-lg p-2 font-mono text-xs text-gray-600 border border-gray-100">
                        <div><span className="text-orange-600">SECTION</span>  &nbsp; Living Room</div>
                        <div><span className="text-orange-600">SECTION</span>  &nbsp; Kitchen</div>
                      </div>
                    </div>
                  </div>

                  {/* Items */}
                  <div className="flex gap-3">
                    <div className="w-6 h-6 rounded-full bg-slate-100 text-slate-600 text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">2</div>
                    <div>
                      <p className="text-sm font-medium text-gray-800">Items go under their room</p>
                      <p className="text-xs text-gray-500 mt-0.5">Column A: write <code className="bg-gray-100 px-1 rounded">QUESTION</code> → Column B: item name → rest: options</p>
                      <div className="mt-1.5 bg-gray-50 rounded-lg p-2 font-mono text-xs text-gray-600 border border-gray-100">
                        <div><span className="text-blue-600">QUESTION</span> &nbsp; Walls &nbsp; <span className="text-gray-400">NOTE &nbsp; BILLABLE</span></div>
                        <div><span className="text-blue-600">QUESTION</span> &nbsp; Flooring &nbsp; <span className="text-gray-400">NOTE</span></div>
                      </div>
                    </div>
                  </div>

                  {/* Optional columns */}
                  <div className="flex gap-3">
                    <div className="w-6 h-6 rounded-full bg-slate-100 text-slate-600 text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">3</div>
                    <div>
                      <p className="text-sm font-medium text-gray-800">Optional column keywords</p>
                      <div className="mt-1.5 flex flex-wrap gap-2">
                        {[
                          { kw: 'NOTE', desc: 'enables note field for workers' },
                          { kw: 'PHOTO', desc: 'enables image upload' },
                          { kw: 'BILLABLE', desc: 'admin can mark item billable' },
                        ].map(({ kw, desc }) => (
                          <div key={kw} className="flex items-center gap-1.5 bg-gray-50 border border-gray-100 rounded-lg px-2.5 py-1.5">
                            <code className="text-xs font-bold text-gray-700">{kw}</code>
                            <span className="text-xs text-gray-400">— {desc}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Full example */}
                  <div className="flex gap-3">
                    <div className="w-6 h-6 rounded-full bg-slate-100 text-slate-600 text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">4</div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-800">Full example</p>
                      <div className="mt-1.5 bg-gray-50 rounded-lg p-2 font-mono text-xs border border-gray-100 overflow-x-auto">
                        <div className="text-gray-400">A &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; B &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; C &nbsp;&nbsp;&nbsp; D</div>
                        <div className="border-t border-gray-200 mt-1 pt-1">
                          <div><span className="text-orange-600">FORM_NAME</span> &nbsp; My Inspection</div>
                          <div><span className="text-orange-600">VERSION</span> &nbsp;&nbsp; V1.0</div>
                          <div className="text-gray-300">—</div>
                          <div><span className="text-orange-600">SECTION</span> &nbsp;&nbsp; Living Room</div>
                          <div><span className="text-blue-600">QUESTION</span> &nbsp; Walls &nbsp;&nbsp;&nbsp;&nbsp; NOTE &nbsp; BILLABLE</div>
                          <div><span className="text-blue-600">QUESTION</span> &nbsp; Flooring &nbsp; NOTE</div>
                          <div className="text-gray-300">—</div>
                          <div><span className="text-orange-600">SECTION</span> &nbsp;&nbsp; Kitchen</div>
                          <div><span className="text-blue-600">QUESTION</span> &nbsp; Cabinets &nbsp; NOTE &nbsp; PHOTO</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <p className="text-xs text-gray-400 mb-4">
              Supported formats: <code className="bg-gray-100 px-1 rounded">.xlsx</code> &nbsp; <code className="bg-gray-100 px-1 rounded">.xls</code> &nbsp; <code className="bg-gray-100 px-1 rounded">.csv</code>
              &nbsp;·&nbsp;
              <a
                href="/templates/sample-quick-check.csv"
                download="sample-quick-check.csv"
                className="text-blue-500 hover:underline"
              >
                Download sample CSV
              </a>
            </p>

            <div className="flex gap-3">
              <button
                onClick={() => { exportTemplate({ ...template, id: template.id || 'draft' }); setShowUploadGuide(false); }}
                className="flex-1 py-2.5 text-sm border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50"
              >
                Download First
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 py-2.5 text-sm bg-orange-500 text-white rounded-lg font-medium hover:bg-orange-600"
              >
                Choose File
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Room row ─────────────────────────────────────────────────────────────────

function RoomRow({ room, isSelected, onClick, onDelete }: {
  room: Room; isSelected: boolean; onClick: () => void; onDelete: () => void;
}) {
  return (
    <div
      className={`group flex items-center gap-2 mx-2 px-3 py-2.5 rounded-lg cursor-pointer transition-colors ${
        isSelected
          ? 'bg-orange-50 border-l-2 border-orange-500 pl-[10px] text-orange-700'
          : 'text-gray-600 hover:bg-gray-50'
      }`}
      onClick={onClick}
    >
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{room.name}</p>
        <p className="text-xs text-gray-400">{room.items.length} items</p>
      </div>
      <button
        onClick={e => { e.stopPropagation(); onDelete(); }}
        className="opacity-0 group-hover:opacity-100 p-1 rounded text-gray-300 hover:text-red-500 transition-opacity"
      >
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}

// ─── Item editor panel ────────────────────────────────────────────────────────

function ItemEditor({
  room, conditionCodes, onRoomNameChange, onAddItem,
  onUpdateItem, onToggleCode, onAddConditionCode, onDeleteItem,
}: {
  room: Room;
  conditionCodes: ConditionCode[];
  onRoomNameChange: (name: string) => void;
  onAddItem: () => void;
  onUpdateItem: (itemId: string, patch: Partial<InspectionItem>) => void;
  onToggleCode: (itemId: string, codeId: string) => void;
  onAddConditionCode: (itemId: string, label: string) => void;
  onDeleteItem: (itemId: string) => void;
}) {
  return (
    <div className="p-6 max-w-3xl">
      <div className="flex items-center gap-3 mb-6">
        <input
          value={room.name}
          onChange={e => onRoomNameChange(e.target.value)}
          className="text-xl font-bold text-gray-900 bg-transparent border-b-2 border-transparent focus:border-orange-400 focus:outline-none pb-0.5 flex-1"
        />
        <span className="text-sm text-gray-400">{room.items.length} items</span>
      </div>

      <div className="space-y-3">
        {room.items.map((item, idx) => (
          <ItemCard
            key={item.id}
            item={item}
            index={idx}
            conditionCodes={conditionCodes}
            onNameChange={name => onUpdateItem(item.id, { name })}
            onToggleCode={codeId => onToggleCode(item.id, codeId)}
            onAddConditionCode={label => onAddConditionCode(item.id, label)}
            onToggleNote={() => onUpdateItem(item.id, { allowNote: !item.allowNote })}
            onTogglePhoto={() => onUpdateItem(item.id, { allowPhoto: !item.allowPhoto })}
            onDelete={() => onDeleteItem(item.id)}
          />
        ))}
      </div>

      {room.items.length === 0 && (
        <div className="py-10 text-center text-gray-400 border-2 border-dashed border-gray-200 rounded-xl">
          <p className="text-sm">No items yet — add inspection items below.</p>
        </div>
      )}

      <button
        onClick={onAddItem}
        className="mt-4 flex items-center gap-2 px-4 py-2.5 text-sm text-orange-600 bg-orange-50 rounded-lg hover:bg-orange-100 transition-colors font-medium border border-orange-100"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
        </svg>
        Add Item
      </button>
    </div>
  );
}

// ─── Item card (new design) ───────────────────────────────────────────────────

function ItemCard({
  item, index, conditionCodes, onNameChange,
  onToggleCode, onAddConditionCode, onToggleNote, onTogglePhoto, onDelete,
}: {
  item: InspectionItem;
  index: number;
  conditionCodes: ConditionCode[];
  onNameChange: (n: string) => void;
  onToggleCode: (id: string) => void;
  onAddConditionCode: (label: string) => void;
  onToggleNote: () => void;
  onTogglePhoto: () => void;
  onDelete: () => void;
}) {
  const [showAddCond, setShowAddCond] = useState(false);
  const [newCondLabel, setNewCondLabel] = useState('');

  function submitNewCond() {
    if (!newCondLabel.trim()) return;
    onAddConditionCode(newCondLabel.trim());
    setNewCondLabel('');
    setShowAddCond(false);
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 hover:border-gray-300 transition-colors">
      {/* Header row */}
      <div className="flex items-center gap-3 mb-4">
        <span className="w-6 h-6 flex-shrink-0 rounded-full bg-gray-100 text-gray-400 text-xs font-bold flex items-center justify-center">
          {index + 1}
        </span>
        <input
          value={item.name}
          onChange={e => onNameChange(e.target.value)}
          className="flex-1 text-sm font-semibold text-gray-800 bg-transparent border-none outline-none focus:ring-0"
          placeholder="Item name"
        />
        <button
          onClick={onDelete}
          className="p-1.5 rounded text-gray-300 hover:text-red-500 hover:bg-red-50 transition-colors"
          title="Remove item"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      </div>

      {/* Condition options */}
      <div className="mb-3">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
          Condition Options
        </p>
        <div className="flex flex-wrap gap-1.5">
          {conditionCodes.map(cc => {
            const active = item.conditionCodeIds.includes(cc.id);
            return (
              <button
                key={cc.id}
                onClick={() => onToggleCode(cc.id)}
                title={active ? `Remove "${cc.label}"` : `Add "${cc.label}"`}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs border transition-all ${
                  active
                    ? 'bg-slate-100 text-slate-700 border-slate-300'
                    : 'bg-white text-gray-300 border-gray-100 hover:border-gray-300 hover:text-gray-500'
                }`}
              >
                {active && (
                  <svg className="w-3 h-3 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                )}
                <span className="font-medium opacity-60 mr-0.5">{cc.code}</span>
                {cc.label}
              </button>
            );
          })}

          {showAddCond ? (
            <div className="flex items-center gap-1.5">
              <input
                autoFocus
                value={newCondLabel}
                onChange={e => setNewCondLabel(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') submitNewCond(); if (e.key === 'Escape') setShowAddCond(false); }}
                placeholder="e.g. Refinish"
                className="text-xs border border-gray-300 rounded-lg px-2.5 py-1 outline-none focus:ring-1 focus:ring-orange-300 w-32"
              />
              <button onClick={submitNewCond} className="text-xs px-2.5 py-1 bg-gray-800 text-white rounded-lg hover:bg-gray-700">Add</button>
              <button onClick={() => setShowAddCond(false)} className="text-xs text-gray-400 hover:text-gray-600">✕</button>
            </div>
          ) : (
            <button
              onClick={() => setShowAddCond(true)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs border border-dashed border-gray-300 text-gray-400 hover:border-gray-500 hover:text-gray-600 transition-colors"
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              Add Condition
            </button>
          )}
        </div>
      </div>

      {/* Tags row */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs text-gray-400">Tags:</span>

        {/* Note tag */}
        {item.allowNote ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs bg-blue-50 text-blue-600 border border-blue-100">
            <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            Note
            <button onClick={onToggleNote} className="ml-0.5 text-blue-300 hover:text-blue-600 font-bold leading-none" title="Remove note">×</button>
          </span>
        ) : (
          <button
            onClick={onToggleNote}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs border border-dashed border-gray-200 text-gray-400 hover:border-blue-300 hover:text-blue-500 transition-colors"
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Note
          </button>
        )}

        {/* Image tag */}
        {item.allowPhoto ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs bg-violet-50 text-violet-600 border border-violet-100">
            <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            Image
            <button onClick={onTogglePhoto} className="ml-0.5 text-violet-300 hover:text-violet-600 font-bold leading-none" title="Remove image">×</button>
          </span>
        ) : (
          <button
            onClick={onTogglePhoto}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs border border-dashed border-gray-200 text-gray-400 hover:border-violet-300 hover:text-violet-500 transition-colors"
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Image
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Import from Template Modal ───────────────────────────────────────────────

function ImportFromTemplateModal({
  currentTemplateId,
  onImport,
  onClose,
}: {
  currentTemplateId: string;
  onImport: (rooms: Room[]) => void;
  onClose: () => void;
}) {
  const allTemplates = getAllTemplates().filter(t => t.id !== currentTemplateId);
  const [selectedTemplateId, setSelectedTemplateId] = useState(allTemplates[0]?.id ?? '');
  const [selectedRoomIds, setSelectedRoomIds] = useState<Set<string>>(new Set());

  const sourceTemplate = allTemplates.find(t => t.id === selectedTemplateId) ?? null;

  function toggleRoom(roomId: string) {
    setSelectedRoomIds(prev => {
      const next = new Set(prev);
      if (next.has(roomId)) next.delete(roomId); else next.add(roomId);
      return next;
    });
  }

  function selectAll() {
    setSelectedRoomIds(new Set(sourceTemplate?.rooms.map(r => r.id) ?? []));
  }

  function handleImport() {
    if (!sourceTemplate) return;
    const rooms = sourceTemplate.rooms.filter(r => selectedRoomIds.has(r.id));
    onImport(rooms);
  }

  if (allTemplates.length === 0) {
    return (
      <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 text-center">
          <p className="text-gray-600 mb-4">No other templates to import from yet.</p>
          <button onClick={onClose} className="px-4 py-2 bg-gray-100 rounded-lg text-sm text-gray-600">Close</button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-gray-900">Import Rooms from Template</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Template picker */}
        <div className="mb-4">
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Source Template</label>
          <div className="flex flex-wrap gap-2">
            {allTemplates.map(t => (
              <button
                key={t.id}
                onClick={() => { setSelectedTemplateId(t.id); setSelectedRoomIds(new Set()); }}
                className={`px-3 py-1.5 rounded-lg text-sm border transition-colors ${
                  selectedTemplateId === t.id
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'border-gray-200 text-gray-600 hover:border-blue-300'
                }`}
              >
                {t.name}
              </button>
            ))}
          </div>
        </div>

        {/* Room list */}
        {sourceTemplate && (
          <>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Rooms to Import</label>
              <button onClick={selectAll} className="text-xs text-blue-600 hover:underline">Select all</button>
            </div>
            <div className="border border-gray-200 rounded-xl overflow-hidden mb-5 max-h-56 overflow-y-auto">
              {sourceTemplate.rooms.map(room => (
                <label
                  key={room.id}
                  className="flex items-center gap-3 px-4 py-2.5 border-b border-gray-100 last:border-b-0 cursor-pointer hover:bg-gray-50"
                >
                  <input
                    type="checkbox"
                    checked={selectedRoomIds.has(room.id)}
                    onChange={() => toggleRoom(room.id)}
                    className="w-4 h-4 accent-blue-600 rounded"
                  />
                  <span className="text-sm text-gray-700">{room.name}</span>
                  <span className="ml-auto text-xs text-gray-400">{room.items.length} items</span>
                </label>
              ))}
            </div>
          </>
        )}

        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-2.5 border border-gray-200 rounded-lg text-gray-600 text-sm hover:bg-gray-50">
            Cancel
          </button>
          <button
            onClick={handleImport}
            disabled={selectedRoomIds.size === 0}
            className="flex-1 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Import {selectedRoomIds.size > 0 ? `${selectedRoomIds.size} Room${selectedRoomIds.size > 1 ? 's' : ''}` : 'Rooms'}
          </button>
        </div>
      </div>
    </div>
  );
}
