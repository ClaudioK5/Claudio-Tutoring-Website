import type {
  QuizQuestion,
  QuizResults,
  QuizSession,
  StudentAnswer,
  TopicPerformance,
} from "./types";

export function gradeAnswer(
  question: QuizQuestion,
  selectedIndexes: number[],
  textAnswer?: string,
): boolean {
  if (question.type === "short_numeric" && question.correctText != null) {
    const normalized = (textAnswer ?? "")
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "")
      .replace(",", ".");
    const expected = question.correctText
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "")
      .replace(",", ".");
    return normalized === expected;
  }

  const selected = [...selectedIndexes].sort((a, b) => a - b);
  const correct = [...question.correctIndexes].sort((a, b) => a - b);
  if (selected.length !== correct.length) return false;
  return selected.every((v, i) => v === correct[i]);
}

function feedbackForScore(scorePercent: number, weakest: TopicPerformance[]): string {
  const weakLabel = weakest[0]?.topicTitle;
  if (scorePercent >= 90) {
    return weakLabel
      ? `Ottimo lavoro — padronanza solida. Un ritocco su «${weakLabel}» ti rende ancora più sicuro.`
      : "Ottimo lavoro — padronanza solida del materiale.";
  }
  if (scorePercent >= 75) {
    return weakLabel
      ? `Buona base. Consolida soprattutto «${weakLabel}» e poi ripeti il ripasso.`
      : "Buona base — un altro ciclo mirato ti porta al livello esame.";
  }
  if (scorePercent >= 55) {
    return weakLabel
      ? `Ci sono lacune da chiudere, a partire da «${weakLabel}». Allenati sulle lacune prima di passare agli esercizi.`
      : "Ci sono lacune da chiudere. Un ripasso mirato ti aiuta a stabilizzare i concetti.";
  }
  return weakLabel
    ? `Parti da «${weakLabel}»: rivedi definizioni e ipotesi, poi rifai il quiz sulle lacune.`
    : "Rivedi le definizioni chiave del materiale e rifai un ripasso mirato.";
}

export function computeResults(session: QuizSession): QuizResults {
  const answers = session.answers;
  const correctCount = answers.filter((a) => a.isCorrect).length;
  const incorrectCount = answers.length - correctCount;
  const scorePercent =
    answers.length === 0 ? 0 : Math.round((correctCount / answers.length) * 100);

  const topicMap = new Map<string, TopicPerformance>();

  for (const q of session.questions) {
    const existing = topicMap.get(q.topicId) ?? {
      topicId: q.topicId,
      topicTitle: q.topicTitle,
      correct: 0,
      total: 0,
      percent: 0,
    };
    existing.total += 1;
    const ans = answers.find((a) => a.questionId === q.id);
    if (ans?.isCorrect) existing.correct += 1;
    topicMap.set(q.topicId, existing);
  }

  const byTopic = [...topicMap.values()].map((t) => ({
    ...t,
    percent: t.total === 0 ? 0 : Math.round((t.correct / t.total) * 100),
  }));

  const sortedAsc = [...byTopic].sort((a, b) => a.percent - b.percent);
  const sortedDesc = [...byTopic].sort((a, b) => b.percent - a.percent);

  const reviewQuestions = session.questions
    .map((question) => {
      const answer = answers.find((a) => a.questionId === question.id);
      if (!answer || answer.isCorrect) return null;
      return { question, answer };
    })
    .filter((x): x is { question: QuizQuestion; answer: StudentAnswer } => x != null);

  const weakest = sortedAsc.slice(0, Math.min(3, sortedAsc.length));

  return {
    session,
    scorePercent,
    correctCount,
    incorrectCount,
    byTopic: sortedDesc,
    strongest: sortedDesc.slice(0, Math.min(2, sortedDesc.length)),
    weakest,
    reviewQuestions,
    feedback: feedbackForScore(scorePercent, weakest),
  };
}
