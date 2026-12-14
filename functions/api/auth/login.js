import { route, json, readJson, HttpError, rateLimit, sha256Hex, clientIp } from '../../../lib/http.js';
import { authConfigured, verifyPassword, createSession, assertSameOrigin } from '../../../lib/auth.js';

export const onRequest = route({
  async POST({ request, env }) {
    assertSameOrigin(request);
    if (!authConfigured(env)) {
      throw new HttpError(503, 'Admin sign-in is not set up yet (ADMIN_EMAIL / ADMIN_PASSWORD_HASH missing).');
    }
    const ipKey = 'login:' + (await sha256Hex(clientIp(request))).slice(0, 32);
    if (!(await rateLimit(env.DB, ipKey, 10, 15 * 60))) {
      throw new HttpError(429, 'Too many sign-in attempts. Please wait 15 minutes and try again.');
    }
    const body = await readJson(request, 10 * 1024);
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const emailOk = email === String(env.ADMIN_EMAIL).trim().toLowerCase();
    // Always run the hash so timing does not reveal whether the email matched
    const passOk = await verifyPassword(password, env.ADMIN_PASSWORD_HASH);
    if (!emailOk || !passOk) throw new HttpError(401, 'Incorrect email or password.');

    const cookie = await createSession(env, request, email);
    return json({ ok: true, email }, 200, { 'Set-Cookie': cookie });
  }
});
