import { useState, type FormEvent } from "react";
import { useParams } from "react-router";
import {
  getPublicEvent,
  registerAttendance,
  useQuery,
} from "wasp/client/operations";
import { Button } from "../client/components/ui/button";
import { Input } from "../client/components/ui/input";
import { TextField as Field, errorMessage } from "./CampaignLayout";
import { officeLabel } from "./constants";
import { ConsentCheckbox } from "./PublicParts";
import { formatDateTime } from "./EventsPage";
import type { RegisterAttendanceResult } from "./operations";

// Página a la que lleva el QR del evento. El asistente escribe su cédula;
// si no está en la base, se le piden nombre, teléfono y barrio.
export function PublicCheckInPage() {
  const { eventId = "" } = useParams();
  const { data: event, isLoading, error } = useQuery(getPublicEvent, { eventId });

  const [documentId, setDocumentId] = useState("");
  const [needsData, setNeedsData] = useState(false);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<Exclude<
    RegisterAttendanceResult,
    { status: "needs_data" }
  > | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const text = (k: string) => (f.get(k) as string) || undefined;
    setSending(true);
    setFailure(null);
    try {
      const res = await registerAttendance({
        eventId,
        documentId,
        fullName: text("fullName"),
        phone: text("phone"),
        neighborhood: text("neighborhood"),
        consent: f.get("consent") === "on",
      });
      if (res.status === "needs_data") {
        setNeedsData(true);
      } else {
        setResult(res);
      }
    } catch (err) {
      setFailure(errorMessage(err));
    } finally {
      setSending(false);
    }
  }

  function reset() {
    setDocumentId("");
    setNeedsData(false);
    setResult(null);
    setFailure(null);
  }

  return (
    <div className="mx-auto flex min-h-[80vh] max-w-md flex-col justify-center gap-6 px-4 py-10">
      {isLoading && <p className="text-muted-foreground text-center">Cargando…</p>}
      {error && (
        <p className="rounded-md bg-red-50 p-4 text-center text-red-700">
          Este enlace no corresponde a ningún evento.
        </p>
      )}
      {event && (
        <>
          <header className="text-center">
            <p className="text-primary text-sm font-semibold">
              {event.campaign.candidateName}
            </p>
            <p className="text-muted-foreground text-xs">
              {officeLabel(event.campaign.office)}
              {event.campaign.municipality && ` · ${event.campaign.municipality}`}
            </p>
            {event.campaign.slogan && (
              <p className="text-muted-foreground mt-1 text-xs italic">
                “{event.campaign.slogan}”
              </p>
            )}
            <p className="text-muted-foreground mt-4 text-sm">Registro de asistencia</p>
            <h1 className="mt-1 text-2xl font-bold">{event.name}</h1>
            <p className="text-muted-foreground mt-1 text-sm">
              {formatDateTime(event.startsAt)}
              {event.place && ` · ${event.place}`}
            </p>
          </header>

          {!event.isOpen ? (
            <p className="bg-muted rounded-md p-4 text-center">
              Este evento ya no recibe registros.
            </p>
          ) : result ? (
            <div className="border-border bg-card rounded-xl border p-6 text-center">
              <div className="mx-auto mb-3 flex size-16 items-center justify-center rounded-full bg-green-600 text-3xl text-white">
                ✓
              </div>
              <p className="text-xl font-semibold">
                {result.status === "registered"
                  ? `¡Gracias por venir, ${result.firstName}!`
                  : `${result.firstName}, ya estabas registrado.`}
              </p>
              <p className="text-muted-foreground mt-1 text-sm">
                Tu asistencia quedó registrada.
              </p>
              <Button variant="outline" className="mt-6" onClick={reset}>
                Registrar a otra persona
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <label className="flex flex-col gap-2 text-center text-sm font-medium">
                Escribe tu cédula
                <Input
                  value={documentId}
                  onChange={(e) => {
                    setDocumentId(e.target.value);
                    setNeedsData(false);
                  }}
                  inputMode="numeric"
                  autoComplete="off"
                  required
                  className="h-14 text-center text-2xl tracking-widest"
                />
              </label>
              {needsData && (
                <div className="border-border bg-card space-y-3 rounded-lg border p-4">
                  <p className="text-sm">
                    No encontramos esa cédula. Completa tus datos para registrarte:
                  </p>
                  <Field label="Nombre completo *" name="fullName" required />
                  <Field label="Teléfono" name="phone" type="tel" />
                  <Field label="Barrio / vereda" name="neighborhood" />
                  <ConsentCheckbox candidateName={event.campaign.candidateName} />
                </div>
              )}
              {failure && (
                <p className="rounded-md bg-red-50 p-3 text-center text-sm text-red-700">
                  {failure}
                </p>
              )}
              <Button type="submit" size="lg" disabled={sending} className="h-14 text-lg">
                {sending ? "Registrando…" : "Registrar asistencia"}
              </Button>
            </form>
          )}
        </>
      )}
    </div>
  );
}
