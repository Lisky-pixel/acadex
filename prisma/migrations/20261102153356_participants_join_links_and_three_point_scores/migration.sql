-- Peer review among a conference's own participants, private join links,
-- the "notify reviewers" step, and the 3/2/1 score with a justification.

ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'REVIEW_SUBMITTED';
ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'REVIEWERS_MATCHED';

-- AlterTable
ALTER TABLE "Assignment" ADD COLUMN IF NOT EXISTS "notifiedAt" TIMESTAMP(3);

-- Assignments made before this change were already emailed when matched.
UPDATE "Assignment" SET "notifiedAt" = "assignedAt";

-- AlterTable
ALTER TABLE "Conference" ADD COLUMN IF NOT EXISTS "joinToken" TEXT,
ADD COLUMN IF NOT EXISTS "reviewersNotifiedAt" TIMESTAMP(3);

-- Conferences that already had reviewers matched have, in effect, notified them.
UPDATE "Conference" SET "reviewersNotifiedAt" = "matchedAt" WHERE "matchedAt" IS NOT NULL;

-- Every live conference gets a private signup link.
UPDATE "Conference"
SET "joinToken" = replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')
WHERE "status" = 'ACTIVE';

-- Reviews move from 1–5 plus a recommendation to one 3/2/1 score:
-- recommended and strong → 3, recommended → 2, not recommended → 1.
ALTER TABLE "Review" ADD COLUMN     "justification" TEXT;
UPDATE "Review"
SET "score" = CASE
  WHEN "recommend" IS TRUE AND "score" >= 4 THEN 3
  WHEN "recommend" IS TRUE THEN 2
  WHEN "recommend" IS FALSE THEN 1
  ELSE NULL
END;
ALTER TABLE "Review" DROP COLUMN "recommend";

-- CreateTable
CREATE TABLE "ConferenceParticipant" (
    "conferenceId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ConferenceParticipant_pkey" PRIMARY KEY ("conferenceId","userId")
);

-- CreateIndex
CREATE INDEX "ConferenceParticipant_userId_idx" ON "ConferenceParticipant"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Conference_joinToken_key" ON "Conference"("joinToken");

-- AddForeignKey
ALTER TABLE "ConferenceParticipant" ADD CONSTRAINT "ConferenceParticipant_conferenceId_fkey" FOREIGN KEY ("conferenceId") REFERENCES "Conference"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConferenceParticipant" ADD CONSTRAINT "ConferenceParticipant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Everyone who has already submitted to a conference is one of its participants.
INSERT INTO "ConferenceParticipant" ("conferenceId", "userId", "joinedAt")
SELECT DISTINCT "conferenceId", "authorId", MIN("createdAt")
FROM "Submission"
GROUP BY "conferenceId", "authorId"
ON CONFLICT DO NOTHING;
