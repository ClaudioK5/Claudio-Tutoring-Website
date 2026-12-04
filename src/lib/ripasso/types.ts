/**
 * Tipi del Ripasso Interattivo.
 * Pensati per supportare AI generation, lacune e (futuro) auth/history.
 */

export type QuizMode = "completo" | "argomento" | "lacune";

export type QuestionType =
  | "multiple_choice"
  | "true_false"
  | "definition"
  | "theorem"
  | "formula"
  | "conceptual"
  | "short_numeric";

export type QuizQuestion = {
  id: string;
  type: QuestionType;
  prompt: string;
  options?: string[];
  /** Always a single correct option for choice questions. */
  correctIndexes: number[];
  correctText?: string;
  /** Short tip that does not reveal the answer. */
  hint: string;
  explanation: string;
  topicId: string;
  topicTitle: string;
  subjectId: string;
};

export type StudentAnswer = {
  questionId: string;
  selectedIndexes: number[];
  textAnswer?: string;
  isCorrect: boolean;
};

export type TopicPerformance = {
  topicId: string;
  topicTitle: string;
  correct: number;
  total: number;
  percent: number;
};

export type QuizSession = {
  id: string;
  createdAt: string;
  mode: QuizMode;
  /** DeepSeek file_ids for regenerate / lacune without re-upload */
  deepseekFileIds: string[];
  uploadedFileName: string | null;
  uploadedFileNames: string[];
  subjectTitle: string | null;
  topicIds: string[];
  topics: { id: string; title: string }[];
  questions: QuizQuestion[];
  answers: StudentAnswer[];
};

export type QuizResults = {
  session: QuizSession;
  scorePercent: number;
  correctCount: number;
  incorrectCount: number;
  byTopic: TopicPerformance[];
  strongest: TopicPerformance[];
  weakest: TopicPerformance[];
  reviewQuestions: {
    question: QuizQuestion;
    answer: StudentAnswer;
  }[];
  feedback: string;
};

export type GenerateQuizResponse = {
  session: QuizSession;
};
