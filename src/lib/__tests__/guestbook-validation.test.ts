import { describe, expect, it } from "bun:test";
import { guestbookEntrySchema } from "../guestbook-validation";

describe("guestbookEntrySchema", () => {
  it("accepts valid trimmed name and message within limits", () => {
    const result = guestbookEntrySchema.safeParse({
      name: "  Carlos Mejía  ",
      message: "  Excelente seminario, muchas gracias.  ",
    });
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data.name).toBe("Carlos Mejía");
    expect(result.data.message).toBe("Excelente seminario, muchas gracias.");
  });

  it("rejects empty name or message", () => {
    const result = guestbookEntrySchema.safeParse({
      name: "   ",
      message: "",
    });
    expect(result.success).toBe(false);
  });

  it("enforces 50 char limit on name and 500 char limit on message", () => {
    const okBoundary = guestbookEntrySchema.safeParse({
      name: "a".repeat(50),
      message: "b".repeat(500),
    });
    expect(okBoundary.success).toBe(true);

    const tooLong = guestbookEntrySchema.safeParse({
      name: "a".repeat(51),
      message: "b".repeat(501),
    });
    expect(tooLong.success).toBe(false);
  });
});
