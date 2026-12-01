import { QRCodeSVG } from "qrcode.react";
import { useState, type FormEvent } from "react";
import {
  approveLeader,
  convertLeaderToVoter,
  createLeader,
  createLeaderInvitation,
  deleteLeader,
  getLeaderInvitations,
  getLeaders,
  regenerateLeaderLink,
  rejectLeader,
  revokeLeaderInvitation,
  useQuery,
} from "wasp/client/operations";
import { Link, routes } from "wasp/client/router";
import { Button } from "../client/components/ui/button";
import { Label } from "../client/components/ui/label";
import { toast } from "../client/hooks/use-toast";
import {
  CampaignLayout,
  NativeSelect,
  TextField as Field,
  errorMessage,
  formatNumber,
} from "./CampaignLayout";
import { MANAGER_ROLES } from "./constants";
import type { LeaderWithCounts } from "./operations";

export const publicUrl = (path: string) => `${window.location.origin}${path}`;
export const leaderLinkUrl = (code: string) =>
  publicUrl(routes.LeaderLinkRoute.build({ params: { code } }));
const invitationUrl = (code: string) =>
  publicUrl(routes.LeaderInviteRoute.build({ params: { code } }));

export const whatsappUrl = (text: string) =>
  `https://wa.me/?text=${encodeURIComponent(text)}`;

export async function copyText(text: string, message = "Link copiado") {
  try {
    await navigator.clipboard.writeText(text);
    toast({ title: message });
  } catch {
    // Algunos navegadores bloquean el portapapeles: se muestra para copiar a mano.
    window.prompt("Copia el link:", text);
  }
}

const formatDate = (d: Date | string) =>
  new Date(d).toLocaleDateString("es-CO", { day: "numeric", month: "short" });

export function LeadersPage() {
  const { data: leaders, isLoading, error } = useQuery(getLeaders);
  const pending = leaders?.filter((l) => l.status === "pendiente") ?? [];
  const active = leaders?.filter((l) => l.status === "activo") ?? [];

  return (
    <CampaignLayout
      title="Líderes"
      description="Invita a tus líderes, apruébalos y comparte el link único de cada uno."
      allowedRoles={MANAGER_ROLES}
    >
      {pending.length > 0 && <PendingLeaders leaders={pending} />}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 self-start">
          <AddLeaderCard activeLeaders={active} />
          <InvitationsCard />
        </div>

        <div className="lg:col-span-2">
          {isLoading && <p className="text-muted-foreground">Cargando…</p>}
          {error && <p className="text-destructive">{error.message}</p>}
          {leaders && <ActiveLeadersTable leaders={active} />}
        </div>
      </div>
    </CampaignLayout>
  );
}

function PendingLeaders({ leaders }: { leaders: LeaderWithCounts[] }) {
  const run = (fn: () => Promise<unknown>, ok: string) =>
    fn()
      .then(() => toast({ title: ok }))
      .catch((err) => toast({ title: errorMessage(err), variant: "destructive" }));

  return (
    <section className="mb-6 rounded-lg border border-amber-300 bg-amber-50 p-5 dark:border-amber-800 dark:bg-amber-950/30">
      <h2 className="text-lg font-semibold">
        Líderes pendientes de aprobar ({leaders.length})
      </h2>
      <p className="text-muted-foreground mt-1 text-sm">
        Se inscribieron con una invitación. Su link para simpatizantes no
        funciona hasta que los apruebes. Si alguien en realidad es simpatizante,
        usa "Era un votante": pasa a la lista de votantes con sus datos.
      </p>
      <ul className="divide-border mt-4 divide-y">
        {leaders.map((l) => (
          <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div>
              <p className="font-medium">{l.fullName}</p>
              <p className="text-muted-foreground text-xs">
                {[l.documentId && `C.C. ${l.documentId}`, l.phone, l.zone, l.parent && `Responde a ${l.parent.fullName}`]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => run(() => approveLeader({ id: l.id }), `${l.fullName} aprobado`)}>
                Aprobar
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  if (confirm(`¿${l.fullName} es simpatizante y no líder? Pasará a la lista de votantes.`)) {
                    run(() => convertLeaderToVoter({ id: l.id }), `${l.fullName} pasó a votantes`);
                  }
                }}
              >
                Era un votante
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="text-destructive"
                onClick={() => {
                  if (confirm(`¿Rechazar a ${l.fullName}? Se borran sus datos.`)) {
                    run(() => rejectLeader({ id: l.id }), "Inscripción rechazada");
                  }
                }}
              >
                Rechazar
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function AddLeaderCard({ activeLeaders }: { activeLeaders: LeaderWithCounts[] }) {
  const [mode, setMode] = useState<"invitar" | "directo">("invitar");
  const [saving, setSaving] = useState(false);
  const [newInvite, setNewInvite] = useState<{ name: string; url: string } | null>(null);

  async function handleInvite(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setSaving(true);
    try {
      const fullName = f.get("fullName") as string;
      const { code } = await createLeaderInvitation({
        fullName,
        documentId: f.get("documentId") as string,
        parentId: (f.get("parentId") as string) || null,
      });
      setNewInvite({ name: fullName, url: invitationUrl(code) });
      form.reset();
    } catch (err) {
      toast({ title: errorMessage(err), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  async function handleCreate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const text = (k: string) => (f.get(k) as string) || undefined;
    setSaving(true);
    try {
      await createLeader({
        fullName: f.get("fullName") as string,
        documentId: text("documentId"),
        phone: text("phone"),
        zone: text("zone"),
        voteGoal: Number(f.get("voteGoal") || 0),
        parentId: text("parentId") ?? null,
      });
      toast({ title: "Líder creado" });
      form.reset();
    } catch (err) {
      toast({ title: errorMessage(err), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  const parentSelect = (
    <div className="space-y-1.5">
      <Label htmlFor="parentId">Responde a</Label>
      <NativeSelect id="parentId" name="parentId" defaultValue="">
        <option value="">Nadie (coordinador principal)</option>
        {activeLeaders.map((l) => (
          <option key={l.id} value={l.id}>
            {l.fullName}
          </option>
        ))}
      </NativeSelect>
    </div>
  );

  return (
    <div className="border-border bg-card rounded-lg border p-5">
      <div className="bg-muted mb-4 grid grid-cols-2 gap-1 rounded-md p-1 text-sm">
        {(["invitar", "directo"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`rounded px-3 py-1.5 font-medium ${mode === m ? "bg-background shadow-sm" : "text-muted-foreground"}`}
          >
            {m === "invitar" ? "Invitar líder" : "Crear directamente"}
          </button>
        ))}
      </div>

      {mode === "invitar" ? (
        <form onSubmit={handleInvite} className="space-y-4">
          <p className="text-muted-foreground text-sm">
            Genera un link personal para un líder. Solo sirve con la cédula que
            escribas aquí, se usa una vez y vence en 7 días. El líder llena sus
            datos y queda pendiente de tu aprobación.
          </p>
          <Field label="Nombre del líder *" name="fullName" required />
          <Field label="Cédula del líder *" name="documentId" required inputMode="numeric" />
          {parentSelect}
          <Button type="submit" disabled={saving} className="w-full">
            {saving ? "Generando…" : "Generar invitación"}
          </Button>
          {newInvite && (
            <div className="rounded-md border border-green-300 bg-green-50 p-3 text-sm text-green-900 dark:border-green-800 dark:bg-green-950/40 dark:text-green-200">
              <p className="font-semibold">Invitación para {newInvite.name}</p>
              <p className="mt-1 break-all text-xs">{newInvite.url}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button type="button" size="sm" variant="outline" onClick={() => copyText(newInvite.url)}>
                  Copiar
                </Button>
                <Button type="button" size="sm" variant="outline" asChild>
                  <a
                    href={whatsappUrl(
                      `Hola ${newInvite.name.split(" ")[0]}, te invito a inscribirte como líder de la campaña: ${newInvite.url}`,
                    )}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Enviar por WhatsApp
                  </a>
                </Button>
              </div>
            </div>
          )}
        </form>
      ) : (
        <form onSubmit={handleCreate} className="space-y-4">
          <p className="text-muted-foreground text-sm">
            Para líderes que ya conoces: queda activo de inmediato con su link.
          </p>
          <Field label="Nombre completo *" name="fullName" required />
          <Field label="Cédula" name="documentId" inputMode="numeric" />
          <Field label="Teléfono" name="phone" type="tel" />
          <Field label="Zona (barrio o vereda)" name="zone" />
          <Field label="Meta de votos" name="voteGoal" type="number" min={0} defaultValue={0} />
          {parentSelect}
          <Button type="submit" disabled={saving} className="w-full">
            {saving ? "Guardando…" : "Crear líder"}
          </Button>
        </form>
      )}
    </div>
  );
}

function InvitationsCard() {
  const { data: invitations } = useQuery(getLeaderInvitations);
  if (!invitations?.length) return null;

  const stateLabel = { vigente: "Vigente", vencida: "Vencida", bloqueada: "Bloqueada" } as const;

  return (
    <div className="border-border bg-card rounded-lg border p-5">
      <h2 className="font-semibold">Invitaciones sin usar</h2>
      <ul className="divide-border mt-3 divide-y text-sm">
        {invitations.map((i) => (
          <li key={i.id} className="py-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-medium">{i.fullName}</p>
                <p className="text-muted-foreground text-xs">
                  C.C. {i.documentId} · {stateLabel[i.state]}
                  {i.state === "vigente" && ` hasta el ${formatDate(i.expiresAt)}`}
                </p>
              </div>
              <div className="flex gap-1">
                {i.state === "vigente" && (
                  <Button size="sm" variant="outline" onClick={() => copyText(invitationUrl(i.code))}>
                    Copiar
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-destructive"
                  onClick={() =>
                    revokeLeaderInvitation({ id: i.id }).catch((err) =>
                      toast({ title: errorMessage(err), variant: "destructive" }),
                    )
                  }
                >
                  Anular
                </Button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ActiveLeadersTable({ leaders }: { leaders: LeaderWithCounts[] }) {
  const [qrFor, setQrFor] = useState<string | null>(null);

  return (
    <div className="border-border bg-card overflow-x-auto rounded-lg border">
      <table className="w-full text-left text-sm">
        <thead className="text-muted-foreground border-border border-b">
          <tr>
            <th className="px-4 py-3 font-medium">Líder</th>
            <th className="px-4 py-3 font-medium">Responde a</th>
            <th className="px-4 py-3 text-right font-medium">Votantes / meta</th>
            <th className="px-4 py-3 font-medium">Su link</th>
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody className="divide-border divide-y">
          {leaders.length === 0 && (
            <tr>
              <td colSpan={5} className="text-muted-foreground px-4 py-6 text-center">
                Aún no hay líderes activos.
              </td>
            </tr>
          )}
          {leaders.map((l) => {
            const url = leaderLinkUrl(l.referralCode);
            return (
              <tr key={l.id} className="align-top">
                <td className="px-4 py-3">
                  <p className="font-medium">{l.fullName}</p>
                  <p className="text-muted-foreground text-xs">
                    {[l.zone, l.phone, l._count.children > 0 && `${l._count.children} sublíderes`]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </td>
                <td className="px-4 py-3">{l.parent?.fullName ?? "—"}</td>
                <td className="px-4 py-3 text-right tabular-nums">
                  <Link to={routes.VotersRoute.to} className="text-primary hover:underline">
                    {formatNumber(l._count.voters)}
                  </Link>
                  {l.voteGoal > 0 && ` / ${formatNumber(l.voteGoal)}`}
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    <Button size="sm" variant="outline" onClick={() => copyText(url)}>
                      Copiar
                    </Button>
                    <Button size="sm" variant="outline" asChild>
                      <a
                        href={whatsappUrl(
                          `Hola ${l.fullName.split(" ")[0]}, este es tu link para inscribir a tu gente: ${url}`,
                        )}
                        target="_blank"
                        rel="noreferrer"
                      >
                        WhatsApp
                      </a>
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setQrFor(qrFor === l.id ? null : l.id)}>
                      QR
                    </Button>
                  </div>
                  {qrFor === l.id && (
                    <div className="mt-3 flex flex-col items-start gap-2">
                      <div className="rounded-md bg-white p-2">
                        <QRCodeSVG value={url} size={140} />
                      </div>
                      <span className="text-muted-foreground break-all text-xs">{url}</span>
                    </div>
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex flex-col items-end gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        if (confirm(`¿Cambiar el link de ${l.fullName}? El link anterior deja de funcionar.`)) {
                          regenerateLeaderLink({ id: l.id })
                            .then(() => toast({ title: "Link nuevo generado" }))
                            .catch((err) => toast({ title: errorMessage(err), variant: "destructive" }));
                        }
                      }}
                    >
                      Cambiar link
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive"
                      onClick={() => {
                        if (confirm(`¿Eliminar a ${l.fullName}? Sus votantes quedarán sin líder.`)) {
                          deleteLeader({ id: l.id });
                        }
                      }}
                    >
                      Eliminar
                    </Button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
