// The game site and its subdomains (live.athousandhouseholds.com) may read the APIs from the browser.
export const GAME_ORIGINS = /^https:\/\/([a-z0-9-]+\.)?athousandhouseholds\.(com|org)$/;
export const cors = (req) => { const o = (req && req.headers && req.headers.get("origin")) || ""; return GAME_ORIGINS.test(o) ? { "Access-Control-Allow-Origin": o, Vary: "Origin" } : {}; };
export const json = (req, body, maxAge = 120) => new Response(JSON.stringify(body), { headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=" + maxAge, ...cors(req) } });
