# 재팬 인터스쿨 (JapanIntl) — 일본 국제학교 45곳 안내 사이트 (목업)

> 포트폴리오용 목업 사이트입니다. 실제 운영하지 않으며, 상담 신청·개인정보 수집 기능은 없습니다.
> 모든 페이지 맨 위에 "PORTFOLIO" 안내 띠가 표시됩니다.

- 주소: https://worldschool.co.kr (GitHub Pages 정적 사이트, 108페이지)
- 일본 국제학교 45곳, 커리큘럼 13종, 지역 15곳을 한국어로 정리했습니다. 내 아이 조건으로 학교를 고르는 **매칭 도구**가 있습니다.

![첫 화면](docs/images/home.png)

> 스크린샷은 `npm run build`로 만든 `dist/`를 로컬에서 띄우고 헤드리스 Chrome(1280×800)으로 찍었습니다.

## 사이트 기능

| 페이지 | 주소 | 내용 |
|---|---|---|
| 홈 | `/` | 준비 단계별 안내, 유형 6개, 대표 학교, 지역·커리큘럼 목록, 학교 찾기 표, 입학 가이드 |
| 학교 매칭 | `/match/` | 학년·고등 과정·지역·학비·기숙사·언어·성별·중요한 점으로 45곳의 **조건 일치율** 계산 |
| 학교 전체 | `/schools/` | 검색어 + 유형·지역·커리큘럼·특징 4개 필터로 표를 바로 거름 |
| 학교 상세 | `/schools/<학교>/` | 소재지·과정·유형·특징, 지원 조건(마감·학년·평가·학비), 학년별 커리큘럼, 진학처, **비슷한 학교 8곳** |
| 분류 | `/category/…` | IB 일관교 / DP·보딩 / 혼합형 / 미국식·AP / 영국식 / 기타·한국계 |
| 지역 | `/region/…` | 도쿄·가나가와·오사카 등 15개 지역 |
| 커리큘럼 | `/curriculum/…` | IB PYP·MYP·DP, AP, IGCSE, A-Level 등 13종 설명과 운영 학교 |
| 특징 | `/tags/…` | 기숙사, 여학교, 이중언어, 인증 등 |
| 가이드 | `/guides/…` | 학교 선택, 입학 절차, 커리큘럼 비교, 한국 학생 체크리스트 |
| 상담 안내 | `/contact/` | 상담 과정 안내만 있고, 신청 폼은 없습니다(목업) |

| 학교 매칭 — 결과 | 학교 상세 |
|---|---|
| ![매칭 결과](docs/images/match.png) | ![학교 상세](docs/images/school.png) |

| 학교 전체 — "도쿄 + IB DP" 필터 | 비슷한 학교 (KIST 기준) |
|---|---|
| ![필터](docs/images/finder.png) | ![비슷한 학교](docs/images/similar.png) |

| 커리큘럼 페이지 (IB DP) | 모바일 (390px) |
|---|---|
| ![IB DP](docs/images/curriculum.png) | <img src="docs/images/mobile.png" width="260" alt="모바일"> |

## 구현 상세

프레임워크나 의존성 없이 만들었습니다. Node 스크립트 하나([scripts/build.js](scripts/build.js), 281줄)가 데이터 파일을 읽어 HTML 108개를 만들고, 브라우저 쪽 JS는 두 파일이 전부입니다.

- [public/assets/filter.js](public/assets/filter.js): 17줄
- [public/assets/match.js](public/assets/match.js): 50줄

아래 코드는 저장소에 있는 실제 코드에서 뽑았습니다(일부 줄임).

### 1. 데이터와 페이지 생성

| 파일 | 내용 |
|---|---|
| [src/data.js](src/data.js) | 학교 45곳 기본 정보, 유형 6개, 지역 15곳, 커리큘럼 13종, 특징 태그 |
| [src/profiles.js](src/profiles.js) | 매칭용 수치: 연 수업료 범위 `fee`, 학년 범위 `g`(유아 −2 … G12), 언어, 단계별 커리큘럼 |
| [src/details.js](src/details.js) | 학교별 상세 조사: 설립, 규모, 학년별 과정, 입학, 학비, EAL, 통학, 진학처, 출처 |
| [src/admissions.js](src/admissions.js) | 다시 확인한 학교(KIST·ASIJ)의 학년도별 지원 조건 |
| [src/match.js](src/match.js) | 학교 사이 유사도 (빌드와 테스트가 함께 씀) |

`page(path, {...})`가 공통 머리말·메뉴·빵부스러기·바닥글을 씌워 `dist/<path>/index.html`에 씁니다. 그리고 다음 일도 함께 합니다.

- 쪽 깊이에 맞춰 상대 경로(`../`)를 계산합니다. 그래서 GitHub Pages 하위 경로에서도, 사용자 도메인에서도 그대로 동작합니다.
- 페이지 본문에 `data-filter`나 `data-match`가 있을 때만 해당 스크립트를 붙입니다.
- 학교 상세에는 schema.org `School` 구조화 데이터를 넣습니다. JSON 안의 `<`는 `\u003c`로 바꿔 넣습니다.

```js
// scripts/build.js
function page(path, { title, desc, body, crumbs = [], jsonld }) {
  const r = '../'.repeat(path.split('/').filter(Boolean).length);
  const html = `<!doctype html>…<link rel="canonical" href="${SITE_URL}${path}">…
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>` : ''}…
${body.includes('data-filter') ? `<script src="${r}assets/filter.js" defer></script>` : ''}${body.includes('data-match') ? `<script src="${r}assets/match.js" defer></script>` : ''}`;
  pages.push(path);                         // → sitemap.xml
  writeFileSync(join(OUT, path, 'index.html'), html);
}
```

끝으로 `sitemap.xml`, `robots.txt`, `404.html`, `CNAME`을 만듭니다. 검색 사이트 인증 메타 태그는 [site.config.json](site.config.json)의 값으로 첫 페이지에만 넣습니다. 이 값은 영문·숫자·`-`만 남기고 걸러서 넣습니다.

### 2. 학교 찾기 표 — 17줄 필터

빌드할 때 표의 각 행에 검색용 값을 `data-*` 속성으로 미리 넣어 둡니다. 브라우저는 입력이 바뀔 때마다 행을 숨기거나 보이게만 합니다. 서버나 검색 목록 파일은 없습니다.

```js
// scripts/build.js — 행마다 필터 값
`<tr data-cat="${s.cat}" data-region="${s.region}" data-curr="${s.curr.join(' ')}" data-tag="${s.tags.join(' ')}"
     data-text="${esc(`${s.ko} ${s.en} ${s.abbr} ${REG[s.region].name} ${s.area}`.toLowerCase())}">`
```
```js
// public/assets/filter.js
const run = () => {
  const v = Object.fromEntries([...box.querySelectorAll('input,select')].map((el) => [el.name, el.value.trim().toLowerCase()]));
  let n = 0;
  for (const tr of rows) {
    const d = tr.dataset;
    const ok = (!v.q || d.text.includes(v.q)) && (!v.cat || d.cat === v.cat) && (!v.region || d.region === v.region)
      && (!v.curr || d.curr.split(' ').includes(v.curr)) && (!v.tag || d.tag.split(' ').includes(v.tag));
    tr.hidden = !ok;
    n += ok;
  }
  out.textContent = n;                       // "9개 학교"
};
box.addEventListener('input', run);          // 입력칸·선택 상자 모두 이벤트 하나로
```

### 3. 학교 매칭 — 조건 일치율

![매칭 조건 입력](docs/images/match-form.png)

빌드할 때 45곳의 매칭용 값을 페이지 안에 JSON으로 넣어 둡니다(`<script type="application/json" id="match-data">`). 브라우저의 [match.js](public/assets/match.js)가 이 값으로 점수를 계산합니다.

**계산 방법**

- **고른 조건만 점수에 넣습니다.** 일치율은 `얻은 점수 ÷ 가능한 점수`입니다. 조건을 적게 골라도 점수가 불리해지지 않습니다.

| 조건 | 배점 | 일치 판단 |
|---|---|---|
| 희망 학년 | 25 | 학교의 학년 범위 `g` 안인가 |
| 고등 과정 | 25 | IB DP·AP·A-Level 등을 운영하는가 |
| 지역 | 15 | 같은 지역이면 1, 같은 권역(간토 등)이면 0.5 |
| 수업료 상한 | 15 | 수업료 범위가 상한 안에 들어가는가 |
| 기숙사 | 12 | 필요/통학 여부 |
| 함께 키울 언어 | 10 | 그 언어 수업이 있는가 |
| 중요한 점 | 8 | EAL·한국 학생 친화·소규모 등 태그 |

- **학년 조건이 안 맞으면 점수를 크게 깎습니다(×0.4).** 성별이 맞지 않는 학교(남학교·여학교)는 아예 뺍니다.
- 학교별 예외도 반영합니다. 예: KIST는 G8 이상이면서 영어 지원이 필요하면 입학할 수 없다는 경고.
- 맞는 이유는 초록 칩, 안 맞는 이유는 빨간 칩으로 보여 줍니다. 80% 이상인 카드는 왼쪽에 붉은 띠를 둘러 강조합니다.

```js
// public/assets/match.js
// 고른 조건만 배점: 일치율 = 얻은 점수 / 가능한 점수. 학년이 없으면 크게 깎는다.
function score(s, p) {
  if (p.sex === 'm' && s.tags.includes('girls')) return null;
  const why = [], miss = [];
  let got = 0, max = 0, gradeOk = true;
  const add = (w, part, yes, no) => { max += w; got += w * part; if (part >= 0.5 && yes) why.push(yes); if (part < 0.5 && no) miss.push(no); };
  if (p.grade !== '') { const g = +p.grade; gradeOk = g >= s.g[0] && g <= s.g[1]; add(25, gradeOk ? 1 : 0, `${gname(g)} 학년 운영`, `${gname(g)} 학년 없음`); }
  if (p.track) add(25, s.curr.includes(p.track) ? 1 : 0, `${TRACK[p.track]} 운영`, `${TRACK[p.track]} 없음`);
  // … 지역 15, 학비 15, 기숙사 12, 언어 10, 중요한 점 8
  let v = Math.round(100 * got / max);
  if (!gradeOk) v = Math.round(v * 0.4);
  return { v: Math.max(1, Math.min(99, v)), why, miss };
}
form.addEventListener('input', run);   // 고를 때마다 바로 다시 계산·정렬
```

- 고른 조건(학년, 영어 경험, 입학 시기, 예산)은 **과외 상담 안내** 링크의 주소 뒤에 붙여 상담 페이지로 넘깁니다(`URLSearchParams`).
- 화면에 "조건 일치율은 입학 가능성이나 합격 확률이 아닙니다"라고 함께 안내합니다.

### 4. 비슷한 학교 — 학교 사이 유사도

학교 상세 아래쪽의 "비슷한 학교 8곳"은 **빌드할 때** 미리 계산해 HTML에 넣습니다. 그래서 브라우저에서는 따로 계산하지 않습니다. 계산 함수는 [src/match.js](src/match.js)에 있고, 테스트도 같은 함수를 씁니다.

| 항목 | 최대 점수 | 계산 |
|---|---|---|
| 커리큘럼 겹침 | 35 | 공통 커리큘럼 수 ÷ 두 학교 커리큘럼 합집합 (자카드 유사도) |
| 고등 과정 동일 | 15 | 둘 다 IB DP / AP / A-Level 등 |
| 같은 유형 | 8 | |
| 지역 | 10 / 5 | 같은 지역 10, 같은 권역 5 |
| 기숙사 | 8 / 3 | 둘 다 기숙 8, 둘 다 통학 3 |
| 학비 | 10 | 수업료 중간값 차이가 150만 엔이면 0점, 같으면 10점 |
| 학년 겹침 | 7 | 겹치는 학년 수 ÷ 전체 학년 수 |
| 공통 언어 · 특징 | 4 · 6 | 영어 외 공통 언어, 공통 태그 |

```js
// src/match.js
const shared = a.curr.filter((c) => b.curr.includes(c));
const union = new Set([...a.curr, ...b.curr]).size;
score += 35 * (shared.length / union);
if (shared.length) reasons.push(`${shared.map((c) => NAMES[c]).join('·')} 공통`);
const d = Math.abs(mid(pa.fee) - mid(pb.fee));
score += 10 * Math.max(0, 1 - d / 150);
if (d <= 40) reasons.push('학비 수준 비슷');
// …
export function topMatches(s, schools, profiles, regionArea, n = 8) {
  return schools.filter((x) => x.slug !== s.slug)
    .map((x) => ({ school: x, ...similarity(s, x, profiles[s.slug], profiles[x.slug], regionArea) }))
    .sort((p, q) => q.score - p.score).slice(0, n);
}
```

### 5. 화면(UI)

[public/assets/site.css](public/assets/site.css) 하나(207줄)로 만들었습니다. 일본 학교 안내라는 주제에 맞춰 차분한 지면 느낌을 냈습니다.

- **색과 글꼴**: 한지 느낌의 베이지 배경, 주홍 강조색, 명조 제목(Noto Serif KR) + 고딕 본문(Noto Sans KR)
- **로고**: 도장처럼 기울인 붉은 `学` 인장. 학교 상세의 약칭 배지(`KIST`)도 같은 도장 모양입니다.
- **첫 화면 제목**: 강조 문구 아래에 형광펜처럼 반투명 띠를 깔았습니다.
- **메뉴**: "학교 찾기"는 `<details>`로 만든 하위 메뉴입니다(JS 없음). 지금 보고 있는 메뉴에는 `aria-current="page"`로 밑줄을 칩니다.
- **매칭 카드**: 일치율 숫자를 크게 보여 줍니다. 맞는 조건은 초록 칩, 안 맞는 조건은 빨간 칩입니다.
- **반응형**: 760px·600px 아래에서 열 수를 줄여 한 줄로 바꿉니다.
- 움직이는 애니메이션은 넣지 않았습니다. 정보 비교가 중심인 사이트라서 읽기에 집중하도록 했습니다.

### 6. 테스트

[test/build.test.js](test/build.test.js)는 빌드를 실제로 돌린 뒤 다음 7가지를 확인합니다.

1. 데이터끼리 가리키는 값(유형·지역·커리큘럼·태그)이 모두 존재하는가
2. 학교마다 상세 페이지가 생겼는가
3. 모든 페이지의 내부 링크가 실제 파일로 이어지는가
4. 입학·과외 안내 문구가 정확한가
5. 목업 조건: 신청 폼이 없고, 모든 페이지에 안내 띠가 있는가
6. 학교마다 조사한 상세 정보가 있는가
7. 매칭용 수치가 빠짐없고, 매칭 결과가 상식에 맞는가

```bash
npm run build   # dist/ 생성 (Node 22 이상)
npm test
```

## 배포

`main`에 push하면 [.github/workflows/pages.yml](.github/workflows/pages.yml)이 `node scripts/build.js`를 돌리고 `dist/`를 GitHub Pages에 올립니다. [site.config.json](site.config.json)의 `customDomain`이 있으면 `CNAME`과 canonical 주소가 그 도메인으로 정해집니다.
