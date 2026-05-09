import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { AdminLogsClient } from "@/components/admin-logs-client";

export default async function AdminLogsPage() {
  await requireAdmin();
  const logs = await prisma.searchLog.findMany({
    include: { user: { select: { loginId: true } } },
    orderBy: { searchedAt: "desc" },
    take: 300,
  });

  return (
    <div className="space-y-4 md:space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Telemetry</p>
        <h1 className="font-mono text-2xl font-semibold text-primary md:text-3xl">Search Logs</h1>
      </div>
      <AdminLogsClient
        logs={logs.map((l) => ({
          id: l.id,
          loginId: l.user.loginId,
          query: l.query,
          queryType: l.queryType,
          normalizedType: l.normalizedType,
          success: l.success,
          providerStatus: l.providerStatus,
          cooldownApplied: l.cooldownApplied,
          creditsConsumed: l.creditsConsumed,
          responseTime: l.responseTime,
        }))}
      />
    </div>
  );
}
