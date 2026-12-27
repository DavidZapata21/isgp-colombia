import { afterEach, describe, expect, it } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { cloneFormConfig, REGISTRATION_FORM_CONFIG } from "@/config/registration-form";
import {
  appendRegistration,
  readFormConfig,
  readRegistrations,
  resetFormConfig,
  writeFormConfig,
} from "../server-storage";

describe("server-storage", () => {
  const tempDirs: string[] = [];

  async function createTempDir(): Promise<string> {
    const dir = await mkdtemp(path.join(os.tmpdir(), "isgp-storage-"));
    tempDirs.push(dir);
    return dir;
  }

  afterEach(async () => {
    for (const dir of tempDirs.splice(0, tempDirs.length)) {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("returns default config when no file exists and persists updates", async () => {
    const dir = await createTempDir();

    const initial = await readFormConfig(dir);
    expect(initial.title).toBe(REGISTRATION_FORM_CONFIG.title);

    const updated = cloneFormConfig(initial);
    updated.title = "Seminario 2027";
    updated.brand = "fucsia";
    await writeFormConfig(updated, dir);

    const reloaded = await readFormConfig(dir);
    expect(reloaded.title).toBe("Seminario 2027");
    expect(reloaded.brand).toBe("fucsia");

    const reset = await resetFormConfig(dir);
    expect(reset.title).toBe(REGISTRATION_FORM_CONFIG.title);
  });

  it("appends registrations and returns them newest-first", async () => {
    const dir = await createTempDir();

    const first = await appendRegistration({ nombre: "Ana Pérez", unidad: "Unidad Cauca" }, dir);
    const second = await appendRegistration(
      { nombre: "Luis Gómez", unidad: "Unidad Riohacha" },
      dir
    );

    expect(first.code).toMatch(/^ISGP-[A-Z0-9]{6}$/);
    expect(second.code).toMatch(/^ISGP-[A-Z0-9]{6}$/);

    const list = await readRegistrations(dir);
    expect(list.length).toBe(2);
    expect(list[0]?.createdAt).toBeGreaterThanOrEqual(list[1]?.createdAt ?? 0);
  });
});
