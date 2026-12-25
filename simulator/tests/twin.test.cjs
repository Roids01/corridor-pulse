// City Hall's link to the Chelsea Twin (twinplan.js): decisions become a plan, and the copy of the twin in game/twin/ accepts it.
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs"), path = require("node:path");
const { S, PLACES } = require("./helpers.cjs");
const TWIN = path.join(__dirname, "..", "..", "game", "twin");

function chelsea(seed = 3) {
  const M = S.newModel(Object.assign({ seed }, PLACES.corridor())), z = M.zones.findIndex((x) => x.id === "chelsea");
  return { M, H: S.eraStart(M, z, "present", {}), z: M.zones[z] };
}

test("on the first day in office nothing has changed yet", () => {
  const { M, H } = chelsea(), p = S.twinPlan(M, H);
  assert.deepEqual([p.notes.length, p.lanes, p.lostLanes.length, p.stateLane, p.moreBuses, p.freeRoutes.length, p.newHomes.length], [0, null, 0, false, 0, 0, 0]);
  assert.ok(Math.abs(p.worn - 0.23) < 0.02, `streets due for repaving start near a quarter (${p.worn})`);
});

test("only Chelsea in the present day has a twin", () => {
  const { M, H } = chelsea();
  assert.equal(S.twinPlan(M, null), null);
  assert.equal(S.twinPlan(M, Object.assign({}, H, { id: "revere" })), null);
  assert.equal(S.twinPlan(M, Object.assign({}, H, { era: "1908" })), null);
});

test("bus decisions become lanes, trips and a free route", () => {
  const { M, H, z } = chelsea();
  H.flags.lanes = "rush"; z.busBoost = 0.95;
  let p = S.twinPlan(M, H);
  assert.deepEqual(JSON.parse(JSON.stringify(p.lanes)), { streets: ["Washington Avenue", "Everett Avenue"], hours: "rush" });
  assert.equal(p.moreBuses, 0, "0.95 stands for the lanes, not for more trips");
  H.flags.lanes2 = "removed"; H.lanes = false; z.busBoost = 0.75; z.stateLanes = true; H.effUsed = ["busfree"];
  p = S.twinPlan(M, H);
  assert.equal(p.lanes, null);
  assert.deepEqual([p.lostLanes[0], p.moreBuses, p.stateLane, p.freeRoutes[0]], ["Broadway", 0.33, true, "112"]);
  z.busBoost = 1.3;
  assert.equal(S.twinPlan(M, H).moreBuses, -0.23);
  H.q.works = 90; const good = S.twinPlan(M, H).worn; H.q.works = 20;
  assert.ok(good < S.twinPlan(M, H).worn, "better public works means fewer worn streets");
});

test("buildings you approve open at their own sites", () => {
  const { M, H, z } = chelsea();
  H.later.push({ t: M.t + 1, id: "units", n: 240, aff: 48 }, { t: M.t + 1, id: "units", n: 500 });
  const added = z.added || 0;
  for (let i = 0; i < 3; i++) { H.pending = null; S.step(M, S.DEFAULTS); }
  assert.equal(H.opened.length, 2, "both openings are recorded");
  const p = S.twinPlan(M, H), at = (k) => p.newHomes.find((x) => x.site === k);
  assert.deepEqual([at("waterfront").homes, at("waterfront").affordable, at("everett-ave").homes], [240, 48, 500]);
  assert.ok((z.added || 0) > added);
  assert.ok(p.notes.some((n) => /240 new apartments on the waterfront, 48 of them affordable/.test(n)));
});

test("the copy of the twin in game/twin takes every field of a plan", async () => {
  const { cleanPlan } = await import(path.join(TWIN, "src", "app", "cityplan.js"));
  const { sites } = JSON.parse(fs.readFileSync(path.join(TWIN, "config", "places.json"), "utf8"));
  const { M, H, z } = chelsea();
  H.flags.lanes = "full"; H.lanes = false; z.stateLanes = true; z.busBoost = 1.3; H.effUsed = ["busfree"];
  H.opened = [{ n: 300, aff: 0, u: 4 }, { n: 420, aff: 84, u: 6 }, { n: 90, aff: 9, u: 1 }]; z.added = (H.added00 || 0) + 11;
  const p = JSON.parse(JSON.stringify(S.twinPlan(M, H))); p.when = "Mar 2029";
  const { v, ...fields } = p;
  assert.equal(v, 1);
  assert.deepEqual(cleanPlan(p, sites), fields);
});

test("results from the twin are read as numbers, and anything else is dropped", () => {
  assert.equal(S.twinResult(null), null);
  assert.equal(S.twinResult({ transitMinutes: ["<b>", 2], transitTrips: [1, 2] }), null);
  const r = S.twinResult({ transitMinutes: [49.7, 48.9], transitTrips: [15301, 15760], passedUp: [27, 203], slower: 5, faster: 9, added: { people: 952 } });
  const said = S.twinSays(r).join(" ");
  assert.match(said, /48\.9 minutes, 0\.8 less than without your changes/);
  assert.match(said, /459 more trips/);
  assert.match(said, /952 people/);
  assert.match(said, /203 times a day/);
});
