import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "@api-monitor/db";
import { sendEmail, linkEmailHtml } from "./email";

// Google hanya diaktifkan kalau credential-nya diisi (biar dev tanpa Google tetap jalan).
const googleEnabled =
  !!process.env.GOOGLE_CLIENT_ID && !!process.env.GOOGLE_CLIENT_SECRET;

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    sendResetPassword: async ({ user, url }) => {
      await sendEmail({
        to: user.email,
        subject: "Reset password — API Monitor",
        html: linkEmailHtml(
          "Reset password",
          "Klik tombol di bawah untuk atur ulang password akun kamu. Abaikan email ini kalau bukan kamu yang minta.",
          url,
          "Reset password",
        ),
      });
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      await sendEmail({
        to: user.email,
        subject: "Verifikasi email — API Monitor",
        html: linkEmailHtml(
          "Verifikasi email kamu",
          "Konfirmasi alamat email untuk mengaktifkan akun API Monitor kamu.",
          url,
          "Verifikasi email",
        ),
      });
    },
  },
  socialProviders: googleEnabled
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID as string,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
        },
      }
    : undefined,
});
