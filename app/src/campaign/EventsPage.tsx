import { QRCodeSVG } from "qrcode.react";
import { useState, type FormEvent } from "react";
import {
  createCampaignEvent,
  deleteCampaignEvent,
  getCampaignEvents,
  toggleCampaignEvent,
  useQuery,
} from "wasp/client/operations";
import { Link, routes } from "wasp/client/router";
import { Button } from "../client/components/ui/button";
import { toast } from "../client/hooks/use-toast";
import {
  CampaignLayout,
  TextField as Field,
  errorMessage,
  formatNumber,
} from "./CampaignLayout";
import { MANAGER_ROLES } from "./constants";

export const checkInUrl = (eventId: string) =>
  `${window.location.origin}${routes.PublicCheckInRoute.build({ params: { eventId } })}`;

export const formatDateTime = (d: Date | string) =>
  new Date(d).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" });

export function EventsPage() {
  const { data: events, isLoading, error } = useQuery(getCampaignEvents);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setSaving(true);
    try {
      await createCampaignEvent({
        name: f.get("name") as string,
        place: (f.get("place") as string) || undefined,
        startsAt: new Date(f.get("startsAt") as string),
      });
      toast({ title: "Evento creado" });
      form.reset();
    } catch (err) {
      toast({ title: errorMessage(err), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <CampaignLayout
      title="Eventos"
      description="Reuniones y actividades. Cada evento tiene un QR: los asistentes lo escanean y marcan con su cédula."
      allowedRoles={MANAGER_ROLES}
    >
      <form
        onSubmit={handleSubmit}
        className="border-border bg-card mb-6 grid items-end gap-4 rounded-lg border p-5 sm:grid-cols-2 lg:grid-cols-4"
      >
        <Field label="Nombre del evento *" name="name" required />
        <Field label="Lugar" name="place" />
        <Field label="Fecha y hora *" name="startsAt" type="datetime-local" required />
        <Button type="submit" disabled={saving}>
          {saving ? "Creando…" : "Crear evento"}
        </Button>
      </form>

      {isLoading && <p className="text-muted-foreground">Cargando…</p>}
      {error && <p className="text-destructive">{error.message}</p>}
      {events?.length === 0 && (
        <p className="text-muted-foreground">Aún no hay eventos.</p>
      )}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {events?.map((ev) => (
          <article
            key={ev.id}
            className="border-border bg-card flex flex-col gap-4 rounded-lg border p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold">{ev.name}</h2>
                <p className="text-muted-foreground text-sm">
                  {formatDateTime(ev.startsAt)}
                  {ev.place && ` · ${ev.place}`}
                </p>
              </div>
              <span
                className={
                  ev.isOpen
                    ? "rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800 dark:bg-green-900/40 dark:text-green-300"
                    : "bg-muted text-muted-foreground rounded-full px-2 py-0.5 text-xs font-medium"
                }
              >
                {ev.isOpen ? "Abierto" : "Cerrado"}
              </span>
            </div>
            <div className="flex items-center gap-4">
              <div className="rounded-md bg-white p-2">
                <QRCodeSVG value={checkInUrl(ev.id)} size={112} />
              </div>
              <div className="text-sm">
                <p className="text-2xl font-semibold tabular-nums">
                  {formatNumber(ev._count.attendances)}
                </p>
                <p className="text-muted-foreground">asistentes</p>
              </div>
            </div>
            <div className="mt-auto flex flex-wrap gap-2">
              <Button size="sm" asChild>
                <Link to={routes.EventAttendanceRoute.to} params={{ eventId: ev.id }}>
                  Ver asistencia
                </Link>
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  navigator.clipboard.writeText(checkInUrl(ev.id));
                  toast({ title: "Enlace copiado" });
                }}
              >
                Copiar enlace
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => toggleCampaignEvent({ id: ev.id })}
              >
                {ev.isOpen ? "Cerrar registro" : "Reabrir"}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="text-destructive"
                onClick={() => {
                  if (confirm(`¿Eliminar el evento "${ev.name}" y su asistencia?`)) {
                    deleteCampaignEvent({ id: ev.id });
                  }
                }}
              >
                Eliminar
              </Button>
            </div>
          </article>
        ))}
      </div>
    </CampaignLayout>
  );
}
