"use client";

import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient();

export const { signIn, signUp, signOut, useSession } = authClient;

// Flag buat nampilin tombol Google cuma kalau Google dikonfigurasi.
export const googleEnabled =
  process.env.NEXT_PUBLIC_GOOGLE_ENABLED === "true";
