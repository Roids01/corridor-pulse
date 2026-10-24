// Corridor Pulse settings. Edit these to change what the command center watches.
window.CONFIG = {
  // Places on the corridor. Weather, alerts and air quality are pulled for each.
  places: [
    { id: "chelsea", name: "Chelsea", lat: 42.3918, lon: -71.0328 },
    { id: "lma", name: "Brigham Circle / LMA", lat: 42.3343, lon: -71.1043 }
  ],

  // MBTA boards. Each board picks a stop on that route; viewers can change the stop
  // and direction on the page, and the page remembers the choice in their browser.
  // defaultStop is matched against stop names (first match wins).
  mbta: {
    // Optional. Without a key the MBTA allows about 20 requests a minute, which is
    // plenty for one person. The key ends up visible in the page, which is normal
    // for MBTA keys: they only raise rate limits.
    apiKey: "",
    boards: [
      { route: "111", label: "Route 111 bus", direction: 1, defaultStop: "Bellingham" },
      { route: "Blue", label: "Blue Line", direction: 1, defaultStop: "Airport" },
      { route: "Green-E", label: "Green Line E", direction: 0, defaultStop: "Haymarket" }
    ],
    alertRoutes: ["111", "Blue", "Green-E", "SL3", "112", "116"]
  },

  // Global conflict reporting from GDELT news monitoring (last 24 hours).
  conflictQuery: '(airstrike OR "missile strike" OR shelling OR "drone strike" OR "military offensive" OR "rocket attack")',

  // Refresh intervals in seconds.
  refresh: { transit: 30, weather: 600, global: 900 }
};
