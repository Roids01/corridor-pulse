// Serves "What changed" at /api/changes: the last week of notable changes from every collector, newest first.
import { getStore } from "@netlify/blobs";
import { json } from "../lib/cors.mjs";
import { mergeChanges } from "../lib/changes.mjs";

export default async (req) => {
  const store = getStore("pulse");
  const lists = await Promise.all(["changes-pulse", "changes-shipping", "changes-local", "changes-world", "changes-civic", "changes-home", "changes-harbor"].map((k) => store.get(k, { type: "json" })));
  return json(req, { changes: mergeChanges(...lists) }, 300);
};

export const config = { path: "/api/changes" };
