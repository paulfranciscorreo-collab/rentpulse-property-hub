import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Check, Info, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState, Field, PageHeader, Panel, RouteError, RouteNotFound } from "@/components/page-bits";
import { StatusBadge } from "@/components/status-badge";
import { supabase } from "@/integrations/supabase/client";
import { leasesQuery, paymentsQuery } from "@/lib/queries";
import { formatDay, fullName, peso, toDay } from "@/lib/format";
import { PAYMENT_METHODS, PAYMENT_STATUSES, canMarkAsPaid } from "@/lib/rent-rules";

export const Route = createFileRoute("/_authenticated/landlord/payments")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(paymentsQuery),
      context.queryClient.ensureQueryData(leasesQuery),
    ]),
  component: PaymentsPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function PaymentsPage() {
  const { data: payments } = useSuspenseQuery(paymentsQuery);
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();

  const markPaid = useMutation({
    mutationFn: async (paymentId: string) => {
      const { error } = await supabase
        .from("payments")
        .update({ payment_status: "Paid" })
        .eq("payment_id", paymentId)
        .eq("payment_status", "Pending");
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      toast.success("Payment marked as paid");
      await queryClient.invalidateQueries({ queryKey: ["data"] });
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <>
      <PageHeader title="Payments" description="The full ledger of rent payments across your leases.">
        <Button onClick={() => setOpen(true)}>
          <Plus aria-hidden="true" />
          Log Manual / Cash Payment
        </Button>
      </PageHeader>

      <p className="mb-4 flex items-start gap-2 rounded-lg border border-border bg-accent px-4 py-3 text-sm text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <span>
          Payments your tenants submit from their portal appear here automatically as Pending. Use{" "}
          <span className="font-medium text-foreground">Log Manual / Cash Payment</span> only for cash or other
          payments you received directly.
        </span>
      </p>

      <Panel>
        {payments.length === 0 ? (
          <EmptyState title="No payments recorded" hint="Tenant-submitted payments appear here automatically. You can also log a manual or cash payment." />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tenant</TableHead>
                <TableHead>Property</TableHead>
                <TableHead>Payment Date</TableHead>
                <TableHead className="text-right">Amount Paid</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Reference Number</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments.map((p) => (
                <TableRow key={p.payment_id}>
                  <TableCell className="font-medium whitespace-nowrap text-foreground">
                    {fullName(p.leases?.tenants)}
                  </TableCell>
                  <TableCell className="min-w-44">{p.leases?.properties?.property_name}</TableCell>
                  <TableCell className="whitespace-nowrap">{formatDay(p.payment_date)}</TableCell>
                  <TableCell className="text-right font-medium tabular-nums">{peso(p.amount_paid)}</TableCell>
                  <TableCell className="whitespace-nowrap">{p.payment_method}</TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {p.reference_number || "—"}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={p.payment_status} />
                  </TableCell>
                  <TableCell className="text-right">
                    {canMarkAsPaid(p.payment_status) ? (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={markPaid.isPending && markPaid.variables === p.payment_id}
                        onClick={() => markPaid.mutate(p.payment_id)}
                      >
                        <Check aria-hidden="true" />
                        Mark as Paid
                      </Button>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Panel>

      <Dialog open={open} onOpenChange={setOpen}>
        {open ? <PaymentForm onDone={() => setOpen(false)} /> : null}
      </Dialog>
    </>
  );
}

function PaymentForm({ onDone }: { onDone: () => void }) {
  const queryClient = useQueryClient();
  const { data: leases } = useSuspenseQuery(leasesQuery);
  const [leaseId, setLeaseId] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<string>("GCash");
  const [status, setStatus] = useState<string>("Paid");

  function pickLease(id: string) {
    setLeaseId(id);
    const lease = leases.find((l) => l.lease_id === id);
    if (lease) setAmount(String(lease.rent_amount));
  }

  const save = useMutation({
    mutationFn: async (form: FormData) => {
      if (!leaseId) throw new Error("Choose a lease.");
      const { error } = await supabase.from("payments").insert({
        lease_id: leaseId,
        payment_date: String(form.get("payment_date")),
        amount_paid: Number(amount),
        payment_method: method,
        payment_status: status,
        reference_number: String(form.get("reference_number") ?? "").trim(),
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      toast.success("Payment recorded");
      await queryClient.invalidateQueries({ queryKey: ["data"] });
      onDone();
    },
    onError: (e) => toast.error(e.message),
  });

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    save.mutate(new FormData(e.currentTarget));
  }

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Log Manual / Cash Payment</DialogTitle>
        <DialogDescription>
          Log a payment you received directly. Tenant-submitted payments are added automatically.
        </DialogDescription>
      </DialogHeader>
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Lease" htmlFor="pay-lease">
          <Select value={leaseId} onValueChange={pickLease}>
            <SelectTrigger id="pay-lease">
              <SelectValue placeholder="Choose tenant and property" />
            </SelectTrigger>
            <SelectContent>
              {leases.map((l) => (
                <SelectItem key={l.lease_id} value={l.lease_id}>
                  {fullName(l.tenants)} — {l.properties?.property_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Payment date" htmlFor="pay-date">
            <Input id="pay-date" name="payment_date" type="date" defaultValue={toDay(new Date())} required />
          </Field>
          <Field label="Amount paid (₱)" htmlFor="pay-amount">
            <Input id="pay-amount" type="number" inputMode="decimal" min={0} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required />
          </Field>
          <Field label="Method" htmlFor="pay-method">
            <Select value={method} onValueChange={setMethod}>
              <SelectTrigger id="pay-method">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAYMENT_METHODS.map((m) => (
                  <SelectItem key={m} value={m}>
                    {m}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Status" htmlFor="pay-status">
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger id="pay-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAYMENT_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
        <Field label="Reference number" htmlFor="pay-ref">
          <Input id="pay-ref" name="reference_number" placeholder="e.g. GC-7001245893" maxLength={80} />
        </Field>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" disabled={save.isPending}>
            {save.isPending ? "Saving…" : "Record payment"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
