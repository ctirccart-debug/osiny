export default function ProtectedLoading() {
  return (
    <div className="space-y-4 p-4 md:p-8">
      <div className="h-8 w-48 animate-pulse rounded bg-muted" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="h-24 animate-pulse rounded border bg-muted/30" />
        <div className="h-24 animate-pulse rounded border bg-muted/30" />
        <div className="h-24 animate-pulse rounded border bg-muted/30" />
        <div className="h-24 animate-pulse rounded border bg-muted/30" />
      </div>
    </div>
  );
}
