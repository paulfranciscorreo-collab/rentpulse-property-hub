import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Building2, KeyRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/logo";
import { Field } from "@/components/page-bits";
import { supabase } from "@/integrations/supabase/client";
import { portalQuery } from "@/lib/queries";
import { MIN_PASSWORD_LENGTH, passwordProblem } from "@/lib/password-rules";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "@/lib/demo-accounts";

const TITLE = "Sign in or create an account — RentPulse";
const DESCRIPTION =
  "Sign in to RentPulse as a landlord or tenant, create a new account, or explore with a demo login.";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { mode?: "signup" } =>
    s["mode"] === "signup" ? { mode: "signup" } : {},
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
  component: AuthPage,
});

function AuthPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<string>(search.mode === "signup" ? "signup" : "signin");
  // "starting" until the page is interactive, so early clicks are never lost.
  const [busy, setBusy] = useState<string | null>("starting");
  const [role, setRole] = useState<"landlord" | "tenant">("landlord");

  async function goToPortal() {
    const portal = await queryClient.fetchQuery({ ...portalQuery, staleTime: 0 });
    if (portal.role === "landlord") return navigate({ to: "/landlord", replace: true });
    if (portal.role === "tenant") return navigate({ to: "/tenant", replace: true });
    await supabase.auth.signOut();
    toast.error("This account has no landlord or tenant record yet.");
  }

  // Already signed in: go straight to the right portal.
  useEffect(() => {
    void supabase.auth.getSession().then(async ({ data }) => {
      if (data.session) await goToPortal();
      setBusy(null);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function signIn(email: string, password: string, key: string) {
    setBusy(key);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        toast.error(
          error.message === "Invalid login credentials"
            ? "Incorrect email or password."
            : error.message,
        );
        return;
      }
      await goToPortal();
    } finally {
      setBusy(null);
    }
  }

  function handleSignIn(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    void signIn(String(form.get("email")), String(form.get("password")), "signin");
  }

  async function handleSignUp(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const password = String(form.get("password"));
    const problem = passwordProblem(password);
    if (problem) {
      toast.error(problem);
      return;
    }
    setBusy("signup");
    try {
      const { data, error } = await supabase.auth.signUp({
        email: String(form.get("email")).trim(),
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: {
            role,
            first_name: String(form.get("first_name")).trim(),
            last_name: String(form.get("last_name")).trim(),
            phone_number: String(form.get("phone_number")).trim(),
          },
        },
      });
      if (error) {
        toast.error(
          error.code === "weak_password"
            ? "This password appears in lists of leaked passwords. Please choose a different one."
            : /already|registered|Database error/i.test(error.message)
              ? "An account with this email already exists. Try signing in instead."
              : error.message,
        );
        return;
      }
      if (!data.session) {
        toast.success("Account created. You can now sign in.");
        setTab("signin");
        return;
      }
      toast.success("Welcome to RentPulse!");
      await goToPortal();
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center px-4 sm:px-6">
        <Link to="/" aria-label="RentPulse home">
          <Logo />
        </Link>
      </header>

      <main className="mx-auto w-full max-w-md flex-1 px-4 pb-16 pt-6">
        <div className="rounded-2xl border border-border bg-card p-6 shadow-card sm:p-8">
          <h1 className="text-2xl font-bold text-foreground">Welcome to RentPulse</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Sign in to your portal or create a new account.
          </p>

          <Tabs value={tab} onValueChange={setTab} className="mt-6">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="signin">Sign in</TabsTrigger>
              <TabsTrigger value="signup">Create account</TabsTrigger>
            </TabsList>

            <TabsContent value="signin">
              <form onSubmit={handleSignIn} className="mt-4 grid gap-4">
                <Field label="Email" htmlFor="si-email">
                  <Input id="si-email" name="email" type="email" autoComplete="email" required />
                </Field>
                <Field label="Password" htmlFor="si-password">
                  <Input
                    id="si-password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                  />
                </Field>
                <Button type="submit" disabled={busy !== null}>
                  {busy === "signin" ? "Signing in…" : "Sign in"}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="signup">
              <form onSubmit={handleSignUp} className="mt-4 grid gap-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="First name" htmlFor="su-first">
                    <Input id="su-first" name="first_name" autoComplete="given-name" required maxLength={60} />
                  </Field>
                  <Field label="Last name" htmlFor="su-last">
                    <Input id="su-last" name="last_name" autoComplete="family-name" required maxLength={60} />
                  </Field>
                </div>
                <Field label="Email" htmlFor="su-email">
                  <Input id="su-email" name="email" type="email" autoComplete="email" required />
                </Field>
                <Field label="Phone number" htmlFor="su-phone">
                  <Input
                    id="su-phone"
                    name="phone_number"
                    type="tel"
                    autoComplete="tel"
                    placeholder="+63 917 123 4567"
                    required
                    maxLength={30}
                  />
                </Field>
                <Field label="Password" htmlFor="su-password">
                  <Input
                    id="su-password"
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    minLength={MIN_PASSWORD_LENGTH}
                    required
                  />
                </Field>
                <div className="grid gap-1.5">
                  <Label id="su-role-label">I am a</Label>
                  <RadioGroup
                    aria-labelledby="su-role-label"
                    value={role}
                    onValueChange={(v) => setRole(v === "tenant" ? "tenant" : "landlord")}
                    className="grid grid-cols-2 gap-3"
                  >
                    {(["landlord", "tenant"] as const).map((r) => (
                      <Label
                        key={r}
                        htmlFor={`su-role-${r}`}
                        className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-input px-3 py-2.5 text-sm font-medium has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-accent"
                      >
                        <RadioGroupItem id={`su-role-${r}`} value={r} />
                        {r === "landlord" ? "Landlord" : "Tenant"}
                      </Label>
                    ))}
                  </RadioGroup>
                </div>
                <Button type="submit" disabled={busy !== null}>
                  {busy === "signup" ? "Creating account…" : "Create account"}
                </Button>
              </form>
            </TabsContent>
          </Tabs>

          <div className="mt-6 border-t border-border pt-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Just looking? Try a demo account
            </p>
            <div className="mt-3 grid gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={busy !== null}
                onClick={() => void signIn(DEMO_ACCOUNTS.landlord, DEMO_PASSWORD, "demo-landlord")}
              >
                <Building2 aria-hidden="true" />
                {busy === "demo-landlord" ? "Opening…" : "Demo Login as Landlord"}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={busy !== null}
                onClick={() => void signIn(DEMO_ACCOUNTS.tenant, DEMO_PASSWORD, "demo-tenant")}
              >
                <KeyRound aria-hidden="true" />
                {busy === "demo-tenant" ? "Opening…" : "Demo Login as Tenant"}
              </Button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
