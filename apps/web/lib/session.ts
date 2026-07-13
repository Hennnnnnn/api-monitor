import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

// Baca session dari cookie (server-side). Null kalau belum login.
export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

// Untuk halaman/route yang wajib login: redirect ke /login kalau belum.
export async function requireUser() {
  const session = await getSession();
  if (!session) redirect("/login");
  return session.user;
}
