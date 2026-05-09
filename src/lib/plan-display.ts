export type PlanInfo = {
  subscriptionType: string;
  creditsRemaining: number;
  subscriptionEndsAt: string | null;
};

export function getPlanDisplayText(plan: PlanInfo): string {
  if (plan.subscriptionType === "LIFETIME") {
    return "LIFETIME ACCESS";
  }

  if (
    plan.subscriptionEndsAt &&
    new Date(plan.subscriptionEndsAt) < new Date()
  ) {
    return "PLAN EXPIRED";
  }

  if (plan.subscriptionType === "CREDIT") {
    return `${plan.creditsRemaining} CREDITS LEFT`;
  }

  if (plan.subscriptionEndsAt) {
    const days = Math.ceil(
      (new Date(plan.subscriptionEndsAt).getTime() - Date.now()) /
        (1000 * 60 * 60 * 24),
    );
    return `${days} DAYS LEFT`;
  }

  return "PLAN EXPIRED";
}
