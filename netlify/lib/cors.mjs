// The game site and its subdomains (live.athousandhouseholds.com) may read the APIs from the browser.
export const GAME_ORIGINS = /^https:\/\/([a-z0-9-]+\.)?athousandhouseholds\.(com|org)$/;
export const cors = (req) => { const o = (req && req.headers && req.headers.get("origin")) || ""; return GAME_ORIGINS.test(o) ? { "Access-Control-Allow-Origin": o, Vary: "Origin" } : {}; };
// Answers are also kept in Netlify's shared (durable) cache for the same time, so many visitors, open tabs and
// wall screens polling the same address run the function once per period instead of once per request. Function
// run time is what Netlify credits pay for. Query strings stay part of the cache key; the Origin header too,
// so the game site's CORS answer is cached apart from the dashboard's.
export const cdnCache = (maxAge) => (maxAge > 0 ? { "Netlify-CDN-Cache-Control": `public, durable, s-maxage=${maxAge}, stale-while-revalidate=${Math.max(30, maxAge)}`, "Netlify-Vary": "header=Origin" } : {});
export const json = (req, body, maxAge = 120) => new Response(JSON.stringify(body), { headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=" + maxAge, ...cdnCache(maxAge), ...cors(req) } });
