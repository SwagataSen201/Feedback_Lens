export type Role = 'admin' | 'analyst' | 'viewer';

export type PlatformCode = 'swiggy' | 'zomato';

export type SentimentLabel = 'positive' | 'negative' | 'neutral';

export type BatchType = 'review' | 'sentiment' | 'historical_theme';

export type BatchStatus =
  | 'uploaded'
  | 'validating'
  | 'needs_review'
  | 'importing'
  | 'completed'
  | 'failed';

export type Priority = 'high' | 'medium' | 'low';

export type OpportunityStatus =
  | 'identified'
  | 'under_review'
  | 'in_progress'
  | 'completed'
  | 'archived';

export type EvidenceKind =
  | 'imported_reviews'
  | 'analytical_result'
  | 'illustrative_hypothesis';

export interface DemoUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface Review {
  id: string;
  platform: PlatformCode;
  sourceReviewId: string | null;
  text: string;
  date: string | null;
  rating: number | null;
  appVersion: string | null;
  developerResponse: string | null;
  sentimentLabel: SentimentLabel | null;
  sentimentScore: number | null;
  sentimentMethod: string | null;
  sentimentVersion: string | null;
  historicalThemeCode: string | null;
  manualThemeCode: string | null;
  manualNotes: string | null;
  manualAssignedBy: string | null;
  manualAssignedAt: string | null;
  batchId: string | null;
  isSynthetic: boolean;
}

export interface ImportBatch {
  id: string;
  batchType: BatchType;
  platform: PlatformCode;
  uploadedByName: string;
  sourceFilename: string;
  storagePath: string;
  fileSha256: string;
  status: BatchStatus;
  columnMapping: Record<string, string> | null;
  sourceRowCount: number;
  validRowCount: number;
  rejectedRowCount: number;
  duplicateRowCount: number;
  linkedRowCount: number;
  importedRowCount: number;
  createdAt: string;
  completedAt: string | null;
}

export type RowValidationStatus =
  | 'pending'
  | 'valid'
  | 'invalid'
  | 'duplicate_candidate'
  | 'skipped';

export type RowDisposition =
  | 'imported'
  | 'rejected'
  | 'skipped'
  | 'pending_decision'
  | 'imported_as_duplicate';

export interface ImportRow {
  id: string;
  batchId: string;
  sourceRowNumber: number;
  sourceRowKey: string;
  rawRecord: Record<string, string>;
  validationStatus: RowValidationStatus;
  disposition: RowDisposition | null;
  validationErrors: string[];
  duplicateCandidate: boolean;
  skipReason: string | null;
  linkedReviewId: string | null;
}

export interface BatchEvent {
  id: string;
  batchId: string;
  actorName: string;
  eventType: string;
  fromStatus: string | null;
  toStatus: string | null;
  details: string | null;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorName: string;
  action: string;
  entityType: string;
  entityId: string | null;
  summary: string;
  createdAt: string;
}

export interface Opportunity {
  id: string;
  referenceCode: string;
  title: string;
  themeCode: string;
  platformScope: PlatformCode | 'both';
  problemDescription: string;
  proposedImprovement: string;
  evidenceKind: EvidenceKind;
  evidenceReviewIds: string[];
  evidenceNote: string | null;
  supportingReviewCount: number;
  sentimentContext: string | null;
  businessImpact: string | null;
  priority: Priority;
  status: OpportunityStatus;
  ownerName: string | null;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface OpportunityNote {
  id: string;
  opportunityId: string;
  authorName: string;
  note: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  kind: 'success' | 'warning' | 'error' | 'info';
  linkPath: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface DemoState {
  reviews: Review[];
  batches: ImportBatch[];
  batchRows: ImportRow[];
  batchEvents: BatchEvent[];
  opportunities: Opportunity[];
  opportunityNotes: OpportunityNote[];
  notifications: AppNotification[];
  auditLogs: AuditLog[];
}
