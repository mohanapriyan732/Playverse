import type { FastifyInstance } from 'fastify';
import { getProfile, toProfile } from '../profile.js';

export async function profileRoutes(app: FastifyInstance) {
  app.get('/', async () => ({ profile: toProfile(await getProfile()) }));
}
