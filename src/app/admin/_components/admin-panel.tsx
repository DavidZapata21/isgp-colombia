"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  type FormConfig,
  getUnitOptions,
  REGISTRATION_FORM_CONFIG,
} from "@/config/registration-form";
import { loadSavedFormConfig } from "@/lib/form-config-storage";
import { formatLongDate, getFormCloseReason, getUnitRule, isUnitClosed } from "@/lib/form-schedule";
import { applyBrandToDocument } from "@/lib/form-theme";
import { getInputFields } from "@/lib/registration-validation";

type AdminModule = {
  title: string;
  description: string;
  status: string;
  href?: string;
  actionLabel?: string;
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

export function AdminPanel() {
  const [config, setConfig] = useState<FormConfig>(REGISTRATION_FORM_CONFIG);

  useEffect(() => {
    const saved = loadSavedFormConfig();
    if (saved) {
      setConfig(saved);
    }
  }, []);

  useEffect(() => {
    applyBrandToDocument(config);
  }, [config]);

  const units = getUnitOptions(config);
  const questionCount = getInputFields(config.fields).length;
  const closeReason = getFormCloseReason(config);

  const kpis = [
    { value: 0, label: "Registros" },
    { value: 0, label: "Registrados hoy" },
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

      <div className="isgp-banner-note">
        Almacenamiento y autenticación pendientes: ya puedes usar el módulo <b>Constructor</b> para
        personalizar portada, colores, fechas de cierre y preguntas (guardado temporalmente en este
        navegador).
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
                    <td className="c">0</td>
                    <td className="c">0</td>
                    <td className="c">0</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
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

      <div className="isgp-empty">
        Aún no hay registros almacenados. Los participantes que completen el formulario aparecerán
        aquí cuando se conecte el almacenamiento.
      </div>
    </div>
  );
}
