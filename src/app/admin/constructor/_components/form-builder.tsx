"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { RegistrationForm } from "@/app/_components/registration-form";
import {
  type BrandPalette,
  cloneFormConfig,
  DEFAULT_BANNER_SRC,
  FIELD_TYPE_NAMES,
  type FormConfig,
  type FormField,
  getOptionLabel,
  getOptionValue,
  PALETTES,
  REGISTRATION_FORM_CONFIG,
  type UnitRule,
} from "@/config/registration-form";
import {
  type DuplicateReason,
  parseQuestionsJson,
  type QuestionsDiffResult,
  verifyNewQuestions,
} from "@/lib/form-questions-json";
import {
  formatLongDateTime,
  getFormCloseReason,
  getUnitField,
  getUnitRule,
  isUnitClosed,
} from "@/lib/form-schedule";
import {
  applyBrandToDocument,
  extractPaletteFromImage,
  readBannerImageAsDataUrl,
} from "@/lib/form-theme";
import { getInputFields } from "@/lib/registration-validation";

function getTodayEndLocal(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}T23:59`;
}

function gradientFor(palette: BrandPalette): string {
  return `linear-gradient(100deg, ${palette.l}, ${palette.a})`;
}

function duplicateReasonLabel(reason: DuplicateReason, existingId: string): string {
  if (reason === "id") return `ID repetido (${existingId})`;
  if (reason === "label") return `Pregunta repetida (igual a ${existingId})`;
  if (reason === "batch-id") return `ID repetido en el JSON (${existingId})`;
  return `Pregunta repetida en el JSON (igual a ${existingId})`;
}

type FormBuilderProps = {
  initialConfig?: FormConfig;
};

export function FormBuilder({ initialConfig }: FormBuilderProps) {
  const [draft, setDraft] = useState<FormConfig>(() =>
    cloneFormConfig(initialConfig ?? REGISTRATION_FORM_CONFIG)
  );
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [armedReset, setArmedReset] = useState(false);
  const [armedClearQuestions, setArmedClearQuestions] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [readingImage, setReadingImage] = useState(false);
  const [extractingPalette, setExtractingPalette] = useState(false);
  const [readingQuestionsFile, setReadingQuestionsFile] = useState(false);
  const [questionsFileName, setQuestionsFileName] = useState<string | null>(null);
  const [uploadedFields, setUploadedFields] = useState<FormField[] | null>(null);
  const [questionsError, setQuestionsError] = useState<string | null>(null);
  const [verification, setVerification] = useState<
    (QuestionsDiffResult & { applied: boolean }) | null
  >(null);
  const [toast, setToast] = useState<{
    message: string;
    kind: "default" | "bad";
  } | null>(null);

  const bannerInputRef = useRef<HTMLInputElement | null>(null);
  const questionsFileInputRef = useRef<HTMLInputElement | null>(null);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearQuestionsTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
      if (clearQuestionsTimerRef.current) clearTimeout(clearQuestionsTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    applyBrandToDocument(draft);
  }, [draft]);

  const showToast = useCallback((message: string, kind: "default" | "bad" = "default") => {
    setToast({ message, kind });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 4500);
  }, []);

  const updateDraft = useCallback((updater: (current: FormConfig) => FormConfig) => {
    setDraft((current) => updater(current));
    setDirty(true);
  }, []);

  const handleDownloadCurrentQuestions = () => {
    const content = JSON.stringify(draft.fields, null, 2);
    const blob = new Blob([content], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "preguntas-isgp.json";
    anchor.click();
    URL.revokeObjectURL(url);
    showToast("Archivo preguntas-isgp.json descargado.");
  };

  const handleQuestionsFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const isJson = file.name.toLowerCase().endsWith(".json") || file.type === "application/json";
    if (!isJson) {
      const msg = "Selecciona un archivo con extensión .json.";
      setQuestionsError(msg);
      setQuestionsFileName(null);
      setUploadedFields(null);
      setVerification(null);
      showToast(msg, "bad");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      const msg = "El archivo JSON pesa más de 5 MB.";
      setQuestionsError(msg);
      setQuestionsFileName(null);
      setUploadedFields(null);
      setVerification(null);
      showToast(msg, "bad");
      return;
    }

    setReadingQuestionsFile(true);
    try {
      const text = await file.text();
      const result = parseQuestionsJson(text, { allowDuplicates: true });
      if (!result.ok) {
        setQuestionsError(result.error);
        setQuestionsFileName(file.name);
        setUploadedFields(null);
        setVerification(null);
        showToast(result.error, "bad");
        return;
      }

      const diff = verifyNewQuestions(draft.fields, result.fields);
      setQuestionsError(null);
      setQuestionsFileName(file.name);
      setUploadedFields(result.fields);
      setVerification({ ...diff, applied: false });
      showToast(
        `Archivo verificado: ${diff.added.length} pregunta(s) nueva(s) y ${diff.skipped.length} repetida(s).`
      );
    } catch {
      const msg = "No se pudo leer el archivo JSON.";
      setQuestionsError(msg);
      setQuestionsFileName(null);
      setUploadedFields(null);
      setVerification(null);
      showToast(msg, "bad");
    } finally {
      setReadingQuestionsFile(false);
    }
  };

  const handleClearQuestionsFile = () => {
    setQuestionsFileName(null);
    setUploadedFields(null);
    setQuestionsError(null);
    setVerification(null);
  };

  const handleClearExistingQuestions = () => {
    if (draft.fields.length === 0) return;

    if (!armedClearQuestions) {
      setArmedClearQuestions(true);
      if (clearQuestionsTimerRef.current) clearTimeout(clearQuestionsTimerRef.current);
      clearQuestionsTimerRef.current = setTimeout(() => {
        setArmedClearQuestions(false);
      }, 4000);
      return;
    }

    setArmedClearQuestions(false);
    if (clearQuestionsTimerRef.current) clearTimeout(clearQuestionsTimerRef.current);

    updateDraft((current) => ({
      ...current,
      fields: [],
    }));

    if (uploadedFields) {
      const diff = verifyNewQuestions([], uploadedFields);
      setVerification({ ...diff, applied: false });
      showToast(
        `Preguntas existentes eliminadas. Ya puedes cargar las ${diff.added.length} pregunta(s) del archivo.`
      );
    } else {
      setVerification(null);
      showToast("Preguntas existentes eliminadas. Sube un archivo JSON para agregar nuevas.");
    }
  };

  const handleApplyVerifiedQuestions = () => {
    if (!verification) return;

    if (verification.added.length === 0) {
      showToast("Todas las preguntas del archivo ya existen; no se agregó ninguna.", "bad");
      return;
    }

    const addedCount = verification.added.length;
    const skippedCount = verification.skipped.length;

    updateDraft((current) => ({
      ...current,
      fields: [...current.fields, ...verification.added],
    }));
    setVerification((prev) => (prev ? { ...prev, applied: true } : null));

    showToast(
      skippedCount > 0
        ? `Se agregaron ${addedCount} pregunta(s) nueva(s) y se omitieron ${skippedCount} repetida(s). Pulsa Guardar cambios.`
        : `Se agregaron ${addedCount} pregunta(s) nueva(s). Pulsa Guardar cambios.`
    );
  };

  const handleBannerUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) {
      showToast("Usa una imagen PNG, JPG, WebP o GIF.", "bad");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      showToast("La imagen pesa más de 10 MB. Reduce su tamaño.", "bad");
      return;
    }

    setReadingImage(true);
    try {
      const dataUrl = await readBannerImageAsDataUrl(file);
      updateDraft((current) => ({ ...current, banner: dataUrl }));
      showToast("Foto de portada actualizada. Pulsa Guardar cambios.");
    } catch {
      showToast("No se pudo cargar la imagen seleccionada.", "bad");
    } finally {
      setReadingImage(false);
    }
  };

  const handleExtractPalette = async () => {
    const source = draft.banner || "/images/logo.png";
    setExtractingPalette(true);
    try {
      const extracted = await extractPaletteFromImage(source);
      if (!extracted) {
        showToast("La imagen casi no tiene color. Elige una paleta de la lista.", "bad");
        return;
      }
      updateDraft((current) => ({
        ...current,
        brand: "custom",
        custom: extracted,
      }));
      showToast("Colores tomados de la portada.");
    } catch {
      showToast("No se pudo leer la imagen. Elige una paleta de la lista.", "bad");
    } finally {
      setExtractingPalette(false);
    }
  };

  const updateUnitRule = (unitValue: string, patch: Partial<UnitRule>) => {
    updateDraft((current) => ({
      ...current,
      units: {
        ...current.units,
        [unitValue]: {
          ...current.units[unitValue],
          ...patch,
        },
      },
    }));
  };

  const handleRestoreTemplate = async () => {
    if (!armedReset) {
      setArmedReset(true);
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
      resetTimerRef.current = setTimeout(() => {
        setArmedReset(false);
      }, 4000);
      return;
    }

    setArmedReset(false);
    if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    setArmedClearQuestions(false);
    if (clearQuestionsTimerRef.current) clearTimeout(clearQuestionsTimerRef.current);

    setSaving(true);
    try {
      const response = await fetch("/api/form-config", { method: "DELETE" });
      const payload = (await response.json()) as { config?: FormConfig };
      const fresh = cloneFormConfig(payload.config ?? REGISTRATION_FORM_CONFIG);
      setDraft(fresh);
      setQuestionsFileName(null);
      setUploadedFields(null);
      setQuestionsError(null);
      setVerification(null);
      setDirty(false);
      showToast("Plantilla ISGP restaurada en el servidor.");
    } catch {
      showToast("No se pudo restaurar la plantilla en el servidor.", "bad");
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const response = await fetch("/api/form-config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      if (!response.ok) {
        showToast("No se pudo guardar la configuración en el servidor.", "bad");
        return;
      }
      const payload = (await response.json()) as { config?: FormConfig };
      if (payload.config) {
        setDraft(cloneFormConfig(payload.config));
      }
      setDirty(false);
      showToast("Cambios guardados en el servidor. Ya se reflejan en el formulario.");
    } catch {
      showToast("Error de conexión al guardar la configuración.", "bad");
    } finally {
      setSaving(false);
    }
  };

  const inputQuestionCount = getInputFields(draft.fields).length;
  const choiceFields = draft.fields.filter(
    (field) => field.type === "select" || field.type === "radio"
  );
  const unitField = getUnitField(draft);
  const closeReason = getFormCloseReason(draft);

  const statusText = saving
    ? "Guardando en servidor…"
    : dirty
      ? "Cambios sin guardar"
      : "Guardado en servidor (data/form-config.json)";

  return (
    <>
      <div className="isgp-stack">
        <div className="isgp-row">
          <div>
            <div className="isgp-eyebrow">
              {`${draft.editionName || "Seminario"} - Constructor`}
            </div>
            <h1 className="isgp-h1">Constructor del formulario</h1>
            <p className="isgp-muted" style={{ marginTop: "6px" }}>
              Edita portada, colores, cierre automático, fechas por unidad y carga el listado
              completo de preguntas en bloque.
            </p>
          </div>
          <span className="isgp-sp" />
          <button
            type="button"
            className="isgp-btn"
            onClick={() => {
              setPreviewMode((prev) => !prev);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          >
            {previewMode ? "Volver al constructor" : "Ver vista previa"}
          </button>
        </div>

        <div className="isgp-banner-note ok">
          Almacenamiento activo en servidor (<code>data/form-config.json</code>): los cambios que
          guardes aquí aplican globalmente para todos los participantes del formulario.
        </div>

        {previewMode ? (
          <RegistrationForm configOverride={draft} preview />
        ) : (
          <>
            {/* Estado y cierre automático del formulario */}
            <section className="isgp-card isgp-stack">
              <div className="isgp-row">
                <h2 className="isgp-h2">Estado y cierre del formulario</h2>
                <span className="isgp-sp" />
                {closeReason === "manual" ? (
                  <span className="isgp-pill bad">Cerrado manualmente</span>
                ) : closeReason === "auto" ? (
                  <span className="isgp-pill bad">Cerrado automáticamente</span>
                ) : closeReason === "all-units" ? (
                  <span className="isgp-pill bad">Todas las unidades cerradas</span>
                ) : (
                  <span className="isgp-pill ok">Abierto para registros</span>
                )}
              </div>

              <div className="isgp-row">
                <button
                  type="button"
                  className={draft.open ? "isgp-btn danger" : "isgp-btn primary"}
                  onClick={() =>
                    updateDraft((current) => ({
                      ...current,
                      open: !current.open,
                    }))
                  }
                >
                  {draft.open ? "Cerrar formulario ahora" : "Reabrir formulario"}
                </button>

                <button
                  type="button"
                  className={draft.autoClose ? "isgp-btn primary" : "isgp-btn"}
                  aria-pressed={draft.autoClose}
                  onClick={() =>
                    updateDraft((current) => ({
                      ...current,
                      autoClose: !current.autoClose,
                      autoCloseAt:
                        !current.autoClose && !current.autoCloseAt
                          ? getTodayEndLocal()
                          : current.autoCloseAt,
                    }))
                  }
                >
                  {draft.autoClose ? "Cierre automático activado" : "Activar cierre automático"}
                </button>
              </div>

              {draft.autoClose ? (
                <div className="isgp-grid">
                  <div>
                    <label className="isgp-lab" htmlFor="cfg_autoclose_at">
                      Fecha y hora de cierre automático (hora Colombia)
                    </label>
                    <input
                      id="cfg_autoclose_at"
                      type="datetime-local"
                      className="isgp-in"
                      value={draft.autoCloseAt}
                      onChange={(event) => {
                        const value = event.target.value;
                        updateDraft((current) => ({
                          ...current,
                          autoCloseAt: value,
                        }));
                      }}
                    />
                  </div>
                  <div
                    className="isgp-muted isgp-small"
                    style={{ alignSelf: "end", paddingBottom: "8px" }}
                  >
                    {draft.autoCloseAt
                      ? `El formulario se cerrará automáticamente el ${formatLongDateTime(draft.autoCloseAt)}.`
                      : "Elige la fecha y hora exacta en que se cerrará automáticamente el formulario."}
                  </div>
                </div>
              ) : (
                <p className="isgp-muted isgp-small">
                  Activa el cierre automático para programar una fecha y hora de cierre general, o
                  usa el botón de cierre inmediato cuando lo necesites.
                </p>
              )}
            </section>

            {/* Diseño, textos, portada y colores */}
            <section className="isgp-card isgp-stack">
              <h2 className="isgp-h2">Diseño, portada y colores</h2>
              <div className="isgp-grid">
                <div>
                  <label className="isgp-lab" htmlFor="cfg_edition">
                    Nombre de la edición
                  </label>
                  <input
                    id="cfg_edition"
                    type="text"
                    className="isgp-in"
                    value={draft.editionName}
                    onChange={(event) => {
                      const value = event.target.value;
                      updateDraft((current) => ({
                        ...current,
                        editionName: value,
                      }));
                    }}
                  />
                </div>
                <div>
                  <label className="isgp-lab" htmlFor="cfg_title">
                    Nombre del formulario
                  </label>
                  <input
                    id="cfg_title"
                    type="text"
                    className="isgp-in"
                    value={draft.title}
                    onChange={(event) => {
                      const value = event.target.value;
                      updateDraft((current) => ({
                        ...current,
                        title: value,
                      }));
                    }}
                  />
                </div>
                <div className="isgp-full">
                  <label className="isgp-lab" htmlFor="cfg_desc">
                    Descripción
                  </label>
                  <textarea
                    id="cfg_desc"
                    className="isgp-in"
                    rows={2}
                    value={draft.description}
                    onChange={(event) => {
                      const value = event.target.value;
                      updateDraft((current) => ({
                        ...current,
                        description: value,
                      }));
                    }}
                  />
                </div>
                <div className="isgp-full">
                  <label className="isgp-lab" htmlFor="cfg_thanks">
                    Mensaje al terminar el registro
                  </label>
                  <textarea
                    id="cfg_thanks"
                    className="isgp-in"
                    rows={2}
                    value={draft.thanks}
                    onChange={(event) => {
                      const value = event.target.value;
                      updateDraft((current) => ({
                        ...current,
                        thanks: value,
                      }));
                    }}
                  />
                </div>

                <div className="isgp-full">
                  <span className="isgp-lab">Imagen de portada</span>
                  <div className="isgp-thumb">
                    {draft.banner ? (
                      <Image
                        src={draft.banner}
                        alt="Portada actual"
                        width={190}
                        height={64}
                        unoptimized
                      />
                    ) : (
                      <span className="isgp-small isgp-muted">Sin imagen de portada</span>
                    )}
                    <input
                      ref={bannerInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      hidden
                      onChange={handleBannerUpload}
                    />
                    <button
                      type="button"
                      className="isgp-btn sm primary"
                      disabled={readingImage}
                      onClick={() => bannerInputRef.current?.click()}
                    >
                      {readingImage
                        ? "Procesando…"
                        : draft.banner
                          ? "Cambiar portada"
                          : "Subir portada"}
                    </button>
                    {draft.banner !== DEFAULT_BANNER_SRC ? (
                      <button
                        type="button"
                        className="isgp-btn sm"
                        onClick={() =>
                          updateDraft((current) => ({
                            ...current,
                            banner: DEFAULT_BANNER_SRC,
                          }))
                        }
                      >
                        Restaurar portada original
                      </button>
                    ) : null}
                    {draft.banner ? (
                      <button
                        type="button"
                        className="isgp-btn sm danger"
                        onClick={() =>
                          updateDraft((current) => ({
                            ...current,
                            banner: null,
                          }))
                        }
                      >
                        Quitar
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="isgp-full isgp-stack" style={{ gap: "10px" }}>
                  <span className="isgp-lab" style={{ margin: 0 }}>
                    Colores del formulario
                  </span>
                  <div
                    className="isgp-swatches"
                    role="radiogroup"
                    aria-label="Colores del formulario"
                  >
                    {Object.entries(PALETTES).map(([key, palette]) => (
                      <label key={key} className="isgp-sw">
                        <input
                          type="radio"
                          name="brand"
                          value={key}
                          checked={draft.brand === key}
                          onChange={() =>
                            updateDraft((current) => ({
                              ...current,
                              brand: key,
                            }))
                          }
                        />
                        <i style={{ background: gradientFor(palette) }} />
                        <span>{palette.n}</span>
                      </label>
                    ))}
                    {draft.custom ? (
                      <label className="isgp-sw">
                        <input
                          type="radio"
                          name="brand"
                          value="custom"
                          checked={draft.brand === "custom"}
                          onChange={() =>
                            updateDraft((current) => ({
                              ...current,
                              brand: "custom",
                            }))
                          }
                        />
                        <i style={{ background: gradientFor(draft.custom) }} />
                        <span>Desde la imagen</span>
                      </label>
                    ) : null}
                  </div>

                  <div className="isgp-row">
                    <button
                      type="button"
                      className="isgp-btn sm"
                      disabled={extractingPalette}
                      onClick={handleExtractPalette}
                    >
                      {extractingPalette ? "Leyendo colores…" : "Tomar colores de la portada"}
                    </button>
                    <span className="isgp-small isgp-muted">
                      Usa la imagen de portada (o el logo si no hay portada) para generar un color
                      principal y secundario.
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* Fechas de cierre por unidad */}
            <section className="isgp-card isgp-stack">
              <h2 className="isgp-h2">Fechas de cierre por unidad</h2>
              <p className="isgp-muted isgp-small">
                Cada unidad cierra al terminar el día que elijas (hora de Colombia). Quien elija una
                unidad cerrada no podrá registrarse y verá el correo al que debe escribir para
                solicitar su inscripción.
              </p>

              <div className="isgp-grid">
                <div>
                  <label className="isgp-lab" htmlFor="cfg_unit_field">
                    Pregunta que define la unidad
                  </label>
                  <select
                    id="cfg_unit_field"
                    className="isgp-in"
                    value={draft.unitField}
                    onChange={(event) => {
                      const value = event.target.value;
                      updateDraft((current) => ({
                        ...current,
                        unitField: value,
                      }));
                    }}
                  >
                    <option value="">Sin cierre por unidad</option>
                    {choiceFields.map((field) => (
                      <option key={field.id} value={field.id}>
                        {field.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="isgp-lab" htmlFor="cfg_contact_email">
                    Correo general para solicitudes
                  </label>
                  <input
                    id="cfg_contact_email"
                    type="email"
                    className="isgp-in"
                    placeholder="coordinacion@correo.com"
                    value={draft.contactEmail}
                    onChange={(event) => {
                      const value = event.target.value;
                      updateDraft((current) => ({
                        ...current,
                        contactEmail: value,
                      }));
                    }}
                  />
                </div>
              </div>

              {unitField ? (
                <div className="isgp-scroll">
                  <table className="isgp-table isgp-ut">
                    <thead>
                      <tr>
                        <th>Unidad</th>
                        <th>Cierra el</th>
                        <th>Correo para solicitudes</th>
                        <th className="c">Cerrar ya</th>
                        <th>Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(unitField.options ?? []).map((option) => {
                        const unitValue = getOptionValue(option);
                        const unitLabel = getOptionLabel(option);
                        const rule = getUnitRule(draft, unitValue);
                        const closed = isUnitClosed(draft, unitValue);
                        return (
                          <tr key={unitValue}>
                            <td>
                              <b>{unitLabel}</b>
                            </td>
                            <td>
                              <input
                                type="date"
                                className="isgp-in"
                                aria-label={`Fecha de cierre de ${unitLabel}`}
                                value={rule.close ?? ""}
                                onChange={(event) =>
                                  updateUnitRule(unitValue, {
                                    close: event.target.value,
                                  })
                                }
                              />
                            </td>
                            <td>
                              <input
                                type="email"
                                className="isgp-in"
                                placeholder="Correo de la unidad"
                                aria-label={`Correo para solicitudes de ${unitLabel}`}
                                value={rule.email ?? ""}
                                onChange={(event) =>
                                  updateUnitRule(unitValue, {
                                    email: event.target.value,
                                  })
                                }
                              />
                            </td>
                            <td className="c">
                              <input
                                type="checkbox"
                                aria-label={`Cerrar ahora ${unitLabel}`}
                                checked={Boolean(rule.closed)}
                                onChange={(event) =>
                                  updateUnitRule(unitValue, {
                                    closed: event.target.checked,
                                  })
                                }
                              />
                            </td>
                            <td>
                              <span className={`isgp-pill ${closed ? "bad" : "ok"}`}>
                                {closed ? "Cerrada" : "Abierta"}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </section>

            {/* Carga en bloque de preguntas (sin edición individual) */}
            <section className="isgp-card isgp-stack">
              <div className="isgp-row">
                <h2 className="isgp-h2">{`Preguntas (${inputQuestionCount})`}</h2>
                <span className="isgp-sp" />
                <div className="isgp-row" style={{ gap: "8px" }}>
                  <button
                    type="button"
                    className={`isgp-btn sm danger${armedClearQuestions ? " arm" : ""}`}
                    disabled={draft.fields.length === 0}
                    onClick={handleClearExistingQuestions}
                  >
                    {armedClearQuestions
                      ? "¿Seguro? Se eliminan todas"
                      : "Eliminar preguntas existentes"}
                  </button>
                  <button
                    type="button"
                    className={`isgp-btn sm danger${armedReset ? " arm" : ""}`}
                    onClick={handleRestoreTemplate}
                  >
                    {armedReset ? "¿Seguro? Se pierden tus cambios" : "Restaurar plantilla ISGP"}
                  </button>
                </div>
              </div>

              <p className="isgp-muted isgp-small">
                La edición manual de preguntas está deshabilitada. Sube un archivo en formato{" "}
                <code>.json</code> para <b>verificar</b> las preguntas y cargar únicamente las que
                sean nuevas (las repetidas por ID o texto se omiten automáticamente).
              </p>

              <div className={questionsError ? "isgp-has-err" : ""}>
                <input
                  ref={questionsFileInputRef}
                  id="cfg_questions_file"
                  type="file"
                  accept=".json,application/json"
                  aria-label="Cargar archivo de preguntas JSON"
                  hidden
                  onChange={handleQuestionsFileUpload}
                />

                <div className="isgp-row">
                  <button
                    type="button"
                    className="isgp-btn primary"
                    disabled={readingQuestionsFile}
                    onClick={() => questionsFileInputRef.current?.click()}
                  >
                    {readingQuestionsFile ? "Leyendo archivo…" : "Subir archivo JSON"}
                  </button>

                  {verification && verification.added.length > 0 && !verification.applied ? (
                    <button
                      type="button"
                      className="isgp-btn primary"
                      onClick={handleApplyVerifiedQuestions}
                    >
                      {`Cargar solo nuevas (${verification.added.length})`}
                    </button>
                  ) : null}

                  <button
                    type="button"
                    className="isgp-btn"
                    onClick={handleDownloadCurrentQuestions}
                  >
                    Descargar JSON actual
                  </button>

                  {questionsFileName ? (
                    <button
                      type="button"
                      className="isgp-btn sm danger"
                      onClick={handleClearQuestionsFile}
                    >
                      Quitar archivo
                    </button>
                  ) : null}
                </div>

                {questionsFileName ? (
                  <div className="isgp-hint">
                    Archivo seleccionado: <code>{questionsFileName}</code>
                  </div>
                ) : (
                  <div className="isgp-hint">
                    Acepta un archivo <code>.json</code> con un arreglo de campos o un objeto con{" "}
                    <code>&quot;preguntas&quot;</code> o <code>&quot;fields&quot;</code> (máximo 5
                    MB).
                  </div>
                )}

                {questionsError ? (
                  <div className="isgp-err" id="cfg_questions_file_e" role="alert">
                    {questionsError}
                  </div>
                ) : null}
              </div>

              {verification ? (
                <div className="isgp-stack" style={{ gap: "10px" }}>
                  <div className={`isgp-banner-note ${verification.added.length > 0 ? "ok" : ""}`}>
                    <div className="isgp-row" style={{ gap: "8px" }}>
                      <b>
                        {verification.applied
                          ? "Carga completada:"
                          : "Resultado de la verificación:"}
                      </b>
                      <span className="isgp-pill ok">{`${verification.added.length} nueva(s)`}</span>
                      <span className="isgp-pill warn">
                        {`${verification.skipped.length} repetida(s) omitida(s)`}
                      </span>
                    </div>
                  </div>

                  <div className="isgp-scroll">
                    <table className="isgp-table">
                      <thead>
                        <tr>
                          <th>Estado</th>
                          <th>ID</th>
                          <th>Pregunta</th>
                          <th>Detalle</th>
                        </tr>
                      </thead>
                      <tbody>
                        {verification.added.map((field) => (
                          <tr key={`new-${field.id}`}>
                            <td>
                              <span className="isgp-pill ok">
                                {verification.applied ? "Agregada" : "Nueva"}
                              </span>
                            </td>
                            <td>
                              <code>{field.id}</code>
                            </td>
                            <td style={{ whiteSpace: "normal", minWidth: "220px" }}>
                              {field.label || "(sin texto)"}
                            </td>
                            <td>Se puede agregar</td>
                          </tr>
                        ))}
                        {verification.skipped.map((item) => (
                          <tr key={item.key}>
                            <td>
                              <span className="isgp-pill warn">Omitida</span>
                            </td>
                            <td>
                              <code>{item.field.id}</code>
                            </td>
                            <td style={{ whiteSpace: "normal", minWidth: "220px" }}>
                              {item.field.label || "(sin texto)"}
                            </td>
                            <td>{duplicateReasonLabel(item.reason, item.existingId)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : null}

              {draft.fields.length === 0 ? (
                <div className="isgp-empty">
                  No hay preguntas cargadas actualmente. Sube un archivo <code>.json</code> para
                  agregar preguntas nuevas o pulsa <b>Restaurar plantilla ISGP</b>.
                </div>
              ) : (
                <div className="isgp-scroll">
                  <table className="isgp-table">
                    <thead>
                      <tr>
                        <th className="c">#</th>
                        <th>Sección</th>
                        <th>ID</th>
                        <th>Tipo</th>
                        <th>Pregunta</th>
                        <th className="c">Obligatoria</th>
                      </tr>
                    </thead>
                    <tbody>
                      {draft.fields.map((field, index) => (
                        <tr key={field.id}>
                          <td className="c">{index + 1}</td>
                          <td>{field.section || "—"}</td>
                          <td>
                            <code>{field.id}</code>
                          </td>
                          <td>
                            <span className="isgp-pill">{FIELD_TYPE_NAMES[field.type]}</span>
                          </td>
                          <td style={{ whiteSpace: "normal", minWidth: "240px" }}>
                            {field.label || "(sin texto)"}
                          </td>
                          <td className="c">
                            {field.type === "info" ? "—" : field.required ? "Sí" : "No"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </div>

      <div className="isgp-savebar">
        <div className="isgp-in-bar">
          <button
            type="button"
            className="isgp-btn primary"
            disabled={!dirty || saving}
            onClick={handleSave}
          >
            {saving ? "Guardando…" : "Guardar cambios"}
          </button>
          <span className="isgp-small isgp-muted">{statusText}</span>
          <span className="isgp-sp" />
          <button
            type="button"
            className="isgp-btn"
            onClick={() => {
              setPreviewMode((prev) => !prev);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          >
            {previewMode ? "Volver al constructor" : "Ver vista previa"}
          </button>
          <Link href="/" className="isgp-btn">
            Abrir formulario
          </Link>
        </div>
      </div>

      <div
        className={`isgp-toast${toast ? ` show${toast.kind === "bad" ? " bad" : ""}` : ""}`}
        role="status"
      >
        {toast?.message ?? ""}
      </div>
    </>
  );
}
