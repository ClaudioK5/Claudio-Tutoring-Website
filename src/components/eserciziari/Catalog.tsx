"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ESERCIZIARI_CATEGORIES,
  ESERCIZIARI_PRODUCTS,
  type EserciziarioCategoryId,
} from "@/lib/eserciziari";
import { ProductCard } from "./ProductCard";

type SortId = "recenti" | "esercizi-desc" | "prezzo-asc" | "prezzo-desc";

const SORT_OPTIONS: { id: SortId; label: string }[] = [
  { id: "recenti", label: "Più recenti" },
  { id: "esercizi-desc", label: "Più esercizi" },
  { id: "prezzo-asc", label: "Prezzo ↑" },
  { id: "prezzo-desc", label: "Prezzo ↓" },
];

const PAGE_SIZE = 10;

function parsePage(value: string | null) {
  const n = Number(value);
  return Number.isInteger(n) && n > 1 ? n : 1;
}

function isCategoryId(value: string | null): value is EserciziarioCategoryId {
  return ESERCIZIARI_CATEGORIES.some((c) => c.id === value);
}

function isSortId(value: string | null): value is SortId {
  return SORT_OPTIONS.some((o) => o.id === value);
}

function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
}

/**
 * Catalogo eserciziari — ricerca, filtri materia, ordinamento, pagine da 10.
 * Sync URL: ?q= & ?cat= & ?sort= & ?page=
 */
export function Catalog({ isTutoringStudent = false }: { isTutoringStudent?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();

  const initialQ = searchParams.get("q") ?? "";
  const initialCat = searchParams.get("cat");
  const initialSort = searchParams.get("sort");
  const resultsRef = useRef<HTMLDivElement>(null);

  const [query, setQuery] = useState(initialQ);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQ);
  const [category, setCategory] = useState<EserciziarioCategoryId>(
    isCategoryId(initialCat) ? initialCat : "all",
  );
  const [sort, setSort] = useState<SortId>(
    isSortId(initialSort) ? initialSort : "recenti",
  );
  const [page, setPage] = useState(() => parsePage(searchParams.get("page")));

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedQuery(query), 160);
    return () => window.clearTimeout(t);
  }, [query]);

  const products = useMemo(() => {
    const q = normalize(debouncedQuery.trim());
    let list = ESERCIZIARI_PRODUCTS.filter((p) => {
      if (category !== "all" && p.category !== category) return false;
      if (!q) return true;
      const haystack = normalize(
        [
          p.title,
          p.subjectLabel,
          p.shortDescription,
          p.description,
          ...p.topics,
        ].join(" "),
      );
      return haystack.includes(q);
    });

    list = [...list];
    if (sort === "esercizi-desc") {
      list.sort((a, b) => b.exerciseCount - a.exerciseCount);
    } else if (sort === "prezzo-asc") {
      list.sort((a, b) => a.priceEuro - b.priceEuro);
    } else if (sort === "prezzo-desc") {
      list.sort((a, b) => b.priceEuro - a.priceEuro);
    }
    // "recenti" = ordine catalogo (nuovi in cima)

    return list;
  }, [debouncedQuery, category, sort]);

  const pageCount = Math.max(1, Math.ceil(products.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageProducts = products.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  useEffect(() => {
    if (page !== currentPage) setPage(currentPage);
  }, [page, currentPage]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (debouncedQuery.trim()) params.set("q", debouncedQuery.trim());
    if (category !== "all") params.set("cat", category);
    if (sort !== "recenti") params.set("sort", sort);
    if (currentPage > 1) params.set("page", String(currentPage));
    const qs = params.toString();
    const next = qs ? `${pathname}?${qs}` : pathname;
    const current = `${pathname}${searchParams.toString() ? `?${searchParams.toString()}` : ""}`;
    if (next === current) return;
    startTransition(() => {
      router.replace(next, { scroll: false });
    });
  }, [debouncedQuery, category, sort, currentPage, pathname, router, searchParams]);

  const categoriesWithProducts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of ESERCIZIARI_PRODUCTS) {
      counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
    }
    return ESERCIZIARI_CATEGORIES.filter(
      (c) => c.id === "all" || (counts.get(c.id) ?? 0) > 0,
    );
  }, []);

  function onQueryChange(value: string) {
    setQuery(value);
    setPage(1);
  }

  function onCategoryChange(id: EserciziarioCategoryId) {
    setCategory(id);
    setPage(1);
  }

  function onSortChange(id: SortId) {
    setSort(id);
    setPage(1);
  }

  function goToPage(next: number) {
    setPage(next);
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function clearFilters() {
    setQuery("");
    setDebouncedQuery("");
    setCategory("all");
    setSort("recenti");
    setPage(1);
    startTransition(() => {
      router.replace(pathname, { scroll: false });
    });
  }

  const hasActiveFilters =
    query.trim() !== "" || category !== "all" || sort !== "recenti";

  return (
    <div>
      <div className="mx-auto max-w-3xl">
        <label className="relative block">
          <span className="sr-only">Cerca eserciziario</span>
          <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-slate">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
              <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8" />
              <path
                d="M16.5 16.5L20 20"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Cerca per titolo, materia o argomento…"
            className="w-full rounded-2xl border border-navy/10 bg-white py-3.5 pl-12 pr-4 text-[0.95rem] text-navy shadow-[0_8px_24px_rgba(16,27,54,0.04)] outline-none transition placeholder:text-slate/70 focus:border-blue/35 focus:ring-2 focus:ring-blue/15"
            autoComplete="off"
          />
        </label>
      </div>

      <div
        className="mt-5 flex flex-wrap justify-center gap-2"
        role="tablist"
        aria-label="Filtra per materia"
      >
        {categoriesWithProducts.map((cat) => {
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onCategoryChange(cat.id)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                active
                  ? "bg-navy text-white shadow-sm"
                  : "border border-navy/10 bg-white text-slate hover:border-navy/20 hover:text-navy"
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate" aria-live="polite">
          <span className="font-semibold tabular-nums text-navy">{products.length}</span>
          {products.length === 1 ? " risultato" : " risultati"}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="ml-3 text-sm font-semibold text-blue transition hover:text-blue-dark"
            >
              Azzera filtri
            </button>
          )}
        </p>

        <label className="inline-flex items-center gap-2 text-sm text-slate">
          <span className="font-medium">Ordina</span>
          <select
            value={sort}
            onChange={(e) => onSortChange(e.target.value as SortId)}
            className="rounded-xl border border-navy/10 bg-white px-3 py-2 text-sm font-semibold text-navy outline-none transition focus:border-blue/35 focus:ring-2 focus:ring-blue/15"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {products.length === 0 ? (
        <div className="mt-12 text-center">
          <p className="text-base font-medium text-navy">Nessun eserciziario trovato</p>
          <p className="mt-2 text-sm text-slate">
            Prova un&apos;altra materia o cancella la ricerca.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="btn-secondary mt-5 !px-5 !py-2.5 !text-sm"
          >
            Mostra tutto il catalogo
          </button>
        </div>
      ) : (
        <div ref={resultsRef} className="scroll-mt-24">
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {pageProducts.map((product) => (
              <ProductCard
                key={product.slug}
                product={product}
                isTutoringStudent={isTutoringStudent}
              />
            ))}
          </div>

          {pageCount > 1 && (
            <nav
              className="mt-10 flex flex-wrap items-center justify-center gap-2"
              aria-label="Pagine del catalogo"
            >
              <button
                type="button"
                onClick={() => goToPage(currentPage - 1)}
                disabled={currentPage === 1}
                className="rounded-full border border-navy/10 bg-white px-4 py-2 text-sm font-semibold text-navy transition hover:border-navy/20 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Precedente
              </button>
              {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => {
                const active = n === currentPage;
                return (
                  <button
                    key={n}
                    type="button"
                    onClick={() => goToPage(n)}
                    aria-current={active ? "page" : undefined}
                    aria-label={`Pagina ${n}`}
                    className={`min-w-10 rounded-full px-3.5 py-2 text-sm font-semibold transition ${
                      active
                        ? "bg-navy text-white shadow-sm"
                        : "border border-navy/10 bg-white text-slate hover:border-navy/20 hover:text-navy"
                    }`}
                  >
                    {n}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => goToPage(currentPage + 1)}
                disabled={currentPage === pageCount}
                className="rounded-full border border-navy/10 bg-white px-4 py-2 text-sm font-semibold text-navy transition hover:border-navy/20 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Successiva
              </button>
            </nav>
          )}
        </div>
      )}
    </div>
  );
}
