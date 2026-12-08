export type AccessLevel = "standard" | "student";

export type PlatformUser = {
  id: string;
  googleSub: string | null;
  email: string;
  name: string | null;
  image: string | null;
  accessLevel: AccessLevel;
  freeQuizCredits: number;
  paidQuizCredits: number;
  createdAt: string;
  updatedAt: string;
};

export type ActivationCode = {
  id: string;
  code: string;
  createdAt: string;
  revokedAt: string | null;
  redeemedAt: string | null;
  redeemedBy: string | null;
};

export type QuizGenerationRow = {
  id: string;
  userId: string;
  subjectTitle: string | null;
  mode: string | null;
  questionCount: number;
  scorePercent: number | null;
  correctCount: number | null;
  createdAt: string;
};

export function isStudent(user: Pick<PlatformUser, "accessLevel">) {
  return user.accessLevel === "student";
}

export function totalQuizCredits(user: PlatformUser) {
  if (isStudent(user)) return Number.POSITIVE_INFINITY;
  return Math.max(0, user.freeQuizCredits) + Math.max(0, user.paidQuizCredits);
}
