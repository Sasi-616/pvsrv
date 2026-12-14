import { route, json } from '../../../lib/http.js';
import { getSession, authConfigured } from '../../../lib/auth.js';

export const onRequest = route({
  async GET({ request, env }) {
    const session = await getSession(env, request);
    if (!session) return json({ signedIn: false, configured: authConfigured(env) }, 401);
    return json({ signedIn: true, email: session.email });
  }
});
