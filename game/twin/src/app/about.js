// The About tab: how the model compares with the public counts, and what it
// can't tell you.
import { $, h, num, pct, formatDate, routeChip } from './dom.js';

export function setupAbout(app) {
  const { checks, counts, scheduleDate, ridership } = app.data;
  const t = Object.fromEntries(checks.times.map((x) => [x.what, x]));
  const n111 = checks.routes.find((r) => r.id === '111');
  $('checks').replaceChildren(
    h('p', {}, `${num(checks.totals)} census totals by tract (household sizes, incomes, cars, ages, workers) all match within ${pct(Math.max(0.01, checks.worst))}. Commutes match the census by tract, and workplaces match the federal job flows.`),
    h('p', {}, 'Driving and transit times were not fitted, so they are a fair test. Long walks were made less appealing so that walking times match:'),
    h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Average trip to work'), h('th', { class: 'n' }, 'Model'), h('th', { class: 'n' }, 'Census, about'))),
      h('tbody', {}, [['Driving', t.drive], ['Bus or train', t.transit], ['Walking', t.walk]].map(([k, x]) => h('tr', {}, h('th', { scope: 'row' }, k), h('td', { class: 'n' }, `${x.got.toFixed(0)} min`), h('td', { class: 'n' }, `${x.want.toFixed(0)} min`))))),
    h('p', {}, `Riders who live or work in Chelsea come from the model alone. On the 111, which mostly serves Chelsea, they add up to ${num(n111.tied)} of the ${num(n111.want)} the MBTA counted. Other riders fill in the rest, so route totals match by design:`),
    h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Route'), h('th', { class: 'n' }, 'Chelsea riders'), h('th', { class: 'n' }, 'All riders'), h('th', { class: 'n' }, `MBTA, ${ridership.period.replace('October', 'Oct.')}`))),
      h('tbody', {}, checks.routes.map((r) => h('tr', {}, h('th', { scope: 'row' }, routeChip(app.routes.find((x) => x.id === r.id))), h('td', { class: 'n' }, num(r.tied)), h('td', { class: 'n' }, num(r.got)), h('td', { class: 'n' }, r.want ? num(r.want) : 'no count'))))),
  );
  $('limits').replaceChildren(...[
    `It is one ordinary weekday on the MBTA timetable of ${formatDate(scheduleDate)}. Buses always run on time, and there are no weekends, storms or drawbridge openings.`,
    'Traffic doesn\'t build up. Drive times depend on distance and time of day, not on how many cars are on a street.',
    `${num(counts.commutersIn)} people who commute into Chelsea are included. Shoppers, deliveries and airport traffic are not.`,
    'Errands are the softest part. How often people go, and how many of those trips are by bus, is a guess, checked only against the total on the 111.',
    'Bus lanes save buses a set share of their time, and new apartments are filled with households like Chelsea\'s renters. Both are guesses you can change in config/model.json.',
    'Homes per block are exact as of 2020. Which building in a block they sit in is a guess from its size.',
  ].map((x) => h('li', {}, x)));
  return { enter() {}, leave() {}, refresh() {} };
}
