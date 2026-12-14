import { route, json } from '../../../lib/http.js';
import { destroySession, assertSameOrigin } from '../../../lib/auth.js';

export const onRequest = route({
  async POST({ request, env }) {
    assertSameOrigin(request);
    const cookie = await destroySession(env, request);
    return json({ ok: true }, 200, { 'Set-Cookie': cookie });
  }
});
