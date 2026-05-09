import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { SettingsForm } from "@/components/settings-form";

export default async function AdminSettingsPage() {
  await requireAdmin();
  const settings = await prisma.settings.findFirst();
  return (
    <div className="space-y-4 md:space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">System Config</p>
        <h1 className="font-mono text-2xl font-semibold text-primary md:text-3xl">Global Settings</h1>
      </div>
      <SettingsForm settings={settings} />
    </div>
  );
}
