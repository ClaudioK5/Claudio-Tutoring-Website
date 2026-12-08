/**
 * Pacchetti AI — unica fonte prezzi e quantità crediti.
 * Modifica qui per aggiornare UI e logica di acquisto.
 */

export type AiPackageId = "quiz-ai" | "simulazioni-ai" | "esame-completo";

export type AiPackage = {
  id: AiPackageId;
  name: string;
  priceEuro: number;
  quizCredits: number;
  simulationCredits: number;
  available: boolean;
  featured?: boolean;
  badge?: string;
  bullets: string[];
};

export const AI_PACKAGES: readonly AiPackage[] = [
  {
    id: "quiz-ai",
    name: "Pacchetto Quiz AI",
    priceEuro: 4.99,
    quizCredits: 15,
    simulationCredits: 0,
    available: true,
    featured: true,
    badge: "Disponibile",
    bullets: [
      "15 Quiz AI personalizzati",
      "225 domande complessive",
      "Suggerimenti e spiegazioni",
      "Pagamento unico",
      "Nessun abbonamento",
    ],
  },
  {
    id: "simulazioni-ai",
    name: "Pacchetto Simulazioni AI",
    priceEuro: 7.99,
    quizCredits: 0,
    simulationCredits: 5,
    available: false,
    badge: "Prossimamente",
    bullets: [
      "5 simulazioni d'esame personalizzate",
      "Soluzioni dettagliate",
      "PDF scaricabili",
      "Pagamento unico",
    ],
  },
  {
    id: "esame-completo",
    name: "Preparazione Esame Completa",
    priceEuro: 9.99,
    quizCredits: 15,
    simulationCredits: 5,
    available: false,
    badge: "Prossimamente",
    bullets: [
      "15 Quiz AI personalizzati",
      "5 simulazioni d'esame personalizzate",
      "Soluzioni dettagliate",
      "PDF scaricabili",
      "Pagamento unico",
    ],
  },
] as const;

export const FREE_QUIZ_CREDITS_ON_SIGNUP = 2;

export function getAiPackage(id: string) {
  return AI_PACKAGES.find((p) => p.id === id) ?? null;
}

export function formatEuroPrice(value: number) {
  return `€${value.toFixed(2).replace(".", ",")}`;
}
