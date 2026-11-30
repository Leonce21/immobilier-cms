export function PropertyCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="overflow-hidden rounded-3xl border bg-card shadow-sm"
    >
      <div className="aspect-[4/3] animate-pulse bg-muted" />
      <div className="space-y-3 p-5">
        <div className="h-5 w-3/4 animate-pulse rounded bg-muted" />
        <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
        <div className="h-3 w-full animate-pulse rounded bg-muted" />
        <div className="h-8 w-2/3 animate-pulse rounded-full bg-muted" />
      </div>
    </div>
  )
}

export function NewsCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="overflow-hidden rounded-3xl border bg-card shadow-sm"
    >
      <div className="aspect-[16/10] animate-pulse bg-muted" />
      <div className="space-y-3 p-5">
        <div className="h-3 w-1/3 animate-pulse rounded bg-muted" />
        <div className="h-5 w-4/5 animate-pulse rounded bg-muted" />
        <div className="h-3 w-full animate-pulse rounded bg-muted" />
        <div className="h-3 w-2/3 animate-pulse rounded bg-muted" />
      </div>
    </div>
  )
}

export function PropertyDetailSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto max-w-6xl px-4 py-8 sm:px-6"
    >
      <div className="h-8 w-36 animate-pulse rounded-full bg-muted" />
      <div className="mt-5 grid gap-8 lg:grid-cols-[1.5fr_1fr]">
        <div>
          <div className="aspect-[16/10] animate-pulse rounded-3xl bg-muted" />
          <div className="mt-6 space-y-4">
            <div className="h-8 w-3/4 animate-pulse rounded bg-muted" />
            <div className="h-4 w-1/2 animate-pulse rounded bg-muted" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {Array.from({ length: 6 }, (_, index) => (
                <div
                  key={index}
                  className="h-16 animate-pulse rounded-2xl bg-muted"
                />
              ))}
            </div>
            <div className="h-24 animate-pulse rounded-2xl bg-muted" />
          </div>
        </div>
        <div className="h-80 animate-pulse rounded-3xl bg-muted" />
      </div>
    </div>
  )
}

export function PublicPageSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-12 pb-12">
      <div className="hero-atmosphere rounded-b-[2rem] px-4 py-16 sm:px-8">
        <div className="mx-auto max-w-7xl space-y-6">
          <div className="h-4 w-40 animate-pulse rounded-full bg-white/20" />
          <div className="h-14 max-w-2xl animate-pulse rounded-2xl bg-white/15" />
          <div className="h-4 max-w-xl animate-pulse rounded-full bg-white/15" />
          <div className="h-24 rounded-3xl border border-white/15 bg-white/10" />
        </div>
      </div>
      <div className="mx-auto grid max-w-7xl gap-4 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <PropertyCardSkeleton key={index} />
        ))}
      </div>
    </div>
  )
}
