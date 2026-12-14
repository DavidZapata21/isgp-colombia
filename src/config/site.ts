type SiteInfo = {
  name: string;
  title: string;
  description: string;
  url: string;
};

export const siteInfo = {
  name: "ISGP · Instituto de Estudios en Prosperidad Global",
  title: "Registro Seminarios ISGP",
  description:
    "Formulario de inscripción para los seminarios universitarios de 10 días del Instituto de Estudios en Prosperidad Global (ISGP).",
  url: "http://localhost:3000",
} as const satisfies SiteInfo;
