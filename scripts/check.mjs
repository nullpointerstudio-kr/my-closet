// 무료 점검 (API 호출 없음): 고친 뒤 가장 먼저 돌린다.  node scripts/check.mjs
// 1) api 파일 문법  2) 모든 엔드포인트가 비밀번호 검사  3) 옷 종류 목록 두 곳 일치
// 4) 코디 최대 개수와 README 설명 일치  5) 화면 문구에 가운데점 없음  6) 고정 경로 덮어쓰기 재도입 여부
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const root = new URL('..', import.meta.url);
const read = p => readFileSync(new URL(p, root), 'utf8');
const fails = [];
const ok = (cond, msg) => { console.log(`${cond ? '✓' : '✗'} ${msg}`); if (!cond) fails.push(msg); };

const apis = readdirSync(new URL('api/', root)).filter(f => f.endsWith('.js'));
for (const f of apis) {
  let good = true;
  try { execFileSync(process.execPath, ['--check', new URL(`api/${f}`, root).pathname], { stdio: 'pipe' }); } catch { good = false; }
  ok(good, `api/${f} 문법`);
}
for (const f of apis.filter(f => !f.startsWith('_'))) ok(/authed\(req, res\)/.test(read(`api/${f}`)), `api/${f} 가 비밀번호를 검사함`);

const lib = read('api/_lib.js');
const html = read('index.html');
const tagCats = (lib.match(/category\(정확히 하나: ([^)]+)\)/) || [])[1]?.split('|').map(s => s.trim()) || [];
const order = JSON.parse(((html.match(/const ORDER=(\[[^\]]*\])/) || [])[1] || '[]').replace(/'/g, '"'));
const missing = tagCats.filter(c => !order.includes(c)), extra = order.filter(c => !tagCats.includes(c));
ok(tagCats.length > 0 && !missing.length && !extra.length,
  `옷 종류 목록 일치 (TAG_PROMPT ${tagCats.length}개, ORDER ${order.length}개${missing.length ? ', ORDER에 없음: ' + missing : ''}${extra.length ? ', TAG_PROMPT에 없음: ' + extra : ''})`);

const max = Number((read('api/plan.js').match(/const MAX_OUTFITS = (\d+)/) || [])[1]);
ok(new RegExp(`최대 ${max}개`).test(read('README.md')), `코디 최대 ${max}개가 README 설명과 같음`);

// 주석을 뺀 index.html 각 줄에서 한글과 가운데점이 같이 있으면 화면 문구로 본다
const dots = html.split('\n').map(l => l.replace(/\/\/ .*$/, '').replace(/<!--.*?-->/g, ''))
  .filter(l => /[가-힣]/.test(l) && /[\u00b7\u2022\u318d\u2219]/.test(l)).map(l => l.trim().slice(0, 60));
ok(!dots.length, `화면 문구 가운데점 0개${dots.length ? ': ' + dots.slice(0, 3).join(' / ') : ''}`);

const fixedOverwrite = [...lib.matchAll(/putFile\(\s*'([^'`$]+)'/g)].map(m => m[1]);
ok(!fixedOverwrite.length, `고정 경로에 덮어쓰는 putFile 없음${fixedOverwrite.length ? ': ' + fixedOverwrite : ''}`);

console.log(fails.length ? `\n실패 ${fails.length}개` : '\nOK');
process.exit(fails.length ? 1 : 0);
