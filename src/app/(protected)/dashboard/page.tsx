import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function DashboardPage() {
  console.log("[DASHBOARD PAGE LOADED]");
  const user = await requireUser();
  const [logsCount, failedCount] = await Promise.all([
    prisma.searchLog.count({ where: { userId: user.id } }),
    prisma.searchLog.count({ where: { userId: user.id, success: false } }),
  ]);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat title="Role" value={user.role} />
        <Stat title="Plan" value={user.subscriptionType} />
        <Stat title="Searches" value={String(logsCount)} />
        <Stat title="Failed" value={String(failedCount)} />
      </div>
      <Card>
        <CardHeader><CardTitle className="text-sm text-muted-foreground">Account Health</CardTitle></CardHeader>
        <CardContent className="grid gap-2 text-sm sm:grid-cols-2">
          <p>Status: <span className="font-medium">{user.status}</span></p>
          <p>Plan: <span className="font-medium">{user.subscriptionType}</span></p>
          <p>Credits: <span className="font-medium">{user.creditsRemaining}</span></p>
          <p>Expiry: <span className="font-medium">{user.subscriptionEndsAt ? user.subscriptionEndsAt.toLocaleDateString() : "N/A"}</span></p>
        </CardContent>
      </Card>
    </div>
  );
}

function Stat({ title, value }: { title: string; value: string }) {
  return <Card><CardHeader><CardTitle className="text-sm text-muted-foreground">{title}</CardTitle></CardHeader><CardContent className="text-2xl">{value}</CardContent></Card>;
}
