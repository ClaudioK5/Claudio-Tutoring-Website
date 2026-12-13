import type { Metadata } from "next";
import { ShopChrome } from "@/components/eserciziari/ShopChrome";
import { EserciziarioApp } from "@/components/eserciziari-ai/EserciziarioApp";
import { SITE } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Crea il tuo eserciziario · AI",
  description:
    "Genera eserciziari universitari personalizzati con esercizi originali, soluzioni passo per passo e PDF professionali.",
  alternates: { canonical: `${SITE.url}/crea-eserciziario` },
  openGraph: {
    title: "Crea il tuo eserciziario · AI – ClaudioTutoring",
    description:
      "Il tuo esame. I tuoi argomenti. Il tuo eserciziario. PDF stampabili con soluzioni.",
    url: `${SITE.url}/crea-eserciziario`,
  },
};

export default function CreaEserciziarioPage() {
  return (
    <ShopChrome>
      <section className="exai-mode min-h-[calc(100vh-4rem)] overflow-hidden pb-16 pt-8 sm:pb-20 sm:pt-10">
        <div className="container-page relative">
          <EserciziarioApp />
        </div>
      </section>
    </ShopChrome>
  );
}
