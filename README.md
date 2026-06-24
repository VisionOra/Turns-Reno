# FormBuilder — Excel to Digital Forms (POC)

Construction inspection template uploader and form generator.

## Stack

- React 19 + TypeScript
- Vite 8
- Tailwind CSS v3
- React Router DOM v7
- SheetJS (xlsx) — Excel parsing
- react-dropzone — file upload
- qrcode — QR code generation
- localStorage — response storage (POC)

## Pages

| Route | Who | Purpose |
|-------|-----|---------|
| `/` | Both | Role selector (Admin / Worker) |
| `/admin` | Admin | Dashboard: upload templates, view forms + responses |
| `/preview/:id` | Admin | Review parsed form, publish & share QR |
| `/results/:id` | Admin | View all worker responses, export CSV |
| `/worker` | Worker | Enter form ID or paste link |
| `/form/:id` | Worker | Fill inspection form section by section |

## Run locally

```bash
npm install
npm run dev
```

## Generate sample template

```bash
node scripts/generate-template.cjs
```

Output: `public/templates/construction-turnover-v1.xlsx`

## Template formats supported

**Clean format** (downloadable template):
- Row A = `FORM_NAME` / `TEMPLATE_ID` / `SECTION` / `QUESTION` keywords
- Options listed as columns after the question label
- Add `COMMENT` or `PHOTO` as column values to enable those fields

**Native Excel format** (client's existing spreadsheet):
- Detected by presence of `Main Sections` label in any cell
- Items parsed by column position: label in col D, options in cols E–J
