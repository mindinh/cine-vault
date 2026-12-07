-- AlterTable
ALTER TABLE "movie_copies" ADD COLUMN "home_code" TEXT;

-- CreateIndex
CREATE INDEX "movie_copies_owner_id_home_code_idx" ON "movie_copies"("owner_id", "home_code");
