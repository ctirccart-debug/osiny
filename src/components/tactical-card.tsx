import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function TacticalCard({
  title,
  children,
  className,
  contentClassName,
}: {
  title?: string;
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
}) {
  return (
    <Card className={cn("border border-border bg-card/80 backdrop-blur-sm neon-border", className)}>
      {title ? (
        <CardHeader>
          <CardTitle className="font-mono text-base uppercase tracking-[0.08em] text-primary">{title}</CardTitle>
        </CardHeader>
      ) : null}
      <CardContent className={cn(contentClassName)}>{children}</CardContent>
    </Card>
  );
}
