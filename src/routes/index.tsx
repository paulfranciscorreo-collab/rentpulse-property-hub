import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Building2, FileText, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/logo";
import { supabase } from "@/integrations/supabase/client";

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
    title: "Properties",
    body: "Keep your units and vacancy status in one place.",
  },
  {
    icon: FileText,
    title: "Leases",
    body: "See tenant details, rent and important dates at a glance.",
  },
  {
    icon: Wallet,
    title: "Payments",
    body: "Track peso payments and know what is still due.",
  },
];

function Index() {
  const session = useQuery({
    queryKey: ["session"],
    queryFn: async () => (await supabase.auth.getSession()).data.session?.user.id ?? null,
  });
  const signedIn = Boolean(session.data);

  return (
    <div className="flex min-h-screen flex-col bg-card">
      <header className="border-b border-border">
        <div className="mx-auto flex h-20 max-w-5xl items-center justify-between px-5 sm:px-8">
          <Link to="/" aria-label="RentPulse home">
            <Logo />
          </Link>
          {signedIn ? (
            <Button asChild variant="outline">
              <Link to="/landlord">Open my portal</Link>
            </Button>
          ) : (
            <Button asChild>
              <Link to="/auth">Sign in</Link>
            </Button>
          )}
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto max-w-3xl px-5 pb-16 pt-20 text-center sm:px-8 sm:pb-20 sm:pt-28">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              For Philippine landlords & tenants
            </p>
            <h1 className="mt-6 text-4xl font-bold leading-[1.12] tracking-tight text-foreground sm:text-6xl">
              Rental management,<br />made simple.
            </h1>
            <p className="mx-auto mt-6 max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
              Your properties, leases and rent payments.{" "}<br className="hidden sm:block" />
              Everything organized in one clear workspace.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link to="/auth" search={{ mode: "signup" }}>
                  Create an account
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/auth">Try the demo</Link>
              </Button>
            </div>
        </section>

        <section aria-label="What you can manage" className="mx-auto max-w-5xl px-5 pb-16 sm:px-8">
          <div className="grid gap-8 border-t border-border pt-10 md:grid-cols-3 md:gap-10">
            {FEATURES.map((f) => (
              <div key={f.title} className="flex items-start gap-4">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-background text-primary">
                  <f.icon className="size-5" aria-hidden="true" />
                </div>
                <div>
                <h2 className="text-sm font-semibold text-foreground">{f.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto max-w-5xl px-5 py-6 text-center text-xs text-muted-foreground sm:px-8">
          RentPulse · A simpler way to manage rentals.
        </div>
      </footer>
    </div>
  );
}
