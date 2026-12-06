-- DropForeignKey
ALTER TABLE "movie_copies" DROP CONSTRAINT IF EXISTS "movie_copies_storage_location_id_fkey";

-- DropIndex
DROP INDEX IF EXISTS "movie_copies_storage_location_id_idx";

-- AlterTable: rename quality -> format to preserve existing data, remove storage_location_id, add audio_spec & raw_title
ALTER TABLE "movie_copies" RENAME COLUMN "quality" TO "format";

ALTER TABLE "movie_copies"
  DROP COLUMN IF EXISTS "storage_location_id",
  ADD COLUMN IF NOT EXISTS "audio_spec" TEXT,
  ADD COLUMN IF NOT EXISTS "raw_title" TEXT;

-- DropTable
DROP TABLE IF EXISTS "storage_locations";

-- AlterTable: add TMDB enrichment fields to movies
ALTER TABLE "movies"
  ADD COLUMN IF NOT EXISTS "tmdb_id" INTEGER,
  ADD COLUMN IF NOT EXISTS "imdb_id" TEXT,
  ADD COLUMN IF NOT EXISTS "poster_url" TEXT,
  ADD COLUMN IF NOT EXISTS "backdrop_url" TEXT,
  ADD COLUMN IF NOT EXISTS "tmdb_rating" DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS "director" TEXT,
  ADD COLUMN IF NOT EXISTS "cast" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "enriched_at" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "import_presets" (
    "id" UUID NOT NULL,
    "owner_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "vendor" TEXT,
    "config" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "import_presets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "movies_owner_id_tmdb_id_idx" ON "movies"("owner_id", "tmdb_id");

-- CreateIndex
CREATE INDEX "import_presets_owner_id_idx" ON "import_presets"("owner_id");

-- CreateIndex
CREATE UNIQUE INDEX "import_presets_owner_id_name_key" ON "import_presets"("owner_id", "name");
