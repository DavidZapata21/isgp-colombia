import {
  cloneFormConfig,
  type FormConfig,
  REGISTRATION_FORM_CONFIG,
  type UnitRule,
} from "@/config/registration-form";

const STORAGE_KEY = "isgp_form_builder_draft_v1";

export function loadSavedFormConfig(): FormConfig | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<FormConfig>;
    if (!parsed || !Array.isArray(parsed.fields)) return null;

    const defaults = cloneFormConfig(REGISTRATION_FORM_CONFIG);
    const parsedUnits: Record<string, UnitRule> = {};
    if (parsed.units && typeof parsed.units === "object") {
      for (const [key, rule] of Object.entries(parsed.units)) {
        if (rule && typeof rule === "object") {
          parsedUnits[key] = {
            close: rule.close ?? "",
            closed: Boolean(rule.closed),
            email: rule.email ?? "",
          };
        }
      }
    }

    return {
      ...defaults,
      ...parsed,
      open: parsed.open !== false,
      autoClose: Boolean(parsed.autoClose),
      autoCloseAt: typeof parsed.autoCloseAt === "string" ? parsed.autoCloseAt : "",
      brand: typeof parsed.brand === "string" ? parsed.brand : defaults.brand,
      custom: parsed.custom ?? null,
      banner: parsed.banner === undefined ? defaults.banner : parsed.banner,
      contactEmail: typeof parsed.contactEmail === "string" ? parsed.contactEmail : "",
      units: parsedUnits,
      fields: parsed.fields.map((field) => ({
        ...field,
        section: field.section ?? "",
        options: Array.isArray(field.options) ? [...field.options] : [],
      })),
    };
  } catch {
    return null;
  }
}

export function saveFormConfigLocally(config: FormConfig): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    return true;
  } catch {
    return false;
  }
}

export function clearSavedFormConfig(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
