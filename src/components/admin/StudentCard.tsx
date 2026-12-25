"use client";

import { useState } from "react";
import {
  ITEM_ORDER,
  SOURCE_BADGE_STYLES,
  earnedValue,
  formatEuro,
  formatLessonHours,
  formatLessonWhen,
  getPackage,
  isSameRomeDay,
  itemLabel,
  sourceLabel,
  MAX_LESSON_COMMENT,
  type Student,
} from "@/lib/admin/students";

type Props = {
  student: Student;
  index: number;
  onAdjust: (delta: 1 | -1) => void;
  onEdit: () => void;
  noteLogId?: string | null;
  onSaveNote?: (comment: string) => void;
  onSkipNote?: () => void;
};

export function StudentCard({
  student,
  index,
  onAdjust,
  onEdit,
  noteLogId = null,
  onSaveNote,
  onSkipNote,
}: Props) {
  const { lessonsCompleted: done, totalLessons: total } = student;
  const remaining = total - done;
  const finished = remaining === 0;
  const progress = total > 0 ? (done / total) * 100 : 0;
  const source = sourceLabel(student.source);
  const history = student.lessonHistory ?? [];
  const lastMarked = history[0] ?? null;
  const [historyOpen, setHistoryOpen] = useState(false);
  const showNotePrompt = Boolean(noteLogId && lastMarked?.id === noteLogId);

  function handleAddLesson() {
    if (lastMarked && isSameRomeDay(lastMarked.createdAt)) {
      const ok = window.confirm(
        `Already marked today at ${formatLessonWhen(lastMarked.createdAt)}. Add another lesson?`,
      );
      if (!ok) return;
    }
    onAdjust(1);
  }

  return (
    <article
      className="admin-card admin-rise group flex flex-col p-6 transition-shadow duration-300 hover:shadow-[0_20px_48px_-16px_rgba(11,30,63,0.22)] sm:p-7"
      style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-xl font-bold">{student.name}</h3>
          <p className="mt-0.5 truncate text-sm font-medium text-slate-500">{student.subject}</p>
          {student.source && source ? (
            <span
              className={`mt-2 inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-wide ${SOURCE_BADGE_STYLES[student.source]}`}
            >
              Via {source}
            </span>
          ) : (
            <span className="mt-2 inline-flex items-center rounded-full bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-400 ring-1 ring-slate-200/80">
              No source
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Edit ${student.name}`}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-[#0B1E3F]"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
            <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z" strokeLinejoin="round" />
            <path d="m13.5 6.5 4 4" />
          </svg>
        </button>
      </header>

      <ul className="mt-4 space-y-1.5 rounded-2xl bg-slate-50 px-4 py-3 text-sm">
        {ITEM_ORDER.filter((id) => student.items[id] > 0).map((id) => (
          <li key={id} className="flex items-center justify-between gap-3">
            <span className="text-slate-600">
              <span className="font-semibold text-[#0B1E3F]">{student.items[id]} ×</span>{" "}
              {itemLabel(id, student.items[id])}
            </span>
            <span className="font-medium tabular-nums text-slate-500">
              {formatEuro(student.items[id] * getPackage(id).value)}
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
          Total {formatEuro(student.packageValue)}
        </span>
        {finished && (
          <span className="admin-fade inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 px-3 py-1 text-xs font-semibold text-white shadow-sm shadow-emerald-500/30">
            <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="currentColor" aria-hidden>
              <path d="M8.1 14.2 3.9 10l1.4-1.4 2.8 2.8 6.6-6.6 1.4 1.4-8 8Z" />
            </svg>
            Completato
          </span>
        )}
      </div>

      <div className="mt-7 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onAdjust(-1)}
          disabled={done <= 0}
          aria-label="Remove one completed lesson"
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white text-[#0B1E3F] shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md active:scale-95 disabled:pointer-events-none disabled:opacity-35"
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden>
            <path d="M5 12h14" strokeLinecap="round" />
          </svg>
        </button>

        <p className="text-center tabular-nums" aria-live="polite">
          <span key={done} className="admin-pop text-5xl font-extrabold tracking-tight text-[#0B1E3F]">
            {done}
          </span>
          <span className="ml-1.5 text-2xl font-semibold text-slate-300">/ {total}</span>
        </p>

        <button
          type="button"
          onClick={handleAddLesson}
          disabled={finished}
          aria-label="Add one completed lesson"
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/25 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-emerald-500/30 active:scale-95 disabled:pointer-events-none disabled:opacity-35"
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden>
            <path d="M12 5v14M5 12h14" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <p className="mt-4 text-center text-xs text-slate-500">
        {lastMarked
          ? `Last marked: ${formatLessonWhen(lastMarked.createdAt)}`
          : done > 0
            ? "Last marked: before history started"
            : "No lesson marked yet"}
      </p>

      {lastMarked?.comment && !showNotePrompt && (
        <p className="mt-2 text-center text-xs leading-relaxed text-slate-500">
          Last note: {lastMarked.comment}
        </p>
      )}

      {showNotePrompt && noteLogId && (
        <LessonNoteForm
          key={noteLogId}
          onSave={(comment) => onSaveNote?.(comment)}
          onSkip={() => onSkipNote?.()}
        />
      )}

      <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#1D3F8F] to-emerald-500 transition-[width] duration-500 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-slate-400">Completed</dt>
          <dd className="font-semibold">
            {done} {done === 1 ? "lesson" : "lessons"}
          </dd>
        </div>
        <div className="text-right">
          <dt className="text-slate-400">Remaining</dt>
          <dd className={`font-semibold ${finished ? "text-emerald-600" : ""}`}>
            {remaining} {remaining === 1 ? "lesson" : "lessons"}
          </dd>
        </div>
      </dl>

      <div className="mt-5 border-t border-slate-100 pt-4">
        <button
          type="button"
          onClick={() => setHistoryOpen((open) => !open)}
          className="flex w-full items-center justify-between text-left text-sm font-semibold text-[#0B1E3F]"
        >
          Lesson history
          <span className="text-xs font-medium text-slate-400">
            {historyOpen ? "Hide" : history.length > 0 ? `${history.length}` : "Open"}
          </span>
        </button>
        {historyOpen && (
          <div className="mt-3 max-h-44 overflow-y-auto rounded-2xl bg-slate-50 px-4 py-3">
            {history.length === 0 ? (
              <p className="text-xs leading-relaxed text-slate-500">
                {done > 0
                  ? "Earlier lessons are in the total only. New + taps will appear here with date and time."
                  : "No dated lessons yet. Tap + after a lesson to save it here."}
              </p>
            ) : (
              <ul className="space-y-2">
                {history.map((entry) => (
                  <li key={entry.id} className="text-xs">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-medium text-[#0B1E3F]">
                        {formatLessonWhen(entry.createdAt)}
                      </span>
                      <span className="tabular-nums text-slate-500">
                        {formatLessonHours(entry.hours)}
                      </span>
                    </div>
                    {entry.comment && (
                      <p className="mt-1 leading-relaxed text-slate-500">{entry.comment}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      <footer className="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-500">
        <span>
          Earned <span className="font-semibold text-[#0B1E3F]">{formatEuro(earnedValue(student))}</span>{" "}
          of {formatEuro(student.packageValue)}
        </span>
      </footer>

      <button
        type="button"
        onClick={onEdit}
        className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm font-semibold transition hover:-translate-y-0.5 active:scale-[0.98] ${
          finished
            ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
            : "border-slate-200 bg-white text-[#0B1E3F] hover:border-slate-300 hover:shadow-sm"
        }`}
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden>
          <path d="M12 5v14M5 12h14" strokeLinecap="round" />
        </svg>
        Add lessons
      </button>
    </article>
  );
}

function LessonNoteForm({
  onSave,
  onSkip,
}: {
  onSave: (comment: string) => void;
  onSkip: () => void;
}) {
  const [note, setNote] = useState("");

  return (
    <form
      className="mt-4 rounded-2xl border border-emerald-100 bg-emerald-50/70 p-3"
      onSubmit={(event) => {
        event.preventDefault();
        onSave(note);
      }}
    >
      <label className="block text-xs font-semibold text-emerald-800">
        Optional note for this lesson
        <textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          maxLength={MAX_LESSON_COMMENT}
          rows={2}
          autoFocus
          placeholder="Es. 2 lezioni svolte (2 ore) oggi"
          className="mt-2 w-full resize-none rounded-xl border border-emerald-100 bg-white px-3 py-2 text-sm text-[#0B1E3F] outline-none focus:border-emerald-300"
        />
      </label>
      <div className="mt-2 flex gap-2">
        <button
          type="submit"
          className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white"
        >
          Save note
        </button>
        <button
          type="button"
          onClick={onSkip}
          className="rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs font-semibold text-emerald-800"
        >
          Skip
        </button>
      </div>
    </form>
  );
}
