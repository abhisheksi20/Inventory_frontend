import { cn } from "cn"

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn("animate-pulse rounded-none bg-muted", className)}
      {...props}
    />
  )
}

function TableSkeleton({
  rows = 5,
  label = "Loading",
}: {
  rows?: number
  label?: string
}) {
  return (
    <div
      className="overflow-hidden rounded-none border border-border bg-card shadow-sm"
      aria-busy="true"
      role="status"
      aria-label={label}
    >
      <span className="sr-only">{label}</span>
      <div className="grid grid-cols-4 gap-4 border-b border-border px-4 py-3">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-3 w-16" />
        ))}
      </div>
      <div className="grid gap-3 p-4">
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className="grid grid-cols-[2.5rem_1fr_5rem_4rem] items-center gap-3">
            <Skeleton className="size-10 rounded-none" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="ml-auto h-4 w-10" />
          </div>
        ))}
      </div>
    </div>
  )
}

function ListSkeleton({
  rows = 4,
  label = "Loading",
}: {
  rows?: number
  label?: string
}) {
  return (
    <div className="grid gap-2" aria-busy="true" role="status" aria-label={label}>
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} className="h-12 w-full rounded-none" />
      ))}
    </div>
  )
}

function FormSkeleton({
  fields = 6,
  label = "Loading",
}: {
  fields?: number
  label?: string
}) {
  return (
    <div
      className="grid gap-4 rounded-none border border-border bg-card p-6 shadow-md"
      aria-busy="true"
      role="status"
      aria-label={label}
    >
      <span className="sr-only">{label}</span>
      {Array.from({ length: fields }, (_, index) => (
        <div key={index} className="grid gap-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-8 w-full" />
        </div>
      ))}
      <Skeleton className="h-8 w-28" />
    </div>
  )
}

function CardsSkeleton({ label = "Loading" }: { label?: string }) {
  return (
    <div className="mx-auto grid w-full max-w-5xl gap-4" aria-busy="true" role="status" aria-label={label}>
      <span className="sr-only">{label}</span>
      <Skeleton className="h-8 w-36" />
      <Skeleton className="h-28 w-full rounded-none" />
      <Skeleton className="h-40 w-full rounded-none" />
      <Skeleton className="h-24 w-full rounded-none" />
    </div>
  )
}

export { Skeleton, TableSkeleton, ListSkeleton, FormSkeleton, CardsSkeleton }
