import { describe, expect, it } from "bun:test";
import { REGISTRATION_FORM_CONFIG } from "@/config/registration-form";
import { cleanRegistrationValues, validateRegistration } from "../registration-validation";

describe("registration-validation", () => {
  const validValues = {
    unidad: "Unidad Córdoba Sucre",
    email: "  Ana.Lopez@Correo.COM ",
    nombre: "  Ana   López ",
    tipo_id: "Cédula de ciudadanía",
    numero_id: "10203040",
    genero: "Femenino",
    edad: "22",
    indicativo: "+57",
    telefono: "300 123 4567",
    pais: "Colombia",
    ciudad: "Montería",
    anio: "Año 1",
    institucion: "Universidad de Córdoba",
    emerg_nombre: "Carlos López",
    emerg_tel: "+57 310 555 1234",
    habeas: true,
  };

  it("validates a complete valid submission with zero errors", () => {
    const errors = validateRegistration(REGISTRATION_FORM_CONFIG.fields, validValues);
    expect(errors).toEqual({});
  });

  it("requires mandatory fields and habeas consent", () => {
    const errors = validateRegistration(REGISTRATION_FORM_CONFIG.fields, {});
    expect(errors.unidad).toBe("Este campo es obligatorio.");
    expect(errors.email).toBe("Este campo es obligatorio.");
    expect(errors.habeas).toBe("Debes aceptar para continuar.");
  });

  it("validates email, phone, age range, and document pattern", () => {
    const errors = validateRegistration(REGISTRATION_FORM_CONFIG.fields, {
      ...validValues,
      email: "correo-invalido",
      telefono: "123",
      edad: "12",
      numero_id: "12",
    });

    expect(errors.email).toBe("Escribe un correo válido, por ejemplo nombre@correo.com.");
    expect(errors.telefono).toBe("Escribe solo números, entre 6 y 15 dígitos.");
    expect(errors.edad).toBe("El valor mínimo es 14.");
    expect(errors.numero_id).toBe("Usa solo letras, números o guion (entre 4 y 20 caracteres).");
  });

  it("sanitizes email, phone, numbers, and whitespace", () => {
    const cleaned = cleanRegistrationValues(REGISTRATION_FORM_CONFIG.fields, validValues);
    expect(cleaned.email).toBe("ana.lopez@correo.com");
    expect(cleaned.nombre).toBe("Ana López");
    expect(cleaned.telefono).toBe("3001234567");
    expect(cleaned.edad).toBe(22);
    expect(cleaned.habeas).toBe(true);
  });
});
