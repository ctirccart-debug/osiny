"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { postForm } from "@/lib/client-api";

type SettingsData = {
  id: string;
  defaultThrottle: number;
  maintenanceMode: boolean;
  globalCooldownSeconds: number;
  maxSearchesPerMinute: number;
  maxFailedSearchesPerMinute: number;
} | null;

export function SettingsForm({ settings }: { settings: SettingsData }) {
  const [saving, setSaving] = useState(false);

  return (
    <form
      className="max-w-2xl space-y-4 rounded-xl border border-border/80 bg-card/80 p-4 md:p-5"
      onSubmit={async (event) => {
        event.preventDefault();
        setSaving(true);
        const formData = new FormData(event.currentTarget);
        const response = await postForm<{ updated: boolean }>("/api/admin/settings", formData);
        setSaving(false);
        if (!response.ok) return toast.error(response.message || "Failed to save settings");
        toast.success("Settings saved");
      }}
    >
      <label className="space-y-1 text-sm block rounded-lg border border-border/70 bg-background/50 p-3">
        <span>Default User Throttle</span>
        <input className="h-11 w-full rounded-lg border border-border/80 bg-background/60 px-3 py-1" name="defaultThrottle" type="number" min={1} defaultValue={settings?.defaultThrottle ?? 10} />
        <p className="text-xs text-muted-foreground">Used when a user does not have custom throttle.</p>
      </label>
      <label className="space-y-1 text-sm block rounded-lg border border-border/70 bg-background/50 p-3">
        <span>Global Cooldown Seconds</span>
        <input className="h-11 w-full rounded-lg border border-border/80 bg-background/60 px-3 py-1" name="globalCooldownSeconds" type="number" min={1} defaultValue={settings?.globalCooldownSeconds ?? 10} />
        <p className="text-xs text-muted-foreground">Minimum seconds between searches.</p>
      </label>
      <label className="space-y-1 text-sm block rounded-lg border border-border/70 bg-background/50 p-3">
        <span>Max Searches Per Minute</span>
        <input className="h-11 w-full rounded-lg border border-border/80 bg-background/60 px-3 py-1" name="maxSearchesPerMinute" type="number" min={1} defaultValue={settings?.maxSearchesPerMinute ?? 30} />
        <p className="text-xs text-muted-foreground">Hard cap for total search attempts.</p>
      </label>
      <label className="space-y-1 text-sm block rounded-lg border border-border/70 bg-background/50 p-3">
        <span>Max Failed Searches Per Minute</span>
        <input className="h-11 w-full rounded-lg border border-border/80 bg-background/60 px-3 py-1" name="maxFailedSearchesPerMinute" type="number" min={1} defaultValue={settings?.maxFailedSearchesPerMinute ?? 10} />
        <p className="text-xs text-muted-foreground">Blocks users after repeated failed searches.</p>
      </label>
      <label className="flex items-center gap-2 rounded-lg border border-border/70 bg-background/50 p-3 text-sm"><input name="maintenanceMode" type="checkbox" defaultChecked={settings?.maintenanceMode} /> Maintenance Mode</label>
      <Button type="submit" className="h-11 bg-primary/90 text-black hover:bg-primary" disabled={saving}>{saving ? "Saving..." : "Save settings"}</Button>
    </form>
  );
}
