import { describe, expect, it } from "bun:test";
import { cloneFormConfig, REGISTRATION_FORM_CONFIG } from "@/config/registration-form";
import { buildFormSteps } from "../form-steps";

describe("buildFormSteps", () => {
  it("splits the registration form into 3 ordered sections", () => {
    const steps = buildFormSteps(REGISTRATION_FORM_CONFIG);
    expect(steps.length).toBe(3);

    expect(steps[0]?.id).toBe("unidad");
    expect(steps[0]?.fields.map((field) => field.id)).toEqual(["unidad"]);

    const step2Ids = steps[1]?.fields.map((field) => field.id) ?? [];
    expect(step2Ids).toContain("intro");
    expect(step2Ids).toContain("nombre");
    expect(step2Ids).toContain("email");
    expect(step2Ids).toContain("indicativo");
    expect(step2Ids).toContain("anio");
    expect(step2Ids).toContain("origen");
    expect(step2Ids).not.toContain("unidad");
    expect(step2Ids).not.toContain("dieta");
    expect(step2Ids).not.toContain("habeas");

    const step3Ids = steps[2]?.fields.map((field) => field.id) ?? [];
    expect(step3Ids).toContain("dieta");
    expect(step3Ids).toContain("salud");
    expect(step3Ids).toContain("emerg_nombre");
    expect(step3Ids).toContain("q_mrvg5n");
    expect(step3Ids).toContain("habeas");
    expect(step3Ids).toContain("imagen");
  });

  it("places authorization questions at the end of step 3 even if defined earlier", () => {
    const custom = cloneFormConfig(REGISTRATION_FORM_CONFIG);
    const authFields = custom.fields.filter((field) => field.section === "Autorizaciones");
    const otherFields = custom.fields.filter((field) => field.section !== "Autorizaciones");
    custom.fields = [...authFields, ...otherFields];

    const steps = buildFormSteps(custom);
    const step3Ids = steps[2]?.fields.map((field) => field.id) ?? [];
    const lastLogisticsIdx = step3Ids.indexOf("emerg_rel");
    const firstAuthIdx = step3Ids.indexOf("q_mrvg5n");
    const habeasIdx = step3Ids.indexOf("habeas");
    const imagenIdx = step3Ids.indexOf("imagen");

    expect(lastLogisticsIdx).toBeGreaterThan(-1);
    expect(firstAuthIdx).toBeGreaterThan(lastLogisticsIdx);
    expect(habeasIdx).toBeGreaterThan(lastLogisticsIdx);
    expect(imagenIdx).toBeGreaterThan(lastLogisticsIdx);
  });
});
