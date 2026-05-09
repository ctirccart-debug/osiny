import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function AdminPage() {
  await requireAdmin();
  const since = new Date();
  since.setDate(since.getDate() - 1);

  const [users, activeUsers, disabledUsers, logsToday] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { status: "ACTIVE" } }),
    prisma.user.count({ where: { status: "DISABLED" } }),
    prisma.searchLog.count({ where: { searchedAt: { gte: since } } }),
  ]);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Admin Dashboard</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat title="Total Users" value={String(users)} />
        <Stat title="Active Users" value={String(activeUsers)} />
        <Stat title="Disabled Users" value={String(disabledUsers)} />
        <Stat title="Searches (24h)" value={String(logsToday)} />
      </div>
    </div>
  );
}

function Stat({ title, value }: { title: string; value: string }) {
  return <Card><CardHeader><CardTitle className="text-sm text-muted-foreground">{title}</CardTitle></CardHeader><CardContent className="text-2xl">{value}</CardContent></Card>;
}
