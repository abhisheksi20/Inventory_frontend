import { RotateCcw } from "lucide-react";
import { cn } from "cn";

import { Button } from "@/components/ui/button";

type ResetFiltersButtonProps = {
  onReset: () => void;
  disabled?: boolean;
  className?: string;
};

export function ResetFiltersButton({
  onReset,
  disabled = false,
  className,
}: ResetFiltersButtonProps) {
  return (
    <Button
      type="button"
      variant="outline"
      size="xs"
      onClick={onReset}
      disabled={disabled}
      className={cn(
        "h-8 min-h-8 shrink-0 gap-1 px-2 py-0 text-sm lg:w-auto",
        className,
      )}
      aria-label="Reset filters"
    >
      <RotateCcw />
      Reset filters
    </Button>
  );
}