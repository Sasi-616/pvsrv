// Makes the ADMIN_PASSWORD_HASH secret for the admin login.
//   npm run hash-password            (asks for the password without showing it)
//   node scripts/hash-password.mjs "the password"   (also works, but stays in shell history)
// Then: npx wrangler pages secret put ADMIN_PASSWORD_HASH --project-name pvsrv  (paste the output)
import { webcrypto as crypto } from 'node:crypto';
import readline from 'node:readline';

function ask(question) {
  return new Promise(resolve => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    let muted = false;
    rl._writeToOutput = s => { if (!muted) rl.output.write(s); else if (s.includes('\n')) rl.output.write('\n'); };
    rl.question(question, answer => { rl.close(); resolve(answer); });
    muted = true;
  });
}

let password = process.argv[2];
if (!password) {
  password = await ask('New admin password (10+ characters): ');
  const again = await ask('Type it again: ');
  if (password !== again) {
    console.error('The two passwords do not match.');
    process.exit(1);
  }
}
if (!password || password.length < 10) {
  console.error('The password must be at least 10 characters.');
  process.exit(1);
}

const iterations = 100000; // the maximum Cloudflare Workers allow
const salt = crypto.getRandomValues(new Uint8Array(16));
const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256);
const b64 = bytes => Buffer.from(bytes).toString('base64');
console.log(`\nADMIN_PASSWORD_HASH:\npbkdf2_sha256$${iterations}$${b64(salt)}$${b64(new Uint8Array(bits))}`);
