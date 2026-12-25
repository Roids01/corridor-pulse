// Screen checks: open the built page in a real browser, start every role, and make sure nothing breaks.
// Run with `npm run test:screens` (needs Playwright and its Chromium). Builds the page first.
const { test } = require("node:test");
const assert = require("node:assert");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { chromium } = require("playwright");

const SIM = path.join(__dirname, "..");
execFileSync("node", ["build.mjs", "--standalone"], { cwd: SIM, stdio: "ignore" });
const URL = "file://" + path.join(SIM, "dist", "a-thousand-households.html");
const SIZES = [["phone", 390, 844], ["desktop", 1280, 800]];

async function open(browser, w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(URL);
  await page.waitForTimeout(1500);
  return { ctx, page, errors };
}
// nothing on the page should be wider than the screen
async function noSideScroll(page, where) {
  const r = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  assert.ok(r.sw <= r.cw + 1, `${where}: the page is ${r.sw}px wide on a ${r.cw}px screen`);
}
async function closeHowto(page) { const b = await page.$("[data-ht-close]"); if (b) await b.click(); }
// play until the office has something waiting, clearing anything else
async function playUntil(page, kinds, tries = 40) {
  for (let i = 0; i < tries; i++) {
    const k = await page.evaluate(() => { const M = __eco.A.M, X = M.school || M.hall || (M.gov2 && !M.gov2.ai ? M.gov2 : null) || M.rep; return X && X.pending && X.pending.kind; });
    if (k && kinds.includes(k)) break;
    await page.evaluate(() => { const M = __eco.A.M, X = M.school || M.hall || (M.gov2 && !M.gov2.ai ? M.gov2 : null) || M.rep; if (X && X.pending) X.pending = null; const b = document.getElementById("b-play"); if (b.textContent === "Play") b.click(); });
    await page.waitForTimeout(500);
  }
  await page.evaluate(() => { const b = document.getElementById("b-play"); if (b.textContent !== "Play") b.click(); });
}

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });

for (const [name, w, h] of SIZES) {
  test(`${name}: the main page, how to play, and feedback`, async () => {
    const { ctx, page, errors } = await open(browser, w, h);
    assert.ok(await page.$("#ht-sheet"), "how to play opens on a first visit");
    await page.click("[data-ht-go='1']"); await page.click("[data-ht-go='2']"); await page.click("[data-ht-go='3']"); await page.click(".ht-card .primary");
    assert.ok(!(await page.$("#ht-sheet")), "and closes");
    assert.ok(await page.$(".lobby-feature"), "the Start here card is there");
    assert.equal(await page.$$eval(".lobby-tile", (t) => t.length), 5, "five other jobs");
    await noSideScroll(page, "main page");
    await page.click(".lobby-about>summary"); await page.click(".lobby-foot [data-fb-open]"); assert.ok(await page.$("#fb-sheet"), "feedback opens");
    await page.click("[data-fb-close]"); assert.ok(!(await page.$("#fb-sheet")), "feedback closes");
    assert.deepEqual(errors, []); await ctx.close();
  });

  test(`${name}: Chelsea today, from the Start here card to a decision`, async () => {
    const { ctx, page, errors } = await open(browser, w, h);
    await closeHowto(page); await page.click(".lobby-feature"); await page.waitForSelector("[data-ideo]", { timeout: 90000 }); await page.waitForTimeout(400); // the start runs a month at a time behind a progress bar
    assert.ok(await page.$("[data-ideo]"), "the opening asks how you want to govern");
    await noSideScroll(page, "Chelsea opening");
    await page.click("[data-ideo='ind']"); await playUntil(page, ["scene", "event"]);
    const n = await page.$$eval("#hall-card .hall-choices button", (b) => b.length);
    assert.ok(n >= 2, "a decision with at least two choices");
    await noSideScroll(page, "Chelsea decision");
    await page.click("#hall-card .hall-choices button"); await page.waitForTimeout(300);
    assert.ok(await page.$("#hall-card .street [data-street-hh]"), "the street shows the city's households");
    await page.evaluate(() => document.querySelector("#hall-card .street [data-street-hh]").dispatchEvent(new MouseEvent("click", { bubbles: true }))); await page.waitForTimeout(200);
    assert.ok(await page.$("#hall-card .street-hh"), "tapping a window says who lives there");
    await page.click("#hall-card [data-hall-tab='council']"); await page.waitForTimeout(200);
    assert.ok(await page.$("#hall-card .mood .mt"), "the districts' mood map");
    await page.click("#hall-card [data-hall-tab='now']"); await page.waitForTimeout(200);
    for (let i = 0; i < 2; i++) await page.evaluate(() => { const M = __eco.A.M; M.hall.pending = null; __eco.step(); });
    await page.evaluate(() => { __eco.A.M.hall.pending = null; __eco.sel("chelsea"); }); await page.waitForTimeout(300);
    assert.ok(await page.$("#hall-card .ld-front"), "the Ledger's front page is on the desk");
    await page.evaluate(() => document.querySelector("[data-ledger-open]").click()); await page.waitForTimeout(300);
    assert.ok(await page.$("#ledger-sheet .ld-lead h3"), "the full paper opens");
    await noSideScroll(page, "the Ledger");
    await page.click("[data-ledger-close]"); assert.ok(!(await page.$("#ledger-sheet")), "and closes");
    // the map tells the story: Chelsea's districts, this month, the followed households, a replay and before-and-after
    for (let i = 0; i < 3; i++) await page.evaluate(() => { __eco.A.M.hall.pending = null; __eco.step(); });
    await page.evaluate(() => document.getElementById("mapcard").scrollIntoView()); await page.waitForTimeout(800);
    assert.ok(await page.$("#mapstory:not([hidden]) [data-ms='feel']"), "the map shows how Chelsea feels");
    assert.ok(await page.$("#mapstory .ms-ev h4"), "this month on the map");
    await page.evaluate(() => document.querySelector("#mapstory [data-ms='replay']").click()); await page.waitForTimeout(1200);
    assert.ok(await page.$("#mapstory [data-ms-scrub]"), "the replay plays");
    await page.evaluate(() => document.querySelector("#mapstory [data-ms='close']").click()); await page.waitForTimeout(200);
    await page.evaluate(() => document.querySelector("#mapstory [data-ms='ba']").click()); await page.waitForTimeout(400);
    assert.ok(await page.$("#mapstory [data-ms-ba]"), "first month and now");
    await page.evaluate(() => document.querySelector("#mapstory [data-ms='close']").click());
    await noSideScroll(page, "the map story");
    assert.ok(await page.$("#hall-card .hb .hb-want"), "each councillor says what they want for their district");
    await noSideScroll(page, "Council tab");
    assert.deepEqual(errors, []); await ctx.close();
  });

  test(`${name}: Boston, the School Committee and the Legislature start`, async () => {
    const { ctx, page, errors } = await open(browser, w, h);
    await closeHowto(page);
    await page.click(".lobby-tile[data-go='boston']"); await page.waitForFunction(() => __eco.A.M.hall && __eco.A.M.hall.era === "boston", null, { timeout: 90000 }).catch(() => {}); await page.waitForTimeout(500);
    assert.ok(await page.evaluate(() => __eco.A.M.hall && __eco.A.M.hall.era === "boston"), "Boston starts");
    await noSideScroll(page, "Boston");
    await page.evaluate(()=>window.scrollTo(0,0)); await page.waitForTimeout(300); if(await page.isVisible("[data-ob-more]"))await page.click("[data-ob-more]"); await page.click("[data-ob-change]"); await page.waitForTimeout(400);
    await page.click(".lobby-tile[data-go='school']"); await page.waitForFunction(() => !!__eco.A.M.school, null, { timeout: 90000 }).catch(() => {}); await page.waitForTimeout(500);
    assert.ok(await page.evaluate(() => !!__eco.A.M.school), "the School Committee starts");
    assert.ok(await page.$("#hall-card .street"), "a Chelsea street for the School Committee too");
    await noSideScroll(page, "School Committee");
    await page.evaluate(()=>window.scrollTo(0,0)); await page.waitForTimeout(300); if(await page.isVisible("[data-ob-more]"))await page.click("[data-ob-more]"); await page.click("[data-ob-change]"); await page.waitForTimeout(400);
    await page.click(".lobby-tile[data-mode='rep']"); await page.waitForTimeout(1500);
    assert.ok(await page.evaluate(() => !document.getElementById("rep-card").hidden), "the Legislature card opens");
    await noSideScroll(page, "Legislature");
    assert.deepEqual(errors, []); await ctx.close();
  });

  test(`${name}: the Governor starts statewide`, { timeout: 180000 }, async () => {
    const { ctx, page, errors } = await open(browser, w, h);
    await closeHowto(page); await page.click(".lobby-tile[data-mode='gov']");
    await page.waitForFunction(() => __eco.A.M.gov2 && !__eco.A.M.gov2.ai, null, { timeout: 120000 });
    await page.waitForTimeout(1000);
    assert.ok(await page.$("[data-gov-party]"), "the opening asks for a party");
    assert.ok(await page.$("#gov-card .street"), "a street in Suffolk County");
    await page.click("#gov-card [data-gov-tab='people']"); await page.waitForTimeout(200);
    assert.equal(await page.$$eval("#gov-card .mood .mt", (t) => t.length), 14, "all fourteen counties");
    await noSideScroll(page, "Governor");
    assert.deepEqual(errors, []); await ctx.close();
  });

  test(`${name}: the economist's screen, challenges and Why?`, async () => {
    const { ctx, page, errors } = await open(browser, w, h);
    await closeHowto(page); await page.click(".lobby-tile[data-mode='explore']"); await page.waitForTimeout(3500);
    assert.ok(await page.$("[data-chal]"), "challenges are listed");
    await page.click("[data-free-play]"); await page.waitForTimeout(6000);
    await page.evaluate(() => { const b = document.getElementById("b-play"); if (b.textContent !== "Play") b.click(); });
    await page.evaluate(() => document.querySelector("[data-ewhy='unemp']").click()); await page.waitForTimeout(300);
    assert.ok(await page.$("#econ-why:not([hidden])"), "Why? explains a chart");
    for (let i = 0; i < 3; i++) await page.evaluate(() => __eco.step()); await page.waitForTimeout(400);
    assert.ok(await page.$("#real-card .ecr"), "the model next to real life");
    assert.ok(await page.$("#win-card h2"), "who wins and who loses");
    assert.ok(await page.$("#flow-card .ecm"), "where the money went");
    assert.ok((await page.$$("#etabs [data-etab]")).length >= 8, "views of the economy, one tab each");
    await page.evaluate(() => document.querySelector("[data-etab='money']").click()); await page.waitForTimeout(200);
    assert.ok(await page.evaluate(() => getComputedStyle(document.getElementById("charts")).display === "none" && getComputedStyle(document.getElementById("flow-card")).display !== "none"), "a tab shows its own cards and hides the rest");
    await page.evaluate(() => document.querySelector("[data-etab='all']").click()); await page.waitForTimeout(200);
    await page.evaluate(() => document.getElementById("b-compare").click()); await page.waitForTimeout(400);
    await page.evaluate(() => { __eco.step(); __eco.step(); }); await page.waitForTimeout(400);
    await page.evaluate(() => document.querySelector("[data-ec-diff]").click()); await page.waitForTimeout(300);
    assert.ok(await page.$("#econmap [data-ec-dm]"), "where A and B differ, on the map");
    if (name === "phone") { await page.click("#pol-fab"); await page.waitForTimeout(400); assert.ok(await page.evaluate(() => document.body.classList.contains("policy-open")), "the policy sheet opens"); await page.click(".pol-close"); }
    await noSideScroll(page, "economist");
    assert.deepEqual(errors, []); await ctx.close();
  });
}

// City Hall's "Your streets" needs the twin's files next to the page, so this one runs from a small web server.
for (const [name, w, h] of SIZES) test(`${name}: City Hall opens the Chelsea Twin with your decisions on it`, async () => {
  const http = require("node:http"), fs = require("node:fs"), ROOT = path.join(SIM, "..", "game");
  const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2" };
  const server = http.createServer((q, r) => {
    let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (f.endsWith(path.sep)) f = path.join(f, "index.html");
    fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); r.end(b); });
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  const ctx = await browser.newContext({ viewport: { width: w, height: h } }), page = await ctx.newPage(), errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  try {
    await page.goto(`http://127.0.0.1:${server.address().port}/`); await page.waitForTimeout(1500);
    await closeHowto(page); await page.click(".lobby-feature"); await page.waitForSelector("[data-ideo]", { timeout: 90000 });
    await page.evaluate(() => { const M = __eco.A.M, H = M.hall; H.flags.lanes = "full"; H.opened = [{ t: 1, n: 300, aff: 0, u: 0 }]; H.pending = null; __eco.step(); __eco.sel("chelsea"); }); // sel() redraws the Desk
    await page.waitForSelector(".twin-card li"); assert.match(await page.textContent(".twin-card"), /Bus lanes on Washington.*300 new apartments on the waterfront/s);
    await page.click("[data-twin-open]");
    await page.frameLocator("#twin-sheet iframe").locator("#finding").waitFor({ timeout: 90000 });
    assert.match(await page.frameLocator("#twin-sheet iframe").locator("#finding").textContent(), /300 new homes/);
    await noSideScroll(page, "the twin"); await page.click("[data-twin-close]");
    assert.match(await page.textContent(".twin-res"), /minutes/, "the results are on the Desk");
    assert.ok(await page.isHidden("#twin-sheet")); assert.deepEqual(errors, []);
  } finally { await ctx.close(); server.close(); }
});
