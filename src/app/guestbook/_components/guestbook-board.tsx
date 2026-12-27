"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Entry } from "@/lib/guestbook-store";
import { guestbookEntrySchema } from "@/lib/guestbook-validation";

type GuestbookBoardProps = {
  initialEntries: Entry[];
  initialLoadError?: boolean;
};

type FieldErrors = {
  name?: string;
  message?: string;
};

function formatEntryDate(createdAt: string): string {
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) {
    return createdAt;
  }
  return date.toLocaleString("es-CO", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Bogota",
  });
}

function sortNewestFirst(entries: readonly Entry[]): Entry[] {
  return [...entries].sort((a, b) => {
    const timeA = new Date(a.createdAt).getTime();
    const timeB = new Date(b.createdAt).getTime();
    if (Number.isNaN(timeA) || Number.isNaN(timeB)) return 0;
    return timeB - timeA;
  });
}

export function GuestbookBoard({ initialEntries, initialLoadError = false }: GuestbookBoardProps) {
  const [entries, setEntries] = useState<Entry[]>(() => sortNewestFirst(initialEntries));
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    kind: "default" | "bad";
  } | null>(null);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((msg: string, kind: "default" | "bad" = "default") => {
    setToast({ message: msg, kind });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 4500);
  }, []);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const parsed = guestbookEntrySchema.safeParse({ name, message });
    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (key === "name" && !nextErrors.name) {
          nextErrors.name = issue.message;
        } else if (key === "message" && !nextErrors.message) {
          nextErrors.message = issue.message;
        }
      }
      setErrors(nextErrors);
      showToast("Revisa los campos marcados en rojo.", "bad");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/guestbook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const payload = (await response.json()) as {
        ok?: boolean;
        error?: string;
        errors?: FieldErrors;
        entries?: Entry[];
      };

      if (!response.ok || !payload.ok || !Array.isArray(payload.entries)) {
        if (payload.errors) {
          setErrors(payload.errors);
        }
        showToast(payload.error || "No se pudo publicar tu mensaje. Inténtalo de nuevo.", "bad");
        return;
      }

      setEntries(sortNewestFirst(payload.entries));
      setName("");
      setMessage("");
      setErrors({});
      showToast("Tu mensaje se publicó en el libro de visitas.");
    } catch {
      showToast("Error de conexión al publicar el mensaje.", "bad");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="isgp-stack">
        <div className="isgp-card form">
          <div className="isgp-eyebrow">Comunidad ISGP</div>
          <h1 className="isgp-h1">Libro de visitas</h1>
          <p className="isgp-muted" style={{ marginTop: "8px" }}>
            Mensajes compartidos por participantes e invitados del seminario.
          </p>

          <form
            noValidate
            className="isgp-form"
            style={{ marginTop: "22px" }}
            onSubmit={handleSubmit}
          >
            <div className="isgp-grid">
              <div className={`isgp-field isgp-full${errors.name ? " isgp-has-err" : ""}`}>
                <label className="isgp-lab" htmlFor="gb_name">
                  Nombre
                  <span className="isgp-req" aria-hidden="true">
                    {" "}
                    *
                  </span>
                </label>
                <input
                  id="gb_name"
                  name="name"
                  type="text"
                  maxLength={50}
                  className="isgp-in"
                  placeholder="Tu nombre"
                  value={name}
                  aria-describedby={errors.name ? "gb_name_e" : undefined}
                  onChange={(event) => {
                    setName(event.target.value);
                    if (errors.name) {
                      setErrors((prev) => ({ ...prev, name: undefined }));
                    }
                  }}
                />
                <div className="isgp-hint">{`${name.trim().length}/50 caracteres`}</div>
                {errors.name ? (
                  <div className="isgp-err" id="gb_name_e" role="alert">
                    {errors.name}
                  </div>
                ) : null}
              </div>

              <div className={`isgp-field isgp-full${errors.message ? " isgp-has-err" : ""}`}>
                <label className="isgp-lab" htmlFor="gb_message">
                  Mensaje
                  <span className="isgp-req" aria-hidden="true">
                    {" "}
                    *
                  </span>
                </label>
                <textarea
                  id="gb_message"
                  name="message"
                  rows={3}
                  maxLength={500}
                  className="isgp-in"
                  placeholder="Escribe un mensaje o saludo para el seminario…"
                  value={message}
                  aria-describedby={errors.message ? "gb_message_e" : undefined}
                  onChange={(event) => {
                    setMessage(event.target.value);
                    if (errors.message) {
                      setErrors((prev) => ({ ...prev, message: undefined }));
                    }
                  }}
                />
                <div className="isgp-hint">{`${message.trim().length}/500 caracteres`}</div>
                {errors.message ? (
                  <div className="isgp-err" id="gb_message_e" role="alert">
                    {errors.message}
                  </div>
                ) : null}
              </div>
            </div>

            <div className="isgp-submitrow">
              <button type="submit" className="isgp-btn primary" disabled={submitting}>
                {submitting ? "Publicando…" : "Publicar mensaje"}
              </button>
              <span className="isgp-small isgp-muted">Los campos con * son obligatorios.</span>
            </div>
          </form>
        </div>

        {initialLoadError ? (
          <div className="isgp-banner-note">
            No se pudo conectar con Vercel Blob en este entorno. Configura{" "}
            <code>BLOB_READ_WRITE_TOKEN</code> para leer y guardar mensajes.
          </div>
        ) : null}

        {entries.length === 0 ? (
          <div className="isgp-card isgp-empty">
            <p>
              Todavía no hay mensajes en el libro de visitas. ¡Sé la primera persona en dejar un
              saludo!
            </p>
          </div>
        ) : (
          <section className="isgp-stack" aria-label="Mensajes del libro de visitas">
            {entries.map((entry) => (
              <article
                key={`${entry.createdAt}-${entry.name}-${entry.message}`}
                className="isgp-card isgp-stack"
                style={{ gap: "10px" }}
              >
                <div className="isgp-row">
                  <h2 className="isgp-h2">{entry.name}</h2>
                  <span className="isgp-sp" />
                  <time dateTime={entry.createdAt} className="isgp-small isgp-muted">
                    {formatEntryDate(entry.createdAt)}
                  </time>
                </div>
                <p style={{ margin: 0, whiteSpace: "pre-line" }}>{entry.message}</p>
              </article>
            ))}
          </section>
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
