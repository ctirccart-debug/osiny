import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function TacticalBadge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: "success" | "warn" | "danger" | "neutral";
  className?: string;
  children: React.ReactNode;
}) {
  const map = {
    success: "border-primary/40 bg-primary/10 text-primary",
    warn: "border-amber-400/40 bg-amber-500/10 text-amber-300",
    danger: "border-destructive/40 bg-destructive/10 text-destructive",
    neutral: "border-border/80 bg-muted/30 text-muted-foreground",
  } as const;

  return <Badge variant="outline" className={cn("font-mono uppercase tracking-[0.08em]", map[tone], className)}>{children}</Badge>;
}
