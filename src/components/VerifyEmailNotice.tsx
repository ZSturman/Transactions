"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { useAuth } from "@/contexts/AuthContext";

/** Invitations are matched by email, so the address has to be proven first. */
export default function VerifyEmailNotice() {
  const { user, emailVerified, sendVerificationEmail, checkEmailVerified } = useAuth();
  const [busy, setBusy] = useState(false);
  if (!user || emailVerified) return null;

  async function run(action: () => Promise<string>) {
    setBusy(true);
    try {
      toast(await action());
    } catch (error) {
      toast.error(
        (error as { code?: string }).code === "auth/too-many-requests"
          ? "Too many emails sent. Try again later."
          : "That didn’t work. Try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label="Verify your email" className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-left">
      <h2 className="text-sm font-bold text-amber-900">Verify your email</h2>
      <p className="mt-1 text-sm text-amber-900">
        To send or accept invitations, open the link we email to {user.email}.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          className="btn-primary text-sm"
          disabled={busy}
          onClick={() =>
            run(async () => {
              await sendVerificationEmail();
              return `Link sent to ${user.email}`;
            })
          }
        >
          Send link
        </button>
        <button
          className="btn-secondary text-sm"
          disabled={busy}
          onClick={() =>
            run(async () =>
              (await checkEmailVerified()) ? "Email verified" : "Not verified yet. Open the link in the email first.",
            )
          }
        >
          I’ve opened it
        </button>
      </div>
    </section>
  );
}
