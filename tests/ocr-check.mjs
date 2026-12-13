// 写真読み取り（functions/ocr.js）の確かめ: パーは必ず読む。ヤードは読めたときだけ。結果を JSON で1行出す（tests/run.py から呼ぶ）
import { pathToFileURL } from "node:url"; import { dirname, join } from "node:path"; import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const o = await import(pathToFileURL(join(ROOT, "functions", "ocr.js")).href);
const mk = (full, pars) => ({ async run(model, opt) { const t = opt.messages[0].content[0].text; return { response: t.includes("ONLY the printed PAR") ? pars(model) : full(model) }; } });
const post = async (AI) => (await o.onRequestPost({ request: new Request("http://x/ocr", { method: "POST", body: JSON.stringify({ image: "data:image/png;base64,AAAA" }) }), env: { AI } })).json();
const P = [4, 5, 3, 4, 4, 3, 4, 5, 4, 4, 3, 5, 4, 4, 4, 5, 3, 4], out = {};
// 答えが途中で切れた（本コースのカードで数字が多すぎる）→ パーだけを読み直す。2つのAIで割れても、印刷の合計と合う方を使う
let j = await post(mk(() => '{"yard_columns":["A"],"holes":[{"hole":1,"par":4,"yar', (m) => JSON.stringify({ pars: m.includes("llama") ? P.map((v, i) => (i === 2 ? 4 : v)) : P, out: 36, in: 36, total: 72 })));
out.broken = j.ok && j.result.yardsSkipped === true && j.result.cols.length === 0 && j.result.holes.map((h) => h.par).join("") === P.join("");
// ヤードが8列 → ヤードを捨てて、パーだけ
j = await post(mk(() => JSON.stringify({ yard_columns: ["a", "b", "c", "d", "e", "f", "g", "h"], holes: P.map((p, i) => ({ hole: i + 1, par: p, yards: [300, 300, 300, 300, 300, 300, 300, 300] })), totals: { par: 72, yards: [] } }), () => "x"));
out.many = j.ok && j.result.yardsSkipped === true && j.result.cols.length === 0 && j.result.holes.length === 18 && j.result.holes.every((h) => h.yards.length === 0);
// ふつうのカード（2列）→ 今までどおりヤードも入る
j = await post(mk(() => JSON.stringify({ yard_columns: ["L", "R"], holes: [3, 3, 3].map((p, i) => ({ hole: i + 1, par: p, yards: [100, 90] })), totals: { par: 9, yards: [300, 270] } }), () => "x"));
out.normal = j.ok && j.result.yardsSkipped === false && j.result.cols.join() === "L,R" && j.result.holes[0].yards.join() === "100,90";
// 何も読めない → エラー
j = await post(mk(() => "nope", () => "nope"));
out.none = j.ok === false && j.error === "unreadable";
console.log(JSON.stringify(out));
