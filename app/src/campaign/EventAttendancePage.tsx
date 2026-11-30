import { QRCodeSVG } from "qrcode.react";
import { useParams } from "react-router";
import { getEventAttendance, useQuery } from "wasp/client/operations";
import { Link, routes } from "wasp/client/router";
import { Button } from "../client/components/ui/button";
import { CampaignLayout, formatNumber } from "./CampaignLayout";
import { MANAGER_ROLES } from "./constants";
import { checkInUrl, formatDateTime } from "./EventsPage";

export function EventAttendancePage() {
  const { eventId = "" } = useParams();
  const { data, isLoading, error } = useQuery(getEventAttendance, { eventId });

  function downloadCsv() {
    if (!data) return;
    const rows = [
      ["Hora", "Nombre", "Cédula", "Teléfono", "Barrio"],
      ...data.attendances.map((a) => [
        formatDateTime(a.createdAt),
        a.voter.fullName,
        a.voter.documentId,
        a.voter.phone ?? "",
        a.voter.neighborhood ?? "",
      ]),
    ];
    const csv = rows
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `asistencia-${data.event.name}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <CampaignLayout
      title={data?.event.name ?? "Asistencia"}
      allowedRoles={MANAGER_ROLES}
      description={
        data
          ? `${formatDateTime(data.event.startsAt)}${data.event.place ? ` · ${data.event.place}` : ""}`
          : undefined
      }
      actions={
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link to={routes.EventsRoute.to}>Volver</Link>
          </Button>
          <Button onClick={downloadCsv} disabled={!data?.attendances.length}>
            Descargar CSV
          </Button>
        </div>
      }
    >
      {isLoading && <p className="text-muted-foreground">Cargando…</p>}
      {error && <p className="text-destructive">{error.message}</p>}
      {data && (
        <div className="grid gap-6 lg:grid-cols-3">
          <section className="border-border bg-card flex flex-col items-center gap-3 self-start rounded-lg border p-6 text-center">
            <div className="rounded-lg bg-white p-3">
              <QRCodeSVG value={checkInUrl(eventId)} size={220} />
            </div>
            <p className="text-muted-foreground text-sm">
              Proyecta o imprime este QR en el evento.
            </p>
            <a
              href={checkInUrl(eventId)}
              target="_blank"
              rel="noreferrer"
              className="text-primary break-all text-xs hover:underline"
            >
              {checkInUrl(eventId)}
            </a>
          </section>
          <section className="border-border bg-card overflow-x-auto rounded-lg border lg:col-span-2">
            <p className="border-border border-b px-4 py-3 font-semibold">
              {formatNumber(data.attendances.length)} asistentes
            </p>
            <table className="w-full text-left text-sm">
              <thead className="text-muted-foreground border-border border-b">
                <tr>
                  <th className="px-4 py-3 font-medium">Hora</th>
                  <th className="px-4 py-3 font-medium">Nombre</th>
                  <th className="px-4 py-3 font-medium">Cédula</th>
                  <th className="px-4 py-3 font-medium">Teléfono</th>
                  <th className="px-4 py-3 font-medium">Barrio</th>
                </tr>
              </thead>
              <tbody className="divide-border divide-y">
                {data.attendances.map((a) => (
                  <tr key={a.id}>
                    <td className="text-muted-foreground px-4 py-3">
                      {new Date(a.createdAt).toLocaleTimeString("es-CO", {
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="px-4 py-3 font-medium">{a.voter.fullName}</td>
                    <td className="px-4 py-3 tabular-nums">{a.voter.documentId}</td>
                    <td className="px-4 py-3">{a.voter.phone ?? "—"}</td>
                    <td className="px-4 py-3">{a.voter.neighborhood ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}
    </CampaignLayout>
  );
}
