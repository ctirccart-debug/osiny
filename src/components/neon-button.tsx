import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function NeonButton({
  className,
  ...props
}: React.ComponentProps<typeof Button>) {
  return <Button className={cn("border border-primary/40 bg-primary/90 text-black shadow-[0_0_14px_rgba(34,197,94,0.35)] transition hover:bg-primary hover:shadow-[0_0_18px_rgba(34,197,94,0.45)]", className)} {...props} />;
}
