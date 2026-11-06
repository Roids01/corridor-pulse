// One nav bar for every Corridor Pulse page. Edit the links here and every page follows.
(() => {
  const LINKS = [
    ["/", "Live dashboard", /^\/(index\.html)?$/],
    ["/shipping.html", "Chokepoint Watch", /^\/shipping(\.html)?$/],
    ["/civic.html", "Civic guide", /^\/civic(\.html)?$/],
    ["/simulator/", "Economy simulator", /^\/simulator\//],
    ["https://athousandhouseholds.com", "Play the game", null]
  ];
  const nav = document.querySelector("nav.nav");
  if (!nav) return;
  const here = location.pathname;
  nav.innerHTML = LINKS.map(([href, label, re]) => {
    const cur = re && re.test(here);
    return `<a href="${href}"${cur ? ' aria-current="page"' : ""}${/^https?:/.test(href) ? ' target="_blank" rel="noopener"' : ""}>${label}</a>`;
  }).join(" ");
})();
