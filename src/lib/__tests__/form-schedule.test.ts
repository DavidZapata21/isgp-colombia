import { describe, expect, it } from "bun:test";
import { cloneFormConfig, REGISTRATION_FORM_CONFIG } from "@/config/registration-form";
import { areAllUnitsClosed, getFormCloseReason, isUnitClosed } from "../form-schedule";

describe("form-schedule", () => {
  it("handles per-unit closing dates in Colombia timezone (-05:00)", () => {
    const config = cloneFormConfig(REGISTRATION_FORM_CONFIG);
    config.units["Unidad Cauca"] = { close: "2026-12-10", closed: false };

    const beforeClose = new Date("2026-12-10T23:59:58-05:00").getTime();
    const afterClose = new Date("2026-12-11T00:00:00-05:00").getTime();

    expect(isUnitClosed(config, "Unidad Cauca", beforeClose)).toBe(false);
    expect(isUnitClosed(config, "Unidad Cauca", afterClose)).toBe(true);
    expect(isUnitClosed(config, "Unidad Riohacha", afterClose)).toBe(false);
  });

  it("reports manual, automatic, and all-units close reasons", () => {
    const manual = cloneFormConfig(REGISTRATION_FORM_CONFIG);
    manual.open = false;
    expect(getFormCloseReason(manual)).toBe("manual");

    const auto = cloneFormConfig(REGISTRATION_FORM_CONFIG);
    auto.autoClose = true;
    auto.autoCloseAt = "2026-12-15T18:00";
    expect(getFormCloseReason(auto, new Date("2026-12-15T17:59:00-05:00").getTime())).toBeNull();
    expect(getFormCloseReason(auto, new Date("2026-12-15T18:01:00-05:00").getTime())).toBe("auto");

    const allClosed = cloneFormConfig(REGISTRATION_FORM_CONFIG);
    allClosed.units = {
      "Unidad Córdoba Sucre": { closed: true },
      "Unidad Bolívar - Atlántico": { closed: true },
      "Unidad Riohacha": { closed: true },
      "Unidad Cauca": { closed: true },
    };
    expect(areAllUnitsClosed(allClosed)).toBe(true);
    expect(getFormCloseReason(allClosed)).toBe("all-units");
  });
});
