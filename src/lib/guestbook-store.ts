import { BlobNotFoundError, get, put } from "@vercel/blob";

export type Entry = {
  name: string;
  message: string;
  createdAt: string;
};

const GUESTBOOK_PATH = "data/guestbook.json";
const MAX_ENTRIES = 500;

export async function readEntries(fresh = false): Promise<Entry[]> {
  try {
    const result = await get(GUESTBOOK_PATH, {
      access: "private",
      ...(fresh ? { useCache: false } : {}),
    });

    if (!result || result.statusCode !== 200 || !result.stream) {
      return [];
    }

    const parsed = (await new Response(result.stream).json()) as unknown;
    return Array.isArray(parsed) ? (parsed as Entry[]) : [];
  } catch (error) {
    if (error instanceof BlobNotFoundError) {
      return [];
    }
    throw error;
  }
}

export async function addEntry(entry: Entry): Promise<Entry[]> {
  const existing = await readEntries(true);
  const updated = [entry, ...existing].slice(0, MAX_ENTRIES);

  await put(GUESTBOOK_PATH, JSON.stringify(updated), {
    access: "private",
    contentType: "application/json",
    allowOverwrite: true,
  });

  return updated;
}
