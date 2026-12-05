import type { MongoCollectionDefinition, MongoIndexSpecification } from '../types';

export const AI_ANALYSIS_COLLECTION = 'ai_analysis_reports';

export type AiDocumentVerdict = 'OK' | 'WARNING' | 'PROBLEM';

export interface AiDocumentFinding {
  readonly documentId: string;
  readonly slot: string;
  readonly verdict: AiDocumentVerdict;
  readonly confidence: number;
  readonly reasons: readonly string[];
  readonly quality: {
    readonly blurScore: number | null;
    readonly resolution: { readonly width: number; readonly height: number } | null;
    readonly glareScore: number | null;
  };
  readonly extracted: {
    readonly fullNameMasked: string | null;
    readonly documentNumberMasked: string | null;
    readonly expiryDate: string | null;
    readonly mrzValid: boolean | null;
  };
}

export interface AiAnalysisReportDocument {
  readonly applicationId: string;
  readonly reference: string;
  readonly provider: string;
  readonly model: string | null;
  readonly documents: readonly AiDocumentFinding[];
  readonly overallVerdict: AiDocumentVerdict;
  readonly summary: string;
  readonly generatedAt: Date;
  readonly createdAt: Date;
}

const AI_ANALYSIS_INDEXES: readonly MongoIndexSpecification[] = [
  { key: { applicationId: 1, createdAt: -1 }, name: 'ai_reports_application_created' },
  { key: { reference: 1 }, name: 'ai_reports_reference' },
  { key: { generatedAt: -1 }, name: 'ai_reports_generated_at' },
];

export const AI_ANALYSIS_DEFINITION: MongoCollectionDefinition<AiAnalysisReportDocument> = {
  name: AI_ANALYSIS_COLLECTION,
  description:
    'Rapports structurés du pré-contrôle IA. Données semi-structurées volumineuses, isolées du PostgreSQL.',
  indexes: AI_ANALYSIS_INDEXES,
};
