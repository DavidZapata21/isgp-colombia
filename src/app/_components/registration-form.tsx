"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  type FieldValue,
  type FormErrors,
  type FormField,
  type FormValues,
  getDefaultValues,
  getFieldLabelForValue,
  getOptionLabel,
  getOptionValue,
  groupFormFields,
  REGISTRATION_FORM_CONFIG,
} from "@/config/registration-form";
import {
  cleanRegistrationValues,
  generatePreviewCode,
  getInputFields,
  validateRegistration,
} from "@/lib/registration-validation";

type SubmittedPreview = {
  code: string;
  values: FormValues;
};

type ToastState = {
  message: string;
  kind: "default" | "bad";
} | null;

const WIDE_FIELD_TYPES = new Set<FormField["type"]>([
  "textarea",
  "multiselect",
  "checkbox",
  "radio",
  "info",
]);

function CheckIcon() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

type FieldControlProps = {
  field: FormField;
  value: FieldValue;
  error?: string;
  fullWidth?: boolean;
  onChange: (fieldId: string, value: FieldValue) => void;
  registerNode: (fieldId: string, node: HTMLDivElement | null) => void;
};

function FieldControl({
  field,
  value,
  error,
  fullWidth = false,
  onChange,
  registerNode,
}: FieldControlProps) {
  const inputId = `f_${field.id}`;
  const errorId = `${inputId}_e`;

  if (field.type === "info") {
    return (
      <div className="isgp-info isgp-full">
        {field.label ? <h3 className="isgp-h3">{field.label}</h3> : null}
        {field.help ? <p>{field.help}</p> : null}
      </div>
    );
  }

  const isWide = fullWidth || WIDE_FIELD_TYPES.has(field.type);
  const wrapClass = ["isgp-field", isWide ? "isgp-full" : "", error ? "isgp-has-err" : ""]
    .filter(Boolean)
    .join(" ");

  const requiredMark = field.required ? (
    <span className="isgp-req" aria-hidden="true">
      {" "}
      *
    </span>
  ) : null;

  return (
    <div
      className={wrapClass}
      ref={(node) => {
        registerNode(field.id, node);
      }}
    >
      {field.type === "checkbox" ? (
        <label className="isgp-chk" htmlFor={inputId}>
          <input
            id={inputId}
            name={field.id}
            type="checkbox"
            checked={Boolean(value)}
            aria-describedby={error ? errorId : undefined}
            onChange={(event) => onChange(field.id, event.target.checked)}
          />
          <span>
            {field.label}
            {requiredMark}
          </span>
        </label>
      ) : (
        <>
          <label className="isgp-lab" htmlFor={inputId}>
            {field.label}
            {requiredMark}
          </label>

          {field.type === "textarea" ? (
            <textarea
              className="isgp-in"
              id={inputId}
              name={field.id}
              rows={3}
              placeholder={field.placeholder}
              value={typeof value === "string" ? value : ""}
              aria-describedby={error ? errorId : undefined}
              onChange={(event) => onChange(field.id, event.target.value)}
            />
          ) : field.type === "select" ? (
            <select
              className="isgp-in"
              id={inputId}
              name={field.id}
              value={typeof value === "string" ? value : ""}
              aria-describedby={error ? errorId : undefined}
              onChange={(event) => onChange(field.id, event.target.value)}
            >
              <option value="">Selecciona…</option>
              {(field.options ?? []).map((option) => {
                const optionValue = getOptionValue(option);
                return (
                  <option key={optionValue} value={optionValue}>
                    {getOptionLabel(option)}
                  </option>
                );
              })}
            </select>
          ) : (
            <input
              className="isgp-in"
              id={inputId}
              name={field.id}
              type={field.type}
              autoComplete={field.autoComplete}
              placeholder={field.placeholder}
              inputMode={
                field.type === "number" ? "numeric" : field.type === "tel" ? "tel" : undefined
              }
              min={field.min}
              max={field.max}
              value={value === undefined ? "" : String(value)}
              aria-describedby={error ? errorId : undefined}
              onChange={(event) => onChange(field.id, event.target.value)}
            />
          )}
        </>
      )}

      {field.help ? <div className="isgp-hint">{field.help}</div> : null}
      {error ? (
        <div className="isgp-err" id={errorId} role="alert">
          {error}
        </div>
      ) : null}
    </div>
  );
}

export function RegistrationForm() {
  const config = REGISTRATION_FORM_CONFIG;
  const [values, setValues] = useState<FormValues>(() => getDefaultValues(config.fields));
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitted, setSubmitted] = useState<SubmittedPreview | null>(null);
  const [toast, setToast] = useState<ToastState>(null);

  const fieldNodesRef = useRef<Record<string, HTMLDivElement | null>>({});
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((message: string, kind: "default" | "bad" = "default") => {
    setToast({ message, kind });
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 4500);
  }, []);

  const registerNode = useCallback((fieldId: string, node: HTMLDivElement | null) => {
    fieldNodesRef.current[fieldId] = node;
  }, []);

  const handleFieldChange = useCallback((fieldId: string, nextValue: FieldValue) => {
    setValues((prev) => ({ ...prev, [fieldId]: nextValue }));
    setErrors((prev) => {
      if (!prev[fieldId]) return prev;
      const copy = { ...prev };
      delete copy[fieldId];
      return copy;
    });
  }, []);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validateRegistration(config.fields, values);
    setErrors(validationErrors);

    const firstInvalid = getInputFields(config.fields).find((field) => validationErrors[field.id]);

    if (firstInvalid) {
      const container = fieldNodesRef.current[firstInvalid.id];
      if (container) {
        container.scrollIntoView({ behavior: "smooth", block: "center" });
        const focusTarget = container.querySelector<HTMLElement>("input, select, textarea");
        focusTarget?.focus({ preventScroll: true });
      }
      showToast("Revisa los campos marcados en rojo.", "bad");
      return;
    }

    const cleaned = cleanRegistrationValues(config.fields, values);
    setSubmitted({
      code: generatePreviewCode(),
      values: cleaned,
    });
    setValues(getDefaultValues(config.fields));
    setErrors({});
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleReset = () => {
    setSubmitted(null);
    setValues(getDefaultValues(config.fields));
    setErrors({});
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const unitGateField = config.fields.find(
    (field) => field.id === config.unitField && field.type === "select"
  );
  const selectedUnit = unitGateField ? values[unitGateField.id] : undefined;
  const hasSelectedUnit = typeof selectedUnit === "string" && selectedUnit.trim().length > 0;
  const remainingSections = groupFormFields(
    config.fields.filter((field) => !unitGateField || field.id !== unitGateField.id)
  );

  const summaryRows = submitted
    ? (
        [
          ["nombre", "Nombre"],
          ["unidad", "Unidad"],
          ["anio", "Año"],
        ] as const
      )
        .map(([fieldId, fallbackLabel]) => {
          const field = config.fields.find((item) => item.id === fieldId);
          const rawValue = submitted.values[fieldId];
          if (!field || rawValue === undefined) return null;
          return {
            label: field.label || fallbackLabel,
            value: getFieldLabelForValue(field, rawValue),
          };
        })
        .filter((row): row is { label: string; value: string } => row !== null)
    : [];

  return (
    <>
      <div className="isgp-card form">
        <div>
          <div className="isgp-eyebrow">{config.editionName}</div>
          <h1 className="isgp-h1">{config.title}</h1>
          <p className="isgp-muted" style={{ marginTop: "8px" }}>
            {config.description}
          </p>
        </div>

        {submitted ? (
          <div className="isgp-done" style={{ marginTop: "22px" }}>
            <div className="isgp-tick">
              <CheckIcon />
            </div>
            <h2 className="isgp-h2">Registro recibido</h2>
            <p>{config.thanks}</p>
            <div className="isgp-row">
              <span className="isgp-muted isgp-small">Código de referencia</span>
              <span className="isgp-code">{submitted.code}</span>
            </div>
            {summaryRows.length > 0 ? (
              <dl className="isgp-sum">
                {summaryRows.map((row) => (
                  <div key={row.label} style={{ display: "contents" }}>
                    <dt>{row.label}</dt>
                    <dd>{row.value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
            <div className="isgp-banner-note">
              Vista previa sin almacenamiento conectado: los datos aún no se guardan en base de
              datos ni se habilitan pagos todavía.
            </div>
            <div className="isgp-row">
              <button className="isgp-btn primary" type="button" onClick={handleReset}>
                Registrar a otra persona
              </button>
            </div>
          </div>
        ) : (
          <form
            noValidate
            className="isgp-form"
            style={{ marginTop: "22px" }}
            onSubmit={handleSubmit}
          >
            {unitGateField ? (
              <section className="isgp-sec">
                <h2 className="isgp-h2">Tu unidad</h2>
                <div className="isgp-grid">
                  <FieldControl
                    field={unitGateField}
                    value={values[unitGateField.id]}
                    error={errors[unitGateField.id]}
                    fullWidth
                    onChange={handleFieldChange}
                    registerNode={registerNode}
                  />
                </div>
              </section>
            ) : null}

            {!hasSelectedUnit ? (
              <div className="isgp-banner-note ok">
                Elige tu unidad para continuar con el registro.
              </div>
            ) : (
              <>
                {remainingSections.map((section) => (
                  <section key={section.name} className="isgp-sec">
                    {section.name ? <h2 className="isgp-h2">{section.name}</h2> : null}
                    <div className="isgp-grid">
                      {section.items.map((field) => (
                        <FieldControl
                          key={field.id}
                          field={field}
                          value={values[field.id]}
                          error={errors[field.id]}
                          onChange={handleFieldChange}
                          registerNode={registerNode}
                        />
                      ))}
                    </div>
                  </section>
                ))}

                <div className="isgp-submitrow">
                  <button type="submit" className="isgp-btn primary">
                    Enviar registro
                  </button>
                  <span className="isgp-small isgp-muted">Los campos con * son obligatorios.</span>
                </div>
              </>
            )}
          </form>
        )}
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
