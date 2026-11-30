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
<meta name="description" content="방을 찍으면 AI가 어울리는 인테리어를 추천하고 새 모습을 보여주는 카메라">
<title>룸렌즈 - AI 인테리어 카메라</title>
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
writeFileSync("dist/worker.js", `${api}\nconst HTML = ${JSON.stringify(html)};\n`);
console.log("dist/worker.js", (Buffer.byteLength(readFileSync("dist/worker.js")) / 1024).toFixed(1), "KB");
