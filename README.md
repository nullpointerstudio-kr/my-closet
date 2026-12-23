# 내 옷장

옷을 폰으로 한 장씩 찍으면 AI가 다림질해서 펼쳐 놓은 상품 사진으로 다시 만들어 줍니다. 그 옷들로 코디를 짜 주고, 여행 짐을 싸 주고, 옷장에 뭐가 비었는지도 알려 줘요.

내 계정에 내 앱으로 올라갑니다. 사진은 내 저장소에만 쌓이고, 들어갈 때 비밀번호를 물어요.

![화면](docs/screens.jpg)

## 할 수 있는 것

- **옷장**: 사진을 올리면 이름, 종류, 색, 계절, 보온 정도를 알아서 붙여요. 다림질된 사진과 원래 찍은 사진을 눌러서 바꿔 볼 수 있어요.
- **코디**: 옷장에 있는 옷만 조합해서 코디를 최대 12개 짜요.
- **여행 짐**: "도쿄 3박 4일, 12월 말"처럼 적으면 날마다 입을 옷과 챙길 목록을 만들어요.
- **부족한 옷**: 하나만 더 있으면 코디가 확 늘어나는 옷을 근거와 같이 알려 줘요.

## 준비물

1. GitHub 계정
2. Vercel 계정 (무료 Hobby 플랜으로 됩니다. GitHub로 가입하면 편해요)
3. OpenAI API 키: https://platform.openai.com/api-keys 에서 만들어요. **결제 수단을 먼저 등록하세요.** 등록 안 하면 첫 사진에서 401이나 429 오류가 나요.
4. (선택) OpenRouter API 키: 코디를 Claude가 짜게 하고 싶을 때만 필요해요. 없으면 OpenAI 키 하나로 GPT가 짭니다.

## 비용

옷 한 벌에 약 40원입니다. 사진 정리(gpt-image-2.5-sunburst, 1024 크기 medium)가 입력 1,536 토큰, 출력 439 토큰이고, 2026년 12월 OpenAI 단가로 약 $0.026입니다. 100벌을 넣으면 4천 원 정도예요. 모델 단가가 바뀌면 이 금액도 달라져요. 코디를 Claude(claude-sonnet-5.6)로 짜면 옷 100벌 기준 한 번에 100원 안쪽입니다(단가로 계산한 값). GPT로 짜면 더 싸요.

## 1. 내 계정에 올리기 (5분)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fnullpointerstudio-kr%2Fmy-closet&project-name=my-closet&repository-name=my-closet&env=OPENAI_API_KEY,CLOSET_PASS&envDescription=OPENAI_API_KEY%EB%8A%94%20%EC%82%AC%EC%A7%84%20%EC%A0%95%EB%A6%AC%EC%9A%A9%2C%20CLOSET_PASS%EB%8A%94%2012%EC%9E%90%20%EC%9D%B4%EC%83%81%20%EB%B9%84%EB%B0%80%EB%B2%88%ED%98%B8&envLink=https%3A%2F%2Fgithub.com%2Fnullpointerstudio-kr%2Fmy-closet%23%EC%A4%80%EB%B9%84%EB%AC%BC&stores=%5B%7B%22type%22%3A%22blob%22%2C%22access%22%3A%22public%22%7D%5D)

1. 위 **Deploy** 버튼을 누르고 GitHub로 로그인해요.
2. 저장소 이름은 그대로 두고 다음으로 넘어가요. 내 GitHub에 복사본이 생겨요.
3. 사진 저장소(Blob)를 만들지 묻는 칸이 나오면 그대로 만들어요.
4. 값 두 개를 넣어요.
   - `OPENAI_API_KEY`: 준비물 3번에서 만든 키
   - `CLOSET_PASS`: 앱에 들어갈 때 쓸 비밀번호. **12자 이상**이어야 해요. 예: `gray-tee-2026-ok`
5. **Deploy**를 누르고 1~2분 기다리면 `https://my-closet-○○○.vercel.app` 주소가 나와요.

## 2. 폰 홈 화면에 앱처럼 두기

1. 아이폰 사파리에서 위 주소를 열고 비밀번호를 넣어요.
2. 아래 공유 버튼을 누르고 **홈 화면에 추가**를 눌러요.
3. 이제 아이콘을 누르면 앱처럼 열려요. (안드로이드는 크롬 메뉴의 **홈 화면에 추가**)

## 3. 옷 넣기

옷장 화면 오른쪽 아래 **＋ 옷 추가**를 누르고 사진을 골라요. 여러 장 한 번에 골라도 되고, 3장씩 동시에 처리해요. 한 장에 20초 안팎 걸려요.

잘 나오게 찍는 법:

- 한 벌에 한 장, **앞판 전체가 보이게** 찍어요. 의자에 걸쳐서 반쯤 가려진 옷은 AI가 안 보이는 부분을 지어내요.
- 옷걸이에 걸거나 바닥, 침대에 펼쳐 두면 충분해요. 배경이 지저분해도 괜찮아요.
- 로고나 프린트가 있으면 정면에서 찍어요.
- 신발은 한 켤레를 나란히 놓고 찍어요.

다 넣었으면 **코디** 탭에서 **코디 다시 짜기**를 눌러요. 새로 넣은 옷까지 넣어서 다시 짜요.

## 4. (선택) 코디를 Claude가 짜게 하기

1. https://openrouter.ai/keys 에서 키를 만들어요.
2. Vercel 프로젝트 → Settings → Environment Variables에 `OPENROUTER_API_KEY`를 넣어요.
3. Deployments → 맨 위 배포 → **Redeploy**를 눌러요.

버튼 이름이 "Claude로 코디 다시 짜기"로 바뀌면 된 거예요.

## 막힐 때

| 화면에 나온 말 | 원인과 해결 |
| --- | --- |
| CLOSET_PASS 를 12자 이상으로 설정해 주세요 | 비밀번호가 짧아요. Vercel 환경 변수에서 12자 이상으로 바꾸고 Redeploy |
| 비밀번호가 틀렸어요 | 앱에 넣은 비밀번호와 `CLOSET_PASS`가 달라요 |
| 플랫레이 401 / 429 | OpenAI 키가 틀렸거나 결제 수단이 없어요. 처음 쓰는 키는 결제 등록 뒤 몇 분 걸려요 |
| 사진을 못 읽었어요 | 컴퓨터 크롬에서 아이폰 HEIC 사진을 고르면 생겨요. 폰에서 올리거나 JPG로 바꿔서 올려요 |
| No blob credentials found | 사진 저장소가 안 붙었어요. Vercel 프로젝트 → Storage → Create → Blob → 이 프로젝트에 연결 후 Redeploy |

## 내 마음대로 고치기

이 저장소를 Claude Code 같은 코딩 에이전트로 열고 원하는 걸 말하면 돼요. Claude Code, Codex, Cursor는 저장소의 AGENTS.md(Claude Code는 CLAUDE.md)를 알아서 먼저 읽어요. 파일 구조, 저장 방식, 깨지면 안 되는 규칙, 고친 뒤 확인하는 법이 거기 있어요. 예: "옷 종류에 '운동복'을 추가해 줘", "사진 배경을 흰색 대신 연회색으로 해 줘".

- `index.html`: 화면 전부 (빌드 없음)
- `api/upload.js`: 사진 받기, 태그 붙이기, 다림질 사진 만들기
- `api/plan.js`: 코디, 부족한 옷, 여행 짐 짜기 (프롬프트가 여기 있어요)
- `api/_lib.js`: 비밀번호 확인, 모델 호출, 저장
- 고친 뒤 점검: 이 저장소를 내 컴퓨터에 받고(Node 18 이상 필요) `node scripts/check.mjs`를 먼저 해요. 돈이 안 들어요. 배포한 뒤에는 `npm i` 하고 `node scripts/smoke.mjs https://내앱.vercel.app '비밀번호'`로 실제 앱을 점검해요. 예시 옷 한 벌을 올렸다 지우고(약 40원), 코디를 새로 짜서 기존 코디 목록이 바뀌어요.
- 모델 바꾸기: 환경 변수 `CLOSET_IMG_MODEL`, `CLOSET_TAG_MODEL`, `CLOSET_PLAN_MODEL`(OpenRouter), `CLOSET_PLAN_MODEL_OPENAI`

## 알아 둘 것

- 사진 주소는 길고 무작위라 남이 찾기 어렵지만, 주소를 아는 사람은 비밀번호 없이 사진을 볼 수 있어요. 사진 주소를 남에게 보내지 마세요.
- 폰에서 올린 사진은 올리기 전에 크기를 줄이면서 위치 정보(EXIF)가 빠져요.
- AI가 만든 다림질 사진은 실제 옷과 조금 다를 수 있어요. 원본 사진은 그대로 남아 있으니 눌러서 비교해 보세요.

## 만든 사람

낭만빌더 [@sdk.kim.builds](https://www.instagram.com/sdk.kim.builds/)

MIT License
