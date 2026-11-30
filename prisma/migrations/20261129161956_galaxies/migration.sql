-- AlterEnum
ALTER TYPE "body_type" ADD VALUE 'galaxy';

-- AlterTable
ALTER TABLE "celestial_bodies" ADD COLUMN     "diameter_ly" DECIMAL(20,2);

ALTER TABLE "celestial_bodies" ADD CONSTRAINT "bodies_diameter_ly_pos" CHECK ("diameter_ly" IS NULL OR "diameter_ly" > 0);
