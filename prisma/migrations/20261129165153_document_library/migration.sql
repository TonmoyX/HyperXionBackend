-- CreateTable
CREATE TABLE "documents" (
    "id" UUID NOT NULL,
    "collection" TEXT NOT NULL DEFAULT 'rocket-science',
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT,
    "description_md" TEXT,
    "topic" TEXT,
    "level" "quiz_difficulty" NOT NULL DEFAULT 'beginner',
    "authors" TEXT,
    "publisher" TEXT,
    "published_year" INTEGER,
    "license" TEXT,
    "source_url" TEXT,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "file_media_id" UUID NOT NULL,
    "cover_media_id" UUID,
    "download_count" INTEGER NOT NULL DEFAULT 0,
    "seo_title" TEXT,
    "seo_description" TEXT,
    "status" "content_status" NOT NULL DEFAULT 'draft',
    "is_featured" BOOLEAN NOT NULL DEFAULT false,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "published_at" TIMESTAMPTZ(3),
    "created_by" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "documents_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "documents_slug_key" ON "documents"("slug");

-- CreateIndex
CREATE INDEX "documents_collection_status_sort_order_idx" ON "documents"("collection", "status", "sort_order");

-- CreateIndex
CREATE INDEX "documents_topic_idx" ON "documents"("topic");

-- AddForeignKey
ALTER TABLE "documents" ADD CONSTRAINT "documents_file_media_id_fkey" FOREIGN KEY ("file_media_id") REFERENCES "media_assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "documents" ADD CONSTRAINT "documents_cover_media_id_fkey" FOREIGN KEY ("cover_media_id") REFERENCES "media_assets"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "documents" ADD CONSTRAINT "documents_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;


ALTER TABLE "documents" ADD CONSTRAINT "documents_slug_format" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$');
ALTER TABLE "documents" ADD CONSTRAINT "documents_collection_format" CHECK ("collection" ~ '^[a-z0-9]+(-[a-z0-9]+)*$');
ALTER TABLE "documents" ADD CONSTRAINT "documents_year_range" CHECK ("published_year" IS NULL OR "published_year" BETWEEN 1600 AND 2200);
ALTER TABLE "documents" ADD CONSTRAINT "documents_downloads_nonneg" CHECK ("download_count" >= 0);
