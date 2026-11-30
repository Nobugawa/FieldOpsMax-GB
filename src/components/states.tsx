export function LoadingOffice() {
  return (
    <div className="mx-auto max-w-lg px-4 py-16" role="status" aria-live="polite">
      <p className="font-serif text-2xl text-foreground">Opening the office book</p>
      <p className="mt-2 text-sm text-muted-foreground">Sample jobs for Great Precision are loading in this browser.</p>
      <div className="mt-6 space-y-3">
        <div className="h-20 animate-pulse rounded-2xl bg-muted" />
        <div className="h-20 animate-pulse rounded-2xl bg-muted" />
        <div className="h-20 animate-pulse rounded-2xl bg-muted" />
      </div>
    </div>
  );
}

export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-card px-4 py-8 text-center">
      <p className="font-medium text-foreground">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">{body}</p>
    </div>
  );
}

export function ErrorState({ title, body }: { title: string; body: string }) {
  return (
    <div role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-6">
      <p className="font-medium text-destructive">{title}</p>
      <p className="mt-1 text-sm text-foreground">{body}</p>
    </div>
  );
}
