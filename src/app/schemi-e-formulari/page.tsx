import type { Metadata } from "next";
import { ShopChrome } from "@/components/eserciziari/ShopChrome";
import { SchemiApp } from "@/components/schemi/SchemiApp";
import { SITE } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Schemi e Formulari",
  description:
    "Trasforma i tuoi appunti in schemi e formulari personalizzati, pronti da scaricare e stampare.",
  alternates: { canonical: `${SITE.url}/schemi-e-formulari` },
  openGraph: {
    title: "Schemi e Formulari – ClaudioTutoring",
    description:
      "PDF accademici personalizzati dal tuo materiale universitario, con formule in LaTeX e template ClaudioTutoring.",
    url: `${SITE.url}/schemi-e-formulari`,
  },
};

export default function SchemiEFormulariPage() {
  return (
    <ShopChrome>
      <section className="schemi-mode min-h-[calc(100vh-4rem)] overflow-hidden pb-16 pt-8 sm:pb-20 sm:pt-10">
        <div className="container-page relative">
          <SchemiApp />
        </div>
      </section>
    </ShopChrome>
  );
}
