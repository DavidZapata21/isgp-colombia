import { z } from "zod";
import type { FormErrors, FormField, FormValues } from "@/config/registration-form";

const emailSchema = z
  .string()
  .trim()
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/);
const phoneDigitsSchema = z.string().regex(/^\d{6,15}$/);

export function getInputFields(fields: readonly FormField[]): FormField[] {
  return fields.filter((field) => field.type !== "info");
}

export function validateRegistration(fields: readonly FormField[], values: FormValues): FormErrors {
  const errors: FormErrors = {};

  for (const field of getInputFields(fields)) {
    const value = values[field.id];
    const isEmpty =
      value === undefined ||
      value === "" ||
      (Array.isArray(value) && value.length === 0) ||
      (field.type === "checkbox" && !value);

    if (isEmpty) {
      if (field.required) {
        errors[field.id] =
          field.type === "checkbox"
            ? "Debes aceptar para continuar."
            : "Este campo es obligatorio.";
      }
      continue;
    }

    if (field.type === "email") {
      if (!emailSchema.safeParse(String(value)).success) {
        errors[field.id] = "Escribe un correo válido, por ejemplo nombre@correo.com.";
      }
    } else if (field.type === "tel") {
      const digits = String(value).replace(/[\s().+-]/g, "");
      if (!phoneDigitsSchema.safeParse(digits).success) {
        errors[field.id] = "Escribe solo números, entre 6 y 15 dígitos.";
      }
    } else if (field.type === "number") {
      const numeric = Number(value);
      if (Number.isNaN(numeric)) {
        errors[field.id] = "Escribe un número.";
      } else if (field.min !== undefined && numeric < field.min) {
        errors[field.id] = `El valor mínimo es ${field.min}.`;
      } else if (field.max !== undefined && numeric > field.max) {
        errors[field.id] = `El valor máximo es ${field.max}.`;
      }
    } else if (field.pattern) {
      try {
        if (!new RegExp(field.pattern).test(String(value).trim())) {
          errors[field.id] = field.patternMessage || "El formato no es válido.";
        }
      } catch {
        // Ignore invalid pattern definitions
      }
    }
  }

  return errors;
}

export function cleanRegistrationValues(
  fields: readonly FormField[],
  values: FormValues
): FormValues {
  const cleaned: FormValues = {};

  for (const field of getInputFields(fields)) {
    const raw = values[field.id];
    if (raw === undefined || raw === "" || (Array.isArray(raw) && raw.length === 0)) {
      continue;
    }

    if (field.type === "checkbox") {
      cleaned[field.id] = Boolean(raw);
      continue;
    }

    if (field.type === "tel") {
      cleaned[field.id] = String(raw).replace(/\D/g, "");
    } else if (field.type === "email") {
      cleaned[field.id] = String(raw).trim().toLowerCase();
    } else if (field.type === "number") {
      cleaned[field.id] = Number(raw);
    } else if (typeof raw === "string") {
      cleaned[field.id] = raw.trim().replace(/\s+/g, " ");
    } else {
      cleaned[field.id] = raw;
    }
  }

  return cleaned;
}

export function generatePreviewCode(): string {
  const chars = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  let code = "";
  for (let i = 0; i < 6; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `ISGP-${code}`;
}
