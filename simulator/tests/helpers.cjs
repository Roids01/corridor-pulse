// Loads the simulation scripts in Node the same way the page does (as one shared scope).
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const SRC = path.join(__dirname, "..", "src");
const FILES = ["data/greater-boston.js", "data/massachusetts.js", "data/colleges.js", "data/routes.js", "data/hospitals.js", "model.js", "data/ma-gov.js", "govern.js", "civic.js", "council.js", "c311.js", "story.js", "chelsea.js", "ideology.js", "factions.js", "state.js", "data/ma-finance.js", "data/ma-districts.js", "house.js", "legis.js", "politics.js", "stories2.js", "term2.js", "school.js", "boston.js", "neighbors.js", "cycle.js", "ledger.js", "legis2.js", "tools2.js", "staff.js", "govstaff.js", "voices.js", "arcs.js", "ada.js", "ada2.js", "links.js", "school2.js", "sources.js", "civic2.js", "forecast.js", "ledger2.js", "twinplan.js", "rolecharts.js", "data/corridor.js", "data/history.js"];

// edit (optional) rewrites a file's source before loading, so a test can compare against an older version of a block
function load(edit) {
  const ctx = { console, Math, JSON, Object, Array, Set, Map, Float64Array, Number, String, isFinite, Infinity, NaN, process: undefined };
  vm.createContext(ctx);
  const read = (f) => { const s = fs.readFileSync(path.join(SRC, f), "utf8"); return edit ? edit(f, s) : s; };
  const code = FILES.map(read).join("\n") +
    "\n;({twinPlan,twinResult,twinSays,cutToFit,townBudgetM,earmarkLand,hallEpilogue,staffFates,adaMonth,adaHTML,adaGovMonth,adaGovHTML,SC_LINKS,effDone,sc2HTML,SC_STAFF,srcHTML,hallDigest,digestHTML,spokenHTML,councilVotes,shocksRunning,repHH,pipelineHTML,wcHTML,wcMonth,bdYear,fcStart,fcTick,fcMemo,fcGrade,fcVals,FC_MODES,casePulse,govPulse,scPulse,repHelp,xChoose,GSTAFF_SCENES,RSTAFF_SCENES,repStaffBonus,staffChoose,STAFF_SCENES,GACTS,gactAvail,LM,ldSchedule,hallMoodUnits,govMoodUnits,schoolMoodUnits,repMoodUnits,ledgerMonth,ledgerFinal,ldCtx,hiddenNumbers,deserialize,cRoll,councilOn,cAgenda,presOf,c311Act,T311,RULES311,c311Month,c311Rule,crews311,gap311,c311Feel,roleTrack,RC_SPECS,BOSTON_ERA,BOS_SCENES,BOS_SHARES,bostonSetup,bostonEpilogue,bosElectShift,SECTORS,newModel,step,applyShock,applyLive,crowding,transitGraph,dijkstraPrev,travelTimes,DEFAULTS,serialize,deserialize,cloneModel,commute,histApply,histUnemp,histInfl,HIST_MONTHS,GB_ZONES,MA_ZONES,CORRIDOR,MA_GOV,hallStart,hallSubmit,hallBase,hallProject,hallWhip,hallAsk,govDescribe,hallSummary,hallAuto,moodParts,civicStart,hallDeals,acceptDeal,eventChoose,termReport,EVENTS,CHELSEA_HISTORY,ERAS,eraStart,sceneChoose,hallStyle,eraGoals,govStart,govBase,govProject,legislate,govSign,govFile,gov9C,govMoneyFx,govCoverShortfall,govEventChoose,govSceneChoose,BILLS,GEVENTS,ST_SPEND,MA_DISTRICTS,MA_FIN,MA_VOTES,MA_LEVY,MA_CS,hallEpilogue,termContinue,firmLabel,EFFS,hallPlans,hallGapStory,IDEOS,IDEO_SCENES,platformCard,ideoEpilogue,FACTIONS,facSignals,facStatus,FAC_SCENES,effAvail,pcCost,SC_LINES,SC_SCENES,SC_IDEOS,committeeStart,schoolMonth,scSubmit,scProject,scBase,scWhip,scAsk,scPick,scReport,schoolScene,scEpilogue,T2_CITY,T2_REP,T2_GOV,term2Epilogue,polRepProjection,polRepWhy,S2_CITY,S2_REP,S2_GOV,stories2Epilogue,LEAD_POS,BILL_FAC,MA_SHARES,polRepGoals,polGovGoals,polRepReport,polGovReport,repReport,govReport,districtView,repPickVote,PARTY_REP,PARTY_GOV,polPickRep,polPickGov,repSceneChoose,govSceneChoose,DEPTS,LEGIS_SCENES,legisEpilogue,sigOdds,SCENES,cityPulse,chelseaMonth,onlineFeed,chelseaEpilogue,CHELSEA_SCENES,PROMISES,govEpilogue,GSCENES,govSceneChoose,RSCENES,repSceneChoose,repEpilogue,repStart,repSpeaker,repCommittee,repBudget,repAmendOptions,repVote,repFile,repHelp,repReport,districtView})";
  return vm.runInContext(code, ctx, { filename: "simulation-bundle.js" });
}
const S = load();
const zoneOpts = (Z, extra) => {
  const tot = Z.reduce((a, z) => a + z.hh, 0);
  return Object.assign({ zones: Z, median: Z.reduce((a, z) => a + z.median * z.hh, 0) / tot }, extra);
};
const PLACES = {
  simple: () => ({ sigma: 0.45 }),
  corridor: () => zoneOpts(S.CORRIDOR, { sigma: 0.25, mwRef: 81777, nh: 3600 }),
  gb: () => zoneOpts(S.GB_ZONES, { sigma: 0.3, mwRef: 74500, nh: 4000, net: "gb", renterSkew: true }),
  ma: () => zoneOpts(S.MA_ZONES, { sigma: 0.32, mwRef: 76200, nh: 6000, net: "ma", renterSkew: true })
};
function run(place, { seed = 1, months = 120, P = {}, each } = {}) {
  const pol = Object.assign({}, S.DEFAULTS, P);
  const M = S.newModel(Object.assign({ seed }, PLACES[place]()));
  for (let t = 0; t < months; t++) { if (each) each(M, t, pol); S.step(M, pol); }
  return M;
}
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
module.exports = { S, run, PLACES, mean, load };
