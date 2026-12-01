-- Links únicos por líder, invitaciones personales de líder y origen/autorización
-- de cada votante.

-- Líderes: estado y código de su link. Los líderes existentes quedan activos y
-- reciben un código aleatorio.
ALTER TABLE "Leader" ADD COLUMN "status" TEXT NOT NULL DEFAULT 'activo';
ALTER TABLE "Leader" ADD COLUMN "referralCode" TEXT;
UPDATE "Leader" SET "referralCode" = substr(md5(random()::text || "id"), 1, 10);
ALTER TABLE "Leader" ALTER COLUMN "referralCode" SET NOT NULL;
CREATE UNIQUE INDEX "Leader_referralCode_key" ON "Leader"("referralCode");

-- Votantes: cómo llegaron y cuándo autorizaron el tratamiento de datos.
ALTER TABLE "Voter" ADD COLUMN "consentAt" TIMESTAMP(3),
ADD COLUMN "source" TEXT NOT NULL DEFAULT 'manual';
UPDATE "Voter" SET "source" = 'qr_evento' WHERE "registeredById" IS NULL;

-- Invitaciones personales de líder.
CREATE TABLE "LeaderInvitation" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "campaignId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "parentId" TEXT,
    "createdById" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "failedAttempts" INTEGER NOT NULL DEFAULT 0,
    "usedAt" TIMESTAMP(3),
    "leaderId" TEXT,

    CONSTRAINT "LeaderInvitation_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "LeaderInvitation_code_key" ON "LeaderInvitation"("code");
CREATE UNIQUE INDEX "LeaderInvitation_leaderId_key" ON "LeaderInvitation"("leaderId");
CREATE INDEX "LeaderInvitation_campaignId_idx" ON "LeaderInvitation"("campaignId");
ALTER TABLE "LeaderInvitation" ADD CONSTRAINT "LeaderInvitation_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "LeaderInvitation" ADD CONSTRAINT "LeaderInvitation_leaderId_fkey" FOREIGN KEY ("leaderId") REFERENCES "Leader"("id") ON DELETE SET NULL ON UPDATE CASCADE;
