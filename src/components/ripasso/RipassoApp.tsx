"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { requestQuizGeneration } from "@/lib/ripasso/client";
import { computeResults } from "@/lib/ripasso/engine";
import { RIPASSO_DEFAULT_QUESTION_COUNT } from "@/lib/ripasso/limits";
import type {
  QuizResults,
  QuizSession,
  StudentAnswer,
} from "@/lib/ripasso/types";
import { RipassoGenerating } from "./RipassoGenerating";
import { RipassoLanding } from "./RipassoLanding";
import { RipassoQuiz } from "./RipassoQuiz";
import { RipassoResults } from "./RipassoResults";

type Step = "landing" | "generating" | "ready" | "quiz" | "results";

function scrollRipassoTop() {
  window.scrollTo({ top: 0, behavior: "smooth" });
}

export function RipassoApp() {
  const [step, setStep] = useState<Step>("landing");
  const [files, setFiles] = useState<File[]>([]);
  const [session, setSession] = useState<QuizSession | null>(null);
  const [results, setResults] = useState<QuizResults | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    if (step === "generating" || step === "ready" || step === "quiz" || step === "results") {
      scrollRipassoTop();
    }
  }, [step]);

  async function generateFromUpload(nextFiles: File[]) {
    setFiles(nextFiles);
    setError(null);
    setResults(null);
    setSession(null);
    setStatusMessage("Avvio upload…");
    scrollRipassoTop();
    setStep("generating");

    try {
      const nextSession = await requestQuizGeneration({
        files: nextFiles,
        mode: "completo",
        questionCount: RIPASSO_DEFAULT_QUESTION_COUNT,
        onStatus: setStatusMessage,
      });
      setSession(nextSession);
      setStep("ready");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Generazione non riuscita.");
      setStep("landing");
    }
  }

  function startQuiz() {
    if (!session) return;
    setStep("quiz");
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
    if (!results || !session?.deepseekFileIds?.length) return;
    const weakIds = results.byTopic
      .filter((t) => t.percent < 70)
      .map((t) => t.topicTitle);
    if (weakIds.length === 0) return;

    setError(null);
    setStatusMessage("Genero un ripasso mirato sulle tue lacune…");
    setStep("generating");

    try {
      const nextSession = await requestQuizGeneration({
        deepseekFileIds: session.deepseekFileIds,
        fileNames: session.uploadedFileNames?.length
          ? session.uploadedFileNames
          : session.uploadedFileName
            ? [session.uploadedFileName]
            : ["materiale"],
        mode: "lacune",
        questionCount: RIPASSO_DEFAULT_QUESTION_COUNT,
        focusTopics: weakIds,
        onStatus: setStatusMessage,
      });
      setSession(nextSession);
      setResults(null);
      setStep("ready");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Generazione lacune non riuscita.");
      setStep("results");
    }
  }

  function newSession() {
    setSession(null);
    setResults(null);
    setFiles([]);
    setError(null);
    setStatusMessage(null);
    setStep("landing");
  }

  const weakAvailable =
    !!results &&
    !!session?.deepseekFileIds?.length &&
    results.byTopic.some((t) => t.percent < 70 && t.total > 0);

  const generatingLabel =
    files.length > 1
      ? `${files.length} file`
      : files[0]?.name || session?.uploadedFileName || "materiale";

  return (
    <div>
      {error && (step === "landing" || step === "results") && (
        <div
          className="mx-auto mb-6 max-w-2xl rounded-2xl border border-[rgba(244,63,122,0.35)] bg-[rgba(244,63,122,0.1)] px-5 py-4 text-center"
          role="alert"
        >
          <p className="text-sm font-medium text-[#fecdd3]">{error}</p>
          {(error.includes("Accedi") || error.includes("crediti") || error.includes("pacchetto")) && (
            <div className="mt-3 flex flex-wrap items-center justify-center gap-3">
              {error.includes("Accedi") && (
                <Link
                  href="/accedi?callbackUrl=%2Fripasso-interattivo"
                  className="ripasso-btn-primary !px-4 !py-2.5 !text-sm no-underline"
                >
                  Accedi con Google
                </Link>
              )}
              {(error.includes("crediti") || error.includes("pacchetto")) && (
                <Link
                  href="/area-studente#pacchetti"
                  className="ripasso-btn-secondary !px-4 !py-2.5 !text-sm no-underline"
                >
                  Vai all&apos;Area Studente
                </Link>
              )}
            </div>
          )}
        </div>
      )}

      {step === "landing" && <RipassoLanding onStart={generateFromUpload} />}

      {(step === "generating" || step === "ready") && (
        <RipassoGenerating
          fileName={generatingLabel}
          message={statusMessage}
          session={step === "ready" ? session : null}
          onStartQuiz={startQuiz}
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
        <RipassoResults
          results={results}
          onRetryWeak={retryWeak}
          onNewSession={newSession}
          weakAvailable={weakAvailable}
        />
      )}
    </div>
  );
}
