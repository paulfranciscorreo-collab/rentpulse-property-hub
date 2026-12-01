import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg viewBox="0 0 64 64" className="size-8 shrink-0" aria-hidden="true">
        <rect width="64" height="64" rx="14" className="fill-primary" />
        <path
          d="M14 34 32 18l18 16v14a2 2 0 0 1-2 2H16a2 2 0 0 1-2-2z"
          fill="none"
          className="stroke-primary-foreground"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <path
          d="M22 40h6l3-7 4 12 3-5h5"
          fill="none"
          className="stroke-success-soft"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="font-display text-lg font-extrabold tracking-tight text-foreground">
        RentPulse
      </span>
    </span>
  );
}
