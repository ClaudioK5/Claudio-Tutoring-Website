import { signOutAction } from "@/lib/platform/actions";

export function SignOutButton({ className = "" }: { className?: string }) {
  return (
    <form action={signOutAction}>
      <button
        type="submit"
        className={
          className ||
          "rounded-full border border-navy/10 bg-white px-4 py-2 text-sm font-semibold text-navy transition hover:bg-navy/5"
        }
      >
        Esci
      </button>
    </form>
  );
}
