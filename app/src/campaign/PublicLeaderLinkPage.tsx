import { useState, type FormEvent } from "react";
import { useParams } from "react-router";
import {
  getPublicLeaderLink,
  registerViaLeaderLink,
  useQuery,
} from "wasp/client/operations";
import { Button } from "../client/components/ui/button";
import { TextField, errorMessage } from "./CampaignLayout";
import type { RegisterViaLinkResult } from "./leaderLinks";
import {
  CampaignBrandHeader,
  ConsentCheckbox,
  ErrorBox,
  PublicShell,
  SuccessCard,
} from "./PublicParts";

// Link único de un líder: /r/:code. Quien se registra aquí queda a su nombre.
export function PublicLeaderLinkPage() {
  const { code = "" } = useParams();
  const { data, isLoading, error } = useQuery(getPublicLeaderLink, { code });
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [result, setResult] = useState<RegisterViaLinkResult | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const text = (k: string) => ((f.get(k) as string) || "").trim() || undefined;
    setSending(true);
    setFailure(null);
    try {
      setResult(
        await registerViaLeaderLink({
          code,
          documentId: f.get("documentId") as string,
          fullName: f.get("fullName") as string,
          phone: text("phone"),
          neighborhood: text("neighborhood"),
          pollingStation: text("pollingStation"),
          pollingTable: text("pollingTable"),
          consent: f.get("consent") === "on",
        }),
      );
    } catch (err) {
      setFailure(errorMessage(err));
    } finally {
      setSending(false);
    }
  }

  return (
    <PublicShell>
      {isLoading && <p className="text-muted-foreground text-center">Cargando…</p>}
      {error && <ErrorBox>Este link no existe o fue cambiado. Pídele a tu líder el link actualizado.</ErrorBox>}
      {data && (
        <>
          <header className="space-y-4">
            <CampaignBrandHeader campaign={data.campaign} />
            <div className="text-center">
              <h1 className="text-2xl font-bold">Inscríbete y apoya la campaña</h1>
              <p className="text-muted-foreground mt-1 text-sm">
                Te invita <b>{data.leaderName}</b>
              </p>
            </div>
          </header>

          {!data.active ? (
            <p className="bg-muted rounded-md p-4 text-center">
              Este link todavía no está activo. Intenta más tarde.
            </p>
          ) : result ? (
            <SuccessCard
              title={
                result.status === "registered"
                  ? `¡Gracias, ${result.firstName}!`
                  : `${result.firstName}, ya estabas inscrito.`
              }
            >
              <p className="text-muted-foreground mt-1 text-sm">
                {result.status === "registered"
                  ? "Tu inscripción quedó registrada."
                  : "No hace falta que te inscribas de nuevo."}
              </p>
            </SuccessCard>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <TextField label="Cédula *" name="documentId" required inputMode="numeric" autoComplete="off" />
              <TextField label="Nombre completo *" name="fullName" required autoComplete="name" />
              <TextField label="Celular" name="phone" type="tel" autoComplete="tel" />
              <TextField label="Barrio o vereda" name="neighborhood" />
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <TextField label="Puesto de votación" name="pollingStation" />
                </div>
                <TextField label="Mesa" name="pollingTable" inputMode="numeric" />
              </div>
              <ConsentCheckbox candidateName={data.campaign.candidateName} />
              {failure && <ErrorBox>{failure}</ErrorBox>}
              <Button type="submit" size="lg" disabled={sending} className="h-12 w-full text-base">
                {sending ? "Enviando…" : "Inscribirme"}
              </Button>
            </form>
          )}
        </>
      )}
    </PublicShell>
  );
}
