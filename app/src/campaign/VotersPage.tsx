import { useState, type FormEvent } from "react";
import {
  createVoter,
  deleteVoter,
  getLeaders,
  getVoters,
  updateVoter,
  useQuery,
} from "wasp/client/operations";
import { Button } from "../client/components/ui/button";
import { Input } from "../client/components/ui/input";
import { Label } from "../client/components/ui/label";
import { toast } from "../client/hooks/use-toast";
import { useDebounce } from "../client/hooks/useDebounce";
import {
  CampaignLayout,
  NativeSelect,
  TextField as Field,
  errorMessage,
  formatNumber,
  useCurrentCampaign,
} from "./CampaignLayout";
import { QRCodeSVG } from "qrcode.react";
import { copyText, leaderLinkUrl, whatsappUrl } from "./LeadersPage";
import {
  MANAGER_ROLES,
  VOTER_STATUSES,
  VOTER_STATUS_LABELS,
  type VoterStatus,
} from "./constants";

export function VotersPage() {
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [leaderId, setLeaderId] = useState("");
  const [status, setStatus] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const { data: current } = useCurrentCampaign();
  const isLeader = current?.role === "lider";
  const canDelete = !!current && MANAGER_ROLES.includes(current.role);

  const { data: allLeaders = [] } = useQuery(getLeaders);
  const leaders = allLeaders.filter((l) => l.status === "activo");
  const { data: voters, isLoading, error } = useQuery(getVoters, {
    search: debouncedSearch || undefined,
    leaderId: leaderId || undefined,
    status: (status || undefined) as VoterStatus | undefined,
  });

  return (
    <CampaignLayout
      title="Votantes"
      description={
        isLeader
          ? `Tus votantes como líder${current?.leaderName ? ` (${current.leaderName})` : ""}.`
          : "Base de simpatizantes con su puesto, mesa y líder que los trajo."
      }
      actions={
        <Button onClick={() => setShowForm((v) => !v)}>
          {showForm ? "Cerrar formulario" : "Nuevo votante"}
        </Button>
      }
    >
      {isLeader && current?.leaderReferralCode && (
        <MyLeaderLink
          code={current.leaderReferralCode}
          active={current.leaderStatus === "activo"}
        />
      )}
      {showForm && (
        <NewVoterForm
          leaders={leaders}
          showLeader={!isLeader}
          onCreated={() => setShowForm(false)}
        />
      )}

      <div className={`mb-4 grid gap-3 ${isLeader ? "sm:grid-cols-2" : "sm:grid-cols-3"}`}>
        <Input
          placeholder="Buscar por nombre, cédula o barrio"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {!isLeader && (
          <NativeSelect value={leaderId} onChange={(e) => setLeaderId(e.target.value)}>
            <option value="">Todos los líderes</option>
            {leaders.map((l) => (
              <option key={l.id} value={l.id}>
                {l.fullName}
              </option>
            ))}
          </NativeSelect>
        )}
        <NativeSelect value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Todos los estados</option>
          {VOTER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {VOTER_STATUS_LABELS[s]}
            </option>
          ))}
        </NativeSelect>
      </div>

      {isLoading && <p className="text-muted-foreground">Cargando…</p>}
      {error && <p className="text-destructive">{error.message}</p>}
      {voters && (
        <div className="border-border bg-card overflow-x-auto rounded-lg border">
          <table className="w-full text-left text-sm">
            <thead className="text-muted-foreground border-border border-b">
              <tr>
                <th className="px-4 py-3 font-medium">Nombre</th>
                <th className="px-4 py-3 font-medium">Cédula</th>
                <th className="px-4 py-3 font-medium">Teléfono</th>
                <th className="px-4 py-3 font-medium">Barrio</th>
                <th className="px-4 py-3 font-medium">Puesto / mesa</th>
                <th className="px-4 py-3 font-medium">Líder</th>
                <th className="px-4 py-3 font-medium">Estado</th>
                <th className="px-4 py-3 font-medium">Registró</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-border divide-y">
              {voters.length === 0 && (
                <tr>
                  <td colSpan={9} className="text-muted-foreground px-4 py-6 text-center">
                    No hay votantes con estos filtros.
                  </td>
                </tr>
              )}
              {voters.map((v) => (
                <tr key={v.id}>
                  <td className="px-4 py-3 font-medium">{v.fullName}</td>
                  <td className="px-4 py-3 tabular-nums">{v.documentId}</td>
                  <td className="px-4 py-3">{v.phone ?? "—"}</td>
                  <td className="px-4 py-3">{v.neighborhood ?? "—"}</td>
                  <td className="px-4 py-3">
                    {[v.pollingStation, v.pollingTable && `Mesa ${v.pollingTable}`]
                      .filter(Boolean)
                      .join(" · ") || "—"}
                  </td>
                  <td className="px-4 py-3">
                    {isLeader ? (
                      v.leader?.fullName ?? "—"
                    ) : (
                    <NativeSelect
                      className="min-w-36"
                      value={v.leaderId ?? ""}
                      onChange={(e) =>
                        updateVoter({ id: v.id, leaderId: e.target.value || null }).catch(
                          (err) => toast({ title: errorMessage(err), variant: "destructive" }),
                        )
                      }
                    >
                      <option value="">Sin líder</option>
                      {leaders.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.fullName}
                        </option>
                      ))}
                    </NativeSelect>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <NativeSelect
                      className="min-w-36"
                      value={v.status}
                      onChange={(e) =>
                        updateVoter({ id: v.id, status: e.target.value as VoterStatus }).catch(
                          (err) => toast({ title: errorMessage(err), variant: "destructive" }),
                        )
                      }
                    >
                      {VOTER_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {VOTER_STATUS_LABELS[s]}
                        </option>
                      ))}
                    </NativeSelect>
                  </td>
                  <td className="text-muted-foreground px-4 py-3 text-xs">
                    {v.source === "manual"
                      ? (v.registeredBy?.email ?? "A mano")
                      : (SOURCE_LABELS[v.source] ?? v.source)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {canDelete && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive"
                      onClick={() => {
                        if (confirm(`¿Eliminar a ${v.fullName}?`)) {
                          deleteVoter({ id: v.id });
                        }
                      }}
                    >
                      Eliminar
                    </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {voters.length > 0 && (
            <p className="text-muted-foreground border-border border-t px-4 py-2 text-xs">
              {formatNumber(voters.length)} votantes
              {voters.length === 500 && " (se muestran los 500 más recientes)"}
            </p>
          )}
        </div>
      )}
    </CampaignLayout>
  );
}

function NewVoterForm({
  leaders,
  showLeader,
  onCreated,
}: {
  leaders: { id: string; fullName: string }[];
  showLeader: boolean;
  onCreated: () => void;
}) {
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const text = (k: string) => (f.get(k) as string) || undefined;
    setSaving(true);
    try {
      await createVoter({
        documentId: f.get("documentId") as string,
        fullName: f.get("fullName") as string,
        phone: text("phone"),
        neighborhood: text("neighborhood"),
        pollingStation: text("pollingStation"),
        pollingTable: text("pollingTable"),
        leaderId: text("leaderId") ?? null,
        status: f.get("status") as VoterStatus,
      });
      toast({ title: "Votante registrado" });
      form.reset();
      onCreated();
    } catch (err) {
      toast({ title: errorMessage(err), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="border-border bg-card mb-6 grid gap-4 rounded-lg border p-5 sm:grid-cols-2 lg:grid-cols-4"
    >
      <Field label="Cédula *" name="documentId" required inputMode="numeric" />
      <Field label="Nombre completo *" name="fullName" required />
      <Field label="Teléfono" name="phone" type="tel" />
      <Field label="Barrio / vereda" name="neighborhood" />
      <Field label="Puesto de votación" name="pollingStation" />
      <Field label="Mesa" name="pollingTable" />
      {showLeader && (
      <div className="space-y-1.5">
        <Label htmlFor="leaderId">Líder</Label>
        <NativeSelect id="leaderId" name="leaderId" defaultValue="">
          <option value="">Sin líder</option>
          {leaders.map((l) => (
            <option key={l.id} value={l.id}>
              {l.fullName}
            </option>
          ))}
        </NativeSelect>
      </div>
      )}
      <div className="space-y-1.5">
        <Label htmlFor="status">Estado</Label>
        <NativeSelect id="status" name="status" defaultValue="simpatizante">
          {VOTER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {VOTER_STATUS_LABELS[s]}
            </option>
          ))}
        </NativeSelect>
      </div>
      <div className="sm:col-span-2 lg:col-span-4">
        <Button type="submit" disabled={saving}>
          {saving ? "Guardando…" : "Guardar votante"}
        </Button>
      </div>
    </form>
  );
}

const SOURCE_LABELS: Record<string, string> = {
  qr_evento: "QR del evento",
  link_lider: "Link del líder",
  inscripcion_lider: "Inscripción de líder",
};

// El líder ve su link único para compartir con su gente.
function MyLeaderLink({ code, active }: { code: string; active: boolean }) {
  const [showQr, setShowQr] = useState(false);
  const url = leaderLinkUrl(code);
  return (
    <div className="border-border bg-card mb-6 rounded-lg border p-5">
      <h2 className="font-semibold">Tu link para inscribir a tu gente</h2>
      {active ? (
        <>
          <p className="text-muted-foreground mt-1 text-sm">
            Compártelo por WhatsApp o muestra el QR. Todo el que se registre con
            él queda a tu nombre.
          </p>
          <p className="mt-3 break-all text-sm font-medium">{url}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => copyText(url)}>
              Copiar
            </Button>
            <Button size="sm" variant="outline" asChild>
              <a
                href={whatsappUrl(`Inscríbete para apoyar la campaña: ${url}`)}
                target="_blank"
                rel="noreferrer"
              >
                Enviar por WhatsApp
              </a>
            </Button>
            <Button size="sm" variant="outline" onClick={() => setShowQr((v) => !v)}>
              {showQr ? "Ocultar QR" : "Ver QR"}
            </Button>
          </div>
          {showQr && (
            <div className="mt-3 inline-block rounded-md bg-white p-3">
              <QRCodeSVG value={url} size={180} />
            </div>
          )}
        </>
      ) : (
        <p className="text-muted-foreground mt-1 text-sm">
          Tu inscripción como líder está pendiente de aprobación. Cuando la
          aprueben, tu link aparecerá aquí.
        </p>
      )}
    </div>
  );
}
