import type { Metadata } from "next";
import { ShopChrome } from "@/components/eserciziari/ShopChrome";
import { RipassoApp } from "@/components/ripasso/RipassoApp";
import { Reveal } from "@/components/Reveal";
import { SITE } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Ripasso Interattivo",
  description:
    "Carica PDF o appunti: generiamo un quiz di teoria nuovo ogni volta, con feedback sulle lacune.",
  alternates: { canonical: `${SITE.url}/ripasso-interattivo` },
  openGraph: {
    title: "Ripasso Interattivo – ClaudioTutoring",
    description:
      "Upload del materiale del corso → quiz di teoria generato al volo → lacune chiare.",
    url: `${SITE.url}/ripasso-interattivo`,
  },
};

export default function RipassoInterattivoPage() {
  return (
    <ShopChrome>
      <section className="section-pad">
        <div className="container-page">
          <Reveal>
            <RipassoApp />
          </Reveal>
        </div>
      </section>
    </ShopChrome>
  );
}
