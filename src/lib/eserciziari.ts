/**
 * Catalogo eserciziari PDF — unica fonte prodotti.
 * Aggiungi qui i nuovi PDF; checkout resta disattivato finché status === "draft".
 */

export const ESERCIZIARI_CATEGORIES = [
  { id: "all", label: "Tutti" },
  { id: "analisi-1", label: "Analisi 1" },
  { id: "analisi-2", label: "Analisi 2" },
  { id: "algebra-lineare", label: "Algebra Lineare" },
  { id: "elettrotecnica", label: "Elettrotecnica" },
  { id: "fisica", label: "Fisica" },
  { id: "altro", label: "Altro" },
] as const;

export type EserciziarioCategoryId = (typeof ESERCIZIARI_CATEGORIES)[number]["id"];
export type ProductCategoryId = Exclude<EserciziarioCategoryId, "all">;

export type EserciziarioProduct = {
  slug: string;
  title: string;
  category: ProductCategoryId;
  subjectLabel: string;
  exerciseCount: number;
  difficulty: "Base" | "Intermedio" | "Avanzato" | "Crescente";
  format: "PDF";
  priceEuro: number;
  /** draft = anteprima catalogo, acquisto disattivato */
  status: "draft" | "live";
  shortDescription: string;
  description: string;
  topics: string[];
  includes: string[];
  coverAccent: string;
  coverLabel: string;
  /** Cover immagine in /public — se assente si usa la cover tipografica */
  coverImage: string | null;
  /** Path privato futuro — mai esporre in URL pubblici */
  privatePdfKey: string | null;
  previewAvailable: boolean;
  /** Solo pagine anteprima pubbliche — mai il PDF completo */
  bookPreview: BookPreviewPage[];
};

export type BookPreviewPage =
  | { kind: "cover"; src: string; label?: string }
  | {
      kind: "pdf";
      src: string;
      pdfPage: number;
      label?: string;
      /** true = middle page, pre-blurred asset + lock overlay */
      locked?: boolean;
    }
  | { kind: "cta" };

/**
 * Tutte le pagine PDF: sharp di default solo prima (esercizi) e ultima (soluzioni).
 * Passa `extraSharp` per sbloccare altre pagine (es. 11 se 12 è solo una nota).
 */
function pdfPreviewPages(
  folder: string,
  pageCount: number,
  extraSharp: readonly number[] = [],
): BookPreviewPage[] {
  const sharp = new Set<number>([1, pageCount, ...extraSharp]);
  return Array.from({ length: pageCount }, (_, i) => {
    const pdfPage = i + 1;
    const locked = !sharp.has(pdfPage);
    return {
      kind: "pdf" as const,
      src: `/images/eserciziari-preview/${folder}/page-${String(pdfPage).padStart(2, "0")}.png`,
      pdfPage,
      label: locked ? `Pagina ${pdfPage} · protetta` : `Pagina ${pdfPage}`,
      locked,
    };
  });
}

export const ESERCIZIARI_PRODUCTS: readonly EserciziarioProduct[] = [
  {
    slug: "gauss-potenziale-sovrapposizione",
    title: "Legge di Gauss, Potenziale e Sovrapposizione",
    category: "fisica",
    subjectLabel: "Fisica 2",
    exerciseCount: 30,
    difficulty: "Crescente",
    format: "PDF",
    priceEuro: 5.9,
    status: "live",
    shortDescription:
      "30 esercizi: simmetria sferica, cilindrica e sovrapposizione.",
    description:
      "Una raccolta di 30 esercizi a difficoltà crescente su legge di Gauss, potenziale e sovrapposizione: simmetria sferica e cilindrica, differenza di potenziale e lavoro, e composizione dei campi. Tracce e svolgimenti separati, pensati per l'esame di Fisica 2.",
    topics: [
      "Gauss con simmetria sferica",
      "Gauss con simmetria cilindrica",
      "Differenza di potenziale e lavoro",
      "Sovrapposizione dei campi",
      "Punti di campo nullo",
    ],
    includes: [
      "30 esercizi a difficoltà crescente",
      "Soluzioni complete passo dopo passo",
      "Formato PDF scaricabile dopo l'acquisto",
      "Ideale per ripasso e preparazione all'esame di Fisica 2",
    ],
    coverAccent: "#1D4ED8",
    coverLabel: "F2",
    coverImage: "/images/cover-gauss-potenziale-sovrapposizione.jpg",
    privatePdfKey:
      "ClaudioTutoring_30_Esercizi_Gauss_Potenziale_Sovrapposizione.pdf",
    previewAvailable: true,
    bookPreview: [
      {
        kind: "cover",
        src: "/images/cover-gauss-potenziale-sovrapposizione.jpg",
        label: "Copertina",
      },
      ...pdfPreviewPages("gauss-potenziale-sovrapposizione", 21),
      { kind: "cta" },
    ],
  },
  {
    slug: "limiti-forma-indeterminata-0-0",
    title: "Limiti Forma Indeterminata 0/0",
    category: "analisi-1",
    subjectLabel: "Analisi 1",
    exerciseCount: 30,
    difficulty: "Crescente",
    format: "PDF",
    priceEuro: 5.9,
    status: "live",
    shortDescription:
      "30 esercizi: scomposizioni, limiti notevoli e Taylor.",
    description:
      "Una raccolta di 30 limiti nella forma indeterminata 0/0, a difficoltà crescente: raccoglimento, scomposizioni di polinomi, limiti notevoli e sviluppi di Taylor. Tracce e svolgimenti separati, pensati per l'esame di Analisi Matematica I.",
    topics: [
      "Raccoglimento a fattor comune",
      "Scomposizioni di polinomi",
      "Limiti notevoli",
      "Sviluppi di Taylor",
      "Forma indeterminata 0/0",
    ],
    includes: [
      "30 esercizi a difficoltà crescente",
      "Soluzioni complete passo dopo passo",
      "Formato PDF scaricabile dopo l'acquisto",
      "Ideale per ripasso e preparazione all'esame di Analisi 1",
    ],
    coverAccent: "#C2410C",
    coverLabel: "A1",
    coverImage: "/images/cover-limiti-forma-indeterminata-0-0.jpg",
    privatePdfKey: "ClaudioTutoring_30_Limiti_Forma_Indeterminata_0_su_0.pdf",
    previewAvailable: true,
    bookPreview: [
      {
        kind: "cover",
        src: "/images/cover-limiti-forma-indeterminata-0-0.jpg",
        label: "Copertina",
      },
      ...pdfPreviewPages("limiti-forma-indeterminata-0-0", 8),
      { kind: "cta" },
    ],
  },
  {
    slug: "flusso-gauss-conduttori",
    title: "Flusso Elettrico, Legge di Gauss e Conduttori",
    category: "fisica",
    subjectLabel: "Fisica 2",
    exerciseCount: 30,
    difficulty: "Crescente",
    format: "PDF",
    priceEuro: 5.9,
    status: "live",
    shortDescription:
      "30 esercizi: flusso, simmetrie ed equilibrio elettrostatico.",
    description:
      "Una raccolta di 30 esercizi a difficoltà crescente su flusso elettrico, legge di Gauss e conduttori: superfici chiuse, simmetrie, equazioni locali del campo, potenziale ed equilibrio elettrostatico. Tracce e svolgimenti separati, pensati per l'esame di Fisica 2.",
    topics: [
      "Flusso attraverso superfici chiuse",
      "Legge di Gauss e angolo solido",
      "Simmetrie e distribuzioni continue",
      "Equazioni locali del campo elettrostatico",
      "Potenziale e conduttori in equilibrio",
    ],
    includes: [
      "30 esercizi a difficoltà crescente",
      "Soluzioni complete passo dopo passo",
      "Formato PDF scaricabile dopo l'acquisto",
      "Ideale per ripasso e preparazione all'esame di Fisica 2",
    ],
    coverAccent: "#059669",
    coverLabel: "F2",
    coverImage: "/images/cover-flusso-gauss-conduttori.jpg",
    privatePdfKey: "ClaudioTutoring_30_Esercizi_Gauss_e_Conduttori.pdf",
    previewAvailable: true,
    bookPreview: [
      {
        kind: "cover",
        src: "/images/cover-flusso-gauss-conduttori.jpg",
        label: "Copertina",
      },
      ...pdfPreviewPages("flusso-gauss-conduttori", 15),
      { kind: "cta" },
    ],
  },
  {
    slug: "pendolo-fisico-dinamica-rotazionale",
    title: "Pendolo Fisico e Dinamica Rotazionale",
    category: "fisica",
    subjectLabel: "Fisica 1",
    exerciseCount: 26,
    difficulty: "Crescente",
    format: "PDF",
    priceEuro: 5.9,
    status: "live",
    shortDescription:
      "26 esercizi: piccole oscillazioni e tubi rotanti.",
    description:
      "Una raccolta di 26 esercizi a difficoltà crescente su pendolo fisico e dinamica rotazionale: 13 esercizi sulle piccole oscillazioni dei corpi rigidi e 13 sulle masse scorrevoli in tubi rotanti. Tracce e svolgimenti separati, pensati per l'esame di Fisica 1.",
    topics: [
      "Momento d'inerzia e teorema di Huygens-Steiner",
      "Pendolo fisico e periodo delle piccole oscillazioni",
      "Minimo del periodo e problemi inversi",
      "Masse scorrevoli in tubi rotanti",
      "Conservazione di energia e momento angolare",
    ],
    includes: [
      "26 esercizi a difficoltà crescente",
      "Soluzioni complete passo dopo passo",
      "Formato PDF scaricabile dopo l'acquisto",
      "Ideale per ripasso e preparazione all'esame di Fisica 1",
    ],
    coverAccent: "#CA8A04",
    coverLabel: "F1",
    coverImage: "/images/cover-pendolo-fisico-dinamica-rotazionale.jpg",
    privatePdfKey:
      "ClaudioTutoring_26_Esercizi_Pendolo_Fisico_e_Dinamica_Rotazionale.pdf",
    previewAvailable: true,
    bookPreview: [
      {
        kind: "cover",
        src: "/images/cover-pendolo-fisico-dinamica-rotazionale.jpg",
        label: "Copertina",
      },
      ...pdfPreviewPages("pendolo-fisico-dinamica-rotazionale", 17),
      { kind: "cta" },
    ],
  },
  {
    slug: "integrali-funzioni-due-variabili",
    title: "Integrali e Funzioni di due Variabili",
    category: "analisi-2",
    subjectLabel: "Analisi 1 e 2",
    exerciseCount: 41,
    difficulty: "Crescente",
    format: "PDF",
    priceEuro: 5.9,
    status: "live",
    shortDescription:
      "41 esercizi: integrali doppi, continuità e derivate.",
    description:
      "Una raccolta di 41 esercizi a difficoltà crescente: 25 integrali in una variabile, 10 integrali doppi e 6 esercizi su continuità, derivate e differenziabilità. Tracce e svolgimenti separati, pensati per gli esami di Analisi Matematica I e II.",
    topics: [
      "Integrali in una variabile",
      "Integrali doppi",
      "Continuità in R²",
      "Derivate parziali e direzionali",
      "Differenziabilità",
    ],
    includes: [
      "41 esercizi a difficoltà crescente",
      "Soluzioni complete passo dopo passo",
      "Formato PDF scaricabile dopo l'acquisto",
      "Ideale per ripasso e preparazione agli esami di Analisi 1 e 2",
    ],
    coverAccent: "#BE123C",
    coverLabel: "A2",
    coverImage: "/images/cover-integrali-funzioni-due-variabili.jpg",
    privatePdfKey:
      "ClaudioTutoring_41_Esercizi_Integrali_e_Funzioni_due_Variabili.pdf",
    previewAvailable: true,
    bookPreview: [
      {
        kind: "cover",
        src: "/images/cover-integrali-funzioni-due-variabili.jpg",
        label: "Copertina",
      },
      ...pdfPreviewPages("integrali-funzioni-due-variabili", 17),
      { kind: "cta" },
    ],
  },
  {
    slug: "autovalori-autovettori-diagonalizzazione",
    title: "Autovalori, Autovettori e Diagonalizzazione",
    category: "algebra-lineare",
    subjectLabel: "Algebra Lineare",
    exerciseCount: 20,
    difficulty: "Crescente",
    format: "PDF",
    priceEuro: 5.9,
    status: "live",
    shortDescription:
      "20 esercizi: autospazi, molteplicità, matrici P e D.",
    description:
      "Una raccolta di 20 esercizi a difficoltà crescente su autovalori, autovettori, autospazi e diagonalizzazione: matrici 2×2, 3×3 e 4×4, molteplicità algebriche e geometriche, e costruzione di P e D. Tracce e svolgimenti separati, pensati per l'esame di Algebra Lineare.",
    topics: [
      "Polinomio caratteristico e autovalori",
      "Autospazi e molteplicità",
      "Diagonalizzazione su R",
      "Matrici P e D",
      "Casi con parametro e ordine 4",
    ],
    includes: [
      "20 esercizi a difficoltà crescente",
      "Soluzioni complete passo dopo passo",
      "Formato PDF scaricabile dopo l'acquisto",
      "Ideale per ripasso e preparazione all'esame di Algebra Lineare",
    ],
    coverAccent: "#1D4ED8",
    coverLabel: "AL",
    coverImage: "/images/cover-autovalori-autovettori-diagonalizzazione.jpg",
    privatePdfKey:
      "ClaudioTutoring_20_Autovalori_Autovettori_Diagonalizzazione.pdf",
    previewAvailable: true,
    bookPreview: [
      {
        kind: "cover",
        src: "/images/cover-autovalori-autovettori-diagonalizzazione.jpg",
        label: "Copertina",
      },
      ...pdfPreviewPages("autovalori-autovettori-diagonalizzazione", 14),
      { kind: "cta" },
    ],
  },
  {
    slug: "integrali-doppi",
    title: "Integrali Doppi",
    category: "analisi-2",
    subjectLabel: "Analisi 2",
    exerciseCount: 25,
    difficulty: "Crescente",
    format: "PDF",
    priceEuro: 5.9,
    status: "live",
    shortDescription:
      "25 esercizi: domini, coordinate polari e Jacobiano.",
    description:
      "Una raccolta di 25 esercizi a difficoltà crescente sugli integrali doppi: domini rettangolari e normali, ricostruzione di regioni, inversione dell'ordine di integrazione, coordinate polari e cambi di variabili. Tracce e svolgimenti separati, pensati per l'esame di Analisi Matematica II.",
    topics: [
      "Domini rettangolari e normali",
      "Ricostruzione del dominio e inversione dell'ordine",
      "Coordinate polari",
      "Jacobiano e cambi di variabili",
      "Aree e integrali su regioni avanzate",
    ],
    includes: [
      "25 esercizi a difficoltà crescente",
      "Soluzioni complete passo dopo passo",
      "Formato PDF scaricabile dopo l'acquisto",
      "Ideale per ripasso e preparazione all'esame di Analisi 2",
    ],
    coverAccent: "#7C3AED",
    coverLabel: "A2",
    coverImage: "/images/cover-integrali-doppi.jpg",
    privatePdfKey: "ClaudioTutoring_25_Integrali_Doppi.pdf",
    previewAvailable: true,
    bookPreview: [
      {
        kind: "cover",
        src: "/images/cover-integrali-doppi.jpg",
        label: "Copertina",
      },
      ...pdfPreviewPages("integrali-doppi", 12),
      { kind: "cta" },
    ],
  },
  {
    slug: "campo-elettrico-distribuzioni-carica",
    title: "Campo Elettrico e Distribuzioni di Carica",
    category: "fisica",
    subjectLabel: "Fisica 2",
    exerciseCount: 30,
    difficulty: "Crescente",
    format: "PDF",
    priceEuro: 5.9,
    status: "live",
    shortDescription:
      "30 esercizi: legge di Coulomb, campo elettrico e cariche continue.",
    description:
      "Una raccolta di 30 esercizi a difficoltà crescente di elettrostatica: legge di Coulomb, campo elettrico di cariche puntiformi, densità lineari, superficiali e volumiche, e campi generati da distribuzioni continue (aste, anelli, dischi). Tracce e svolgimenti separati, pensati per l'esame di Fisica 2.",
    topics: [
      "Legge di Coulomb",
      "Campo elettrico di cariche puntiformi",
      "Densità di carica λ, σ, ρ",
      "Distribuzioni continue (asta, anello, disco)",
      "Esercizi in stile esame di Fisica 2",
    ],
    includes: [
      "30 esercizi a difficoltà crescente",
      "Soluzioni complete passo dopo passo",
      "Formato PDF scaricabile dopo l'acquisto",
      "Ideale per ripasso e preparazione all'esame di Fisica 2",
    ],
    coverAccent: "#6D28D9",
    coverLabel: "F2",
    coverImage: "/images/cover-campo-elettrico-distribuzioni-carica.jpg",
    privatePdfKey: "ClaudioTutoring_30_Esercizi_Elettrostatica.pdf",
    previewAvailable: true,
    bookPreview: [
      {
        kind: "cover",
        src: "/images/cover-campo-elettrico-distribuzioni-carica.jpg",
        label: "Copertina",
      },
      ...pdfPreviewPages("campo-elettrico-distribuzioni-carica", 21),
      { kind: "cta" },
    ],
  },
  {
    slug: "equazioni-disequazioni-goniometriche",
    title: "Equazioni e Disequazioni Goniometriche",
    category: "analisi-1",
    subjectLabel: "Trigonometria",
    exerciseCount: 35,
    difficulty: "Crescente",
    format: "PDF",
    priceEuro: 5.9,
    status: "live",
    shortDescription:
      "35 esercizi: equazioni, disequazioni, secondo grado e angolo aggiunto.",
    description:
      "Una raccolta di 35 esercizi a difficoltà crescente su equazioni e disequazioni goniometriche: forme elementari, equazioni di secondo grado, metodo dell'angolo aggiunto e rappresentazione sul cerchio. Tracce e svolgimenti separati, ideale per consolidare la trigonometria prima dell'esame di Analisi 1.",
    topics: [
      "Equazioni goniometriche elementari",
      "Disequazioni goniometriche",
      "Equazioni di secondo grado",
      "Metodo dell'angolo aggiunto",
      "Rappresentazione sul cerchio",
    ],
    includes: [
      "35 esercizi a difficoltà crescente",
      "Soluzioni complete passo dopo passo",
      "Formato PDF scaricabile dopo l'acquisto",
      "Ideale per consolidare trigonometria e prerequisiti di Analisi 1",
    ],
    coverAccent: "#5B21B6",
    coverLabel: "TR",
    coverImage: "/images/cover-equazioni-disequazioni-goniometriche.jpg",
    privatePdfKey:
      "ClaudioTutoring_35_Equazioni_e_Disequazioni_Goniometriche_con_Cerchi.pdf",
    previewAvailable: true,
    bookPreview: [
      {
        kind: "cover",
        src: "/images/cover-equazioni-disequazioni-goniometriche.jpg",
        label: "Copertina",
      },
      ...pdfPreviewPages("equazioni-disequazioni-goniometriche", 22),
      { kind: "cta" },
    ],
  },
  {
    slug: "prerequisiti-analisi-1",
    title: "Prerequisiti di Analisi 1",
    category: "analisi-1",
    subjectLabel: "Analisi 1",
    exerciseCount: 50,
    difficulty: "Crescente",
    format: "PDF",
    priceEuro: 5.9,
    status: "live",
    shortDescription:
      "50 esercizi: disequazioni, logaritmi, esponenziali e prerequisiti essenziali.",
    description:
      "Una raccolta di 50 esercizi a difficoltà crescente sui prerequisiti fondamentali di Analisi 1: disequazioni di secondo grado, disequazioni fratte, sistemi di disequazioni, proprietà dei logaritmi ed equazioni esponenziali. Tracce e svolgimenti separati, ideale per colmare le basi prima dell'esame.",
    topics: [
      "Disequazioni di secondo grado",
      "Disequazioni fratte",
      "Sistemi di disequazioni",
      "Proprietà dei logaritmi",
      "Equazioni esponenziali",
    ],
    includes: [
      "50 esercizi a difficoltà crescente",
      "Soluzioni complete passo dopo passo",
      "Formato PDF scaricabile dopo l'acquisto",
      "Ideale per consolidare i prerequisiti di Analisi 1",
    ],
    coverAccent: "#9A3412",
    coverLabel: "A1",
    coverImage: "/images/cover-prerequisiti-analisi-1.jpg",
    privatePdfKey:
      "ClaudioTutoring_Prerequisiti_Analisi1_50_Esercizi_Soluzioni_Disuguaglianze.pdf",
    previewAvailable: true,
    bookPreview: [
      {
        kind: "cover",
        src: "/images/cover-prerequisiti-analisi-1.jpg",
        label: "Copertina",
      },
      ...pdfPreviewPages("prerequisiti-analisi-1", 13),
      { kind: "cta" },
    ],
  },
  {
    slug: "punti-stazionari-e-fourier",
    title: "Punti Stazionari e Serie di Fourier",
    category: "analisi-2",
    subjectLabel: "Analisi 2",
    exerciseCount: 30,
    difficulty: "Crescente",
    format: "PDF",
    priceEuro: 5.9,
    status: "live",
    shortDescription:
      "30 esercizi: Hessiana, massimi e minimi, coefficienti di Fourier.",
    description:
      "Una raccolta di 30 esercizi a difficoltà crescente: 15 sulla classificazione dei punti stazionari (gradiente, Hessiana, massimi, minimi e selle) e 15 sulle serie di Fourier. Tracce e svolgimenti separati, pensati per l'esame di Analisi Matematica II.",
    topics: [
      "Punti stazionari e gradiente",
      "Matrice Hessiana e discriminante",
      "Massimi, minimi e selle",
      "Coefficienti di Fourier",
      "Sviluppi in seni e coseni",
    ],
    includes: [
      "30 esercizi a difficoltà crescente",
      "Soluzioni complete passo dopo passo",
      "Formato PDF scaricabile dopo l'acquisto",
      "Ideale per ripasso e preparazione all'esame di Analisi 2",
    ],
    coverAccent: "#0F766E",
    coverLabel: "A2",
    coverImage: "/images/cover-punti-stazionari-fourier.jpg",
    privatePdfKey: "ClaudioTutoring_30_Punti_Stazionari_e_Fourier.pdf",
    previewAvailable: true,
    bookPreview: [
      {
        kind: "cover",
        src: "/images/cover-punti-stazionari-fourier.jpg",
        label: "Copertina",
      },
      ...pdfPreviewPages("punti-stazionari-fourier", 20),
      { kind: "cta" },
    ],
  },
  {
    slug: "serie-di-fourier",
    title: "Serie di Fourier",
    category: "analisi-2",
    subjectLabel: "Analisi 2",
    exerciseCount: 25,
    difficulty: "Crescente",
    format: "PDF",
    priceEuro: 5.9,
    status: "live",
    shortDescription:
      "25 esercizi: funzioni periodiche, seni e coseni, coefficienti di Fourier.",
    description:
      "Una raccolta di 25 esercizi a difficoltà crescente sulle serie di Fourier: simmetrie, funzioni a tratti, periodi arbitrari, sviluppi in seni e coseni. Tracce e svolgimenti separati, pensati per l'esame di Analisi Matematica II.",
    topics: [
      "Funzioni periodiche e prolungamenti",
      "Coefficienti a₀, aₙ, bₙ",
      "Sviluppi in seni e coseni",
      "Simmetrie e funzioni a tratti",
      "Esercizi in stile esame di Analisi 2",
    ],
    includes: [
      "25 esercizi a difficoltà crescente",
      "Soluzioni complete passo dopo passo",
      "Formato PDF scaricabile dopo l'acquisto",
      "Ideale per ripasso e preparazione all'esame di Analisi 2",
    ],
    coverAccent: "#EA580C",
    coverLabel: "A2",
    coverImage: "/images/cover-serie-di-fourier.jpg",
    privatePdfKey: "ClaudioTutoring_25_Serie_di_Fourier.pdf",
    previewAvailable: true,
    bookPreview: [
      {
        kind: "cover",
        src: "/images/cover-serie-di-fourier.jpg",
        label: "Copertina",
      },
      ...pdfPreviewPages("serie-di-fourier", 21),
      { kind: "cta" },
    ],
  },
  {
    slug: "equazioni-differenziali",
    title: "Equazioni Differenziali",
    category: "analisi-2",
    subjectLabel: "Analisi 2",
    exerciseCount: 25,
    difficulty: "Crescente",
    format: "PDF",
    priceEuro: 5.9,
    status: "live",
    shortDescription:
      "25 esercizi: variabili separabili, lineari del primo e secondo ordine, Cauchy.",
    description:
      "Una raccolta di 25 esercizi a difficoltà crescente sulle equazioni differenziali ordinarie: variabili separabili, equazioni lineari del primo ordine, lineari del secondo ordine omogenee e non omogenee, problemi di Cauchy. Tracce e svolgimenti separati, pensati per l'esame di Analisi Matematica II.",
    topics: [
      "Variabili separabili",
      "Equazioni lineari del primo ordine",
      "Equazioni lineari del secondo ordine",
      "Problemi di Cauchy",
      "Esercizi in stile esame di Analisi 2",
    ],
    includes: [
      "25 esercizi a difficoltà crescente",
      "Soluzioni complete passo dopo passo",
      "Formato PDF scaricabile dopo l'acquisto",
      "Ideale per ripasso e preparazione all'esame di Analisi 2",
    ],
    coverAccent: "#312E81",
    coverLabel: "A2",
    coverImage: "/images/cover-equazioni-differenziali.jpg",
    privatePdfKey: "equazioni_differenziali.pdf",
    previewAvailable: true,
    bookPreview: [
      {
        kind: "cover",
        src: "/images/cover-equazioni-differenziali.jpg",
        label: "Copertina",
      },
      ...pdfPreviewPages("equazioni-differenziali", 11),
      { kind: "cta" },
    ],
  },
  {
    slug: "metodo-dei-nodi",
    title: "Metodo dei Nodi",
    category: "elettrotecnica",
    subjectLabel: "Elettrotecnica",
    exerciseCount: 15,
    difficulty: "Crescente",
    format: "PDF",
    priceEuro: 5.9,
    status: "live",
    shortDescription:
      "15 esercizi: generatori, supernodi, leggi di Kirchhoff e soluzioni passo dopo passo.",
    description:
      "Una raccolta di 15 esercizi a difficoltà crescente sul metodo dei nodi: circuiti resistivi, generatori ideali, supernodi e regime sinusoidale, senza Laplace né equazioni differenziali. Tracce e svolgimenti separati, pensati per l'esame di Elettrotecnica.",
    topics: [
      "Metodo dei nodi",
      "Generatori ideali di tensione e corrente",
      "Supernodi",
      "Leggi di Kirchhoff",
      "Circuiti in regime sinusoidale",
    ],
    includes: [
      "15 esercizi a difficoltà crescente",
      "Soluzioni complete passo dopo passo",
      "Formato PDF scaricabile dopo l'acquisto",
      "Ideale per ripasso e preparazione all'esame di Elettrotecnica",
    ],
    coverAccent: "#0E7490",
    coverLabel: "ET",
    coverImage: "/images/cover-metodo-dei-nodi.jpg",
    privatePdfKey: "ClaudioTutoring_15_Esercizi_Metodo_dei_Nodi.pdf",
    previewAvailable: true,
    bookPreview: [
      {
        kind: "cover",
        src: "/images/cover-metodo-dei-nodi.jpg",
        label: "Copertina",
      },
      ...pdfPreviewPages("metodo-dei-nodi", 28),
      { kind: "cta" },
    ],
  },
  {
    slug: "massimi-e-minimi-vincolati",
    title: "Massimi e Minimi Vincolati",
    category: "analisi-2",
    subjectLabel: "Analisi 2",
    exerciseCount: 35,
    difficulty: "Crescente",
    format: "PDF",
    priceEuro: 5.9,
    status: "live",
    shortDescription:
      "35 esercizi: moltiplicatori di Lagrange, 1 e 2 vincoli, soluzioni passo dopo passo.",
    description:
      "Una raccolta di 35 esercizi di difficoltà crescente su massimi e minimi vincolati: moltiplicatori di Lagrange, punti interni, frontiere, vincoli attivi e intersezioni. Tracce e svolgimenti separati, pensati per l'esame di Analisi Matematica II.",
    topics: [
      "Moltiplicatori di Lagrange",
      "Vincoli singoli e doppi",
      "Punti interni e frontiere",
      "Vincoli attivi e intersezioni",
      "Esercizi in stile esame di Analisi 2",
    ],
    includes: [
      "35 esercizi a difficoltà crescente",
      "Soluzioni complete passo dopo passo",
      "Formato PDF scaricabile dopo l'acquisto",
      "Ideale per ripasso e preparazione all'esame di Analisi 2",
    ],
    coverAccent: "#9A3412",
    coverLabel: "A2",
    coverImage: "/images/cover-massimi-minimi-vincolati.jpg",
    privatePdfKey:
      "ClaudioTutoring_35_Massimi_Minimi_Lagrange_Svolgimenti_Completi.pdf",
    previewAvailable: true,
    bookPreview: [
      {
        kind: "cover",
        src: "/images/cover-massimi-minimi-vincolati.jpg",
        label: "Copertina",
      },
      ...pdfPreviewPages("massimi-minimi-vincolati", 31),
      { kind: "cta" },
    ],
  },
  {
    slug: "100-limiti",
    title: "100 Limiti",
    category: "analisi-1",
    subjectLabel: "Analisi 1",
    exerciseCount: 100,
    difficulty: "Crescente",
    format: "PDF",
    priceEuro: 5.9,
    status: "live",
    shortDescription:
      "100 limiti: forme indeterminate, limiti notevoli, confronti, Taylor e successioni.",
    description:
      "Una raccolta ampia di 100 esercizi di difficoltà crescente su limiti di funzioni e successioni: limiti immediati, forme indeterminate, limiti notevoli, confronti asintotici, sviluppi di Taylor e successioni. Tracce e svolgimenti separati, pensati per allenarti all'esame di Analisi 1.",
    topics: [
      "Limiti immediati e forme indeterminate",
      "Limiti notevoli",
      "Confronti asintotici",
      "Sviluppi di Taylor",
      "Limiti di successioni",
    ],
    includes: [
      "100 esercizi a difficoltà crescente",
      "Soluzioni dettagliate passo dopo passo",
      "Formato PDF scaricabile dopo l'acquisto",
      "Ideale per ripasso e preparazione all'esame di Analisi 1",
    ],
    coverAccent: "#14532D",
    coverLabel: "A1",
    coverImage: "/images/cover-100-limiti.jpg",
    privatePdfKey: "ClaudioTutoring_100_Limiti_Soluzioni_Dettagliate.pdf",
    previewAvailable: true,
    bookPreview: [
      {
        kind: "cover",
        src: "/images/cover-100-limiti.jpg",
        label: "Copertina",
      },
      ...pdfPreviewPages("100-limiti", 23),
      { kind: "cta" },
    ],
  },
  {
    slug: "basi-e-sottospazi-vettoriali",
    title: "Basi e Sottospazi Vettoriali",
    category: "algebra-lineare",
    subjectLabel: "Algebra Lineare",
    exerciseCount: 20,
    difficulty: "Crescente",
    format: "PDF",
    priceEuro: 5.9,
    status: "live",
    shortDescription:
      "Generatori, indipendenza lineare, dimensione, nuclei e immagini con soluzioni complete.",
    description:
      "Una raccolta di 20 esercizi a difficoltà crescente su basi, dimensione, generatori, indipendenza lineare, nuclei, immagini, somme e intersezioni di sottospazi. Ogni svolgimento è dettagliato passo dopo passo, come si richiede all'esame di Algebra Lineare.",
    topics: [
      "Generatori e Span",
      "Indipendenza lineare",
      "Basi e dimensione",
      "Nucleo e immagine",
      "Somme e intersezioni di sottospazi",
    ],
    includes: [
      "20 esercizi a difficoltà crescente",
      "Soluzioni complete e commentate",
      "Formato PDF scaricabile dopo l'acquisto",
      "Ideale per ripasso e preparazione all'esame di Algebra Lineare",
    ],
    coverAccent: "#7C2D12",
    coverLabel: "AL",
    coverImage: "/images/cover-basi-sottospazi.jpg",
    privatePdfKey: "ClaudioTutoring_20_Esercizi_Basi_Sottospazi_Vettoriali.pdf",
    previewAvailable: true,
    bookPreview: [
      {
        kind: "cover",
        src: "/images/cover-basi-sottospazi.jpg",
        label: "Copertina",
      },
      ...pdfPreviewPages("basi-sottospazi", 11),
      { kind: "cta" },
    ],
  },
  {
    slug: "continuita-derivabilita-differenziabilita",
    title: "Continuità, Derivabilità e Differenziabilità",
    category: "analisi-2",
    subjectLabel: "Analisi 2",
    exerciseCount: 20,
    difficulty: "Crescente",
    format: "PDF",
    priceEuro: 5.9,
    status: "live",
    shortDescription:
      "Limiti in R², derivate direzionali, gradiente e differenziabilità con soluzioni complete.",
    description:
      "Una raccolta di 20 esercizi su continuità, derivate parziali e direzionali, differenziabilità e formula del gradiente — i temi tipici di Analisi Matematica II. Ogni svolgimento è dettagliato passo dopo passo, così puoi ripercorrere il ragionamento come a lezione.",
    topics: [
      "Limiti e continuità in R²",
      "Derivate parziali e direzionali",
      "Gradiente e piano tangente",
      "Differenziabilità",
      "Esercizi in stile esame di Analisi 2",
    ],
    includes: [
      "20 esercizi a difficoltà crescente",
      "Soluzioni complete e commentate",
      "Formato PDF scaricabile dopo l'acquisto",
      "Ideale per ripasso e preparazione all'esame di Analisi 2",
    ],
    coverAccent: "#0B5D5E",
    coverLabel: "A2",
    coverImage: "/images/cover-continuita-derivabilita.jpg",
    privatePdfKey: "Dispensa_Analisi2_20_Esercizi_Soluzioni_Dettagliate.pdf",
    previewAvailable: true,
    bookPreview: [
      {
        kind: "cover",
        src: "/images/cover-continuita-derivabilita.jpg",
        label: "Copertina",
      },
      ...pdfPreviewPages("continuita-derivabilita", 16),
      { kind: "cta" },
    ],
  },
  {
    slug: "sistemi-lineari-rouche-capelli",
    title: "Sistemi Lineari e Rouché–Capelli",
    category: "algebra-lineare",
    subjectLabel: "Algebra Lineare",
    exerciseCount: 20,
    difficulty: "Crescente",
    format: "PDF",
    priceEuro: 5.9,
    status: "live",
    shortDescription:
      "Sistemi 2×2, 3×3 e 4×4, parametro k e soluzioni svolte passo dopo passo.",
    description:
      "Una raccolta mirata per consolidare sistemi lineari e il teorema di Rouché–Capelli. Gli esercizi salgono di difficoltà in modo progressivo: parti dai casi classici e arrivi a sistemi parametrici, con soluzioni spiegate in modo chiaro, come a lezione.",
    topics: [
      "Sistemi lineari 2×2, 3×3 e 4×4",
      "Teorema di Rouché–Capelli",
      "Sistemi con parametro k",
      "Discussione delle soluzioni",
      "Metodo di risoluzione passo dopo passo",
    ],
    includes: [
      "20 esercizi a difficoltà crescente",
      "Soluzioni complete e commentate",
      "Formato PDF scaricabile dopo l'acquisto",
      "Ideale per ripasso e preparazione all'esame",
    ],
    coverAccent: "#1D3F8F",
    coverLabel: "AL",
    coverImage: "/images/cover-sistemi-lineari.jpg",
    privatePdfKey: "ClaudioTutoring_20_Sistemi_Lineari_Gauss_Completo.pdf",
    previewAvailable: true,
    bookPreview: [
      {
        kind: "cover",
        src: "/images/cover-sistemi-lineari.jpg",
        label: "Copertina",
      },
      ...pdfPreviewPages("sistemi-lineari", 18),
      { kind: "cta" },
    ],
  },
  {
    slug: "numeri-complessi-e-integrali",
    title: "Numeri Complessi e Integrali",
    category: "analisi-1",
    subjectLabel: "Analisi 1",
    exerciseCount: 24,
    difficulty: "Crescente",
    format: "PDF",
    priceEuro: 5.9,
    status: "live",
    shortDescription:
      "Numeri complessi e integrali con soluzioni spiegate passo dopo passo.",
    description:
      "Due nuclei fondamentali di Analisi 1 in un unico eserciziario: numeri complessi e integrali. Ogni esercizio è pensato per allenarti sull'esame, con passaggi esplicitati così puoi ricostruire il ragionamento anche da solo.",
    topics: [
      "Forma algebrica e trigonometrica",
      "Operazioni con i numeri complessi",
      "Integrali indefiniti e definiti",
      "Tecniche di integrazione ricorrenti",
      "Esercizi in stile esame",
    ],
    includes: [
      "24 esercizi a difficoltà crescente",
      "Soluzioni passo dopo passo",
      "Formato PDF scaricabile dopo l'acquisto",
      "Utile sia per ripasso che per pratica mirata",
    ],
    coverAccent: "#0B5D4E",
    coverLabel: "A1",
    coverImage: "/images/cover-numeri-complessi-integrali.png",
    privatePdfKey: "ClaudioTutoring_Complessi_e_Integrali.pdf",
    previewAvailable: true,
    bookPreview: [
      {
        kind: "cover",
        src: "/images/cover-numeri-complessi-integrali.png",
        label: "Copertina",
      },
      ...pdfPreviewPages("numeri-complessi", 10),
      { kind: "cta" },
    ],
  },
  {
    slug: "studi-di-funzione",
    title: "Studi di Funzione",
    category: "analisi-1",
    subjectLabel: "Analisi 1",
    exerciseCount: 15,
    difficulty: "Crescente",
    format: "PDF",
    priceEuro: 5.9,
    status: "live",
    shortDescription:
      "15 studi di funzione completi: dominio, limiti, derivate, asintoti e grafici.",
    description:
      "Una raccolta ragionata di 15 studi di funzione svolti passo dopo passo. Per ogni funzione lavori su dominio, simmetrie, intersezioni, segno, limiti e asintoti, derivate (monotonia e estremi), concavità e flessi, fino al grafico qualitativo — come si richiede all'esame di Analisi 1.",
    topics: [
      "Dominio naturale e simmetrie",
      "Limiti e asintoti (verticali, orizzontali, obliqui)",
      "Derivata prima: monotonia, massimi e minimi",
      "Derivata seconda: concavità e flessi",
      "Grafici qualitativi verificati",
    ],
    includes: [
      "15 studi di funzione completi",
      "Soluzioni dettagliate passo dopo passo",
      "Formato PDF scaricabile dopo l'acquisto",
      "Ideale per ripasso e preparazione all'esame di Analisi 1",
    ],
    coverAccent: "#6B21A8",
    coverLabel: "SF",
    coverImage: "/images/cover-studi-di-funzione-v4.jpg",
    privatePdfKey:
      "ClaudioTutoring_15_Studi_di_Funzione_Stile_Originale_1.pdf",
    previewAvailable: true,
    bookPreview: [
      {
        kind: "cover",
        src: "/images/cover-studi-di-funzione-v4.jpg",
        label: "Copertina",
      },
      ...pdfPreviewPages("studi-di-funzione", 12, [11]),
      { kind: "cta" },
    ],
  },
];

export function formatProductPrice(euro: number) {
  return `€${euro.toFixed(2).replace(".", ",")}`;
}

export function getProductBySlug(slug: string) {
  return ESERCIZIARI_PRODUCTS.find((p) => p.slug === slug);
}

/** Homepage shelf: 12 featured covers, in the curated display order. */
export const HOMEPAGE_ESERCIZIARI_SLUGS = [
  "limiti-forma-indeterminata-0-0",
  "flusso-gauss-conduttori",
  "pendolo-fisico-dinamica-rotazionale",
  "autovalori-autovettori-diagonalizzazione",
  "integrali-doppi",
  "punti-stazionari-e-fourier",
  "equazioni-differenziali",
  "continuita-derivabilita-differenziabilita",
  "sistemi-lineari-rouche-capelli",
  "numeri-complessi-e-integrali",
  "serie-di-fourier",
  "massimi-e-minimi-vincolati",
] as const;

export function getHomepageEserciziari() {
  return HOMEPAGE_ESERCIZIARI_SLUGS.map((slug) => getProductBySlug(slug)).filter(
    (product): product is EserciziarioProduct => Boolean(product),
  );
}

export function getRelatedProducts(slug: string, limit = 2) {
  const current = getProductBySlug(slug);
  if (!current) return ESERCIZIARI_PRODUCTS.slice(0, limit);
  const sameCategory = ESERCIZIARI_PRODUCTS.filter(
    (p) => p.slug !== slug && p.category === current.category,
  );
  const others = ESERCIZIARI_PRODUCTS.filter(
    (p) => p.slug !== slug && p.category !== current.category,
  );
  return [...sameCategory, ...others].slice(0, limit);
}

export function categoryLabel(id: ProductCategoryId) {
  return ESERCIZIARI_CATEGORIES.find((c) => c.id === id)?.label ?? id;
}

/**
 * Abilita il bottone Acquista nel client.
 * Il server valida comunque Stripe keys + stato prodotto (draft solo in sk_test).
 * Disattiva qui (o con ESERCIZIARI_CHECKOUT_ENABLED=false in env) per spegnere tutto.
 */
export const ESERCIZIARI_CHECKOUT_ENABLED = true;
