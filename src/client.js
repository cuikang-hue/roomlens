const SPACES = [
  { id: "living", label: "거실", code: "LIV" }, { id: "bedroom", label: "침실", code: "BED" },
  { id: "studio", label: "원룸", code: "ONE" }, { id: "office", label: "사무실", code: "OFC" },
  { id: "workroom", label: "작업실", code: "WRK" }, { id: "kitchen", label: "주방", code: "KIT" },
  // 공간 일부만 찍어도 꾸며요
  { id: "corner", label: "코너", code: "CRN" }, { id: "balcony", label: "베란다", code: "BAL" },
  { id: "bedside", label: "침대 옆", code: "BSD" }, { id: "desk", label: "책상", code: "DSK" },
  { id: "wall", label: "선반·벽", code: "WAL" },
  // 실외: 캠핑장·마당·옥상·공원
  { id: "camp", label: "캠핑장", code: "CMP" }, { id: "yard", label: "마당·테라스", code: "YRD" },
  { id: "rooftop", label: "옥상", code: "ROF" }, { id: "park", label: "피크닉", code: "PIC" },
];
const STYLES = [
  { id: "auto", label: "AI 추천", code: "AI" },
  { id: "midcentury", label: "미드센추리", code: "MCM" }, { id: "retro70", label: "레트로", code: "R70" },
  { id: "bauhaus", label: "바우하우스", code: "BHS" }, { id: "sunset", label: "선셋 무드", code: "SUN" },
  { id: "cozygreen", label: "코지 그린", code: "GRN" }, { id: "maximal", label: "맥시 레트로", code: "MAX" },
  { id: "colorpop", label: "컬러팝", code: "POP" }, { id: "jungle", label: "플랜테리어", code: "PLT" },
  { id: "showa", label: "쇼와 레트로", code: "SHW" }, { id: "listening", label: "리스닝룸", code: "LST" },
  { id: "library", label: "체커 서재", code: "LIB" }, { id: "wabisabi", label: "와비사비", code: "WAB" },
  { id: "cafe", label: "카페 무드", code: "CAF" }, { id: "boho", label: "보헤미안", code: "BOH" },
  { id: "chrome", label: "모던 크롬", code: "CHR" }, { id: "artposter", label: "아트 포스터", code: "ART" },
  { id: "campin", label: "홈캠핑", code: "HCP" }, { id: "campcozy", label: "감성 캠핑", code: "CZY" },
  { id: "campblack", label: "블랙 캠핑", code: "BLK" }, { id: "glamping", label: "글램핑", code: "GLM" },
  { id: "picnic", label: "피크닉", code: "PCN" },
  { id: "modern", label: "모던", code: "MOD" }, { id: "minimal", label: "미니멀", code: "MIN" },
  { id: "scandi", label: "북유럽", code: "SCN" }, { id: "japandi", label: "재팬디", code: "JPD" },
  { id: "wood", label: "우드톤", code: "WOD" }, { id: "vintage", label: "빈티지", code: "VTG" },
  { id: "hotel", label: "호텔식", code: "HTL" },
];
// AI 추천: 찍을 때마다 공간에 어울리는 핀터레스트 무드 중 하나를 골라 분석·사진에 똑같이 적용
const AUTO_POOL = {
  balcony: ["cafe", "boho", "chrome", "sunset", "jungle", "wabisabi", "campin"],
  camp: ["campcozy", "campblack", "glamping"],
  yard: ["campcozy", "glamping", "picnic", "boho"],
  rooftop: ["glamping", "campcozy", "campblack", "boho"],
  park: ["picnic", "campcozy", "glamping"],
  desk: ["bauhaus", "artposter", "chrome", "midcentury", "jungle", "colorpop"],
  bedside: ["midcentury", "sunset", "wabisabi", "retro70", "cozygreen", "showa"],
  wall: ["library", "maximal", "listening", "artposter", "bauhaus", "jungle"],
  kitchen: ["showa", "jungle", "chrome", "wabisabi", "colorpop"],
  office: ["bauhaus", "chrome", "midcentury", "listening", "artposter"],
  workroom: ["bauhaus", "chrome", "jungle", "maximal", "artposter"],
};
const AUTO_DEFAULT = ["campin", "midcentury", "retro70", "bauhaus", "sunset", "cozygreen", "maximal", "colorpop", "jungle", "showa", "listening", "library", "wabisabi", "boho", "artposter"];
function pickStyle() {
  if (S.style !== "auto") return S.style;
  const pool = AUTO_POOL[S.space] || AUTO_DEFAULT;
  return pool[Math.floor(Math.random() * pool.length)];
}
const BUDGETS = ["~50만", "50~200만", "200만+"];
const INTENSITY = ["소품·컬러만", "조명·패브릭", "가구 일부 교체", "가구 대부분 교체", "전면 스타일링"];
// 제휴 링크가 생기면 여기만 바꾸면 됩니다 ({q} = 검색어)
const SHOPS = [
  { name: "오늘의집", cls: "oh", url: "https://ohou.se/search/index?query={q}" },
  { name: "쿠팡", cls: "", url: "https://www.coupang.com/np/search?q={q}" },
];

// "60~120만원", "8만원", "10,000~30,000원" → { min, max } (원 단위)
function parsePrice(t) {
  const txt = String(t || "").replace(/\s/g, "");
  const unit = /만원/.test(txt) ? 10000 : 1;
  const nums = (txt.match(/[\d.,]+/g) || []).map(n => Number(n.replace(/,/g, ""))).filter(n => n > 0);
  if (!nums.length) return null;
  const min = Math.round(Math.min(...nums) * unit), max = Math.round(Math.max(...nums) * unit);
  return { min, max: max > min ? max : Math.round(min * 1.5) };
}
// 가격대 상품 보기: 네이버쇼핑은 가격 범위를 링크에 담을 수 있음
function priceLinks(kw, price) {
  const q = encodeURIComponent(kw), r = parsePrice(price);
  const naver = `https://search.shopping.naver.com/search/all?query=${q}` + (r ? `&minPrice=${r.min}&maxPrice=${r.max}` : "");
  return [
    { name: "네이버쇼핑", note: r ? "이 가격대로 보기" : "검색 결과 보기", url: naver, cls: "nv" },
    { name: "쿠팡", note: "인기 상품 보기", url: SHOPS[1].url.replace("{q}", q), cls: "" },
    { name: "오늘의집", note: "인테리어 상품 보기", url: SHOPS[0].url.replace("{q}", q), cls: "oh" },
  ];
}

const FILE_MODE = location.protocol === "file:";
const FILE_MSG = "파일을 직접 열면 AI가 작동하지 않아요. Cloudflare에 배포한 주소(https://○○.workers.dev)로 열어 주세요.";

// 운영자 패스: 주소 끝에 ?owner=비밀값 을 붙여 한 번 열면 이 기기에 저장돼 횟수 제한 없이 사용
let OWNER = "";
try {
  const q = new URLSearchParams(location.search).get("owner");
  if (q !== null) { q ? localStorage.setItem("rl_owner", q) : localStorage.removeItem("rl_owner"); history.replaceState(null, "", location.pathname); }
  OWNER = localStorage.getItem("rl_owner") || "";
} catch {}
const authHeaders = () => (OWNER ? { "x-owner-key": OWNER } : {});

const S = {
  wide: true, // 초광각 우선
  view: "camera", space: "living", style: "auto", budget: 1, intensity: 3, note: "", grid: true, memo: false,
  facing: "environment", live: false, camErr: "",
  photo: null, busy: "", error: "", result: null, afterUrl: "", afterBlob: null, pos: 50, remaining: null, toast: "", priceSheet: -1,
};
let stream = null, ctl = null;

const $ = s => document.querySelector(s);
function h(s) { return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
function hex(c) { return /^#[0-9a-f]{6}$/i.test(String(c)) ? c : "#888888"; }
function clamp(n, a, b) { return Math.min(b, Math.max(a, Number(n) || 0)); }

if (FILE_MODE) S.error = FILE_MSG;
fetch("/api/quota", { headers: authHeaders() }).then(r => r.json()).then(j => { S.remaining = j.remaining; updateCounter(); }).catch(() => {});
// 배포 직후 점검: AI 연결(바인딩 이름 AI)이 빠졌으면 바로 알려 줌
fetch("/api/health").then(r => r.json()).then(j => {
  if (!j.ai) { S.error = "AI가 아직 연결되지 않았어요. Cloudflare 워커 설정 → Bindings에서 Workers AI를 이름 AI로 추가하고 다시 배포해 주세요."; render(); }
}).catch(() => {});

/* ── camera ───────────────────────────────────────────────── */
// 넓게 찍기: 초광각(0.5×) 렌즈가 있으면 기본으로 사용
const LENS = { probed: false, ultraId: "", zoomMin: 1, hasWide: false };
async function probeLenses() {
  LENS.probed = true;
  try {
    const cams = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === "videoinput");
    const ultra = cams.find(d => /ultra|초광각|0\.5/i.test(d.label) && !/front|전면|user/i.test(d.label));
    if (ultra) LENS.ultraId = ultra.deviceId; // 아이폰: "후면 초광각 카메라"
  } catch {}
}
async function applyZoom(track) {
  // 안드로이드 크롬: 줌 값을 1보다 작게 내리면 초광각으로 전환됨
  try {
    const caps = track.getCapabilities?.() || {};
    if (caps.zoom && caps.zoom.min < 1) {
      LENS.zoomMin = caps.zoom.min; LENS.hasWide = true;
      await track.applyConstraints({ advanced: [{ zoom: S.wide ? caps.zoom.min : 1 }] });
    }
  } catch {}
}
async function startCam() {
  stopCam();
  if (S.photo || S.view !== "camera") return;
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error("unsupported");
    const size = { width: { ideal: 1920 }, height: { ideal: 1440 } };
    const back = S.facing === "environment";
    const useUltra = back && S.wide && LENS.ultraId;
    stream = await navigator.mediaDevices.getUserMedia({ video: useUltra ? { deviceId: { exact: LENS.ultraId }, ...size } : { facingMode: S.facing, ...size }, audio: false });
    if (back && !LENS.probed) {
      await probeLenses(); // 권한을 받은 뒤에야 렌즈 이름이 보임
      if (LENS.ultraId && S.wide) { LENS.hasWide = true; return startCam(); }
    }
    if (LENS.ultraId) LENS.hasWide = true;
    if (back && !useUltra) await applyZoom(stream.getVideoTracks()[0]);
    const v = $("#video");
    if (!v || S.photo) return stopCam();
    v.srcObject = stream; await v.play().catch(() => {});
    S.live = true; S.camErr = "";
  } catch {
    S.live = false; S.camErr = "카메라를 켤 수 없어요. 권한을 허용하거나 ALBUM에서 사진을 불러오세요.";
  }
  renderFinderState();
  updateLensChip();
}
function updateLensChip() {
  const b = $("#lens");
  if (!b) return;
  b.hidden = !(S.live && S.facing === "environment" && LENS.hasWide);
  b.textContent = S.wide ? (LENS.zoomMin < 1 && !LENS.ultraId ? `${LENS.zoomMin}×` : "0.5×") : "1×";
  b.classList.toggle("on", S.wide);
}
function stopCam() { stream?.getTracks().forEach(t => t.stop()); stream = null; S.live = false; }

function canvasFrom(src, sw, sh, max) {
  const sc = Math.min(1, max / Math.max(sw, sh));
  const c = document.createElement("canvas");
  c.width = Math.round(sw * sc); c.height = Math.round(sh * sc);
  c.getContext("2d").drawImage(src, 0, 0, c.width, c.height);
  return c;
}
const toBlob = (c, q = .86) => new Promise(r => c.toBlob(r, "image/jpeg", q));

async function setPhotoFrom(src, w, h) {
  const big = canvasFrom(src, w, h, 1280);
  const ref = canvasFrom(src, w, h, 496); // 이미지 모델 참조 사진은 512px 미만이어야 함
  const blob = await toBlob(big), refBlob = await toBlob(ref, .9);
  // 분석 AI용: 768px로 줄여 미리 글자(data URL)로 만들어 둠 → 서버가 따로 변환할 필요 없음
  const visionUrl = canvasFrom(src, w, h, 640).toDataURL("image/jpeg", .8);
  if (S.photo) URL.revokeObjectURL(S.photo.url);
  S.photo = { url: URL.createObjectURL(blob), blob, refBlob, visionUrl, w: big.width, h: big.height };
  stopCam(); S.error = ""; S.result = null; S.afterUrl = "";
}

async function onPick(e) {
  const f = e.target.files?.[0]; e.target.value = "";
  if (!f) return;
  try {
    const bmp = await createImageBitmap(f, { imageOrientation: "from-image" });
    await setPhotoFrom(bmp, bmp.width, bmp.height);
    render();
  } catch { S.error = "사진을 불러오지 못했어요. 다른 사진으로 시도해 주세요."; render(); }
}
$("#albumInput").addEventListener("change", onPick);
$("#cameraInput").addEventListener("change", onPick);

async function shoot() {
  S.error = "";
  if (S.photo) return develop();
  const v = $("#video");
  if (!S.live || !v?.videoWidth) return $("#cameraInput").click();
  $(".flash")?.remove();
  $(".finder").insertAdjacentHTML("beforeend", '<div class="flash"></div>');
  navigator.vibrate?.(20);
  await setPhotoFrom(v, v.videoWidth, v.videoHeight);
  render();
}

/* ── develop: analyze → render ─────────────────────────────── */
async function post(url, fd) {
  if (FILE_MODE) throw new Error(FILE_MSG);
  let r;
  try { r = await fetch(url, { method: "POST", body: fd, headers: authHeaders(), signal: ctl?.signal }); }
  catch (e) {
    if (e?.name === "AbortError") throw e;
    throw new Error("서버에 연결하지 못했어요. 인터넷 연결과 앱 주소를 확인해 주세요.");
  }
  const type = r.headers.get("content-type") || "";
  if (r.ok && type.startsWith("image/")) {
    // 이미지가 파일 그대로 온 경우
    return { blob: await r.blob(), remaining: Number(r.headers.get("x-remaining") ?? NaN) };
  }
  let j;
  try { j = await r.json(); }
  catch {
    const hint = r.status === 404 || r.status === 405
      ? "Cloudflare 워커 주소로 열었는지 확인해 주세요."
      : r.status >= 500 ? "Cloudflare 쪽 오류예요. 잠시 뒤 다시 시도해 주세요." : "";
    throw Object.assign(new Error(`서버가 올바르게 응답하지 않았어요 (코드 ${r.status}). ${hint}`.trim()), { status: r.status });
  }
  if (!r.ok) {
    const msg = (j.error || "오류가 발생했어요.") + (j.detail ? `\n[자세히] ${j.detail}` : "");
    throw Object.assign(new Error(msg), { status: r.status, remaining: j.remaining });
  }
  return j;
}

function outSize(w, h) {
  const sc = 768 / Math.max(w, h); // 긴 변 768px: 폰 화면에 충분하고 생성이 빠름
  return [Math.round(w * sc / 16) * 16, Math.round(h * sc / 16) * 16];
}

async function develop() {
  if (S.remaining === 0) { S.error = "오늘 무료 필름을 모두 썼어요. 내일 다시 충전돼요."; return render(); }
  S.view = "result"; S.priceSheet = -1; S.busy = "both"; S.error = ""; S.result = null; S.afterUrl = ""; S.afterBlob = null; S.pos = 50;
  render(); window.scrollTo(0, 0);
  ctl = new AbortController();
  try {
    // 분석과 사진 생성을 동시에 시작 → 기다리는 시간이 둘 중 긴 쪽만큼으로 줄어듦
    const fd = new FormData();
    fd.append("photoUrl", S.photo.visionUrl);
    const style = pickStyle(); S.usedStyle = style;
    for (const k of ["space", "budget", "intensity", "note"]) fd.append(k, String(S[k]));
    fd.append("style", style);
    const [w, h] = outSize(S.photo.w, S.photo.h);
    const fd2 = new FormData();
    fd2.append("ref", S.photo.refBlob, "ref.jpg");
    for (const k of ["space", "intensity", "note"]) fd2.append(k, String(S[k]));
    fd2.append("style", style);
    fd2.append("w", String(w)); fd2.append("h", String(h));

    const pAnalyze = post("/api/analyze", fd).then(a => {
      S.result = a;
      if (S.busy === "both") S.busy = "render";
      render();
    });
    const pRender = post("/api/render", fd2).then(r => {
      if (r.blob) {
        S.afterBlob = r.blob;
      } else {
        const bin = Uint8Array.from(atob(r.image), c => c.charCodeAt(0));
        S.afterBlob = new Blob([bin], { type: bin[0] === 0x89 ? "image/png" : "image/jpeg" });
      }
      S.afterUrl = URL.createObjectURL(S.afterBlob);
      if (Number.isFinite(r.remaining)) S.remaining = r.remaining;
      if (S.busy === "both") S.busy = "analyze";
      render();
    });
    const [ra, rr] = await Promise.allSettled([pAnalyze, pRender]);
    const failed = [ra, rr].filter(x => x.status === "rejected").map(x => x.reason);
    if (failed.length) throw failed[0];
  } catch (e) {
    S.error = e.name === "AbortError" ? "현상을 멈췄어요." : e.message;
    if (e.status === 429) S.remaining = 0;
  } finally {
    S.busy = ""; ctl = null; render();
  }
}

async function save() {
  if (!S.afterBlob) return;
  const ext = S.afterBlob.type === "image/png" ? "png" : "jpg";
  const file = new File([S.afterBlob], `roomlens.${ext}`, { type: S.afterBlob.type });
  try {
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: "룸렌즈 인테리어 제안" }); return; }
  } catch (e) { if (e?.name === "AbortError") return; }
  const a = document.createElement("a"); a.href = S.afterUrl; a.download = file.name; a.click();
  flash("저장했어요");
}
function flash(t) { S.toast = t; render(); setTimeout(() => { S.toast = ""; render(); }, 2200); }

/* ── render ───────────────────────────────────────────────── */
const ICON = {
  grid: '<svg class="i" viewBox="0 0 24 24"><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/></svg>',
  memo: '<svg class="i" viewBox="0 0 24 24"><path d="M5 4h14v16H5z"/><path d="M8 9h8M8 13h8M8 17h5"/></svg>',
  cam: '<svg class="i" viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><path d="M9.5 13.5a2.5 2.5 0 1 0 5 0 2.5 2.5 0 0 0-5 0"/></svg>',
  album: '<svg class="i" viewBox="0 0 24 24"><path d="M4 5h16v14H4z"/><path d="m4 16 5-5 4 4 3-3 4 4"/><circle cx="15.5" cy="8.5" r="1.5"/></svg>',
  back: '<svg class="i" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
};
const pad2 = n => n == null ? "--" : n < 0 ? "∞" : String(n).padStart(2, "0");
function filmText() { return `${SPACES.find(s => s.id === S.space).code} · ${STYLES.find(s => s.id === S.style).code} · LV${S.intensity} · ₩${S.budget + 1}`; }
function updateCounter() { document.querySelectorAll(".counter b").forEach(b => b.textContent = pad2(S.remaining)); }

function renderFinderState() {
  const msg = $("#finderMsg"); if (!msg) return;
  msg.hidden = S.live || !!S.photo;
  msg.innerHTML = `<p>${h(S.camErr || "카메라 준비 중…")}</p>${S.camErr ? '<button class="chip-btn" data-a="album">앨범에서 불러오기</button>' : ""}`;
  $(".led")?.classList.toggle("on", S.live || !!S.photo);
}

function cameraView() {
  const ticks = Array.from({ length: 25 }, (_, i) => `<i class="${i % 6 === 0 ? "major" : ""}" style="bottom:${(i / 24) * 100}%"></i>`).join("");
  const pos = ((S.intensity - 1) / 4) * 100;
  return `<div class="cam">
    <header class="plate">
      <div class="logo"><span class="led"></span>ROOMLENS</div>
      <div class="keys">
        <button class="key ${S.grid ? "lit" : ""}" data-a="grid" aria-label="격자">${ICON.grid}<span>GRID</span></button>
        <button class="key" data-a="${S.photo ? "clear" : "flip"}" aria-label="${S.photo ? "다시 찍기" : "카메라 전환"}">${ICON.cam}<span>${S.photo ? "NEW" : "FLIP"}</span></button>
        <button class="key ${S.note ? "lit" : ""}" data-a="memo" aria-label="요청 메모">${ICON.memo}<span>MEMO</span></button>
      </div>
      <div class="counter" title="오늘 남은 무료 횟수"><small>FREE</small><b>${pad2(S.remaining)}</b></div>
    </header>
    <section class="finder">
      ${S.photo ? `<img class="feed" src="${S.photo.url}" alt="찍은 공간">` : `<video id="video" class="feed" playsinline muted autoplay></video>`}
      <div class="empty" id="finderMsg" hidden></div>
      ${S.grid ? '<div class="grid"></div>' : ""}
      <div class="crop tl"></div><div class="crop tr"></div><div class="crop bl"></div><div class="crop br"></div>
      <div class="film">${filmText()}</div>
      ${S.photo ? "" : '<button class="lens-chip on" id="lens" data-a="lens" hidden aria-label="렌즈 전환">0.5×</button>'}
      ${S.photo ? '<div class="tag">다이얼 맞추고 셔터를 누르세요</div>' : ""}
      <div class="ruler">
        <span class="ruler-cap">전면</span>
        <div class="track" id="track" role="slider" tabindex="0" aria-label="변화 강도" aria-valuemin="1" aria-valuemax="5" aria-valuenow="${S.intensity}">
          ${ticks}<div class="mark" style="bottom:${pos}%"><em>${S.intensity}</em></div>
        </div>
        <span class="ruler-cap">소품</span>
        <div class="rlabel">${INTENSITY[S.intensity - 1]}</div>
      </div>
      ${S.error ? `<div class="err" data-a="dismiss">${h(S.error)}</div>` : ""}
    </section>
    <nav class="modes" aria-label="공간">${SPACES.map(s => `<button class="${s.id === S.space ? "on" : ""}" data-space="${s.id}">${s.label}</button>`).join("")}</nav>
    <div class="dial"><div class="window"></div>
      <div class="dtrack" id="dial" role="listbox" aria-label="스타일">${STYLES.map(s => `<button class="ditem ${s.id === S.style ? "on" : ""}" role="option" aria-selected="${s.id === S.style}" data-style="${s.id}"><b>${s.code}</b><span>${s.label}</span></button>`).join("")}</div>
    </div>
    <footer class="deck">
      <button class="side album" data-a="album" aria-label="앨범에서 불러오기">${S.photo ? `<img src="${S.photo.url}" alt="">` : ICON.album}<small>ALBUM</small></button>
      <button class="shutter" data-a="shoot" aria-label="${S.photo ? "현상하기" : "촬영"}"><span class="face"></span></button>
      <button class="side budget" data-a="budget" aria-label="예산 ${BUDGETS[S.budget]}원"><b>₩</b><i class="pips">${BUDGETS.map((_, i) => `<u class="${i <= S.budget ? "on" : ""}"></u>`).join("")}</i><small>${BUDGETS[S.budget]}</small></button>
    </footer>
    <p class="hint">${S.remaining === 0 ? "오늘 무료 필름을 다 썼어요 · 내일 다시 충전돼요" : S.photo ? "셔터 = AI 현상 · NEW = 다시 찍기" : "방·코너·베란다도, 캠핑장·마당도 OK · 셔터 = 촬영"}</p>
  </div>
  ${S.memo ? `<div class="sheet-bg" data-a="memo-close"><div class="sheet" data-stop>
    <h3>요청 메모</h3><p>AI 디자이너에게 전할 말을 적어 주세요.</p>
    <textarea id="memo" maxlength="200" placeholder="예: 책상은 그대로 / 아이가 있어요 / 수납이 부족해요 / 고양이가 있어요">${h(S.note)}</textarea>
    <button class="wide" data-a="memo-close">확인</button></div></div>` : ""}`;
}

function resultView() {
  const r = S.result, p = S.photo;
  const shopLinks = kw => SHOPS.map(s => `<a class="shop ${s.cls}" href="${s.url.replace("{q}", encodeURIComponent(kw))}" target="_blank" rel="noopener noreferrer sponsored">${s.name}</a>`).join("");
  const status = S.busy ? "DEVELOPING" : S.error && !S.afterUrl ? "STOPPED" : "DEVELOPED";
  return `<div class="res">
    <header class="plate">
      <button class="key" data-a="back" aria-label="카메라로">${ICON.back}<span>CAM</span></button>
      <div class="logo"><span class="led on ${S.busy ? "blink" : ""}"></span>${status}</div>
      <div class="counter"><small>FREE</small><b>${pad2(S.remaining)}</b></div>
    </header>
    <section class="finder" style="aspect-ratio:${p.w} / ${p.h}">
      <img class="feed" src="${p.url}" alt="원래 공간">
      ${S.afterUrl ? `<div class="after" style="clip-path:inset(0 0 0 ${S.pos}%)"><img class="feed" src="${S.afterUrl}" alt="AI가 제안한 새 인테리어"></div>
        <div class="split" style="left:${S.pos}%"><span>⇆</span></div>
        <span class="ctag l">BEFORE</span><span class="ctag r">AFTER</span>
        <input class="split-in" id="split" type="range" min="0" max="100" value="${S.pos}" aria-label="전후 비교">` : ""}
      ${S.busy && !S.afterUrl ? `<div class="dev"><div class="scan"></div><div>
          <b>${S.busy === "both" ? "공간 읽고 새로 그리는 중" : S.busy === "render" ? "새 인테리어 현상 중" : "마무리 분석 중"}</b>
          <span>${S.busy === "both" ? "분석과 사진을 동시에 만들어요" : S.busy === "render" ? "분석 결과는 아래에서 먼저 보세요" : "사진 완성 · 제안을 정리하고 있어요"}</span>
          <div class="frames"><i class="on"></i><i class="${S.result ? "on" : ""}"></i><i class="${S.afterUrl ? "on" : ""}"></i></div>
          <button class="stop" data-a="stop">멈추기</button></div></div>` : ""}
      <div class="crop tl"></div><div class="crop tr"></div><div class="crop bl"></div><div class="crop br"></div>
    </section>
    <div class="cards">
      ${S.error ? `<div class="errcard">${h(S.error)}</div>` : ""}
      ${r ? `
      <div class="panel"><div class="eyebrow">PROPOSAL</div><h2>${h(r.styleName)}</h2><p class="dim">${h(r.spaceSummary)}</p>
        ${Array.isArray(r.palette) && r.palette.length ? `<div class="strip">${r.palette.slice(0, 5).map(c => `<div class="frame"><i style="background:${hex(c.hex)}"></i>${h(c.name)}<code>${h(hex(c.hex).toUpperCase())}</code></div>`).join("")}</div>` : ""}
      </div>
      ${Array.isArray(r.problems) && r.problems.length ? `<div class="panel"><div class="eyebrow">NOW</div><h3>지금 아쉬운 점</h3><ul class="dots">${r.problems.map(x => `<li>${h(x)}</li>`).join("")}</ul></div>` : ""}
      ${Array.isArray(r.layout) && r.layout.length ? `<div class="panel"><div class="eyebrow">LAYOUT</div><h3>배치·구조 제안</h3><ol class="steps">${r.layout.map((l, i) => `<li><em>${pad2(i + 1)}</em><div><b>${h(l.title)}</b><span>${h(l.detail)}</span></div></li>`).join("")}</ol></div>` : ""}
      ${Array.isArray(r.items) && r.items.length ? `<div class="panel"><div class="eyebrow">SHOP THE LOOK</div><h3>추천 아이템</h3>
        ${r.items.map((it, i) => `<div class="item"><span class="num">${i + 1}</span><div style="min-width:0">
          <div class="ihead"><span class="cat">${h(it.category)}</span><b>${h(it.name)}</b><button class="pr pr-btn" data-a="price" data-i="${i}" aria-label="${h(it.name)} ${h(it.price)} 상품 보기">${h(it.price || "가격 보기")} ›</button></div>
          <p>${h(it.why)}</p><div class="shops">${shopLinks(it.keyword || it.name)}</div></div></div>`).join("")}
      </div>` : ""}
      <p class="note">AI가 만든 참고 이미지예요. 실제 시공 결과와 다를 수 있어요. 일부 링크는 제휴 링크로, 구매 시 운영자가 수수료를 받을 수 있어요.</p>` : ""}
    </div>
    ${S.busy ? "" : `<div class="actions">
      <button class="act" data-a="reshoot">다시 촬영</button>
      <button class="act" data-a="restyle">스타일 바꾸기</button>
      <button class="act primary" data-a="save" ${S.afterUrl ? "" : "disabled"}>저장·공유</button>
    </div>`}
    ${S.toast ? `<div class="toast">${h(S.toast)}</div>` : ""}
    ${S.priceSheet >= 0 && r?.items?.[S.priceSheet] ? priceSheetView(r.items[S.priceSheet]) : ""}
  </div>`;
}

function priceSheetView(it) {
  const kw = it.keyword || it.name;
  return `<div class="sheet-bg" data-a="price-close"><div class="sheet" data-stop>
    <div class="eyebrow">SHOP · ${h(it.category)}</div>
    <h3>${h(it.name)}</h3>
    <p>${h(it.price)} · "${h(kw)}" 추천 상품</p>
    <div class="plinks">${priceLinks(kw, it.price).map(l => `<a class="plink ${l.cls}" href="${l.url}" target="_blank" rel="noopener noreferrer sponsored"><b>${l.name}</b><span>${l.note}</span><i>›</i></a>`).join("")}</div>
    <button class="wide" data-a="price-close">닫기</button></div></div>`;
}

let dialLock = 0;
function setStyle(id, steer) {
  S.style = id;
  document.querySelectorAll(".ditem").forEach(b => { const on = b.dataset.style === id; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
  const f = $(".film"); if (f) f.textContent = filmText();
  if (steer) { dialLock = Date.now() + 700; $("#dial")?.scrollTo({ left: STYLES.findIndex(s => s.id === id) * 74, behavior: "smooth" }); }
}

function render() {
  const wasLive = !!stream;
  $("#app").innerHTML = S.view === "camera" ? cameraView() : resultView();
  if (S.view === "camera") {
    bindCamera();
    if (!S.photo) {
      if (wasLive && stream) { const v = $("#video"); v.srcObject = stream; v.play().catch(() => {}); S.live = true; renderFinderState(); }
      else startCam();
    }
  } else {
    stopCam();
    $("#split")?.addEventListener("input", e => {
      S.pos = Number(e.target.value);
      $(".after").style.clipPath = `inset(0 0 0 ${S.pos}%)`;
      $(".split").style.left = S.pos + "%";
    });
  }
}

function bindCamera() {
  const dial = $("#dial");
  dialLock = Date.now() + 400;
  const snap = () => { dial.scrollLeft = STYLES.findIndex(s => s.id === S.style) * 74; };
  snap(); requestAnimationFrame(snap);
  let t;
  dial.addEventListener("scroll", () => {
    clearTimeout(t);
    t = setTimeout(() => {
      if (Date.now() < dialLock) return;
      const i = clamp(Math.round(dial.scrollLeft / 74), 0, STYLES.length - 1);
      if (STYLES[i].id !== S.style) { setStyle(STYLES[i].id, false); navigator.vibrate?.(8); }
    }, 120);
  }, { passive: true });

  const track = $("#track");
  const setY = y => {
    const r = track.getBoundingClientRect();
    const v = Math.round((1 - clamp((y - r.top) / r.height, 0, 1)) * 4) + 1;
    if (v === S.intensity) return;
    S.intensity = v; navigator.vibrate?.(6);
    track.querySelector(".mark").style.bottom = ((v - 1) / 4) * 100 + "%";
    track.querySelector("em").textContent = v;
    track.setAttribute("aria-valuenow", v);
    $(".rlabel").textContent = INTENSITY[v - 1];
    $(".film").textContent = filmText();
  };
  track.addEventListener("pointerdown", e => { track.setPointerCapture(e.pointerId); setY(e.clientY); });
  track.addEventListener("pointermove", e => { if (e.buttons) setY(e.clientY); });
  track.addEventListener("keydown", e => {
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      S.intensity = clamp(S.intensity + (e.key === "ArrowUp" ? 1 : -1), 1, 5);
      render(); $("#track").focus();
    }
  });
  $("#memo")?.addEventListener("input", e => { S.note = e.target.value; });
  // 고른 공간 모드가 화면 안에 보이도록 가운데로
  const onMode = document.querySelector(".modes .on");
  if (onMode) {
    const nav = onMode.parentElement, r = onMode.getBoundingClientRect(), q = nav.getBoundingClientRect();
    nav.scrollLeft += (r.left + r.width / 2) - (q.left + q.width / 2);
  }
  renderFinderState();
  updateLensChip();
}

document.addEventListener("click", e => {
  const el = e.target.closest("[data-a],[data-space],[data-style]");
  if (!el) return;
  if (el.dataset.space) { S.space = el.dataset.space; return render(); }
  if (el.dataset.style) return setStyle(el.dataset.style, true);
  const a = el.dataset.a;
  if (el.classList.contains("sheet-bg") && e.target.closest("[data-stop]")) return; // 시트 안쪽 클릭은 닫지 않음
  switch (a) {
    case "grid": S.grid = !S.grid; break;
    case "lens": S.wide = !S.wide; navigator.vibrate?.(8); startCam(); return;
    case "flip": S.facing = S.facing === "environment" ? "user" : "environment"; stopCam(); break;
    case "clear": if (S.photo) URL.revokeObjectURL(S.photo.url); S.photo = null; S.error = ""; break;
    case "memo": S.memo = true; render(); setTimeout(() => $("#memo")?.focus(), 50); return;
    case "memo-close": S.memo = false; break;
    case "album": $("#albumInput").click(); return;
    case "shoot": return shoot();
    case "budget": S.budget = (S.budget + 1) % BUDGETS.length; navigator.vibrate?.(6); break;
    case "dismiss": S.error = ""; break;
    case "price": S.priceSheet = Number(el.dataset.i); break;
    case "price-close": S.priceSheet = -1; break;
    case "stop": ctl?.abort(); return;
    case "back": case "restyle": S.view = "camera"; S.error = ""; S.priceSheet = -1; break;
    case "reshoot": S.view = "camera"; S.error = ""; if (S.photo) URL.revokeObjectURL(S.photo.url); S.photo = null; S.result = null; break;
    case "save": return save();
    default: return;
  }
  render();
  if (["back", "restyle", "reshoot"].includes(a)) window.scrollTo(0, 0);
});
document.addEventListener("visibilitychange", () => { if (document.hidden) stopCam(); else if (S.view === "camera" && !S.photo) startCam(); });

render();
