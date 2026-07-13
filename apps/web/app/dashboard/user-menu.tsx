"use client";

import { useRouter } from "next/navigation";
import { signOut } from "@/lib/auth-client";

export function UserMenu({ email }: { email: string }) {
  const router = useRouter();

  async function onSignOut() {
    await signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="flex items-center gap-2.5 text-sm">
      <span className="hidden max-w-[12rem] truncate text-neutral-500 sm:inline">
        {email}
      </span>
      <button
        onClick={onSignOut}
        className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-medium transition-all hover:border-neutral-400 hover:bg-neutral-100 active:scale-95 dark:border-neutral-700 dark:hover:bg-neutral-800"
      >
        Keluar
      </button>
    </div>
  );
}
