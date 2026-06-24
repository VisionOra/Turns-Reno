import * as XLSX from 'xlsx';
import { v4 as uuidv4 } from 'uuid';
import { DEFAULT_CONDITION_CODES, makeStandardRoom } from './defaults';
import type { Template, ConditionCode, Room, InspectionItem } from './types';

type Row = (string | number | boolean | null | undefined)[];
type ParseResult = Omit<Template, 'id' | 'createdAt' | 'updatedAt'>;

function norm(val: unknown): string {
  return val != null ? String(val).trim() : '';
}

// ─── Format detection ────────────────────────────────────────────────────────

function isCleanFormat(rows: Row[]): boolean {
  return rows.slice(0, 5).some(r => norm(r[0]).toUpperCase() === 'FORM_NAME');
}

function isSheet1Format(rows: Row[]): boolean {
  return rows.some(r =>
    r.some(c => norm(c).toLowerCase() === 'inspection item') &&
    r.some(c => norm(c).toLowerCase() === 'condition') &&
    r.some(c => norm(c).toLowerCase() === 'billable')
  );
}

function isNativeFormat(rows: Row[]): boolean {
  return rows.some(r =>
    r.some(c => norm(c) === 'Main Sections' || norm(c).toLowerCase() === 'selection criteria')
  );
}

// ─── Clean format parser ─────────────────────────────────────────────────────

function parseClean(rows: Row[]): ParseResult {
  let name = 'Inspection Template';
  let version = 'V1.0';
  const conditionCodes: ConditionCode[] = [];
  const rooms: Room[] = [];
  let currentRoom: Room | null = null;

  for (const row of rows) {
    const key = norm(row[0]).toUpperCase();

    if (key === 'FORM_NAME') { name = norm(row[1]) || name; continue; }
    if (key === 'VERSION') { version = norm(row[1]) || version; continue; }
    if (key === 'CONDITION_CODES') {
      const raw = norm(row[1]);
      if (raw) {
        raw.split('|').forEach(entry => {
          const [code, ...rest] = entry.split(':');
          const label = rest.join(':').trim();
          if (code && label) {
            const defaults = DEFAULT_CONDITION_CODES.find(d => d.code.trim() === code.trim());
            conditionCodes.push({
              id: defaults?.id ?? uuidv4(),
              code: code.trim(),
              label,
              color: defaults?.color ?? '#6B7280',
            });
          }
        });
      }
      continue;
    }
    if (key === 'SECTION') {
      const roomName = norm(row[1]);
      if (!roomName) continue;
      currentRoom = { id: uuidv4(), name: roomName, items: [] };
      rooms.push(currentRoom);
      continue;
    }
    if (key === 'QUESTION' && currentRoom) {
      const itemName = norm(row[1]);
      if (!itemName) continue;
      const allCodes = conditionCodes.length > 0 ? conditionCodes : DEFAULT_CONDITION_CODES;
      const ccIds = allCodes.map(c => c.id);
      let allowNote = false;
      let allowPhoto = false;
      let isBillable = false;
      for (let i = 2; i < row.length; i++) {
        const v = norm(row[i]).toUpperCase();
        if (v === 'NOTE' || v === 'COMMENT') allowNote = true;
        else if (v === 'PHOTO') allowPhoto = true;
        else if (v === 'BILLABLE') isBillable = true;
      }
      const item: InspectionItem = {
        id: uuidv4(),
        name: itemName,
        conditionCodeIds: ccIds,
        allowNote,
        allowPhoto,
        isBillable,
      };
      currentRoom.items.push(item);
    }
  }

  return {
    name,
    version,
    conditionCodes: conditionCodes.length > 0 ? conditionCodes : DEFAULT_CONDITION_CODES,
    rooms,
  };
}

// ─── Sheet1 format parser (two-column layout with Inspection Item/Condition/Billable headers) ─

function parseSheet1(rows: Row[], sheetName: string): ParseResult {
  const rooms: Room[] = [];
  let currentRoom: Room | null = null;

  for (const row of rows) {
    const vals = row.map(c => norm(c));

    // Skip header rows
    if (vals.some(v => v.toLowerCase() === 'inspection item')) continue;

    // Find item column (left side, typically col B = index 1 or 2)
    const leftItemIdx = vals.findIndex((v, i) =>
      i <= 3 && v.length > 0 && v.toLowerCase() !== 'condition' &&
      v.toLowerCase() !== 'note' && v.toLowerCase() !== 'billable'
    );
    if (leftItemIdx === -1) continue;

    const itemName = vals[leftItemIdx];
    if (!itemName) continue;

    // If the rest of columns around this row are empty → it's a room header
    const conditionVal = vals[leftItemIdx + 1] ?? '';
    const noteVal = vals[leftItemIdx + 2] ?? '';
    const billableVal = vals[leftItemIdx + 3] ?? '';

    const isEmpty = !conditionVal && !noteVal && !billableVal;

    if (isEmpty || conditionVal.toLowerCase() === 'condition') {
      // Room header
      currentRoom = { id: uuidv4(), name: itemName, items: [] };
      rooms.push(currentRoom);
    } else if (currentRoom) {
      // Item row
      const item: InspectionItem = {
        id: uuidv4(),
        name: itemName,
        conditionCodeIds: DEFAULT_CONDITION_CODES.map(c => c.id),
        allowNote: true,
        allowPhoto: false,
        isBillable: true,
      };
      currentRoom.items.push(item);
    }
  }

  return {
    name: sheetName || 'Inspection Template',
    version: 'V1.0',
    conditionCodes: DEFAULT_CONDITION_CODES,
    rooms: rooms.filter(r => r.items.length > 0),
  };
}

// ─── Native format parser (Main Sections style) ──────────────────────────────

const SKIP_VALS = new Set(['subsections', 'selection criteria', 'notes', 'general room photos']);

function looksLikeOption(v: string): boolean {
  if (!v || v.length > 20) return false;
  const l = v.toLowerCase();
  return (
    ['acceptable', 'clean', 't/u', 'full paint', 'paint', 'repair', 'replace', 'touch up', 'n/a', 'refinish', 'repaint'].includes(l) ||
    (v.length <= 12 && !/[+()]/.test(v))
  );
}

function parseNative(rows: Row[]): ParseResult {
  const rooms: Room[] = [];
  let currentRoom: Room | null = null;

  for (const row of rows) {
    const mainIdx = row.findIndex(c => norm(c) === 'Main Sections');
    if (mainIdx !== -1) {
      let name = '';
      for (let j = mainIdx + 1; j < row.length; j++) {
        const v = norm(row[j]);
        if (v) { name = v; break; }
      }
      if (name) {
        currentRoom = { id: uuidv4(), name, items: [] };
        rooms.push(currentRoom);
      }
      continue;
    }

    const nonEmpty = row.filter(c => norm(c).length > 0);
    if (nonEmpty.length === 1) {
      const v = norm(nonEmpty[0]);
      if (v.includes('/') && v.length > 5 && v.length < 80) {
        currentRoom = { id: uuidv4(), name: v, items: [] };
        rooms.push(currentRoom);
        continue;
      }
    }

    if (!currentRoom) continue;

    for (const colIdx of [3, 2, 4]) {
      const label = norm(row[colIdx]);
      if (!label || label.length > 40 || SKIP_VALS.has(label.toLowerCase())) continue;
      const nextVal = norm(row[colIdx + 1]);
      if (!nextVal || !looksLikeOption(nextVal)) continue;
      currentRoom.items.push({
        id: uuidv4(),
        name: label,
        conditionCodeIds: DEFAULT_CONDITION_CODES.map(c => c.id),
        allowNote: true,
        allowPhoto: false,
        isBillable: true,
      });
      break;
    }
  }

  return {
    name: 'Construction Inspection',
    version: 'V1.0',
    conditionCodes: DEFAULT_CONDITION_CODES,
    rooms: rooms.filter(r => r.items.length > 0),
  };
}

// ─── Public API ──────────────────────────────────────────────────────────────

export function parseExcel(input: ArrayBuffer | string, filename = ''): ParseResult {
  const isCsv = filename.toLowerCase().endsWith('.csv');
  const wb = isCsv
    ? XLSX.read(input as string, { type: 'string' })
    : XLSX.read(input as ArrayBuffer, { type: 'array' });

  for (const sheetName of wb.SheetNames) {
    const ws = wb.Sheets[sheetName];
    const rows: Row[] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null });

    if (isCleanFormat(rows)) return parseClean(rows);
    if (isNativeFormat(rows)) return parseNative(rows);
    if (isSheet1Format(rows)) return parseSheet1(rows, sheetName);
  }

  // Fallback: try to build something useful from the first sheet
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows: Row[] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null });

  // Last resort: attempt Sheet1 parse anyway
  const result = parseSheet1(rows, wb.SheetNames[0]);
  if (result.rooms.length > 0) return result;

  throw new Error('Template format not recognized. Please use the downloadable template as a guide.');
}

export function buildTemplateFromRoomNames(roomNames: string[]): ParseResult {
  return {
    name: 'New Inspection Template',
    version: 'V1.0',
    conditionCodes: DEFAULT_CONDITION_CODES,
    rooms: roomNames.map(makeStandardRoom),
  };
}
