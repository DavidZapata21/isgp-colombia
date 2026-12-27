import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { readFormConfig } from "@/lib/server-storage";
import { RegistrationForm } from "./_components/registration-form";

export const dynamic = "force-dynamic";

export default async function Home() {
  const initialConfig = await readFormConfig();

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
        <div className="isgp-orgname">{initialConfig.org}</div>
        <nav className="isgp-tabs" aria-label="Navegación">
          <Link href="/" aria-current="page">
            Formulario
          </Link>
          <Link href="/guestbook">Libro de visitas</Link>
        </nav>
      </header>
      <main className="isgp-main">
        <Suspense
          fallback={
            <div className="isgp-card form">
              <div className="isgp-eyebrow">{initialConfig.editionName}</div>
              <h1 className="isgp-h1">{initialConfig.title}</h1>
            </div>
          }
        >
          <RegistrationForm initialConfig={initialConfig} />
        </Suspense>
      </main>
    </div>
  );
}
