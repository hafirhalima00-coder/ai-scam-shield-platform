import { describe, expect, it } from "vitest";
import { analyzeUrlStructure, extractUrls, normalizeUrlInput } from "@/lib/analysis/urls";

describe("URL structure analysis", () => {
  it("never throws on malformed input", () => {
    expect(normalizeUrlInput("not a url")).toBeNull();
    expect(analyzeUrlStructure("http://", "en")).toBeNull();
  });

  it("normalises a bare host by assuming https", () => {
    expect(normalizeUrlInput("example.com")?.hostname).toBe("example.com");
    expect(normalizeUrlInput("https://example.com")?.hostname).toBe("example.com");
  });

  it("extracts multiple URLs from a message", () => {
    const urls = extractUrls(
      "Check https://example.com/a and http://example.org/b?token=1",
    );
    expect(urls).toHaveLength(2);
  });

  it("flags an insecure http link", () => {
    const structure = analyzeUrlStructure("http://example.com/login", "en");
    expect(structure).not.toBeNull();
    expect(structure?.signals.some((signal) => signal.id === "insecure_http")).toBe(true);
  });

  it("flags a private IP host without resolving it", () => {
    const structure = analyzeUrlStructure("http://192.168.0.10/account", "en");
    expect(structure?.isPrivateIp).toBe(true);
    expect(structure?.signals.some((signal) => signal.id === "ip_host")).toBe(true);
  });

  it("flags userinfo deception", () => {
    const structure = analyzeUrlStructure(
      "https://northbank.com@evil.example/login",
      "en",
    );
    expect(structure?.domain).toBe("evil.example");
    expect(structure?.signals.some((signal) => signal.id === "url_userinfo")).toBe(true);
  });
});
