import type { Template, DeployedForm, WorkerResponse } from './types';
import { v4 as uuidv4 } from 'uuid';

// ─── Templates ──────────────────────────────────────────────────────────────

export function saveTemplate(data: Omit<Template, 'id'>): string {
  const id = uuidv4();
  const template: Template = { ...data, id };
  localStorage.setItem(`tr_template_${id}`, JSON.stringify(template));
  const ids = getTemplateIds();
  localStorage.setItem('tr_template_ids', JSON.stringify([...ids, id]));
  return id;
}

export function getTemplate(id: string): Template | null {
  const raw = localStorage.getItem(`tr_template_${id}`);
  return raw ? (JSON.parse(raw) as Template) : null;
}

function getTemplateIds(): string[] {
  const raw = localStorage.getItem('tr_template_ids');
  return raw ? (JSON.parse(raw) as string[]) : [];
}

export function getAllTemplates(): Template[] {
  return getTemplateIds()
    .map(id => getTemplate(id))
    .filter((t): t is Template => t !== null);
}

export function updateTemplate(id: string, data: Template): void {
  localStorage.setItem(`tr_template_${id}`, JSON.stringify(data));
}

export function deleteTemplate(id: string): void {
  localStorage.removeItem(`tr_template_${id}`);
  const ids = getTemplateIds().filter(i => i !== id);
  localStorage.setItem('tr_template_ids', JSON.stringify(ids));
}

export function duplicateTemplate(id: string): string | null {
  const original = getTemplate(id);
  if (!original) return null;
  return saveTemplate({
    ...original,
    name: `Copy of ${original.name}`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
}

// ─── Deployed Forms ──────────────────────────────────────────────────────────

export function saveDeployedForm(data: Omit<DeployedForm, 'id'>): string {
  const id = uuidv4();
  const form: DeployedForm = { ...data, id };
  localStorage.setItem(`tr_form_${id}`, JSON.stringify(form));
  const ids = getFormIds();
  localStorage.setItem('tr_form_ids', JSON.stringify([...ids, id]));
  return id;
}

export function getDeployedForm(id: string): DeployedForm | null {
  const raw = localStorage.getItem(`tr_form_${id}`);
  return raw ? (JSON.parse(raw) as DeployedForm) : null;
}

function getFormIds(): string[] {
  const raw = localStorage.getItem('tr_form_ids');
  return raw ? (JSON.parse(raw) as string[]) : [];
}

export function getAllDeployedForms(): DeployedForm[] {
  return getFormIds()
    .map(id => getDeployedForm(id))
    .filter((f): f is DeployedForm => f !== null);
}

export function deleteDeployedForm(id: string): void {
  localStorage.removeItem(`tr_form_${id}`);
  const ids = getFormIds().filter(i => i !== id);
  localStorage.setItem('tr_form_ids', JSON.stringify(ids));
}

// ─── Worker Responses ────────────────────────────────────────────────────────

export function saveWorkerResponse(data: Omit<WorkerResponse, 'id'>): string {
  const id = uuidv4();
  const response: WorkerResponse = { ...data, id };
  const existing = getFormResponses(data.formId);
  localStorage.setItem(`tr_response_${data.formId}`, JSON.stringify([...existing, response]));
  return id;
}

export function getFormResponses(formId: string): WorkerResponse[] {
  const raw = localStorage.getItem(`tr_response_${formId}`);
  return raw ? (JSON.parse(raw) as WorkerResponse[]) : [];
}

export function updateFormResponses(formId: string, responses: WorkerResponse[]): void {
  localStorage.setItem(`tr_response_${formId}`, JSON.stringify(responses));
}

export function getTotalResponseCount(): number {
  const formIds = getFormIds();
  return formIds.reduce((sum, id) => sum + getFormResponses(id).length, 0);
}
