import type { ParsedForm, FormResponse } from './types';
import { v4 as uuidv4 } from 'uuid';

const isClient = typeof window !== 'undefined';

export function saveForm(form: Omit<ParsedForm, 'id'>): string {
  const id = uuidv4();
  const withId: ParsedForm = { ...form, id };
  if (!isClient) return id;
  localStorage.setItem(`form_${id}`, JSON.stringify(withId));
  const ids = getAllFormIds();
  localStorage.setItem('form_ids', JSON.stringify([...ids, id]));
  return id;
}

export function getForm(id: string): ParsedForm | null {
  if (!isClient) return null;
  const raw = localStorage.getItem(`form_${id}`);
  return raw ? JSON.parse(raw) : null;
}

export function getAllFormIds(): string[] {
  if (!isClient) return [];
  const raw = localStorage.getItem('form_ids');
  return raw ? JSON.parse(raw) : [];
}

export function saveResponse(response: Omit<FormResponse, 'id'>): string {
  if (!isClient) return '';
  const id = uuidv4();
  const withId: FormResponse = { ...response, id };
  const existing = getResponses(response.formId);
  localStorage.setItem(`responses_${response.formId}`, JSON.stringify([...existing, withId]));
  return id;
}

export function getResponses(formId: string): FormResponse[] {
  if (!isClient) return [];
  const raw = localStorage.getItem(`responses_${formId}`);
  return raw ? JSON.parse(raw) : [];
}
