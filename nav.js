// One nav bar for every Corridor Pulse page. Edit the links here and every page follows.
(() => {
  const LINKS = [
    ["/", "Live dashboard", /^\/(index\.html)?$/],
    ["/shipping.html", "Global Watch", /^\/shipping(\.html)?$/],
    ["/civic.html", "Civic guide", /^\/civic(\.html)?$/],
    ["/simulator/", "Economy simulator", /^\/simulator\//],
    ["/status.html", "Status", /^\/status(\.html)?$/],
    ["https://athousandhouseholds.com", "Play the game", null]
  ];
  // the same closing line on every page: what this is, and where to check on it
  const foot = document.querySelector("footer.foot");
  if (foot && !foot.querySelector(".foot-site")) {
    const d = document.createElement("div"); d.className = "foot-site";
    d.innerHTML = '<b>Corridor Pulse</b> · a live command center for Chelsea, Boston and the world, built from public data. Figures can lag their sources and headlines are unverified. <a href="/status.html">Sources and status</a> · <a href="https://athousandhouseholds.com" target="_blank" rel="noopener">A Thousand Households</a>';
    foot.appendChild(d);
  }
  const nav = document.querySelector("nav.nav");
  if (!nav) return;
  const here = location.pathname;
  nav.innerHTML = LINKS.map(([href, label, re]) => {
    const cur = re && re.test(here);
    return `<a href="${href}"${cur ? ' aria-current="page"' : ""}${/^https?:/.test(href) ? ' target="_blank" rel="noopener"' : ""}>${label}</a>`;
  }).join(" ");
})();
