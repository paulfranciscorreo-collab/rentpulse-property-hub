import { describe, expect, it } from "vitest";
import {
  leasableProperties,
  monthlyRentCollected,
  overdueBalance,
  propertyStatusAfterLease,
  upcomingExpirations,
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
});
