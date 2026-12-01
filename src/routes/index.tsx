import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Building2, FileText, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/logo";
import { StatusBadge } from "@/components/status-badge";
import { supabase } from "@/integrations/supabase/client";
import { peso } from "@/lib/format";

const TITLE = "RentPulse — Property Lease & Rental Management for the Philippines";
const DESCRIPTION =
  "Track properties, tenants, lease contracts and rent payments in Philippine Peso — with GCash, Maya, bank transfer and cash records in one ledger.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const FEATURES = [
  {
    icon: Building2,
    title: "Every unit in one place",
    body: "Apartments, condos, houses and commercial stalls with rent, address and live vacancy status.",
  },
  {
    icon: FileText,
    title: "Leases that keep themselves tidy",
    body: "Link a tenant to a vacant unit and it is marked occupied automatically. See what expires next.",
  },
  {
    icon: Wallet,
    title: "A clear peso ledger",
    body: "Record GCash, Maya, bank transfer and cash payments with reference numbers and overdue tracking.",
  },
];

const PREVIEW_ROWS = [
  { tenant: "Maria Santos", unit: "Greenbelt Residences 12B", amount: 65000, status: "Paid" },
  { tenant: "Angelica Villanueva", unit: "Uptown Loft 2207", amount: 55000, status: "Paid" },
  { tenant: "Jose Reyes", unit: "Kamuning Apartment 3A", amount: 18000, status: "Overdue" },
];

function Index() {
  const session = useQuery({
    queryKey: ["session"],
    queryFn: async () => (await supabase.auth.getSession()).data.session?.user.id ?? null,
  });
  const signedIn = Boolean(session.data);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" aria-label="RentPulse home">
            <Logo />
          </Link>
          {signedIn ? (
            <Button asChild>
              <Link to="/landlord">Open my portal</Link>
            </Button>
          ) : (
            <Button asChild>
              <Link to="/auth">Sign in</Link>
            </Button>
          )}
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:items-center lg:py-24">
          <div>
            <p className="inline-flex rounded-full border border-success/20 bg-success-soft px-3 py-1 text-xs font-semibold text-success">
              Built for Philippine landlords and tenants
            </p>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.1] text-foreground sm:text-5xl">
              Rent, leases and tenants — on one steady pulse.
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">
              RentPulse keeps your properties, lease contracts and peso payments in one clean
              workspace, so you always know what is collected and what is overdue.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link to="/auth" search={{ mode: "signup" }}>
                  Create an account
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/auth">Try the demo</Link>
              </Button>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6" aria-hidden="true">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-border p-4">
                <p className="text-xs font-medium text-muted-foreground">Collected this month</p>
                <p className="mt-1 font-display text-xl font-bold tabular-nums text-foreground">
                  {peso(120000)}
                </p>
              </div>
              <div className="rounded-xl border border-border p-4">
                <p className="text-xs font-medium text-muted-foreground">Overdue balances</p>
                <p className="mt-1 font-display text-xl font-bold tabular-nums text-destructive">
                  {peso(56000)}
                </p>
              </div>
            </div>
            <ul className="mt-4 divide-y divide-border rounded-xl border border-border">
              {PREVIEW_ROWS.map((row) => (
                <li
                  key={row.tenant}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">{row.tenant}</p>
                    <p className="truncate text-xs text-muted-foreground">{row.unit}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="text-sm font-semibold tabular-nums text-foreground">
                      {peso(row.amount)}
                    </span>
                    <StatusBadge status={row.status} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="border-t border-border bg-card">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-16 sm:px-6 md:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title}>
                <div className="flex size-10 items-center justify-center rounded-lg bg-accent text-primary">
                  <f.icon className="size-5" aria-hidden="true" />
                </div>
                <h2 className="mt-4 text-lg font-bold text-foreground">{f.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.body}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-6 text-sm text-muted-foreground sm:px-6">
          RentPulse · Property lease and rental management
        </div>
      </footer>
    </div>
  );
}
