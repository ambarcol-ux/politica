import { fakerES_MX as faker } from "@faker-js/faker";
import type { PrismaClient } from "@prisma/client";
import { sanitizeAndSerializeProviderData } from "wasp/server/auth";
import { newReferralCode } from "../../campaign/codes";

export const DEMO_EMAIL = "demo@campana.test";
const DEMO_PASSWORD = "demo12345";

const NEIGHBORHOODS = [
  "Laureles", "Belén", "Robledo", "Castilla", "Manrique",
  "Buenos Aires", "La América", "San Javier", "Aranjuez", "Envigado centro",
];
const STATIONS = [
  "I.E. Santa Rosa", "Colegio San José", "Coliseo municipal",
  "Escuela La Paz", "Universidad Pública sede 2",
];

/**
 * Crea una campaña de ejemplo para probar la app sin cargar datos a mano.
 * Inicia sesión con demo@campana.test / demo12345.
 * Se ejecuta con `wasp db seed seedCampaignDemo`.
 */
export async function seedCampaignDemo(prisma: PrismaClient) {
  faker.seed(2026);

  const existing = await prisma.user.findUnique({ where: { email: DEMO_EMAIL } });
  if (existing) {
    console.log(`La cuenta ${DEMO_EMAIL} ya existe; no se vuelve a sembrar.`);
    return;
  }

  const user = await prisma.user.create({
    data: {
      email: DEMO_EMAIL,
      username: DEMO_EMAIL,
      isAdmin: true,
      auth: {
        create: {
          identities: {
            create: {
              providerName: "email",
              providerUserId: DEMO_EMAIL,
              providerData: await sanitizeAndSerializeProviderData<"email">({
                // Wasp lo recibe en texto plano y lo guarda como hash.
                hashedPassword: DEMO_PASSWORD,
                isEmailVerified: true,
                emailVerificationSentAt: null,
                passwordResetSentAt: null,
              }),
            },
          },
        },
      },
    },
  });

  const campaign = await prisma.campaign.create({
    data: {
      name: "Campaña demo",
      candidateName: "Candidata Demo",
      office: "alcaldia",
      municipality: "San Martín",
      department: "Meta",
      slogan: "Datos de ejemplo",
      members: { create: { userId: user.id, role: "owner" } },
    },
  });
  await prisma.user.update({
    where: { id: user.id },
    data: { activeCampaignId: campaign.id },
  });

  const coordinator = await prisma.leader.create({
    data: {
      campaignId: campaign.id,
      referralCode: newReferralCode(),
      fullName: "Marta Lucía Restrepo",
      phone: "300 555 0101",
      zone: "Coordinación general",
      voteGoal: 600,
    },
  });
  const leaders = [coordinator];
  for (const [i, zone] of ["Laureles", "Belén", "Robledo", "Manrique"].entries()) {
    leaders.push(
      await prisma.leader.create({
        data: {
          campaignId: campaign.id,
          referralCode: newReferralCode(),
          fullName: faker.person.fullName(),
          documentId: String(43_000_000 + i * 1_234),
          phone: `3${faker.string.numeric(2)} ${faker.string.numeric(3)} ${faker.string.numeric(4)}`,
          zone,
          voteGoal: faker.helpers.arrayElement([80, 100, 120, 150]),
          parentId: coordinator.id,
        },
      }),
    );
  }

  const voters = [];
  for (let i = 0; i < 180; i++) {
    voters.push(
      await prisma.voter.create({
        data: {
          campaignId: campaign.id,
          registeredById: user.id,
          documentId: String(faker.number.int({ min: 1_000_000, max: 1_199_999_999 })),
          fullName: faker.person.fullName(),
          phone: faker.helpers.maybe(() => `3${faker.string.numeric(2)} ${faker.string.numeric(3)} ${faker.string.numeric(4)}`, {
            probability: 0.8,
          }),
          neighborhood: faker.helpers.arrayElement(NEIGHBORHOODS),
          pollingStation: faker.helpers.arrayElement(STATIONS),
          pollingTable: String(faker.number.int({ min: 1, max: 30 })),
          status: faker.helpers.weightedArrayElement([
            { value: "simpatizante", weight: 6 },
            { value: "confirmado", weight: 3 },
            { value: "voto", weight: 1 },
          ]),
          leaderId: faker.helpers.maybe(() => faker.helpers.arrayElement(leaders).id, {
            probability: 0.85,
          }),
        },
      }),
    );
  }

  const events = [
    { name: "Reunión de líderes", place: "Sede de campaña", days: -10 },
    { name: "Encuentro comunitario Belén", place: "Parque de Belén", days: -3 },
    { name: "Caravana de cierre", place: "Estadio", days: 7 },
  ];
  for (const ev of events) {
    const created = await prisma.campaignEvent.create({
      data: {
        campaignId: campaign.id,
        name: ev.name,
        place: ev.place,
        startsAt: faker.date.soon({ days: 1, refDate: new Date(Date.now() + ev.days * 86_400_000) }),
        isOpen: ev.days >= 0,
      },
    });
    if (ev.days < 0) {
      const attendees = faker.helpers.arrayElements(voters, { min: 20, max: 45 });
      await prisma.eventAttendance.createMany({
        data: attendees.map((v) => ({ eventId: created.id, voterId: v.id })),
      });
    }
  }

  console.log(`Campaña demo creada. Inicia sesión con ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
}
