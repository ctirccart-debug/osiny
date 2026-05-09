import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { AdminUsersClient } from "@/components/admin-users-client";

export default async function AdminUsersPage() {
  await requireAdmin();
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      loginId: true,
      role: true,
      status: true,
      email: true,
      twoStepEnabled: true,
      subscriptionType: true,
      creditsRemaining: true,
      subscriptionStartsAt: true,
      subscriptionEndsAt: true,
      subscriptionDays: true,
      monthlyPlanMonths: true,
    },
  });

  return (
    <div className="space-y-4 md:space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Admin Control</p>
        <h1 className="font-mono text-2xl font-semibold text-primary md:text-3xl">User Matrix</h1>
      </div>
      <AdminUsersClient initialUsers={users.map((u) => ({
        ...u,
        subscriptionStartsAt: u.subscriptionStartsAt?.toISOString() ?? null,
        subscriptionEndsAt: u.subscriptionEndsAt?.toISOString() ?? null,
      }))} />
    </div>
  );
}
