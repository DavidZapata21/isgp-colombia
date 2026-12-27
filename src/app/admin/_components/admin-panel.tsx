"use client";

import Link from "next/link";
import { useEffect } from "react";
import {
  type FormConfig,
  getFieldLabelForValue,
  getUnitOptions,
  REGISTRATION_FORM_CONFIG,
} from "@/config/registration-form";
import { formatLongDate, getFormCloseReason, getUnitRule, isUnitClosed } from "@/lib/form-schedule";
import { applyBrandToDocument } from "@/lib/form-theme";
import { getInputFields } from "@/lib/registration-validation";
import type { RegistrationEntry } from "@/lib/server-storage";

type AdminModule = {
  title: string;
  description: string;
  status: string;
  href?: string;
  actionLabel?: string;
};

type AdminPanelProps = {
  initialConfig?: FormConfig;
  initialEntries?: RegistrationEntry[];
};

const ADMIN_MODULES: readonly AdminModule[] = [
  {
    title: "Constructor del formulario",
    description:
      "Edita portada, colores, cierre automático, fechas por unidad y carga preguntas en bloque (JSON).",
    status: "Disponible",
    href: "/admin/constructor",
    actionLabel: "Abrir constructor",
  },
  {
    title: "Panel de resultados",
    description:
      "Visualiza gráficos por unidad, año y participación, línea de tiempo y tablas cruzadas en tiempo real.",
    status: "Próximamente",
  },
  {
    title: "Datos registrados y pagos",
    description:
      "Consulta inscripciones, revisa comprobantes JPG o PDF, verifica abonos y exporta a Excel o CSV.",
    status: "Próximamente",
  },
  {
    title: "Consignaciones grupales",
    description:
      "Registra consignaciones que cubren a varios participantes y distribuye los saldos entre registros.",
    status: "Próximamente",
  },
];

function formatDateTime(ts: number): string {
  try {
    return new Date(ts).toLocaleString("es-CO", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "America/Bogota",
    });
  } catch {
    return "";
  }
}

function bogotaDayKey(ts: number): string {
  try {
    return new Date(ts).toLocaleDateString("en-CA", {
      timeZone: "America/Bogota",
    });
  } catch {
    return "";
  }
}

export function AdminPanel({ initialConfig, initialEntries = [] }: AdminPanelProps) {
  const config = initialConfig ?? REGISTRATION_FORM_CONFIG;

  useEffect(() => {
    applyBrandToDocument(config);
  }, [config]);

  const units = getUnitOptions(config);
  const questionCount = getInputFields(config.fields).length;
  const closeReason = getFormCloseReason(config);

  const todayKey = bogotaDayKey(Date.now());
  const registeredToday = initialEntries.filter(
    (entry) => bogotaDayKey(entry.createdAt) === todayKey
  ).length;

  const unitCounts = new Map<string, number>();
  for (const entry of initialEntries) {
    const unitValue = entry.answers[config.unitField];
    if (typeof unitValue === "string" && unitValue) {
      unitCounts.set(unitValue, (unitCounts.get(unitValue) ?? 0) + 1);
    }
  }

  const unitField = config.fields.find((field) => field.id === config.unitField);
  const yearField = config.fields.find((field) => field.id === "anio");

  const kpis = [
    { value: initialEntries.length, label: "Registros" },
    { value: registeredToday, label: "Registrados hoy" },
    { value: 0, label: "Comprobantes por revisar" },
    { value: 0, label: "Pagos completos" },
    { value: units.length, label: "Unidades activas" },
    { value: questionCount, label: "Preguntas activas" },
  ];

  return (
    <div className="isgp-stack">
      <div className="isgp-row">
        <div>
          <div className="isgp-eyebrow">
            {`${config.editionName || "Seminario"} - Administración`}
          </div>
          <h1 className="isgp-h1">Panel administrativo</h1>
          <p className="isgp-muted" style={{ marginTop: "6px" }}>
            Gestiona inscripciones, unidades, configuración del formulario y revisión de pagos.
          </p>
        </div>
        <span className="isgp-sp" />
        <div className="isgp-row">
          <span className={`isgp-pill ${closeReason ? "bad" : "ok"}`}>
            {closeReason ? "Formulario cerrado" : "Formulario abierto"}
          </span>
          <Link href="/admin/constructor" className="isgp-btn primary">
            Abrir constructor
          </Link>
          <Link href="/" className="isgp-btn">
            Ver formulario público
          </Link>
        </div>
      </div>

      <div className="isgp-banner-note ok">
        Almacenamiento JSON activo en el servidor (<code>data/</code>): los registros enviados y la
        configuración del constructor se guardan automáticamente en disco.
      </div>

      <section aria-label="Resumen general">
        <div className="isgp-kpis">
          {kpis.map((item) => (
            <div key={item.label} className="isgp-kpi">
              <b>{item.value}</b>
              <span>{item.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="isgp-card isgp-stack">
        <div className="isgp-row">
          <h2 className="isgp-h2">Estado por unidad</h2>
          <span className="isgp-sp" />
          <span className="isgp-pill">{units.length} unidades configuradas</span>
        </div>
        <div className="isgp-scroll">
          <table className="isgp-table">
            <thead>
              <tr>
                <th>Unidad</th>
                <th>Cierre</th>
                <th>Estado</th>
                <th className="c">Inscritos</th>
                <th className="c">Por revisar</th>
                <th className="c">Completos</th>
              </tr>
            </thead>
            <tbody>
              {units.map((unit) => {
                const rule = getUnitRule(config, unit.value);
                const closed = isUnitClosed(config, unit.value);
                const count = unitCounts.get(unit.value) ?? 0;
                return (
                  <tr key={unit.value}>
                    <td>
                      <b>{unit.label}</b>
                    </td>
                    <td>{rule.close ? formatLongDate(rule.close) : "Sin fecha"}</td>
                    <td>
                      <span className={`isgp-pill ${closed ? "bad" : "ok"}`}>
                        {closed ? "Cerrada" : "Abierta"}
                      </span>
                    </td>
                    <td className="c">{count}</td>
                    <td className="c">0</td>
                    <td className="c">0</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="isgp-card isgp-stack">
        <div className="isgp-row">
          <h2 className="isgp-h2">Registros recientes</h2>
          <span className="isgp-sp" />
          <span className="isgp-pill">{`${initialEntries.length} total`}</span>
        </div>

        {initialEntries.length === 0 ? (
          <div className="isgp-empty">
            Aún no hay registros almacenados. Los participantes que completen el formulario
            aparecerán aquí automáticamente.
          </div>
        ) : (
          <div className="isgp-scroll">
            <table className="isgp-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Fecha</th>
                  <th>Nombre</th>
                  <th>Correo</th>
                  <th>Unidad</th>
                  <th>Año</th>
                </tr>
              </thead>
              <tbody>
                {initialEntries.slice(0, 20).map((entry) => {
                  const unitVal = entry.answers[config.unitField];
                  const yearVal = entry.answers.anio;
                  return (
                    <tr key={entry.id}>
                      <td>
                        <code>{entry.code}</code>
                      </td>
                      <td>{formatDateTime(entry.createdAt)}</td>
                      <td>{String(entry.answers.nombre ?? "—")}</td>
                      <td>{String(entry.answers.email ?? "—")}</td>
                      <td>
                        {unitField && unitVal !== undefined
                          ? getFieldLabelForValue(unitField, unitVal)
                          : String(unitVal ?? "—")}
                      </td>
                      <td>
                        {yearField && yearVal !== undefined
                          ? getFieldLabelForValue(yearField, yearVal)
                          : String(yearVal ?? "—")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="isgp-stack" aria-label="Módulos del portal">
        <h2 className="isgp-h2">Módulos del portal</h2>
        <div className="isgp-modules">
          {ADMIN_MODULES.map((mod) => (
            <article key={mod.title} className="isgp-panel">
              <div className="isgp-row">
                <h3 className="isgp-h3">{mod.title}</h3>
                <span className="isgp-sp" />
                <span className={mod.href ? "isgp-pill ok" : "isgp-pill warn"}>{mod.status}</span>
              </div>
              <p className="isgp-muted isgp-small">{mod.description}</p>
              {mod.href && mod.actionLabel ? (
                <div style={{ marginTop: "auto", paddingTop: "6px" }}>
                  <Link href={mod.href} className="isgp-btn sm primary">
                    {mod.actionLabel}
                  </Link>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
