import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { schools, categories, regions, curricula, tags } from '../src/data.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
execFileSync(process.execPath, [join(ROOT, 'scripts/build.js')]);

const walk = (d) => readdirSync(d).flatMap((f) => statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]);
const htmls = walk(DIST).filter((f) => f.endsWith('index.html'));

test('data references are valid', () => {
  const has = (list, s) => list.some((x) => x.slug === s);
  assert.equal(new Set(schools.map((s) => s.slug)).size, schools.length);
  for (const s of schools) {
    assert.ok(has(categories, s.cat) && has(regions, s.region), s.slug);
    for (const c of s.curr) assert.ok(has(curricula, c), `${s.slug} ${c}`);
    for (const t of s.tags) assert.ok(has(tags, t), `${s.slug} ${t}`);
  }
});

test('every school gets a page', () => {
  for (const s of schools) assert.ok(existsSync(join(DIST, 'schools', s.slug, 'index.html')), s.slug);
  assert.ok(htmls.length > 100, `only ${htmls.length} pages`);
});

test('every internal link resolves', () => {
  for (const f of htmls) {
    for (const [, href] of readFileSync(f, 'utf8').matchAll(/(?:href|src)="([^"#:]*)"/g)) {
      if (!href) continue;
      const path = href.split(/[?#]/)[0];
      const target = resolve(dirname(f), path);
      assert.ok(existsSync(path.endsWith('/') ? join(target, 'index.html') : target), `${f} -> ${href}`);
    }
  }
});

test('admissions and tutoring paths stay accurate', () => {
  const html = (p) => readFileSync(join(DIST, p, 'index.html'), 'utf8');
  const kist = html('schools/kist');
  assert.ok(kist.indexOf('지원 전에 확인하고') < kist.indexOf('학교 기본 정보'));
  assert.ok(kist.includes('2027년 1월 15일 17:00'));
  assert.ok(kist.includes('G8 이상은 영어 지원이 필요하다고 판단되면'));
  assert.ok(kist.includes('G12') && kist.includes('LSP'));
  assert.ok(!schools.find(s=>s.slug==='kist').curr.includes('ib-myp'));
  assert.ok(!kist.includes('IB 전 과정 (PYP·MYP·DP)'));
  assert.ok(html('schools/asij').includes('582.4만 엔'));
  assert.ok(!html('').includes('미국 명문대 진학률 최상'));
  assert.ok(html('match').includes('합격 확률이 아닙니다'));
});

test('mockup: no inquiry form, notice on every page', () => {
  assert.ok(!existsSync(join(ROOT, 'public/assets/inquiry.js')));
  for (const f of htmls) {
    const s = readFileSync(f, 'utf8');
    assert.ok(!/data-inquiry|name="phone"|name="name"|\/api\/|<textarea|tel:|sms:|010-?[0-9]{4}-?[0-9]{4}/.test(s), f);
    assert.ok(s.includes('해당 사이트는 운영하지 않습니다. 해당 사이트는 목업 및 개인 포트폴리오 입니다. 상담 진행은 하지 않으며 수집되는 개인정보는 없습니다.'), f);
  }
});

test('every school has researched details', async () => {
  const { details } = await import('../src/details.js');
  const { curriculumMore } = await import('../src/curriculum-more.js');
  for (const s of schools) {
    const d = details[s.slug];
    assert.ok(d, `no details: ${s.slug}`);
    assert.ok(d.levels?.length && d.admission?.length && d.pathways?.list?.length && d.tuition && d.sources?.length, `incomplete: ${s.slug}`);
  }
  assert.deepEqual(Object.keys(details).sort(), schools.map((s) => s.slug).sort());
  for (const c of curricula) assert.ok(curriculumMore[c.slug]?.length >= 4, `thin curriculum: ${c.slug}`);
});

test('profiles are detailed and matching is sane', async () => {
  const { profiles } = await import('../src/profiles.js');
  const { similarity } = await import('../src/match.js');
  const area = Object.fromEntries(regions.map((g) => [g.slug, g.area]));
  for (const s of schools) {
    const p = profiles[s.slug];
    assert.ok(p?.vision && p.stages.length >= 2 && p.fee.length === 2 && p.g.length === 2, `profile: ${s.slug}`);
    for (const x of p.stages) assert.ok(x.subjects.length >= 3 && x.learn && x.goal, `stage: ${s.slug} ${x.name}`);
  }
  const by = (k) => schools.find((s) => s.slug === k);
  const sim = (a, b) => similarity(by(a), by(b), profiles[a], profiles[b], area).score;
  assert.ok(sim('okis', 'kenkoku') > sim('okis', 'harrow-appi'), 'Korean schools should match each other');
  assert.ok(sim('harrow-appi', 'rugby-japan') > sim('harrow-appi', 'okis'));
});
