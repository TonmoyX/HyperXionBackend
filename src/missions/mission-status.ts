import type { MissionStatus } from '@prisma/client';

/** Allowed operational status transitions. Publication status is managed separately. */
export const MISSION_TRANSITIONS: Record<MissionStatus, MissionStatus[]> = {
  planned: ['in_progress', 'on_hold', 'cancelled'],
  in_progress: ['on_hold', 'completed', 'cancelled'],
  on_hold: ['planned', 'in_progress', 'cancelled'],
  completed: [],
  cancelled: ['planned'],
};

export function canTransition(from: MissionStatus, to: MissionStatus): boolean {
  return from === to || MISSION_TRANSITIONS[from].includes(to);
}

/** Side effects implied by a status change (completion stamps the date and 100% progress). */
export function statusSideEffects(to: MissionStatus, current: { completionDate: Date | null; progressPercent: number }) {
  if (to === 'completed') return { completionDate: current.completionDate ?? new Date(), progressPercent: 100 };
  return {};
}

export function assertProgress(value: number | undefined): void {
  if (value === undefined) return;
  if (!Number.isInteger(value) || value < 0 || value > 100) throw new RangeError('progressPercent must be an integer between 0 and 100');
}
