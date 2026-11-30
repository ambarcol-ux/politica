-- Los votantes, líderes y eventos dejan de pertenecer a un usuario y pasan a
-- pertenecer a una campaña con varios miembros. Los datos existentes se
-- conservan: cada usuario que tenía datos recibe una campaña propia, de la que
-- queda como dueño ('owner').

-- 1. Tablas nuevas
CREATE TABLE "Campaign" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "name" TEXT NOT NULL,
    "candidateName" TEXT NOT NULL,
    "office" TEXT NOT NULL,
    "municipality" TEXT,
    "department" TEXT,
    "slogan" TEXT,

    CONSTRAINT "Campaign_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CampaignMember" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "campaignId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "leaderId" TEXT,

    CONSTRAINT "CampaignMember_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "User" ADD COLUMN "activeCampaignId" TEXT;

-- 2. Una campaña por cada usuario que ya tiene datos
CREATE TEMP TABLE "_owner_campaign" AS
SELECT owners."userId", gen_random_uuid()::text AS "campaignId"
FROM (
    SELECT "userId" FROM "Leader"
    UNION SELECT "userId" FROM "Voter"
    UNION SELECT "userId" FROM "CampaignEvent"
) owners;

INSERT INTO "Campaign" ("id", "name", "candidateName", "office")
SELECT oc."campaignId", 'Mi campaña', COALESCE(u."email", 'Candidato'), 'otro'
FROM "_owner_campaign" oc JOIN "User" u ON u."id" = oc."userId";

INSERT INTO "CampaignMember" ("id", "campaignId", "userId", "role")
SELECT gen_random_uuid()::text, oc."campaignId", oc."userId", 'owner'
FROM "_owner_campaign" oc;

UPDATE "User" u SET "activeCampaignId" = oc."campaignId"
FROM "_owner_campaign" oc WHERE oc."userId" = u."id";

-- 3. Pasar los datos de usuario a campaña
ALTER TABLE "Leader" ADD COLUMN "campaignId" TEXT;
ALTER TABLE "Voter" ADD COLUMN "campaignId" TEXT, ADD COLUMN "registeredById" TEXT;
ALTER TABLE "CampaignEvent" ADD COLUMN "campaignId" TEXT;

UPDATE "Leader" t SET "campaignId" = oc."campaignId" FROM "_owner_campaign" oc WHERE oc."userId" = t."userId";
UPDATE "Voter" t SET "campaignId" = oc."campaignId", "registeredById" = t."userId" FROM "_owner_campaign" oc WHERE oc."userId" = t."userId";
UPDATE "CampaignEvent" t SET "campaignId" = oc."campaignId" FROM "_owner_campaign" oc WHERE oc."userId" = t."userId";

ALTER TABLE "Leader" ALTER COLUMN "campaignId" SET NOT NULL;
ALTER TABLE "Voter" ALTER COLUMN "campaignId" SET NOT NULL;
ALTER TABLE "CampaignEvent" ALTER COLUMN "campaignId" SET NOT NULL;

DROP TABLE "_owner_campaign";

-- 4. Quitar la relación vieja con el usuario
ALTER TABLE "CampaignEvent" DROP CONSTRAINT "CampaignEvent_userId_fkey";
ALTER TABLE "Leader" DROP CONSTRAINT "Leader_userId_fkey";
ALTER TABLE "Voter" DROP CONSTRAINT "Voter_userId_fkey";
DROP INDEX "CampaignEvent_userId_idx";
DROP INDEX "Leader_userId_idx";
DROP INDEX "Voter_userId_documentId_key";
DROP INDEX "Voter_userId_idx";
ALTER TABLE "CampaignEvent" DROP COLUMN "userId";
ALTER TABLE "Leader" DROP COLUMN "userId";
ALTER TABLE "Voter" DROP COLUMN "userId";

-- 5. Índices y llaves nuevas
CREATE INDEX "CampaignMember_userId_idx" ON "CampaignMember"("userId");
CREATE UNIQUE INDEX "CampaignMember_campaignId_userId_key" ON "CampaignMember"("campaignId", "userId");
CREATE INDEX "CampaignEvent_campaignId_idx" ON "CampaignEvent"("campaignId");
CREATE INDEX "Leader_campaignId_idx" ON "Leader"("campaignId");
CREATE INDEX "Voter_campaignId_idx" ON "Voter"("campaignId");
CREATE UNIQUE INDEX "Voter_campaignId_documentId_key" ON "Voter"("campaignId", "documentId");

ALTER TABLE "CampaignMember" ADD CONSTRAINT "CampaignMember_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CampaignMember" ADD CONSTRAINT "CampaignMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CampaignMember" ADD CONSTRAINT "CampaignMember_leaderId_fkey" FOREIGN KEY ("leaderId") REFERENCES "Leader"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Leader" ADD CONSTRAINT "Leader_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Voter" ADD CONSTRAINT "Voter_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Voter" ADD CONSTRAINT "Voter_registeredById_fkey" FOREIGN KEY ("registeredById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "CampaignEvent" ADD CONSTRAINT "CampaignEvent_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;
