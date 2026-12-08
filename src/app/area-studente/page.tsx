import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { AreaStudenteDashboard } from "@/components/platform/AreaStudenteDashboard";
import { isPlatformDbConfigured } from "@/lib/platform/db";
import { getPlatformUserById, listQuizGenerations } from "@/lib/platform/users";

export const metadata: Metadata = {
  title: "Area Studente",
  description: "Il tuo spazio personale ClaudioTutoring: quiz, crediti e strumenti didattici.",
  robots: { index: false, follow: false },
};

export default async function AreaStudentePage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/accedi?callbackUrl=%2Farea-studente");
  }

  if (!isPlatformDbConfigured()) {
    return (
      <>
        <Navbar />
        <main className="section-pad container-page">
          <p className="text-navy">
            Database non configurato. Aggiungi <code>DATABASE_URL</code> su Vercel.
          </p>
        </main>
        <Footer />
      </>
    );
  }

  const user = await getPlatformUserById(session.user.id);
  if (!user) {
    redirect("/accedi?callbackUrl=%2Farea-studente");
  }

  const quizzes = await listQuizGenerations(user.id, 15);

  return (
    <>
      <Navbar />
      <main className="flex-1">
        <AreaStudenteDashboard user={user} quizzes={quizzes} />
      </main>
      <Footer />
    </>
  );
}
