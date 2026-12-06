/* Idempotent seed: RBAC, Super Admin (if configured), and the initial content library. */
import 'dotenv/config';
import { Prisma, PrismaClient } from '@prisma/client';
import { ensureRbac } from '../src/cli/rbac';
import { hashPassword } from '../src/auth/password';
import { BODIES } from './seed-data/bodies';
import { ARTICLES, MISSIONS, NAVIGATION, PAGES, QUIZZES, QUIZ_CATEGORIES, SETTINGS } from './seed-data/content';
import { applyContentCopy } from './content-refresh';
import { DOCUMENTS, HOST_GALAXIES, SPACECRAFT, UNIVERSE_BODIES, UNIVERSE_MENU, UNIVERSE_PAGES } from './seed-data/universe';
import { createHash, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { env } from '../src/config/env';
import { LocalStorageProvider } from '../src/media/storage/local.storage';
import { S3StorageProvider } from '../src/media/storage/s3.storage';

const prisma = new PrismaClient();
const d = (s?: string) => (s ? new Date(s) : null);
const now = new Date();

async function main() {
  const role = await ensureRbac(prisma);

  let adminId: string | null = null;
  const email = process.env.ADMIN_BOOTSTRAP_EMAIL;
  const password = process.env.ADMIN_BOOTSTRAP_PASSWORD;
  if (email && password) {
    const admin = await prisma.user.upsert({
      where: { email },
      create: { email, displayName: 'Super Admin', passwordHash: await hashPassword(password), roles: { create: { roleId: role.id } } },
      update: {},
    });
    await prisma.userRole.createMany({ data: [{ userId: admin.id, roleId: role.id }], skipDuplicates: true });
    adminId = admin.id;
    console.log(`✓ Super Admin ready: ${email}`);
  } else {
    console.log('• ADMIN_BOOTSTRAP_EMAIL/PASSWORD not set — run `npm run admin:bootstrap` to create the Super Admin.');
  }

  // Celestial bodies (parents first)
  const ids = new Map<string, string>();
  for (const b of [...BODIES, ...UNIVERSE_BODIES].sort((a, z) => Number(!!a.parent) - Number(!!z.parent))) {
    const { parent, massKg, interestingFacts, scientificSources, ...rest } = b;
    const data = {
      ...rest,
      massKg: massKg ? new Prisma.Decimal(massKg) : null,
      interestingFacts: (interestingFacts ?? []) as Prisma.InputJsonValue,
      scientificSources: scientificSources as Prisma.InputJsonValue,
      parentBodyId: parent ? ids.get(parent) ?? null : null,
      status: 'published' as const,
      publishedAt: now,
      createdBy: adminId,
      updatedBy: adminId,
    };
    const row = await prisma.celestialBody.upsert({ where: { slug: b.slug }, create: data, update: {} });
    ids.set(b.slug, row.id);
  }
  // Link central black holes to their host galaxies (only when not already set by an admin).
  for (const [hole, galaxy] of Object.entries(HOST_GALAXIES)) {
    const g = await prisma.celestialBody.findUnique({ where: { slug: galaxy }, select: { id: true } });
    if (g) await prisma.celestialBody.updateMany({ where: { slug: hole, parentBodyId: null }, data: { parentBodyId: g.id } });
  }
  console.log(`✓ ${BODIES.length + UNIVERSE_BODIES.length} celestial bodies (incl. galaxies, black holes, stars, comets)`);

  for (const m of MISSIONS) {
    const { updates, roadmap, milestones, objectives, launchDate, completionDate, targetCompletionDate, plannedStartDate, ...rest } = m as any;
    const existing = await prisma.mission.findUnique({ where: { slug: m.slug } });
    if (existing) continue;
    await prisma.mission.create({
      data: {
        ...rest,
        objectives: objectives as Prisma.InputJsonValue,
        launchDate: d(launchDate), completionDate: d(completionDate), targetCompletionDate: d(targetCompletionDate), plannedStartDate: d(plannedStartDate),
        publishingStatus: 'published', publishedAt: now, createdBy: adminId, updatedBy: adminId,
        updates: { create: updates.map((u: any) => ({ ...u, eventDate: d(u.eventDate), status: 'published', publishedAt: now, authorId: adminId })) },
        roadmap: { create: roadmap.map((r: any, i: number) => ({ ...r, targetDate: d(r.targetDate), sortOrder: i, completedAt: r.status === 'completed' ? d(r.targetDate) ?? now : null })) },
        milestones: { create: milestones.map((r: any, i: number) => ({ ...r, targetDate: d(r.targetDate), sortOrder: i, completedAt: r.status === 'completed' ? d(r.targetDate) : null })) },
      },
    });
  }
  console.log(`✓ ${MISSIONS.length} missions`);

  const cats = new Map<string, string>();
  for (const c of QUIZ_CATEGORIES) {
    const row = await prisma.quizCategory.upsert({ where: { slug: c.slug }, create: c, update: {} });
    cats.set(c.slug, row.id);
  }
  for (const q of QUIZZES) {
    if (await prisma.quiz.findUnique({ where: { slug: q.slug } })) continue;
    await prisma.quiz.create({
      data: {
        slug: q.slug, title: q.title, summary: q.summary, difficulty: q.difficulty, timeLimitSeconds: q.timeLimitSeconds ?? null,
        categoryId: cats.get(q.category), status: 'published', publishedAt: now, createdBy: adminId, passingPercentage: 60, shuffleOptions: true,
        questions: {
          create: q.questions.map((qq, i) => ({
            questionTextMd: qq.questionTextMd, questionType: qq.questionType, explanationMd: qq.explanationMd, points: qq.points ?? 1, sortOrder: i,
            options: { create: qq.options.map(([optionText, isCorrect], j) => ({ optionText, isCorrect, sortOrder: j })) },
          })),
        },
      },
    });
  }
  console.log(`✓ ${QUIZ_CATEGORIES.length} quiz categories, ${QUIZZES.length} quizzes`);

  for (const a of ARTICLES) {
    await prisma.article.upsert({ where: { slug: a.slug }, create: { ...a, tags: [...a.tags], status: 'published', publishedAt: now, authorId: adminId }, update: {} });
  }
  console.log(`✓ ${ARTICLES.length} articles`);

  for (const p of [...PAGES, ...UNIVERSE_PAGES]) {
    if (await prisma.page.findUnique({ where: { slug: p.slug } })) continue;
    const { sections, ...fields } = p;
    await prisma.page.create({
      data: { ...fields, status: 'published', publishedAt: now, sections: { create: sections.map((s, i) => ({ sectionKey: s.sectionKey, contentJson: s.contentJson as Prisma.InputJsonValue, position: i })) } },
    });
  }
  console.log(`✓ ${PAGES.length + UNIVERSE_PAGES.length} CMS pages`);

  if ((await prisma.navigationItem.count()) === 0) {
    await prisma.navigationItem.createMany({ data: NAVIGATION.map((n) => ({ ...n })) });
  }
  await ensureUniverseMenu();
  await ensureMenuChild('Galaxies', '/galaxies', '/stars');
  await ensureFooterExplore();
  await ensureMenuChild('Rocket Science', '/rocket-science', '/spacecraft');
  for (const [key, value] of Object.entries(SETTINGS)) {
    await prisma.siteSetting.upsert({ where: { key }, create: { key, value: value as Prisma.InputJsonValue, updatedBy: adminId }, update: {} });
  }
  console.log('✓ navigation and site settings');

  // Spacecraft (linked to missions where they exist)
  for (const c of SPACECRAFT) {
    if (await prisma.spacecraft.findUnique({ where: { slug: c.slug } })) continue;
    const { missionSlug, sources, specs, interestingFacts, launchDate, endDate, ...rest } = c;
    const mission = missionSlug ? await prisma.mission.findUnique({ where: { slug: missionSlug }, select: { id: true } }) : null;
    await prisma.spacecraft.create({
      data: {
        ...rest,
        missionId: mission?.id ?? null,
        launchDate: d(launchDate),
        endDate: d(endDate),
        specs: specs as Prisma.InputJsonValue,
        interestingFacts: interestingFacts as Prisma.InputJsonValue,
        scientificSources: sources as Prisma.InputJsonValue,
        status: 'published',
        publishedAt: now,
        createdBy: adminId,
        updatedBy: adminId,
      },
    });
  }
  console.log(`✓ ${SPACECRAFT.length} spacecraft`);

  await seedDocuments(adminId);
  console.log(`✓ reader-facing copy applied (${await applyContentCopy(prisma)} records)`);
}

/** Stores the bundled PDFs through the configured storage provider (local, S3 or R2) and publishes them. */
async function seedDocuments(adminId: string | null) {
  const storage = env().MEDIA_STORAGE_PROVIDER === 's3' ? new S3StorageProvider() : new LocalStorageProvider();
  let created = 0;
  for (const doc of DOCUMENTS) {
    if (await prisma.document.findUnique({ where: { slug: doc.slug } })) continue;
    const body = readFileSync(join(__dirname, 'seed-data', 'files', doc.file));
    const id = randomUUID();
    const n = new Date();
    const objectKey = `uploads/${n.getUTCFullYear()}/${String(n.getUTCMonth() + 1).padStart(2, '0')}/${id}.pdf`;
    await storage.put(objectKey, body, 'application/pdf');
    const asset = await prisma.mediaAsset.create({
      data: {
        id, uploadedBy: adminId, provider: storage.name, bucket: storage.bucket, objectKey, kind: 'document',
        originalFilename: doc.file, mimeType: 'application/pdf', byteSize: BigInt(body.length), status: 'ready',
        checksumSha256: createHash('sha256').update(body).digest('hex'), altText: doc.title, credit: 'HyperXion Editorial Team', license: 'Free to read and share for education',
      },
    });
    const { file, ...fields } = doc;
    void file;
    await prisma.document.create({
      data: { ...fields, collection: 'rocket-science', fileMediaId: asset.id, authors: 'HyperXion Editorial Team', publisher: 'HyperXion', publishedYear: 2026, license: 'Free to read and share for education', status: 'published', publishedAt: now, createdBy: adminId },
    });
    created++;
  }
  console.log(`✓ ${DOCUMENTS.length} Rocket Science documents${created ? ` (${created} new)` : ''}`);
}

/** Footer "Explore" column with a short list of key sections (editable in the Navigation Manager). */
async function ensureFooterExplore() {
  const exists = await prisma.navigationItem.findFirst({ where: { location: 'footer', parentId: null, children: { some: {} } } });
  if (exists) return;
  const parent = await prisma.navigationItem.create({ data: { label: 'Explore', href: '/explore', location: 'footer', sortOrder: 0 } });
  const links = [
    { label: 'Missions', href: '/missions' },
    { label: 'Discoveries', href: '/discoveries' },
    { label: 'Quiz', href: '/quiz' },
  ];
  await prisma.navigationItem.createMany({ data: links.map((l, i) => ({ ...l, location: 'footer' as const, parentId: parent.id, sortOrder: i + 1 })) });
  console.log('✓ footer "Explore" column created');
}

/** Idempotently inserts a child into the Universe dropdown right after an existing sibling. */
async function ensureMenuChild(label: string, href: string, afterHref: string) {
  const parent = await prisma.navigationItem.findFirst({ where: { label: 'Universe', location: 'header', parentId: null } });
  if (!parent || (await prisma.navigationItem.findFirst({ where: { href, parentId: parent.id } }))) return;
  const after = await prisma.navigationItem.findFirst({ where: { href: afterHref, parentId: parent.id } });
  const pos = (after?.sortOrder ?? 0) + 1;
  await prisma.navigationItem.updateMany({ where: { parentId: parent.id, sortOrder: { gte: pos } }, data: { sortOrder: { increment: 1 } } });
  await prisma.navigationItem.create({ data: { label, href, location: 'header', parentId: parent.id, sortOrder: pos } });
  console.log(`✓ "${label}" added to the Universe menu`);
}

/** Idempotently turns the flat "Solar System" link into a "Universe" dropdown. */
async function ensureUniverseMenu() {
  if (await prisma.navigationItem.findFirst({ where: { label: 'Universe', location: 'header', parentId: null } })) return;
  const solar = await prisma.navigationItem.findFirst({ where: { href: '/solar-system', location: 'header', parentId: null } });
  const parent = await prisma.navigationItem.create({ data: { label: 'Universe', href: '#', location: 'header', sortOrder: solar?.sortOrder ?? 2 } });
  for (const [i, item] of UNIVERSE_MENU.entries()) {
    if (item.href === '/solar-system' && solar) {
      await prisma.navigationItem.update({ where: { id: solar.id }, data: { parentId: parent.id, sortOrder: i + 1 } });
    } else {
      await prisma.navigationItem.create({ data: { ...item, location: 'header', parentId: parent.id, sortOrder: i + 1 } });
    }
  }
  console.log('✓ Universe menu created');
}

/** Seed writes bypass the API, so tell the public site to refresh its cached pages. */
async function revalidateSite() {
  const url = process.env.FRONTEND_REVALIDATE_URL;
  const secret = process.env.REVALIDATE_SECRET;
  if (!url || !secret) return;
  const tags = ['home', 'site', 'navigation', 'pages', 'celestial-bodies', 'spacecraft', 'documents', 'missions', 'articles', 'quizzes', 'sitemap'];
  try {
    const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-revalidate-secret': secret }, body: JSON.stringify({ tags }), signal: AbortSignal.timeout(4000) });
    console.log(res.ok ? '✓ public site revalidated' : `• revalidation responded ${res.status}`);
  } catch {
    console.log('• public site not reachable — cached pages refresh on their own within minutes');
  }
}

main()
  .then(revalidateSite)
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
