import { describe, expect, it } from "vitest";
import {
  leasableProperties,
  monthlyRentCollected,
  overdueBalance,
  propertyStatusAfterLease,
  upcomingExpirations,
  activeLease,
  canMarkAsPaid,
  canDeleteTenant,
  tenantPaymentRow,
} from "@/lib/rent-rules";
import { peso } from "@/lib/format";

const payments = [
  { payment_date: "2026-12-01", amount_paid: 65000, payment_status: "Paid" },
  { payment_date: "2026-12-01", amount_paid: 55000, payment_status: "Paid" },
  { payment_date: "2026-12-05", amount_paid: 18000, payment_status: "Pending" },
  { payment_date: "2026-11-05", amount_paid: 18000, payment_status: "Overdue" },
  { payment_date: "2026-11-03", amount_paid: 38000, payment_status: "Overdue" },
  { payment_date: "2026-11-02", amount_paid: 65000, payment_status: "Paid" },
];

describe("rent rules", () => {
  it("only offers Vacant properties for a new lease", () => {
    const list = [{ status: "Vacant" }, { status: "Occupied" }, { status: "Maintenance" }];
    expect(leasableProperties(list)).toEqual([{ status: "Vacant" }]);
  });

  it("marks the property Occupied only when the new lease is Active", () => {
    expect(propertyStatusAfterLease("Vacant", "Active")).toBe("Occupied");
    expect(propertyStatusAfterLease("Vacant", "Pending")).toBe("Vacant");
  });

  it("counts only Paid payments from the current month as rent collected", () => {
    expect(monthlyRentCollected(payments, new Date(2026, 11, 1))).toBe(120000);
  });

  it("totals Overdue payments as the overdue balance", () => {
    expect(overdueBalance(payments)).toBe(56000);
  });

  it("lists Active leases ending within 60 days, soonest first", () => {
    const leases = [
      { end_date: "2027-01-15", lease_status: "Active" },
      { end_date: "2026-12-31", lease_status: "Active" },
      { end_date: "2027-05-31", lease_status: "Active" },
      { end_date: "2026-12-20", lease_status: "Expired" },
    ];
    expect(upcomingExpirations(leases, new Date(2026, 11, 1)).map((l) => l.end_date)).toEqual([
      "2026-12-31",
      "2027-01-15",
    ]);
  });

  it("formats amounts in Philippine Peso", () => {
    expect(peso(65000)).toBe("₱65,000.00");
  });

  it("saves a tenant-submitted payment as Pending for landlord verification", () => {
    const row = tenantPaymentRow({
      leaseId: "lease-1",
      amount: 18000,
      method: "GCash",
      reference: " GC-123 ",
      today: new Date(2026, 11, 1),
    });
    expect(row.payment_status).toBe("Pending");
    expect(row).toMatchObject({ payment_date: "2026-12-01", amount_paid: 18000, reference_number: "GC-123" });
  });

  it("lets the landlord mark only Pending payments as Paid", () => {
    expect(canMarkAsPaid("Pending")).toBe(true);
    expect(canMarkAsPaid("Paid")).toBe(false);
    expect(canMarkAsPaid("Overdue")).toBe(false);
  });

  it("treats only an Active lease as the tenant's current lease", () => {
    expect(activeLease([{ lease_status: "Expired" }, { lease_status: "Active" }])).toEqual({ lease_status: "Active" });
    expect(activeLease([{ lease_status: "Expired" }])).toBeUndefined();
  });
});

describe("registered tenant lookup", () => {
  it("offers only tenants who have their own account", async () => {
    const { registeredTenants } = await import("@/lib/rent-rules");
    const list = [
      { tenant_id: "a", user_id: "u1" },
      { tenant_id: "b", user_id: null },
    ];
    expect(registeredTenants(list).map((t) => t.tenant_id)).toEqual(["a"]);
  });
});

describe("tenant deletion", () => {
  it("allows a walk-in tenant with no lease history to be deleted", () => {
    expect(canDeleteTenant({ user_id: null, leases: [] })).toBe(true);
  });

  it("protects a registered tenant account from deletion", () => {
    expect(canDeleteTenant({ user_id: "user-1", leases: [] })).toBe(false);
  });

  it("protects a tenant with lease history from deletion", () => {
    expect(canDeleteTenant({ user_id: null, leases: [{ lease_id: "lease-1" }] })).toBe(false);
  });
});
