import {
  CHOICE_FIELD_TYPES,
  FIELD_TYPES,
  type FieldType,
  type FormField,
} from "@/config/registration-form";

const VALID_FIELD_TYPES = new Set<string>(FIELD_TYPES.map((item) => item.value));

type RawQuestion = Record<string, unknown>;

export type ParsedQuestionsResult =
  | {
      ok: true;
      fields: FormField[];
      title?: string;
      unitField?: string;
    }
  | {
      ok: false;
      error: string;
    };

function resolveFieldType(raw: RawQuestion): FieldType | null {
  const directType = typeof raw.type === "string" ? raw.type.trim() : "";
  if (VALID_FIELD_TYPES.has(directType)) {
    return directType as FieldType;
  }

  const spanishType = typeof raw.tipo === "string" ? raw.tipo.trim().toLowerCase() : "";
  if (VALID_FIELD_TYPES.has(spanishType)) {
    return spanishType as FieldType;
  }

  const subtype = typeof raw.subtipo === "string" ? raw.subtipo.trim().toLowerCase() : "";

  if (spanishType === "informativa") return "info";
  if (spanishType === "si_no") return "checkbox";
  if (spanishType === "opcion_multiple") return "multiselect";
  if (spanishType === "opcion_unica") return "select";
  if (spanishType === "abierta") {
    if (subtype === "texto_largo") return "textarea";
    if (subtype === "email" || subtype === "correo") return "email";
    if (subtype === "telefono" || subtype === "tel") return "tel";
    if (subtype === "numero" || subtype === "number") return "number";
    if (subtype === "fecha" || subtype === "date") return "date";
    return "text";
  }

  return null;
}

function parseValidationHint(
  rawValidation: unknown
): Pick<FormField, "min" | "max" | "pattern" | "patternMessage"> {
  if (typeof rawValidation !== "string" || !rawValidation.trim()) {
    return {};
  }

  const rangeMatch = rawValidation.match(/entre\s+(-?\d+)\s+y\s+(-?\d+)/i);
  if (rangeMatch) {
    return {
      min: Number(rangeMatch[1]),
      max: Number(rangeMatch[2]),
    };
  }

  const regexMatch = rawValidation.match(/\((\^[^()]+\$)\)/);
  if (regexMatch) {
    const cleanedMessage = rawValidation.replace(/\s*\(\^[^()]+\$\)\s*/, "").trim();
    return {
      pattern: regexMatch[1],
      patternMessage: cleanedMessage || undefined,
    };
  }

  return {};
}

function normalizeOptions(raw: unknown): string[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  return raw
    .map((item) => (typeof item === "string" ? item.trim() : String(item ?? "").trim()))
    .filter(Boolean);
}

export type ParseQuestionsOptions = {
  allowDuplicates?: boolean;
};

export type DuplicateReason = "id" | "label" | "batch-id" | "batch-label";

export type DuplicateMatch = {
  key: string;
  field: FormField;
  reason: DuplicateReason;
  existingId: string;
};

export type QuestionsDiffResult = {
  added: FormField[];
  skipped: DuplicateMatch[];
};

export function normalizeQuestionKey(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/^[.,;:?!¿¡]+|[.,;:?!¿¡]+$/g, "")
    .trim();
}

export function verifyNewQuestions(
  existingFields: readonly FormField[],
  incomingFields: readonly FormField[]
): QuestionsDiffResult {
  const existingIds = new Map<string, string>();
  const existingLabels = new Map<string, string>();

  for (const field of existingFields) {
    existingIds.set(normalizeQuestionKey(field.id), field.id);
    if (field.type !== "info" && field.label.trim()) {
      existingLabels.set(normalizeQuestionKey(field.label), field.id);
    }
  }

  const batchIds = new Map<string, string>();
  const batchLabels = new Map<string, string>();
  const added: FormField[] = [];
  const skipped: DuplicateMatch[] = [];

  let skipCounter = 0;

  for (const field of incomingFields) {
    const idKey = normalizeQuestionKey(field.id);
    const labelKey =
      field.type !== "info" && field.label.trim() ? normalizeQuestionKey(field.label) : "";

    const matchedExistingId = existingIds.get(idKey);
    if (matchedExistingId) {
      skipCounter += 1;
      skipped.push({
        key: `skip-${field.id}-id-${skipCounter}`,
        field,
        reason: "id",
        existingId: matchedExistingId,
      });
      continue;
    }

    const matchedBatchId = batchIds.get(idKey);
    if (matchedBatchId) {
      skipCounter += 1;
      skipped.push({
        key: `skip-${field.id}-batch-id-${skipCounter}`,
        field,
        reason: "batch-id",
        existingId: matchedBatchId,
      });
      continue;
    }

    if (labelKey) {
      const matchedExistingLabel = existingLabels.get(labelKey);
      if (matchedExistingLabel) {
        skipCounter += 1;
        skipped.push({
          key: `skip-${field.id}-label-${skipCounter}`,
          field,
          reason: "label",
          existingId: matchedExistingLabel,
        });
        continue;
      }

      const matchedBatchLabel = batchLabels.get(labelKey);
      if (matchedBatchLabel) {
        skipCounter += 1;
        skipped.push({
          key: `skip-${field.id}-batch-label-${skipCounter}`,
          field,
          reason: "batch-label",
          existingId: matchedBatchLabel,
        });
        continue;
      }
    }

    added.push(field);
    batchIds.set(idKey, field.id);
    if (labelKey) {
      batchLabels.set(labelKey, field.id);
    }
  }

  return { added, skipped };
}

export function parseQuestionsJson(
  rawInput: string,
  options: ParseQuestionsOptions = {}
): ParsedQuestionsResult {
  const allowDuplicates = Boolean(options.allowDuplicates);
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: "Pega un JSON válido con el listado de preguntas antes de aplicar.",
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return {
      ok: false,
      error: "El JSON tiene un error de sintaxis. Verifica comas, llaves y comillas.",
    };
  }

  let rawList: unknown;
  let title: string | undefined;
  let unitField: string | undefined;

  if (Array.isArray(parsed)) {
    rawList = parsed;
  } else if (parsed && typeof parsed === "object") {
    const obj = parsed as Record<string, unknown>;
    if (Array.isArray(obj.fields)) {
      rawList = obj.fields;
    } else if (Array.isArray(obj.preguntas)) {
      rawList = obj.preguntas;
    } else {
      return {
        ok: false,
        error: 'El objeto JSON debe incluir un arreglo "preguntas" o "fields".',
      };
    }

    if (typeof obj.formulario === "string" && obj.formulario.trim()) {
      title = obj.formulario.trim();
    } else if (typeof obj.title === "string" && obj.title.trim()) {
      title = obj.title.trim();
    }

    if (typeof obj.unidad_que_define_cierre === "string" && obj.unidad_que_define_cierre.trim()) {
      unitField = obj.unidad_que_define_cierre.trim();
    } else if (typeof obj.unitField === "string" && obj.unitField.trim()) {
      unitField = obj.unitField.trim();
    }
  } else {
    return {
      ok: false,
      error: 'Formato no válido. Usa un arreglo JSON o un objeto con "preguntas".',
    };
  }

  const list = rawList as unknown[];
  if (list.length === 0) {
    return {
      ok: false,
      error: "La lista de preguntas no puede estar vacía.",
    };
  }

  const seenIds = new Set<string>();
  const fields: FormField[] = [];

  for (let i = 0; i < list.length; i += 1) {
    const item = list[i];
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      return {
        ok: false,
        error: `La pregunta #${i + 1} no es un objeto JSON válido.`,
      };
    }

    const raw = item as RawQuestion;
    const id = typeof raw.id === "string" ? raw.id.trim() : "";
    if (!id) {
      return {
        ok: false,
        error: `La pregunta #${i + 1} debe tener un campo "id" no vacío.`,
      };
    }

    if (!allowDuplicates && seenIds.has(id)) {
      return {
        ok: false,
        error: `El id "${id}" está repetido. Cada pregunta debe tener un id único.`,
      };
    }
    seenIds.add(id);

    const type = resolveFieldType(raw);
    if (!type) {
      return {
        ok: false,
        error: `La pregunta "${id}" tiene un tipo no reconocido.`,
      };
    }

    const section =
      typeof raw.section === "string"
        ? raw.section.trim()
        : typeof raw.seccion === "string"
          ? raw.seccion.trim()
          : "";

    const label =
      typeof raw.label === "string"
        ? raw.label.trim()
        : typeof raw.pregunta === "string"
          ? raw.pregunta.trim()
          : type === "info" && section
            ? section
            : "";

    if (!label && type !== "info") {
      return {
        ok: false,
        error: `La pregunta "${id}" debe tener "label" o "pregunta".`,
      };
    }

    const help =
      typeof raw.help === "string"
        ? raw.help
        : typeof raw.ayuda === "string"
          ? raw.ayuda
          : type === "info" && typeof raw.texto === "string"
            ? raw.texto
            : undefined;

    const placeholder =
      typeof raw.placeholder === "string"
        ? raw.placeholder
        : typeof raw.ejemplo === "string"
          ? raw.ejemplo
          : undefined;

    const defaultValue =
      typeof raw.defaultValue === "string"
        ? raw.defaultValue
        : typeof raw.valor_por_defecto === "string"
          ? raw.valor_por_defecto
          : undefined;

    const required =
      type === "info"
        ? false
        : typeof raw.required === "boolean"
          ? raw.required
          : typeof raw.obligatoria === "boolean"
            ? raw.obligatoria
            : false;

    const options = normalizeOptions(raw.options ?? raw.opciones);
    const parsedValidation = parseValidationHint(raw.validacion);

    const min =
      typeof raw.min === "number" && !Number.isNaN(raw.min) ? raw.min : parsedValidation.min;
    const max =
      typeof raw.max === "number" && !Number.isNaN(raw.max) ? raw.max : parsedValidation.max;
    const pattern =
      typeof raw.pattern === "string" && raw.pattern.trim()
        ? raw.pattern.trim()
        : parsedValidation.pattern;
    const patternMessage =
      typeof raw.patternMessage === "string" && raw.patternMessage.trim()
        ? raw.patternMessage.trim()
        : parsedValidation.patternMessage;

    const chart =
      typeof raw.chart === "boolean"
        ? raw.chart
        : CHOICE_FIELD_TYPES.has(type) || type === "number";

    const field: FormField = {
      id,
      type,
      label,
      section,
      required,
      chart,
    };

    if (help !== undefined && help !== "") field.help = help;
    if (placeholder !== undefined && placeholder !== "") {
      field.placeholder = placeholder;
    }
    if (defaultValue !== undefined && defaultValue !== "") {
      field.defaultValue = defaultValue;
    }
    if (typeof raw.autoComplete === "string" && raw.autoComplete.trim()) {
      field.autoComplete = raw.autoComplete.trim();
    }
    if (min !== undefined) field.min = min;
    if (max !== undefined) field.max = max;
    if (pattern !== undefined) field.pattern = pattern;
    if (patternMessage !== undefined) field.patternMessage = patternMessage;
    if (options && (CHOICE_FIELD_TYPES.has(type) || options.length > 0)) {
      field.options = options;
    }

    fields.push(field);
  }

  return { ok: true, fields, title, unitField };
}
