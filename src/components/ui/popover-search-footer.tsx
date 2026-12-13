import { Spinner } from "@/components/ui/spinner";

export function PopoverSearchFooter({
  hasMore,
  loadingMore,
}: {
  hasMore: boolean;
  loadingMore: boolean;
}) {
  if (!hasMore && !loadingMore) {
    return null;
  }
  return (
    <div
      className="flex items-center justify-center gap-2 border-t border-border px-2 py-2 text-xs text-muted-foreground"
      aria-live="polite"
    >
      {loadingMore ? (
        <>
          <Spinner />
          Loading more
        </>
      ) : hasMore ? (
        "Scroll for more"
      ) : null}
    </div>
  );
}