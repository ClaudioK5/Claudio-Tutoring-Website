export const ESERCIZIARIO_SUBJECTS = [
  "Analisi Matematica 1",
  "Analisi Matematica 2",
  "Algebra Lineare",
  "Fisica 1",
  "Fisica 2",
  "Chimica",
  "Termodinamica",
  "Elettrotecnica",
  "Meccanica Razionale",
  "Scienza delle Costruzioni",
  "Fluidodinamica",
  "Altro",
] as const;

export type EserciziarioSubject = (typeof ESERCIZIARIO_SUBJECTS)[number];

export type EserciziarioDifficulty =
  | "base"
  | "esame"
  | "difficile"
  | "crescente";

export type EserciziarioExerciseCount = 3 | 5 | 10 | 15;

export type EserciziarioSolutionMode = "dettagliate" | "risultati";

export type EserciziarioConfig = {
  subject: string;
  topic: string;
  difficulty: EserciziarioDifficulty;
  exerciseCount: EserciziarioExerciseCount;
  solutionMode: EserciziarioSolutionMode;
  /** Forced preview for non-students */
  preview?: boolean;
};

export type EserciziarioDocumentMeta = {
  id: string;
  title: string;
  subject: string;
  topic: string;
  difficulty: EserciziarioDifficulty;
  exerciseCount: number;
  solutionMode: EserciziarioSolutionMode;
  pageCount?: number;
  generatedAt: string;
  generationNotes?: string[];
};

export type EserciziarioDocumentRow = {
  id: string;
  userId: string;
  title: string;
  subject: string | null;
  topic: string | null;
  difficulty: string | null;
  exerciseCount: number | null;
  solutionMode: string | null;
  pageCount: number | null;
  pdfKey: string | null;
  createdAt: string;
};

export const DIFFICULTY_LABELS: Record<EserciziarioDifficulty, string> = {
  base: "Base",
  esame: "Livello esame",
  difficile: "Difficile",
  crescente: "Crescente",
};
