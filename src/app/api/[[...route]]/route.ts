import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { handle } from "hono/vercel";
import { z } from "zod";
import type { FormConfig, FormValues } from "@/config/registration-form";
import { getFormCloseReason, getUnitField, isUnitClosed } from "@/lib/form-schedule";
import { addEntry, readEntries } from "@/lib/guestbook-store";
import { guestbookEntrySchema } from "@/lib/guestbook-validation";
import { cleanRegistrationValues, validateRegistration } from "@/lib/registration-validation";
import {
  appendRegistration,
  readFormConfig,
  readRegistrations,
  resetFormConfig,
  writeFormConfig,
} from "@/lib/server-storage";

export const runtime = "nodejs";

const brandPaletteSchema = z.object({
  n: z.string().optional(),
  l: z.string(),
  d: z.string(),
  a: z.string(),
  ad: z.string(),
});

const unitRuleSchema = z.object({
  close: z.string().optional(),
  closed: z.boolean().optional(),
  email: z.string().optional(),
});

const formFieldSchema = z.object({
  id: z.string().min(1),
  type: z.enum([
    "text",
    "textarea",
    "email",
    "tel",
    "number",
    "date",
    "select",
    "radio",
    "multiselect",
    "checkbox",
    "info",
  ]),
  label: z.string(),
  section: z.string(),
  help: z.string().optional(),
  required: z.boolean().optional(),
  options: z.array(z.string()).optional(),
  defaultValue: z.string().optional(),
  autoComplete: z.string().optional(),
  placeholder: z.string().optional(),
  min: z.number().optional(),
  max: z.number().optional(),
  pattern: z.string().optional(),
  patternMessage: z.string().optional(),
  chart: z.boolean().optional(),
});

const formConfigSchema = z.object({
  open: z.boolean(),
  autoClose: z.boolean(),
  autoCloseAt: z.string(),
  editionName: z.string(),
  title: z.string(),
  org: z.string(),
  description: z.string(),
  thanks: z.string(),
  brand: z.string(),
  custom: brandPaletteSchema.nullable(),
  banner: z.string().nullable(),
  unitField: z.string(),
  contactEmail: z.string(),
  units: z.record(z.string(), unitRuleSchema),
  fields: z.array(formFieldSchema),
});

const fieldValueSchema = z
  .union([z.string(), z.number(), z.boolean(), z.array(z.string())])
  .optional();

const registrationPayloadSchema = z.object({
  answers: z.record(z.string(), fieldValueSchema),
});

const app = new Hono().basePath("/api");

app.get("/health", (c) => c.json({ ok: true }));

app.get("/form-config", async (c) => {
  const config = await readFormConfig();
  return c.json({ config });
});

app.put("/form-config", zValidator("json", formConfigSchema), async (c) => {
  const payload = c.req.valid("json") as FormConfig;
  const saved = await writeFormConfig(payload);
  return c.json({ ok: true, config: saved });
});

app.delete("/form-config", async (c) => {
  const config = await resetFormConfig();
  return c.json({ ok: true, config });
});

app.get("/registrations", async (c) => {
  const entries = await readRegistrations();
  return c.json({ entries });
});

app.post("/registrations", zValidator("json", registrationPayloadSchema), async (c) => {
  const { answers } = c.req.valid("json") as { answers: FormValues };
  const config = await readFormConfig();

  const closeReason = getFormCloseReason(config);
  if (closeReason) {
    return c.json({ ok: false, error: "Las inscripciones están cerradas por ahora." }, 403);
  }

  const errors = validateRegistration(config.fields, answers);
  const gate = getUnitField(config);
  if (gate) {
    const selected = answers[gate.id];
    if (typeof selected === "string" && isUnitClosed(config, selected)) {
      errors[gate.id] =
        "Las inscripciones de esta unidad cerraron. Solicita tu inscripción por correo.";
    }
  }

  if (Object.keys(errors).length > 0) {
    return c.json({ ok: false, error: "Revisa los campos marcados en rojo.", errors }, 400);
  }

  const cleaned = cleanRegistrationValues(config.fields, answers);
  const entry = await appendRegistration(cleaned);
  return c.json({ ok: true, entry }, 201);
});

app.get("/guestbook", async (c) => {
  const entries = await readEntries();
  return c.json({ entries });
});

app.post(
  "/guestbook",
  zValidator("json", guestbookEntrySchema, (result, c) => {
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of result.error.issues) {
        const key = String(issue.path[0] ?? "");
        if (key && !fieldErrors[key]) {
          fieldErrors[key] = issue.message;
        }
      }
      return c.json(
        {
          ok: false,
          error: "Revisa los campos marcados en rojo.",
          errors: fieldErrors,
        },
        400
      );
    }
  }),
  async (c) => {
    const { name, message } = c.req.valid("json");
    const entries = await addEntry({
      name,
      message,
      createdAt: new Date().toISOString(),
    });
    return c.json({ ok: true, entries }, 201);
  }
);

export const GET = handle(app);
export const POST = handle(app);
export const PUT = handle(app);
export const DELETE = handle(app);
