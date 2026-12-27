import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  cloneFormConfig,
  type FormConfig,
  type FormValues,
  REGISTRATION_FORM_CONFIG,
  type UnitRule,
} from "@/config/registration-form";

export type RegistrationEntry = {
  id: string;
  code: string;
  createdAt: number;
  answers: FormValues;
};

const DEFAULT_DATA_DIR = path.join(process.cwd(), "data");
const CONFIG_FILE = "form-config.json";
const REGISTRATIONS_FILE = "registrations.json";

let writeQueue: Promise<unknown> = Promise.resolve();

function enqueueWrite<T>(task: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(task, task);
  writeQueue = next.catch(() => undefined);
  return next;
}

function generateId(length: number): string {
  const chars = "0123456789abcdefghijklmnopqrstuvwxyz";
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function generateCode(): string {
  const chars = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  let out = "";
  for (let i = 0; i < 6; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return `ISGP-${out}`;
}

export function normalizeFormConfig(raw: Partial<FormConfig> | null | undefined): FormConfig {
  const defaults = cloneFormConfig(REGISTRATION_FORM_CONFIG);
  if (!raw || typeof raw !== "object") {
    return defaults;
  }

  const normalizedUnits: Record<string, UnitRule> = {};
  if (raw.units && typeof raw.units === "object") {
    for (const [key, rule] of Object.entries(raw.units)) {
      if (rule && typeof rule === "object") {
        normalizedUnits[key] = {
          close: typeof rule.close === "string" ? rule.close : "",
          closed: Boolean(rule.closed),
          email: typeof rule.email === "string" ? rule.email : "",
        };
      }
    }
  }

  return {
    ...defaults,
    ...raw,
    open: raw.open !== false,
    autoClose: Boolean(raw.autoClose),
    autoCloseAt: typeof raw.autoCloseAt === "string" ? raw.autoCloseAt : "",
    brand: typeof raw.brand === "string" ? raw.brand : defaults.brand,
    custom: raw.custom ?? null,
    banner: raw.banner === undefined ? defaults.banner : raw.banner,
    contactEmail: typeof raw.contactEmail === "string" ? raw.contactEmail : "",
    units: normalizedUnits,
    fields: Array.isArray(raw.fields)
      ? raw.fields.map((field) => ({
          ...field,
          section: field.section ?? "",
          options: Array.isArray(field.options) ? [...field.options] : undefined,
        }))
      : defaults.fields,
  };
}

async function readJsonFile<T>(filePath: string): Promise<T | null> {
  try {
    const content = await readFile(filePath, "utf8");
    return JSON.parse(content) as T;
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") {
      return null;
    }
    throw error;
  }
}

async function writeJsonFile(dataDir: string, fileName: string, data: unknown): Promise<void> {
  await mkdir(dataDir, { recursive: true });
  await writeFile(path.join(dataDir, fileName), `${JSON.stringify(data, null, 2)}\n`, "utf8");
}

export async function readFormConfig(dataDir = DEFAULT_DATA_DIR): Promise<FormConfig> {
  const parsed = await readJsonFile<Partial<FormConfig>>(path.join(dataDir, CONFIG_FILE));
  return normalizeFormConfig(parsed);
}

export function writeFormConfig(
  config: FormConfig,
  dataDir = DEFAULT_DATA_DIR
): Promise<FormConfig> {
  return enqueueWrite(async () => {
    const normalized = normalizeFormConfig(config);
    await writeJsonFile(dataDir, CONFIG_FILE, normalized);
    return normalized;
  });
}

export function resetFormConfig(dataDir = DEFAULT_DATA_DIR): Promise<FormConfig> {
  return enqueueWrite(async () => {
    try {
      await rm(path.join(dataDir, CONFIG_FILE), { force: true });
    } catch {
      // Ignore if missing
    }
    return cloneFormConfig(REGISTRATION_FORM_CONFIG);
  });
}

export async function readRegistrations(dataDir = DEFAULT_DATA_DIR): Promise<RegistrationEntry[]> {
  const parsed = await readJsonFile<RegistrationEntry[]>(path.join(dataDir, REGISTRATIONS_FILE));
  if (!Array.isArray(parsed)) return [];
  return [...parsed].sort((a, b) => b.createdAt - a.createdAt);
}

export function appendRegistration(
  answers: FormValues,
  dataDir = DEFAULT_DATA_DIR
): Promise<RegistrationEntry> {
  return enqueueWrite(async () => {
    const existing = await readJsonFile<RegistrationEntry[]>(
      path.join(dataDir, REGISTRATIONS_FILE)
    );
    const list = Array.isArray(existing) ? existing : [];

    const entry: RegistrationEntry = {
      id: generateId(12),
      code: generateCode(),
      createdAt: Date.now(),
      answers,
    };

    await writeJsonFile(dataDir, REGISTRATIONS_FILE, [...list, entry]);
    return entry;
  });
}
