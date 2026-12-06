-- CreateTable
CREATE TABLE "movies" (
    "id" UUID NOT NULL,
    "owner_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "original_title" TEXT,
    "vietnamese_title" TEXT,
    "normalized_search_text" TEXT NOT NULL,
    "release_year" INTEGER,
    "poster_key" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "movies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "movie_copies" (
    "id" UUID NOT NULL,
    "owner_id" TEXT NOT NULL,
    "movie_id" UUID NOT NULL,
    "catalog_number" TEXT,
    "quality" TEXT,
    "edition" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "movie_copies_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "movies_owner_id_idx" ON "movies"("owner_id");

-- CreateIndex
CREATE INDEX "movie_copies_owner_id_catalog_number_idx" ON "movie_copies"("owner_id", "catalog_number");

-- CreateIndex
CREATE INDEX "movie_copies_movie_id_idx" ON "movie_copies"("movie_id");

-- AddForeignKey
ALTER TABLE "movie_copies" ADD CONSTRAINT "movie_copies_movie_id_fkey" FOREIGN KEY ("movie_id") REFERENCES "movies"("id") ON DELETE CASCADE ON UPDATE CASCADE;
