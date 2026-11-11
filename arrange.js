/* Arrange this page: hide the panels you never look at and bring them back when you want them. The choice is kept
   in this browser with your other settings (so "Copy my settings code" carries it to another device), one list per
   page. Loaded before nav.js on My Pulse and Global Watch so hidden panels never flash and wall mode skips them.
   A link straight to a hidden panel (search, a #p-… address) shows it for that visit without changing the list. */
(function () {
  "use strict";
  const main = document.querySelector("main.grid"); if (!main) return;
  const page = /shipping/.test(location.pathname) ? "gw" : "home";
  const read = () => { try { const p = JSON.parse(localStorage.getItem("cp-prefs") || "{}"); return (p.hide && Array.isArray(p.hide[page]) ? p.hide[page] : []).filter((x) => typeof x === "string"); } catch (e) { return []; } };
  const panels = () => [...main.querySelectorAll(":scope > section.panel[id]")].filter((s) => s.querySelector(":scope > .ph h2"));
  let off = new Set(read()), peek = null;
  const apply = () => { for (const s of main.querySelectorAll(":scope > section.panel[id]")) s.classList.toggle("arr-off", off.has(s.id) && s.id !== peek); };
  // a link to a hidden panel still works
  const seek = () => { const id = decodeURIComponent(location.hash.slice(1)); peek = off.has(id) ? id : null; apply(); if (peek) { const el = document.getElementById(peek); if (el) el.scrollIntoView(); window.dispatchEvent(new Event("resize")); } };
  apply(); if (location.hash.length > 1) seek();
  window.addEventListener("hashchange", seek);

  document.addEventListener("DOMContentLoaded", () => {
    const ES = window.cpLang === "es", T = (en, es) => (ES ? es : en);
    const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const nameOf = (s) => { const h = s.querySelector(":scope > .ph h2"); return h ? [...h.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(" ").trim() || h.textContent.trim() : s.id; };
    const save = () => { const P = window.cpPrefs; if (!P) return; const p = P.get(); p.hide = Object.assign({}, p.hide, { [page]: [...off] }); if (!p.hide[page].length) delete p.hide[page]; P.set(p); };
    const bar = document.createElement("div"); bar.className = "arr-bar"; main.appendChild(bar);
    let editing = false;
    const draw = () => {
      // only panels that are on this page count: a list carried over from an older layout shouldn't leave a ghost
      const gone = panels().filter((s) => off.has(s.id));
      document.documentElement.classList.toggle("arranging", editing);
      for (const s of panels()) {
        let b = s.querySelector(":scope > .ph .arr-x");
        if (editing && !b) { b = document.createElement("button"); b.type = "button"; b.className = "arr-x"; b.dataset.arrHide = s.id; b.textContent = T("Hide", "Ocultar"); b.setAttribute("aria-label", T("Hide", "Ocultar") + ": " + nameOf(s)); s.querySelector(":scope > .ph").appendChild(b); }
        if (!editing && b) b.remove();
      }
      const chips = gone.map((s) => `<button type="button" class="arr-add" data-arr-show="${esc(s.id)}">+ ${esc(nameOf(s))}</button>`).join("");
      bar.innerHTML = editing
        ? `<span class="arr-t"><b>${T("Arranging this page.", "Organizando esta página.")}</b> ${T("Press Hide on any panel you don't use.", "Pulsa Ocultar en los paneles que no uses.")}${gone.length ? " " + T("Hidden now:", "Ocultos ahora:") : ""}</span>${chips}${gone.length > 1 ? `<button type="button" data-arr="all">${T("Show all", "Mostrar todos")}</button>` : ""}<button type="button" class="arr-done" data-arr="done">${T("Done", "Listo")}</button>`
        : `${gone.length ? `<span class="arr-t">${gone.length} ${T(gone.length === 1 ? "panel hidden by you" : "panels hidden by you", gone.length === 1 ? "panel oculto por ti" : "paneles ocultos por ti")}:</span>${chips}` : ""}<button type="button" data-arr="edit">${T("Arrange this page", "Organizar esta página")}</button>`;
    };
    const changed = () => { peek = null; apply(); save(); draw(); window.dispatchEvent(new Event("resize")); };
    document.addEventListener("click", (e) => {
      const t = e.target.closest && e.target.closest("[data-arr],[data-arr-hide],[data-arr-show]"); if (!t) return;
      if (t.dataset.arrHide) { off.add(t.dataset.arrHide); changed(); bar.scrollIntoView({ block: "nearest" }); }
      else if (t.dataset.arrShow) { const id = t.dataset.arrShow; off.delete(id); changed(); const el = document.getElementById(id); if (el) { el.scrollIntoView({ behavior: "smooth", block: "center" }); el.classList.add("arr-new"); setTimeout(() => el.classList.remove("arr-new"), 1600); } }
      else if (t.dataset.arr === "all") { off.clear(); changed(); }
      else if (t.dataset.arr === "edit") { editing = true; draw(); }
      else if (t.dataset.arr === "done") { editing = false; draw(); }
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && editing) { editing = false; draw(); } });
    // settings pasted from another device, or changed in another tab
    document.addEventListener("prefs:change", () => { const next = read(); if (next.join() !== [...off].join()) { off = new Set(next); apply(); draw(); } });
    draw();
  });
})();
