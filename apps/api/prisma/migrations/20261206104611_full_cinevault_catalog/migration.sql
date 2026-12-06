-- AlterTable
ALTER TABLE "movie_copies" ADD COLUMN     "file_size_mb" INTEGER,
ADD COLUMN     "price" INTEGER,
ADD COLUMN     "purchase_batch_id" UUID,
ADD COLUMN     "storage_location_id" UUID;

-- AlterTable
ALTER TABLE "movies" ADD COLUMN     "genres" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "overview" TEXT,
ADD COLUMN     "runtime_minutes" INTEGER;

-- CreateTable
CREATE TABLE "storage_locations" (
    "id" UUID NOT NULL,
    "owner_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'hdd',
    "capacity_gb" INTEGER,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "storage_locations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "purchase_batches" (
    "id" UUID NOT NULL,
    "owner_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "vendor" TEXT,
    "purchased_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "total_price" INTEGER,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "purchase_batches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "import_records" (
    "id" UUID NOT NULL,
    "owner_id" TEXT NOT NULL,
    "file_name" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'completed',
    "total_rows" INTEGER NOT NULL DEFAULT 0,
    "created_movies" INTEGER NOT NULL DEFAULT 0,
    "created_copies" INTEGER NOT NULL DEFAULT 0,
    "skipped_rows" INTEGER NOT NULL DEFAULT 0,
    "purchase_batch_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "import_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "watchlist_items" (
    "id" UUID NOT NULL,
    "owner_id" TEXT NOT NULL,
    "movie_id" UUID NOT NULL,
    "priority" TEXT NOT NULL DEFAULT 'medium',
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "watchlist_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "collections" (
    "id" UUID NOT NULL,
    "owner_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "collections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "collection_items" (
    "id" UUID NOT NULL,
    "collection_id" UUID NOT NULL,
    "movie_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "collection_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "storage_locations_name_key" ON "storage_locations"("name");

-- CreateIndex
CREATE INDEX "storage_locations_owner_id_idx" ON "storage_locations"("owner_id");

-- CreateIndex
CREATE INDEX "purchase_batches_owner_id_idx" ON "purchase_batches"("owner_id");

-- CreateIndex
CREATE INDEX "import_records_owner_id_idx" ON "import_records"("owner_id");

-- CreateIndex
CREATE INDEX "import_records_purchase_batch_id_idx" ON "import_records"("purchase_batch_id");

-- CreateIndex
CREATE UNIQUE INDEX "watchlist_items_movie_id_key" ON "watchlist_items"("movie_id");

-- CreateIndex
CREATE INDEX "watchlist_items_owner_id_idx" ON "watchlist_items"("owner_id");

-- CreateIndex
CREATE UNIQUE INDEX "collections_name_key" ON "collections"("name");

-- CreateIndex
CREATE INDEX "collections_owner_id_idx" ON "collections"("owner_id");

-- CreateIndex
CREATE INDEX "collection_items_movie_id_idx" ON "collection_items"("movie_id");

-- CreateIndex
CREATE UNIQUE INDEX "collection_items_collection_id_movie_id_key" ON "collection_items"("collection_id", "movie_id");

-- CreateIndex
CREATE INDEX "movie_copies_storage_location_id_idx" ON "movie_copies"("storage_location_id");

-- CreateIndex
CREATE INDEX "movie_copies_purchase_batch_id_idx" ON "movie_copies"("purchase_batch_id");

-- AddForeignKey
ALTER TABLE "movie_copies" ADD CONSTRAINT "movie_copies_storage_location_id_fkey" FOREIGN KEY ("storage_location_id") REFERENCES "storage_locations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movie_copies" ADD CONSTRAINT "movie_copies_purchase_batch_id_fkey" FOREIGN KEY ("purchase_batch_id") REFERENCES "purchase_batches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "import_records" ADD CONSTRAINT "import_records_purchase_batch_id_fkey" FOREIGN KEY ("purchase_batch_id") REFERENCES "purchase_batches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "watchlist_items" ADD CONSTRAINT "watchlist_items_movie_id_fkey" FOREIGN KEY ("movie_id") REFERENCES "movies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collection_items" ADD CONSTRAINT "collection_items_collection_id_fkey" FOREIGN KEY ("collection_id") REFERENCES "collections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collection_items" ADD CONSTRAINT "collection_items_movie_id_fkey" FOREIGN KEY ("movie_id") REFERENCES "movies"("id") ON DELETE CASCADE ON UPDATE CASCADE;
