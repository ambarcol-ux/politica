import { QRCodeSVG } from "qrcode.react";
import { useState, type FormEvent } from "react";
import { useParams } from "react-router";
import {
  acceptLeaderInvitation,
  getPublicLeaderInvitation,
  useQuery,
} from "wasp/client/operations";
import { routes } from "wasp/client/router";
import { Button } from "../client/components/ui/button";
import { TextField, errorMessage } from "./CampaignLayout";
import type { AcceptInvitationResult } from "./leaderLinks";
import {
  CampaignBrandHeader,
  ConsentCheckbox,
  ErrorBox,
  PublicShell,
  SuccessCard,
} from "./PublicParts";

const STATE_MESSAGES = {
  usada: "Esta invitación ya se usó.",
  vencida: "Esta invitación venció. Pide una nueva a la campaña.",
  bloqueada:
    "Esta invitación se bloqueó por demasiados intentos con una cédula distinta. Pide una nueva a la campaña.",
} as const;

// Invitación personal de líder: /lider/:code. Solo sirve con la cédula del invitado.
export function PublicLeaderInvitePage() {
  const { code = "" } = useParams();
  const { data, isLoading, error } = useQuery(getPublicLeaderInvitation, { code });
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [result, setResult] = useState<AcceptInvitationResult | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const text = (k: string) => ((f.get(k) as string) || "").trim() || undefined;
    setSending(true);
    setFailure(null);
    try {
      setResult(
        await acceptLeaderInvitation({
          code,
          documentId: f.get("documentId") as string,
          fullName: f.get("fullName") as string,
          phone: text("phone"),
          zone: text("zone"),
          consent: f.get("consent") === "on",
        }),
      );
    } catch (err) {
      setFailure(errorMessage(err));
    } finally {
      setSending(false);
    }
  }

  const myLink =
    result &&
    `${window.location.origin}${routes.LeaderLinkRoute.build({ params: { code: result.referralCode } })}`;

  return (
    <PublicShell>
      {isLoading && <p className="text-muted-foreground text-center">Cargando…</p>}
      {error && <ErrorBox>Esta invitación no existe.</ErrorBox>}
      {data && (
        <>
          <header className="space-y-4">
            <CampaignBrandHeader campaign={data.campaign} />
            <div className="text-center">
              <h1 className="text-2xl font-bold">Inscripción de líderes</h1>
              <p className="text-muted-foreground mt-1 text-sm">
                Esta invitación es personal: solo funciona con la cédula de la
                persona invitada. Si quieres apoyar la campaña como
                simpatizante, pídele a tu líder su link de registro.
              </p>
            </div>
          </header>

          {result && myLink ? (
            <SuccessCard title={`¡Listo, ${result.firstName}!`}>
              <p className="text-muted-foreground mt-1 text-sm">
                Tu inscripción como líder quedó <b>pendiente de aprobación</b>.
                Cuando la campaña te apruebe, este será tu link para inscribir a
                tu gente. Guárdalo:
              </p>
              <p className="mt-3 break-all text-sm font-medium">{myLink}</p>
              <div className="mt-3 inline-block rounded-md bg-white p-2">
                <QRCodeSVG value={myLink} size={160} />
              </div>
            </SuccessCard>
          ) : data.state !== "vigente" ? (
            <p className="bg-muted rounded-md p-4 text-center">{STATE_MESSAGES[data.state]}</p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <TextField label="Tu cédula *" name="documentId" required inputMode="numeric" autoComplete="off" />
              <TextField label="Nombre completo *" name="fullName" required autoComplete="name" />
              <TextField label="Celular" name="phone" type="tel" autoComplete="tel" />
              <TextField label="Barrio o vereda donde trabajas" name="zone" />
              <ConsentCheckbox candidateName={data.campaign.candidateName} />
              {failure && <ErrorBox>{failure}</ErrorBox>}
              <Button type="submit" size="lg" disabled={sending} className="h-12 w-full text-base">
                {sending ? "Enviando…" : "Inscribirme como líder"}
              </Button>
            </form>
          )}
        </>
      )}
    </PublicShell>
  );
}
