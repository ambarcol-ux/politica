import {
  CalendarCheck,
  LayoutDashboard,
  Settings,
  UserCheck,
  Users,
} from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { NavLink } from "react-router";
import {
  createCampaign,
  getCurrentCampaign,
  switchCampaign,
  useQuery,
} from "wasp/client/operations";
import { routes } from "wasp/client/router";
import { Button } from "../client/components/ui/button";
import { Input } from "../client/components/ui/input";
import { Label } from "../client/components/ui/label";
import { toast } from "../client/hooks/use-toast";
import { cn } from "../client/utils";
import {
  MANAGER_ROLES,
  OFFICES,
  OFFICE_LABELS,
  officeLabel,
  roleLabel,
  type Office,
  type Role,
} from "./constants";

const ALL: readonly Role[] = ["owner", "coordinador", "digitador", "lider"];

const tabs = [
  { name: "Resumen", to: routes.CampaignRoute.to, icon: LayoutDashboard, end: true, roles: ALL },
  { name: "Votantes", to: routes.VotersRoute.to, icon: Users, end: false, roles: ALL },
  { name: "Líderes", to: routes.LeadersRoute.to, icon: UserCheck, end: false, roles: MANAGER_ROLES },
  { name: "Eventos", to: routes.EventsRoute.to, icon: CalendarCheck, end: false, roles: MANAGER_ROLES },
  { name: "Equipo y ajustes", to: routes.CampaignSettingsRoute.to, icon: Settings, end: false, roles: ALL },
];

// La campaña activa y el rol del usuario. Las páginas lo usan para mostrar u
// ocultar acciones; el servidor vuelve a verificar todo.
export function useCurrentCampaign() {
  return useQuery(getCurrentCampaign);
}

export function CampaignLayout({
  title,
  description,
  actions,
  allowedRoles,
  children,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  allowedRoles?: readonly Role[];
  children: ReactNode;
}) {
  const { data: current, isLoading, error } = useCurrentCampaign();

  if (isLoading) {
    return <Shell><p className="text-muted-foreground">Cargando…</p></Shell>;
  }
  if (error) {
    return <Shell><p className="text-destructive">{error.message}</p></Shell>;
  }
  if (!current) {
    return <Shell><CreateCampaignForm /></Shell>;
  }

  const { campaign, role, memberships } = current;
  const allowed = !allowedRoles || allowedRoles.includes(role);

  return (
    <Shell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-muted-foreground text-xs uppercase tracking-wide">
            {officeLabel(campaign.office)}
            {campaign.municipality && ` · ${campaign.municipality}`}
            {campaign.department && `, ${campaign.department}`}
          </p>
          <p className="text-foreground text-lg font-semibold">
            {campaign.candidateName}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="bg-muted text-muted-foreground rounded-full px-3 py-1 text-xs font-medium">
            {roleLabel(role)}
          </span>
          {memberships.length > 1 && (
            <NativeSelect
              aria-label="Cambiar de campaña"
              className="w-auto"
              value={campaign.id}
              onChange={async (e) => {
                await switchCampaign({ campaignId: e.target.value });
                window.location.reload();
              }}
            >
              {memberships.map((m) => (
                <option key={m.campaignId} value={m.campaignId}>
                  {m.name} — {m.candidateName}
                </option>
              ))}
            </NativeSelect>
          )}
        </div>
      </div>

      <nav className="border-border mb-8 flex gap-1 overflow-x-auto border-b">
        {tabs
          .filter((tab) => tab.roles.includes(role))
          .map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                cn(
                  "-mb-px flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-2 text-sm font-medium",
                  isActive
                    ? "border-primary text-foreground"
                    : "text-muted-foreground hover:text-foreground border-transparent",
                )
              }
            >
              <tab.icon className="size-4" />
              {tab.name}
            </NavLink>
          ))}
      </nav>

      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-foreground text-3xl font-bold tracking-tight">
            {title}
          </h1>
          {description && (
            <p className="text-muted-foreground mt-1">{description}</p>
          )}
        </div>
        {allowed && actions}
      </header>
      {allowed ? (
        children
      ) : (
        <p className="bg-muted rounded-lg p-6 text-center">
          Tu rol ({roleLabel(role)}) no tiene acceso a esta sección.
        </p>
      )}
    </Shell>
  );
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">{children}</div>
  );
}

export function CampaignFields({
  defaults,
  disabled,
}: {
  defaults?: {
    name?: string;
    candidateName?: string;
    office?: string;
    municipality?: string | null;
    department?: string | null;
    slogan?: string | null;
  };
  disabled?: boolean;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <TextField label="Nombre del candidato *" name="candidateName" required defaultValue={defaults?.candidateName} disabled={disabled} />
      <TextField label="Nombre corto de la campaña *" name="name" required placeholder="Ej.: Alcaldía 2027" defaultValue={defaults?.name} disabled={disabled} />
      <div className="space-y-1.5">
        <Label htmlFor="office">Cargo *</Label>
        <NativeSelect id="office" name="office" defaultValue={defaults?.office ?? "alcaldia"} disabled={disabled}>
          {OFFICES.map((o) => (
            <option key={o} value={o}>
              {OFFICE_LABELS[o]}
            </option>
          ))}
        </NativeSelect>
      </div>
      <TextField label="Municipio" name="municipality" placeholder="Ej.: San Martín" defaultValue={defaults?.municipality ?? ""} disabled={disabled} />
      <TextField label="Departamento" name="department" placeholder="Ej.: Meta" defaultValue={defaults?.department ?? ""} disabled={disabled} />
      <TextField label="Eslogan" name="slogan" defaultValue={defaults?.slogan ?? ""} disabled={disabled} />
    </div>
  );
}

export function readCampaignForm(form: HTMLFormElement) {
  const f = new FormData(form);
  const text = (k: string) => ((f.get(k) as string) || "").trim() || undefined;
  return {
    name: text("name") ?? "",
    candidateName: text("candidateName") ?? "",
    office: (f.get("office") as Office) ?? "otro",
    municipality: text("municipality"),
    department: text("department"),
    slogan: text("slogan"),
  };
}

function CreateCampaignForm() {
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    try {
      await createCampaign(readCampaignForm(e.currentTarget));
      window.location.reload();
    } catch (err) {
      toast({ title: errorMessage(err), variant: "destructive" });
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-foreground text-3xl font-bold tracking-tight">
        Crea tu campaña
      </h1>
      <p className="text-muted-foreground mt-2">
        Tu cuenta todavía no pertenece a ninguna campaña. Si alguien de tu
        equipo ya la creó, pídele que te agregue desde "Equipo y ajustes".
        Si eres el candidato o el dueño, créala aquí.
      </p>
      <form
        onSubmit={handleSubmit}
        className="border-border bg-card mt-6 space-y-6 rounded-lg border p-6"
      >
        <CampaignFields />
        <Button type="submit" disabled={saving}>
          {saving ? "Creando…" : "Crear campaña"}
        </Button>
      </form>
    </div>
  );
}

// <select> nativo con el mismo estilo que <Input>: más simple en celular.
export function NativeSelect(
  props: React.SelectHTMLAttributes<HTMLSelectElement>,
) {
  return (
    <select
      {...props}
      className={cn(
        "border-input bg-background focus-visible:ring-ring flex h-9 w-full rounded-md border px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 disabled:opacity-60",
        props.className,
      )}
    />
  );
}

export function TextField({
  label,
  name,
  ...props
}: { label: string; name: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} {...props} />
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
}) {
  return (
    <div className="border-border bg-card rounded-lg border p-5">
      <p className="text-muted-foreground text-sm">{label}</p>
      <p className="text-foreground mt-1 text-3xl font-semibold tabular-nums">
        {value}
      </p>
      {hint && <p className="text-muted-foreground mt-1 text-xs">{hint}</p>}
    </div>
  );
}

export function errorMessage(error: unknown) {
  if (error && typeof error === "object" && "message" in error) {
    return String((error as { message: unknown }).message);
  }
  return "Ocurrió un error.";
}

export const formatNumber = (n: number) => n.toLocaleString("es-CO");
