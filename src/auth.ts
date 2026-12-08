import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { isPlatformDbConfigured } from "@/lib/platform/db";
import { upsertPlatformUser } from "@/lib/platform/users";
import type { AccessLevel } from "@/lib/platform/types";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      accessLevel: AccessLevel;
      freeQuizCredits: number;
      paidQuizCredits: number;
    };
  }
}

type PlatformJwtFields = {
  platformUserId?: string;
  accessLevel?: AccessLevel;
  freeQuizCredits?: number;
  paidQuizCredits?: number;
};

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID ?? process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET ?? process.env.GOOGLE_CLIENT_SECRET,
    }),
  ],
  session: { strategy: "jwt" },
  pages: {
    signIn: "/accedi",
  },
  callbacks: {
    async signIn({ user, account }) {
      if (!user.email || !account?.providerAccountId) return false;
      if (!isPlatformDbConfigured()) {
        console.error("[auth] DATABASE_URL missing — cannot create platform user");
        return false;
      }
      try {
        await upsertPlatformUser({
          googleSub: account.providerAccountId,
          email: user.email,
          name: user.name,
          image: user.image,
        });
        return true;
      } catch (err) {
        console.error("[auth] upsert failed", err);
        return false;
      }
    },
    async jwt({ token, account, profile, trigger }) {
      const t = token as typeof token & PlatformJwtFields;
      const email =
        (typeof t.email === "string" && t.email) ||
        (typeof profile?.email === "string" ? profile.email : null);

      const shouldRefresh =
        Boolean(account) || trigger === "update" || !t.platformUserId;

      if (shouldRefresh && email && isPlatformDbConfigured()) {
        try {
          const googleSub =
            account?.providerAccountId ||
            (typeof profile?.sub === "string" ? profile.sub : undefined) ||
            "";
          const platformUser = await upsertPlatformUser({
            googleSub: googleSub || `email:${email.toLowerCase()}`,
            email,
            name: typeof t.name === "string" ? t.name : null,
            image: typeof t.picture === "string" ? t.picture : null,
          });
          t.platformUserId = platformUser.id;
          t.accessLevel = platformUser.accessLevel;
          t.freeQuizCredits = platformUser.freeQuizCredits;
          t.paidQuizCredits = platformUser.paidQuizCredits;
        } catch (err) {
          console.error("[auth] jwt profile sync failed", err);
        }
      }
      return t;
    },
    async session({ session, token }) {
      const t = token as typeof token & PlatformJwtFields;
      if (session.user) {
        session.user.id = t.platformUserId ?? "";
        session.user.accessLevel = t.accessLevel ?? "standard";
        session.user.freeQuizCredits = t.freeQuizCredits ?? 0;
        session.user.paidQuizCredits = t.paidQuizCredits ?? 0;
      }
      return session;
    },
  },
  trustHost: true,
});
