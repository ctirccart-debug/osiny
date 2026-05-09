"use client";

import { useMemo, useState } from "react";
import { TacticalBadge } from "@/components/tactical-badge";

type LogRow = {
  id: string;
  loginId: string;
  query: string;
  queryType: string;
  normalizedType: string | null;
  success: boolean;
  providerStatus: string;
  cooldownApplied: boolean;
  creditsConsumed: number;
  responseTime: number;
};

export function AdminLogsClient({ logs }: { logs: LogRow[] }) {
  const [filter, setFilter] = useState("");
  const filtered = useMemo(() => logs.filter((l) => l.query.includes(filter) || l.loginId.includes(filter)), [logs, filter]);

  return (
    <div className="space-y-3">
      <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter by user/query" className="h-10 rounded-lg border border-border/80 bg-background/60 px-3 py-1" />
      <div className="max-h-[68vh] overflow-auto rounded-xl border border-border/80 bg-card/80">
        <table className="min-w-full text-xs md:text-sm">
          <thead className="sticky top-0 bg-background">
            <tr className="border-b"><th className="p-2 text-left">User</th><th className="p-2 text-left">Query</th><th className="p-2 text-left">Type</th><th className="p-2 text-left">Status</th><th className="p-2 text-left">Provider</th><th className="p-2 text-left">Cooldown</th><th className="p-2 text-left">Credits</th><th className="p-2 text-left">ms</th></tr>
          </thead>
          <tbody>
            {filtered.map((l) => (
              <tr key={l.id} className="border-b border-border/60 hover:bg-muted/20">
                <td className="p-2">{l.loginId}</td>
                <td className="p-2 max-w-[220px] break-all font-mono">{l.query} <button type="button" className="ml-2 text-accent underline" onClick={() => navigator.clipboard.writeText(l.query)}>Copy</button></td>
                <td className="p-2">{l.normalizedType ?? l.queryType}</td>
                <td className="p-2"><TacticalBadge tone={l.success ? "success" : "danger"}>{l.success ? "Success" : "Failed"}</TacticalBadge></td>
                <td className="p-2">{l.providerStatus}</td>
                <td className="p-2">{l.cooldownApplied ? "Yes" : "No"}</td>
                <td className="p-2">{l.creditsConsumed}</td>
                <td className="p-2">{l.responseTime}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
