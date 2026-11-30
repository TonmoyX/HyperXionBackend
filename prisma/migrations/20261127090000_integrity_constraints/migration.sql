-- Integrity rules that Prisma's schema language cannot express.

-- Progress percentages must stay within 0..100
ALTER TABLE "missions"      ADD CONSTRAINT "missions_progress_range"      CHECK ("progress_percent" BETWEEN 0 AND 100);
ALTER TABLE "roadmap_items" ADD CONSTRAINT "roadmap_items_progress_range" CHECK ("progress_percent" BETWEEN 0 AND 100);

-- Quiz settings sanity
ALTER TABLE "quizzes"   ADD CONSTRAINT "quizzes_passing_range"   CHECK ("passing_percentage" BETWEEN 0 AND 100);
ALTER TABLE "quizzes"   ADD CONSTRAINT "quizzes_time_limit_pos"  CHECK ("time_limit_seconds" IS NULL OR "time_limit_seconds" > 0);
ALTER TABLE "quizzes"   ADD CONSTRAINT "quizzes_max_attempts_pos" CHECK ("max_attempts_per_user" IS NULL OR "max_attempts_per_user" > 0);
ALTER TABLE "quizzes"   ADD CONSTRAINT "quizzes_availability_window" CHECK ("available_until" IS NULL OR "available_from" IS NULL OR "available_until" > "available_from");
ALTER TABLE "questions" ADD CONSTRAINT "questions_points_pos"    CHECK ("points" > 0);
ALTER TABLE "quiz_attempts" ADD CONSTRAINT "quiz_attempts_percentage_range" CHECK ("percentage" IS NULL OR "percentage" BETWEEN 0 AND 100);

-- Scientific measurements cannot be negative where physically meaningless
ALTER TABLE "celestial_bodies" ADD CONSTRAINT "bodies_diameter_pos" CHECK ("diameter_km" IS NULL OR "diameter_km" > 0);
ALTER TABLE "celestial_bodies" ADD CONSTRAINT "bodies_mass_pos"     CHECK ("mass_kg" IS NULL OR "mass_kg" > 0);
ALTER TABLE "celestial_bodies" ADD CONSTRAINT "bodies_moons_nonneg" CHECK ("number_of_moons" IS NULL OR "number_of_moons" >= 0);
ALTER TABLE "celestial_bodies" ADD CONSTRAINT "bodies_no_self_parent" CHECK ("parent_body_id" IS NULL OR "parent_body_id" <> "id");

-- Slugs: lowercase, digits and hyphens
ALTER TABLE "celestial_bodies" ADD CONSTRAINT "bodies_slug_format"   CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$');
ALTER TABLE "missions"         ADD CONSTRAINT "missions_slug_format" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$');
ALTER TABLE "articles"         ADD CONSTRAINT "articles_slug_format" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$');
ALTER TABLE "quizzes"          ADD CONSTRAINT "quizzes_slug_format"  CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$');
ALTER TABLE "pages"            ADD CONSTRAINT "pages_slug_format"    CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$');

-- Exactly one cover image and one thumbnail per body / mission
CREATE UNIQUE INDEX "body_media_one_cover"        ON "body_media" ("body_id")       WHERE "role" = 'cover';
CREATE UNIQUE INDEX "body_media_one_thumbnail"    ON "body_media" ("body_id")       WHERE "role" = 'thumbnail';
CREATE UNIQUE INDEX "mission_media_one_cover"     ON "mission_media" ("mission_id") WHERE "role" = 'cover';
CREATE UNIQUE INDEX "mission_media_one_thumbnail" ON "mission_media" ("mission_id") WHERE "role" = 'thumbnail';

-- Media byte sizes are positive
ALTER TABLE "media_assets" ADD CONSTRAINT "media_size_pos" CHECK ("byte_size" > 0);

-- Audit records are append-only for application accounts
CREATE OR REPLACE FUNCTION hx_audit_logs_append_only() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs is append-only' USING ERRCODE = 'insufficient_privilege';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "audit_logs_no_update" BEFORE UPDATE OR DELETE ON "audit_logs"
  FOR EACH ROW EXECUTE FUNCTION hx_audit_logs_append_only();
