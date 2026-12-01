import type {
  Campaign,
  CampaignEvent,
  EventAttendance,
  Leader,
  Voter,
} from "wasp/entities";
import { HttpError } from "wasp/server";
import type {
  CreateCampaign,
  CreateCampaignEvent,
  CreateLeader,
  CreateVoter,
  DeleteCampaignEvent,
  DeleteLeader,
  DeleteVoter,
  GetCampaignEvents,
  GetCampaignSummary,
  GetCurrentCampaign,
  GetEventAttendance,
  GetLeaders,
  GetPublicEvent,
  GetVoters,
  RegisterAttendance,
  SwitchCampaign,
  ToggleCampaignEvent,
  UpdateCampaign,
  UpdateVoter,
} from "wasp/server/operations";
import * as z from "zod";
import { ensureArgsSchemaOrThrowHttpError } from "../server/validation";
import { newReferralCode } from "./codes";
import {
  leaderScope,
  requireMembership,
  requireUser,
  voterScope,
} from "./access";
import {
  MANAGER_ROLES,
  OFFICES,
  VOTER_STATUSES,
  type Role,
} from "./constants";

const optionalText = z
  .string()
  .trim()
  .max(200)
  .optional()
  .transform((v) => (v ? v : undefined));

// Cédula: solo dígitos, sin puntos ni espacios.
const documentIdSchema = z
  .string()
  .transform((v) => v.replace(/\D/g, ""))
  .pipe(z.string().min(4, "Cédula no válida").max(15, "Cédula no válida"));

const idSchema = z.object({ id: z.string().uuid() });

//#region Campaña actual

export type CurrentCampaign = {
  campaign: Campaign;
  role: Role;
  leaderId: string | null;
  leaderName: string | null;
  leaderReferralCode: string | null;
  leaderStatus: string | null;
  memberships: {
    campaignId: string;
    name: string;
    candidateName: string;
    role: Role;
  }[];
} | null;

export const getCurrentCampaign: GetCurrentCampaign<
  void,
  CurrentCampaign
> = async (_args, context) => {
  const user = requireUser(context);
  const memberships = await context.entities.CampaignMember.findMany({
    where: { userId: user.id },
    include: {
      campaign: true,
      leader: { select: { fullName: true, referralCode: true, status: true } },
    },
    orderBy: { createdAt: "asc" },
  });
  if (memberships.length === 0) return null;

  const active =
    memberships.find((m) => m.campaignId === user.activeCampaignId) ??
    memberships[0];
  return {
    campaign: active.campaign,
    role: active.role as Role,
    leaderId: active.leaderId,
    leaderName: active.leader?.fullName ?? null,
    leaderReferralCode: active.leader?.referralCode ?? null,
    leaderStatus: active.leader?.status ?? null,
    memberships: memberships.map((m) => ({
      campaignId: m.campaignId,
      name: m.campaign.name,
      candidateName: m.campaign.candidateName,
      role: m.role as Role,
    })),
  };
};

const campaignInputSchema = z.object({
  name: z.string().trim().min(2).max(80),
  candidateName: z.string().trim().min(2).max(120),
  office: z.enum(OFFICES),
  municipality: optionalText,
  department: optionalText,
  slogan: optionalText,
});

export const createCampaign: CreateCampaign<
  z.input<typeof campaignInputSchema>,
  Campaign
> = async (rawArgs, context) => {
  const user = requireUser(context);
  const data = ensureArgsSchemaOrThrowHttpError(campaignInputSchema, rawArgs);
  const campaign = await context.entities.Campaign.create({
    data: {
      ...data,
      members: { create: { userId: user.id, role: "owner" } },
    },
  });
  await context.entities.User.update({
    where: { id: user.id },
    data: { activeCampaignId: campaign.id },
  });
  return campaign;
};

export const updateCampaign: UpdateCampaign<
  z.input<typeof campaignInputSchema>,
  Campaign
> = async (rawArgs, context) => {
  const m = await requireMembership(context, ["owner"]);
  const data = ensureArgsSchemaOrThrowHttpError(campaignInputSchema, rawArgs);
  return context.entities.Campaign.update({
    where: { id: m.campaignId },
    data: {
      ...data,
      // Los campos opcionales vacíos se guardan como null.
      municipality: data.municipality ?? null,
      department: data.department ?? null,
      slogan: data.slogan ?? null,
    },
  });
};

export const switchCampaign: SwitchCampaign<{ campaignId: string }, void> = async (
  rawArgs,
  context,
) => {
  const user = requireUser(context);
  const { campaignId } = ensureArgsSchemaOrThrowHttpError(
    z.object({ campaignId: z.string().uuid() }),
    rawArgs,
  );
  const membership = await context.entities.CampaignMember.findUnique({
    where: { campaignId_userId: { campaignId, userId: user.id } },
  });
  if (!membership) throw new HttpError(403, "No perteneces a esa campaña.");
  await context.entities.User.update({
    where: { id: user.id },
    data: { activeCampaignId: campaignId },
  });
};

//#endregion

//#region Resumen

export type LeaderProgress = {
  id: string;
  referralCode: string;
  fullName: string;
  zone: string | null;
  voteGoal: number;
  voters: number;
  confirmed: number;
};

export type CampaignSummary = {
  totalVoters: number;
  byStatus: Record<string, number>;
  totalLeaders: number;
  totalVoteGoal: number;
  totalEvents: number;
  totalAttendances: number;
  leaders: LeaderProgress[];
  topNeighborhoods: { neighborhood: string; voters: number }[];
};

export const getCampaignSummary: GetCampaignSummary<
  void,
  CampaignSummary
> = async (_args, context) => {
  const m = await requireMembership(context);
  const voterWhere = voterScope(m);
  const eventWhere = { campaignId: m.campaignId };

  const [totalVoters, statusGroups, leaders, totalEvents, totalAttendances, hoods] =
    await Promise.all([
      context.entities.Voter.count({ where: voterWhere }),
      context.entities.Voter.groupBy({
        by: ["status"],
        where: voterWhere,
        _count: { _all: true },
      }),
      context.entities.Leader.findMany({
        where: { AND: [leaderScope(m), { status: "activo" }] },
        orderBy: { fullName: "asc" },
        include: { voters: { select: { status: true } } },
      }),
      context.entities.CampaignEvent.count({ where: eventWhere }),
      context.entities.EventAttendance.count({
        where: { event: eventWhere, voter: voterWhere },
      }),
      context.entities.Voter.groupBy({
        by: ["neighborhood"],
        where: { ...voterWhere, neighborhood: { not: null } },
        _count: { _all: true },
        orderBy: { _count: { neighborhood: "desc" } },
        take: 8,
      }),
    ]);

  return {
    totalVoters,
    byStatus: Object.fromEntries(
      statusGroups.map((g) => [g.status, g._count._all]),
    ),
    totalLeaders: leaders.length,
    totalVoteGoal: leaders.reduce((acc, l) => acc + l.voteGoal, 0),
    totalEvents,
    totalAttendances,
    leaders: leaders.map((l) => ({
      id: l.id,
      referralCode: l.referralCode,
      fullName: l.fullName,
      zone: l.zone,
      voteGoal: l.voteGoal,
      voters: l.voters.length,
      confirmed: l.voters.filter((v) => v.status !== "simpatizante").length,
    })),
    topNeighborhoods: hoods.map((h) => ({
      neighborhood: h.neighborhood ?? "",
      voters: h._count._all,
    })),
  };
};

//#endregion

//#region Votantes

const getVotersSchema = z.object({
  search: z.string().trim().max(100).optional(),
  leaderId: z.string().uuid().optional(),
  status: z.enum(VOTER_STATUSES).optional(),
});

export type VoterWithLeader = Voter & {
  leader: Pick<Leader, "id" | "fullName"> | null;
  registeredBy: { email: string | null } | null;
};

export const getVoters: GetVoters<
  z.infer<typeof getVotersSchema>,
  VoterWithLeader[]
> = async (rawArgs, context) => {
  const m = await requireMembership(context);
  const { search, leaderId, status } = ensureArgsSchemaOrThrowHttpError(
    getVotersSchema,
    rawArgs ?? {},
  );

  return context.entities.Voter.findMany({
    where: {
      AND: [
        voterScope(m),
        { leaderId, status },
        search
          ? {
              OR: [
                { fullName: { contains: search, mode: "insensitive" } },
                { documentId: { contains: search.replace(/\D/g, "") || search } },
                { neighborhood: { contains: search, mode: "insensitive" } },
              ],
            }
          : {},
      ],
    },
    include: {
      leader: { select: { id: true, fullName: true } },
      registeredBy: { select: { email: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 500,
  });
};

const voterInputSchema = z.object({
  documentId: documentIdSchema,
  fullName: z.string().trim().min(2).max(120),
  phone: optionalText,
  neighborhood: optionalText,
  pollingStation: optionalText,
  pollingTable: optionalText,
  notes: optionalText,
  status: z.enum(VOTER_STATUSES).default("simpatizante"),
  leaderId: z.string().uuid().optional().nullable(),
});

async function ensureLeaderInCampaign(
  leaderId: string | null | undefined,
  campaignId: string,
  leaderEntity: { findFirst: (args: any) => Promise<Leader | null> },
) {
  if (!leaderId) return;
  const leader = await leaderEntity.findFirst({
    where: { id: leaderId, campaignId },
  });
  if (!leader) throw new HttpError(404, "Líder no encontrado.");
}

export const createVoter: CreateVoter<
  z.input<typeof voterInputSchema>,
  Voter
> = async (rawArgs, context) => {
  const m = await requireMembership(context);
  const data = ensureArgsSchemaOrThrowHttpError(voterInputSchema, rawArgs);

  // Un líder siempre registra votantes a su propio nombre.
  if (m.role === "lider") {
    if (!m.leaderId) {
      throw new HttpError(403, "Tu usuario no tiene una ficha de líder asignada.");
    }
    data.leaderId = m.leaderId;
  }
  await ensureLeaderInCampaign(data.leaderId, m.campaignId, context.entities.Leader);

  const existing = await context.entities.Voter.findUnique({
    where: {
      campaignId_documentId: {
        campaignId: m.campaignId,
        documentId: data.documentId,
      },
    },
  });
  if (existing) {
    throw new HttpError(
      409,
      `La cédula ${data.documentId} ya está registrada en la campaña.`,
    );
  }

  return context.entities.Voter.create({
    data: {
      ...data,
      campaignId: m.campaignId,
      registeredById: m.userId,
      source: "manual",
    },
  });
};

const updateVoterSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(VOTER_STATUSES).optional(),
  leaderId: z.string().uuid().nullable().optional(),
});

export const updateVoter: UpdateVoter<
  z.infer<typeof updateVoterSchema>,
  Voter
> = async (rawArgs, context) => {
  const m = await requireMembership(context);
  const { id, ...data } = ensureArgsSchemaOrThrowHttpError(
    updateVoterSchema,
    rawArgs,
  );
  if (m.role === "lider" && data.leaderId !== undefined) {
    throw new HttpError(403, "Un líder no puede reasignar votantes.");
  }
  await ensureLeaderInCampaign(data.leaderId, m.campaignId, context.entities.Leader);

  const { count } = await context.entities.Voter.updateMany({
    where: { id, ...voterScope(m) },
    data,
  });
  if (count === 0) throw new HttpError(404, "Votante no encontrado.");
  return context.entities.Voter.findUniqueOrThrow({ where: { id } });
};

export const deleteVoter: DeleteVoter<{ id: string }, void> = async (
  rawArgs,
  context,
) => {
  const m = await requireMembership(context, MANAGER_ROLES);
  const { id } = ensureArgsSchemaOrThrowHttpError(idSchema, rawArgs);
  await context.entities.Voter.deleteMany({
    where: { id, campaignId: m.campaignId },
  });
};

//#endregion

//#region Líderes

export type LeaderWithCounts = Leader & {
  parent: Pick<Leader, "id" | "fullName"> | null;
  _count: { voters: number; children: number };
};

export const getLeaders: GetLeaders<void, LeaderWithCounts[]> = async (
  _args,
  context,
) => {
  const m = await requireMembership(context);
  return context.entities.Leader.findMany({
    where: leaderScope(m),
    include: {
      parent: { select: { id: true, fullName: true } },
      _count: { select: { voters: true, children: true } },
    },
    orderBy: { fullName: "asc" },
  });
};

const leaderInputSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  documentId: optionalText,
  phone: optionalText,
  zone: optionalText,
  voteGoal: z.number().int().min(0).max(1_000_000).default(0),
  parentId: z.string().uuid().optional().nullable(),
});

export const createLeader: CreateLeader<
  z.input<typeof leaderInputSchema>,
  Leader
> = async (rawArgs, context) => {
  const m = await requireMembership(context, MANAGER_ROLES);
  const data = ensureArgsSchemaOrThrowHttpError(leaderInputSchema, rawArgs);
  await ensureLeaderInCampaign(data.parentId, m.campaignId, context.entities.Leader);
  return context.entities.Leader.create({
    data: {
      ...data,
      campaignId: m.campaignId,
      status: "activo",
      referralCode: newReferralCode(),
    },
  });
};

export const deleteLeader: DeleteLeader<{ id: string }, void> = async (
  rawArgs,
  context,
) => {
  const m = await requireMembership(context, MANAGER_ROLES);
  const { id } = ensureArgsSchemaOrThrowHttpError(idSchema, rawArgs);
  // Los votantes y sublíderes quedan sin líder (onDelete: SetNull).
  await context.entities.Leader.deleteMany({
    where: { id, campaignId: m.campaignId },
  });
};

//#endregion

//#region Eventos y asistencia

export type EventWithCount = CampaignEvent & {
  _count: { attendances: number };
};

export const getCampaignEvents: GetCampaignEvents<
  void,
  EventWithCount[]
> = async (_args, context) => {
  const m = await requireMembership(context, MANAGER_ROLES);
  return context.entities.CampaignEvent.findMany({
    where: { campaignId: m.campaignId },
    include: { _count: { select: { attendances: true } } },
    orderBy: { startsAt: "desc" },
  });
};

const eventInputSchema = z.object({
  name: z.string().trim().min(2).max(120),
  place: optionalText,
  startsAt: z.coerce.date(),
});

export const createCampaignEvent: CreateCampaignEvent<
  { name: string; place?: string; startsAt: Date },
  CampaignEvent
> = async (rawArgs, context) => {
  const m = await requireMembership(context, MANAGER_ROLES);
  const data = ensureArgsSchemaOrThrowHttpError(eventInputSchema, rawArgs);
  return context.entities.CampaignEvent.create({
    data: { ...data, campaignId: m.campaignId },
  });
};

export const toggleCampaignEvent: ToggleCampaignEvent<
  { id: string },
  void
> = async (rawArgs, context) => {
  const m = await requireMembership(context, MANAGER_ROLES);
  const { id } = ensureArgsSchemaOrThrowHttpError(idSchema, rawArgs);
  const event = await context.entities.CampaignEvent.findFirst({
    where: { id, campaignId: m.campaignId },
  });
  if (!event) throw new HttpError(404, "Evento no encontrado.");
  await context.entities.CampaignEvent.update({
    where: { id },
    data: { isOpen: !event.isOpen },
  });
};

export const deleteCampaignEvent: DeleteCampaignEvent<
  { id: string },
  void
> = async (rawArgs, context) => {
  const m = await requireMembership(context, MANAGER_ROLES);
  const { id } = ensureArgsSchemaOrThrowHttpError(idSchema, rawArgs);
  await context.entities.CampaignEvent.deleteMany({
    where: { id, campaignId: m.campaignId },
  });
};

export type AttendanceRow = EventAttendance & {
  voter: Pick<Voter, "id" | "fullName" | "documentId" | "phone" | "neighborhood">;
};

export const getEventAttendance: GetEventAttendance<
  { eventId: string },
  { event: CampaignEvent; attendances: AttendanceRow[] }
> = async (rawArgs, context) => {
  const m = await requireMembership(context, MANAGER_ROLES);
  const { eventId } = ensureArgsSchemaOrThrowHttpError(
    z.object({ eventId: z.string().uuid() }),
    rawArgs,
  );
  const event = await context.entities.CampaignEvent.findFirst({
    where: { id: eventId, campaignId: m.campaignId },
  });
  if (!event) throw new HttpError(404, "Evento no encontrado.");

  const attendances = await context.entities.EventAttendance.findMany({
    where: { eventId },
    include: {
      voter: {
        select: {
          id: true,
          fullName: true,
          documentId: true,
          phone: true,
          neighborhood: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
  return { event, attendances };
};

// --- Página pública del QR (sin inicio de sesión) ---

export type PublicEvent = Pick<
  CampaignEvent,
  "id" | "name" | "place" | "startsAt" | "isOpen"
> & {
  campaign: Pick<
    Campaign,
    "candidateName" | "office" | "municipality" | "slogan"
  >;
};

export const getPublicEvent: GetPublicEvent<
  { eventId: string },
  PublicEvent
> = async (rawArgs, context) => {
  const { eventId } = ensureArgsSchemaOrThrowHttpError(
    z.object({ eventId: z.string().uuid() }),
    rawArgs,
  );
  const event = await context.entities.CampaignEvent.findUnique({
    where: { id: eventId },
    select: {
      id: true,
      name: true,
      place: true,
      startsAt: true,
      isOpen: true,
      campaign: {
        select: {
          candidateName: true,
          office: true,
          municipality: true,
          slogan: true,
        },
      },
    },
  });
  if (!event) throw new HttpError(404, "Evento no encontrado.");
  return event;
};

const registerAttendanceSchema = z.object({
  eventId: z.string().uuid(),
  documentId: documentIdSchema,
  // Solo se piden si la cédula no está en la base de la campaña.
  fullName: z.string().trim().min(2).max(120).optional(),
  phone: optionalText,
  neighborhood: optionalText,
  // Obligatoria solo cuando la persona es nueva (Ley 1581).
  consent: z.boolean().optional(),
});

export type RegisterAttendanceResult =
  | { status: "needs_data" }
  | { status: "registered" | "already_registered"; firstName: string };

export const registerAttendance: RegisterAttendance<
  z.input<typeof registerAttendanceSchema>,
  RegisterAttendanceResult
> = async (rawArgs, context) => {
  const args = ensureArgsSchemaOrThrowHttpError(
    registerAttendanceSchema,
    rawArgs,
  );

  const event = await context.entities.CampaignEvent.findUnique({
    where: { id: args.eventId },
  });
  if (!event) throw new HttpError(404, "Evento no encontrado.");
  if (!event.isOpen) {
    throw new HttpError(403, "Este evento ya no recibe registros.");
  }

  let voter = await context.entities.Voter.findUnique({
    where: {
      campaignId_documentId: {
        campaignId: event.campaignId,
        documentId: args.documentId,
      },
    },
  });

  if (!voter) {
    if (!args.fullName) return { status: "needs_data" };
    if (!args.consent) {
      throw new HttpError(
        400,
        "Debes autorizar el tratamiento de tus datos para registrarte.",
      );
    }
    voter = await context.entities.Voter.create({
      data: {
        campaignId: event.campaignId,
        documentId: args.documentId,
        fullName: args.fullName,
        phone: args.phone,
        neighborhood: args.neighborhood,
        notes: `Registrado en el evento "${event.name}"`,
        source: "qr_evento",
        consentAt: new Date(),
      },
    });
  }

  const firstName = voter.fullName.split(" ")[0];
  const already = await context.entities.EventAttendance.findUnique({
    where: { eventId_voterId: { eventId: event.id, voterId: voter.id } },
  });
  if (already) return { status: "already_registered", firstName };

  await context.entities.EventAttendance.create({
    data: { eventId: event.id, voterId: voter.id },
  });
  return { status: "registered", firstName };
};

//#endregion
