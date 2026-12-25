/**
 * Chiavi oggetti nel bucket R2 privato `claudio-tutoring-eserciziari`.
 * slug prodotto → nome file esatto su R2.
 */
export const ESERCIZIARI_R2_KEYS: Record<string, string> = {
  "gauss-potenziale-sovrapposizione":
    "ClaudioTutoring_30_Esercizi_Gauss_Potenziale_Sovrapposizione.pdf",
  "limiti-forma-indeterminata-0-0":
    "ClaudioTutoring_30_Limiti_Forma_Indeterminata_0_su_0.pdf",
  "flusso-gauss-conduttori": "ClaudioTutoring_30_Esercizi_Gauss_e_Conduttori.pdf",
  "pendolo-fisico-dinamica-rotazionale":
    "ClaudioTutoring_26_Esercizi_Pendolo_Fisico_e_Dinamica_Rotazionale.pdf",
  "integrali-funzioni-due-variabili":
    "ClaudioTutoring_41_Esercizi_Integrali_e_Funzioni_due_Variabili.pdf",
  "autovalori-autovettori-diagonalizzazione":
    "ClaudioTutoring_20_Autovalori_Autovettori_Diagonalizzazione.pdf",
  "integrali-doppi": "ClaudioTutoring_25_Integrali_Doppi.pdf",
  "campo-elettrico-distribuzioni-carica":
    "ClaudioTutoring_30_Esercizi_Elettrostatica.pdf",
  "equazioni-disequazioni-goniometriche":
    "ClaudioTutoring_35_Equazioni_e_Disequazioni_Goniometriche_con_Cerchi.pdf",
  "prerequisiti-analisi-1":
    "ClaudioTutoring_Prerequisiti_Analisi1_50_Esercizi_Soluzioni_Disuguaglianze.pdf",
  "equazioni-differenziali": "equazioni_differenziali.pdf",
  "metodo-dei-nodi": "ClaudioTutoring_15_Esercizi_Metodo_dei_Nodi.pdf",
  "massimi-e-minimi-vincolati":
    "ClaudioTutoring_35_Massimi_Minimi_Lagrange_Svolgimenti_Completi.pdf",
  "100-limiti": "ClaudioTutoring_100_Limiti_Soluzioni_Dettagliate.pdf",
  "basi-e-sottospazi-vettoriali":
    "ClaudioTutoring_20_Esercizi_Basi_Sottospazi_Vettoriali.pdf",
  "continuita-derivabilita-differenziabilita":
    "Dispensa_Analisi2_20_Esercizi_Soluzioni_Dettagliate.pdf",
  "sistemi-lineari-rouche-capelli":
    "ClaudioTutoring_20_Sistemi_Lineari_Gauss_Completo.pdf",
  "numeri-complessi-e-integrali": "ClaudioTutoring_Complessi_e_Integrali.pdf",
  "studi-di-funzione":
    "ClaudioTutoring_15_Studi_di_Funzione_Stile_Originale_1.pdf",
  "serie-di-fourier": "ClaudioTutoring_25_Serie_di_Fourier.pdf",
  "punti-stazionari-e-fourier":
    "ClaudioTutoring_30_Punti_Stazionari_e_Fourier.pdf",
};

export function getR2KeyForSlug(slug: string) {
  return ESERCIZIARI_R2_KEYS[slug] ?? null;
}
