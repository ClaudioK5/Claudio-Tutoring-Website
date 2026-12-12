export type SchemaDocType = "formulario" | "schema" | "riassunto" | "completo";
export type SchemaDepth = "compatto" | "equilibrato" | "dettagliato";
export type SchemaPageFormat = "a4-portrait" | "a4-landscape";

export type SchemaBlock =
  | { kind: "heading"; level: 2 | 3; text: string }
  | { kind: "paragraph"; text: string }
  | { kind: "formula"; latex: string; caption?: string }
  | { kind: "definition"; title: string; body: string }
  | { kind: "theorem"; title: string; body: string }
  | { kind: "note"; body: string }
  | { kind: "example"; title?: string; body: string }
  | { kind: "list"; ordered?: boolean; items: string[] }
  | {
      kind: "table";
      caption?: string;
      headers: string[];
      rows: string[][];
    }
  | { kind: "constants"; items: { symbol: string; meaning: string; unit?: string }[] };

export type SchemaSection = {
  id: string;
  title: string;
  blocks: SchemaBlock[];
};

export type SchemaDocument = {
  id: string;
  title: string;
  subject: string;
  docType: SchemaDocType;
  depth: SchemaDepth;
  pageFormat: SchemaPageFormat;
  topics: string[];
  includeDiagrams: boolean;
  includeExamples: boolean;
  sections: SchemaSection[];
  generatedAt: string;
  pageEstimate?: number;
};

export type SchemaConfig = {
  subject: string;
  topics: string[];
  docType: SchemaDocType;
  depth: SchemaDepth;
  pageFormat: SchemaPageFormat;
  includeDiagrams: boolean;
  includeExamples: boolean;
  manualTopicsText?: string;
};

export type SchemaGenerationResult = {
  document: SchemaDocument;
  documentId: string;
  html: string;
  pageCount: number;
};

export const DOC_TYPE_LABELS: Record<SchemaDocType, string> = {
  formulario: "Formulario",
  schema: "Schema teorico",
  riassunto: "Riassunto",
  completo: "Completo",
};

export const DEPTH_LABELS: Record<SchemaDepth, string> = {
  compatto: "Compatto",
  equilibrato: "Equilibrato",
  dettagliato: "Dettagliato",
};

export type SchemaDocumentRow = {
  id: string;
  userId: string;
  title: string;
  subject: string | null;
  docType: string | null;
  depth: string | null;
  pageFormat: string | null;
  pageCount: number | null;
  topics: string[];
  htmlKey: string | null;
  pdfKey: string | null;
  createdAt: string;
};
