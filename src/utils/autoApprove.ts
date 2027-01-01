import { Pair } from "@/types";

/** on: both agreed. asked: you did. offered: your partner did. */
export type AutoApproveState = "off" | "asked" | "offered" | "on";

/** The security rules apply the same test. autoApprove alone, which older versions wrote, turns nothing on. */
export function autoApproveState(
  pair: Pick<Pair, "users" | "autoApprove" | "autoApproveConsents">,
  userId: string,
): AutoApproveState {
  const agreed = pair.autoApproveConsents ?? [];
  const everyone = pair.users.every((uid) => agreed.includes(uid));
  if (everyone) return pair.autoApprove === true ? "on" : "off";
  if (agreed.length === 0) return "off";
  return agreed.includes(userId) ? "asked" : "offered";
}
