import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { palette, initials, avatarColor } from './avatar.js';
import * as rules from './profileValidation.js';
const require = createRequire(import.meta.url);
const backend = require('../../../../backend/src/utils/profile.js');
test('initials handle Vietnamese, Unicode graphemes, whitespace, empty and case expansion', () => {
  for (const [name, expected] of [[' Nguyễn Hoàng Dương ', 'ND'], ['Nguyễn Văn An', 'NA'], ['Dương', 'D'], ['a\t b\n c', 'AC'], ['', '?'], [null, '?'], ['Đặng An', 'ĐA'], ['👩‍💻 Nguyễn', '👩‍💻N']]) assert.equal(initials(name), expected);
  assert.ok([...new Intl.Segmenter('vi', { granularity: 'grapheme' }).segment(initials('ß ß'))].length <= 2);
});
test('eight fixed avatar colors/fallback and all foreground contrast >=4.5', () => {
  assert.deepEqual(Object.keys(palette), rules.colors); assert.equal(avatarColor('custom'), 'indigo'); assert.equal(avatarColor('__proto__'), 'indigo');
  const luminance = hex => { const c = hex.match(/[a-f0-9]{2}/gi).map(v => parseInt(v, 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return c[0] * .2126 + c[1] * .7152 + c[2] * .0722; };
  for (const color of Object.values(palette)) {
    const a = luminance(color.background), b = luminance(color.foreground);
    assert.ok((Math.max(a, b) + .05) / (Math.min(a, b) + .05) >= 4.5, color.label);
  }
});
test('frontend/backend profile validation parity including enum, skills, URLs and security keys', () => {
  const cases = [{ revision: 0, name: 'Nguyễn An', profile: { avatarColor: 'cyan', skills: [' React ', 'react'], preferredRole: 'ai_ml' } }, { revision: 0, profile: { socialLinks: { portfolio: 'https://example.com' } } },
    ...['email', 'role', 'privacy', 'authVersion'].map(key => ({ revision: 0, [key]: 'x' })), { revision: 0, profile: { avatarColor: 'red' } }, { revision: 0, profile: { skills: [' '] } }, { revision: 0, profile: { socialLinks: { github: 'https://evil.test' } } }];
  for (const body of cases) {
    let expected; try { expected = backend.validatePatch(body); } catch { assert.throws(() => rules.validatePatch(body)); continue; }
    assert.deepEqual(rules.validatePatch(body), expected);
  }
  assert.deepEqual(rules.roles, backend.roles); assert.deepEqual(rules.limits, backend.limits);
});

test('social domain roots/subdomains accepted with frontend/backend parity; deceptive URLs rejected', () => {
  for (const validator of [rules, backend]) for (const [key, domain] of [['github', 'github.com'], ['linkedin', 'linkedin.com'], ['facebook', 'facebook.com']]) {
    for (const host of [domain, `www.${domain}`, `vn.${domain}`, `web.${domain}`]) {
      const url = `https://${host}/person`; assert.equal(validator.socialUrl(key, url), url);
    }
    for (const url of [`http://${domain}`, `https://${domain}.evil.test`, `https://fake${domain}`, `https://evil.test/${domain}`, `https://${domain}@evil.test`, `https://user:pass@${domain}`]) assert.throws(() => validator.socialUrl(key, url));
  }
});
