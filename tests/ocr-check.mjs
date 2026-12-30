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
// AIが数字を作った（1つのAIだけが答え、合計とも合わない）→ ヤードは入れない。パーだけの読み直しも合計と合わず、見比べる相手もいない → 入れずに unsure
const G = [3, 4, 4, 4, 4, 3, 4, 4, 4, 4, 3, 4, 4, 4, 4, 4, 4, 4];
j = await post(mk((m) => (m.includes("llama") ? JSON.stringify({ yard_columns: ["MAIN", "REG", "SILVER", "LADY"], holes: G.map((p, i) => ({ hole: i + 1, par: p, yards: [178 + i, 161 + i, 148, 148] })), totals: { par: 72, yards: [6924, 6396, 5786, 5392] } }) : "broken"),
  (m) => (m.includes("llama") ? JSON.stringify({ pars: G, total: 72 }) : "broken")));
out.madeUp = j.ok === false && j.error === "unsure";
// 同じく数字を作られたが、パーだけの読み直しは合計（72）と合う → パーだけ入る（作られたヤードは入れない）
j = await post(mk((m) => (m.includes("llama") ? JSON.stringify({ yard_columns: ["MAIN", "REG", "SILVER", "LADY"], holes: G.map((p, i) => ({ hole: i + 1, par: p, yards: [178 + i, 161 + i, 148, 148] })), totals: { par: 72, yards: [6924, 6396, 5786, 5392] } }) : "broken"),
  (m) => JSON.stringify({ pars: m.includes("llama") ? G : P, out: 36, in: 36, total: 72 })));
out.madeUpPars = j.ok && j.result.yardsSkipped === true && j.result.cols.length === 0 && j.result.holes.map((h) => h.par).join("") === P.join("");
// 2つのAIがほぼ同じ答え（合計は読み違えた）→ ヤードも入る。割れた数字だけ空欄
const Y = [104, 98, 120, 87, 95, 110, 133, 76, 101], ans = (bad) => JSON.stringify({ yard_columns: ["1"], holes: Y.map((y, i) => ({ hole: i + 1, par: 3, yards: [bad && i === 4 ? 96 : y] })), totals: { par: 27, yards: [999] } });
j = await post(mk((m) => ans(m.includes("llama")), () => "x"));
out.agree = j.ok && j.result.yardsSkipped === false && j.result.holes[0].yards[0] === 104 && j.result.holes[4].yards[0] === null;
// 何も読めない → エラー
j = await post(mk(() => "nope", () => "nope"));
out.none = j.ok === false && j.error === "unreadable";
let calls=0;
const failWith = e => ({async run(){calls++;throw e;}});
j = await post(failWith(new Error("3036: daily free allocation")));
out.quota = j.error==="quota" && calls===2;
j = await post(failWith({code:3040}));
out.busy = j.error==="busy" && calls===4;
j = await post(failWith(new Error("timeout")));
out.outage = j.error==="unavailable" && calls===6;
j = await post({async run(){return {success:false,errors:[{code:3036}]};}});
out.returnedError = j.error==="quota";
j = await post(mk(()=>"broken",()=>{throw new Error("3036");}));
out.parQuota = j.error==="quota";
j = await post(mk(m=>{if(m.includes("llama"))throw new Error("timeout");return JSON.stringify({yard_columns:["1"],holes:Y.map((y,i)=>({hole:i+1,par:3,yards:[y]})),totals:{par:27,yards:[Y.reduce((a,b)=>a+b,0)]}});},()=>"broken"));
out.stillReads = j.ok && j.result.holes[3].yards[0]===87;
console.log(JSON.stringify(out));
