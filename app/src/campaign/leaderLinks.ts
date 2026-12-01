import type { Campaign } from "wasp/entities";
import { HttpError } from "wasp/server";
import type {
  AcceptLeaderInvitation,
  ApproveLeader,
  ConvertLeaderToVoter,
  CreateLeaderInvitation,
  GetLeaderInvitations,
  GetPublicLeaderInvitation,
  GetPublicLeaderLink,
  RegisterViaLeaderLink,
  RegenerateLeaderLink,
  RejectLeader,
  RevokeLeaderInvitation,
} from "wasp/server/operations";
import * as z from "zod";
import { ensureArgsSchemaOrThrowHttpError } from "../server/validation";
import { requireMembership } from "./access";
import { newInvitationCode, newReferralCode } from "./codes";
import { MANAGER_ROLES } from "./constants";

const INVITATION_DAYS = 7;
const MAX_FAILED_ATTEMPTS = 5;

const optionalText = z
  .string()
  .trim()
  .max(200)
  .optional()
  .transform((v) => (v ? v : undefined));

const documentIdSchema = z
  .string()
  .transform((v) => v.replace(/\D/g, ""))
  .pipe(z.string().min(4, "Cédula no válida").max(15, "Cédula no válida"));

// La autorización de datos (Ley 1581) es obligatoria en los formularios públicos.
const consentSchema = z
  .boolean()
  .refine((v) => v === true, {
    error: "Debes autorizar el tratamiento de tus datos para continuar.",
  });

type CampaignBrand = Pick<
  Campaign,
  "candidateName" | "office" | "municipality" | "slogan"
>;
const brandSelect = {
  candidateName: true,
  office: true,
  municipality: true,
  slogan: true,
} as const;

//#region Invitaciones de líder (privado)

const createInvitationSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  documentId: documentIdSchema,
  parentId: z.string().uuid().optional().nullable(),
});

export const createLeaderInvitation: CreateLeaderInvitation<
  z.input<typeof createInvitationSchema>,
  { code: string }
> = async (rawArgs, context) => {
  const m = await requireMembership(context, MANAGER_ROLES);
  const data = ensureArgsSchemaOrThrowHttpError(createInvitationSchema, rawArgs);

  if (data.parentId) {
    const parent = await context.entities.Leader.findFirst({
      where: { id: data.parentId, campaignId: m.campaignId, status: "activo" },
    });
    if (!parent) throw new HttpError(404, "Líder no encontrado.");
  }
  const alreadyLeader = await context.entities.Leader.findFirst({
    where: { campaignId: m.campaignId, documentId: data.documentId },
  });
  if (alreadyLeader) {
    throw new HttpError(409, `La cédula ${data.documentId} ya es líder de la campaña.`);
  }

  const invitation = await context.entities.LeaderInvitation.create({
    data: {
      campaignId: m.campaignId,
      code: newInvitationCode(),
      fullName: data.fullName,
      documentId: data.documentId,
      parentId: data.parentId ?? null,
      createdById: m.userId,
      expiresAt: new Date(Date.now() + INVITATION_DAYS * 86_400_000),
    },
  });
  return { code: invitation.code };
};

export type InvitationRow = {
  id: string;
  code: string;
  fullName: string;
  documentId: string;
  expiresAt: Date;
  state: "vigente" | "vencida" | "bloqueada";
};

// Solo las que todavía no se han usado.
export const getLeaderInvitations: GetLeaderInvitations<
  void,
  InvitationRow[]
> = async (_args, context) => {
  const m = await requireMembership(context, MANAGER_ROLES);
  const invitations = await context.entities.LeaderInvitation.findMany({
    where: { campaignId: m.campaignId, usedAt: null },
    orderBy: { createdAt: "desc" },
  });
  const now = Date.now();
  return invitations.map((i) => ({
    id: i.id,
    code: i.code,
    fullName: i.fullName,
    documentId: i.documentId,
    expiresAt: i.expiresAt,
    state:
      i.failedAttempts >= MAX_FAILED_ATTEMPTS
        ? "bloqueada"
        : i.expiresAt.getTime() < now
          ? "vencida"
          : "vigente",
  }));
};

export const revokeLeaderInvitation: RevokeLeaderInvitation<
  { id: string },
  void
> = async (rawArgs, context) => {
  const m = await requireMembership(context, MANAGER_ROLES);
  const { id } = ensureArgsSchemaOrThrowHttpError(
    z.object({ id: z.string().uuid() }),
    rawArgs,
  );
  await context.entities.LeaderInvitation.deleteMany({
    where: { id, campaignId: m.campaignId, usedAt: null },
  });
};

//#endregion

//#region Invitación de líder (página pública /lider/:code)

export type PublicLeaderInvitation = {
  state: "vigente" | "usada" | "vencida" | "bloqueada";
  campaign: CampaignBrand;
};

export const getPublicLeaderInvitation: GetPublicLeaderInvitation<
  { code: string },
  PublicLeaderInvitation
> = async (rawArgs, context) => {
  const { code } = ensureArgsSchemaOrThrowHttpError(
    z.object({ code: z.string().min(8).max(40) }),
    rawArgs,
  );
  const invitation = await context.entities.LeaderInvitation.findUnique({
    where: { code },
    include: { campaign: { select: brandSelect } },
  });
  if (!invitation) throw new HttpError(404, "Esta invitación no existe.");
  return {
    state: invitationState(invitation),
    campaign: invitation.campaign,
  };
};

function invitationState(i: {
  usedAt: Date | null;
  expiresAt: Date;
  failedAttempts: number;
}): PublicLeaderInvitation["state"] {
  if (i.usedAt) return "usada";
  if (i.failedAttempts >= MAX_FAILED_ATTEMPTS) return "bloqueada";
  if (i.expiresAt.getTime() < Date.now()) return "vencida";
  return "vigente";
}

const acceptInvitationSchema = z.object({
  code: z.string().min(8).max(40),
  documentId: documentIdSchema,
  fullName: z.string().trim().min(2).max(120),
  phone: optionalText,
  zone: optionalText,
  consent: consentSchema,
});

export type AcceptInvitationResult = {
  referralCode: string;
  firstName: string;
};

export const acceptLeaderInvitation: AcceptLeaderInvitation<
  z.input<typeof acceptInvitationSchema>,
  AcceptInvitationResult
> = async (rawArgs, context) => {
  const args = ensureArgsSchemaOrThrowHttpError(acceptInvitationSchema, rawArgs);
  const invitation = await context.entities.LeaderInvitation.findUnique({
    where: { code: args.code },
  });
  if (!invitation) throw new HttpError(404, "Esta invitación no existe.");

  const state = invitationState(invitation);
  if (state === "usada") throw new HttpError(410, "Esta invitación ya se usó.");
  if (state === "vencida") {
    throw new HttpError(410, "Esta invitación venció. Pide una nueva a la campaña.");
  }
  if (state === "bloqueada") {
    throw new HttpError(
      423,
      "Esta invitación se bloqueó por demasiados intentos. Pide una nueva a la campaña.",
    );
  }

  // Solo la persona invitada puede usarla: su cédula tiene que coincidir.
  if (args.documentId !== invitation.documentId) {
    await context.entities.LeaderInvitation.update({
      where: { id: invitation.id },
      data: { failedAttempts: { increment: 1 } },
    });
    throw new HttpError(
      403,
      "Este link es para inscribir a un líder en particular y tu cédula no coincide. Si quieres apoyar la campaña, pídele a tu líder su link de registro.",
    );
  }

  // Marcarla usada de forma atómica: si llegan dos envíos a la vez, solo uno gana.
  const { count } = await context.entities.LeaderInvitation.updateMany({
    where: { id: invitation.id, usedAt: null },
    data: { usedAt: new Date() },
  });
  if (count === 0) throw new HttpError(410, "Esta invitación ya se usó.");

  const leader = await context.entities.Leader.create({
    data: {
      campaignId: invitation.campaignId,
      fullName: args.fullName,
      documentId: args.documentId,
      phone: args.phone,
      zone: args.zone,
      parentId: invitation.parentId,
      status: "pendiente",
      referralCode: newReferralCode(),
    },
  });
  await context.entities.LeaderInvitation.update({
    where: { id: invitation.id },
    data: { leaderId: leader.id },
  });
  return {
    referralCode: leader.referralCode,
    firstName: leader.fullName.split(" ")[0],
  };
};

//#endregion

//#region Aprobar, rechazar y convertir líderes pendientes

const idSchema = z.object({ id: z.string().uuid() });

async function findPendingLeader(
  id: string,
  campaignId: string,
  leaderEntity: { findFirst: (args: any) => Promise<any> },
) {
  const leader = await leaderEntity.findFirst({
    where: { id, campaignId, status: "pendiente" },
  });
  if (!leader) throw new HttpError(404, "No hay un líder pendiente con ese id.");
  return leader as {
    id: string;
    fullName: string;
    documentId: string | null;
    phone: string | null;
    zone: string | null;
    parentId: string | null;
  };
}

export const approveLeader: ApproveLeader<{ id: string }, void> = async (
  rawArgs,
  context,
) => {
  const m = await requireMembership(context, MANAGER_ROLES);
  const { id } = ensureArgsSchemaOrThrowHttpError(idSchema, rawArgs);
  await findPendingLeader(id, m.campaignId, context.entities.Leader);
  await context.entities.Leader.update({
    where: { id },
    data: { status: "activo" },
  });
};

export const rejectLeader: RejectLeader<{ id: string }, void> = async (
  rawArgs,
  context,
) => {
  const m = await requireMembership(context, MANAGER_ROLES);
  const { id } = ensureArgsSchemaOrThrowHttpError(idSchema, rawArgs);
  await findPendingLeader(id, m.campaignId, context.entities.Leader);
  await context.entities.Leader.delete({ where: { id } });
};

/**
 * "Era un votante": la persona se inscribió como líder pero es simpatizante.
 * Se pasa a votantes con sus datos, asignada al líder al que iba a responder,
 * y se borra la ficha de líder.
 */
export const convertLeaderToVoter: ConvertLeaderToVoter<
  { id: string },
  { voterCreated: boolean }
> = async (rawArgs, context) => {
  const m = await requireMembership(context, MANAGER_ROLES);
  const { id } = ensureArgsSchemaOrThrowHttpError(idSchema, rawArgs);
  const leader = await findPendingLeader(id, m.campaignId, context.entities.Leader);

  let voterCreated = false;
  if (leader.documentId) {
    const existing = await context.entities.Voter.findUnique({
      where: {
        campaignId_documentId: {
          campaignId: m.campaignId,
          documentId: leader.documentId,
        },
      },
    });
    if (!existing) {
      await context.entities.Voter.create({
        data: {
          campaignId: m.campaignId,
          documentId: leader.documentId,
          fullName: leader.fullName,
          phone: leader.phone,
          neighborhood: leader.zone,
          leaderId: leader.parentId,
          source: "inscripcion_lider",
          // Autorizó sus datos al llenar la inscripción.
          consentAt: new Date(),
          notes: "Se inscribió como líder por error; se pasó a votante.",
        },
      });
      voterCreated = true;
    }
  }
  await context.entities.Leader.delete({ where: { id } });
  return { voterCreated };
};

export const regenerateLeaderLink: RegenerateLeaderLink<
  { id: string },
  { referralCode: string }
> = async (rawArgs, context) => {
  const m = await requireMembership(context, MANAGER_ROLES);
  const { id } = ensureArgsSchemaOrThrowHttpError(idSchema, rawArgs);
  const { count } = await context.entities.Leader.updateMany({
    where: { id, campaignId: m.campaignId },
    data: { referralCode: newReferralCode() },
  });
  if (count === 0) throw new HttpError(404, "Líder no encontrado.");
  const leader = await context.entities.Leader.findUniqueOrThrow({ where: { id } });
  return { referralCode: leader.referralCode };
};

//#endregion

//#region Link del líder para simpatizantes (página pública /r/:code)

export type PublicLeaderLink = {
  leaderName: string;
  active: boolean;
  campaign: CampaignBrand;
};

export const getPublicLeaderLink: GetPublicLeaderLink<
  { code: string },
  PublicLeaderLink
> = async (rawArgs, context) => {
  const { code } = ensureArgsSchemaOrThrowHttpError(
    z.object({ code: z.string().min(6).max(40) }),
    rawArgs,
  );
  const leader = await context.entities.Leader.findUnique({
    where: { referralCode: code },
    include: { campaign: { select: brandSelect } },
  });
  if (!leader) throw new HttpError(404, "Este link no existe.");
  return {
    leaderName: leader.fullName,
    active: leader.status === "activo",
    campaign: leader.campaign,
  };
};

const registerViaLinkSchema = z.object({
  code: z.string().min(6).max(40),
  documentId: documentIdSchema,
  fullName: z.string().trim().min(2).max(120),
  phone: optionalText,
  neighborhood: optionalText,
  pollingStation: optionalText,
  pollingTable: optionalText,
  consent: consentSchema,
});

export type RegisterViaLinkResult = {
  status: "registered" | "already_registered";
  firstName: string;
};

export const registerViaLeaderLink: RegisterViaLeaderLink<
  z.input<typeof registerViaLinkSchema>,
  RegisterViaLinkResult
> = async (rawArgs, context) => {
  const args = ensureArgsSchemaOrThrowHttpError(registerViaLinkSchema, rawArgs);
  const leader = await context.entities.Leader.findUnique({
    where: { referralCode: args.code },
  });
  if (!leader) throw new HttpError(404, "Este link no existe.");
  if (leader.status !== "activo") {
    throw new HttpError(403, "Este link todavía no está activo.");
  }

  const existing = await context.entities.Voter.findUnique({
    where: {
      campaignId_documentId: {
        campaignId: leader.campaignId,
        documentId: args.documentId,
      },
    },
  });
  // Si ya estaba registrado (con este u otro líder) no se cambia nada: así
  // ningún líder se "roba" votantes ajenos y no se revela con quién está.
  if (existing) {
    return { status: "already_registered", firstName: existing.fullName.split(" ")[0] };
  }

  await context.entities.Voter.create({
    data: {
      campaignId: leader.campaignId,
      documentId: args.documentId,
      fullName: args.fullName,
      phone: args.phone,
      neighborhood: args.neighborhood,
      pollingStation: args.pollingStation,
      pollingTable: args.pollingTable,
      leaderId: leader.id,
      source: "link_lider",
      consentAt: new Date(),
    },
  });
  return { status: "registered", firstName: args.fullName.split(" ")[0] };
};

//#endregion
