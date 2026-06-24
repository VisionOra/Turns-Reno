import * as XLSX from 'xlsx';
import type { Template, WorkerResponse } from './types';

export function exportTemplate(template: Template): void {
  const rows: (string | number)[][] = [];

  rows.push(['FORM_NAME', template.name]);
  rows.push(['TEMPLATE_ID', `tr-${template.id.slice(0, 8)}`]);
  rows.push(['VERSION', template.version]);
  const codeStr = template.conditionCodes
    .map(c => `${c.code}:${c.label}`)
    .join('|');
  rows.push(['CONDITION_CODES', codeStr]);
  rows.push([]);

  for (const room of template.rooms) {
    rows.push(['SECTION', room.name]);
    for (const item of room.items) {
      const activeCodes = template.conditionCodes
        .filter(c => item.conditionCodeIds.includes(c.id))
        .map(c => c.label);
      const row: string[] = ['QUESTION', item.name, ...activeCodes];
      if (item.allowNote) row.push('NOTE');
      if (item.allowPhoto) row.push('PHOTO');
      if (item.isBillable) row.push('BILLABLE');
      rows.push(row);
    }
    rows.push([]);
  }

  const ws = XLSX.utils.aoa_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Template');

  const safe = template.name.replace(/[/\\?%*:|"<>]/g, '-');
  XLSX.writeFile(wb, `${safe}.xlsx`);
}

export function exportResponsesCsv(
  formAddress: string,
  responses: WorkerResponse[]
): void {
  const rows: string[][] = [];
  rows.push(['Worker', 'Submitted', 'Room', 'Item', 'Code', 'Condition', 'Note', 'Billable']);

  for (const resp of responses) {
    const date = new Date(resp.submittedAt).toLocaleString();
    for (const room of resp.rooms) {
      for (const item of room.items) {
        rows.push([
          resp.workerName,
          date,
          room.roomName,
          item.itemName,
          item.conditionCode,
          item.conditionLabel,
          item.note,
          item.billable ? 'Yes' : 'No',
        ]);
      }
    }
  }

  const ws = XLSX.utils.aoa_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Responses');

  const safe = formAddress.replace(/[/\\?%*:|"<>]/g, '-');
  XLSX.writeFile(wb, `responses-${safe}.xlsx`);
}
