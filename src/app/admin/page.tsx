import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getUnitOptions, REGISTRATION_FORM_CONFIG } from "@/config/registration-form";
import { getInputFields } from "@/lib/registration-validation";

export const metadata: Metadata = {
  title: "Portal administrativo",
};

type AdminModule = {
  title: string;
  description: string;
  status: string;
};

const ADMIN_MODULES: readonly AdminModule[] = [
  {
    title: "Constructor del formulario",
    description:
      "Edita preguntas, secciones, fechas de cierre por unidad, colores institucionales y datos de pago.",
    status: "Próximamente",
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

export default function AdminPage() {
  const units = getUnitOptions(REGISTRATION_FORM_CONFIG);
  const questionCount = getInputFields(REGISTRATION_FORM_CONFIG.fields).length;

  const kpis = [
    { value: 0, label: "Registros" },
    { value: 0, label: "Registrados hoy" },
    { value: 0, label: "Comprobantes por revisar" },
    { value: 0, label: "Pagos completos" },
    { value: units.length, label: "Unidades activas" },
    { value: questionCount, label: "Preguntas activas" },
  ];

  return (
    <div className="isgp-wrap">
      <header className="isgp-brandbar">
        <Image
          src="/images/logo.png"
          alt="Institute for Studies in Global Prosperity"
          width={190}
          height={90}
          priority
          className="isgp-logo"
        />
        <div className="isgp-orgname">{REGISTRATION_FORM_CONFIG.org}</div>
        <nav className="isgp-tabs" aria-label="Secciones">
          <Link href="/">Formulario</Link>
          <Link href="/admin" aria-current="page">
            Portal administrativo
          </Link>
        </nav>
      </header>

      <main className="isgp-main">
        <div className="isgp-stack">
          <div className="isgp-row">
            <div>
              <div className="isgp-eyebrow">
                {`${REGISTRATION_FORM_CONFIG.editionName} - Administración`}
              </div>
              <h1 className="isgp-h1">Panel administrativo</h1>
              <p className="isgp-muted" style={{ marginTop: "6px" }}>
                Gestiona inscripciones, unidades, configuración del formulario y revisión de pagos.
              </p>
            </div>
            <span className="isgp-sp" />
            <Link href="/" className="isgp-btn primary">
              Ver formulario público
            </Link>
          </div>

          <div className="isgp-banner-note">
            Almacenamiento y autenticación pendientes: esta es la página inicial del portal
            administrativo. Cuando conectemos la base de datos, aquí aparecerán los registros,
            comprobantes y métricas en tiempo real.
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
                  {units.map((unit) => (
                    <tr key={unit.value}>
                      <td>
                        <b>{unit.label}</b>
                      </td>
                      <td>Sin fecha</td>
                      <td>
                        <span className="isgp-pill ok">Abierta</span>
                      </td>
                      <td className="c">0</td>
                      <td className="c">0</td>
                      <td className="c">0</td>
                    </tr>
                  ))}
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
                    <span className="isgp-pill warn">{mod.status}</span>
                  </div>
                  <p className="isgp-muted isgp-small">{mod.description}</p>
                </article>
              ))}
            </div>
          </section>

          <div className="isgp-empty">
            Aún no hay registros almacenados. Los participantes que completen el formulario
            aparecerán aquí cuando se conecte el almacenamiento.
          </div>
        </div>
      </main>
    </div>
  );
}
