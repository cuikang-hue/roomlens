// ─────────────────────────────────────────────────────────────
// 룸렌즈(ROOMLENS) · Cloudflare Workers 버전 (서버 부분)
// 무료: Workers AI 무료 사용량(하루 10,000 뉴런, 매일 09:00 KST 초기화)
// 필요한 설정: Workers AI 바인딩 "AI" + D1 바인딩 "DB" (wrangler.toml에 적혀 있어 배포 때 자동 생성)
// ─────────────────────────────────────────────────────────────

// ▼ 여기 값만 바꿔서 운영하세요 ▼
const CONFIG = {
  FREE_PER_DEVICE: 10, // 기기(브라우저)당 하루 무료 생성 횟수 (전체 무료량은 Cloudflare 하루 10,000 뉴런)
  VISION_MODEL: "@cf/meta/llama-4-scout-17b-16e-instruct", // 사진 분석
  VISION_FALLBACK: "@cf/google/gemma-3-12b-it", // 위 모델 실패 시 (같은 방식으로 사진 전달)
  IMAGE_MODEL: "@cf/black-forest-labs/flux-2-klein-4b", // 리디자인 이미지
  // ── 출시용 안전장치 (D1 데이터베이스로 셈) ──
  PER_NETWORK_PER_DAY: 30, // 같은 인터넷 주소(IP)에서 하루 최대 사진 수 — 시크릿 창 반복 사용 방지
  DAILY_IMAGE_CAP: 2000, // 전체 사용자 합계 하루 최대 사진 수 — 요금 폭탄 방지 (1장 약 4원 → 하루 최대 약 8,000원)
};

const SPACES = { living: "거실", bedroom: "침실", studio: "원룸", office: "사무실", workroom: "작업실", kitchen: "주방", corner: "방 코너", balcony: "베란다", bedside: "침대 옆(협탁 주변)", desk: "책상 주변", wall: "선반·벽면", camp: "캠핑장 사이트", yard: "마당·테라스", rooftop: "옥상", park: "공원·피크닉 자리" };
// 방 전체가 아니라 일부를 찍는 모드
const SPOTS = new Set(["corner", "balcony", "bedside", "desk", "wall"]);
// 실외 모드: 벽·창문 대신 땅·하늘·나무를 그대로 두고 캠핑·피크닉 용품으로 꾸밈
const OUTDOOR = new Set(["camp", "yard", "rooftop", "park"]);
// 스타일 레시피: [한국어 이름, 영어 레시피(대표 가구·소재·색·조명·분위기)]
// 핀터레스트·샤오홍슈에서 반응 좋은 "나만의 공간" 무드 위주
const STYLES = {
  auto: ["AI 추천", "the most Pinterest-worthy cozy style that suits this space"],
  midcentury: ["미드센추리", "warm mid-century modern: walnut-frame lounge chair with a rust-orange textured cushion, tapered-leg round walnut side table, linen drum-shade floor lamp, chunky cream knit throw, cream textured rug, sheer linen curtains; golden afternoon sunlight"],
  retro70: ["레트로 오렌지", "1970s retro orange mood: glossy orange mushroom table lamp, walnut sideboard, record player with vinyl records leaning on the wall, bold round wall clock, cognac leather chair, small potted plants; warm amber evening glow"],
  bauhaus: ["바우하우스", "Bauhaus modern: chrome tubular-steel side table with glass shelves, framed Bauhaus geometric poster in mustard, red and black, glossy orange dome arc floor lamp, stacked art books, dried pampas in a glass vase, burnt-orange sofa, warm beige walls; soft warm light"],
  sunset: ["선셋 무드", "golden-hour sunset mood: warm orange sunlight with long leaf shadows on cream walls, stacked orange glass table lamp, round convex wall mirror, arched travel art prints in thin wood frames, striped roman shade, tall money tree plant"],
  cozygreen: ["코지 그린", "Xiaohongshu cozy green nook: cream boucle loveseat, moss-green shag rug, green velvet and floral cushions, black arc floor lamp with a linen shade, cloud-shaped black coffee table, abstract art posters on the wall, small wooden bookshelf, tulips in glass vases, woven rattan basket; soft warm light"],
  maximal: ["맥시 레트로", "eclectic retro maximalist: gallery wall of vintage jazz, Bauhaus and travel posters, orange lounge chair, chrome wire shelving full of vinyl records, glowing moon lamp, trailing pothos and monstera plants, white faux-fur rug, string fairy lights; warm golden glow"],
  colorpop: ["컬러팝", "playful color-pop: navy-and-white striped beanbag sofa, blue checkerboard rug layered on jute, glossy red side table, cobalt mushroom table lamp, wavy blue mirror, red wall cubes and blue floating shelves with rainbow-ordered books, pleated paper pendant, terrazzo side table; bright daylight"],
  jungle: ["플랜테리어", "urban-jungle plant lover: hanging plants and trailing vines, vintage enamel pendant lamps, wall shelves with a coffee station, glowing orb lamp, low round wooden table, deep blue boucle sofa with a kilim cushion, blue low-pile rug, dried flowers; warm dim evening lighting"],
  showa: ["쇼와 레트로", "Asian retro home: honey-wood chest of drawers and glass-door cabinet, rice-paper floor lamp, cream retro mini fridge, striped-cushion folding bench, cloud-shaped wooden coffee table, colorful striped woven rugs, cute figurines, sheer white curtains, fiddle-leaf fig; bright soft daylight"],
  listening: ["리스닝룸", "vinyl listening room: walnut credenza packed with LP records, turntable and vintage amplifier, wooden bookshelf speakers, cognac leather lounge chair, linen drum floor lamp, minimal framed abstract art; warm evening lamplight"],
  library: ["체커 라이브러리", "vintage library lounge: low teak bookcases full of books, gallery wall of black, cream and orange art prints in mixed frames, brown-and-cream checkerboard rug, white plaster bust, glowing globe floor lamp, teddy pumpkin poufs, white low lounge sofa, red mushroom lamp, wire magazine rack; cozy warm light"],
  wabisabi: ["와비사비", "wabi-sabi calm: limewash plaster walls, low wooden daybed with linen cushions in sand and terracotta, tall potted tree, rustic clay pots, slim wooden bookcase, copper floor lamp, muted earthy palette; dramatic sunlight with leaf shadows"],
  cafe: ["베란다 카페", "small cafe-like nook: white linen curtains on a black rod, white paper lantern pendant, wooden armchair with a white cushion, small round wooden stool table, floating wooden shelf with candles and books, ZZ plant in a woven basket, vintage runner rug on wood deck tiles; airy daylight"],
  boho: ["보헤미안 나이트", "bohemian night: rattan and rope armchairs with cushions, aztec kilim rug, round rattan coffee table, jute pouf, glowing moon lamp, small table lamps, large tropical plants in baskets, candle lantern; warm evening glow"],
  chrome: ["모던 크롬", "modern Korean apartment gallery look: modular chrome-and-glass cabinet displaying ceramics, wire-mesh designer chairs, chrome round glass side table, vintage glass dome pendant, bonsai and small potted trees, terracotta floor tiles; golden-hour light"],
  artposter: ["아트 포스터", "art-poster cozy home: large quirky illustrated art poster, glowing mushroom lamps, round wooden bistro table with wooden chairs, brass branch chandelier with globe bulbs, potted plants on the windowsill, glass coffee table stacked with design magazines, persian rug, bookshelf; warm evening light"],
  campcozy: ["감성 캠핑", "cozy emotional camping: ivory cotton bell tent or tarp, low wooden folding chairs with wool blankets, wooden roll-top mini table, vintage-style LED oil lanterns and warm string lights, kilim rug on the ground, enamel mugs and a kettle, small fire pit; warm dusk glow"],
  campblack: ["블랙 캠핑", "black and khaki tactical camping: khaki tarp, black aluminum low chairs, black folding aluminum table and IGT-style rack, black metal lanterns, cast-iron skillet, khaki storage boxes, coyote rug; moody night with lantern light"],
  glamping: ["글램핑", "glamping: large canvas bell tent with a cozy bed of cushions, rattan chairs, wooden low table, layered rugs, warm fairy lights and lanterns, potted plants, candles; magical evening glow"],
  picnic: ["피크닉", "aesthetic picnic: checkered picnic mat, wicker picnic basket, portable wooden mini table with fruit and drinks, small folding chairs, cushions, sun umbrella or shade tarp, bunting; bright sunny daylight"],
  campin: ["홈캠핑", "camping gear used as home interior: wooden folding camping chairs and a canvas director chair, portable low folding tables as side and coffee tables, camping lanterns and LED mood lamps as lighting, warm string lights on the wall, wool blanket, kilim rug, storage crates, plants; cozy indoor camping mood with warm lantern glow"],
  modern: ["모던", "clean modern: sleek low sofa, neutral greys and white, matte black accents, minimal decor; soft daylight"],
  minimal: ["미니멀", "warm minimalist: few essential pieces, light oak, cream and beige textiles, hidden storage, uncluttered surfaces; soft natural light"],
  scandi: ["북유럽", "Scandinavian: light oak furniture, white walls, wool throw, simple pendant, green plants, soft grey textiles; bright daylight"],
  japandi: ["재팬디", "Japandi: low oak furniture, paper lamp, linen, stone and ceramic accents, neutral earthy tones; calm soft light"],
  wood: ["우드톤", "natural warm wood-tone: oak and walnut furniture, rattan accents, beige linen, warm lamps"],
  vintage: ["빈티지", "cozy vintage: antique wood furniture, patterned rug, brass lamps, framed old prints, books"],
  hotel: ["호텔식", "calm boutique hotel: upholstered headboard or sofa, layered neutral textiles, symmetrical lamps, hidden storage; warm indirect lighting"],
};
const BUDGETS = [
  ["~50만", "소품·조명·패브릭 위주, 큰 가구 교체 최소화"],
  ["50~200만", "핵심 가구 1~2개 교체 + 소품"],
  ["200만+", "주요 가구 전면 교체 가능"],
];
const INTENSITY = [
  ["소품·컬러만", "only add small decor, textiles and color accents; keep every existing furniture piece in place"],
  ["조명·패브릭", "keep the major furniture; change lighting, rug, curtains, cushions and decor"],
  ["가구 일부 교체", "replace one or two key furniture pieces and restyle the rest"],
  ["가구 대부분 교체", "replace most of the furniture and rearrange the layout"],
  ["전면 스타일링", "fully restyle the room with all-new furniture, lighting, wall color and finishes"],
];

const SPACE_EN = { living: "living room", bedroom: "bedroom", studio: "studio apartment", office: "office", workroom: "workshop", kitchen: "kitchen", corner: "room corner", balcony: "balcony / veranda", bedside: "bedside nook with a nightstand", desk: "desk setup", wall: "wall and shelf area", camp: "campsite", yard: "backyard / terrace", rooftop: "rooftop", park: "picnic spot in a park" };

/* ── 출시용 사용량 카운터 (D1) ─────────────────────────────
   kind: "img"(사진 생성) | "ana"(분석). 네트워크별·전체 하루 횟수를 셈.
   DB가 없거나 오류가 나면 막지 않고 통과(쿠키 제한은 그대로 동작). */
let dbReady = false;
async function useDB(env) {
  if (!env.DB) return null;
  if (!dbReady) {
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS usage (day TEXT NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, k))").run();
    dbReady = true;
  }
  return env.DB;
}
async function usageKeys(req, env, kind) {
  const ip = req.headers.get("cf-connecting-ip") || "unknown";
  const ipHash = await hmac(env.QUOTA_SECRET || "roomlens-default-secret", "ip:" + ip); // IP는 그대로 저장하지 않음
  return { net: `${kind}:${ipHash}`, all: `${kind}:all` };
}
async function checkLimits(req, env, kind) {
  try {
    const db = await useDB(env);
    if (!db) return null;
    const { net, all } = await usageKeys(req, env, kind);
    const { results } = await db.prepare("SELECT k, n FROM usage WHERE day = ? AND k IN (?, ?)").bind(today(), net, all).all();
    const got = Object.fromEntries((results || []).map(r => [r.k, r.n]));
    const netMax = kind === "img" ? CONFIG.PER_NETWORK_PER_DAY : CONFIG.PER_NETWORK_PER_DAY * 2;
    const allMax = kind === "img" ? CONFIG.DAILY_IMAGE_CAP : CONFIG.DAILY_IMAGE_CAP * 2;
    if ((got[all] || 0) >= allMax)
      return json({ error: "오늘 준비한 무료 사진이 모두 소진됐어요. 내일 다시 열려요.", remaining: 0 }, 429);
    if ((got[net] || 0) >= netMax)
      return json({ error: "이 인터넷 연결에서 오늘 쓸 수 있는 무료 횟수를 모두 썼어요. 내일 다시 충전돼요.", remaining: 0 }, 429);
    return null;
  } catch (e) {
    console.error("[limits] check failed", e?.message);
    return null;
  }
}
async function countUse(req, env, kind) {
  try {
    const db = await useDB(env);
    if (!db) return;
    const { net, all } = await usageKeys(req, env, kind);
    const up = "INSERT INTO usage (day, k, n) VALUES (?, ?, 1) ON CONFLICT(day, k) DO UPDATE SET n = n + 1";
    const stmts = [db.prepare(up).bind(today(), net), db.prepare(up).bind(today(), all)];
    if (Math.random() < 0.02) stmts.push(db.prepare("DELETE FROM usage WHERE day < ?").bind(today())); // 지난 날짜 정리
    await db.batch(stmts);
  } catch (e) {
    console.error("[limits] count failed", e?.message);
  }
}

/* ── 운영자 무제한 패스: Cloudflare Secret OWNER_KEY 와 같은 값을 보내면 횟수 제한 없음 ── */
function isOwner(req, env) {
  const k = req.headers.get("x-owner-key");
  return !!(env.OWNER_KEY && k && k === env.OWNER_KEY);
}

/* ── 무료 횟수: 서명된 쿠키 (KST 날짜 기준) ─────────────────── */
const COOKIE = "rl_q";
const today = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
async function hmac(secret, msg) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(msg));
  return [...new Uint8Array(sig)].slice(0, 10).map(b => b.toString(16).padStart(2, "0")).join("");
}
async function getUsed(req, env) {
  const m = (req.headers.get("cookie") || "").match(/(?:^|;\s*)rl_q=([^;]+)/);
  if (!m) return 0;
  const [date, count, sig] = decodeURIComponent(m[1]).split(".");
  if (date !== today()) return 0;
  if ((await hmac(env.QUOTA_SECRET || "roomlens-default-secret", `${date}.${count}`)) !== sig) return 0;
  return Number(count) || 0;
}
async function useCookie(used, env) {
  const v = `${today()}.${used}`;
  const sig = await hmac(env.QUOTA_SECRET || "roomlens-default-secret", v);
  return `${COOKIE}=${encodeURIComponent(`${v}.${sig}`)}; Path=/; Max-Age=93600; HttpOnly; Secure; SameSite=Lax`;
}

/* ── helpers ─────────────────────────────────────────────── */
const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers } });

function b64(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

function parseLoose(v) {
  if (v && typeof v === "object") return v;
  const t = String(v || "");
  try { return JSON.parse(t); } catch {}
  const f = t.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (f) { try { return JSON.parse(f[1]); } catch {} }
  const a = t.indexOf("{"), b = t.lastIndexOf("}");
  if (a >= 0 && b > a) { try { return JSON.parse(t.slice(a, b + 1)); } catch {} }
  return null;
}

function aiError(e) {
  const msg = String(e?.message || e);
  const detail = msg.slice(0, 200);
  if (/3036|daily|neuron|quota|limit|429/i.test(msg)) return { status: 503, error: "오늘 준비된 무료 AI 사용량이 모두 소진됐어요. 내일 오전 9시에 다시 열려요.", detail };
  return { status: 502, error: "AI가 잠시 응답하지 않아요. 다시 셔터를 눌러 주세요.", detail };
}

/* ── 1) 사진 분석 ─────────────────────────────────────────── */
function analysisPrompt(o) {
  const st = STYLES[o.style] || STYLES.auto;
  const bd = BUDGETS[o.budget] || BUDGETS[1];
  const it = INTENSITY[(o.intensity || 3) - 1] || INTENSITY[2];
  return `당신은 한국 주거·업무 공간 전문 인테리어 디자이너입니다. 사진은 사용자의 "${SPACES[o.space] || "공간"}"입니다.
- 원하는 스타일: ${st[0]}${o.style === "auto" ? " (이 공간에 가장 어울리는 스타일을 직접 고르세요)" : ` — 참고 레시피(영어): ${st[1]}`}
- 예산: ${bd[0]}원 (${bd[1]})
- 변화 강도: ${o.intensity}/5 "${it[0]}"
${o.note ? "- 사용자 요청: " + String(o.note).slice(0, 200) : ""}

${SPOTS.has(o.space) ? `이 사진은 방 전체가 아니라 "${SPACES[o.space]}" 한 부분만 찍은 것입니다. 사진에 보이는 그 자리만 나만의 공간으로 꾸미는 제안을 하세요. 작은 공간이므로 아이템은 이 자리에 실제로 들어가는 크기로 고르세요.
` : ""}${OUTDOOR.has(o.space) ? `이 사진은 실외("${SPACES[o.space]}")입니다. 땅·잔디·데크·나무·하늘·주변 풍경은 그대로 두고, 캠핑의자·휴대용 미니 탁자·캠핑 랜턴·타프·러그·스트링 조명 같은 캠핑·피크닉 용품으로 꾸미는 제안을 하세요.
` : "창문·문·벽 위치·바닥·천장은 그대로라고 가정하고, "}변화 강도 범위 안에서 가구 배치·조명·컬러·패브릭·소품으로 개선안을 만드세요.${/^(camp|glamping|picnic)/.test(o.style) ? " 아이템은 캠핑의자·미니 탁자·캠핑 랜턴·무드등 같은 캠핑 용품 위주로 고르세요." : ""}
한국에서 쉽게 살 수 있는 아이템으로, 쇼핑몰에서 바로 검색되는 짧은 한국어 검색어를 붙이세요.
방 전체가 아니어도 됩니다. 코너·베란다·침대 옆·책상·선반·벽면처럼 공간의 일부만 보여도 그 부분을 꾸미는 제안을 하세요. 캠핑장·마당·테라스·옥상·잔디밭 같은 실외도 꾸밀 수 있는 공간입니다.
사람 얼굴 클로즈업, 음식, 문서, 차도처럼 꾸밀 공간이 전혀 없는 사진일 때만 notRoom을 true로 하세요.

반드시 아래 JSON 하나만 출력하세요. 설명 문장 금지. imagePrompt만 영어, 나머지는 한국어.
{"notRoom":false,"styleName":"짧은 스타일 이름","spaceSummary":"현재 공간 상태 2문장","palette":[{"name":"색 이름","hex":"#RRGGBB"}],"problems":["문제점"],"layout":[{"title":"배치 제안","detail":"구체적 위치와 이유 1~2문장"}],"items":[{"name":"아이템","category":"가구|조명|패브릭|수납|소품|식물|캠핑용품","why":"필요한 이유 1문장","keyword":"쇼핑 검색어","price":"예: 10~20만원"}],"imagePrompt":"English. Describe the redesigned version of THIS exact space (a whole room, just a corner, desk, bedside or balcony, or an outdoor spot like a campsite — keep the same framing): name each furniture piece, material and color, where it sits relative to the window/walls, the lighting and wall color. ${it[1]}. Style: ${st[1]}."}
palette 4개, problems 2~3개, layout 3~4개, items 4~6개.`;
}

// 사진은 브라우저가 미리 작게 줄여 data URL로 보냄 → 서버는 그대로 전달만 (무료 플랜 CPU 10ms 제한 대응)
async function askVision(env, model, prompt, dataUrl) {
  const r = await env.AI.run(model, {
    messages: [{ role: "user", content: [{ type: "text", text: prompt }, { type: "image_url", image_url: { url: dataUrl } }] }],
    max_tokens: 1300,
    temperature: 0.6,
  });
  return parseLoose(r?.response ?? r?.result ?? r);
}

async function runVision(env, prompt, dataUrl) {
  let firstErr;
  try {
    const p = await askVision(env, CONFIG.VISION_MODEL, prompt, dataUrl);
    if (p) return p;
  } catch (e) {
    if (/3036|daily|neuron|quota/i.test(String(e?.message))) throw e;
    firstErr = e;
  }
  try {
    return await askVision(env, CONFIG.VISION_FALLBACK, prompt, dataUrl);
  } catch (e) {
    throw firstErr || e;
  }
}

async function analyze(req, env) {
  const used = await getUsed(req, env);
  const ownerA = isOwner(req, env);
  if (!ownerA && used >= CONFIG.FREE_PER_DEVICE) return json({ error: "오늘 무료 필름을 모두 썼어요. 내일 다시 충전돼요.", remaining: 0 }, 429);
  if (!ownerA) { const blocked = await checkLimits(req, env, "ana"); if (blocked) return blocked; }
  const form = await req.formData();
  const dataUrl = String(form.get("photoUrl") || "");
  if (!dataUrl.startsWith("data:image/")) return json({ error: "사진이 없어요. 앱을 새로고침한 뒤 다시 찍어 주세요." }, 400);
  if (dataUrl.length > 2_000_000) return json({ error: "사진 용량이 너무 커요." }, 413);
  const o = {
    space: String(form.get("space") || "living"), style: String(form.get("style") || "auto"),
    budget: Number(form.get("budget") ?? 1), intensity: Math.min(5, Math.max(1, Number(form.get("intensity") || 3))),
    note: String(form.get("note") || "").slice(0, 200),
  };
  try {
    const a = await runVision(env, analysisPrompt(o), dataUrl);
    if (!a) return json({ error: "AI 답을 읽지 못했어요. 다시 셔터를 눌러 주세요." }, 502);
    if (a.notRoom || !Array.isArray(a.items) || !a.items.length)
      return json({ error: "꾸밀 공간을 찾지 못했어요. 방·코너·책상·베란다나 캠핑장·마당처럼 꾸미고 싶은 곳을 찍어 주세요." }, 422);
    if (!ownerA) await countUse(req, env, "ana");
    return json(a);
  } catch (e) {
    const { status, error, detail } = aiError(e);
    return json({ error, detail }, status);
  }
}

/* ── 2) 리디자인 이미지 ─────────────────────────────────────── */
async function render(req, env) {
  const owner = isOwner(req, env);
  const used = await getUsed(req, env);
  if (!owner && used >= CONFIG.FREE_PER_DEVICE) return json({ error: "오늘 무료 필름을 모두 썼어요.", remaining: 0 }, 429);
  if (!owner) { const blocked = await checkLimits(req, env, "img"); if (blocked) return blocked; }
  const form = await req.formData();
  const ref = form.get("ref"); // 브라우저에서 512px 미만으로 줄여서 보냄
  const w = Math.min(1920, Math.max(256, Math.round(Number(form.get("w") || 768) / 16) * 16));
  const h = Math.min(1920, Math.max(256, Math.round(Number(form.get("h") || 576) / 16) * 16));
  if (!ref || typeof ref === "string") return json({ error: "요청 정보가 부족해요." }, 400);
  // 분석을 기다리지 않고 바로 그리기: 카메라 설정(공간·스타일·강도·메모)으로 지시문을 만듦
  const st = STYLES[String(form.get("style") || "auto")] || STYLES.auto;
  const it = INTENSITY[Math.min(5, Math.max(1, Number(form.get("intensity") || 3))) - 1];
  const space = SPACE_EN[String(form.get("space") || "")] || "room";
  const note = String(form.get("note") || "").slice(0, 200);
  const extra = String(form.get("prompt") || "").slice(0, 1200);
  const spotKey = String(form.get("space") || "");
  const outdoor = OUTDOOR.has(spotKey);
  const spotNote = outdoor ? ` This is an outdoor ${space}; keep the ground, grass or deck, trees, sky and surroundings exactly as they are, and style it with camping and picnic gear (camping chairs, portable mini tables, camping lanterns, tarp, rugs, string lights).` : SPOTS.has(spotKey) ? ` This photo shows only part of a home (${space}); restyle just this spot and keep the exact same framing, do not zoom out or show the rest of the room.` : "";
  const prompt = `Redesign this ${space}. Style: ${st[1]}.${spotNote} Scope of change: ${it[1]} (apply the style only within this scope). Make it look like a curated, Pinterest-worthy personal space with real purchasable furniture, cohesive colors and layered lighting.${note ? ` The owner's request (Korean): ${note}.` : ""} ${extra}`;

  const fd = new FormData();
  fd.append("prompt",
    `${outdoor ? "Edit the reference photo of this outdoor spot into a beautifully styled camping / outdoor living scene. Keep the exact same camera angle, framing and perspective." : "Edit the reference photo of this space (a whole room or just one spot of a home) into a professionally styled interior. Keep the exact same camera angle, framing and perspective, and keep the existing walls, windows, doors and floor in place."} ${prompt} Photorealistic ${outdoor ? "outdoor lifestyle" : "interior"} photography with the lighting described in the style, high detail. No people, no text, no watermark.`);
  fd.append("input_image_0", ref, "room.jpg");
  fd.append("width", String(w));
  fd.append("height", String(h));
  const body = new Response(fd);

  try {
    const r = await env.AI.run(CONFIG.IMAGE_MODEL, { multipart: { body: body.body, contentType: body.headers.get("content-type") } });
    const now = owner ? used : used + 1;
    if (!owner) await countUse(req, env, "img");
    const remaining = owner ? "-1" : String(Math.max(0, CONFIG.FREE_PER_DEVICE - now));
    // 이미지가 파일 형태로 오면 변환하지 않고 그대로 브라우저에 넘김 (CPU 절약)
    if (r instanceof ReadableStream) {
      return new Response(r, { headers: { "content-type": "image/png", "x-remaining": remaining, "cache-control": "no-store", "set-cookie": await useCookie(now, env) } });
    }
    const image = typeof r === "string" ? r : r?.image ?? r?.result?.image;
    if (!image) return json({ error: "이미지를 만들지 못했어요. 다른 사진으로 시도해 주세요." }, 502);
    return json({ image, remaining: Number(remaining) }, 200, { "set-cookie": await useCookie(now, env) });
  } catch (e) {
    const { status, error, detail } = aiError(e);
    return json({ error, detail }, status);
  }
}

/* ── router ─────────────────────────────────────────────── */
export default {
  async fetch(req, env) {
    try {
      return await route(req, env);
    } catch (e) {
      // 어떤 오류가 나도 앱이 읽을 수 있는 형태로 이유를 돌려줌
      return json({ error: "서버에서 오류가 났어요. 다시 시도해 주세요.", detail: String(e?.message || e).slice(0, 200) }, 500);
    }
  },
};

async function route(req, env) {
    const url = new URL(req.url);
    if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/index.html"))
      return new Response(HTML.replaceAll("__ORIGIN__", url.origin), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" } });
    if (req.method === "GET" && url.pathname === "/og.png")
      return new Response(Uint8Array.from(atob(OG_PNG_B64), c => c.charCodeAt(0)), { headers: { "content-type": "image/png", "cache-control": "public, max-age=86400" } });
    if (req.method === "GET" && url.pathname === "/manifest.webmanifest")
      return new Response(MANIFEST, { headers: { "content-type": "application/manifest+json" } });
    if (req.method === "GET" && url.pathname === "/icon.svg")
      return new Response(ICON_SVG, { headers: { "content-type": "image/svg+xml", "cache-control": "public, max-age=86400" } });
    if (url.pathname === "/api/health")
      return json({ ai: !!env.AI, db: !!env.DB, secret: !!env.QUOTA_SECRET, owner_pass: !!env.OWNER_KEY, models: { vision: CONFIG.VISION_MODEL, image: CONFIG.IMAGE_MODEL } });
    if (url.pathname === "/api/quota") {
      if (isOwner(req, env)) return json({ remaining: -1, limit: -1, owner: true });
      const used = await getUsed(req, env);
      return json({ remaining: Math.max(0, CONFIG.FREE_PER_DEVICE - used), limit: CONFIG.FREE_PER_DEVICE });
    }
    if (!env.AI && url.pathname.startsWith("/api/"))
      return json({ error: "서버 설정이 끝나지 않았어요: Workers AI 바인딩(이름 AI)을 추가해 주세요." }, 500);
    if (req.method === "POST" && url.pathname === "/api/analyze") return analyze(req, env);
    if (req.method === "POST" && url.pathname === "/api/render") return render(req, env);
    if (url.pathname.startsWith("/api/")) return json({ error: "없는 요청이에요." }, 404);
    return new Response("Not found", { status: 404 });
}

const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#131312"/><circle cx="256" cy="256" r="150" fill="#2b2b29"/><circle cx="256" cy="256" r="118" fill="#d9d8d4"/><circle cx="330" cy="190" r="16" fill="#e5402f"/><path d="M110 110h60M110 110v60M402 110h-60M402 110v60M110 402h60M110 402v-60M402 402h-60M402 402v-60" stroke="#ece7df" stroke-width="18" stroke-linecap="round"/></svg>`;
const MANIFEST = JSON.stringify({
  name: "룸렌즈 - AI 인테리어 카메라", short_name: "룸렌즈", start_url: "/", display: "standalone",
  background_color: "#131312", theme_color: "#131312", lang: "ko",
  icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any maskable" }],
});
