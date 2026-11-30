import { config } from 'dotenv';
config();
import { testDatabaseUrl } from './global-setup';
process.env.DATABASE_URL = testDatabaseUrl();
process.env.NODE_ENV = 'test';
process.env.MEDIA_LOCAL_DIR = './storage-test';
process.env.MFA_REQUIRED = 'false';
// Never use real Cloudflare credentials from .env in tests (the suite uses an R2 test double).
for (const k of ['ACCOUNT_ID', 'BUCKET', 'ACCESS_KEY_ID', 'SECRET_ACCESS_KEY', 'PUBLIC_URL']) process.env[`CLOUDFLARE_R2_${k}`] = '';

import request from 'supertest';
import { existsSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import type { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { createApp } from '../src/bootstrap-app';
import { ensureRbac } from '../src/cli/rbac';
import { hashPassword } from '../src/auth/password';
import { LocalStorageProvider } from '../src/media/storage/local.storage';
import { StorageRegistry } from '../src/media/storage/storage.registry';
import { CloudflareService } from '../src/integrations/cloudflare.service';
import { gunzipSync } from 'node:zlib';

const RUN = Date.now().toString(36);
const EMAIL = `e2e-admin-${RUN}@hyperxion.test`;
const PASSWORD = 'E2e-Strong-Password-42';

describe('HyperXion API (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  let agent: ReturnType<typeof request.agent>;
  let csrf: string;
  const api = (p: string) => `/api/v1${p}`;
  const waitFor = async <T>(fn: () => Promise<T | null | undefined>, ms = 8000) => {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      const v = await fn();
      if (v) return v;
      await new Promise((r) => setTimeout(r, 100));
    }
    throw new Error('timeout');
  };

  beforeAll(async () => {
    prisma = new PrismaClient({ datasources: { db: { url: process.env.DATABASE_URL } } });
    const role = await ensureRbac(prisma);
    await prisma.user.create({ data: { email: EMAIL, displayName: 'E2E Admin', passwordHash: await hashPassword(PASSWORD), roles: { create: { roleId: role.id } } } });
    app = await createApp();
    await app.init();
    agent = request.agent(app.getHttpServer());
  });

  afterAll(async () => {
    await app?.close();
    await prisma?.$disconnect();
  });

  describe('authentication & authorization', () => {
    it('rejects unauthenticated admin API access', async () => {
      const r = await request(app.getHttpServer()).get(api('/admin/dashboard')).expect(401);
      expect(r.body.error.code).toBe('UNAUTHENTICATED');
      expect(r.body.error.requestId).toBeDefined();
    });

    it('rejects bad credentials', async () => {
      const r = await request(app.getHttpServer()).post(api('/auth/login')).send({ email: EMAIL, password: 'wrong-password' }).expect(401);
      expect(r.body.error.code).toBe('UNAUTHENTICATED');
    });

    it('logs in with an HttpOnly session cookie and returns a CSRF token', async () => {
      const r = await agent.post(api('/auth/login')).send({ email: EMAIL, password: PASSWORD }).expect(200);
      const cookie = String(r.headers['set-cookie']);
      expect(cookie).toContain('hx_admin_session=');
      expect(cookie).toContain('HttpOnly');
      expect(cookie).toContain('SameSite=Strict');
      csrf = r.body.data.csrfToken;
      expect(csrf).toBeTruthy();
      const s = await agent.get(api('/auth/session')).expect(200);
      expect(s.body.data.user.permissions).toContain('planets.publish');
    });

    it('requires a CSRF token for cookie-authenticated writes', async () => {
      const r = await agent.post(api('/admin/celestial-bodies')).send({ name: 'X', bodyType: 'planet' }).expect(403);
      expect(r.body.error.code).toBe('CSRF_INVALID');
    });

    it('rejects writes from a foreign origin', async () => {
      await agent.post(api('/admin/celestial-bodies')).set('x-csrf-token', csrf).set('origin', 'https://evil.example').send({ name: 'X', bodyType: 'planet' }).expect(403);
    });

    it('validates request bodies', async () => {
      const r = await agent.post(api('/admin/celestial-bodies')).set('x-csrf-token', csrf).send({ name: '', bodyType: 'comet', hacker: true }).expect(422);
      expect(r.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('planet creation, media and publishing', () => {
    let bodyId: string;

    it('creates a draft that is not publicly visible', async () => {
      const r = await agent
        .post(api('/admin/celestial-bodies'))
        .set('x-csrf-token', csrf)
        .send({ name: `Kepler Test ${RUN}`, bodyType: 'planet', shortDescription: 'A test world.', diameterKm: 12000, massKg: '5.9e24', gravityMS2: 9.1, scientificSources: [{ title: 'Test source', url: 'https://example.org' }] })
        .expect(201);
      bodyId = r.body.data.id;
      expect(r.body.data.slug).toBe(`kepler-test-${RUN}`);
      expect(r.body.data.status).toBe('draft');
      await request(app.getHttpServer()).get(api(`/celestial-bodies/kepler-test-${RUN}`)).expect(404);
      const list = await request(app.getHttpServer()).get(api('/celestial-bodies')).expect(200);
      expect(list.body.data.find((b: { slug: string }) => b.slug === `kepler-test-${RUN}`)).toBeUndefined();
    });

    it('uploads an image through the pre-signed flow and attaches it as cover', async () => {
      const png = await sharp({ create: { width: 800, height: 600, channels: 3, background: '#1d4ed8' } }).png().toBuffer();
      const u = await agent.post(api('/admin/media/upload-url')).set('x-csrf-token', csrf).send({ filename: 'test.png', mimeType: 'image/png', byteSize: png.length, altText: 'Blue test', credit: 'HyperXion', license: 'CC0' }).expect(201);
      const { mediaId, upload } = u.body.data;
      await request(app.getHttpServer()).put(upload.url).set('content-type', 'image/png').send(png).expect(200);
      await agent.post(api(`/admin/media/${mediaId}/complete`)).set('x-csrf-token', csrf).expect(200);
      const ready = await waitFor(async () => {
        const m = await prisma.mediaAsset.findUnique({ where: { id: mediaId } });
        return m?.status === 'ready' ? m : null;
      });
      expect(ready.width).toBe(800);
      expect(Object.keys(ready.variants as object)).toEqual(expect.arrayContaining(['thumb', 'small', 'medium_avif']));
      const a = await agent.post(api(`/admin/celestial-bodies/${bodyId}/media`)).set('x-csrf-token', csrf).send({ mediaAssetId: mediaId, role: 'cover' }).expect(201);
      expect(a.body.data.coverImage.url).toContain('/media/uploads/');
    });

    it('rejects uploads whose content does not match the declared type', async () => {
      const fake = Buffer.from('<svg onload=alert(1)>not an image</svg>');
      const u = await agent.post(api('/admin/media/upload-url')).set('x-csrf-token', csrf).send({ filename: 'x.png', mimeType: 'image/png', byteSize: fake.length }).expect(201);
      await request(app.getHttpServer()).put(u.body.data.upload.url).set('content-type', 'image/png').send(fake).expect(200);
      const r = await agent.post(api(`/admin/media/${u.body.data.mediaId}/complete`)).set('x-csrf-token', csrf).expect(422);
      expect(r.body.error.code).toBe('UPLOAD_INVALID');
    });

    it('rejects disallowed file types up front', async () => {
      await agent.post(api('/admin/media/upload-url')).set('x-csrf-token', csrf).send({ filename: 'x.svg', mimeType: 'image/svg+xml', byteSize: 100 }).expect(422);
    });

    it('publishes and the public page shows the record with media', async () => {
      await agent.post(api(`/admin/celestial-bodies/${bodyId}/publish`)).set('x-csrf-token', csrf).send({}).expect(200);
      const r = await request(app.getHttpServer()).get(api(`/celestial-bodies/kepler-test-${RUN}`)).expect(200);
      expect(r.body.data.name).toBe(`Kepler Test ${RUN}`);
      expect(r.body.data.coverImage.altText).toBe('Blue test');
      expect(r.body.data.createdBy).toBeUndefined();
    });

    it('permanently deletes unused media from the database and storage, but refuses while in use', async () => {
      const png = await sharp({ create: { width: 700, height: 400, channels: 3, background: '#7c3aed' } }).png().toBuffer();
      const u = await agent.post(api('/admin/media/upload-url')).set('x-csrf-token', csrf).send({ filename: 'delete-me.png', mimeType: 'image/png', byteSize: png.length }).expect(201);
      const { mediaId, upload } = u.body.data;
      await request(app.getHttpServer()).put(upload.url).set('content-type', 'image/png').send(png).expect(200);
      await agent.post(api(`/admin/media/${mediaId}/complete`)).set('x-csrf-token', csrf).expect(200);
      const ready = await waitFor(async () => {
        const m = await prisma.mediaAsset.findUnique({ where: { id: mediaId } });
        return m?.status === 'ready' ? m : null;
      });
      const keys = [ready.objectKey, ...Object.values(ready.variants as Record<string, { key: string }>).map((v) => v.key)];
      const storage = new LocalStorageProvider();
      for (const k of keys) expect(await storage.head(k)).not.toBeNull();

      // In use → refused, with the reason listed
      await agent.post(api(`/admin/celestial-bodies/${bodyId}/media`)).set('x-csrf-token', csrf).send({ mediaAssetId: mediaId, role: 'gallery' }).expect(201);
      const blocked = await agent.delete(api(`/admin/media/${mediaId}/permanent`)).set('x-csrf-token', csrf).expect(409);
      expect(blocked.body.error.details.join(' ')).toContain(`Kepler Test ${RUN}`);
      await agent.delete(api(`/admin/media/${mediaId}/permanent`)).expect(403); // CSRF still required

      // Detach → delete succeeds and every object is gone
      await agent.delete(api(`/admin/celestial-bodies/${bodyId}/media/${mediaId}`)).set('x-csrf-token', csrf).expect(200);
      const del = await agent.delete(api(`/admin/media/${mediaId}/permanent`)).set('x-csrf-token', csrf).expect(200);
      expect(del.body.data).toMatchObject({ deleted: true, provider: 'local', objectsDeleted: keys.length, objectsFailed: [] });
      expect(await prisma.mediaAsset.findUnique({ where: { id: mediaId } })).toBeNull();
      for (const k of keys) expect(await storage.head(k)).toBeNull();
      expect(existsSync(storage.path(`variants/${mediaId}`))).toBe(false);
      await agent.get(api(`/admin/media/${mediaId}`)).expect(404);
      const log = await prisma.auditLog.findFirst({ where: { entityId: mediaId, action: 'media.deleted_permanently' } });
      expect(log).not.toBeNull();
    });

    it('archiving removes it from public view', async () => {
      await agent.post(api(`/admin/celestial-bodies/${bodyId}/archive`)).set('x-csrf-token', csrf).expect(200);
      await request(app.getHttpServer()).get(api(`/celestial-bodies/kepler-test-${RUN}`)).expect(404);
    });
  });

  describe('mission workflow', () => {
    let missionId: string;

    it('creates a mission with update and roadmap, then publishes it', async () => {
      const m = await agent.post(api('/admin/missions')).set('x-csrf-token', csrf).send({ missionCode: `HX-T${RUN.toUpperCase()}`, title: `Test Mission ${RUN}`, summary: 'Testing', destination: 'Mars', objectives: ['Test'] }).expect(201);
      missionId = m.body.data.id;
      await agent.patch(api(`/admin/missions/${missionId}`)).set('x-csrf-token', csrf).send({ operationalStatus: 'in_progress', progressPercent: 40 }).expect(200);
      const u = await agent.post(api(`/admin/missions/${missionId}/updates`)).set('x-csrf-token', csrf).send({ title: 'Kick-off', summary: 'Started' }).expect(201);
      await agent.post(api(`/admin/mission-updates/${u.body.data.id}/publish`)).set('x-csrf-token', csrf).send({}).expect(200);
      await agent.post(api(`/admin/missions/${missionId}/roadmap`)).set('x-csrf-token', csrf).send({ title: 'Phase A', progressPercent: 50, status: 'in_progress' }).expect(201);
      await agent.post(api(`/admin/missions/${missionId}/roadmap`)).set('x-csrf-token', csrf).send({ title: 'Secret phase', isPublic: false }).expect(201);
      await agent.post(api(`/admin/missions/${missionId}/milestones`)).set('x-csrf-token', csrf).send({ title: 'Launch', status: 'completed' }).expect(201);

      await request(app.getHttpServer()).get(api(`/missions/test-mission-${RUN}`)).expect(404);
      await agent.post(api(`/admin/missions/${missionId}/publish`)).set('x-csrf-token', csrf).send({}).expect(200);

      const pub = await request(app.getHttpServer()).get(api(`/missions/test-mission-${RUN}`)).expect(200);
      expect(pub.body.data.progressPercent).toBe(40);
      expect(pub.body.data.operationalStatus).toBe('in_progress');
      expect(pub.body.data.latestUpdates).toHaveLength(1);
      expect(pub.body.data.publishingStatus).toBeUndefined();
      const roadmap = await request(app.getHttpServer()).get(api(`/missions/test-mission-${RUN}/roadmap`)).expect(200);
      expect(roadmap.body.data.items.map((i: { title: string }) => i.title)).toEqual(['Phase A']);
      const milestones = await request(app.getHttpServer()).get(api(`/missions/test-mission-${RUN}/milestones`)).expect(200);
      expect(milestones.body.data.items[0].completedAt).toBeTruthy();
    });

    it('enforces mission status transitions and progress bounds', async () => {
      await agent.patch(api(`/admin/missions/${missionId}`)).set('x-csrf-token', csrf).send({ operationalStatus: 'completed' }).expect(200);
      const r = await agent.patch(api(`/admin/missions/${missionId}`)).set('x-csrf-token', csrf).send({ operationalStatus: 'in_progress' }).expect(409);
      expect(r.body.error.code).toBe('INVALID_STATE');
      await agent.patch(api(`/admin/missions/${missionId}`)).set('x-csrf-token', csrf).send({ progressPercent: 150 }).expect(422);
      const m = await prisma.mission.findUniqueOrThrow({ where: { id: missionId } });
      expect(m.progressPercent).toBe(100);
      expect(m.completionDate).toBeTruthy();
    });
  });

  describe('quiz engine', () => {
    let quizId: string;
    let questionIds: string[] = [];

    it('refuses to publish an invalid quiz, then publishes a valid one', async () => {
      const q = await agent.post(api('/admin/quizzes')).set('x-csrf-token', csrf).send({ title: `E2E Quiz ${RUN}`, timeLimitSeconds: 300, passingPercentage: 50 }).expect(201);
      quizId = q.body.data.id;
      const bad = await agent.post(api(`/admin/quizzes/${quizId}/publish`)).set('x-csrf-token', csrf).send({}).expect(422);
      expect(bad.body.error.details).toContain('Quiz must contain at least one question.');

      const q1 = await agent.post(api(`/admin/quizzes/${quizId}/questions`)).set('x-csrf-token', csrf).send({ questionTextMd: 'Closest planet to the Sun?', questionType: 'single_choice', options: [{ optionText: 'Mercury', isCorrect: true }, { optionText: 'Mars', isCorrect: false }] }).expect(201);
      const q2 = await agent.post(api(`/admin/quizzes/${quizId}/questions`)).set('x-csrf-token', csrf).send({ questionTextMd: 'Gas giants?', questionType: 'multiple_select', points: 2, options: [{ optionText: 'Jupiter', isCorrect: true }, { optionText: 'Saturn', isCorrect: true }, { optionText: 'Earth', isCorrect: false }] }).expect(201);
      const q3 = await agent.post(api(`/admin/quizzes/${quizId}/questions`)).set('x-csrf-token', csrf).send({ questionTextMd: 'The Sun is a star.', questionType: 'true_false' }).expect(201);
      questionIds = [q1.body.data.id, q2.body.data.id, q3.body.data.id];
      await agent.post(api(`/admin/quizzes/${quizId}/publish`)).set('x-csrf-token', csrf).send({}).expect(200);
    });

    it('never exposes answer keys publicly and scores on the server', async () => {
      const detail = await request(app.getHttpServer()).get(api(`/quizzes/e2e-quiz-${RUN}`)).expect(200);
      expect(JSON.stringify(detail.body)).not.toMatch(/isCorrect|is_correct/);

      const start = await request(app.getHttpServer()).post(api(`/quizzes/${quizId}/attempts`)).send({ guestSessionId: `guest-e2e-${RUN}` }).expect(201);
      expect(JSON.stringify(start.body)).not.toMatch(/isCorrect|is_correct|explanation/);
      const { attemptId, attemptToken, questions } = start.body.data;
      const opt = (qid: string, text: string) => questions.find((q: { id: string }) => q.id === qid).options.find((o: { optionText: string }) => o.optionText === text).id;

      const answers = [
        { questionId: questionIds[0], optionIds: [opt(questionIds[0], 'Mercury')] },
        { questionId: questionIds[1], optionIds: [opt(questionIds[1], 'Jupiter')] }, // partial → 0 points (exact match)
        { questionId: questionIds[2], optionIds: [opt(questionIds[2], 'True')] },
      ];

      // Attempt ID alone is not authorization
      await request(app.getHttpServer()).post(api(`/quiz-attempts/${attemptId}/submit`)).send({ answers }).expect(401);
      await request(app.getHttpServer()).post(api(`/quiz-attempts/${attemptId}/submit`)).set('x-attempt-token', 'forged').send({ answers }).expect(404);

      // Options must belong to the question
      await request(app.getHttpServer())
        .post(api(`/quiz-attempts/${attemptId}/submit`))
        .set('x-attempt-token', attemptToken)
        .send({ answers: [{ questionId: questionIds[0], optionIds: [opt(questionIds[1], 'Jupiter')] }] })
        .expect(422);

      const res = await request(app.getHttpServer()).post(api(`/quiz-attempts/${attemptId}/submit`)).set('x-attempt-token', attemptToken).send({ answers }).expect(200);
      expect(res.body.data.scorePoints).toBe(2);
      expect(res.body.data.maximumPoints).toBe(4);
      expect(res.body.data.percentage).toBe(50);
      expect(res.body.data.passed).toBe(true);

      // Repeated submission is rejected
      await request(app.getHttpServer()).post(api(`/quiz-attempts/${attemptId}/submit`)).set('x-attempt-token', attemptToken).send({ answers }).expect(409);
      const result = await request(app.getHttpServer()).get(api(`/quiz-attempts/${attemptId}/result`)).set('x-attempt-token', attemptToken).expect(200);
      expect(result.body.data.questions[1].correctOptionIds).toHaveLength(2);
    });

    it('rejects expired attempts', async () => {
      const start = await request(app.getHttpServer()).post(api(`/quizzes/${quizId}/attempts`)).send({}).expect(201);
      await prisma.quizAttempt.update({ where: { id: start.body.data.attemptId }, data: { expiresAt: new Date(Date.now() - 60_000) } });
      const r = await request(app.getHttpServer()).post(api(`/quiz-attempts/${start.body.data.attemptId}/submit`)).set('x-attempt-token', start.body.data.attemptToken).send({ answers: [] }).expect(410);
      expect(r.body.error.code).toBe('ATTEMPT_EXPIRED');
    });
  });

  describe('universe: deep-sky bodies and spacecraft', () => {
    it('separates other stars from the Solar System and parses boolean filters strictly', async () => {
      await agent
        .post(api('/admin/celestial-bodies'))
        .set('x-csrf-token', csrf)
        .send({ name: `Test Star ${RUN}`, bodyType: 'star', isSolarSystem: false, distanceFromEarthLy: 12.5, spectralType: 'G2V', shortDescription: 'A test star.' })
        .expect(201)
        .then((r) => agent.post(api(`/admin/celestial-bodies/${r.body.data.id}/publish`)).set('x-csrf-token', csrf).send({}).expect(200));
      const deep = await request(app.getHttpServer()).get(api('/celestial-bodies?bodyType=star&solarSystem=false&limit=100')).expect(200);
      expect(deep.body.data.map((b: { name: string }) => b.name)).toContain(`Test Star ${RUN}`);
      const solar = await request(app.getHttpServer()).get(api('/solar-system')).expect(200);
      expect(solar.body.data.star?.name).not.toBe(`Test Star ${RUN}`);
      const notFeatured = await request(app.getHttpServer()).get(api('/celestial-bodies?featured=false&limit=100')).expect(200);
      expect(notFeatured.body.data.every((b: { isFeatured: boolean }) => !b.isFeatured)).toBe(true);
      await request(app.getHttpServer()).get(api('/celestial-bodies?featured=maybe')).expect(422);
    });

    it('stores galaxies with light-year sizes and lists them by type', async () => {
      const g = await agent
        .post(api('/admin/celestial-bodies'))
        .set('x-csrf-token', csrf)
        .send({ name: `Test Galaxy ${RUN}`, bodyType: 'galaxy', isSolarSystem: false, diameterLy: 100000, distanceFromEarthLy: 2500000, shortDescription: 'A test galaxy.' })
        .expect(201);
      expect(g.body.data.diameterLy).toBe('100000');
      await agent.post(api(`/admin/celestial-bodies/${g.body.data.id}/publish`)).set('x-csrf-token', csrf).send({}).expect(200);
      const list = await request(app.getHttpServer()).get(api('/celestial-bodies?bodyType=galaxy&limit=100')).expect(200);
      const found = list.body.data.find((b: { name: string }) => b.name === `Test Galaxy ${RUN}`);
      expect(found.diameterLy).toBe('100000');
      await agent.patch(api(`/admin/celestial-bodies/${g.body.data.id}`)).set('x-csrf-token', csrf).send({ diameterLy: -5 }).expect(422);
    });

    it('manages spacecraft from draft to published with a linked mission', async () => {
      const mission = await prisma.mission.findFirstOrThrow({ where: { slug: `test-mission-${RUN}` } });
      const c = await agent
        .post(api('/admin/spacecraft'))
        .set('x-csrf-token', csrf)
        .send({ name: `Test Probe ${RUN}`, spacecraftType: 'probe', missionId: mission.id, specs: [{ label: 'Mass', value: '500 kg' }] })
        .expect(201);
      const slug = c.body.data.slug;
      await request(app.getHttpServer()).get(api(`/spacecraft/${slug}`)).expect(404);
      const bad = await agent.post(api(`/admin/spacecraft/${c.body.data.id}/publish`)).set('x-csrf-token', csrf).send({}).expect(422);
      expect(bad.body.error.details).toContain('shortDescription');
      await agent.patch(api(`/admin/spacecraft/${c.body.data.id}`)).set('x-csrf-token', csrf).send({ shortDescription: 'Testing.' }).expect(200);
      await agent.post(api(`/admin/spacecraft/${c.body.data.id}/publish`)).set('x-csrf-token', csrf).send({}).expect(200);
      const pub = await request(app.getHttpServer()).get(api(`/spacecraft/${slug}`)).expect(200);
      expect(pub.body.data.mission.slug).toBe(`test-mission-${RUN}`);
      expect(pub.body.data.specs).toEqual([{ label: 'Mass', value: '500 kg' }]);
      expect(pub.body.data.createdBy).toBeUndefined();
    });
  });

  describe('rocket science document library', () => {
    it('publishes an open-access PDF, counts downloads and protects the file from deletion', async () => {
      const pdf = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n');
      const u = await agent.post(api('/admin/media/upload-url')).set('x-csrf-token', csrf).send({ filename: 'guide.pdf', mimeType: 'application/pdf', byteSize: pdf.length }).expect(201);
      await request(app.getHttpServer()).put(u.body.data.upload.url).set('content-type', 'application/pdf').send(pdf).expect(200);
      await agent.post(api(`/admin/media/${u.body.data.mediaId}/complete`)).set('x-csrf-token', csrf).expect(200);
      const fileId = u.body.data.mediaId;
      await waitFor(async () => (await prisma.mediaAsset.findUnique({ where: { id: fileId } }))?.status === 'ready');

      // An image is not accepted as the document file
      const img = await prisma.mediaAsset.findFirstOrThrow({ where: { mimeType: 'image/png', status: 'ready' } });
      await agent.post(api('/admin/documents')).set('x-csrf-token', csrf).send({ title: 'Bad', fileMediaId: img.id }).expect(422);

      const d = await agent.post(api('/admin/documents')).set('x-csrf-token', csrf).send({ title: `Test Guide ${RUN}`, fileMediaId: fileId, topic: 'Propulsion', level: 'beginner' }).expect(201);
      const slug = d.body.data.slug;
      await request(app.getHttpServer()).get(api(`/documents/${slug}`)).expect(404);
      await agent.post(api(`/admin/documents/${d.body.data.id}/publish`)).set('x-csrf-token', csrf).send({}).expect(422); // summary required
      await agent.patch(api(`/admin/documents/${d.body.data.id}`)).set('x-csrf-token', csrf).send({ summary: 'A test guide.' }).expect(200);
      await agent.post(api(`/admin/documents/${d.body.data.id}/publish`)).set('x-csrf-token', csrf).send({}).expect(200);

      const list = await request(app.getHttpServer()).get(api('/documents?collection=rocket-science&topic=Propulsion&limit=100')).expect(200);
      expect(list.body.data.map((x: { slug: string }) => x.slug)).toContain(slug);
      expect(list.body.meta.topics).toContain('Propulsion');
      const pub = await request(app.getHttpServer()).get(api(`/documents/${slug}`)).expect(200);
      expect(pub.body.data.file.url).toMatch(/\.pdf$/);
      expect(pub.body.data.file.mimeType).toBe('application/pdf');

      const dl = await request(app.getHttpServer()).get(api(`/documents/${slug}/download`)).expect(302);
      expect(dl.headers.location).toBe(pub.body.data.file.url);
      const after = await prisma.document.findUniqueOrThrow({ where: { slug } });
      expect(after.downloadCount).toBe(1);

      const blocked = await agent.delete(api(`/admin/media/${fileId}/permanent`)).set('x-csrf-token', csrf).expect(409);
      expect(blocked.body.error.details.join(' ')).toContain(`Test Guide ${RUN}`);
    });
  });

  describe('permanent delete (purge)', () => {
    const upload = async (color: string) => {
      const png = await sharp({ create: { width: 320, height: 200, channels: 3, background: color } }).png().toBuffer();
      const u = await agent.post(api('/admin/media/upload-url')).set('x-csrf-token', csrf).send({ filename: 'purge.png', mimeType: 'image/png', byteSize: png.length, altText: 'Purge test' }).expect(201);
      await request(app.getHttpServer()).put(u.body.data.upload.url).set('content-type', 'image/png').send(png).expect(200);
      await agent.post(api(`/admin/media/${u.body.data.mediaId}/complete`)).set('x-csrf-token', csrf).expect(200);
      return waitFor(async () => {
        const m = await prisma.mediaAsset.findUnique({ where: { id: u.body.data.mediaId } });
        return m?.status === 'ready' ? m : null;
      });
    };

    it('deletes a record with its exclusive media from the database and storage, keeping shared media', async () => {
      const a = (await agent.post(api('/admin/celestial-bodies')).set('x-csrf-token', csrf).send({ name: `Purge A ${RUN}`, bodyType: 'planet' }).expect(201)).body.data;
      const b = (await agent.post(api('/admin/celestial-bodies')).set('x-csrf-token', csrf).send({ name: `Purge B ${RUN}`, bodyType: 'planet' }).expect(201)).body.data;
      const own = await upload('#ef4444');
      const shared = await upload('#22c55e');
      await agent.post(api(`/admin/celestial-bodies/${a.id}/media`)).set('x-csrf-token', csrf).send({ mediaAssetId: own.id, role: 'cover' }).expect(201);
      await agent.post(api(`/admin/celestial-bodies/${a.id}/media`)).set('x-csrf-token', csrf).send({ mediaAssetId: shared.id, role: 'gallery' }).expect(201);
      await agent.post(api(`/admin/celestial-bodies/${b.id}/media`)).set('x-csrf-token', csrf).send({ mediaAssetId: shared.id, role: 'cover' }).expect(201);

      const preview = await agent.get(api(`/admin/purge/celestial-body/${a.id}`)).expect(200);
      expect(preview.body.data).toMatchObject({ label: `Purge A ${RUN}`, media: { total: 2, onlyUsedHere: 1 } });
      await agent.delete(api(`/admin/purge/celestial-body/${a.id}`)).expect(403); // CSRF required

      const ownKeys = [own.objectKey, ...Object.values(own.variants as Record<string, { key: string }>).map((v) => v.key)];
      const storage = new LocalStorageProvider();
      const r = await agent.delete(api(`/admin/purge/celestial-body/${a.id}`)).set('x-csrf-token', csrf).expect(200);
      expect(r.body.data).toMatchObject({ deleted: true, mediaDeleted: 1, mediaKept: [] });
      expect(await prisma.celestialBody.findUnique({ where: { id: a.id } })).toBeNull();
      expect(await prisma.bodyMedia.count({ where: { bodyId: a.id } })).toBe(0);
      expect(await prisma.mediaAsset.findUnique({ where: { id: own.id } })).toBeNull();
      for (const k of ownKeys) expect(await storage.head(k)).toBeNull();
      expect(await prisma.mediaAsset.findUnique({ where: { id: shared.id } })).not.toBeNull();
      expect(await storage.head(shared.objectKey)).not.toBeNull();
      expect(await prisma.auditLog.findFirst({ where: { entityId: a.id, action: 'celestial-body.deleted_permanently' } })).not.toBeNull();
      await agent.get(api(`/admin/purge/celestial-body/${a.id}`)).expect(404);

      // keepMedia=true leaves files in the library
      const r2 = await agent.delete(api(`/admin/purge/celestial-body/${b.id}?keepMedia=true`)).set('x-csrf-token', csrf).expect(200);
      expect(r2.body.data.mediaDeleted).toBe(0);
      expect(await prisma.mediaAsset.findUnique({ where: { id: shared.id } })).not.toBeNull();
    });

    it('refuses to delete the homepage and unknown content types', async () => {
      const home = await prisma.page.findFirst({ where: { slug: 'home' } });
      if (home) {
        const r = await agent.delete(api(`/admin/purge/page/${home.id}`)).set('x-csrf-token', csrf);
        expect(r.status).toBeGreaterThanOrEqual(400);
        expect(await prisma.page.findUnique({ where: { id: home.id } })).not.toBeNull();
      }
      await agent.delete(api(`/admin/purge/users/${randomUUID()}`)).set('x-csrf-token', csrf).expect(404);
    });
  });

  describe('cloudflare r2 integration (with an R2 test double)', () => {
    const SECRET = `TestSecretKey${RUN}abcdefghijklmnop`;
    let fakeR2: LocalStorageProvider;

    beforeAll(() => {
      const registry = app.get(StorageRegistry);
      registry.createR2 = (s, bucket) => {
        fakeR2 = new LocalStorageProvider({ name: 'r2', bucket: bucket ?? s.bucket, root: './storage-test-r2', publicBase: 'http://r2.test' });
        return fakeR2;
      };
      const cf = app.get(CloudflareService);
      cf.publicFetch = async (url) => {
        const key = url.replace('http://r2.test/', '');
        const head = await fakeR2.head(key);
        const body = head ? (await fakeR2.get(key)).toString() : '';
        return { ok: !!head, status: head ? 200 : 404, text: async () => body };
      };
    });

    it('stores credentials encrypted and never returns the secret', async () => {
      await agent.patch(api('/admin/integrations/cloudflare')).set('x-csrf-token', csrf).send({ accountId: 'not-an-id' }).expect(422);
      const r = await agent
        .patch(api('/admin/integrations/cloudflare'))
        .set('x-csrf-token', csrf)
        .send({ accountId: '0123456789abcdef0123456789abcdef', bucket: 'hyperxion-test', accessKeyId: 'AKIATESTKEY1234567890', secretAccessKey: SECRET, publicBaseUrl: 'http://r2.test/' })
        .expect(200);
      expect(r.body.data).toMatchObject({ configured: true, enabled: false, hasSecret: true, publicBaseUrl: 'http://r2.test', activeProvider: 'local' });
      expect(JSON.stringify(r.body)).not.toContain(SECRET);
      const row = await prisma.integrationSetting.findUniqueOrThrow({ where: { key: 'cloudflare.r2' } });
      expect(JSON.stringify(row.value)).not.toContain(SECRET);
    });

    it('requires a passing connection test before enabling', async () => {
      await agent.post(api('/admin/integrations/cloudflare/enable')).set('x-csrf-token', csrf).expect(409);
      const t = await agent.post(api('/admin/integrations/cloudflare/test')).set('x-csrf-token', csrf).expect(200);
      expect(t.body.data.ok).toBe(true);
      expect(t.body.data.results.map((x: { step: string }) => x.step)).toEqual(['Connect to bucket', 'Write a test file', 'Read it back', 'Serve it from the public URL', 'Delete the test file']);
      await agent.post(api('/admin/integrations/cloudflare/cors')).set('x-csrf-token', csrf).expect(200);
      const e = await agent.post(api('/admin/integrations/cloudflare/enable')).set('x-csrf-token', csrf).expect(200);
      expect(e.body.data).toMatchObject({ enabled: true, activeProvider: 'r2' });
    });

    it('sends new uploads to R2 and migrates existing media with URLs updated everywhere', async () => {
      const png = await sharp({ create: { width: 500, height: 300, channels: 3, background: '#16a34a' } }).png().toBuffer();
      const u = await agent.post(api('/admin/media/upload-url')).set('x-csrf-token', csrf).send({ filename: 'r2.png', mimeType: 'image/png', byteSize: png.length }).expect(201);
      expect((await prisma.mediaAsset.findUniqueOrThrow({ where: { id: u.body.data.mediaId } })).provider).toBe('r2');
      await request(app.getHttpServer()).put(u.body.data.upload.url).set('content-type', 'image/png').send(png).expect(200);
      await agent.post(api(`/admin/media/${u.body.data.mediaId}/complete`)).set('x-csrf-token', csrf).expect(200);
      const ready = await waitFor(async () => {
        const m = await prisma.mediaAsset.findUnique({ where: { id: u.body.data.mediaId } });
        return m?.status === 'ready' ? m : null;
      });
      expect(await fakeR2.head(ready.objectKey)).not.toBeNull();
      const detail = await agent.get(api(`/admin/media/${ready.id}`)).expect(200);
      expect(detail.body.data.url).toMatch(/^http:\/\/r2\.test\/uploads\//);

      const localBefore = await prisma.mediaAsset.count({ where: { provider: 'local', status: { in: ['ready', 'archived'] } } });
      expect(localBefore).toBeGreaterThan(0);
      await agent.post(api('/admin/integrations/cloudflare/migration')).set('x-csrf-token', csrf).send({ direction: 'to-r2' }).expect(200);
      const done = await waitFor(async () => {
        const s = await agent.get(api('/admin/integrations/cloudflare/migration'));
        return s.body.data.status !== 'running' ? s.body.data : null;
      }, 30000);
      expect(done.status).toBe('completed');
      expect(done.done).toBe(localBefore);
      expect(await prisma.mediaAsset.count({ where: { provider: 'local', status: { in: ['ready', 'archived'] } } })).toBe(0);
      const sample = await prisma.mediaAsset.findFirstOrThrow({ where: { provider: 'r2', status: 'ready', kind: 'image' } });
      expect(await fakeR2.head(sample.objectKey)).not.toBeNull();
    });

    it('backs up all content to R2 without secrets', async () => {
      const b = await agent.post(api('/admin/integrations/cloudflare/backups')).set('x-csrf-token', csrf).expect(200);
      expect(b.body.data.key).toMatch(/^backups\/\d{4}\/\d{2}\/hyperxion-.+\.json\.gz$/);
      expect(b.body.data.tables.celestialBodies).toBeGreaterThan(0);
      const list = await agent.get(api('/admin/integrations/cloudflare/backups')).expect(200);
      expect(list.body.data[0].key).toBe(b.body.data.key);
      const dl = await agent.get(api(`/admin/integrations/cloudflare/backups/download?key=${encodeURIComponent(b.body.data.key)}`)).expect(200);
      expect(dl.body.data.url).toContain('hyperxion-');
      await agent.get(api('/admin/integrations/cloudflare/backups/download?key=../../etc/passwd')).expect(422);
      const json = gunzipSync(await fakeR2.get(b.body.data.key)).toString();
      const data = JSON.parse(json);
      expect(data.format).toBe('hyperxion-content-backup');
      expect(Object.keys(data.tables)).toEqual(expect.arrayContaining(['celestialBodies', 'missions', 'quizzes', 'pages', 'siteSettings', 'documents', 'mediaAssets']));
      expect(json).not.toMatch(/passwordHash|password_hash|tokenHash|secretEnc|mfaSecret/);
      expect(json).not.toContain(SECRET);
    });

    it('can move everything back to local storage and disconnect', async () => {
      const d = await agent.post(api('/admin/integrations/cloudflare/disable')).set('x-csrf-token', csrf).expect(200);
      expect(d.body.data.activeProvider).toBe('local');
      await agent.post(api('/admin/integrations/cloudflare/disconnect')).set('x-csrf-token', csrf).expect(409);
      await agent.post(api('/admin/integrations/cloudflare/migration')).set('x-csrf-token', csrf).send({ direction: 'to-local', deleteSource: true }).expect(200);
      const done = await waitFor(async () => {
        const s = await agent.get(api('/admin/integrations/cloudflare/migration'));
        return s.body.data.status !== 'running' ? s.body.data : null;
      }, 30000);
      expect(done.status).toBe('completed');
      expect(await prisma.mediaAsset.count({ where: { provider: 'r2' } })).toBe(0);
      const c = await agent.post(api('/admin/integrations/cloudflare/disconnect')).set('x-csrf-token', csrf).expect(200);
      expect(c.body.data).toMatchObject({ configured: false, enabled: false });
      const logs = await prisma.auditLog.findMany({ where: { entityType: 'integration' } });
      expect(logs.map((l) => l.action)).toEqual(expect.arrayContaining(['integration.cloudflare_updated', 'integration.cloudflare_tested', 'integration.cloudflare_enabled', 'integration.media_migration_finished', 'integration.backup_created']));
      expect(JSON.stringify(logs)).not.toContain(SECRET);
    });
  });

  describe('CMS, dashboard and audit', () => {
    it('rejects unknown/unsafe CMS blocks', async () => {
      const r = await agent.post(api('/admin/pages')).set('x-csrf-token', csrf).send({ title: 'Bad', sections: [{ sectionKey: 'cta', contentJson: { title: 'x', button: { label: 'x', href: 'javascript:alert(1)' } } }] }).expect(422);
      expect(r.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('serves dashboard metrics from real data', async () => {
      const r = await agent.get(api('/admin/dashboard')).expect(200);
      expect(r.body.data.content.missions.published).toBeGreaterThanOrEqual(1);
      expect(r.body.data.quiz.submitted).toBeGreaterThanOrEqual(1);
    });

    it('records administrative mutations in the append-only audit log', async () => {
      const r = await agent.get(api('/admin/audit-logs?limit=100')).expect(200);
      const actions = r.body.data.map((a: { action: string }) => a.action);
      expect(actions).toEqual(expect.arrayContaining(['auth.login_succeeded', 'auth.login_failed', 'celestial_body.published', 'mission.published', 'quiz.published', 'spacecraft.published', 'document.published']));
      expect(JSON.stringify(r.body.data)).not.toContain(PASSWORD);
      const one = await prisma.auditLog.findFirstOrThrow({ where: { actorId: { not: null } } });
      await expect(prisma.auditLog.delete({ where: { id: one.id } })).rejects.toThrow();
      await expect(prisma.auditLog.update({ where: { id: one.id }, data: { action: 'tampered' } })).rejects.toThrow();
    });

    it('rate-limits login attempts', async () => {
      const server = app.getHttpServer();
      const statuses: number[] = [];
      for (let i = 0; i < 8; i++) statuses.push((await request(server).post(api('/auth/login')).send({ email: 'nobody@x.test', password: 'nope' })).status);
      expect(statuses).toContain(429);
    });

    it('logs out and revokes the session', async () => {
      await agent.post(api('/auth/logout')).set('x-csrf-token', csrf).expect(200);
      await agent.get(api('/admin/dashboard')).expect(401);
    });
  });
});
