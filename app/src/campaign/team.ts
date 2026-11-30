import { randomInt } from "node:crypto";
import { HttpError } from "wasp/server";
import {
  createProviderId,
  createUser,
  ensureValidPassword,
  findAuthIdentity,
  getProviderDataWithPassword,
  sanitizeAndSerializeProviderData,
  updateAuthIdentityProviderData,
} from "wasp/server/auth";
import { verifyPassword } from "wasp/server/auth/password";
import type {
  AddCampaignMember,
  ChangeMyPassword,
  GetCampaignMembers,
  RemoveCampaignMember,
  UpdateCampaignMember,
} from "wasp/server/operations";
import * as z from "zod";
import { ensureArgsSchemaOrThrowHttpError } from "../server/validation";
import { requireMembership, requireUser, type Membership } from "./access";
import { MANAGER_ROLES, ROLES, type Role } from "./constants";

export type CampaignMemberRow = {
  id: string;
  role: Role;
  email: string | null;
  isMe: boolean;
  leader: { id: string; fullName: string } | null;
  createdAt: Date;
};

export const getCampaignMembers: GetCampaignMembers<
  void,
  CampaignMemberRow[]
> = async (_args, context) => {
  const m = await requireMembership(context, MANAGER_ROLES);
  const members = await context.entities.CampaignMember.findMany({
    where: { campaignId: m.campaignId },
    include: {
      user: { select: { email: true } },
      leader: { select: { id: true, fullName: true } },
    },
    orderBy: { createdAt: "asc" },
  });
  return members.map((x) => ({
    id: x.id,
    role: x.role as Role,
    email: x.user.email,
    isMe: x.userId === m.userId,
    leader: x.leader,
    createdAt: x.createdAt,
  }));
};

// Un coordinador solo puede manejar digitadores y líderes; el dueño, a todos.
function ensureCanManageRole(actor: Membership, role: Role) {
  if (actor.role === "owner") return;
  if (actor.role === "coordinador" && (role === "digitador" || role === "lider")) {
    return;
  }
  throw new HttpError(403, "Tu rol no puede asignar ese tipo de miembro.");
}

async function ensureLeaderForRole(
  role: Role,
  leaderId: string | null | undefined,
  campaignId: string,
  leaderEntity: { findFirst: (args: any) => Promise<unknown> },
) {
  if (role !== "lider") return null;
  if (!leaderId) {
    throw new HttpError(400, "Para el rol de líder elige su ficha de líder.");
  }
  const leader = await leaderEntity.findFirst({ where: { id: leaderId, campaignId } });
  if (!leader) throw new HttpError(404, "Líder no encontrado.");
  return leaderId;
}

// Contraseña temporal fácil de dictar: sin letras que se confunden (l, 1, O, 0).
function temporaryPassword() {
  const letters = "abcdefghjkmnpqrstuvwxyz";
  const digits = "23456789";
  let out = "";
  for (let i = 0; i < 6; i++) out += letters[randomInt(letters.length)];
  for (let i = 0; i < 4; i++) out += digits[randomInt(digits.length)];
  return out;
}

const addMemberSchema = z.object({
  email: z.string().trim().toLowerCase().email("Correo no válido"),
  role: z.enum(ROLES),
  leaderId: z.string().uuid().optional().nullable(),
});

export type AddMemberResult = {
  email: string;
  // Solo viene cuando se creó una cuenta nueva; se muestra una única vez.
  temporaryPassword: string | null;
};

/**
 * Agrega a alguien al equipo. Si el correo no tiene cuenta, se la crea ya
 * verificada y con una contraseña temporal (así no depende del envío de
 * correos). Si ya tiene cuenta, solo se le da acceso a esta campaña.
 */
export const addCampaignMember: AddCampaignMember<
  z.input<typeof addMemberSchema>,
  AddMemberResult
> = async (rawArgs, context) => {
  const actor = await requireMembership(context, MANAGER_ROLES);
  const { email, role, leaderId } = ensureArgsSchemaOrThrowHttpError(
    addMemberSchema,
    rawArgs,
  );
  ensureCanManageRole(actor, role);
  const validLeaderId = await ensureLeaderForRole(
    role,
    leaderId,
    actor.campaignId,
    context.entities.Leader,
  );

  let user = await context.entities.User.findUnique({ where: { email } });
  let password: string | null = null;

  if (!user) {
    password = temporaryPassword();
    user = await createUser(
      createProviderId("email", email),
      await sanitizeAndSerializeProviderData<"email">({
        // Wasp la recibe en texto plano y la guarda como hash.
        hashedPassword: password,
        isEmailVerified: true,
        emailVerificationSentAt: null,
        passwordResetSentAt: null,
      }),
      { email, username: email },
    );
  }

  const existing = await context.entities.CampaignMember.findUnique({
    where: { campaignId_userId: { campaignId: actor.campaignId, userId: user.id } },
  });
  if (existing) {
    throw new HttpError(409, `${email} ya hace parte de esta campaña.`);
  }

  await context.entities.CampaignMember.create({
    data: {
      campaignId: actor.campaignId,
      userId: user.id,
      role,
      leaderId: validLeaderId,
    },
  });
  if (!user.activeCampaignId) {
    await context.entities.User.update({
      where: { id: user.id },
      data: { activeCampaignId: actor.campaignId },
    });
  }
  return { email, temporaryPassword: password };
};

const updateMemberSchema = z.object({
  id: z.string().uuid(),
  role: z.enum(ROLES),
  leaderId: z.string().uuid().optional().nullable(),
});

async function countOwners(
  campaignId: string,
  memberEntity: { count: (args: any) => Promise<number> },
) {
  return memberEntity.count({ where: { campaignId, role: "owner" } });
}

export const updateCampaignMember: UpdateCampaignMember<
  z.input<typeof updateMemberSchema>,
  void
> = async (rawArgs, context) => {
  const actor = await requireMembership(context, MANAGER_ROLES);
  const { id, role, leaderId } = ensureArgsSchemaOrThrowHttpError(
    updateMemberSchema,
    rawArgs,
  );
  const target = await context.entities.CampaignMember.findFirst({
    where: { id, campaignId: actor.campaignId },
  });
  if (!target) throw new HttpError(404, "Miembro no encontrado.");
  ensureCanManageRole(actor, target.role as Role);
  ensureCanManageRole(actor, role);

  if (
    target.role === "owner" &&
    role !== "owner" &&
    (await countOwners(actor.campaignId, context.entities.CampaignMember)) <= 1
  ) {
    throw new HttpError(400, "La campaña debe tener al menos un dueño.");
  }
  const validLeaderId = await ensureLeaderForRole(
    role,
    leaderId,
    actor.campaignId,
    context.entities.Leader,
  );
  await context.entities.CampaignMember.update({
    where: { id },
    data: { role, leaderId: validLeaderId },
  });
};

export const removeCampaignMember: RemoveCampaignMember<
  { id: string },
  void
> = async (rawArgs, context) => {
  const actor = await requireMembership(context, MANAGER_ROLES);
  const { id } = ensureArgsSchemaOrThrowHttpError(
    z.object({ id: z.string().uuid() }),
    rawArgs,
  );
  const target = await context.entities.CampaignMember.findFirst({
    where: { id, campaignId: actor.campaignId },
  });
  if (!target) throw new HttpError(404, "Miembro no encontrado.");
  ensureCanManageRole(actor, target.role as Role);
  if (
    target.role === "owner" &&
    (await countOwners(actor.campaignId, context.entities.CampaignMember)) <= 1
  ) {
    throw new HttpError(400, "No puedes quitar al único dueño de la campaña.");
  }
  // Solo se quita el acceso a esta campaña; la cuenta de la persona sigue existiendo.
  await context.entities.CampaignMember.delete({ where: { id } });
};

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8, "La contraseña nueva debe tener al menos 8 caracteres"),
});

export const changeMyPassword: ChangeMyPassword<
  z.input<typeof changePasswordSchema>,
  void
> = async (rawArgs, context) => {
  const user = requireUser(context);
  const { currentPassword, newPassword } = ensureArgsSchemaOrThrowHttpError(
    changePasswordSchema,
    rawArgs,
  );
  if (!user.email) throw new HttpError(400, "Tu cuenta no usa correo y contraseña.");

  const providerId = createProviderId("email", user.email);
  const identity = await findAuthIdentity(providerId);
  if (!identity) throw new HttpError(400, "Tu cuenta no usa correo y contraseña.");

  const providerData = getProviderDataWithPassword<"email">(identity.providerData);
  try {
    await verifyPassword(providerData.hashedPassword, currentPassword);
  } catch {
    throw new HttpError(400, "La contraseña actual no es correcta.");
  }
  try {
    ensureValidPassword({ password: newPassword });
  } catch {
    throw new HttpError(
      400,
      "La contraseña nueva debe tener al menos 8 caracteres y un número.",
    );
  }
  await updateAuthIdentityProviderData<"email">(providerId, providerData, {
    // Wasp la recibe en texto plano y la guarda como hash.
    hashedPassword: newPassword,
  });
};
