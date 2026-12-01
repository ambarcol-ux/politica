import { useState, type FormEvent } from "react";
import {
  addCampaignMember,
  changeMyPassword,
  getCampaignMembers,
  getLeaders,
  removeCampaignMember,
  updateCampaign,
  updateCampaignMember,
  useQuery,
} from "wasp/client/operations";
import { Button } from "../client/components/ui/button";
import { Label } from "../client/components/ui/label";
import { toast } from "../client/hooks/use-toast";
import {
  CampaignFields,
  CampaignLayout,
  NativeSelect,
  TextField,
  errorMessage,
  readCampaignForm,
  useCurrentCampaign,
} from "./CampaignLayout";
import {
  MANAGER_ROLES,
  ROLES,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  type Role,
} from "./constants";
import type { AddMemberResult } from "./team";

export function CampaignSettingsPage() {
  const { data: current } = useCurrentCampaign();
  const canManageTeam = !!current && MANAGER_ROLES.includes(current.role);

  return (
    <CampaignLayout
      title="Equipo y ajustes"
      description="Datos de la campaña, quién tiene acceso y tu contraseña."
    >
      <div className="space-y-8">
        {current && <CampaignDataSection isOwner={current.role === "owner"} />}
        {canManageTeam && current && <TeamSection myRole={current.role} />}
        <PasswordSection />
      </div>
    </CampaignLayout>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-border bg-card rounded-lg border p-6">
      <h2 className="text-lg font-semibold">{title}</h2>
      {description && (
        <p className="text-muted-foreground mt-1 text-sm">{description}</p>
      )}
      <div className="mt-5">{children}</div>
    </section>
  );
}

function CampaignDataSection({ isOwner }: { isOwner: boolean }) {
  const { data: current } = useCurrentCampaign();
  const [saving, setSaving] = useState(false);
  if (!current) return null;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    try {
      await updateCampaign(readCampaignForm(e.currentTarget));
      toast({ title: "Datos de la campaña guardados" });
    } catch (err) {
      toast({ title: errorMessage(err), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Section
      title="Datos de la campaña"
      description={
        isOwner
          ? "Aparecen en el encabezado y en la página pública del QR de cada evento."
          : "Solo el dueño de la campaña puede cambiarlos."
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <CampaignFields
          key={current.campaign.id}
          defaults={current.campaign}
          disabled={!isOwner}
        />
        {isOwner && (
          <Button type="submit" disabled={saving}>
            {saving ? "Guardando…" : "Guardar cambios"}
          </Button>
        )}
      </form>
    </Section>
  );
}

function TeamSection({ myRole }: { myRole: Role }) {
  const { data: members, isLoading, error } = useQuery(getCampaignMembers);
  const { data: allLeaders = [] } = useQuery(getLeaders);
  const leaders = allLeaders.filter((l) => l.status === "activo");
  const [role, setRole] = useState<Role>("digitador");
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState<AddMemberResult | null>(null);

  // Un coordinador solo asigna digitadores y líderes.
  const assignableRoles: readonly Role[] =
    myRole === "owner" ? ROLES : ["digitador", "lider"];
  const canEdit = (r: Role) => assignableRoles.includes(r);

  async function handleAdd(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setSaving(true);
    setCreated(null);
    try {
      const result = await addCampaignMember({
        email: f.get("email") as string,
        role,
        leaderId: role === "lider" ? (f.get("leaderId") as string) || null : null,
      });
      setCreated(result);
      form.reset();
      setRole("digitador");
    } catch (err) {
      toast({ title: errorMessage(err), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Section
      title="Equipo"
      description="Cada persona entra con su propio correo y contraseña. Así se sabe quién registró a cada votante."
    >
      <form
        onSubmit={handleAdd}
        className="bg-muted/40 grid items-end gap-4 rounded-lg p-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <TextField label="Correo *" name="email" type="email" required />
        <div className="space-y-1.5">
          <Label htmlFor="role">Rol *</Label>
          <NativeSelect
            id="role"
            value={role}
            onChange={(e) => setRole(e.target.value as Role)}
          >
            {assignableRoles.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </NativeSelect>
        </div>
        {role === "lider" ? (
          <div className="space-y-1.5">
            <Label htmlFor="leaderId">Ficha de líder *</Label>
            <NativeSelect id="leaderId" name="leaderId" required defaultValue="">
              <option value="" disabled>
                {leaders.length ? "Elige el líder" : "Primero crea el líder"}
              </option>
              {leaders.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.fullName}
                </option>
              ))}
            </NativeSelect>
          </div>
        ) : (
          <div />
        )}
        <Button type="submit" disabled={saving}>
          {saving ? "Agregando…" : "Agregar al equipo"}
        </Button>
        <p className="text-muted-foreground text-xs sm:col-span-2 lg:col-span-4">
          {ROLE_DESCRIPTIONS[role]}
        </p>
      </form>

      {created && (
        <div className="mt-4 rounded-lg border border-green-300 bg-green-50 p-4 text-sm text-green-900 dark:border-green-800 dark:bg-green-950/40 dark:text-green-200">
          {created.temporaryPassword ? (
            <>
              <p className="font-semibold">Cuenta creada para {created.email}</p>
              <p className="mt-1">
                Contraseña temporal:{" "}
                <code className="rounded bg-white px-2 py-0.5 text-base font-semibold tracking-wider dark:bg-black/40">
                  {created.temporaryPassword}
                </code>
              </p>
              <p className="mt-2">
                Cópiala ahora: no se vuelve a mostrar. Envíasela a la persona y
                pídele que la cambie en "Equipo y ajustes" al entrar.
              </p>
            </>
          ) : (
            <p>
              {created.email} ya tenía cuenta: ahora también tiene acceso a esta
              campaña con su contraseña de siempre.
            </p>
          )}
        </div>
      )}

      {isLoading && <p className="text-muted-foreground mt-4">Cargando…</p>}
      {error && <p className="text-destructive mt-4">{error.message}</p>}
      {members && (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-muted-foreground border-border border-b">
              <tr>
                <th className="py-2 pr-4 font-medium">Correo</th>
                <th className="py-2 pr-4 font-medium">Rol</th>
                <th className="py-2 pr-4 font-medium">Ficha de líder</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody className="divide-border divide-y">
              {members.map((m) => (
                <tr key={m.id}>
                  <td className="py-3 pr-4">
                    {m.email}
                    {m.isMe && <span className="text-muted-foreground"> (tú)</span>}
                  </td>
                  <td className="py-3 pr-4">
                    {canEdit(m.role) && !m.isMe ? (
                      <NativeSelect
                        className="min-w-40"
                        value={m.role}
                        onChange={(e) => {
                          const newRole = e.target.value as Role;
                          if (newRole === "lider" && !m.leader) {
                            toast({
                              title: "Para pasarlo a líder, quítalo y agrégalo de nuevo eligiendo su ficha.",
                            });
                            return;
                          }
                          updateCampaignMember({
                            id: m.id,
                            role: newRole,
                            leaderId: newRole === "lider" ? m.leader?.id : null,
                          }).catch((err) =>
                            toast({ title: errorMessage(err), variant: "destructive" }),
                          );
                        }}
                      >
                        {assignableRoles.map((r) => (
                          <option key={r} value={r}>
                            {ROLE_LABELS[r]}
                          </option>
                        ))}
                      </NativeSelect>
                    ) : (
                      ROLE_LABELS[m.role]
                    )}
                  </td>
                  <td className="py-3 pr-4">{m.leader?.fullName ?? "—"}</td>
                  <td className="py-3 text-right">
                    {canEdit(m.role) && !m.isMe && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive"
                        onClick={() => {
                          if (confirm(`¿Quitar a ${m.email} de la campaña?`)) {
                            removeCampaignMember({ id: m.id }).catch((err) =>
                              toast({ title: errorMessage(err), variant: "destructive" }),
                            );
                          }
                        }}
                      >
                        Quitar
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Section>
  );
}

function PasswordSection() {
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const newPassword = f.get("newPassword") as string;
    if (newPassword !== f.get("confirmPassword")) {
      toast({ title: "Las contraseñas nuevas no coinciden.", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      await changeMyPassword({
        currentPassword: f.get("currentPassword") as string,
        newPassword,
      });
      toast({ title: "Contraseña cambiada" });
      form.reset();
    } catch (err) {
      toast({ title: errorMessage(err), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Section
      title="Mi contraseña"
      description="Mínimo 8 caracteres y al menos un número."
    >
      <form onSubmit={handleSubmit} className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <TextField label="Contraseña actual" name="currentPassword" type="password" required autoComplete="current-password" />
        <TextField label="Contraseña nueva" name="newPassword" type="password" required minLength={8} autoComplete="new-password" />
        <TextField label="Repite la nueva" name="confirmPassword" type="password" required minLength={8} autoComplete="new-password" />
        <Button type="submit" disabled={saving}>
          {saving ? "Cambiando…" : "Cambiar contraseña"}
        </Button>
      </form>
    </Section>
  );
}
