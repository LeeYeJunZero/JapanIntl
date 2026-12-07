const form = document.querySelector('[data-match]');
const out = document.querySelector('[data-results]');
const summary = document.querySelector('[data-summary]');
const data = JSON.parse(document.getElementById('match-data').textContent);
const TRACK = { 'ib-dp': 'IB DP', ap: 'AP', 'a-level': 'A-Level', korean: '한국 교육과정', japanese: '일본 1조교', 'french-bac': '바칼로레아', cbse: 'CBSE' };
const TAG = { eal: 'EAL 강점', korean: '한국 학생 친화', small: '소규모', affordable: '학비 합리적', historic: '전통 명문', religious: '종교 교육' };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const gname = (g) => (g <= -2 ? '유아' : g === -1 ? 'PreK' : g === 0 ? 'K' : 'G' + g);
const fee = (f) => (f[0] === f[1] ? `${f[0]}만 엔` : `${f[0]}~${f[1]}만 엔`);

// 고른 조건만 배점: 일치율 = 얻은 점수 / 가능한 점수. 학년이 없으면 크게 깎는다.
function score(s, p) {
  if (p.sex === 'm' && s.tags.includes('girls')) return null;
  if (p.sex === 'f' && s.tags.includes('boys')) return null;
  const why = [], miss = [];
  let got = 0, max = 0, gradeOk = true;
  const add = (w, part, yes, no) => { max += w; got += w * part; if (part >= 0.5 && yes) why.push(yes); if (part < 0.5 && no) miss.push(no); };
  if (p.grade !== '') { const g = +p.grade; gradeOk = g >= s.g[0] && g <= s.g[1]; add(25, gradeOk ? 1 : 0, `${gname(g)} 학년 운영`, `${gname(g)} 학년 없음 (${gname(s.g[0])}~${gname(s.g[1])})`); }
  if (p.track) add(25, s.curr.includes(p.track) ? 1 : 0, `${TRACK[p.track]} 운영`, `${TRACK[p.track]} 없음`);
  if (p.region) {
    const area = data.find((x) => x.region === p.region).area;
    add(15, s.region === p.region ? 1 : s.area === area ? 0.5 : 0, s.region === p.region ? `${s.regionName} 소재` : `같은 ${area} 권역`, `${s.regionName} 소재`);
  }
  if (p.budget) { const b = +p.budget; const range = s.slug === 'asij' && p.grade !== '' ? (+p.grade <= -1 ? [314.3,314.3] : +p.grade <= 5 ? [349.8,349.8] : +p.grade <= 8 ? [369.9,369.9] : [382.6,382.6]) : s.fee; add(15, range[1] <= b ? 1 : range[0] <= b ? 0.4 : 0, `수업료 ${fee(range)} (수업료 기준)`, `수업료 ${fee(range)} · 첫해 비용 별도 확인`); }
  if (p.boarding) add(12, (p.boarding === 'yes') === s.boarding ? 1 : 0, p.boarding === 'yes' ? '기숙사 운영' : '통학형', p.boarding === 'yes' ? '기숙사 없음' : '전원 기숙형');
  if (p.lang) add(10, s.langs.includes(p.lang) ? 1 : 0, `${p.lang} 교육`, `${p.lang} 수업 없음`);
  if (p.pref) add(8, s.tags.includes(p.pref) ? 1 : 0, TAG[p.pref], null);
  if (s.slug === 'kist' && +p.grade >= 8) miss.push('G8 이상 영어 지원 필요 시 입학 불가');
  if (s.slug === 'kist' && +p.grade >= 10) miss.push('고학년 편입 제한 확인 필요');
  if (!max) return { v: null, why, miss };
  let v = Math.round(100 * got / max);
  if (!gradeOk) v = Math.round(v * 0.4);
  return { v: Math.max(1, Math.min(99, v)), why, miss };
}

function run() {
  const p = Object.fromEntries(new FormData(form));
  const query = new URLSearchParams({grade: p.grade === '' ? '' : gname(+p.grade), english:p.english, intake:p.intake, goal:'입학평가 영어·수학'});
  if (p.budget) query.set('question', `연간 수업료 예산: ${p.budget}만 엔 / 기숙사: ${p.boarding === 'yes' ? '필요' : p.boarding === 'no' ? '통학' : '미정'}`);
  document.querySelector('[data-match-inquiry]').href = `../contact/?${query}`;
  document.querySelector('[data-prep-note]').textContent = p.english === '영어 교과 수업 경험 없음' || p.english === '회화 중심 학습' ? '영어로 과목을 배운 경험이 적다면 지문 읽기·쓰기와 영어 수학 용어부터 준비 방향을 상담하세요. 학교별 영어 입학 요건은 별도로 확인해야 합니다.' : '희망 시기까지 남은 기간과 영어 학습 경험을 바탕으로 입학 대비 과외를 상담하세요. 영어 경험과 시기는 학교 점수에 반영하지 않고 상담에 전달합니다.';
  const list = data.map((s) => ({ s, r: score(s, p) })).filter((x) => x.r);
  const none = list.every((x) => x.r.v === null);
  list.sort((a, b) => (b.r.v ?? 0) - (a.r.v ?? 0));
  const good = list.filter((x) => x.r.v >= 80).length;
  summary.textContent = none ? '조건을 하나 이상 고르면 학교별 일치율이 계산됩니다.' : `${list.length}개 학교 비교 · 일치율 80% 이상 ${good}곳`;
  out.innerHTML = list.map(({ s, r }) => `<a class="match${r.v >= 80 ? ' hot' : ''}" href="../schools/${s.slug}/"><span class="pct">${r.v === null ? '–' : `${r.v}<small>%</small>`}</span><span class="mbody"><strong>${esc(s.ko)}</strong><span class="muted">${esc(s.regionName)} · ${esc(s.program)} · 수업료 ${fee(s.fee)}</span><span class="why">${r.why.map((t) => `<em>${esc(t)}</em>`).join('')}${r.miss.map((t) => `<em class="no">${esc(t)}</em>`).join('')}</span></span></a>`).join('');
}
form.addEventListener('input', run);
run();
