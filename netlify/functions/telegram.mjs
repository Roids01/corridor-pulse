// /api/telegram: the Telegram bot's webhook. See netlify/lib/telegram.mjs for setup.
import { getStore } from "@netlify/blobs";
import { commandOf, answer, sendTelegram } from "../lib/telegram.mjs";
import { mergeChanges } from "../lib/changes.mjs";

export default async (req) => {
  const env = process.env;
  if (req.method !== "POST" || !env.TELEGRAM_BOT_TOKEN) return new Response("ok");
  if (!env.TELEGRAM_SECRET || req.headers.get("x-telegram-bot-api-secret-token") !== env.TELEGRAM_SECRET) return new Response("Not allowed", { status: 401 });
  let u = null; try { u = JSON.parse(await req.text()); } catch (e) { return new Response("ok"); }
  const msg = u && (u.message || u.edited_message); if (!msg || !msg.chat) return new Response("ok");
  const chat = String(msg.chat.id);
  if (!env.TELEGRAM_CHAT_ID) { await sendTelegram(fetch, env, chat, `Your chat id is ${chat}. Add it in Netlify as TELEGRAM_CHAT_ID and redeploy; then I'll answer.`); return new Response("ok"); }
  if (chat !== String(env.TELEGRAM_CHAT_ID)) return new Response("ok"); // only you
  const cmd = commandOf(msg.text);
  const store = getStore("pulse");
  const need = { brief: ["brief"], commute: ["home", "latest"], tide: ["local"], weather: ["home", "latest"], ships: ["harbor"], grid: ["home"], snow: ["home"], garden: ["home"], world: ["world"], changes: ["changes-pulse", "changes-shipping", "changes-local", "changes-world", "changes-civic", "changes-home", "changes-harbor"], help: [] }[cmd] || [];
  const vals = await Promise.all(need.map((k) => store.get(k, { type: "json" })));
  const D = {}; need.forEach((k, i) => { D[k] = vals[i]; });
  if (cmd === "changes") D.changes = mergeChanges(...vals);
  await sendTelegram(fetch, env, chat, answer(cmd, D));
  return new Response("ok");
};

export const config = { path: "/api/telegram" };
