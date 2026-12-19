// The economy's books: all the money in the economy, and how much of a month's change in it isn't explained by money crossing the border.
// Used by the unit tests (model.test.cjs) and the 20-year stress run (stress.cjs).
//
// Money in the economy: household savings (plus dividends and rent owed to them but not yet paid out, held in h.div),
// plus each firm's cash minus its debt, plus the bank's capital, minus the government's debt.
// Money crossing the border (recorded by the engine in M.flow each month):
//   exports (the rest of the world buying here) minus imports (households buying from outside),
//   plus the savings newcomers bring, minus the savings of households that leave or die (less what an heir here inherits),
//   minus what hospitals pay travel-nurse agencies (mostly outside the region) when they are short of staff nurses.
// Everything else should only move money around inside the economy, so the month's leftover should be zero.

function totalMoney(M) {
  let s = 0;
  for (const h of M.hh) s += h.savings + (h.div || 0);
  for (const f of M.firms) s += f.cash - f.debt;
  return s + M.bank.capital - M.gov.debt;
}

// net money that came in from outside the economy this month
function borderFlow(M) {
  const F = M.flow || {};
  return (F.exports || 0) - (F.imports || 0) + (F.migIn || 0) - (F.migOut || 0) - (F.travel || 0);
}

// run one month and report its books; leftover = change in total money - money crossing the border (0 when the books balance)
function stepLedger(S, M, P) {
  const before = totalMoney(M);
  S.step(M, P);
  const after = totalMoney(M), border = borderFlow(M);
  return { t: M.t, before, after, border, leftover: after - before - border, ngdp: M.lastNGDP };
}

module.exports = { totalMoney, borderFlow, stepLedger };
