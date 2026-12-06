/*
 * Applies the reader-facing copy in prisma/copy/* to the database.
 *
 * Only rows that already exist are touched (matched by slug, key or title), so content deleted in
 * the admin panel is never brought back. Media, status, dates and numeric data are left alone.
 *
 *   npm run content:refresh
 */
import 'dotenv/config';
import { Prisma, PrismaClient } from '@prisma/client';
import { BODY_COPY } from './copy/bodies';
import { ARTICLE_COPY, CRAFT_COPY, DOCUMENT_COPY, MISSION_COPY, PAGE_COPY, QUESTION_COPY, QUIZ_COPY, ROADMAP_COPY, SECTION_COPY, SETTINGS_COPY, UPDATE_COPY } from './copy/site';

const asJson = (v: unknown) => v as Prisma.InputJsonValue;

export async function applyContentCopy(prisma: PrismaClient) {
  let n = 0;
  const count = (r: { count: number }) => (n += r.count);

  for (const [slug, c] of Object.entries(BODY_COPY)) {
    const { interestingFacts, ...rest } = c;
    count(await prisma.celestialBody.updateMany({ where: { slug }, data: { ...rest, ...(interestingFacts && { interestingFacts: asJson(interestingFacts) }) } }));
  }
  for (const [slug, c] of Object.entries(MISSION_COPY)) count(await prisma.mission.updateMany({ where: { slug }, data: c }));
  for (const [slug, c] of Object.entries(CRAFT_COPY)) {
    const { interestingFacts, ...rest } = c;
    count(await prisma.spacecraft.updateMany({ where: { slug }, data: { ...rest, ...(interestingFacts && { interestingFacts: asJson(interestingFacts) }) } }));
  }
  for (const [slug, c] of Object.entries(ARTICLE_COPY)) count(await prisma.article.updateMany({ where: { slug }, data: c }));
  for (const [slug, c] of Object.entries(DOCUMENT_COPY)) count(await prisma.document.updateMany({ where: { slug }, data: c }));
  for (const [slug, c] of Object.entries(QUIZ_COPY)) count(await prisma.quiz.updateMany({ where: { slug }, data: c }));
  for (const [text, c] of Object.entries(QUESTION_COPY)) count(await prisma.question.updateMany({ where: { questionTextMd: text }, data: c }));
  for (const [title, c] of Object.entries(UPDATE_COPY)) count(await prisma.missionUpdate.updateMany({ where: { title }, data: c }));
  for (const [title, descriptionMd] of Object.entries(ROADMAP_COPY)) count(await prisma.roadmapItem.updateMany({ where: { title }, data: { descriptionMd } }));
  for (const [slug, c] of Object.entries(PAGE_COPY)) count(await prisma.page.updateMany({ where: { slug }, data: c }));

  // Section JSON is merged so images, CTAs and limits chosen in the admin panel survive.
  for (const [key, patch] of Object.entries(SECTION_COPY)) {
    const [slug, sectionKey] = key.split(':');
    const rows = await prisma.pageSection.findMany({ where: { sectionKey, page: { slug } }, select: { id: true, contentJson: true } });
    for (const row of rows) {
      const current = (row.contentJson ?? {}) as Record<string, unknown>;
      await prisma.pageSection.update({ where: { id: row.id }, data: { contentJson: asJson({ ...current, ...patch }) } });
      n++;
    }
  }
  for (const [key, patch] of Object.entries(SETTINGS_COPY)) {
    const row = await prisma.siteSetting.findUnique({ where: { key } });
    if (!row) continue;
    await prisma.siteSetting.update({ where: { key }, data: { value: asJson({ ...(row.value as Record<string, unknown>), ...patch }) } });
    n++;
  }
  return n;
}

if (require.main === module) {
  const prisma = new PrismaClient();
  applyContentCopy(prisma)
    .then((n) => console.log(`✓ content copy applied to ${n} records`))
    .catch((e) => {
      console.error(e);
      process.exit(1);
    })
    .finally(() => prisma.$disconnect());
}
