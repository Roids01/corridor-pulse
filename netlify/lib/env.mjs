// Chelsea's regulated facilities from EPA ECHO (Enforcement and Compliance History Online): who is inspected, who is
// out of compliance, enforcement and penalties. Public, no key; two calls (a query, then its rows).
export const ECHO = "https://echodata.epa.gov/echo/echo_rest_services";
const pick = (o, ...ks) => { for (const k of ks) for (const key of Object.keys(o)) if (key.toLowerCase() === k.toLowerCase() && o[key] != null && o[key] !== "") return o[key]; return null; };
export function parseEchoRows(j) {
  const R = (j && j.Results && (j.Results.Facilities || j.Results.facilities)) || [];
  return R.map((f) => {
    const lat = +pick(f, "FacLat", "Lat83"), lon = +pick(f, "FacLong", "Long83");
    return { id: String(pick(f, "RegistryID", "RegistryId", "FacRegistryID") || pick(f, "FacName")), name: String(pick(f, "FacName") || "").trim(), street: String(pick(f, "FacStreet") || "").trim(), lat: lat || null, lon: lon || null,
      status: String(pick(f, "FacComplianceStatus") || "").trim(), snc: /^(y|yes|true|s)/i.test(String(pick(f, "FacSNCFlg") || "")), qtrsNC: +pick(f, "FacQtrsWithNC") || 0,
      inspections: +pick(f, "FacInspectionCount") || 0, lastInspection: pick(f, "FacDateLastInspection"), actions: +pick(f, "FacFormalActionCount") || 0, penalties: +String(pick(f, "FacTotalPenalties") || "0").replace(/[$,]/g, "") || 0,
      air: /y/i.test(String(pick(f, "AIRFlag") || "")), water: /y/i.test(String(pick(f, "NPDESFlag") || "")), waste: /y/i.test(String(pick(f, "RCRAFlag") || "")) };
  }).filter((f) => f.name);
}
// the ones worth a look first: current serious violations, then most quarters out of compliance, then penalties
export const rankFacilities = (L) => L.slice().sort((a, b) => (b.snc - a.snc) || (b.qtrsNC - a.qtrsNC) || (b.penalties - a.penalties) || (b.inspections - a.inspections));
export async function collectEnv(fetchFn, prev = null, now = Date.now()) {
  const errors = [];
  try {
    const q = await fetchFn(`${ECHO}.get_facilities?output=JSON&p_city=Chelsea&p_st=MA&responseset=500`, { signal: AbortSignal.timeout(15000) }); if (!q.ok) throw new Error("query HTTP " + q.status);
    const qj = await q.json(), qid = qj && qj.Results && (qj.Results.QueryID || qj.Results.QueryId); if (!qid) throw new Error("no query id");
    const r = await fetchFn(`${ECHO}.get_qid?output=JSON&qid=${qid}&pageno=1&responseset=500`, { signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error("rows HTTP " + r.status);
    const fac = rankFacilities(parseEchoRows(await r.json()));
    return { t: new Date(now).toISOString(), facilities: fac.slice(0, 150), count: fac.length, violating: fac.filter((f) => f.snc || f.qtrsNC > 0).length, errors };
  } catch (e) { errors.push("echo: " + e.message); return { ...(prev || {}), t: (prev && prev.t) || null, errors }; }
}
