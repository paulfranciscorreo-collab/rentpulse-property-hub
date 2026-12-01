import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { AlertTriangle, Building2, FileText, Wallet } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState, PageHeader, Panel, RouteError, RouteNotFound } from "@/components/page-bits";
import { StatusBadge } from "@/components/status-badge";
import { leasesQuery, paymentsQuery, portalQuery, propertiesQuery } from "@/lib/queries";
import { formatDay, fullName, peso } from "@/lib/format";
import { daysUntil, monthlyRentCollected, overdueBalance, upcomingExpirations } from "@/lib/rent-rules";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/landlord/")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(propertiesQuery),
      context.queryClient.ensureQueryData(leasesQuery),
      context.queryClient.ensureQueryData(paymentsQuery),
    ]),
  component: Dashboard,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function Kpi({
  label,
  value,
  hint,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  hint: string;
  icon: LucideIcon;
  tone: "navy" | "success" | "danger";
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-card">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-lg",
            tone === "navy" && "bg-accent text-primary",
            tone === "success" && "bg-success-soft text-success",
            tone === "danger" && "bg-destructive/10 text-destructive",
          )}
        >
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-3 font-display text-2xl font-bold tabular-nums text-foreground">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

function Dashboard() {
  const { data: portal } = useSuspenseQuery(portalQuery);
  const { data: properties } = useSuspenseQuery(propertiesQuery);
  const { data: leases } = useSuspenseQuery(leasesQuery);
  const { data: payments } = useSuspenseQuery(paymentsQuery);

  const today = new Date();
  const activeLeases = leases.filter((l) => l.lease_status === "Active");
  const occupied = properties.filter((p) => p.status === "Occupied").length;
  const overdueCount = payments.filter((p) => p.payment_status === "Overdue").length;
  const expiring = upcomingExpirations(leases, today);
  const recent = payments.slice(0, 6);
  const month = new Intl.DateTimeFormat("en-PH", { month: "long", year: "numeric" }).format(today);

  return (
    <>
      <PageHeader
        title={`Good day, ${portal.landlord?.first_name ?? "there"}`}
        description={`Here is how your portfolio is doing in ${month}.`}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          label="Total Properties"
          value={String(properties.length)}
          hint={`${occupied} occupied · ${properties.length - occupied} not occupied`}
          icon={Building2}
          tone="navy"
        />
        <Kpi
          label="Active Leases"
          value={String(activeLeases.length)}
          hint={`${expiring.length} ending within 60 days`}
          icon={FileText}
          tone="navy"
        />
        <Kpi
          label="Monthly Rent Collected"
          value={peso(monthlyRentCollected(payments, today))}
          hint={`Paid in ${month}`}
          icon={Wallet}
          tone="success"
        />
        <Kpi
          label="Overdue Balances"
          value={peso(overdueBalance(payments))}
          hint={`${overdueCount} overdue ${overdueCount === 1 ? "payment" : "payments"}`}
          icon={AlertTriangle}
          tone="danger"
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel
          title="Recent Payments"
          action={
            <Link to="/landlord/payments" className="text-sm font-medium text-info hover:underline">
              View all
            </Link>
          }
        >
          {recent.length === 0 ? (
            <EmptyState title="No payments yet" hint="Recorded payments will appear here." />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tenant</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recent.map((p) => (
                  <TableRow key={p.payment_id}>
                    <TableCell>
                      <p className="font-medium text-foreground">{fullName(p.leases?.tenants)}</p>
                      <p className="text-xs text-muted-foreground">
                        {p.leases?.properties?.property_name}
                      </p>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{formatDay(p.payment_date)}</TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      {peso(p.amount_paid)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={p.payment_status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Panel>

        <Panel title="Upcoming Lease Expirations">
          {expiring.length === 0 ? (
            <EmptyState title="Nothing expiring soon" hint="No active lease ends in the next 60 days." />
          ) : (
            <ul className="divide-y divide-border">
              {expiring.map((l) => {
                const days = daysUntil(l.end_date, today);
                return (
                  <li
                    key={l.lease_id}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-3.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {l.properties?.property_name}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {fullName(l.tenants)} · ends {formatDay(l.end_date)}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
                        days <= 30
                          ? "border-destructive/20 bg-destructive/10 text-destructive"
                          : "border-warning/25 bg-warning-soft text-warning",
                      )}
                    >
                      {days === 0 ? "Today" : `${days} ${days === 1 ? "day" : "days"}`}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
