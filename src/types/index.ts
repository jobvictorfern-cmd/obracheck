export type UserRole = "owner" | "foreman";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export type ProjectStatus = "planejada" | "em andamento" | "atrasada" | "concluida";
export type StageStatus = "nao iniciada" | "em andamento" | "atrasada" | "concluida";
export type Priority = "baixa" | "media" | "alta";
export type TaskStatus = "aberta" | "em andamento" | "resolvida";
export type FinancialEntryType = "entrada" | "saida";
export type FinancialEntryStatus = "pago" | "pendente";
export type PhotoType = "avanco" | "problema" | "material recebido" | "retrabalho" | "ocorrencia";
export type OccurrenceType =
  | "chuva"
  | "falta de material"
  | "erro de execucao"
  | "retrabalho"
  | "atraso de fornecedor"
  | "problema tecnico";
export type PurchaseCategory =
  | "material"
  | "mao de obra"
  | "equipamento"
  | "transporte"
  | "servico terceirizado"
  | "outros";

export interface Project {
  id: string;
  name: string;
  client: string;
  address: string;
  status: ProjectStatus;
  startDate: string;
  deliveryForecast: string;
  plannedBudget: number;
  currentSpend: number;
  progress: number;
  plannedProgress: number;
  foremanId: string;
}

export interface Stage {
  id: string;
  projectId: string;
  name: string;
  plannedStart: string;
  plannedEnd: string;
  progress: number;
  plannedProgress: number;
  status: StageStatus;
  responsible: string;
}

export interface ProgressPhoto {
  id: string;
  projectId: string;
  stageId: string;
  reportId: string;
  date: string;
  responsible: string;
  type: PhotoType;
  label: string;
  dataUrl?: string;
}

export interface ProgressReport {
  id: string;
  projectId: string;
  stageId: string;
  date: string;
  percent: number;
  description: string;
  responsible: string;
  photoIds: string[];
  occurrenceIds: string[];
  notes?: string;
}

export interface PendingTask {
  id: string;
  title: string;
  projectId: string;
  stageId: string;
  responsible: string;
  deadline: string;
  priority: Priority;
  status: TaskStatus;
  occurrenceId?: string;
  completionPhotoDataUrl?: string;
  completionPhotoName?: string;
}

export interface Occurrence {
  id: string;
  type: OccurrenceType;
  projectId: string;
  stageId: string;
  description: string;
  scheduleImpact: string;
  photoIds: string[];
  status: "aberta" | "em acompanhamento" | "resolvida";
  pendingTaskId?: string;
}

export interface MaterialReceived {
  id: string;
  material: string;
  quantity: number;
  unit: string;
  supplier: string;
  receivedAt: string;
  projectId: string;
  simulatedReceipt?: string;
  attachmentDataUrl?: string;
  attachmentName?: string;
  attachmentType?: string;
  attachmentCaption?: string;
}

export interface Purchase {
  id: string;
  name: string;
  value: number;
  category: PurchaseCategory;
  supplier: string;
  date: string;
  projectId: string;
}

export interface FinancialEntry {
  id: string;
  projectId: string;
  type: FinancialEntryType;
  description: string;
  category: string;
  counterparty: string;
  amount: number;
  date: string;
  status: FinancialEntryStatus;
  attachmentDataUrl?: string;
  attachmentName?: string;
  attachmentType?: string;
  attachmentCaption?: string;
}
