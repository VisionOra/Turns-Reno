import * as XLSX from 'xlsx';
import { v4 as uuidv4 } from 'uuid';
import type { ParsedForm, FormSection, QuestionOption } from './types';

type Row = (string | number | boolean | null | undefined)[];

function id() {
  return uuidv4();
}

function norm(val: unknown): string {
  return val != null ? String(val).trim() : '';
}

function toOption(label: string): QuestionOption {
  return { label, value: label.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_/]/g, '') };
}

function buildSection(name: string): FormSection {
  const clean = name.replace(/\(.*?\)/g, '').trim();
  const roomOptions = clean.includes('/')
    ? clean.split('/').map(r => r.trim()).filter(Boolean)
    : [clean];
  return {
    id: id(),
    name: clean,
    questions: [],
    isRepeatable: roomOptions.length > 1,
    roomOptions,
  };
}

// ------- Format 1: Clean (our downloadable template) -------
// Row[0] = keyword: FORM_NAME | TEMPLATE_ID | SECTION | QUESTION
function isCleanFormat(rows: Row[]): boolean {
  return rows.slice(0, 3).some(r => norm(r[0]) === 'FORM_NAME');
}

function parseClean(rows: Row[]): ParsedForm {
  let formName = 'Untitled Form';
  let templateId = 'custom';
  const sections: FormSection[] = [];
  let current: FormSection | null = null;

  for (const row of rows) {
    const key = norm(row[0]).toUpperCase();
    if (key === 'FORM_NAME') { formName = norm(row[1]) || formName; continue; }
    if (key === 'TEMPLATE_ID') { templateId = norm(row[1]) || templateId; continue; }
    if (key === 'SECTION') {
      const name = norm(row[1]);
      if (!name) continue;
      current = buildSection(name);
      sections.push(current);
      continue;
    }
    if (key === 'QUESTION' && current) {
      const label = norm(row[1]);
      if (!label) continue;
      const opts: QuestionOption[] = [];
      let allowComment = false;
      let allowPhoto = false;
      for (let i = 2; i < row.length; i++) {
        const v = norm(row[i]);
        if (!v) continue;
        if (v.toUpperCase() === 'COMMENT') { allowComment = true; continue; }
        if (v.toUpperCase() === 'PHOTO') { allowPhoto = true; continue; }
        opts.push(toOption(v));
      }
      if (opts.length > 0) {
        current.questions.push({ id: id(), label, type: 'multiple_choice', options: opts, allowComment, allowPhoto, required: true });
      }
    }
  }

  return {
    id: id(),
    name: formName,
    templateId,
    sections: sections.filter(s => s.questions.length > 0),
    createdAt: new Date().toISOString(),
  };
}

// ------- Format 2: Native Excel (client's original template) -------
// Detects "Main Sections" or "Selection criteria" anywhere in sheet
function isNativeFormat(rows: Row[]): boolean {
  return rows.some(r => r.some(c => norm(c) === 'Main Sections' || norm(c).toLowerCase() === 'selection criteria'));
}

const SKIP_VALS = new Set(['subsections', 'selection criteria', 'notes', 'general room photos']);

function looksLikeOption(v: string): boolean {
  if (!v || v.length > 20) return false;
  const l = v.toLowerCase();
  return ['acceptable', 'clean', 't/u', 'full paint', 'paint', 'repair', 'replace', 'touch up', 'n/a', 'refinish', 'repaint'].includes(l) || (v.length <= 12 && !/[+()]/.test(v));
}

function parseNative(rows: Row[]): ParsedForm {
  const sections: FormSection[] = [];
  let current: FormSection | null = null;

  for (const row of rows) {
    // Section detection via "Main Sections" marker
    const mainIdx = row.findIndex(c => norm(c) === 'Main Sections');
    if (mainIdx !== -1) {
      let name = '';
      for (let j = mainIdx + 1; j < row.length; j++) {
        const v = norm(row[j]);
        if (v) { name = v; break; }
      }
      if (name) { current = buildSection(name); sections.push(current); }
      continue;
    }

    // Standalone section row: single non-empty cell with "/" separator
    const nonEmpty = row.filter(c => norm(c).length > 0);
    if (nonEmpty.length === 1) {
      const v = norm(nonEmpty[0]);
      if (v.includes('/') && v.length > 5 && v.length < 80) {
        current = buildSection(v);
        sections.push(current);
        continue;
      }
    }

    if (!current) continue;

    // Item row detection: find short label in cols 2-4, followed by option words
    for (const colIdx of [3, 2, 4]) {
      const label = norm(row[colIdx]);
      if (!label || label.length > 40 || SKIP_VALS.has(label.toLowerCase())) continue;

      // Must have at least one option word adjacent
      const nextVal = norm(row[colIdx + 1]);
      if (!nextVal || !looksLikeOption(nextVal)) continue;

      const opts: QuestionOption[] = [];
      // Scan option columns (relative to item col)
      for (let j = colIdx + 1; j < Math.min(colIdx + 9, row.length); j++) {
        const v = norm(row[j]);
        if (!v) continue;
        if (v.toLowerCase().includes('comment') || v.toLowerCase().includes('pic') || v.startsWith('*')) break;
        if (looksLikeOption(v)) opts.push(toOption(v));
      }

      // Check for comment/photo flags in columns K-N (indices 10-13)
      const rowStr = row.slice(10, 14).map(c => norm(c).toLowerCase()).join(' ');
      const allowComment = rowStr.includes('comment');
      const allowPhoto = rowStr.includes('pic') && !rowStr.includes('no pic');

      if (opts.length > 0) {
        current.questions.push({ id: id(), label, type: 'multiple_choice', options: opts, allowComment, allowPhoto, required: true });
      }
      break;
    }
  }

  return {
    id: id(),
    name: 'Construction Turn-Over Checklist',
    templateId: 'construction-turnover-v1',
    sections: sections.filter(s => s.questions.length > 0),
    createdAt: new Date().toISOString(),
  };
}

export function parseExcel(buffer: ArrayBuffer): ParsedForm {
  const wb = XLSX.read(buffer, { type: 'array' });

  for (const sheetName of wb.SheetNames) {
    const ws = wb.Sheets[sheetName];
    const rows: Row[] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null });

    if (isCleanFormat(rows)) return parseClean(rows);
    if (isNativeFormat(rows)) return parseNative(rows);
  }

  throw new Error('Template not recognized. Please download and use a supported template.');
}
