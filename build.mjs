// node build.mjs → dist/worker.js (Cloudflare 대시보드에 그대로 붙여넣는 한 파일)
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const artifact = readFileSync(process.argv[2] || "src/style-source.html", "utf8");
const css = artifact.slice(artifact.indexOf("<style>") + 7, artifact.indexOf("</style>"));
const extra = readFileSync("src/extra.css", "utf8");
const client = readFileSync("src/client.js", "utf8");

const html = `<!doctype html>
<html lang="ko"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#131312">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="description" content="방 전체도, 코너·베란다도, 캠핑장·마당도 찍으면 AI가 나만의 공간으로 꾸며주는 카메라">
<title>룸렌즈 - AI 인테리어 카메라</title>
<meta property="og:type" content="website">
<meta property="og:site_name" content="룸렌즈 ROOMLENS">
<meta property="og:title" content="룸렌즈 · 나만의 공간, 찍으면 꾸며져요">
<meta property="og:description" content="방 전체도, 코너·베란다도, 캠핑장·마당도 찍기만 하면 AI가 꾸민 모습과 살 수 있는 아이템을 보여줘요. 하루 10번 무료.">
<meta property="og:url" content="__ORIGIN__/">
<meta property="og:image" content="__ORIGIN__/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" href="/icon.svg">
<link rel="apple-touch-icon" href="/icon.svg">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+KR:wght@400;500;600;700&family=JetBrains+Mono:wght@500;700&display=swap">
<style>${css}
${extra}</style>
</head><body>
<div id="app"></div>
<input id="cameraInput" type="file" accept="image/*" capture="environment" hidden>
<input id="albumInput" type="file" accept="image/*" hidden>
<script>
${client}
</script>
</body></html>`;

const api = readFileSync("src/api.js", "utf8");
mkdirSync("dist", { recursive: true });
writeFileSync("dist/index.html", html);
const og = readFileSync("assets/og.png").toString("base64");
writeFileSync("dist/worker.js", `${api}\nconst HTML = ${JSON.stringify(html)};\nconst OG_PNG_B64 = ${JSON.stringify(og)};\n`);
console.log("dist/worker.js", (Buffer.byteLength(readFileSync("dist/worker.js")) / 1024).toFixed(1), "KB");
