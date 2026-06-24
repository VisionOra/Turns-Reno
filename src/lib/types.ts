export type QuestionType = 'multiple_choice';

export interface QuestionOption {
  label: string;
  value: string;
}

export interface Question {
  id: string;
  label: string;
  type: QuestionType;
  options: QuestionOption[];
  allowComment: boolean;
  allowPhoto: boolean;
  required: boolean;
}

export interface FormSection {
  id: string;
  name: string;
  questions: Question[];
  isRepeatable: boolean;
  roomOptions: string[];
}

export interface ParsedForm {
  id: string;
  name: string;
  templateId: string;
  sections: FormSection[];
  createdAt: string;
}

export interface WorkerAnswer {
  questionId: string;
  value: string;
  comment?: string;
}

export interface RoomResponse {
  roomName: string;
  answers: WorkerAnswer[];
}

export interface SectionResponse {
  sectionId: string;
  sectionName: string;
  rooms: RoomResponse[];
}

export interface FormResponse {
  id: string;
  formId: string;
  workerName: string;
  responses: SectionResponse[];
  submittedAt: string;
}
