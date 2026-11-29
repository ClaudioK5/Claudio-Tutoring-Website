"use client";

import { useState } from "react";
import { requestQuizGeneration } from "@/lib/ripasso/client";
import { computeResults } from "@/lib/ripasso/engine";
import type {
  QuizResults,
  QuizSession,
  StudentAnswer,
} from "@/lib/ripasso/types";
import { RipassoGenerating } from "./RipassoGenerating";
import { RipassoLanding } from "./RipassoLanding";
import { RipassoQuiz } from "./RipassoQuiz";
import { RipassoResults } from "./RipassoResults";

type Step = "landing" | "generating" | "quiz" | "results";

export function RipassoApp() {
  const [step, setStep] = useState<Step>("landing");
  const [file, setFile] = useState<File | null>(null);
  const [session, setSession] = useState<QuizSession | null>(null);
  const [results, setResults] = useState<QuizResults | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  async function generateFromUpload(nextFile: File) {
    setFile(nextFile);
    setError(null);
    setResults(null);
    setStatusMessage("Carico e analizzo il materiale…");
    setStep("generating");

    try {
      const nextSession = await requestQuizGeneration({
        file: nextFile,
        mode: "completo",
        questionCount: 8,
      });
      setSession(nextSession);
      setStep("quiz");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Generazione non riuscita.");
      setStep("landing");
    }
  }

  function finishQuiz(answers: StudentAnswer[]) {
    if (!session) return;
    const completed: QuizSession = { ...session, answers };
    const scored = computeResults(completed);
    setSession(completed);
    setResults(scored);
    setStep("results");
  }

  async function retryWeak() {
    if (!results || !session?.deepseekFileId) return;
    const weakIds = results.byTopic
      .filter((t) => t.percent < 70)
      .map((t) => t.topicTitle);
    if (weakIds.length === 0) return;

    setError(null);
    setStatusMessage("Genero un ripasso mirato sulle tue lacune…");
    setStep("generating");

    try {
      const nextSession = await requestQuizGeneration({
        fileId: session.deepseekFileId,
        fileName: session.uploadedFileName,
        mode: "lacune",
        questionCount: 8,
        focusTopics: weakIds,
      });
      setSession(nextSession);
      setResults(null);
      setStep("quiz");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Generazione lacune non riuscita.");
      setStep("results");
    }
  }

  function newSession() {
    setSession(null);
    setResults(null);
    setFile(null);
    setError(null);
    setStatusMessage(null);
    setStep("landing");
  }

  const weakAvailable =
    !!results &&
    !!session?.deepseekFileId &&
    results.byTopic.some((t) => t.percent < 70 && t.total > 0);

  return (
    <div>
      {error && step === "landing" && (
        <p
          className="mx-auto mb-6 max-w-2xl rounded-xl bg-amber-50 px-4 py-3 text-center text-sm font-medium text-amber-950"
          role="alert"
        >
          {error}
        </p>
      )}

      {step === "landing" && (
        <RipassoLanding onStart={generateFromUpload} />
      )}

      {step === "generating" && (
        <RipassoGenerating
          fileName={file?.name || session?.uploadedFileName || "materiale"}
          message={statusMessage}
        />
      )}

      {step === "quiz" && session && (
        <RipassoQuiz
          session={session}
          onComplete={finishQuiz}
          onAbort={newSession}
        />
      )}

      {step === "results" && results && (
        <>
          {error && (
            <p
              className="mx-auto mb-6 max-w-2xl rounded-xl bg-amber-50 px-4 py-3 text-center text-sm font-medium text-amber-950"
              role="alert"
            >
              {error}
            </p>
          )}
          <RipassoResults
            results={results}
            onRetryWeak={retryWeak}
            onNewSession={newSession}
            weakAvailable={weakAvailable}
          />
        </>
      )}
    </div>
  );
}
