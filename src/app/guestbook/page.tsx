import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { REGISTRATION_FORM_CONFIG } from "@/config/registration-form";
import { type Entry, readEntries } from "@/lib/guestbook-store";
import { GuestbookBoard } from "./_components/guestbook-board";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Libro de visitas",
};

export default async function GuestbookPage() {
  let entries: Entry[] = [];
  let loadError = false;

  try {
    entries = await readEntries();
  } catch {
    loadError = true;
  }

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
        <nav className="isgp-tabs" aria-label="Navegación">
          <Link href="/">Formulario</Link>
          <Link href="/guestbook" aria-current="page">
            Libro de visitas
          </Link>
        </nav>
      </header>

      <main className="isgp-main">
        <Suspense
          fallback={
            <div className="isgp-card form">
              <div className="isgp-eyebrow">Comunidad ISGP</div>
              <h1 className="isgp-h1">Libro de visitas</h1>
            </div>
          }
        >
          <GuestbookBoard initialEntries={entries} initialLoadError={loadError} />
        </Suspense>
      </main>
    </div>
  );
}
