import type { Metadata } from "next";
import { ShopChrome } from "@/components/eserciziari/ShopChrome";
import { RipassoApp } from "@/components/ripasso/RipassoApp";
import { SITE } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Ripasso Interattivo",
  description:
    "Carica i tuoi appunti e trasformali in un quiz interattivo di teoria. Scopri le lacune e ripassa meglio prima dell'esame.",
  alternates: { canonical: `${SITE.url}/ripasso-interattivo` },
  openGraph: {
    title: "Ripasso Interattivo – ClaudioTutoring",
    description:
      "Quiz di teoria generato dal tuo materiale. Verifica cosa sai e consolida le lacune.",
    url: `${SITE.url}/ripasso-interattivo`,
  },
};

export default function RipassoInterattivoPage() {
  return (
    <ShopChrome>
      <section className="ripasso-mode min-h-[calc(100vh-4rem)] overflow-hidden pb-16 pt-8 sm:pb-20 sm:pt-10">
        <div className="container-page relative">
          <RipassoApp />
        </div>
      </section>
    </ShopChrome>
  );
}
