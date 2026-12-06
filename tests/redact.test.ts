import { describe, expect, it } from "vitest";
import { redactForModel, sanitizeUrl } from "@/lib/adaption/redact";

describe("redactForModel", () => {
  it("masks the local part of an email but keeps the domain", () => {
    const output = redactForModel("Contact sarah.lee@northbank.com immediately.");
    expect(output).not.toContain("sarah.lee");
    expect(output).toContain("@northbank.com");
  });

  it("masks a simulated crypto wallet", () => {
    const wallet = "0xSIMULATED000000000000000000000000000000";
    const output = redactForModel(`Send USDT to ${wallet} today`);
    expect(output).not.toContain(wallet);
    expect(output).toContain("0xSIMU");
  });

  it("keeps the last four digits of a card number", () => {
    const output = redactForModel("Card 4111 1111 1111 1234 was charged.");
    expect(output).not.toContain("4111 1111 1111");
    expect(output).toContain("1234");
  });

  it("masks phone numbers but leaves short numbers intact", () => {
    const output = redactForModel("Call +1 (555) 010-2233 now. Order 42 is ready.");
    expect(output).not.toContain("010-2233");
    expect(output).toContain("Order 42");
  });

  it("strips URL query values while preserving host and path", () => {
    const output = redactForModel(
      "Open https://portal.example.com/login?token=secret123&user=sarah",
    );
    expect(output).toContain("https://portal.example.com/login");
    expect(output).not.toContain("secret123");
    expect(output).not.toContain("sarah");
    expect(output).toMatch(/token=(%E2%80%A2|•••)/);
  });

  it("leaves ordinary scam language untouched", () => {
    const input =
      "URGENT: your account is suspended. Verify your identity within 24 hours.";
    expect(redactForModel(input)).toBe(input);
  });

  it("caps input length so a paste cannot inflate model cost", () => {
    expect(redactForModel("a".repeat(20_000)).length).toBe(6000);
  });
});

describe("sanitizeUrl", () => {
  it("returns the raw string when it is not a URL", () => {
    expect(sanitizeUrl("not-a-url")).toBe("not-a-url");
  });

  it("masks credentials embedded in the URL", () => {
    const output = sanitizeUrl("https://user:pass@example.com/a?x=1");
    expect(output).not.toContain("user");
    expect(output).not.toContain("pass");
    expect(output).toContain("example.com");
  });
});
