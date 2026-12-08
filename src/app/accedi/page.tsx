import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { GoogleSignInButton } from "@/components/platform/GoogleSignInButton";

export const metadata: Metadata = {
  title: "Accedi",
  description: "Accedi con Google all'Area Studente ClaudioTutoring.",
};

type Props = { searchParams: Promise<{ callbackUrl?: string }> };

export default async function AccediPage({ searchParams }: Props) {
  const session = await auth();
  const params = await searchParams;
  const callbackUrl = params.callbackUrl || "/area-studente";

  if (session?.user?.id) {
    redirect(callbackUrl);
  }

  return (
    <>
      <Navbar />
      <main className="flex-1">
        <div className="ripasso-mode min-h-[70vh]">
          <section className="relative overflow-hidden">
            <div className="as-hero-mesh" aria-hidden />
            <div className="container-page relative py-14 sm:py-20">
              <div className="mx-auto max-w-lg as-enter">
                <p className="text-center font-display text-2xl tracking-tight !text-[#f4f7ff] sm:text-3xl">
                  ClaudioTutoring
                </p>
                <div className="as-portrait mt-8 px-6 py-8 sm:px-8 sm:py-9">
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#9db4ff]">
                    Area Studente
                  </p>
                  <h1 className="mt-3 font-display text-3xl !text-white sm:text-4xl">
                    Accedi con Google
                  </h1>
                  <p className="mt-3 text-sm leading-relaxed text-[#b7c3e0] sm:text-[0.95rem]">
                    Nessuna password. Entra in un momento e trova quiz, crediti e strumenti
                    didattici nel tuo spazio personale.
                  </p>
                  <div className="mt-7">
                    <GoogleSignInButton callbackUrl={callbackUrl} variant="dark" />
                  </div>
                  <p className="mt-5 text-center text-xs leading-relaxed text-[#8fa0c4]">
                    Accedendo usi il tuo account Google solo per autenticarti su ClaudioTutoring.
                  </p>
                  <p className="mt-4 text-center text-sm">
                    <Link
                      href="/"
                      className="font-medium text-[#c7d6ff] underline-offset-2 transition hover:text-white hover:underline"
                    >
                      Torna al sito
                    </Link>
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
