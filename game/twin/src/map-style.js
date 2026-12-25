// Colors and widths for the map layers. Shared by the browser and the tests.

// Street widths are real-world meters (so roads grow as you zoom in), with a
// minimum on-screen width in pixels so they stay visible when zoomed out.
// Listed from smallest to biggest: that is also the drawing order, so major
// roads end up on top at intersections.
export const STREET_STYLES = [
  { classes: ['pedestrian'], meters: 3, minPx: 0.6, color: '#f3efe6', casing: '#cfc8b8' },
  { classes: ['service'], meters: 4, minPx: 0.6, color: '#ffffff', casing: '#c9d1d8' },
  { classes: ['busway'], meters: 6, minPx: 1.2, color: '#d9cdf2', casing: '#9a88c8' },
  { classes: ['residential', 'living_street', 'unclassified'], meters: 7, minPx: 1, color: '#ffffff', casing: '#b9c3cc' },
  { classes: ['tertiary', 'tertiary_link'], meters: 9, minPx: 1.5, color: '#ffffff', casing: '#9fabb6' },
  { classes: ['secondary_link'], meters: 7, minPx: 1.2, color: '#f9df8f', casing: '#c9a94a' },
  { classes: ['secondary'], meters: 11, minPx: 1.8, color: '#f9df8f', casing: '#c9a94a' },
  { classes: ['primary_link'], meters: 8, minPx: 1.4, color: '#f6c86b', casing: '#c08f2c' },
  { classes: ['primary'], meters: 13, minPx: 2.2, color: '#f6c86b', casing: '#c08f2c' },
  { classes: ['trunk_link'], meters: 9, minPx: 1.6, color: '#f0a868', casing: '#b8703a' },
  { classes: ['trunk'], meters: 15, minPx: 2.6, color: '#f0a868', casing: '#b8703a' },
  { classes: ['motorway_link'], meters: 10, minPx: 1.8, color: '#e8925a', casing: '#a85a2a' },
  { classes: ['motorway'], meters: 18, minPx: 3, color: '#e8925a', casing: '#a85a2a' },
];

export function streetStyle(cls) {
  return STREET_STYLES.find((s) => s.classes.includes(cls)) || null;
}

// Streets whose names are drawn, and the zoom (px per meter) they need.
export const LABEL_MIN_SCALE = {
  motorway: 0.12, trunk: 0.12, primary: 0.12, secondary: 0.4, tertiary: 0.9, residential: 2, unclassified: 2,
};

// Census tract outlines: tracts in the core area (Chelsea) stand out a bit
// more than the neighbors in the buffer.
export const TRACT_STYLE = {
  core: { color: 'rgba(11, 74, 80, 0.7)', width: 1.6, dash: [] },
  other: { color: 'rgba(11, 74, 80, 0.3)', width: 1, dash: [5, 4] },
  // Below this zoom (px per meter) labels show only the tract number;
  // above it they read "Tract 1602".
  longLabelScale: 0.5,
};

// Transit lines use the MBTA colors from the feed; widths are screen pixels.
// `order` is the drawing order, bottom first, so rail ends up on top of the
// buses that share its corridor.
export const TRANSIT_STYLE = {
  order: ['bus', 'light rail', 'ferry', 'subway', 'commuter rail', 'other'],
  width: { bus: 2.5, 'light rail': 3.5, ferry: 3, subway: 4, 'commuter rail': 4, other: 2.5 },
  casing: 'rgba(255, 255, 255, 0.85)',
  // Plain yellow local buses go under the colored bus lines (Silver Line).
  plainBus: '#FFC72C',
  stopStroke: '#1d2a35',
  stopMinScale: 0.08, // px per meter; stops are hidden when zoomed out further
};

// The lettering is Overpass, drawn after the U.S. highway sign alphabet.
export const FONT = '"Overpass", "Segoe UI", system-ui, sans-serif';

export const GROUND = {
  water: '#8fb9bd',
  land: '#e3e6de',
  here: '#f4f3ec', // Chelsea
  focus: '#ffc72c', // Chelsea, seen from far out
  border: 'rgba(60, 77, 82, 0.45)',
  shadedBuilding: 'rgba(16, 40, 46, 0.16)',
};

// Label colors by day and after dark.
export const INK = {
  day: { street: '#2b3a3e', tract: '#0b4a50', halo: 'rgba(255, 255, 255, 0.9)' },
  night: { street: '#dfe9ea', tract: '#a9dfe0', halo: 'rgba(14, 26, 38, 0.8)' },
};

export const BUILDING_COLORS = {
  residential: '#d8bfa8',
  commercial: '#dba79c',
  industrial: '#b9b5bd',
  civic: '#a5b9cc',
  other: '#d0c9bd',
};
