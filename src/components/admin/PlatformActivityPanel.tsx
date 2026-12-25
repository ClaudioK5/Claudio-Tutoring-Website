"use client";

import { useMemo, useState, useTransition } from "react";
import { adminGetUserActivity } from "@/lib/platform/admin-actions";
import type {
  ActivityKind,
  PlatformActivityEvent,
  PlatformActivityOverview,
  PlatformUserActivity,
  PlatformUserActivityDetail,
} from "@/lib/platform/activity-types";

type Props = {
  overview: PlatformActivityOverview | null;
  loadError: string | null;
};

const KIND_LABEL: Record<ActivityKind, string> = {
  quiz: "Quiz",
  schema: "Schema",
  eserciziario: "Eserciziario",
  download: "Download",
};

function formatWhen(iso: string) {
  return new Date(iso).toLocaleString("it-IT", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDay(iso: string | null) {
  if (!iso) return "Mai usato";
  return new Date(iso).toLocaleString("it-IT", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function PlatformActivityPanel({ overview, loadError }: Props) {
  const [query, setQuery] = useState("");
  const [openUserId, setOpenUserId] = useState<string | null>(null);
  const [details, setDetails] = useState<Record<string, PlatformUserActivityDetail>>(
    {},
  );
  const [detailError, setDetailError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const users = useMemo(() => {
    if (!overview) return [];
    const q = query.trim().toLowerCase();
    if (!q) return overview.users;
    return overview.users.filter((u) => {
      const haystack = `${u.name ?? ""} ${u.email}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [overview, query]);

  function toggleUser(user: PlatformUserActivity) {
    if (openUserId === user.userId) {
      setOpenUserId(null);
      return;
    }
    setOpenUserId(user.userId);
    setDetailError(null);
    if (details[user.userId]) return;
    startTransition(async () => {
      try {
        const detail = await adminGetUserActivity(user.userId);
        if (!detail) {
          setDetailError("Utente non trovato.");
          return;
        }
        setDetails((prev) => ({ ...prev, [user.userId]: detail }));
      } catch {
        setDetailError("Impossibile caricare l'attività di questo utente.");
      }
    });
  }

  return (
    <section className="mt-10 rounded-2xl border border-navy/10 bg-white p-5 shadow-sm sm:p-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate">
          Attività piattaforma
        </p>
        <h2 className="mt-1 font-display text-2xl text-navy">Cosa fanno gli utenti</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate">
          Quiz, schemi e formulari, eserciziari personalizzati e download del catalogo.
          Il conteggio parte da quando il tracciamento è stato attivato.
        </p>
      </div>

      {loadError && (
        <p className="mt-4 rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-rose-800">
          {loadError}
        </p>
      )}

      {overview && (
        <>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <StatCard
              label="Utenti attivi 7 giorni"
              value={overview.activeUsers7d}
              hint={`${overview.userCount} account Google`}
            />
            <StatCard
              label="Quiz"
              value={overview.quizCount}
              hint={`${overview.quizCount7d} negli ultimi 7 giorni`}
            />
            <StatCard
              label="Schemi e formulari"
              value={overview.schemaCount}
              hint={`${overview.schemaCount7d} negli ultimi 7 giorni`}
            />
            <StatCard
              label="Eserciziari personalizzati"
              value={overview.eserciziarioCount}
              hint={`${overview.eserciziarioCount7d} negli ultimi 7 giorni`}
            />
            <StatCard
              label="Download catalogo"
              value={overview.downloadCount}
              hint={`${overview.downloadCount7d} negli ultimi 7 giorni`}
            />
          </div>

          <h3 className="mt-8 font-display text-lg text-navy">Attività recente</h3>
          {overview.recent.length === 0 ? (
            <p className="mt-3 text-sm text-slate">Nessuna attività registrata ancora.</p>
          ) : (
            <ul className="mt-3 divide-y divide-navy/5">
              {overview.recent.map((event) => (
                <ActivityRow key={`${event.kind}-${event.id}`} event={event} showUser />
              ))}
            </ul>
          )}

          <h3 className="mt-8 font-display text-lg text-navy">Download catalogo</h3>
          {overview.downloads.length === 0 ? (
            <p className="mt-3 text-sm text-slate">
              Nessun download registrato ancora. I download precedenti all&apos;attivazione
              non sono recuperabili.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-navy/5">
              {overview.downloads.map((event) => (
                <ActivityRow key={`download-list-${event.id}`} event={event} showUser />
              ))}
            </ul>
          )}

          <div className="mt-8 flex flex-wrap items-end justify-between gap-3">
            <h3 className="font-display text-lg text-navy">Per utente</h3>
            <label className="block min-w-[220px] flex-1 sm:max-w-xs">
              <span className="sr-only">Cerca utente</span>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cerca nome o email"
                className="w-full rounded-xl border border-navy/10 px-3 py-2 text-sm text-navy outline-none focus:border-navy/30"
              />
            </label>
          </div>

          {detailError && (
            <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-rose-800">
              {detailError}
            </p>
          )}

          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead>
                <tr className="border-b border-navy/10 text-xs uppercase tracking-wide text-slate">
                  <th className="pb-2 pr-3 font-semibold">Utente</th>
                  <th className="pb-2 pr-3 font-semibold">Quiz</th>
                  <th className="pb-2 pr-3 font-semibold">Schemi</th>
                  <th className="pb-2 pr-3 font-semibold">Eserciziari</th>
                  <th className="pb-2 pr-3 font-semibold">Download</th>
                  <th className="pb-2 pr-3 font-semibold">Ultimo uso</th>
                  <th className="pb-2 font-semibold">Dettaglio</th>
                </tr>
              </thead>
              <tbody>
                {users.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-6 text-slate">
                      Nessun utente corrisponde alla ricerca.
                    </td>
                  </tr>
                )}
                {users.map((user) => {
                  const open = openUserId === user.userId;
                  const detail = details[user.userId];
                  return (
                    <UserActivityRows
                      key={user.userId}
                      user={user}
                      open={open}
                      pending={pending && open && !detail}
                      detail={detail}
                      onToggle={() => toggleUser(user)}
                    />
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: number;
  hint: string;
}) {
  return (
    <div className="rounded-2xl border border-navy/10 bg-navy/[0.02] px-4 py-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate">{label}</p>
      <p className="mt-2 text-3xl font-extrabold tabular-nums text-navy">{value}</p>
      <p className="mt-1 text-xs text-slate">{hint}</p>
    </div>
  );
}

function UserActivityRows({
  user,
  open,
  pending,
  detail,
  onToggle,
}: {
  user: PlatformUserActivity;
  open: boolean;
  pending: boolean;
  detail: PlatformUserActivityDetail | undefined;
  onToggle: () => void;
}) {
  return (
    <>
      <tr className="border-b border-navy/5">
        <td className="py-3 pr-3">
          <p className="font-medium text-navy">{user.name || "—"}</p>
          <p className="text-xs text-slate">{user.email}</p>
        </td>
        <td className="py-3 pr-3 tabular-nums text-navy">
          {user.quizCount}
          {user.quizCount7d > 0 && (
            <span className="ml-1 text-xs text-slate">{user.quizCount7d} in 7g</span>
          )}
        </td>
        <td className="py-3 pr-3 tabular-nums text-navy">
          {user.schemaCount}
          {user.schemaCount7d > 0 && (
            <span className="ml-1 text-xs text-slate">{user.schemaCount7d} in 7g</span>
          )}
        </td>
        <td className="py-3 pr-3 tabular-nums text-navy">
          {user.eserciziarioCount}
          {user.eserciziarioCount7d > 0 && (
            <span className="ml-1 text-xs text-slate">
              {user.eserciziarioCount7d} in 7g
            </span>
          )}
        </td>
        <td className="py-3 pr-3 tabular-nums text-navy">
          {user.downloadCount}
          {user.downloadCount7d > 0 && (
            <span className="ml-1 text-xs text-slate">{user.downloadCount7d} in 7g</span>
          )}
        </td>
        <td className="py-3 pr-3 text-slate">{formatDay(user.lastActivityAt)}</td>
        <td className="py-3">
          <button
            type="button"
            onClick={onToggle}
            className="text-sm font-semibold text-blue hover:underline"
          >
            {open ? "Chiudi" : "Apri"}
          </button>
        </td>
      </tr>
      {open && (
        <tr className="border-b border-navy/5 bg-navy/[0.015]">
          <td colSpan={7} className="px-1 py-4">
            {pending && <p className="px-2 text-sm text-slate">Carico lo storico…</p>}
            {detail && <UserHistory detail={detail} />}
          </td>
        </tr>
      )}
    </>
  );
}

function UserHistory({ detail }: { detail: PlatformUserActivityDetail }) {
  const empty =
    detail.quizzes.length === 0 &&
    detail.schemi.length === 0 &&
    detail.eserciziari.length === 0 &&
    detail.downloads.length === 0;

  if (empty) {
    return <p className="px-2 text-sm text-slate">Questo account non ha ancora usato gli strumenti.</p>;
  }

  return (
    <div className="grid gap-4 px-2 lg:grid-cols-4">
      <HistoryColumn title="Quiz" events={detail.quizzes} />
      <HistoryColumn title="Schemi" events={detail.schemi} />
      <HistoryColumn title="Eserciziari" events={detail.eserciziari} />
      <HistoryColumn title="Download" events={detail.downloads} />
    </div>
  );
}

function HistoryColumn({
  title,
  events,
}: {
  title: string;
  events: PlatformActivityEvent[];
}) {
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-wide text-slate">{title}</p>
      {events.length === 0 ? (
        <p className="mt-2 text-sm text-slate">Nessuno</p>
      ) : (
        <ul className="mt-2 space-y-2">
          {events.map((event) => (
            <li key={event.id}>
              <p className="font-medium text-navy">{event.title}</p>
              <p className="text-xs text-slate">
                {formatWhen(event.createdAt)}
                {event.detail ? ` · ${event.detail}` : ""}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ActivityRow({
  event,
  showUser,
}: {
  event: PlatformActivityEvent;
  showUser?: boolean;
}) {
  return (
    <li className="flex flex-wrap items-start justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="font-medium text-navy">{event.title}</p>
        <p className="mt-0.5 text-xs text-slate">
          {showUser ? `${event.userName || event.userEmail} · ` : ""}
          {event.detail ?? ""}
        </p>
      </div>
      <div className="text-right">
        <span className="rounded-full bg-navy/5 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-navy">
          {KIND_LABEL[event.kind]}
        </span>
        <p className="mt-1 text-xs text-slate">{formatWhen(event.createdAt)}</p>
      </div>
    </li>
  );
}
