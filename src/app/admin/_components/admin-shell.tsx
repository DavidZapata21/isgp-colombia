import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { REGISTRATION_FORM_CONFIG } from "@/config/registration-form";

type AdminRoute = "panel" | "constructor";

type AdminShellProps = {
  active: AdminRoute;
  extraWrapClass?: string;
  children: ReactNode;
};

export function AdminShell({ active, extraWrapClass, children }: AdminShellProps) {
  const wrapClass = extraWrapClass ? `isgp-wrap ${extraWrapClass}` : "isgp-wrap";

  return (
    <div className={wrapClass}>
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
          <Link href="/guestbook">Libro de visitas</Link>
          <Link href="/admin" aria-current={active === "panel" ? "page" : undefined}>
            Panel
          </Link>
          <Link
            href="/admin/constructor"
            aria-current={active === "constructor" ? "page" : undefined}
          >
            Constructor
          </Link>
        </nav>
      </header>
      <main className="isgp-main">{children}</main>
    </div>
  );
}
