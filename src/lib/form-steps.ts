import type { FormConfig, FormField } from "@/config/registration-form";
import { getUnitField } from "@/lib/form-schedule";

export type FormStep = {
  id: string;
  title: string;
  fields: FormField[];
};

const STEP_3_SECTIONS = new Set(["autorizaciones", "logistica y salud", "logística y salud"]);

function normalizeSectionName(section: string): string {
  return section
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function isAuthorizationField(field: FormField): boolean {
  const normalized = normalizeSectionName(field.section);
  return normalized === "autorizaciones" || field.id === "habeas" || field.id === "imagen";
}

export function buildFormSteps(config: FormConfig): FormStep[] {
  const unitGateField = getUnitField(config);
  const step2Fields: FormField[] = [];
  const step3LogisticsFields: FormField[] = [];
  const step3AuthFields: FormField[] = [];

  for (const field of config.fields) {
    if (unitGateField && field.id === unitGateField.id) {
      continue;
    }

    const normalizedSection = normalizeSectionName(field.section);
    if (STEP_3_SECTIONS.has(normalizedSection) || isAuthorizationField(field)) {
      if (isAuthorizationField(field)) {
        step3AuthFields.push(field);
      } else {
        step3LogisticsFields.push(field);
      }
    } else {
      step2Fields.push(field);
    }
  }

  const step3Fields = [...step3LogisticsFields, ...step3AuthFields];
  const steps: FormStep[] = [];

  if (unitGateField) {
    steps.push({
      id: "unidad",
      title: unitGateField.section || "Tu unidad",
      fields: [unitGateField],
    });
  }

  if (step2Fields.length > 0) {
    steps.push({
      id: "datos",
      title: "Datos, contacto y participación",
      fields: step2Fields,
    });
  }

  if (step3Fields.length > 0) {
    steps.push({
      id: "logistica-autorizaciones",
      title: "Logística, salud y autorizaciones",
      fields: step3Fields,
    });
  }

  return steps;
}
