// Builds teach.html: the lessons from src/tryit.js as a printable page for teachers (simulator/ and game/).
import { readFileSync } from "node:fs";
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
export function lessons(srcDir) {
  const s = readFileSync(srcDir + "/tryit.js", "utf8"), a = s.indexOf("const LESSONS=") + 14, b = s.indexOf("const LES=");
  return new Function("return " + s.slice(a, b).trim().replace(/;$/, ""))();
}
export function teachPage(L, { site = false } = {}) {
  const POL = { rentcap: "Cap rent increases", counsel: "Eviction protections", vouchers: "More rental vouchers", minWage: "Minimum wage up by a third", childcare: "Affordable childcare", nursing: "Train more nurses", freeFares: "Fare-free transit", ubi: "Basic income (10% of the average wage)" };
  const cards = L.map((l, i) => `<article class="les" id="${l.k}">
  <div class="n">Lesson ${i + 1} · about 20 minutes</div>
  <h2>${esc(l.title)}</h2>
  <p class="pol"><b>Policy compared:</b> ${esc(POL[l.policy] || l.policy)}, Chelsea and Boston, ${l.years} years ahead.</p>
  <p><b>Prediction prompt.</b> ${esc(l.ask)}</p>
  <div class="cols"><div><h3>Look at</h3><ul>${l.watch.map((w) => `<li>${esc(w)}</li>`).join("")}</ul></div><div><h3>Discuss</h3><ol>${l.discuss.map((w) => `<li>${esc(w)}</li>`).join("")}</ol></div></div>
  <p class="go"><a class="btn" href="./#lesson=${l.k}" data-lesson="${l.k}">Open this lesson</a> <span class="link">Share: <code>${site ? "/simulator/" : "https://athousandhouseholds.com/"}#lesson=${l.k}</code></span></p>
</article>`).join("\n");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Lessons · A Thousand Households</title>
<meta name="description" content="Eight short classroom lessons with A Thousand Households: predict what a policy does to Chelsea, run it, and discuss.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif&family=IBM+Plex+Sans:wght@400;600&family=IBM+Plex+Mono:wght@400;600&display=swap">
<style>
:root{--bg:#f4ecdc;--surface:#fbf6ea;--ink:#2b2418;--muted:#6b604c;--line:#d9ccb2;--accent:#1f6b52}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#1f1c17;--surface:#29251e;--ink:#efe6d2;--muted:#b0a48b;--line:#4a4334;--accent:#5fb894}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 "IBM Plex Sans",system-ui,sans-serif}
main{max-width:920px;margin:0 auto;padding:28px 16px 64px}
h1{font:400 clamp(36px,6vw,56px)/1.05 "Instrument Serif",Georgia,serif;margin:8px 0 10px}
.k{font:600 12px "IBM Plex Mono",monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--accent)}
.lede{color:var(--muted);max-width:66ch}
.how{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:18px 0 26px;padding:0;list-style:none;counter-reset:h}
.how li{counter-increment:h;background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:12px}.how li::before{content:counter(h);display:block;font:400 28px "Instrument Serif",serif;color:var(--accent)}
.les{background:var(--surface);border:1px solid var(--line);border-left:4px solid var(--accent);border-radius:10px;padding:16px 18px;margin:0 0 16px;break-inside:avoid}
.les .n{font:600 11.5px "IBM Plex Mono",monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--muted)}
.les h2{font:400 28px/1.15 "Instrument Serif",serif;margin:4px 0 8px}.les h3{font-size:14px;letter-spacing:.06em;text-transform:uppercase;margin:6px 0 2px;color:var(--muted)}
.les .pol{font-size:14.5px;color:var(--muted)}.cols{display:grid;grid-template-columns:1fr 1fr;gap:18px}.cols ul,.cols ol{margin:4px 0;padding-left:20px}
.btn{display:inline-block;background:var(--accent);color:var(--surface);text-decoration:none;border-radius:6px;padding:7px 14px;font-weight:600}
.link{font-size:13px;color:var(--muted);margin-left:8px}code{font:12.5px "IBM Plex Mono",monospace}
.note{font-size:14px;color:var(--muted);max-width:70ch}
.cls{background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:16px 18px;margin:0 0 22px}.cls h2{font:400 28px/1.15 "Instrument Serif",serif;margin:4px 0 6px}
.btn.ghost{background:transparent;color:var(--accent);border:1px solid var(--accent)}button.btn{border:0;cursor:pointer;font:inherit;font-weight:600}
#cls-code{font:600 16px "IBM Plex Mono",monospace;width:8ch;text-transform:uppercase;padding:6px 8px;border:1px solid var(--line);border-radius:6px;background:var(--bg);color:var(--ink)}
.cls-or{font-size:14px;color:var(--muted);margin-left:8px}
.code{font:600 clamp(40px,9vw,72px)/1 "IBM Plex Mono",monospace;letter-spacing:.12em;color:var(--accent);margin:8px 0}
.join{font-size:15px}.join code{font-size:14px;background:var(--bg);padding:2px 6px;border-radius:4px}
.tal{display:grid;gap:10px;margin-top:12px}.tal .row{display:grid;grid-template-columns:minmax(0,220px) 1fr auto;gap:12px;align-items:center;font-size:14.5px}
.tal .bars{display:flex;height:24px;border-radius:5px;overflow:hidden;background:var(--bg);border:1px solid var(--line)}.tal .bars i{display:flex;align-items:center;justify-content:center;font:600 12px "IBM Plex Mono",monospace;color:#fff;min-width:0}
.tal .up{background:#b5432f}.tal .same{background:#8a7d63}.tal .down{background:#1f6b52}.tal .n{font-family:"IBM Plex Mono",monospace;font-size:13px;color:var(--muted)}
.tal .key{font-size:12.5px;color:var(--muted)}.cls-acts{margin-top:10px}
.rep{margin-top:12px;background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:12px 14px}.rep h3{font:400 24px "Instrument Serif",serif;margin:0}.rep table{width:100%;border-collapse:collapse;font-size:14px}.rep th,.rep td{text-align:left;border-bottom:1px solid var(--line);padding:6px 8px 6px 0;vertical-align:top}.rep th{font:600 11px "IBM Plex Mono",monospace;text-transform:uppercase;color:var(--muted)}
@media print{.cls h2,.cls>p,#cls-box,.tal,.key,.cls-acts,.les,.how,h1,.lede,.k,.top{display:none}.rep{border:0}}.tal a{color:var(--accent)}
@media (max-width:700px){.tal .row{grid-template-columns:1fr}}
.top a{color:var(--accent)}
@media (max-width:700px){.how{grid-template-columns:1fr 1fr}.cols{grid-template-columns:1fr}}
@media print{body{background:#fff;color:#000}.go,.top{display:none}.les{border-color:#999}}
</style>
</head>
<body>
<main>
<p class="top"><a href="./">← A Thousand Households</a>${site ? ' · <a href="/civic.html">Chelsea Civic</a>' : ""}</p>
<div class="k">For teachers and civic groups</div>
<h1>Lessons: what would this policy do to Chelsea?</h1>
<p class="lede">Eight short lessons built on a real question a city could face. Each one runs a model of Chelsea and Boston forward five years twice, without and with one policy, from the same households and the same luck, so the difference between the two futures is the policy itself.</p>
<ol class="how"><li><b>Ask.</b> Read the question aloud.</li><li><b>Predict.</b> Everyone commits: up, same or down.</li><li><b>Run.</b> About a minute on a laptop.</li><li><b>Discuss.</b> Where did the model surprise you?</li></ol>
<section class="cls" id="class">
  <div class="k">Run it with a class</div>
  <h2>Live predictions from the whole room</h2>
  <p>Start a class to get a six-letter code. Students open a lesson with the code (or type the link), make their prediction, and it appears here instantly: no names, no accounts, one vote per device. Codes last 14 days.</p>
  <div id="cls-box"><button class="btn" id="cls-start" type="button">Start a class</button> <span class="cls-or">or open one: <input id="cls-code" maxlength="6" placeholder="CODE" aria-label="Class code"> <button class="btn ghost" id="cls-open" type="button">Open</button></span></div>
  <div id="cls-live" hidden></div>
</section>
${cards}
<p class="note"><b>About the model.</b> A Thousand Households is an agent-based model: about a thousand households and the businesses they work for, with rents, wages, prices and public budgets that respond to each other. It shows the direction and rough size of an effect under its assumptions; it is not a forecast. A second run with different luck checks each result, and a ✓ means both runs agree. Students can print this page; nothing in the lessons needs an account.</p>
</main>
<script>
(() => {
  const API = /(^|\.)roidswarroom\.netlify\.app$|^localhost$|^local$/.test(location.hostname) ? "" : "https://roidswarroom.netlify.app";
  const L = ${JSON.stringify(L.map((l) => [l.k, l.title]))};
  const $ = (s) => document.querySelector(s), esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  let code = "", timer = null;
  const keyOf = (c) => { try { return localStorage.getItem("ath-class-key-" + c) || ""; } catch (e) { return ""; } };
  const call = (o) => fetch(API + "/api/class" + (o ? "" : "?code=" + code), o ? { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(o) } : {}).then((r) => r.json());
  const base = location.origin + location.pathname.replace(/teach\.html$/, "");
  function draw(j) {
    if (!j || j.error) { $("#cls-live").hidden = false; $("#cls-live").innerHTML = '<p class="note">' + esc((j && j.error) || "Couldn't reach the class service.") + "</p>"; return; }
    const T = j.lessons || {}, teacher = !!keyOf(code);
    $("#cls-live").hidden = false;
    $("#cls-live").innerHTML = '<div class="code" aria-label="Class code">' + code + '</div><p class="join">Students open <code>' + esc(base.replace(/^https?:[/][/]/, "")) + "</code>, open a lesson, choose “In a class? Enter its code” and type this code, or follow a lesson link below. Expires " + new Date(j.expires).toLocaleDateString("en-US", { month: "long", day: "numeric" }) + '.</p><div class="tal">' +
      L.map(([k, t]) => { const x = T[k] || { up: 0, same: 0, down: 0, n: 0 }, w = (v) => (x.n ? (100 * v) / x.n : 0);
        return '<div class="row"><a href="./#lesson=' + k + "&class=" + code + '">' + esc(t) + '</a><div class="bars" role="img" aria-label="' + x.up + " up, " + x.same + " same, " + x.down + ' down">' + (x.n ? '<i class="up" style="width:' + w(x.up) + '%">' + (x.up || "") + '</i><i class="same" style="width:' + w(x.same) + '%">' + (x.same || "") + '</i><i class="down" style="width:' + w(x.down) + '%">' + (x.down || "") + "</i>" : "") + '</div><span class="n">' + x.n + (teacher && x.n ? ' · <a href="#" data-clear="' + k + '">reset</a>' : "") + "</span></div>"; }).join("") +
      '</div><div class="cls-acts"><button class="btn ghost" type="button" id="cls-report">Class report</button></div><div id="cls-rep"></div><p class="key"><span style="color:#b5432f">■</span> go up · <span style="color:#8a7d63">■</span> about the same · <span style="color:#1f6b52">■</span> go down. Updates every few seconds.</p>';
    for (const a of document.querySelectorAll(".go a[data-lesson]")) a.href = "./#lesson=" + a.dataset.lesson + "&class=" + code;
  }
  let last = null;
  const poll = () => call().then((j) => { last = j; draw(j); if (repOpen) report(); }).catch(() => draw(null));
  let repOpen = false;
  const DIR = { up: "go up", same: "stay about the same", down: "go down" };
  const top = (o) => (o && o.n ? ["up", "same", "down"].sort((a, b) => o[b] - o[a])[0] : null);
  function report() {
    const T = (last && last.lessons) || {}, rows = L.filter(([k]) => T[k] && T[k].n);
    const el = document.getElementById("cls-rep"); if (!el) return;
    if (!rows.length) { el.innerHTML = '<p class="note">No predictions yet.</p>'; return; }
    el.innerHTML = '<div class="rep"><h3>Class ' + code + ' · report</h3><p class="note">' + new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) + '</p><table><thead><tr><th>Lesson</th><th>Predictions</th><th>Class said</th><th>Model showed</th><th>Matched</th></tr></thead><tbody>' +
      rows.map(([k, t]) => { const x = T[k], m = x.model, said = top(x), saw = top(m);
        return "<tr><td>" + esc(t) + "</td><td>" + x.n + " (" + x.up + " up, " + x.same + " same, " + x.down + " down)</td><td>" + (said ? DIR[said] : "—") + "</td><td>" + (saw ? DIR[saw] + (m.n > 1 ? " (" + m[saw] + " of " + m.n + " runs)" : "") : "not run yet") + "</td><td>" + (m && m.n ? Math.round((100 * (x.matched || 0)) / x.n) + "%" : "—") + "</td></tr>"; }).join("") +
      '</tbody></table><p class="note">Matched: students whose prediction was what their own run of the model showed. The same comparison can differ a little from run to run; that spread is worth discussing too.</p><p><button class="btn ghost" type="button" id="rep-csv">Download (CSV)</button> <button class="btn ghost" type="button" onclick="print()">Print</button></p></div>';
    document.getElementById("rep-csv").onclick = () => { const c = (v) => (/[",\\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v));
      const csv = "\\ufefflesson,predictions,up,same,down,class_said,model_up,model_same,model_down,model_showed,matched\\r\\n" + rows.map(([k, t]) => { const x = T[k], m = x.model || { up: 0, same: 0, down: 0, n: 0 }; return [t, x.n, x.up, x.same, x.down, top(x) || "", m.up, m.same, m.down, top(m) || "", x.matched || 0].map(c).join(","); }).join("\\r\\n");
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = "class-" + code + "-report.csv"; a.click(); };
  }
  document.addEventListener("click", (e) => { if (e.target.id === "cls-report") { repOpen = !repOpen; if (repOpen) report(); else document.getElementById("cls-rep").innerHTML = ""; } });
  function open(c) { code = c; try { history.replaceState(null, "", "#class=" + c); } catch (e) {} poll(); clearInterval(timer); timer = setInterval(() => { if (!document.hidden) poll(); }, 4000); }
  $("#cls-start").addEventListener("click", () => call({ start: true }).then((j) => { if (j.code) { try { localStorage.setItem("ath-class-key-" + j.code, j.key); } catch (e) {} open(j.code); } else draw(j); }).catch(() => draw(null)));
  $("#cls-open").addEventListener("click", () => { const c = $("#cls-code").value.trim().toUpperCase(); if (/^[A-HJKMNP-Z2-9]{6}$/.test(c)) open(c); });
  document.addEventListener("click", (e) => { const a = e.target.closest("[data-clear]"); if (!a) return; e.preventDefault(); call({ code, key: keyOf(code), clear: a.dataset.clear }).then(draw); });
  const m = /#class=([A-Za-z0-9]{6})/.exec(location.hash); if (m) open(m[1].toUpperCase());
})();
</script>
</body>
</html>
`;
}
