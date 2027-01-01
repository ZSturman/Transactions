"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { Pair } from "@/types";
import { autoApproveState } from "@/utils/autoApprove";
import { setAutoApprove } from "@/utils/transactionActions";

/** Auto-approve for one contact. It needs both people to agree, and either can end it. */
export default function AutoApproveCard({
  pair,
  userId,
  partnerName,
}: {
  pair: Pair;
  userId: string;
  partnerName: string;
}) {
  const [busy, setBusy] = useState(false);
  const state = autoApproveState(pair, userId);

  async function choose(agree: boolean) {
    setBusy(true);
    try {
      const next = await setAutoApprove(pair.id, userId, agree);
      toast.success(
        next === "on"
          ? "Auto-approve is on"
          : next === "asked"
            ? `Waiting for ${partnerName} to agree`
            : "Auto-approve is off",
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn’t change auto-approve");
    } finally {
      setBusy(false);
    }
  }

  const view = {
    off: {
      badge: "Off",
      color: "bg-gray-100 text-gray-600",
      text: `New transactions need approval. To turn this on, ${partnerName} has to agree too.`,
    },
    asked: {
      badge: `Waiting for ${partnerName}`,
      color: "bg-amber-100 text-amber-800",
      text: `New transactions still need approval until ${partnerName} agrees.`,
    },
    offered: {
      badge: "Needs your answer",
      color: "bg-blue-100 text-blue-700",
      text: `${partnerName} asked to turn this on. If you agree, anything either of you adds changes your balance right away, without approval.`,
    },
    on: {
      badge: "On",
      color: "bg-green-100 text-green-700",
      text: "You both agreed. New transactions change your balance right away. Either of you can turn this off. Settling up still needs approval.",
    },
  }[state];

  return (
    <section
      aria-label="Auto-approve"
      data-state={state}
      className="rounded-xl border border-gray-200 bg-white px-4 py-3"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-medium text-gray-700">Auto-approve transactions</h2>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${view.color}`}>
          {view.badge}
        </span>
      </div>
      <p className="mt-1 text-xs text-gray-500">{view.text}</p>
      <div className="mt-3 flex gap-2">
        {(state === "off" || state === "offered") && (
          <button className="btn-primary text-sm" disabled={busy} onClick={() => choose(true)}>
            {state === "off" ? `Ask ${partnerName}` : "Agree"}
          </button>
        )}
        {state !== "off" && (
          <button className="btn-secondary text-sm" disabled={busy} onClick={() => choose(false)}>
            {state === "on" ? "Turn off" : state === "asked" ? "Cancel request" : "Decline"}
          </button>
        )}
      </div>
    </section>
  );
}
