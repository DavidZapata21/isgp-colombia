import Image from "next/image";
import { Suspense } from "react";
import { REGISTRATION_FORM_CONFIG } from "@/config/registration-form";
import { RegistrationForm } from "./_components/registration-form";

export default function Home() {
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
      </header>
      <main className="isgp-main">
        <Image
          src="/images/banner.jpg"
          alt="Participantes del seminario ISGP"
          width={1024}
          height={768}
          priority
          className="isgp-banner"
        />
        <Suspense
          fallback={
            <div className="isgp-card form">
              <div className="isgp-eyebrow">{REGISTRATION_FORM_CONFIG.editionName}</div>
              <h1 className="isgp-h1">{REGISTRATION_FORM_CONFIG.title}</h1>
            </div>
          }
        >
          <RegistrationForm />
        </Suspense>
      </main>
    </div>
  );
}
