const XLSX = require('xlsx');
const path = require('path');
const fs = require('fs');

const data = [
  ['FORM_NAME', 'Construction Turn-Over Checklist'],
  ['TEMPLATE_ID', 'construction-turnover-v1'],
  [],
  ['# Instructions: Do not change FORM_NAME or TEMPLATE_ID rows.'],
  ['# SECTION rows define inspection areas. QUESTION rows define items.'],
  ['# Add COMMENT after options to enable comment field. Add PHOTO to enable photo flag.'],
  [],
  ['SECTION', 'Bedrooms / Entry / Living / Family / Dining / Office'],
  ['QUESTION', 'Walls', 'Acceptable', 'Clean', 'T/U', 'Full paint', 'Repair', 'Replace', 'COMMENT', 'PHOTO'],
  ['QUESTION', 'HVAC Vents', 'Acceptable', 'Clean', 'Paint', 'Replace'],
  ['QUESTION', 'Ceiling Condition', 'Acceptable', 'T/U', 'Full paint', 'Repair'],
  ['QUESTION', 'Smoke/CO Detectors', 'Acceptable', 'Clean', 'Replace'],
  ['QUESTION', 'Light Fixtures', 'Acceptable', 'Clean', 'Replace'],
  ['QUESTION', 'Outlets & Switches', 'Acceptable', 'Clean', 'Replace'],
  ['QUESTION', 'Baseboards & Trim', 'Acceptable', 'Clean', 'T/U', 'Full paint', 'Repair', 'Replace'],
  ['QUESTION', 'Flooring', 'Acceptable', 'Clean', 'Repair', 'Replace'],
  ['QUESTION', 'Doors', 'Acceptable', 'Clean', 'T/U', 'Full paint', 'Repair', 'Replace'],
  ['QUESTION', 'Windows', 'Acceptable', 'Clean', 'Repair', 'Replace'],
  ['QUESTION', 'Blinds/Shades', 'Acceptable', 'Clean', 'Repair', 'Replace'],
  ['QUESTION', 'Closet', 'Acceptable', 'Clean', 'T/U', 'Full paint', 'Repair'],
  [],
  ['SECTION', 'Bathroom / Kitchen'],
  ['QUESTION', 'Walls', 'Acceptable', 'Clean', 'T/U', 'Full paint', 'Repair', 'Replace', 'COMMENT', 'PHOTO'],
  ['QUESTION', 'HVAC Vents', 'Acceptable', 'Clean', 'Paint', 'Replace'],
  ['QUESTION', 'Ceiling Condition', 'Acceptable', 'T/U', 'Full paint', 'Repair'],
  ['QUESTION', 'Cabinets', 'Acceptable', 'Clean', 'Repair', 'Replace', 'COMMENT'],
  ['QUESTION', 'Countertops', 'Acceptable', 'Clean', 'Repair', 'Replace'],
  ['QUESTION', 'Sink/Faucets', 'Acceptable', 'Clean', 'Repair', 'Replace'],
  ['QUESTION', 'Toilet', 'Acceptable', 'Clean', 'Repair', 'Replace'],
  ['QUESTION', 'Tub/Shower', 'Acceptable', 'Clean', 'Repair', 'Replace', 'PHOTO'],
  ['QUESTION', 'Light Fixtures', 'Acceptable', 'Clean', 'Replace'],
  ['QUESTION', 'Flooring', 'Acceptable', 'Clean', 'Repair', 'Replace'],
  [],
  ['SECTION', 'Exterior / Common Areas'],
  ['QUESTION', 'Entry Door', 'Acceptable', 'Clean', 'Repair', 'Replace'],
  ['QUESTION', 'Locks/Hardware', 'Acceptable', 'Repair', 'Replace'],
  ['QUESTION', 'Patio/Balcony', 'Acceptable', 'Clean', 'Repair'],
  ['QUESTION', 'Parking Space', 'Acceptable', 'Clean', 'COMMENT'],
];

const ws = XLSX.utils.aoa_to_sheet(data);

// Style column widths
ws['!cols'] = [
  { wch: 12 },  // A - keyword
  { wch: 45 },  // B - label/section
  { wch: 12 },  // C
  { wch: 12 },  // D
  { wch: 12 },  // E
  { wch: 12 },  // F
  { wch: 12 },  // G
  { wch: 12 },  // H
  { wch: 10 },  // I - COMMENT
  { wch: 8 },   // J - PHOTO
];

const wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, ws, 'Turn-Over Checklist');

const outDir = path.join(__dirname, '../public/templates');
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, 'construction-turnover-v1.xlsx');
XLSX.writeFile(wb, outPath);
console.log('Template created:', outPath);
