import { request } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** Signs in once and saves the session cookie, so tests don't trip the login rate limit. */
export default async function globalSetup(config) {
  const { baseURL } = config.projects[0].use;
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = config.metadata;
  const ctx = await request.newContext({ baseURL });
  const res = await ctx.post('/api/auth/login', { data: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD } });
  if (!res.ok()) throw new Error(`Test sign-in failed: ${res.status()} ${await res.text()}`);
  await ctx.storageState({ path: path.join(__dirname, '.auth', 'admin.json') });
  await ctx.dispose();
};
