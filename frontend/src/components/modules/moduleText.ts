import { tr } from '../../i18n/translate';
import type { ModuleContent, ModuleField } from '../../types/vision';

export type ModuleText = { title: string; summary: string; guidance: string; exerciseInstructions: string; labels: Record<string, string> };

/** V119 (FR-119-08): what stands in the form always knows which module, language and version it came from. */
export type ModuleFormState = {
  number: number;
  language: string;
  version?: number;
  saved: ModuleText;
  typed: ModuleText;
};

type Texts = Omit<ModuleText, 'labels'> & { fields: ModuleField[] };

export function textOf({ title, summary, guidance, exerciseInstructions, fields }: Texts): ModuleText {
  return { title, summary, guidance, exerciseInstructions, labels: Object.fromEntries(fields.map((field) => [field.key, field.label])) };
}

export function formOf(module: ModuleContent, language: string): ModuleFormState {
  const text = textOf(module);
  return { number: module.number, language, version: module.version, saved: text, typed: text };
}

/** Every text of a form in one list, in the order of the form. */
export function allTexts({ title, summary, guidance, exerciseInstructions, labels }: ModuleText): string[] {
  return [title, summary, guidance, exerciseInstructions, ...Object.values(labels)];
}

export function isChanged(form: ModuleFormState | null): boolean {
  if (!form || form.saved === form.typed) return false;
  const saved = allTexts(form.saved);
  return allTexts(form.typed).some((text, index) => text !== saved[index]);
}

/** Whole sentences, so that each can be translated. */
export function saveLabel(language: string, place: number): string {
  return language === 'km' ? tr('Save the Khmer text of module {number}', { number: place }) : tr('Save the English text of module {number}', { number: place });
}

export function notSavedText(language: string, title: string): string {
  return language === 'km' ? tr('The Khmer text of "{title}" is not saved.', { title }) : tr('The English text of "{title}" is not saved.', { title });
}
