// V87 (NFR-87-05): makes one pair of notification keys (VAPID) for the server settings.
// Run: node scripts/make-notification-keys.mjs
// Keep the private key secret: put both only in the server's settings, never in the repository.
// A new pair ends every device that was turned on before, so make it once.
import { generateKeyPairSync } from 'node:crypto';

const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
const { x, y, d } = privateKey.export({ format: 'jwk' });
const point = Buffer.concat([Buffer.from([4]), Buffer.from(x, 'base64url'), Buffer.from(y, 'base64url')]);

console.log(`VAPID_PUBLIC_KEY=${point.toString('base64url')}`);
console.log(`VAPID_PRIVATE_KEY=${d}`);
