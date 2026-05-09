"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { postForm } from "@/lib/client-api";
import { NeonButton } from "@/components/neon-button";
import { TacticalBadge } from "@/components/tactical-badge";

type UserRow = {
  id: string;
  loginId: string;
  role: "ADMIN" | "USER";
  status: "ACTIVE" | "DISABLED";
  email: string | null;
  twoStepEnabled: boolean;
  subscriptionType: string;
  creditsRemaining: number;
  subscriptionStartsAt: string | null;
  subscriptionEndsAt: string | null;
  subscriptionDays: number | null;
  monthlyPlanMonths: number | null;
};

function isExpired(u: UserRow) {
  if (u.subscriptionType === "LIFETIME") return false;
  if (u.subscriptionEndsAt && new Date(u.subscriptionEndsAt) < new Date()) return true;
  return false;
}

function subscriptionLabel(type: string) {
  const map: Record<string, string> = {
    CREDIT: "Credit Based",
    MONTHLY: "Monthly",
    CUSTOM_DAYS: "Custom Days",
    LIFETIME: "Lifetime",
  };
  return map[type] || type;
}

export function AdminUsersClient({ initialUsers }: { initialUsers: UserRow[] }) {
  const [users, setUsers] = useState(initialUsers);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState<"login" | "role">("login");
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 12;

  const stats = useMemo(() => {
    const total = users.length;
    const active = users.filter((u) => u.status === "ACTIVE").length;
    const expired = users.filter(isExpired).length;
    const lifetime = users.filter((u) => u.subscriptionType === "LIFETIME").length;
    return { total, active, expired, lifetime };
  }, [users]);

  const filtered = useMemo(() => {
    let list = users.filter((u) => (u.email || u.loginId).toLowerCase().includes(query.toLowerCase()));
    if (filter === "monthly") list = list.filter((u) => u.subscriptionType === "MONTHLY");
    else if (filter === "lifetime") list = list.filter((u) => u.subscriptionType === "LIFETIME");
    else if (filter === "credit") list = list.filter((u) => u.subscriptionType === "CREDIT");
    else if (filter === "expired") list = list.filter(isExpired);
    return [...list].sort((a, b) => {
      if (sort === "role") return a.role.localeCompare(b.role);
      return a.loginId.localeCompare(b.loginId);
    });
  }, [users, query, filter, sort]);

  const paged = useMemo(() => filtered.slice((page - 1) * pageSize, page * pageSize), [filtered, page]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));

  async function createUser(formData: FormData) {
    setCreating(true);
    const res = await postForm<{ created: boolean }>("/api/admin/users", formData);
    setCreating(false);
    if (!res.ok) {
      toast.error(res.message);
      return false;
    }
    toast.success("User created");
    window.location.reload();
    return true;
  }

  async function updateUser(id: string, next: UserRow, formData: FormData) {
    const previous = users;
    setPendingId(id);
    setUsers((curr) => curr.map((u) => (u.id === id ? next : u)));
    const res = await postForm<{ updated: boolean }>(`/api/admin/users/${id}`, formData);
    setPendingId(null);
    if (!res.ok) {
      setUsers(previous);
      return toast.error(res.message);
    }
    toast.success("User updated");
  }

  function getEndDate(subscriptionType: string, startDate: Date, months?: number, days?: number): Date | null {
    if (subscriptionType === "LIFETIME") return null;
    if (subscriptionType === "MONTHLY" && months) {
      const end = new Date(startDate);
      end.setMonth(end.getMonth() + months);
      return end;
    }
    if (subscriptionType === "CUSTOM_DAYS" && days) {
      const end = new Date(startDate);
      end.setDate(end.getDate() + days);
      return end;
    }
    return null;
  }

  return (
    <div className="space-y-4">
      {/* STATS */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="rounded-xl border border-border/80 bg-card/80 p-3">
          <p className="text-xs text-muted-foreground">Total Users</p>
          <p className="text-2xl font-bold">{stats.total}</p>
        </div>
        <div className="rounded-xl border border-border/80 bg-card/80 p-3">
          <p className="text-xs text-muted-foreground">Active Plans</p>
          <p className="text-2xl font-bold text-green-400">{stats.active}</p>
        </div>
        <div className="rounded-xl border border-border/80 bg-card/80 p-3">
          <p className="text-xs text-muted-foreground">Expired Plans</p>
          <p className="text-2xl font-bold text-red-400">{stats.expired}</p>
        </div>
        <div className="rounded-xl border border-border/80 bg-card/80 p-3">
          <p className="text-xs text-muted-foreground">Lifetime Users</p>
          <p className="text-2xl font-bold text-purple-400">{stats.lifetime}</p>
        </div>
      </div>

      {/* CREATE FORM */}
      <form
        className="grid gap-2 rounded-xl border border-border/80 bg-card/80 p-3 md:grid-cols-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const created = await createUser(new FormData(form));
          if (created) form.reset();
        }}
      >
        <input className="h-11 rounded-lg border border-border/80 bg-background/60 px-3 py-1 font-mono" name="email" placeholder="email" required />
        <input className="h-11 rounded-lg border border-border/80 bg-background/60 px-3 py-1 font-mono" name="password" placeholder="password" required />
        <select className="h-11 rounded-lg border border-border/80 bg-background/60 px-3 py-1" name="role"><option value="USER">USER</option><option value="ADMIN">ADMIN</option></select>
        <NeonButton size="sm" type="submit" className="h-11" disabled={creating}>{creating ? "Creating..." : "Create user"}</NeonButton>
      </form>

      {/* FILTERS */}
      <div className="flex flex-wrap items-center gap-2">
        <input value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} placeholder="Search email" className="h-10 rounded-lg border border-border/80 bg-background/60 px-3 py-1" />
        <select value={filter} onChange={(e) => { setFilter(e.target.value); setPage(1); }} className="h-10 rounded-lg border border-border/80 bg-background/60 px-3 py-1">
          <option value="all">All Users</option>
          <option value="monthly">Monthly</option>
          <option value="lifetime">Lifetime</option>
          <option value="credit">Credit</option>
          <option value="expired">Expired</option>
        </select>
        <select value={sort} onChange={(e) => { setSort(e.target.value as "login" | "role"); setPage(1); }} className="h-10 rounded-lg border border-border/80 bg-background/60 px-3 py-1">
          <option value="login">Sort: Login</option>
          <option value="role">Sort: Role</option>
        </select>
      </div>

      {/* TABLE */}
      <div className="overflow-auto rounded-xl border border-border/80 bg-card/80">
        <table className="min-w-full text-sm">
          <thead className="sticky top-0 bg-background">
            <tr className="border-b">
              <th className="p-2 text-left">Login</th>
              <th className="p-2 text-left">Email</th>
              <th className="p-2 text-left">2FA</th>
              <th className="p-2 text-left">Role</th>
              <th className="p-2 text-left">Status</th>
              <th className="p-2 text-left">Subscription</th>
              <th className="p-2 text-left">Expiry</th>
              <th className="p-2 text-left">Controls</th>
            </tr>
          </thead>
          <tbody>
            {paged.map((u) => (
              <tr key={u.id} className="border-b border-border/60 align-top transition-colors hover:bg-muted/20">
                <td className="p-2">{u.loginId}</td>
                <td className="p-2 text-xs text-muted-foreground">{u.email || "—"}</td>
                <td className="p-2">
                  {u.twoStepEnabled ? (
                    <TacticalBadge tone="success">ON</TacticalBadge>
                  ) : (
                    <TacticalBadge tone="neutral">OFF</TacticalBadge>
                  )}
                </td>
                <td className="p-2"><TacticalBadge tone={u.role === "ADMIN" ? "success" : "neutral"}>{u.role}</TacticalBadge></td>
                <td className="p-2">
                  {isExpired(u) ? (
                    <TacticalBadge tone="danger">EXPIRED</TacticalBadge>
                  ) : u.subscriptionType === "LIFETIME" ? (
                    <TacticalBadge tone="success">LIFETIME</TacticalBadge>
                  ) : (
                    <TacticalBadge tone={u.status === "ACTIVE" ? "success" : "danger"}>{u.status}</TacticalBadge>
                  )}
                </td>
                <td className="p-2">{subscriptionLabel(u.subscriptionType)}</td>
                <td className="p-2 text-xs">
                  {u.subscriptionEndsAt
                    ? new Date(u.subscriptionEndsAt).toLocaleDateString()
                    : u.subscriptionType === "LIFETIME"
                      ? "Never"
                      : "N/A"}
                </td>
                <td className="p-2">
                  <form
                    className="grid gap-2 sm:grid-cols-2"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const fd = new FormData(e.currentTarget);
                      const subType = String(fd.get("subscriptionType") || "CREDIT");
                      const startDate = fd.get("subscriptionStartsAt") ? new Date(String(fd.get("subscriptionStartsAt"))) : new Date();
                      const months = Number(fd.get("monthlyPlanMonths") || 0);
                      const days = Number(fd.get("subscriptionDays") || 0);
                      const endDate = getEndDate(subType, startDate, months || undefined, days || undefined);

                      const next: UserRow = {
                        ...u,
                        email: String(fd.get("email") || "").trim() || null,
                        subscriptionType: subType,
                        creditsRemaining: Number(fd.get("creditsRemaining") || 0),
                        subscriptionStartsAt: startDate.toISOString(),
                        subscriptionEndsAt: endDate?.toISOString() ?? null,
                        subscriptionDays: subType === "CUSTOM_DAYS" ? days : null,
                        monthlyPlanMonths: subType === "MONTHLY" ? months : null,
                        status: fd.get("isDisabled") === "on" ? "DISABLED" : "ACTIVE",
                        twoStepEnabled: fd.get("twoStepEnabled") === "on",
                      };

                      if (fd.get("isDisabled") === "on" && !window.confirm("Disable this user?")) return;
                      if (String(fd.get("resetPassword") || "").trim() && !window.confirm("Reset password?")) return;

                      if (endDate) fd.set("subscriptionEndsAt", endDate.toISOString());
                      await updateUser(u.id, next, fd);
                    }}
                  >
                    <div className="space-y-1">
                      <select name="subscriptionType" defaultValue={u.subscriptionType} className="h-10 w-full rounded-lg border border-border/80 bg-background/60 px-2 py-1 text-xs"
                        onChange={(e) => {
                          const row = e.target.closest("tr");
                          if (!row) return;
                          const subFields = row.querySelector(".sub-fields") as HTMLElement;
                          if (subFields) subFields.style.display = "block";
                          const creditField = row.querySelector(".credit-field") as HTMLElement;
                          const monthlyField = row.querySelector(".monthly-field") as HTMLElement;
                          const daysField = row.querySelector(".days-field") as HTMLElement;
                          const lifetimeField = row.querySelector(".lifetime-field") as HTMLElement;
                          [creditField, monthlyField, daysField, lifetimeField].forEach((el) => { if (el) el.style.display = "none"; });
                          if (e.target.value === "CREDIT" && creditField) creditField.style.display = "block";
                          if (e.target.value === "MONTHLY" && monthlyField) monthlyField.style.display = "block";
                          if (e.target.value === "CUSTOM_DAYS" && daysField) daysField.style.display = "block";
                          if (e.target.value === "LIFETIME" && lifetimeField) lifetimeField.style.display = "block";
                        }}
                      >
                        <option value="CREDIT">Credit Based</option>
                        <option value="MONTHLY">Monthly</option>
                        <option value="CUSTOM_DAYS">Custom Days</option>
                        <option value="LIFETIME">Lifetime</option>
                      </select>
                      <div className="sub-fields">
                        <div className="credit-field" style={{ display: u.subscriptionType === "CREDIT" ? "block" : "none" }}>
                          <input name="creditsRemaining" type="number" defaultValue={u.creditsRemaining} placeholder="Credits Remaining" className="h-10 w-full rounded-lg border border-border/80 bg-background/60 px-2 py-1 text-xs" />
                        </div>
                        <div className="monthly-field" style={{ display: u.subscriptionType === "MONTHLY" ? "block" : "none" }}>
                          <input name="subscriptionStartsAt" type="date" className="h-10 w-full rounded-lg border border-border/80 bg-background/60 px-2 py-1 text-xs mb-1" />
                          <select name="monthlyPlanMonths" defaultValue={u.monthlyPlanMonths ?? 1} className="h-10 w-full rounded-lg border border-border/80 bg-background/60 px-2 py-1 text-xs">
                            <option value="1">1 Month</option>
                            <option value="3">3 Months</option>
                            <option value="6">6 Months</option>
                            <option value="12">12 Months</option>
                          </select>
                        </div>
                        <div className="days-field" style={{ display: u.subscriptionType === "CUSTOM_DAYS" ? "block" : "none" }}>
                          <input name="subscriptionStartsAt" type="date" className="h-10 w-full rounded-lg border border-border/80 bg-background/60 px-2 py-1 text-xs mb-1" />
                          <input name="subscriptionDays" type="number" defaultValue={u.subscriptionDays ?? 30} placeholder="Days" className="h-10 w-full rounded-lg border border-border/80 bg-background/60 px-2 py-1 text-xs" />
                        </div>
                        <div className="lifetime-field" style={{ display: u.subscriptionType === "LIFETIME" ? "block" : "none" }}>
                          <div className="rounded-lg border border-purple-500/30 bg-purple-500/10 px-3 py-2 text-xs text-purple-400 text-center">Lifetime Access</div>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <input name="email" defaultValue={u.email || ""} placeholder="email" className="h-10 w-full rounded-lg border border-border/80 bg-background/60 px-2 py-1 text-xs" />
                      <label className="flex items-center gap-1 text-xs"><input type="checkbox" name="isDisabled" defaultChecked={u.status === "DISABLED"} />Disabled</label>
                      <label className="flex items-center gap-1 text-xs"><input type="checkbox" name="twoStepEnabled" defaultChecked={u.twoStepEnabled} />2FA</label>
                      <input name="resetPassword" placeholder="new pass" className="h-10 w-full rounded-lg border border-border/80 bg-background/60 px-2 py-1 text-xs" />
                      <Button size="sm" type="submit" className="h-10 w-full border border-primary/30 bg-primary/10 text-primary hover:bg-primary/20" disabled={pendingId === u.id}>
                        {pendingId === u.id ? "Saving..." : "Update"}
                      </Button>
                    </div>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* PAGINATION */}
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <p>Page {page} of {totalPages}</p>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Prev</Button>
          <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
        </div>
      </div>
    </div>
  );
}
