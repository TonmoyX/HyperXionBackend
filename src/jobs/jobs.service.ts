import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Queue, Worker, type Job } from 'bullmq';
import { env } from '../config/env';

export type JobName = 'process-media' | 'revalidate' | 'cleanup-uploads' | 'migrate-media' | 'backup-content';
type Handler = (data: any) => Promise<void>;

/**
 * Background job runner. Uses BullMQ (Redis) when REDIS_URL is configured; otherwise jobs run
 * asynchronously in-process so local development needs no extra infrastructure.
 */
@Injectable()
export class JobsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(JobsService.name);
  private readonly handlers = new Map<JobName, Handler>();
  private queue?: Queue;
  private worker?: Worker;
  private failed = 0;

  register(name: JobName, handler: Handler) {
    this.handlers.set(name, handler);
  }

  get driver(): 'bullmq' | 'in-process' {
    return this.queue ? 'bullmq' : 'in-process';
  }

  get failedCount() {
    return this.failed;
  }

  onModuleInit() {
    const url = env().REDIS_URL;
    if (!url || env().NODE_ENV === 'test') return;
    const parsed = new URL(url);
    const connection = {
      host: parsed.hostname,
      port: Number(parsed.port || 6379),
      password: parsed.password || undefined,
      username: parsed.username || undefined,
      maxRetriesPerRequest: null,
    };
    this.queue = new Queue('hyperxion', { connection });
    this.worker = new Worker(
      'hyperxion',
      async (job: Job) => {
        const handler = this.handlers.get(job.name as JobName);
        if (!handler) throw new Error(`No handler for job ${job.name}`);
        await handler(job.data);
      },
      { connection, concurrency: 4 },
    );
    this.worker.on('failed', (job, err) => {
      this.failed++;
      this.logger.error(`Job ${job?.name} failed: ${err.message}`);
    });
  }

  async enqueue(name: JobName, data: unknown): Promise<void> {
    if (this.queue) {
      await this.queue.add(name, data, { attempts: 3, backoff: { type: 'exponential', delay: 2000 }, removeOnComplete: 500, removeOnFail: 1000 });
      return;
    }
    const handler = this.handlers.get(name);
    if (!handler) return;
    setImmediate(() => {
      handler(data).catch((err: Error) => {
        this.failed++;
        this.logger.error(`Job ${name} failed: ${err.message}`);
      });
    });
  }

  async onModuleDestroy() {
    await this.worker?.close();
    await this.queue?.close();
  }
}
