// A rent increase. Rents in income-restricted homes stay put. Everyone else
// pays the new rent, and some households whose rent would top half their
// income move out. New households with the income to pay it move in.
import { RENT } from './residents.js';
import { draw } from './rng.js';

export function applyRent(residents, rise, model) {
  const S = model.scenario;
  const moved = new Uint8Array(residents.households.length);
  // Share of income each household would pay, before anyone moves.
  const strain = Float32Array.from(residents.households, (h) => h.burden);
  let raised = 0;
  const households = residents.households.map((h, i) => {
    if (h.tenure !== RENT || h.assisted) return h;
    raised++;
    const rent = h.rent * (1 + rise);
    const burden = (rent * 12) / h.income;
    strain[i] = burden;
    // A bigger jump in the share of income makes a move likelier.
    const chance = burden > S.moveAtBurden ? S.moveChance * Math.min(1, (burden - h.burden) / 0.1) : 0;
    if (draw(model.seed, i, 70) >= chance) return { ...h, rent, burden };
    moved[i] = 1;
    const income = Math.round(((rent * 12) / 0.3) * (1 + 0.5 * draw(model.seed, i, 71)));
    return { ...h, rent, income, burden: (rent * 12) / income, cars: likelyCars(residents.households, h, income, draw(model.seed, i, 72)) };
  });
  return { residents: { ...residents, households }, moved, raised, strain };
}

// Cars owned by a neighbor with a similar income and household size.
function likelyCars(households, h, income, u) {
  const like = [];
  for (const o of households) {
    if (o.tract === h.tract && o.tenure === RENT && Math.abs(o.income - income) < income * 0.25 && Math.abs(o.size - h.size) <= 1) like.push(o.cars);
  }
  return like.length ? like[Math.floor(u * like.length)] : Math.max(1, h.cars);
}
