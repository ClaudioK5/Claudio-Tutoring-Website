import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { GoogleSignInButton } from "@/components/platform/GoogleSignInButton";
import { SITE } from "@/lib/constants";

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
        <div className="ripasso-mode min-h-[72vh]">
          <section className="relative overflow-hidden">
            <div className="as-hero-mesh" aria-hidden />
            <div className="as-hero-sheen" aria-hidden />
            <div className="container-page relative flex min-h-[72vh] items-center justify-center py-16 sm:py-20">
              <div className="as-enter w-full max-w-md text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center overflow-hidden rounded-[1.25rem] bg-white shadow-[0_18px_50px_rgba(3,8,22,0.35)] ring-1 ring-white/20 sm:h-[4.5rem] sm:w-[4.5rem]">
                  <Image
                    src="/images/favicon-tutoring.png"
                    alt=""
                    width={72}
                    height={72}
                    className="h-full w-full object-contain p-1.5"
                    priority
                  />
                </div>

                <p className="mt-7 font-display text-[clamp(1.85rem,4vw,2.45rem)] tracking-tight !text-[#f7f9ff]">
                  {SITE.brand}
                </p>
                <h1 className="sr-only">Accedi all&apos;Area Studente</h1>
                <p className="mx-auto mt-3 max-w-sm text-[0.95rem] leading-relaxed text-[#a8b4d4]">
                  Il tuo spazio di preparazione. Un tap per entrare.
                </p>

                <div className="as-portrait mx-auto mt-9 max-w-sm px-5 py-5 sm:px-6 sm:py-6">
                  <GoogleSignInButton
                    callbackUrl={callbackUrl}
                    variant="dark"
                    label="Continua con Google"
                  />
                </div>

                <p className="mt-7">
                  <Link
                    href="/"
                    className="text-sm font-medium text-[#8fa0c4] transition hover:text-white"
                  >
                    ← Torna al sito
                  </Link>
                </p>
              </div>
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
