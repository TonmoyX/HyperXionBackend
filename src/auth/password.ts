import * as argon2 from 'argon2';

export const PASSWORD_MIN_LENGTH = 12;

export function hashPassword(plain: string): Promise<string> {
  return argon2.hash(plain, { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 });
}

export function verifyPassword(hash: string, plain: string): Promise<boolean> {
  return argon2.verify(hash, plain).catch(() => false);
}

/** Returns a list of policy violations (empty = acceptable). */
export function passwordPolicyErrors(pw: string): string[] {
  const errors: string[] = [];
  if (pw.length < PASSWORD_MIN_LENGTH) errors.push(`Password must be at least ${PASSWORD_MIN_LENGTH} characters.`);
  if (pw.length > 200) errors.push('Password is too long.');
  if (!/[a-z]/.test(pw) || !/[A-Z]/.test(pw)) errors.push('Password must contain upper and lower case letters.');
  if (!/[0-9]/.test(pw)) errors.push('Password must contain a number.');
  return errors;
}
