# 룸렌즈 · Cloudflare AI 사진 생성 버전

사용자는 **로그인 없이** 링크만 열면 바로 씁니다.
찍으면 AI가 공간을 분석하고, **새 인테리어를 입힌 사진**까지 만들어 줍니다.

| 단계 | AI 모델 (Cloudflare Workers AI) |
|---|---|
| 공간 분석·배치·아이템 추천 | Llama 4 Scout (사진을 보는 AI) |
| 새 인테리어 사진 | FLUX.2 klein 4B (사진 편집 AI) |

- **무료 사용량**: 매일 10,000 뉴런 (오전 9시 초기화), 1회 현상 약 250 뉴런 → 전체 사용자 합쳐 **하루 약 40회**
- **기기당 제한**: 하루 10회 (`src/api.js` 맨 위 `FREE_PER_DEVICE`)
- **API 키 필요 없음**: Cloudflare 계정 하나와 "AI 연결(바인딩)"만 있으면 됩니다.

---

## 방법 A · GitHub에 올려서 자동 배포 (추천)

GitHub에 올리면, 이후 파일을 고칠 때마다 Cloudflare가 알아서 다시 배포해요. AI 연결(바인딩)도 `wrangler.toml`에 들어 있어 따로 할 필요가 없어요.

### 1. GitHub에 올리기
1. https://github.com 로그인 → 오른쪽 위 **+** → **New repository**
2. Repository name: `roomlens` → **Private** 선택 → **Create repository**
3. 새 저장소 화면에서 **uploading an existing file** 클릭
4. zip을 푼 `roomlens` 폴더를 열고, **그 안의 내용물 전부**(`dist`, `src`, `wrangler.toml`, `package.json` 등)를 끌어다 놓기
   - 중요: `wrangler.toml`이 저장소 **맨 위**에 있어야 해요. 폴더째 올리면 한 단계 안쪽으로 들어가서 배포가 실패해요.
5. 아래 **Commit changes** 클릭

### 2. Cloudflare에 연결하기
1. https://dash.cloudflare.com → **Workers & Pages** → **Create application**
2. **Import a repository** 옆 **Get started** → GitHub 계정 연결(처음 한 번 허용)
3. 목록에서 `roomlens` 저장소 선택
4. 설정 화면:
   - Project name: **`roomlens`** (`wrangler.toml`의 `name`과 똑같아야 해요. 다르면 배포가 실패해요)
   - Build command: **비워 두기** (`dist/worker.js`가 이미 들어 있음)
   - Deploy command: **`npx wrangler deploy`** (기본값 그대로)
5. **Save and Deploy** → 1~2분 뒤 `https://roomlens.<내아이디>.workers.dev` 주소가 나와요

### 3. 확인
- `주소/api/health` → `"ai":true`면 AI 연결 완료
- 폰으로 주소 열기 → 카메라 허용 → 촬영 → 셔터 한 번 더 = AI 현상
- (권장) 워커 **Settings → Variables and Secrets**에 Secret `QUOTA_SECRET` 추가

### 이미 대시보드에서 `roomlens` 워커를 만들었다면
새로 만들지 말고, 그 워커 → **Settings → Build** → **Connect**로 같은 저장소를 연결하세요. 같은 이름의 워커가 두 개가 될 수 없어요.

### 고칠 때
GitHub에서 파일을 수정하고 **Commit changes**를 누르면 자동으로 다시 배포돼요. `src/` 파일을 고쳤다면 PC에서 `node build.mjs`로 `dist/`를 새로 만들어 함께 올려 주세요.

## 방법 B · 대시보드에 붙여넣기 (PC 브라우저, 약 10분)

### 1. 가입
https://dash.cloudflare.com/sign-up 에서 이메일로 가입 → 메일 인증 (카드 등록 없음)

### 2. 워커 만들기
1. 왼쪽 메뉴 **Compute (Workers)** → **Workers & Pages** → **Create**
2. **Start with Hello World!** → 이름을 `roomlens`로 → **Deploy**

### 3. 코드 붙여넣기
1. **Edit code** 클릭
2. 왼쪽의 `worker.js`(또는 `index.js`) 내용을 **전부 지우고**
3. 받은 `worker.js`를 메모장으로 열어 **전체 복사 → 붙여넣기** → 오른쪽 위 **Deploy**

### 4. AI 연결 ← 이걸 빠뜨리면 사진이 안 만들어져요
1. 워커 화면 → **Settings** → **Bindings** → **Add binding**
2. **Workers AI** 선택 → Variable name: **`AI`** (대문자 두 글자) → **Deploy**

### 5. (권장) 비밀값
**Settings → Variables and Secrets → Add** → Type **Secret**, Name `QUOTA_SECRET`, Value 아무 영문·숫자 30자 → **Deploy**

### 6. 확인
- `https://roomlens.<내아이디>.workers.dev/api/health` 를 열어 `"ai":true` 가 보이면 연결 완료
- `"ai":false` 이면 4단계를 다시 확인 (앱 화면에도 빨간 안내가 떠요)
- 폰으로 `https://roomlens.<내아이디>.workers.dev` 열기 → 카메라 허용 → 촬영 → 셔터 한 번 더 = AI 현상
- 공유 버튼 → **홈 화면에 추가** 하면 앱처럼 쓸 수 있어요

---

## 방법 C · 명령어 한 줄 (PC에 Node.js가 있을 때, AI 연결 자동)

1. https://nodejs.org 에서 Node.js 설치 (LTS)
2. 받은 zip을 풀고, 그 폴더에서 터미널(맥: 터미널 / 윈도우: PowerShell) 열기
3. 아래 두 줄 실행
   ```
   npm install
   npm run deploy
   ```
4. 처음 한 번 브라우저가 열리면 Cloudflare 로그인 → **Allow**
5. 끝에 나오는 `https://roomlens.<내아이디>.workers.dev` 주소를 폰으로 열기

`wrangler.toml`에 AI 연결이 들어 있어서, 방법 B의 4단계(AI 연결)를 따로 할 필요가 없어요.

---

## 출시 설정 (SNS 공개용)
- **누구나 하루 10번 무료** — 기기(브라우저)당 하루 10회 (`src/api.js` `FREE_PER_DEVICE`)
- **같은 인터넷 연결(IP)당 하루 30장** — 시크릿 창을 반복해서 여는 무한 사용 방지 (`PER_NETWORK_PER_DAY`)
  - 휴대폰 데이터는 여러 사람이 같은 IP를 쓰기도 해서 넉넉하게 30으로 둠
- **전체 하루 2,000장 상한** — 넘으면 그날은 "오늘 무료 마감" 안내 (`DAILY_IMAGE_CAP`). 1장 약 4원이라 하루 최대 약 8,000원, 한 달 최대 약 24만 원
- 횟수는 D1 데이터베이스(`homelens-usage`)에 저장돼요. `wrangler.toml`에 적혀 있어서 첫 배포 때 Cloudflare가 자동으로 만들어요. IP는 그대로 저장하지 않고 암호화한 값만 저장해요.
- 확인: `주소/api/health`에서 `"ai":true`, `"db":true`

### Cloudflare 유료 플랜($5/월)으로 올린 뒤
- 하루 무료량(10,000 뉴런, 약 40장)을 넘어도 서비스가 멈추지 않고, 넘는 만큼만 요금이 붙어요.
- 상한(`DAILY_IMAGE_CAP`)은 꼭 남겨 두세요. Workers AI에는 자체 지출 한도가 없어서 이게 요금 폭탄을 막는 장치예요.

### SNS 공유
- 링크를 인스타그램·카카오톡에 붙이면 룸렌즈 미리보기 이미지와 제목이 떠요 (`assets/og.png`).
- 인스타그램 앱 안에서 열면 카메라 실시간 화면이 막힐 수 있어요. 그때는 셔터를 누르면 폰 카메라가 열리고, ALBUM으로 사진을 고를 수 있어요.

## 운영자 무제한 패스 (내 폰은 횟수 제한 없이)
1. Cloudflare 워커 → **Settings → Variables and Secrets → Add**
2. Type **Secret**, Name **`OWNER_KEY`**, Value: 나만 아는 영문·숫자 (예: `roomlens-brander-2026`) → **Deploy**
3. 내 폰에서 `https://roomlens.○○.workers.dev/?owner=그값` 을 한 번 열기
4. 카운터가 **∞**로 바뀌면 끝. 이 폰에 저장돼서 다음부터는 그냥 주소로 열어도 무제한이에요.
   - 해제: `?owner=` (값 없이) 로 한 번 열기
- 운영자도 Cloudflare 전체 무료량(하루 10,000 뉴런, 약 40회)은 함께 써요. 그 이상은 Workers 유료 플랜이 필요해요.

## 속도
- 분석 AI와 사진 AI를 **동시에** 시작해요. 분석 결과는 나오는 대로 먼저 보여줘요.
- 결과 사진은 긴 변 768px (`src/client.js`의 `outSize`). 더 선명하게 하려면 1024로 바꾸세요 (조금 느려짐).

## "서버 응답이 없다"고 나올 때
- `dist/index.html`을 더블클릭해서 열면 AI가 작동하지 않아요. 화면만 있고 AI 서버(`worker.js`)가 없기 때문이에요. 반드시 Cloudflare에 배포한 주소 `https://roomlens.<내아이디>.workers.dev`로 여세요.
- 배포한 주소에서도 오류가 나면, 오류 문구 아래 **[자세히]** 줄을 캡처해서 보내 주세요. 원인을 바로 찾을 수 있어요.
- `주소/api/health`에서 `"ai":true`가 보이는지 확인하세요. `false`면 Workers AI 바인딩(이름 `AI`)이 빠진 거예요.

## 추천 아이템 가격 버튼
- 결과 화면의 가격(예: 30~60만원)을 누르면 네이버쇼핑(그 가격대로), 쿠팡, 오늘의집 상품 목록으로 이동해요.
- 상품 사진과 가격을 앱 안에 바로 띄우고 수수료를 받으려면 쿠팡 파트너스 가입 후 API 키를 연결해야 해요.

## 운영하며 바꿀 것
- `src/api.js` 맨 위 `CONFIG`: 기기당 무료 횟수, 모델 이름
- `src/client.js` 맨 위 `SHOPS`: 오늘의집·쿠팡 제휴 링크 형식 (수수료 받기)
- 수정 후: 방법 B는 `node build.mjs`로 `dist/worker.js`를 다시 만들어 붙여넣기, 방법 C는 `npm run deploy`

## 미리 알아둘 점
- 실제 Cloudflare AI에 연결된 상태로는 아직 실행해 보지 않았어요. 가짜 AI로 전체 흐름과 배포 설정(dry-run)을 검증했어요. 분석 AI가 응답하지 않으면 예비 모델(Llama 3.2 Vision)로 자동 전환합니다.
- FLUX.2 klein은 빠르고 저렴한 대신, 유료 모델(Gemini)보다 방 구조를 덜 정확히 유지할 수 있어요.
- 기기당 3회 제한은 쿠키 방식이라 시크릿 창으로 우회할 수 있어요. 무료 플랜에서는 하루 무료량을 넘어도 요금이 나오지 않고 다음 날까지 멈춥니다.

## 파일
```
dist/worker.js   ← 방법 B: Cloudflare에 붙여넣을 파일 하나
wrangler.toml    ← 방법 A·C: 배포 설정 (AI 연결 포함)
src/api.js       ← 서버 (AI 호출, 무료 횟수)
src/client.js    ← 화면 동작 (카메라, 다이얼, 결과)
build.mjs        ← src → dist 다시 만들기
```
