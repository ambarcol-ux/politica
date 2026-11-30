import { useState, type FormEvent } from "react";
import {
  createLeader,
  deleteLeader,
  getLeaders,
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

export function LeadersPage() {
  const { data: leaders, isLoading, error } = useQuery(getLeaders);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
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

  return (
    <CampaignLayout
      title="Líderes"
      description="Coordinadores y líderes de zona, con su meta de votos."
      allowedRoles={MANAGER_ROLES}
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <form
          onSubmit={handleSubmit}
          className="border-border bg-card space-y-4 self-start rounded-lg border p-5"
        >
          <h2 className="text-lg font-semibold">Nuevo líder</h2>
          <Field label="Nombre completo *" name="fullName" required />
          <Field label="Cédula" name="documentId" inputMode="numeric" />
          <Field label="Teléfono" name="phone" type="tel" />
          <Field label="Zona (barrio, comuna o municipio)" name="zone" />
          <Field label="Meta de votos" name="voteGoal" type="number" min={0} defaultValue={0} />
          <div className="space-y-1.5">
            <Label htmlFor="parentId">Responde a</Label>
            <NativeSelect id="parentId" name="parentId" defaultValue="">
              <option value="">Nadie (coordinador principal)</option>
              {leaders?.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.fullName}
                </option>
              ))}
            </NativeSelect>
          </div>
          <Button type="submit" disabled={saving} className="w-full">
            {saving ? "Guardando…" : "Crear líder"}
          </Button>
        </form>

        <div className="lg:col-span-2">
          {isLoading && <p className="text-muted-foreground">Cargando…</p>}
          {error && <p className="text-destructive">{error.message}</p>}
          {leaders && (
            <div className="border-border bg-card overflow-x-auto rounded-lg border">
              <table className="w-full text-left text-sm">
                <thead className="text-muted-foreground border-border border-b">
                  <tr>
                    <th className="px-4 py-3 font-medium">Líder</th>
                    <th className="px-4 py-3 font-medium">Zona</th>
                    <th className="px-4 py-3 font-medium">Responde a</th>
                    <th className="px-4 py-3 text-right font-medium">Votantes / meta</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-border divide-y">
                  {leaders.length === 0 && (
                    <tr>
                      <td colSpan={5} className="text-muted-foreground px-4 py-6 text-center">
                        Aún no hay líderes.
                      </td>
                    </tr>
                  )}
                  {leaders.map((l) => (
                    <tr key={l.id}>
                      <td className="px-4 py-3">
                        <p className="font-medium">{l.fullName}</p>
                        <p className="text-muted-foreground text-xs">
                          {[l.phone, l._count.children > 0 && `${l._count.children} sublíderes`]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </td>
                      <td className="px-4 py-3">{l.zone ?? "—"}</td>
                      <td className="px-4 py-3">{l.parent?.fullName ?? "—"}</td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        <Link
                          to={routes.VotersRoute.to}
                          className="text-primary hover:underline"
                        >
                          {formatNumber(l._count.voters)}
                        </Link>
                        {l.voteGoal > 0 && ` / ${formatNumber(l.voteGoal)}`}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive"
                          onClick={() => {
                            if (
                              confirm(
                                `¿Eliminar a ${l.fullName}? Sus votantes quedarán sin líder.`,
                              )
                            ) {
                              deleteLeader({ id: l.id });
                            }
                          }}
                        >
                          Eliminar
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </CampaignLayout>
  );
}
