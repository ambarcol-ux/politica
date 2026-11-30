import { getCampaignSummary, useQuery } from "wasp/client/operations";
import { Link, routes } from "wasp/client/router";
import { Button } from "../client/components/ui/button";
import { Progress } from "../client/components/ui/progress";
import { CampaignLayout, StatCard, formatNumber } from "./CampaignLayout";

export function CampaignDashboardPage() {
  const { data, isLoading, error } = useQuery(getCampaignSummary);

  return (
    <CampaignLayout
      title="Resumen de campaña"
      description="Cómo va la base de votantes frente a las metas de los líderes."
      actions={
        <Button asChild>
          <Link to={routes.VotersRoute.to}>Registrar votante</Link>
        </Button>
      }
    >
      {isLoading && <p className="text-muted-foreground">Cargando…</p>}
      {error && <p className="text-destructive">{error.message}</p>}
      {data && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard
              label="Votantes registrados"
              value={formatNumber(data.totalVoters)}
              hint={
                data.totalVoteGoal > 0
                  ? `Meta de líderes: ${formatNumber(data.totalVoteGoal)}`
                  : undefined
              }
            />
            <StatCard
              label="Votos confirmados"
              value={formatNumber(
                (data.byStatus.confirmado ?? 0) + (data.byStatus.voto ?? 0),
              )}
              hint={`Ya votaron: ${formatNumber(data.byStatus.voto ?? 0)}`}
            />
            <StatCard label="Líderes" value={formatNumber(data.totalLeaders)} />
            <StatCard
              label="Asistencias a eventos"
              value={formatNumber(data.totalAttendances)}
              hint={`${formatNumber(data.totalEvents)} eventos`}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <section className="border-border bg-card rounded-lg border p-5 lg:col-span-2">
              <h2 className="mb-4 text-lg font-semibold">Avance por líder</h2>
              {data.leaders.length === 0 ? (
                <p className="text-muted-foreground text-sm">
                  Aún no hay líderes.{" "}
                  <Link to={routes.LeadersRoute.to} className="text-primary underline">
                    Crea el primero
                  </Link>
                  .
                </p>
              ) : (
                <ul className="space-y-4">
                  {data.leaders.map((l) => {
                    const pct =
                      l.voteGoal > 0
                        ? Math.min(100, Math.round((l.voters / l.voteGoal) * 100))
                        : 0;
                    return (
                      <li key={l.id}>
                        <div className="mb-1 flex justify-between gap-2 text-sm">
                          <span className="font-medium">
                            {l.fullName}
                            {l.zone && (
                              <span className="text-muted-foreground font-normal">
                                {" "}
                                · {l.zone}
                              </span>
                            )}
                          </span>
                          <span className="text-muted-foreground tabular-nums">
                            {formatNumber(l.voters)}
                            {l.voteGoal > 0 && ` / ${formatNumber(l.voteGoal)}`}
                            {" · "}
                            {formatNumber(l.confirmed)} confirmados
                          </span>
                        </div>
                        <Progress value={pct} />
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section className="border-border bg-card rounded-lg border p-5">
              <h2 className="mb-4 text-lg font-semibold">Barrios con más votantes</h2>
              {data.topNeighborhoods.length === 0 ? (
                <p className="text-muted-foreground text-sm">Sin datos de barrio.</p>
              ) : (
                <ul className="divide-border divide-y text-sm">
                  {data.topNeighborhoods.map((h) => (
                    <li key={h.neighborhood} className="flex justify-between py-2">
                      <span>{h.neighborhood}</span>
                      <span className="text-muted-foreground tabular-nums">
                        {formatNumber(h.voters)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}
    </CampaignLayout>
  );
}
