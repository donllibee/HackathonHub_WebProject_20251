import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

let server, sections;
before(async () => {
  server = await createServer({
    root: fileURLToPath(new URL('../../../', import.meta.url)), appType: 'custom',
    server: { middlewareMode: true, hmr: false },
    plugins: [{ name: 'detail-presentation-bookmark-boundary', enforce: 'pre', transform(code, id) {
      if (!id.replaceAll('\\', '/').endsWith('/DetailSections.jsx')) return;
      // Render the presentation while the real bookmark context/handlers are
      // exercised separately by productIntegration.test.js.
      return code.replace(/import SaveButton from '[^']+';/, 'const SaveButton = () => <button aria-label="bookmark" />;');
    } }],
  });
  sections = await server.ssrLoadModule('/src/features/hackathons/DetailSections.jsx');
});
after(async () => { await server?.close(); });
const render = (name, props) => renderToStaticMarkup(React.createElement(sections[name], props));
const item = {
  _id: 'h', title: 'Codegeist 2026', organizer: 'Atlassian', format: 'online', location: 'Online', topic: 'Khác',
  description: 'Giải thưởng: $120,000.', registrationDeadline: '2026-10-27T00:00:00Z',
  startDate: '2026-10-27T00:00:00Z', endDate: '2026-12-22T23:59:00Z',
  registrationUrl: 'https://example.com/register', sourceUrl: 'https://example.com/source',
};

test('Detail header groups real identity, omits generic topic and duplicate location', () => {
  const html = render('EventHeader', { item, isOpen: false, stage: 'Đã kết thúc' });
  assert.ok(html.includes('<h1>Codegeist 2026</h1>')); assert.ok(html.includes('Atlassian'));
  assert.ok(html.includes('Đã đóng đăng ký')); assert.ok(html.includes('Đã kết thúc'));
  assert.equal((html.match(/Trực tuyến/g) || []).length, 1);
  assert.ok(!html.includes('Online')); assert.ok(!html.includes('Khác')); assert.ok(!html.includes('<img'));
  assert.equal((html.match(/aria-label="bookmark"/g) || []).length, 1);
});

test('Detail header wraps real content, retains meaningful location and escapes markup', () => {
  const html = render('EventHeader', { item: { ...item, title: '<script> long title '.repeat(10), topic: 'AI', location: 'Singapore + Online', organizer: undefined }, isOpen: true, stage: 'Sắp diễn ra' });
  assert.ok(html.includes('Singapore + Online')); assert.ok(html.includes('AI'));
  assert.ok(html.includes('Đang mở đăng ký')); assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(!html.includes('<script>')); assert.ok(!html.includes('Đơn vị tổ chức'));
  assert.equal(sections.meaningfulLocation({ format: 'online', location: '  Trực tuyến ' }), '');
  assert.equal(sections.meaningfulLocation({ format: 'offline', location: 'Online' }), 'Online');
});

test('Timeline preserves timestamps/local time, boundaries and contains no actions', () => {
  const now = Date.parse(item.startDate);
  const html = render('EventTimeline', { item, now });
  for (const key of ['registrationDeadline', 'startDate', 'endDate']) assert.ok(html.includes(`dateTime="${item[key]}"`));
  assert.ok(html.includes('Còn hạn')); assert.ok(html.includes('Đã bắt đầu')); assert.ok(html.includes('Sắp tới'));
  const localTime = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' }).format(new Date(item.startDate));
  assert.ok(html.includes(localTime)); assert.equal((html.match(/<li /g) || []).length, 3);
  assert.ok(!html.includes('<a ')); assert.ok(!html.includes('<button')); assert.ok(!html.includes('bookmark'));
  const completed = render('EventTimeline', { item, now: Date.parse('2027-01-01') });
  assert.ok(completed.includes('Đã kết thúc')); assert.ok(completed.includes('Đã đóng'));
});

test('Timeline omits missing or invalid optional milestones instead of empty sections', () => {
  const html = render('EventTimeline', { item: { ...item, endDate: null } });
  assert.ok(!html.includes('Kết thúc cuộc thi')); assert.ok(!html.includes('Invalid Date'));
  assert.equal(render('EventTimeline', { item: { endDate: 'invalid' } }), '');
});

test('Action panel preserves official/source navigation for open and closed registration', () => {
  for (const isOpen of [true, false]) {
    const html = render('EventActionPanel', { item, isOpen });
    assert.ok(html.includes('href="https://example.com/register"')); assert.ok(html.includes('href="https://example.com/source"'));
    assert.ok(html.includes(isOpen ? 'Đăng ký chính thức' : 'Website cuộc thi'));
    assert.equal((html.match(/rel="noopener noreferrer"/g) || []).length, 2);
    assert.ok(!html.includes('bookmark')); assert.ok(!html.includes('<time'));
  }
  const html = render('EventActionPanel', { item: { ...item, sourceUrl: null }, isOpen: false });
  assert.ok(!html.includes('Nguồn thông tin'));
});
