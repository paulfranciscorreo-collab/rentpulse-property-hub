import { cn } from "@/lib/utils";

const TONES: Record<string, string> = {
  success: "border-success/20 bg-success-soft text-success",
  warning: "border-warning/25 bg-warning-soft text-warning",
  danger: "border-destructive/20 bg-destructive/10 text-destructive",
  info: "border-info/20 bg-info-soft text-info",
  neutral: "border-border bg-muted text-muted-foreground",
};

const STATUS_TONE: Record<string, string> = {
  Active: "success",
  Paid: "success",
  Occupied: "info",
  Vacant: "neutral",
  Pending: "warning",
  Maintenance: "warning",
  Overdue: "danger",
  Terminated: "danger",
  Expired: "neutral",
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const tone = TONES[STATUS_TONE[status] ?? "neutral"];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        tone,
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {status}
    </span>
  );
}
