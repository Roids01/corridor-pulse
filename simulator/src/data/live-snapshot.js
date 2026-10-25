// ===== Today's numbers, built into the page =====
// Used by "Start from today's numbers". On the Corridor Pulse site, fresher figures from the collector replace these when they arrive.
// Refresh with: node simulator/tools/snapshot.mjs  (needs internet access to the BLS and FRED)
const LIVE_SNAPSHOT={
  asOf:'2026-10-24',
  unemp:{v:4.3,label:'September 2026',src:'Massachusetts unemployment rate, seasonally adjusted (Mass. Executive Office of Labor and Workforce Development, Oct 16, 2026)'},
  infl:{v:3.8,label:'September 2026',src:'Consumer prices, Boston-Cambridge-Newton, 12 months to September 2026 (BLS, Oct 14, 2026)'},
  rent:{v:4.3,label:'September 2026',src:'Rent of primary residence, Boston-Cambridge-Newton, 12 months to September 2026 (BLS)'},
  rate:{v:3.875,label:'since September 16, 2026',src:'Federal funds target range 3.75–4.00% (Federal Reserve)'},
  mort:{v:7.32,label:'week of October 22, 2026',src:'30-year fixed mortgage average'}
};
