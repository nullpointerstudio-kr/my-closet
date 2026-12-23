# AGENTS.md

이 저장소를 고치는 AI 코딩 에이전트(Claude Code, Codex, Cursor 등)가 먼저 읽는 문서입니다. 사람용 설치 안내는 README.md에 있습니다.

**고치기 전에 아래 '지켜야 할 규칙'을 읽고, 고친 뒤에는 `node scripts/check.mjs`가 OK인지 확인하세요.**

## 한 줄 요약

빌드 없는 정적 페이지(`index.html`) 하나와 Vercel 서버리스 함수 4개(`api/*.js`)로 된 1인용 옷장 앱입니다. 데이터베이스 없이 Vercel Blob에 파일로 저장합니다.

## 파일

```
index.html        화면 전부. 프레임워크 없음, <script> 안에 상태와 렌더 함수가 있다
manifest.json     홈 화면 추가(PWA)용
api/_lib.js       공통: 비밀번호 확인, 모델 호출(tag, flatlay, claude), Blob 읽기/쓰기
api/closet.js     GET  /api/closet  -> { items, plan, planner }
api/upload.js     POST /api/upload  { image: "data:image/jpeg;base64,..." } -> { item }
api/plan.js       POST /api/plan    {} 코디+부족한 옷 다시 짜기 | { trip: "..." } 여행 짐 | { removeTrip: "..." }
api/delete.js     POST /api/delete  { id } -> { deleted: 지운 파일 수 }
scripts/check.mjs 무료 점검 (API 호출 없음). 고친 뒤 가장 먼저 돌린다
scripts/smoke.mjs 배포된 앱을 실제로 호출해 보는 점검 스크립트 (약 40원)
docs/sample.jpg   점검용 옷 사진 (AI로 만든 예시)
```

`_`로 시작하는 `api/_lib.js`는 Vercel이 엔드포인트로 만들지 않습니다. 모든 요청은 `x-closet-pass` 헤더에 비밀번호를 담습니다.

## 요청 흐름

1. 폰에서 사진을 고르면 `index.html`의 `shrink()`가 긴 변 1536px JPEG로 줄인다(이때 EXIF 위치 정보가 빠진다). Vercel 요청 본문 제한이 4.5MB라 줄이지 않으면 실패한다.
2. `api/upload.js`가 `tag()`로 이름, 종류, 색을 JSON으로 받고, `flatlay()`로 흰 배경 상품 사진을 만든다. 신발이면 `SHOE_PROMPT`를 쓴다.
3. 원본, 정리본, 메타데이터를 Blob에 저장한다.
4. `api/plan.js`가 옷장 목록을 모델에 넘겨 코디, 부족한 옷, 여행 짐 JSON을 받는다. 옷장에 없는 id는 `cleanIds()`로 걸러낸다.

## 저장 구조 (Vercel Blob)

```
items/<id>.png              정리본 (1024x1024)
items/<id>_raw.jpg          원본 축소본
meta/<id>.json              옷 한 벌 정보 (아래 Item)
plan/<시각>-<무작위>.json   계획. 최근 5개만 남기고 가장 새 것을 읽는다
```

Item: `{ id, name, category, color: string[], colorHex, season: string[], style: string[], warmth: 1-5, notes, img, raw, createdAt, usage }`

Plan: `{ outfits: [{ title, desc, occasion, itemIds }], gaps: [{ item, why, pairsWith }], trips: [{ trip, title, summary, days: [{ label, title, itemIds, why }], packList, missing }], updatedAt }`

## 지켜야 할 규칙 (어기면 실제로 깨진다)

- **Blob의 같은 경로를 덮어쓰고 다시 읽지 마라.** `allowOverwrite`로 같은 경로에 쓰면 CDN이 한동안 옛 내용이나 404를 준다(실측 4번 중 4번). 그러면 다음 저장이 빈 계획 위에 덮어써 코디가 사라진다. 새 데이터는 항상 새 경로(`addRandomSuffix: true`)에 쓰고 `list()`로 가장 새 것을 고른다. `savePlan()`이 그 방식이다. 예외: `putFile()`(allowOverwrite)은 옷마다 새 id 경로에만 쓰므로 괜찮다. 같은 경로를 다시 쓰는 데이터를 새로 만들면 `putFile` 말고 `savePlan` 방식을 써라.
- **비밀번호(`CLOSET_PASS`)는 12자 이상만 허용한다.** 요청 횟수 제한이 없어서 짧은 비밀번호는 대입으로 뚫리고, 뚫리면 남이 주인의 OpenAI 키로 이미지를 만든다. 이 검사를 빼지 마라.
- 모든 `api/*` 핸들러는 맨 처음에 `authed(req, res)`를 부른다. 새 엔드포인트도 똑같이 한다.
- 화면에 모델 출력이나 사용자 입력을 넣을 때는 `esc()`를 쓴다. 사용자나 모델이 만든 문자열(여행 이름, 색 이름)은 `onclick` 속성 안에 직접 넣지 말고 `data-*` 속성으로 넘긴다(여행 이름의 작은따옴표로 버튼이 깨진 적이 있다). 서버가 만든 옷 id(`i` + 영숫자)는 `onclick="openM('${it.id}')"`처럼 넣어도 된다.
- 모델이 돌려준 id는 믿지 말고 실제 옷장 id와 대조한다(서버 `cleanIds`, 화면 `tidy`).
- 화면 문구는 한국어 존댓말(~요)로 쓰고 가운데점 문자를 쓰지 않는다. 쉼표나 "A와 B"로 쓴다.

## 모델과 환경 변수

| 변수 | 필수 | 쓰는 곳 |
| --- | --- | --- |
| `OPENAI_API_KEY` | 예 | 태그(`CLOSET_TAG_MODEL`, 기본 gpt-4.1-mini), 정리본(`CLOSET_IMG_MODEL`, 기본 gpt-image-2.5-sunburst) |
| `CLOSET_PASS` | 예 | 12자 이상 |
| `BLOB_READ_WRITE_TOKEN` | 예 | Blob 저장소를 프로젝트에 연결하면 Vercel이 넣는다 |
| `OPENROUTER_API_KEY` | 아니요 | 있으면 코디를 Claude(`CLOSET_PLAN_MODEL`, 기본 anthropic/claude-sonnet-5.6)가 짠다 |
| `CLOSET_PLAN_MODEL_OPENAI` | 아니요 | OpenRouter 키가 없을 때 코디 모델(기본 gpt-5.4-mini) |

모델 선택은 `api/_lib.js`의 `planner()` 한 곳에서 한다. 함수 이름이 `claude()`여도 OpenRouter 키가 없으면 OpenAI를 부른다. 환경 변수를 바꾸면 Redeploy해야 반영된다.

## 자주 하는 수정

- 옷 종류 추가: `api/_lib.js`의 `TAG_PROMPT` 안 category 목록과 `index.html`의 `ORDER` 배열을 같이 고친다(`scripts/check.mjs`가 둘이 같은지 본다). 종류(category)는 옷이 무엇인지, 스타일(style, 예: 스포티)은 분위기다. 경계가 모호한 종류(예: 레깅스를 하의로 둘지 운동복으로 둘지)는 TAG_PROMPT에 기준을 한 줄 적어 준다. 이미 올린 옷의 종류는 바뀌지 않는다. 바꾸려면 그 옷을 지우고 다시 올린다.
- 새 종류가 상의+하의+신발 틀에 안 맞으면(운동복 세트, 원피스) `api/plan.js` 코디 프롬프트의 "각 코디는 상의(또는 니트)+하의+신발을 기본으로" 문장도 같이 고친다. 안 고치면 그 옷이 코디에 잘 안 들어간다.
- 색 이름 목록: `TAG_PROMPT`의 color 목록. 같은 색이 두 버튼으로 갈라지지 않게 목록 밖 단어를 못 쓰게 해 두었다.
- 정리본 모양(배경색, 각도): `FLAT_PROMPT`, `SHOE_PROMPT`.
- 코디 개수: `api/plan.js`의 `MAX_OUTFITS` 하나만 바꾸면 프롬프트와 서버 자르기에 같이 들어간다. README '할 수 있는 것'의 "최대 N개"도 같이 고친다(`check.mjs`가 본다).
- 말투: `api/plan.js`의 프롬프트.
- 화면 디자인: `index.html`의 `<style>`. 700px 이하가 폰 레이아웃이다.

## 확인하는 법

먼저 무료 점검(키, 배포 없이 된다):

```bash
node scripts/check.mjs   # 마지막 줄 OK
```

로컬 실행(Vercel 프로젝트 연결이 필요하다):

```bash
npm i
vercel link            # 처음 한 번
vercel env pull .env.local
vercel dev             # http://localhost:3000
```

배포본 점검. 예시 옷 한 벌을 실제로 올리고 코디까지 짠 뒤 그 옷을 지운다(이미지 비용 약 40원):

```bash
node scripts/smoke.mjs https://<내 앱>.vercel.app '<CLOSET_PASS>'
```

마지막 줄이 `OK`면 통과다. 기존 옷은 건드리지 않지만, 코디를 다시 짜므로 기존 코디 목록은 새로 짠 것으로 바뀐다. 코디를 건드리기 싫으면 `--no-plan`을 붙인다.

고친 뒤에는 `check.mjs`를 돌리고, 배포했으면 `smoke.mjs`까지 돌리고, 화면을 고쳤으면 폰 너비(390px)에서 4개 탭과 상세 화면을 직접 열어 본다.
