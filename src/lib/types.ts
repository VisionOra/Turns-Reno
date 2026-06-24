export interface ConditionCode {
  id: string;
  code: string;
  label: string;
  color: string;
}

export interface InspectionItem {
  id: string;
  name: string;
  conditionCodeIds: string[];
  allowNote: boolean;
  allowPhoto: boolean;
  isBillable: boolean;
}

export interface Room {
  id: string;
  name: string;
  items: InspectionItem[];
}

export interface Template {
  id: string;
  name: string;
  version: string;
  conditionCodes: ConditionCode[];
  rooms: Room[];
  createdAt: string;
  updatedAt: string;
}

export interface DeployedForm {
  id: string;
  templateId: string;
  templateName: string;
  templateSnapshot: Template;
  address: string;
  inspectionDate: string;
  createdAt: string;
}

export interface ItemResponse {
  itemId: string;
  itemName: string;
  conditionCodeId: string | null;
  conditionCode: string;
  conditionLabel: string;
  note: string;
  billable: boolean;
  imageBase64?: string;
}

export interface RoomResponse {
  roomId: string;
  roomName: string;
  items: ItemResponse[];
}

export interface WorkerResponse {
  id: string;
  formId: string;
  workerName: string;
  rooms: RoomResponse[];
  submittedAt: string;
}
