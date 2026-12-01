import { action, page, query, route, type Spec } from "@wasp.sh/spec";

import { CampaignDashboardPage } from "./CampaignDashboardPage" with { type: "ref" };
import { CampaignSettingsPage } from "./CampaignSettingsPage" with { type: "ref" };
import { EventAttendancePage } from "./EventAttendancePage" with { type: "ref" };
import { EventsPage } from "./EventsPage" with { type: "ref" };
import { LeadersPage } from "./LeadersPage" with { type: "ref" };
import { PublicLeaderInvitePage } from "./PublicLeaderInvitePage" with { type: "ref" };
import { PublicLeaderLinkPage } from "./PublicLeaderLinkPage" with { type: "ref" };
import {
  acceptLeaderInvitation,
  approveLeader,
  convertLeaderToVoter,
  createLeaderInvitation,
  getLeaderInvitations,
  getPublicLeaderInvitation,
  getPublicLeaderLink,
  regenerateLeaderLink,
  registerViaLeaderLink,
  rejectLeader,
  revokeLeaderInvitation,
} from "./leaderLinks" with { type: "ref" };
import { PublicCheckInPage } from "./PublicCheckInPage" with { type: "ref" };
import { VotersPage } from "./VotersPage" with { type: "ref" };
import {
  createCampaign,
  createCampaignEvent,
  createLeader,
  createVoter,
  deleteCampaignEvent,
  deleteLeader,
  deleteVoter,
  getCampaignEvents,
  getCampaignSummary,
  getCurrentCampaign,
  getEventAttendance,
  getLeaders,
  getPublicEvent,
  getVoters,
  registerAttendance,
  switchCampaign,
  toggleCampaignEvent,
  updateCampaign,
  updateVoter,
} from "./operations" with { type: "ref" };
import {
  addCampaignMember,
  changeMyPassword,
  getCampaignMembers,
  removeCampaignMember,
  updateCampaignMember,
} from "./team" with { type: "ref" };

// Toda operación de campaña consulta CampaignMember para saber a qué campaña
// pertenece el usuario y con qué rol.
const M = "CampaignMember" as const;

export const campaignSpec: Spec = [
  route(
    "CampaignRoute",
    "/campana",
    page(CampaignDashboardPage, { authRequired: true }),
  ),
  route(
    "VotersRoute",
    "/campana/votantes",
    page(VotersPage, { authRequired: true }),
  ),
  route(
    "LeadersRoute",
    "/campana/lideres",
    page(LeadersPage, { authRequired: true }),
  ),
  route(
    "EventsRoute",
    "/campana/eventos",
    page(EventsPage, { authRequired: true }),
  ),
  route(
    "EventAttendanceRoute",
    "/campana/eventos/:eventId",
    page(EventAttendancePage, { authRequired: true }),
  ),
  route(
    "CampaignSettingsRoute",
    "/campana/ajustes",
    page(CampaignSettingsPage, { authRequired: true }),
  ),
  // Página pública a la que apunta el QR del evento. No requiere sesión.
  route("PublicCheckInRoute", "/e/:eventId", page(PublicCheckInPage)),
  // Invitación personal para inscribirse como líder (atada a una cédula).
  route("LeaderInviteRoute", "/lider/:code", page(PublicLeaderInvitePage)),
  // Link único de cada líder para que sus simpatizantes se registren.
  route("LeaderLinkRoute", "/r/:code", page(PublicLeaderLinkPage)),

  // Campaña actual y equipo
  query(getCurrentCampaign, { entities: [M, "Campaign", "Leader"] }),
  action(createCampaign, { entities: ["Campaign", M, "User"] }),
  action(updateCampaign, { entities: ["Campaign", M] }),
  action(switchCampaign, { entities: [M, "User"] }),
  query(getCampaignMembers, { entities: [M, "User", "Leader"] }),
  action(addCampaignMember, { entities: [M, "User", "Leader"] }),
  action(updateCampaignMember, { entities: [M, "Leader"] }),
  action(removeCampaignMember, { entities: [M] }),
  action(changeMyPassword, { entities: ["User"] }),

  query(getCampaignSummary, {
    entities: [M, "Voter", "Leader", "CampaignEvent", "EventAttendance"],
  }),
  query(getVoters, { entities: [M, "Voter", "Leader", "User"] }),
  action(createVoter, { entities: [M, "Voter", "Leader"] }),
  action(updateVoter, { entities: [M, "Voter", "Leader"] }),
  action(deleteVoter, { entities: [M, "Voter"] }),

  query(getLeaders, { entities: [M, "Leader"] }),
  query(getLeaderInvitations, { entities: [M, "LeaderInvitation"] }),
  action(createLeaderInvitation, { entities: [M, "Leader", "LeaderInvitation"] }),
  action(revokeLeaderInvitation, { entities: [M, "LeaderInvitation"] }),
  action(approveLeader, { entities: [M, "Leader"] }),
  action(rejectLeader, { entities: [M, "Leader"] }),
  action(convertLeaderToVoter, { entities: [M, "Leader", "Voter"] }),
  action(regenerateLeaderLink, { entities: [M, "Leader"] }),
  query(getPublicLeaderInvitation, { entities: ["LeaderInvitation", "Campaign"] }),
  action(acceptLeaderInvitation, { entities: ["LeaderInvitation", "Leader"] }),
  query(getPublicLeaderLink, { entities: ["Leader", "Campaign"] }),
  action(registerViaLeaderLink, { entities: ["Leader", "Voter"] }),
  action(createLeader, { entities: [M, "Leader"] }),
  action(deleteLeader, { entities: [M, "Leader"] }),

  query(getCampaignEvents, { entities: [M, "CampaignEvent"] }),
  action(createCampaignEvent, { entities: [M, "CampaignEvent"] }),
  action(toggleCampaignEvent, { entities: [M, "CampaignEvent"] }),
  action(deleteCampaignEvent, { entities: [M, "CampaignEvent"] }),
  query(getEventAttendance, { entities: [M, "CampaignEvent", "EventAttendance"] }),

  query(getPublicEvent, { entities: ["CampaignEvent", "Campaign"] }),
  action(registerAttendance, {
    entities: ["CampaignEvent", "Voter", "EventAttendance"],
  }),
];
