import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SECURITY_TOPICS } from './securityEvents';

const server = readFileSync(join(process.cwd(), '../backend/src/main/java/com/visionmapping/security/audit/SecurityEventType.java'), 'utf8');

describe('security event topics (V104 FR-104-37)', () => {
  it('lists every event the server knows, once', () => {
    const body = server.slice(server.indexOf('{') + 1, server.lastIndexOf('}')).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    const known = body.split(',').map((name) => name.trim()).filter(Boolean).sort();
    expect(known.length).toBeGreaterThan(80);
    expect(SECURITY_TOPICS.flatMap((topic) => topic.events).sort()).toEqual(known);
  });
});
