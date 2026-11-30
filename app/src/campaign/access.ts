import type { Prisma } from "@prisma/client";
import { HttpError } from "wasp/server";
import type { Role } from "./constants";

type MembershipContext = {
  user?: { id: string; activeCampaignId: string | null };
  entities: { CampaignMember: Prisma.CampaignMemberDelegate };
};

export type Membership = {
  id: string;
  userId: string;
  campaignId: string;
  role: Role;
  leaderId: string | null;
};

export function requireUser<T extends { user?: { id: string } }>(context: T) {
  if (!context.user) {
    throw new HttpError(401, "Debes iniciar sesión.");
  }
  return context.user as NonNullable<T["user"]>;
}

/**
 * Devuelve la membresía del usuario en su campaña activa (o en la primera a la
 * que pertenece) y verifica que su rol esté entre los permitidos.
 * Todas las operaciones de campaña pasan por aquí: así un usuario nunca toca
 * datos de una campaña a la que no pertenece.
 */
export async function requireMembership(
  context: MembershipContext,
  allowedRoles?: readonly Role[],
): Promise<Membership> {
  const user = requireUser(context);
  const memberships = await context.entities.CampaignMember.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" },
  });
  if (memberships.length === 0) {
    throw new HttpError(403, "Todavía no perteneces a ninguna campaña.");
  }
  const membership =
    memberships.find((m) => m.campaignId === user.activeCampaignId) ??
    memberships[0];

  if (allowedRoles && !allowedRoles.includes(membership.role as Role)) {
    throw new HttpError(403, "Tu rol no tiene permiso para hacer esto.");
  }
  return { ...membership, role: membership.role as Role };
}

/**
 * Filtro de votantes según el rol: un líder solo ve a los votantes asignados a
 * su ficha de líder; los demás ven toda la campaña.
 */
export function voterScope(m: Membership): Prisma.VoterWhereInput {
  if (m.role === "lider") {
    // Un líder sin ficha asignada no ve a nadie.
    return { campaignId: m.campaignId, leaderId: m.leaderId ?? "__sin_ficha__" };
  }
  return { campaignId: m.campaignId };
}

export function leaderScope(m: Membership): Prisma.LeaderWhereInput {
  if (m.role === "lider") {
    return { campaignId: m.campaignId, id: m.leaderId ?? "__sin_ficha__" };
  }
  return { campaignId: m.campaignId };
}
