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
};

export type FormConfig = {
  editionName: string;
  title: string;
  org: string;
  description: string;
  thanks: string;
  unitField: string;
  fields: readonly FormField[];
};

export type FieldValue = string | number | boolean | string[] | undefined;
export type FormValues = Record<string, FieldValue>;
export type FormErrors = Record<string, string>;

export type FieldSection = {
  name: string;
  items: FormField[];
};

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
  editionName: "Seminario de 10 días",
  title: "Registro de participantes",
  org: "ISGP · Instituto de Estudios en Prosperidad Global",
  description:
    "Seminario universitario de 10 días. Diligencia este formulario una vez por participante.",
  thanks:
    "Tu registro fue validado correctamente. Próximamente habilitaremos el almacenamiento y el módulo de pagos para guardar tu inscripción.",
  unitField: "unidad",
  fields: [
    {
      id: "unidad",
      type: "select",
      label: "Unidad a la que pertenece",
      section: "Tu unidad",
      required: true,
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
      options: ["Femenino", "Masculino", "No binario", "Prefiero no decirlo", "Otro"],
    },
    {
      id: "edad",
      type: "number",
      label: "Edad",
      section: "Datos personales",
      required: true,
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

export function getOptionValue(option: string): string {
  return option.split(" | ")[0]?.trim() ?? "";
}

export function getOptionLabel(option: string): string {
  const parts = option.split(" | ");
  return (parts.length > 1 ? parts.slice(1).join(" | ") : parts[0]).trim();
}

export function getFieldLabelForValue(field: FormField, value: FieldValue): string {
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
