// Chelsea's public meetings as a calendar feed (iCalendar), for subscribing from a phone or computer calendar.
import { createHash } from "node:crypto";
const esc = (s) => String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const fold = (l) => { const out = []; let s = l; while (s.length > 74) { out.push(s.slice(0, 74)); s = " " + s.slice(74); } out.push(s); return out.join("\r\n"); };
const utc = (ms) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const nyDate = (ms) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(ms)).replace(/-/g, "");
export function toICS(civic, site, now = Date.now()) {
  const M = (civic && civic.meetings) || [], A = (civic && civic.agendas) || [], L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Corridor Pulse//Chelsea meetings//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:Chelsea public meetings", "X-WR-TIMEZONE:America/New_York", "REFRESH-INTERVAL;VALUE=DURATION:PT6H", "X-PUBLISHED-TTL:PT6H"];
  for (const m of M.filter((m) => m.t > now - 2 * 864e5).slice(0, 60)) {
    const day = nyDate(m.t), ag = A.find((a) => a.d && a.d.replace(/-/g, "") === day && a.sum && a.sum.en && a.sum.en.length);
    const desc = (ag ? "On the agenda:\n- " + ag.sum.en.slice(0, 6).join("\n- ") + "\n\nAgenda: " + ag.url + "\n" : "") + "City page: " + (m.source || "") + "\nChelsea Civic: " + site + "/civic.html";
    L.push("BEGIN:VEVENT", "UID:" + createHash("sha1").update(m.title + day).digest("hex").slice(0, 20) + "@corridor-pulse", "DTSTAMP:" + utc(now),
      ...(m.timed ? ["DTSTART:" + utc(m.t), "DTEND:" + utc(m.t + 2 * 36e5)] : ["DTSTART;VALUE=DATE:" + day]),
      "SUMMARY:" + esc(m.title), "DESCRIPTION:" + esc(desc), "LOCATION:" + esc(/council/i.test(m.title) ? "Chelsea City Hall, 500 Broadway, Chelsea, MA" : "Chelsea, MA"), "URL:" + (ag ? ag.url : m.source || site + "/civic.html"), "END:VEVENT");
  }
  L.push("END:VCALENDAR");
  return L.map(fold).join("\r\n") + "\r\n";
}
