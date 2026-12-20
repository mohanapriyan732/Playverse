import { randomBytes } from 'node:crypto';
import { asc } from 'drizzle-orm';
import type { Profile } from '@playverse/shared';
import { db } from './db/index.js';
import { games, users, type UserRow } from './db/schema.js';

/**
 * PLAYVERSE runs as a single-user application: every request acts on behalf of
 * one persistent personal profile.
 *
 * The profile is the account that owns the collection (most games, then the
 * oldest account), so existing records keep their owner and no data has to be
 * reassigned. A profile is only created when the database has no account yet.
 */
export async function getProfile(): Promise<UserRow> {
  const allUsers = await db.select().from(users).orderBy(asc(users.createdAt));

  if (allUsers.length === 0) {
    const [created] = await db
      .insert(users)
      .values({
        id: crypto.randomUUID(),
        email: 'local@playverse.app',
        displayName: 'Commander',
        // Unusable random value: there is no password sign-in in single-user mode.
        passwordHash: randomBytes(32).toString('base64url'),
      })
      .returning();
    return created!;
  }

  if (allUsers.length === 1) return allUsers[0]!;

  const owned = await db.select({ userId: games.userId }).from(games);
  const tally = new Map<string, number>();
  for (const row of owned) tally.set(row.userId, (tally.get(row.userId) ?? 0) + 1);
  return [...allUsers].sort(
    (a, b) => (tally.get(b.id) ?? 0) - (tally.get(a.id) ?? 0),
  )[0]!;
}

export function toProfile(user: UserRow): Profile {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
  };
}
