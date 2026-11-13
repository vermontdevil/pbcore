-- CreateEnum
CREATE TYPE "EventKind" AS ENUM ('SINGLES_MEN', 'SINGLES_WOMEN', 'DOUBLES_MEN', 'DOUBLES_WOMEN', 'MIXED_DOUBLES');

-- AlterTable
ALTER TABLE "Event" DROP COLUMN "format",
ADD COLUMN     "kind" "EventKind" NOT NULL,
ADD COLUMN     "tournamentid" INTEGER NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "event_tournamentid_kind_key" ON "Event"("tournamentid", "kind");

-- AddForeignKey
ALTER TABLE "Event" ADD CONSTRAINT "fk_event_tournament" FOREIGN KEY ("tournamentid") REFERENCES "Tournament"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;
