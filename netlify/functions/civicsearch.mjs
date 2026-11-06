// /api/civicsearch?q=word,another: lines on the watched Chelsea city pages that mention your own words.
import { getStore } from "@netlify/blobs";
import { json } from "../lib/cors.mjs";
import { searchTexts } from "../lib/civic.mjs";

export default async (req) => {
  const q = (new URL(req.url).searchParams.get("q") || "").slice(0, 300).split(",");
  const T = await getStore("pulse").get("civic-text", { type: "json" });
  return json(req, { t: T ? T.t : null, hits: T ? searchTexts(T.pages, q) : [] }, 600);
};

export const config = { path: "/api/civicsearch" };
