import { describe, expect, it } from "vitest";
import { anchorVotes } from "@/lib/adaption/classifier";

const CONTENT =
  "URGENT: confirm your password and the OTP code within 24 hours or your account is blocked.";

function vote(id: string, quote: string) {
  return { id, quote, note: "" };
}

describe("anchorVotes", () => {
  it("accepts a verbatim quote", () => {
    const result = anchorVotes([vote("password_request", "confirm your password")], CONTENT);
    expect(result).toHaveLength(1);
    expect(result[0].accepted).toBe(true);
  });

  it("accepts a quote whose whitespace and curly quotes differ", () => {
    const result = anchorVotes(
      [vote("otp_request", "  the   OTP code  ")],
      CONTENT,
    );
    expect(result[0].accepted).toBe(true);
  });

  it("rejects a paraphrase that is not in the content", () => {
    const result = anchorVotes(
      [vote("password_request", "provide your secret credentials")],
      CONTENT,
    );
    expect(result[0].accepted).toBe(false);
    expect(result[0].rejectReason).toBe("quote_not_found");
  });

  it("rejects an id outside the catalog", () => {
    const result = anchorVotes([vote("made_up_indicator", "confirm your password")], CONTENT);
    expect(result[0].accepted).toBe(false);
    expect(result[0].rejectReason).toBe("unknown_id");
  });

  it("rejects duplicate ids so one trick cannot be counted twice", () => {
    const result = anchorVotes(
      [
        vote("password_request", "confirm your password"),
        vote("password_request", "your account is blocked"),
      ],
      CONTENT,
    );
    expect(result[0].accepted).toBe(true);
    expect(result[1].accepted).toBe(false);
    expect(result[1].rejectReason).toBe("duplicate");
  });

  it("rejects quotes that are too short to be evidence", () => {
    const result = anchorVotes([vote("urgency", "or")], CONTENT);
    expect(result[0].accepted).toBe(false);
    expect(result[0].rejectReason).toBe("quote_not_found");
  });
});
