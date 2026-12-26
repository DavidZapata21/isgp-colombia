import { describe, expect, it } from "bun:test";
import { REGISTRATION_FORM_CONFIG } from "@/config/registration-form";
import { parseQuestionsJson, verifyNewQuestions } from "../form-questions-json";

describe("parseQuestionsJson", () => {
  it("parses native FormField array format", () => {
    const result = parseQuestionsJson(JSON.stringify(REGISTRATION_FORM_CONFIG.fields));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.fields.length).toBe(REGISTRATION_FORM_CONFIG.fields.length);
    expect(result.fields.some((field) => field.id === "q_mrvg5n")).toBe(true);
    expect(result.fields.some((field) => field.id === "q_l31so6")).toBe(true);
    expect(result.fields.some((field) => field.id === "q_1gyzk5")).toBe(true);
  });

  it("parses Spanish preguntas schema with validation hints", () => {
    const payload = {
      formulario: "Inscripción 2027",
      unidad_que_define_cierre: "unidad",
      preguntas: [
        {
          seccion: "Antes de empezar",
          id: "intro",
          tipo: "informativa",
          texto: "Texto informativo",
        },
        {
          seccion: "Datos personales",
          id: "edad",
          pregunta: "Edad",
          tipo: "abierta",
          subtipo: "numero",
          obligatoria: true,
          validacion: "Entre 16 y 60",
          ejemplo: "23",
        },
        {
          seccion: "Autorizaciones",
          id: "q_mrvg5n",
          pregunta: "Libros Ruhi",
          tipo: "opcion_multiple",
          obligatoria: true,
          opciones: ["Libro 1", "Libro 2"],
        },
        {
          seccion: "Autorizaciones",
          id: "habeas",
          pregunta: "Autorizo datos",
          tipo: "si_no",
          obligatoria: true,
        },
      ],
    };

    const result = parseQuestionsJson(JSON.stringify(payload));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.title).toBe("Inscripción 2027");
    expect(result.unitField).toBe("unidad");
    expect(result.fields[0]?.type).toBe("info");
    expect(result.fields[0]?.help).toBe("Texto informativo");
    expect(result.fields[1]?.min).toBe(16);
    expect(result.fields[1]?.max).toBe(60);
    expect(result.fields[2]?.type).toBe("multiselect");
    expect(result.fields[3]?.type).toBe("checkbox");
  });

  it("rejects invalid JSON, empty arrays, and duplicate ids", () => {
    expect(parseQuestionsJson("{bad json").ok).toBe(false);
    expect(parseQuestionsJson("[]").ok).toBe(false);
    expect(
      parseQuestionsJson(
        JSON.stringify([
          { id: "a", type: "text", label: "Uno" },
          { id: "a", type: "text", label: "Dos" },
        ])
      ).ok
    ).toBe(false);
  });

  it("verifies and keeps only new questions, skipping repeated ids, labels, and intra-batch duplicates", () => {
    const incomingJson = JSON.stringify([
      { id: "nombre", type: "text", label: "Nombre completo" },
      { id: "otro_id_correo", type: "email", label: "  correo electronico?  " },
      { id: "nueva_1", type: "text", label: "¿Cuál es tu profesión?" },
      { id: "nueva_1", type: "text", label: "Repetida por id en lote" },
      { id: "nueva_2", type: "text", label: "Cual es tu profesion" },
      { id: "nueva_3", type: "text", label: "Ciudad de nacimiento" },
    ]);

    const parsed = parseQuestionsJson(incomingJson, { allowDuplicates: true });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const diff = verifyNewQuestions(REGISTRATION_FORM_CONFIG.fields, parsed.fields);
    expect(diff.added.map((field) => field.id)).toEqual(["nueva_1", "nueva_3"]);
    expect(diff.skipped.map((item) => item.reason)).toEqual([
      "id",
      "label",
      "batch-id",
      "batch-label",
    ]);
    expect(diff.skipped[0]?.existingId).toBe("nombre");
    expect(diff.skipped[1]?.existingId).toBe("email");
    expect(diff.skipped[2]?.existingId).toBe("nueva_1");
    expect(diff.skipped[3]?.existingId).toBe("nueva_1");
  });
});
