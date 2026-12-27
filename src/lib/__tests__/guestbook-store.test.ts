import { beforeEach, describe, expect, it, mock } from "bun:test";
import type { Entry } from "../guestbook-store";

let storedJson: string | null = null;
const getCalls: { pathname: string; options: Record<string, unknown> }[] = [];
const putCalls: {
  pathname: string;
  body: string;
  options: Record<string, unknown>;
}[] = [];

mock.module("@vercel/blob", () => ({
  BlobNotFoundError: class BlobNotFoundError extends Error {},
  get: async (pathname: string, options: Record<string, unknown>) => {
    getCalls.push({ pathname, options });
    if (storedJson === null) {
      return null;
    }
    return {
      statusCode: 200,
      stream: new Blob([storedJson]).stream(),
      headers: new Headers(),
      blob: {},
    };
  },
  put: async (pathname: string, body: string, options: Record<string, unknown>) => {
    putCalls.push({ pathname, body, options });
    storedJson = body;
    return { url: `https://blob.example/${pathname}`, pathname };
  },
}));

const { addEntry, readEntries } = await import("../guestbook-store");

describe("guestbook-store", () => {
  beforeEach(() => {
    storedJson = null;
    getCalls.length = 0;
    putCalls.length = 0;
  });

  it("returns empty array when blob does not exist and passes useCache: false only when fresh is true", async () => {
    expect(await readEntries()).toEqual([]);
    expect(getCalls[0]).toEqual({
      pathname: "data/guestbook.json",
      options: { access: "private" },
    });

    expect(await readEntries(true)).toEqual([]);
    expect(getCalls[1]).toEqual({
      pathname: "data/guestbook.json",
      options: { access: "private", useCache: false },
    });
  });

  it("prepends new entry, caps at 500 entries, and writes with allowOverwrite: true", async () => {
    const initial: Entry[] = Array.from({ length: 500 }, (_, i) => ({
      name: `User ${i}`,
      message: `Message ${i}`,
      createdAt: "2026-12-26T00:00:00.000Z",
    }));
    storedJson = JSON.stringify(initial);

    const newEntry: Entry = {
      name: "Ana",
      message: "Hola ISGP",
      createdAt: "2026-12-26T23:33:00.000Z",
    };

    const updated = await addEntry(newEntry);

    expect(getCalls[0]?.options).toEqual({ access: "private", useCache: false });
    expect(updated.length).toBe(500);
    expect(updated[0]).toEqual(newEntry);
    expect(updated[499]?.name).toBe("User 498");
    expect(putCalls[0]?.pathname).toBe("data/guestbook.json");
    expect(putCalls[0]?.options).toEqual({
      access: "private",
      contentType: "application/json",
      allowOverwrite: true,
    });
  });
});
