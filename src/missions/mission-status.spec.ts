import { assertProgress, canTransition, statusSideEffects } from './mission-status';

describe('mission status transitions', () => {
  it('allows the defined lifecycle', () => {
    expect(canTransition('planned', 'in_progress')).toBe(true);
    expect(canTransition('in_progress', 'completed')).toBe(true);
    expect(canTransition('on_hold', 'in_progress')).toBe(true);
    expect(canTransition('cancelled', 'planned')).toBe(true);
  });

  it('rejects invalid transitions', () => {
    expect(canTransition('completed', 'in_progress')).toBe(false);
    expect(canTransition('planned', 'completed')).toBe(false);
    expect(canTransition('cancelled', 'completed')).toBe(false);
  });

  it('treats same-state as a no-op', () => {
    expect(canTransition('completed', 'completed')).toBe(true);
  });

  it('completion forces 100% progress and a completion date', () => {
    const fx = statusSideEffects('completed', { completionDate: null, progressPercent: 40 });
    expect(fx.progressPercent).toBe(100);
    expect(fx.completionDate).toBeInstanceOf(Date);
  });

  it('validates progress bounds', () => {
    expect(() => assertProgress(-1)).toThrow();
    expect(() => assertProgress(101)).toThrow();
    expect(() => assertProgress(50.5)).toThrow();
    expect(() => assertProgress(0)).not.toThrow();
    expect(() => assertProgress(100)).not.toThrow();
  });
});
