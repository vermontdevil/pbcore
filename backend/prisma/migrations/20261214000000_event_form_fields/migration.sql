-- Replace the gendered event kinds with four generic types.
-- Existing rows are kept: men's/women's singles become SINGLES,
-- men's/women's doubles become DOUBLES.
CREATE TYPE "EventKind_new" AS ENUM ('SINGLES', 'SKINNY_SINGLES', 'DOUBLES', 'MIXED_DOUBLES');

ALTER TABLE "Event"
  ALTER COLUMN "kind" TYPE "EventKind_new"
  USING (
    CASE "kind"::text
      WHEN 'SINGLES_MEN' THEN 'SINGLES'
      WHEN 'SINGLES_WOMEN' THEN 'SINGLES'
      WHEN 'DOUBLES_MEN' THEN 'DOUBLES'
      WHEN 'DOUBLES_WOMEN' THEN 'DOUBLES'
      WHEN 'MIXED_DOUBLES' THEN 'MIXED_DOUBLES'
    END
  )::"EventKind_new";

DROP TYPE "EventKind";
ALTER TYPE "EventKind_new" RENAME TO "EventKind";

-- A tournament can now have many events of the same type.
DROP INDEX IF EXISTS "event_tournamentid_kind_key";

-- Entry limit (NULL = unlimited) and scoring rules.
ALTER TABLE "Event"
  ADD COLUMN "maxentries" INTEGER,
  ADD COLUMN "playto" INTEGER NOT NULL DEFAULT 11,
  ADD COLUMN "winby" INTEGER NOT NULL DEFAULT 2;
