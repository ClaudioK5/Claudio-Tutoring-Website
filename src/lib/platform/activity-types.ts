import type { AccessLevel } from "./types";

export type ActivityKind = "quiz" | "schema" | "eserciziario";

export type PlatformActivityEvent = {
  id: string;
  kind: ActivityKind;
  userId: string;
  userName: string | null;
  userEmail: string;
  title: string;
  detail: string | null;
  createdAt: string;
};

export type PlatformUserActivity = {
  userId: string;
  email: string;
  name: string | null;
  accessLevel: AccessLevel;
  createdAt: string;
  quizCount: number;
  quizCount7d: number;
  schemaCount: number;
  schemaCount7d: number;
  eserciziarioCount: number;
  eserciziarioCount7d: number;
  lastActivityAt: string | null;
};

export type PlatformActivityOverview = {
  userCount: number;
  activeUsers7d: number;
  quizCount: number;
  quizCount7d: number;
  schemaCount: number;
  schemaCount7d: number;
  eserciziarioCount: number;
  eserciziarioCount7d: number;
  users: PlatformUserActivity[];
  recent: PlatformActivityEvent[];
};

export type PlatformUserActivityDetail = {
  quizzes: PlatformActivityEvent[];
  schemi: PlatformActivityEvent[];
  eserciziari: PlatformActivityEvent[];
};
