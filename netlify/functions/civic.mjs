// Serves Chelsea civic data at /api/civic.
import { getStore } from "@netlify/blobs";
import { json } from "../lib/cors.mjs";

export default async (req) => {
  const c = await getStore("pulse").get("civic", { type: "json" });
  if (!c) return json(req, { civic: null }, 300);
  const { zSeen, mSeen, agendaSum, ...civic } = c;
  return json(req, { civic }, 300);
};

export const config = { path: "/api/civic" };
