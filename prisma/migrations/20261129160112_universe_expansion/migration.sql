-- CreateEnum
CREATE TYPE "spacecraft_type" AS ENUM ('probe', 'orbiter', 'lander', 'rover', 'space_telescope', 'space_station', 'crewed_capsule', 'other');

-- CreateEnum
CREATE TYPE "spacecraft_status" AS ENUM ('planned', 'active', 'completed', 'retired', 'lost');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "body_type" ADD VALUE 'black_hole';
ALTER TYPE "body_type" ADD VALUE 'comet';

-- DropIndex
DROP INDEX "celestial_bodies_body_type_idx";

-- AlterTable
ALTER TABLE "celestial_bodies" ADD COLUMN     "classification" TEXT,
ADD COLUMN     "constellation" TEXT,
ADD COLUMN     "distance_from_earth_ly" DECIMAL(24,4),
ADD COLUMN     "is_solar_system" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "spectral_type" TEXT,
ALTER COLUMN "mass_kg" SET DATA TYPE DECIMAL(65,3);

-- CreateTable
CREATE TABLE "spacecraft" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "spacecraft_type" "spacecraft_type" NOT NULL DEFAULT 'probe',
    "operator" TEXT,
    "mission_status" "spacecraft_status" NOT NULL DEFAULT 'active',
    "mission_id" UUID,
    "destination" TEXT,
    "short_description" TEXT,
    "description_md" TEXT,
    "launch_date" DATE,
    "end_date" DATE,
    "launch_vehicle" TEXT,
    "mass_kg" DECIMAL(14,2),
    "power_source" TEXT,
    "specs" JSONB,
    "interesting_facts" JSONB,
    "scientific_sources" JSONB,
    "seo_title" TEXT,
    "seo_description" TEXT,
    "status" "content_status" NOT NULL DEFAULT 'draft',
    "is_featured" BOOLEAN NOT NULL DEFAULT false,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "published_at" TIMESTAMPTZ(3),
    "created_by" UUID,
    "updated_by" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "spacecraft_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "spacecraft_media" (
    "id" UUID NOT NULL,
    "spacecraft_id" UUID NOT NULL,
    "media_asset_id" UUID NOT NULL,
    "role" "media_role" NOT NULL DEFAULT 'gallery',
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "caption" TEXT,

    CONSTRAINT "spacecraft_media_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "spacecraft_slug_key" ON "spacecraft"("slug");

-- CreateIndex
CREATE INDEX "spacecraft_status_sort_order_idx" ON "spacecraft"("status", "sort_order");

-- CreateIndex
CREATE INDEX "spacecraft_spacecraft_type_idx" ON "spacecraft"("spacecraft_type");

-- CreateIndex
CREATE INDEX "spacecraft_media_spacecraft_id_role_sort_order_idx" ON "spacecraft_media"("spacecraft_id", "role", "sort_order");

-- CreateIndex
CREATE INDEX "celestial_bodies_body_type_is_solar_system_idx" ON "celestial_bodies"("body_type", "is_solar_system");

-- AddForeignKey
ALTER TABLE "spacecraft" ADD CONSTRAINT "spacecraft_mission_id_fkey" FOREIGN KEY ("mission_id") REFERENCES "missions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "spacecraft_media" ADD CONSTRAINT "spacecraft_media_spacecraft_id_fkey" FOREIGN KEY ("spacecraft_id") REFERENCES "spacecraft"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "spacecraft_media" ADD CONSTRAINT "spacecraft_media_media_asset_id_fkey" FOREIGN KEY ("media_asset_id") REFERENCES "media_assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Integrity rules for the universe expansion
ALTER TABLE "spacecraft" ADD CONSTRAINT "spacecraft_slug_format" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$');
ALTER TABLE "spacecraft" ADD CONSTRAINT "spacecraft_mass_pos" CHECK ("mass_kg" IS NULL OR "mass_kg" > 0);
ALTER TABLE "spacecraft" ADD CONSTRAINT "spacecraft_dates_order" CHECK ("end_date" IS NULL OR "launch_date" IS NULL OR "end_date" >= "launch_date");
ALTER TABLE "celestial_bodies" ADD CONSTRAINT "bodies_distance_ly_nonneg" CHECK ("distance_from_earth_ly" IS NULL OR "distance_from_earth_ly" >= 0);
CREATE UNIQUE INDEX "spacecraft_media_one_cover"     ON "spacecraft_media" ("spacecraft_id") WHERE "role" = 'cover';
CREATE UNIQUE INDEX "spacecraft_media_one_thumbnail" ON "spacecraft_media" ("spacecraft_id") WHERE "role" = 'thumbnail';
