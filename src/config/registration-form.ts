export type FieldType =
  | "text"
  | "textarea"
  | "email"
  | "tel"
  | "number"
  | "date"
  | "select"
  | "radio"
  | "multiselect"
  | "checkbox"
  | "info";

export type FormField = {
  id: string;
  type: FieldType;
  label: string;
  section: string;
  help?: string;
  required?: boolean;
  options?: readonly string[];
  defaultValue?: string;
  autoComplete?: string;
  placeholder?: string;
  min?: number;
  max?: number;
  pattern?: string;
  patternMessage?: string;
  chart?: boolean;
};

export type BrandPalette = {
  n?: string;
  l: string;
  d: string;
  a: string;
  ad: string;
};

export type UnitRule = {
  close?: string;
  closed?: boolean;
  email?: string;
};

export type FormConfig = {
  open: boolean;
  autoClose: boolean;
  autoCloseAt: string;
  editionName: string;
  title: string;
  org: string;
  description: string;
  thanks: string;
  brand: string;
  custom: BrandPalette | null;
  banner: string | null;
  unitField: string;
  contactEmail: string;
  units: Record<string, UnitRule>;
  fields: readonly FormField[];
};

export type FieldValue = string | number | boolean | string[] | undefined;
export type FormValues = Record<string, FieldValue>;
export type FormErrors = Record<string, string>;

export type FieldSection = {
  name: string;
  items: FormField[];
};

export const DEFAULT_BANNER_SRC = "/images/banner-portada.jpg";

export const PALETTES: Record<string, BrandPalette & { n: string }> = {
  azul: {
    n: "Azul eléctrico",
    l: "#1459e8",
    d: "#7aa7ff",
    a: "#00a99d",
    ad: "#3fe0cf",
  },
  fucsia: {
    n: "Fucsia",
    l: "#d11f6b",
    d: "#ff7fb3",
    a: "#ff8a00",
    ad: "#ffb347",
  },
  naranja: {
    n: "Naranja",
    l: "#c9460a",
    d: "#ff9d66",
    a: "#f2b705",
    ad: "#ffd75e",
  },
  turquesa: {
    n: "Turquesa",
    l: "#007b82",
    d: "#4fe3d8",
    a: "#ff5d73",
    ad: "#ff8fa0",
  },
  violeta: {
    n: "Violeta",
    l: "#6a2fd1",
    d: "#b79bff",
    a: "#ff3d9a",
    ad: "#ff82c0",
  },
  verde: {
    n: "Verde vivo",
    l: "#0b7d45",
    d: "#5be39a",
    a: "#f2c200",
    ad: "#ffe066",
  },
  mar: {
    n: "Mar clásico",
    l: "#0f4c75",
    d: "#6bb6e6",
    a: "#c9a15a",
    ad: "#d8b774",
  },
};

export const FIELD_TYPES: readonly { value: FieldType; label: string }[] = [
  { value: "text", label: "Texto corto" },
  { value: "textarea", label: "Texto largo" },
  { value: "email", label: "Correo electrónico" },
  { value: "tel", label: "Teléfono" },
  { value: "number", label: "Número" },
  { value: "date", label: "Fecha" },
  { value: "select", label: "Lista desplegable" },
  { value: "radio", label: "Opción única (botones)" },
  { value: "multiselect", label: "Selección múltiple" },
  { value: "checkbox", label: "Casilla de aceptación" },
  { value: "info", label: "Bloque de información o imagen" },
];

export const FIELD_TYPE_NAMES: Record<FieldType, string> = Object.fromEntries(
  FIELD_TYPES.map((item) => [item.value, item.label])
) as Record<FieldType, string>;

export const CHOICE_FIELD_TYPES = new Set<FieldType>(["select", "radio", "multiselect"]);

export const PLACEHOLDER_FIELD_TYPES = new Set<FieldType>([
  "text",
  "email",
  "tel",
  "number",
  "textarea",
]);

export const PAISES = [
  "Colombia",
  "Venezuela",
  "Perú",
  "Ecuador",
  "Panamá",
  "México",
  "Estados Unidos",
  "España",
  "Otro país",
] as const;

export const COUNTRY_CODES = [
  ["+57", "Colombia"],
  ["+1", "Estados Unidos / Canadá"],
  ["+52", "México"],
  ["+54", "Argentina"],
  ["+55", "Brasil"],
  ["+56", "Chile"],
  ["+51", "Perú"],
  ["+593", "Ecuador"],
  ["+58", "Venezuela"],
  ["+507", "Panamá"],
  ["+506", "Costa Rica"],
  ["+502", "Guatemala"],
  ["+503", "El Salvador"],
  ["+504", "Honduras"],
  ["+505", "Nicaragua"],
  ["+591", "Bolivia"],
  ["+595", "Paraguay"],
  ["+598", "Uruguay"],
  ["+53", "Cuba"],
  ["+34", "España"],
  ["+351", "Portugal"],
  ["+33", "Francia"],
  ["+39", "Italia"],
  ["+44", "Reino Unido"],
  ["+49", "Alemania"],
  ["+31", "Países Bajos"],
  ["+41", "Suiza"],
  ["+61", "Australia"],
  ["+81", "Japón"],
  ["+82", "Corea del Sur"],
  ["+86", "China"],
  ["+91", "India"],
].map(([code, country]) => `${code} | ${code} ${country}`);

export const REGISTRATION_FORM_CONFIG: FormConfig = {
  open: true,
  autoClose: false,
  autoCloseAt: "",
  editionName: "Seminario de 10 días",
  title: "Registro de participantes",
  org: "ISGP · Instituto de Estudios en Prosperidad Global",
  description:
    "Seminario universitario de 10 días. Diligencia este formulario una vez por participante.",
  thanks:
    "Tu registro fue validado correctamente. Próximamente habilitaremos el almacenamiento y el módulo de pagos para guardar tu inscripción.",
  brand: "azul",
  custom: null,
  banner: DEFAULT_BANNER_SRC,
  unitField: "unidad",
  contactEmail: "",
  units: {},
  fields: [
    {
      id: "unidad",
      type: "select",
      label: "Unidad a la que pertenece",
      section: "Tu unidad",
      required: true,
      chart: true,
      options: [
        "Unidad Córdoba Sucre",
        "Unidad Bolívar - Atlántico",
        "Unidad Riohacha",
        "Unidad Cauca",
      ],
    },
    {
      id: "intro",
      type: "info",
      label: "Antes de empezar",
      section: "Datos personales",
      help: "Los campos con * son obligatorios.\nTu información se usa solo para organizar el seminario.",
    },
    {
      id: "email",
      type: "email",
      label: "Correo electrónico",
      section: "Datos personales",
      required: true,
      autoComplete: "email",
      placeholder: "nombre@correo.com",
    },
    {
      id: "nombre",
      type: "text",
      label: "Nombre completo",
      section: "Datos personales",
      required: true,
      autoComplete: "name",
    },
    {
      id: "tipo_id",
      type: "select",
      label: "Tipo de identificación",
      section: "Datos personales",
      required: true,
      chart: true,
      options: [
        "Cédula de ciudadanía",
        "Tarjeta de identidad",
        "Cédula de extranjería",
        "Pasaporte",
        "PEP (Permiso Especial de Permanencia)",
        "PPT (Permiso por Protección Temporal)",
        "Otro",
      ],
    },
    {
      id: "numero_id",
      type: "text",
      label: "Número de identificación",
      section: "Datos personales",
      required: true,
      pattern: "^[A-Za-z0-9-]{4,20}$",
      patternMessage: "Usa solo letras, números o guion (entre 4 y 20 caracteres).",
    },
    {
      id: "genero",
      type: "select",
      label: "Género",
      section: "Datos personales",
      required: true,
      chart: true,
      options: ["Femenino", "Masculino", "No binario", "Prefiero no decirlo", "Otro"],
    },
    {
      id: "edad",
      type: "number",
      label: "Edad",
      section: "Datos personales",
      required: true,
      chart: true,
      min: 14,
      max: 99,
    },
    {
      id: "indicativo",
      type: "select",
      label: "Indicativo de país",
      section: "Contacto",
      required: true,
      defaultValue: "+57",
      options: COUNTRY_CODES,
      help: "Por ejemplo +57 para Colombia.",
    },
    {
      id: "telefono",
      type: "tel",
      label: "Número de teléfono",
      section: "Contacto",
      required: true,
      autoComplete: "tel",
      help: "Solo el número, sin el indicativo.",
    },
    {
      id: "pais",
      type: "select",
      label: "País de residencia",
      section: "Contacto",
      required: true,
      chart: true,
      options: PAISES,
    },
    {
      id: "ciudad",
      type: "text",
      label: "Ciudad o municipio",
      section: "Contacto",
      required: true,
    },
    {
      id: "anio",
      type: "select",
      label: "Año en el que participará",
      section: "Participación",
      required: true,
      chart: true,
      options: ["Año 1", "Año 2", "Año 3", "Año 4"],
    },
    {
      id: "institucion",
      type: "text",
      label: "Institución u organización",
      section: "Participación",
      required: true,
    },
    {
      id: "programa",
      type: "text",
      label: "Programa académico o cargo",
      section: "Participación",
    },
    {
      id: "nivel",
      type: "select",
      label: "Nivel de formación",
      section: "Participación",
      chart: true,
      options: [
        "Bachiller",
        "Técnico o tecnólogo",
        "Pregrado en curso",
        "Pregrado",
        "Especialización",
        "Maestría",
        "Doctorado",
      ],
    },
    {
      id: "origen",
      type: "select",
      label: "¿Cómo se enteró del seminario?",
      section: "Participación",
      chart: true,
      options: [
        "Redes sociales",
        "Correo institucional",
        "Recomendación de un participante",
        "Docente o aliado",
        "Página web",
        "Otro",
      ],
    },
    {
      id: "dieta",
      type: "select",
      label: "Alimentación",
      section: "Logística y salud",
      chart: true,
      options: [
        "Sin restricciones",
        "Vegetariana",
        "Vegana",
        "Sin gluten",
        "Sin lactosa",
        "Otra (descríbela en el campo de salud)",
      ],
    },
    {
      id: "salud",
      type: "textarea",
      label: "Alergias, condiciones médicas o necesidades de accesibilidad",
      section: "Logística y salud",
      help: "Opcional. Nos ayuda a preparar los 10 días.",
    },
    {
      id: "eps",
      type: "text",
      label: "EPS o seguro médico",
      section: "Logística y salud",
    },
    {
      id: "emerg_nombre",
      type: "text",
      label: "Contacto de emergencia: nombre",
      section: "Logística y salud",
      required: true,
    },
    {
      id: "emerg_tel",
      type: "tel",
      label: "Contacto de emergencia: teléfono",
      section: "Logística y salud",
      required: true,
      help: "Incluye el indicativo si no es de Colombia.",
    },
    {
      id: "emerg_rel",
      type: "select",
      label: "Parentesco del contacto de emergencia",
      section: "Logística y salud",
      options: [
        "Madre",
        "Padre",
        "Hermano o hermana",
        "Cónyuge o pareja",
        "Otro familiar",
        "Amigo o amiga",
      ],
    },
    {
      id: "q_mrvg5n",
      type: "multiselect",
      label: "Indique cuáles libros de la secuencia de cursos del Instituto Ruhi ha estudiado",
      section: "Autorizaciones",
      required: true,
      options: [
        "Libro 1",
        "Libro 2",
        "Libro 3",
        "Libro 4",
        "Libro 5",
        "Libro 6",
        "Libro 7",
        "Libro 8",
        "Libro 9",
        "Libro 10",
        "Libro 11",
        "Libro 12",
        "Libro 13",
        "Libro 14",
      ],
    },
    {
      id: "q_l31so6",
      type: "textarea",
      label:
        "¿Cuál es su comprensión del propósito del seminario al que está aplicando? Mencione algunas de las razones por las que está interesado en participar.",
      section: "Autorizaciones",
      required: false,
    },
    {
      id: "q_1gyzk5",
      type: "text",
      label:
        "¿Qué habilidades o talentos podría ofrecer para apoyar algún taller durante el seminario?",
      section: "Autorizaciones",
      required: true,
      help: 'Las habilidades se enmarcan en categorías como música, arte, pintura, manualidades, etc. Si no aplica, escriba "No aplica".',
    },
    {
      id: "habeas",
      type: "checkbox",
      label:
        "Autorizo el tratamiento de mis datos personales para la gestión del seminario, conforme a la política de tratamiento de datos de ISGP.",
      section: "Autorizaciones",
      required: true,
    },
    {
      id: "imagen",
      type: "checkbox",
      label:
        "Autorizo el uso de fotografías y videos del seminario en la comunicación institucional.",
      section: "Autorizaciones",
    },
  ],
};

export function cloneFormConfig(config: FormConfig): FormConfig {
  const units: Record<string, UnitRule> = {};
  for (const [key, rule] of Object.entries(config.units ?? {})) {
    units[key] = { ...rule };
  }

  return {
    ...config,
    custom: config.custom ? { ...config.custom } : null,
    units,
    fields: config.fields.map((field) => ({
      ...field,
      options: field.options ? [...field.options] : undefined,
    })),
  };
}

export function getOptionValue(option: string): string {
  return option.split(" | ")[0]?.trim() ?? "";
}

export function getOptionLabel(option: string): string {
  const parts = option.split(" | ");
  return (parts.length > 1 ? parts.slice(1).join(" | ") : parts[0]).trim();
}

export function getFieldLabelForValue(field: FormField, value: FieldValue): string {
  if (Array.isArray(value)) {
    return value
      .map((item) => getFieldLabelForValue(field, item))
      .filter(Boolean)
      .join(", ");
  }
  if (typeof value !== "string") return "";
  const match = (field.options ?? []).find((option) => getOptionValue(option) === value);
  return match ? getOptionLabel(match) : value;
}

export function groupFormFields(fields: readonly FormField[]): FieldSection[] {
  const groups: FieldSection[] = [];

  for (const field of fields) {
    const sectionName = field.section || "";
    const lastGroup = groups[groups.length - 1];
    if (lastGroup && lastGroup.name === sectionName) {
      lastGroup.items.push(field);
    } else {
      groups.push({ name: sectionName, items: [field] });
    }
  }

  return groups;
}

export function getDefaultValues(fields: readonly FormField[]): FormValues {
  const values: FormValues = {};
  for (const field of fields) {
    if (field.defaultValue !== undefined) {
      values[field.id] = field.defaultValue;
    }
  }
  return values;
}

export function getUnitOptions(config: FormConfig): { value: string; label: string }[] {
  const unitField = config.fields.find((field) => field.id === config.unitField);
  return (unitField?.options ?? []).map((option) => ({
    value: getOptionValue(option),
    label: getOptionLabel(option),
  }));
}
