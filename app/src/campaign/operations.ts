import type {
  CampaignEvent,
  EventAttendance,
  Leader,
  Voter,
} from "wasp/entities";
import { HttpError } from "wasp/server";
import type {
  CreateCampaignEvent,
  CreateLeader,
  CreateVoter,
  DeleteCampaignEvent,
  DeleteLeader,
  DeleteVoter,
  GetCampaignEvents,
  GetCampaignSummary,
  GetEventAttendance,
  GetLeaders,
  GetPublicEvent,
  GetVoters,
  RegisterAttendance,
  ToggleCampaignEvent,
  UpdateVoter,
} from "wasp/server/operations";
import * as z from "zod";
import { ensureArgsSchemaOrThrowHttpError } from "../server/validation";
import { VOTER_STATUSES } from "./constants";

function requireUser<T extends { user?: { id: string } }>(context: T) {
  if (!context.user) {
    throw new HttpError(401, "Debes iniciar sesión.");
  }
  return context.user;
}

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

//#region Resumen

export type LeaderProgress = {
  id: string;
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
  const user = requireUser(context);
  const where = { userId: user.id };

  const [totalVoters, statusGroups, leaders, totalEvents, totalAttendances, hoods] =
    await Promise.all([
      context.entities.Voter.count({ where }),
      context.entities.Voter.groupBy({
        by: ["status"],
        where,
        _count: { _all: true },
      }),
      context.entities.Leader.findMany({
        where,
        orderBy: { fullName: "asc" },
        include: { voters: { select: { status: true } } },
      }),
      context.entities.CampaignEvent.count({ where }),
      context.entities.EventAttendance.count({ where: { event: where } }),
      context.entities.Voter.groupBy({
        by: ["neighborhood"],
        where: { ...where, neighborhood: { not: null } },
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
};

export const getVoters: GetVoters<
  z.infer<typeof getVotersSchema>,
  VoterWithLeader[]
> = async (rawArgs, context) => {
  const user = requireUser(context);
  const { search, leaderId, status } = ensureArgsSchemaOrThrowHttpError(
    getVotersSchema,
    rawArgs ?? {},
  );

  return context.entities.Voter.findMany({
    where: {
      userId: user.id,
      leaderId,
      status,
      ...(search
        ? {
            OR: [
              { fullName: { contains: search, mode: "insensitive" } },
              { documentId: { contains: search.replace(/\D/g, "") || search } },
              { neighborhood: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: { leader: { select: { id: true, fullName: true } } },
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

async function ensureLeaderBelongsToUser(
  leaderId: string | null | undefined,
  userId: string,
  leaderEntity: { findFirst: (args: any) => Promise<Leader | null> },
) {
  if (!leaderId) return;
  const leader = await leaderEntity.findFirst({
    where: { id: leaderId, userId },
  });
  if (!leader) throw new HttpError(404, "Líder no encontrado.");
}

export const createVoter: CreateVoter<
  z.input<typeof voterInputSchema>,
  Voter
> = async (rawArgs, context) => {
  const user = requireUser(context);
  const data = ensureArgsSchemaOrThrowHttpError(voterInputSchema, rawArgs);
  await ensureLeaderBelongsToUser(
    data.leaderId,
    user.id,
    context.entities.Leader,
  );

  const existing = await context.entities.Voter.findUnique({
    where: {
      userId_documentId: { userId: user.id, documentId: data.documentId },
    },
  });
  if (existing) {
    throw new HttpError(
      409,
      `La cédula ${data.documentId} ya está registrada (${existing.fullName}).`,
    );
  }

  return context.entities.Voter.create({
    data: { ...data, userId: user.id },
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
  const user = requireUser(context);
  const { id, ...data } = ensureArgsSchemaOrThrowHttpError(
    updateVoterSchema,
    rawArgs,
  );
  await ensureLeaderBelongsToUser(
    data.leaderId,
    user.id,
    context.entities.Leader,
  );

  const { count } = await context.entities.Voter.updateMany({
    where: { id, userId: user.id },
    data,
  });
  if (count === 0) throw new HttpError(404, "Votante no encontrado.");
  return context.entities.Voter.findUniqueOrThrow({ where: { id } });
};

const idSchema = z.object({ id: z.string().uuid() });

export const deleteVoter: DeleteVoter<{ id: string }, void> = async (
  rawArgs,
  context,
) => {
  const user = requireUser(context);
  const { id } = ensureArgsSchemaOrThrowHttpError(idSchema, rawArgs);
  await context.entities.Voter.deleteMany({ where: { id, userId: user.id } });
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
  const user = requireUser(context);
  return context.entities.Leader.findMany({
    where: { userId: user.id },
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
  const user = requireUser(context);
  const data = ensureArgsSchemaOrThrowHttpError(leaderInputSchema, rawArgs);
  await ensureLeaderBelongsToUser(
    data.parentId,
    user.id,
    context.entities.Leader,
  );
  return context.entities.Leader.create({ data: { ...data, userId: user.id } });
};

export const deleteLeader: DeleteLeader<{ id: string }, void> = async (
  rawArgs,
  context,
) => {
  const user = requireUser(context);
  const { id } = ensureArgsSchemaOrThrowHttpError(idSchema, rawArgs);
  // Los votantes y sublíderes quedan sin líder (onDelete: SetNull).
  await context.entities.Leader.deleteMany({ where: { id, userId: user.id } });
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
  const user = requireUser(context);
  return context.entities.CampaignEvent.findMany({
    where: { userId: user.id },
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
  const user = requireUser(context);
  const data = ensureArgsSchemaOrThrowHttpError(eventInputSchema, rawArgs);
  return context.entities.CampaignEvent.create({
    data: { ...data, userId: user.id },
  });
};

export const toggleCampaignEvent: ToggleCampaignEvent<
  { id: string },
  void
> = async (rawArgs, context) => {
  const user = requireUser(context);
  const { id } = ensureArgsSchemaOrThrowHttpError(idSchema, rawArgs);
  const event = await context.entities.CampaignEvent.findFirst({
    where: { id, userId: user.id },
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
  const user = requireUser(context);
  const { id } = ensureArgsSchemaOrThrowHttpError(idSchema, rawArgs);
  await context.entities.CampaignEvent.deleteMany({
    where: { id, userId: user.id },
  });
};

export type AttendanceRow = EventAttendance & {
  voter: Pick<Voter, "id" | "fullName" | "documentId" | "phone" | "neighborhood">;
};

export const getEventAttendance: GetEventAttendance<
  { eventId: string },
  { event: CampaignEvent; attendances: AttendanceRow[] }
> = async (rawArgs, context) => {
  const user = requireUser(context);
  const { eventId } = ensureArgsSchemaOrThrowHttpError(
    z.object({ eventId: z.string().uuid() }),
    rawArgs,
  );
  const event = await context.entities.CampaignEvent.findFirst({
    where: { id: eventId, userId: user.id },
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
>;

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
    select: { id: true, name: true, place: true, startsAt: true, isOpen: true },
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
      userId_documentId: { userId: event.userId, documentId: args.documentId },
    },
  });

  if (!voter) {
    if (!args.fullName) return { status: "needs_data" };
    voter = await context.entities.Voter.create({
      data: {
        userId: event.userId,
        documentId: args.documentId,
        fullName: args.fullName,
        phone: args.phone,
        neighborhood: args.neighborhood,
        notes: `Registrado en el evento "${event.name}"`,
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
