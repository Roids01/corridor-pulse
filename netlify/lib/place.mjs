// What's at a point in Chelsea: the ward and precinct (statewide Wards and Precincts 2022 layer) and the FEMA flood
// zone (National Flood Hazard Layer). Both are public map services queried by point.
export const WARD_URL = "https://services.arcgis.com/2gdL2gxYNFY2TOUb/ArcGIS/rest/services/Social_Investigation_Map_WFL1/FeatureServer/3/query";
export const FEMA_URL = "https://hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer/28/query";
const pt = (lat, lon) => `geometry=${lon},${lat}&geometryType=esriGeometryPoint&inSR=4326&spatialRel=esriSpatialRelIntersects&returnGeometry=false&f=json`;
export const wardQuery = (lat, lon) => `${WARD_URL}?${pt(lat, lon)}&outFields=TOWN,WARD,PRECINCT,WP_NAME`;
export const floodQuery = (lat, lon) => `${FEMA_URL}?${pt(lat, lon)}&outFields=FLD_ZONE,ZONE_SUBTY,SFHA_TF,STATIC_BFE`;
export function parseWard(j) { const a = (((j && j.features) || [])[0] || {}).attributes; return a ? { town: String(a.TOWN || "").trim(), ward: String(a.WARD || "").replace(/^0+/, "") || null, precinct: String(a.PRECINCT || "").replace(/^0+/, "") || null, label: a.WP_NAME || null } : null; }
// what a flood zone means, in plain words
export function parseFlood(j) {
  const F = ((j && j.features) || []).map((f) => f.attributes || {}); if (!F.length) return { zone: null, risk: "unknown" };
  const rank = (a) => (/^V/.test(a.FLD_ZONE) ? 4 : a.SFHA_TF === "T" || /^A/.test(a.FLD_ZONE) ? 3 : /0\.2 PCT/i.test(a.ZONE_SUBTY || "") ? 2 : 1);
  const a = F.sort((x, y) => rank(y) - rank(x))[0], r = rank(a);
  return { zone: a.FLD_ZONE, sub: a.ZONE_SUBTY || null, bfe: a.STATIC_BFE > 0 ? a.STATIC_BFE : null, risk: r >= 3 ? "high" : r === 2 ? "moderate" : "minimal",
    text: r === 4 ? "Coastal high-hazard area (waves on top of a 1%-a-year flood)" : r === 3 ? "Special flood hazard area: at least a 1% chance of flooding each year (the “100-year” floodplain)" : r === 2 ? "Moderate risk: between a 1% and 0.2% chance each year (the “500-year” floodplain)" : "Minimal flood risk on FEMA's map (it doesn't show flooding from heavy rain or future sea level)" };
}
export const near = (a, b) => { const R = 6371e3, t = Math.PI / 180, dLat = (b[0] - a[0]) * t, dLon = (b[1] - a[1]) * t; const x = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * t) * Math.cos(b[0] * t) * Math.sin(dLon / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
