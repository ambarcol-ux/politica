import { CalendarCheck, LayoutDashboard, UserCheck, Users } from "lucide-react";
import type { ReactNode } from "react";
import { NavLink } from "react-router";
import { routes } from "wasp/client/router";
import { cn } from "../client/utils";

const tabs = [
  { name: "Resumen", to: routes.CampaignRoute.to, icon: LayoutDashboard, end: true },
  { name: "Votantes", to: routes.VotersRoute.to, icon: Users, end: false },
  { name: "Líderes", to: routes.LeadersRoute.to, icon: UserCheck, end: false },
  { name: "Eventos", to: routes.EventsRoute.to, icon: CalendarCheck, end: false },
];

export function CampaignLayout({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <nav className="border-border mb-8 flex gap-1 overflow-x-auto border-b">
        {tabs.map((tab) => (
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
        {actions}
      </header>
      {children}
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
        "border-input bg-background focus-visible:ring-ring flex h-9 w-full rounded-md border px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1",
        props.className,
      )}
    />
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
