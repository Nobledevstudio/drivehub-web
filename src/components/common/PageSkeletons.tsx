import type { ReactNode } from "react";

/**
 * In-page loading placeholders for dashboard screens. They sit inside the content area so the
 * sidebar and header stay usable (the full-screen PageLoader is only for the session check).
 * Pulse stops under prefers-reduced-motion via index.css.
 */

export const Bone = ({ className = "" }: { className?: string }) => (
  <div aria-hidden="true" className={`rounded-md bg-gray-200 ${className}`} />
);

/** Wraps placeholders: announces loading once and pulses. */
export const LoadingRegion = ({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) => (
  <div role="status" aria-busy="true" className={`animate-pulse ${className}`}>
    <span className="sr-only">{label}</span>
    {children}
  </div>
);

/** Page title row. Pass the real title so people know where they are while data loads. */
export const HeaderSkeleton = ({ title, actions = 1 }: { title?: ReactNode; actions?: number }) => (
  <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
    <div className="space-y-2">
      {title ?? <Bone className="h-7 w-48" />}
      <Bone className="h-4 w-64 max-w-full" />
    </div>
    {actions > 0 && (
      <div className="flex gap-3">
        {Array.from({ length: actions }).map((_, i) => <Bone key={i} className="h-9 w-32 rounded-lg" />)}
      </div>
    )}
  </div>
);

/** Matches ui/StatCard: white card, label and value lines, round icon on the right. */
export const StatCardsSkeleton = ({ count = 4, className = "grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4" }: { count?: number; className?: string }) => (
  <div className={className}>
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="mt-2 flex items-center justify-between rounded-xl border-2 border-gray-200 bg-white p-6 shadow-sm">
        <div className="space-y-3">
          <Bone className="h-4 w-24" />
          <Bone className="h-8 w-16" />
        </div>
        <Bone className="size-14 rounded-full" />
      </div>
    ))}
  </div>
);

/** Compact count tiles used on the vehicle pages. */
export const TileSkeleton = ({ count = 5, className = "grid grid-cols-2 gap-3" }: { count?: number; className?: string }) => (
  <div className={className}>
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="space-y-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <Bone className="h-4 w-20" />
        <Bone className="h-7 w-10" />
      </div>
    ))}
  </div>
);

/** Filter bar: search box plus select boxes. */
export const FilterBarSkeleton = ({ fields = 4 }: { fields?: number }) => (
  <div className="flex flex-wrap gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
    <Bone className="h-10 min-w-48 flex-[2]" />
    {Array.from({ length: fields }).map((_, i) => <Bone key={i} className="h-10 min-w-28 flex-1" />)}
  </div>
);

/** Table on wide screens, stacked cards below md, like the admin tables. */
export const TableSkeleton = ({ rows = 6, columns = 5, media = false }: { rows?: number; columns?: number; media?: boolean }) => (
  <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
    <div className="hidden gap-4 border-b border-gray-200 bg-gray-50 px-4 py-3 md:flex">
      {Array.from({ length: columns }).map((_, i) => <Bone key={i} className={`h-3 ${i === 0 ? "flex-[2]" : "flex-1"}`} />)}
    </div>
    <div className="divide-y divide-gray-100">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex items-center gap-4 px-4 py-4">
          {media && <Bone className="h-12 w-16 shrink-0 rounded-lg" />}
          <div className="min-w-0 flex-[2] space-y-2">
            <Bone className="h-4 w-3/4" />
            <Bone className="h-3 w-1/2" />
          </div>
          {Array.from({ length: columns - 2 }).map((_, c) => <Bone key={c} className="hidden h-4 flex-1 md:block" />)}
          <Bone className="h-6 w-16 shrink-0 rounded-full" />
        </div>
      ))}
    </div>
  </div>
);

/** Card with a heading and body, for charts and activity feeds. */
export const PanelSkeleton = ({ lines = 0, chart = false }: { lines?: number; chart?: boolean }) => (
  <div className="w-full rounded-xl border border-gray-200 bg-white p-6 shadow">
    <Bone className="mb-6 h-6 w-36" />
    {chart && <Bone className="mx-auto size-48 rounded-full" />}
    <div className="space-y-4">
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} className="flex items-center gap-3">
          <Bone className="size-9 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <Bone className="h-4 w-2/3" />
            <Bone className="h-3 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  </div>
);

/** Icon, two lines and a pill per row, for activity feeds inside an existing card. */
export const ListRowsSkeleton = ({ rows = 4, className = "" }: { rows?: number; className?: string }) => (
  <div className={`divide-y divide-gray-100 ${className}`}>
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="flex items-center gap-3 py-3">
        <Bone className="size-9 shrink-0 rounded-full" />
        <div className="min-w-0 flex-1 space-y-2">
          <Bone className="h-4 w-2/3" />
          <Bone className="h-3 w-1/3" />
        </div>
        <Bone className="h-5 w-16 shrink-0 rounded-full" />
      </div>
    ))}
  </div>
);

/** Grid of cards like RentalCard, RequestCard and the wishlist tiles. */
export const CardGridSkeleton = ({ count = 3, media = true, className = "grid gap-5 sm:grid-cols-2 xl:grid-cols-3" }: { count?: number; media?: boolean; className?: string }) => (
  <div className={className}>
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        {media && <Bone className="h-44 w-full rounded-none" />}
        <div className="space-y-3 p-4">
          <div className="flex items-center justify-between gap-3">
            <Bone className="h-5 w-1/2" />
            <Bone className="h-5 w-16 rounded-full" />
          </div>
          <Bone className="h-4 w-1/3" />
          <Bone className="h-4 w-2/3" />
          <Bone className="h-9 w-full rounded-lg" />
        </div>
      </div>
    ))}
  </div>
);
