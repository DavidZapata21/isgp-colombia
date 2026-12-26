import {
  type FormConfig,
  type FormField,
  getOptionValue,
  type UnitRule,
} from "@/config/registration-form";

const BOGOTA_TZ = "America/Bogota";
const BOGOTA_OFFSET = "-05:00";

export function getUnitField(config: FormConfig): FormField | null {
  if (!config.unitField) return null;
  const field = config.fields.find((item) => item.id === config.unitField);
  if (!field || (field.type !== "select" && field.type !== "radio")) {
    return null;
  }
  return field;
}

export function getUnitRule(config: FormConfig, unitValue: string): UnitRule {
  return config.units[unitValue] ?? {};
}

export function getUnitCloseTimestamp(rule: UnitRule): number | null {
  if (!rule.close) return null;
  const timestamp = new Date(`${rule.close}T23:59:59${BOGOTA_OFFSET}`).getTime();
  return Number.isNaN(timestamp) ? null : timestamp;
}

export function isUnitClosed(config: FormConfig, unitValue: string, now = Date.now()): boolean {
  const rule = getUnitRule(config, unitValue);
  if (rule.closed) return true;
  const closeTs = getUnitCloseTimestamp(rule);
  return closeTs !== null && now > closeTs;
}

export function formatLongDate(ymd: string): string {
  try {
    return new Date(`${ymd}T12:00:00${BOGOTA_OFFSET}`).toLocaleDateString("es-CO", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: BOGOTA_TZ,
    });
  } catch {
    return ymd;
  }
}

export function formatLongDateTime(isoLocal: string): string {
  try {
    const normalized = isoLocal.length === 16 ? `${isoLocal}:00` : isoLocal;
    return new Date(`${normalized}${BOGOTA_OFFSET}`).toLocaleString("es-CO", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: BOGOTA_TZ,
    });
  } catch {
    return isoLocal;
  }
}

export function getAutoCloseTimestamp(autoCloseAt: string): number | null {
  if (!autoCloseAt) return null;
  const normalized =
    autoCloseAt.length === 10
      ? `${autoCloseAt}T23:59:59`
      : autoCloseAt.length === 16
        ? `${autoCloseAt}:00`
        : autoCloseAt;
  const timestamp = new Date(`${normalized}${BOGOTA_OFFSET}`).getTime();
  return Number.isNaN(timestamp) ? null : timestamp;
}

export function getFormCloseReason(
  config: FormConfig,
  now = Date.now()
): "manual" | "auto" | "all-units" | null {
  if (!config.open) return "manual";
  if (config.autoClose) {
    const closeTs = getAutoCloseTimestamp(config.autoCloseAt);
    if (closeTs !== null && now > closeTs) {
      return "auto";
    }
  }
  if (areAllUnitsClosed(config, now)) {
    return "all-units";
  }
  return null;
}

export function isFormClosed(config: FormConfig, now = Date.now()): boolean {
  return getFormCloseReason(config, now) !== null;
}

export function areAllUnitsClosed(config: FormConfig, now = Date.now()): boolean {
  const unitField = getUnitField(config);
  const options = unitField?.options ?? [];
  if (options.length === 0) return false;
  return options.every((option) => isUnitClosed(config, getOptionValue(option), now));
}

export function getUnitNotice(
  config: FormConfig,
  unitValue: string,
  now = Date.now()
): { text: string; kind: "ok" | "bad" | "" } {
  if (!unitValue) return { text: "", kind: "" };
  if (isUnitClosed(config, unitValue, now)) {
    return {
      text: "Las inscripciones de esta unidad están cerradas.",
      kind: "bad",
    };
  }
  const rule = getUnitRule(config, unitValue);
  if (rule.close) {
    return {
      text: `Esta unidad recibe registros hasta el ${formatLongDate(rule.close)}.`,
      kind: "ok",
    };
  }
  return { text: "", kind: "" };
}
