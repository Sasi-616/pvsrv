import path from 'node:path';
import { fileURLToPath } from 'node:url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const ADMIN_STATE = path.join(__dirname, '.auth', 'admin.json');
const ADMIN_EMAIL = 'admin@example.test';
const ADMIN_PASSWORD = 'local-test-password-only';
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export { ADMIN_STATE, ADMIN_EMAIL, ADMIN_PASSWORD, uid };
