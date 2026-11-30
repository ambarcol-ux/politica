import { action, page, query, route, type Spec } from "@wasp.sh/spec";

import { CampaignDashboardPage } from "./CampaignDashboardPage" with { type: "ref" };
import { EventAttendancePage } from "./EventAttendancePage" with { type: "ref" };
import { EventsPage } from "./EventsPage" with { type: "ref" };
import { LeadersPage } from "./LeadersPage" with { type: "ref" };
import { PublicCheckInPage } from "./PublicCheckInPage" with { type: "ref" };
import { VotersPage } from "./VotersPage" with { type: "ref" };
import {
  createCampaignEvent,
  createLeader,
  createVoter,
  deleteCampaignEvent,
  deleteLeader,
  deleteVoter,
  getCampaignEvents,
  getCampaignSummary,
  getEventAttendance,
  getLeaders,
  getPublicEvent,
  getVoters,
  registerAttendance,
  toggleCampaignEvent,
  updateVoter,
} from "./operations" with { type: "ref" };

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
  // Página pública a la que apunta el QR del evento. No requiere sesión.
  route("PublicCheckInRoute", "/e/:eventId", page(PublicCheckInPage)),

  query(getCampaignSummary, {
    entities: ["Voter", "Leader", "CampaignEvent", "EventAttendance"],
  }),
  query(getVoters, { entities: ["Voter"] }),
  action(createVoter, { entities: ["Voter", "Leader"] }),
  action(updateVoter, { entities: ["Voter", "Leader"] }),
  action(deleteVoter, { entities: ["Voter"] }),

  query(getLeaders, { entities: ["Leader"] }),
  action(createLeader, { entities: ["Leader"] }),
  action(deleteLeader, { entities: ["Leader"] }),

  query(getCampaignEvents, { entities: ["CampaignEvent"] }),
  action(createCampaignEvent, { entities: ["CampaignEvent"] }),
  action(toggleCampaignEvent, { entities: ["CampaignEvent"] }),
  action(deleteCampaignEvent, { entities: ["CampaignEvent"] }),
  query(getEventAttendance, { entities: ["CampaignEvent", "EventAttendance"] }),

  query(getPublicEvent, { entities: ["CampaignEvent"] }),
  action(registerAttendance, {
    entities: ["CampaignEvent", "Voter", "EventAttendance"],
  }),
];
