import { describe, expect, it } from "vitest";
import { passwordProblem } from "@/lib/password-rules";

describe("sign-up password rule", () => {
  it("accepts a simple 6-character password like 123456", () => {
    expect(passwordProblem("123456")).toBeNull();
    expect(passwordProblem("abcdef")).toBeNull();
  });

  it("rejects passwords shorter than 6 characters", () => {
    expect(passwordProblem("12345")).toMatch(/at least 6/);
  });
});
