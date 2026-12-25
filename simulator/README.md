# A Thousand Households

An agent-based economy that runs in the browser. Nothing about booms, recessions, inflation, rents or moves is scripted: thousands of households and hundreds of firms follow simple rules each month, and the big picture comes out of their decisions.

## Places

| Place | Households | Firms | What's special |
|---|---|---|---|
| A simple economy | 1,000 | 50 | Textbook economy, no map |
| United States, Boston, Chelsea | 1,000 | 50 | Real median income and industry mix |
| Chelsea & Boston corridor | 2,000 | 100 | 13 neighborhoods from Chelsea to Mission Hill, with every MBTA route through them from the MBTA's Fall 2026 schedule |
| Greater Boston | 4,000 | 200 | Boston and the 177 MBTA Communities: every subway, commuter rail, bus and ferry route from the MBTA's Fall 2026 schedule, regional buses and roads |
| Massachusetts | 6,000 | 300 | All 351 cities and towns: the MBTA network plus local buses and roads everywhere else, hospitals and colleges from Pittsfield to Nantucket |

**Massachusetts** (`src/data/massachusetts.js`, built by `tools/ma_build.py`) adds the 174 towns beyond the MBTA Communities. Outside the MBTA area most commuters drive (about 90% statewide); towns without MBTA service are linked to their neighbors by roads and slower local buses (regional transit authorities aren't modeled route by route). The islands keep a few employers of their own and reach the mainland by ferry. Each household stands for about 450 real ones, so small hill towns hold only a handful and their numbers are noisy; the map blends them toward the state average. Statewide, skill differences between towns are damped (`SKILL_EXP_MA`) so poorer cities like Springfield aren't priced out of every job. On this map the transit network and crowding are refreshed every six months rather than every three, and the page rests between months so it keeps drawing.

## How a month works (`src/model.js`, `step`)

1. **People** (`demography`). Households age; babies are born; grown children move out, often nearby; people retire, die or leave the region; newcomers arrive from abroad and from other states when there are jobs and empty homes.
2. **Shocks and the central bank**. Industry shocks and transit outages count down; the central bank follows a Taylor rule.
3. **Firms plan**. Each firm forecasts sales, hires or lays off, and sets wages (a Phillips curve) and prices (a markup over unit cost).
4. **Jobs**. Some people quit; job seekers (not retirees) look at a few openings among the jobs they can reach within the commute limit (shorter with remote work) and take one that pays enough.
5. **Families**. Working parents of children under five pay for childcare (Massachusetts center prices, pricier where rents are high). When care would eat most of the pay, some cut back to part-time until the youngest starts school; with *Affordable childcare* no family pays more than 7% of income. Job seekers with small children only take jobs that cover the care.
6. **Production and income**. Wages, dividends, deposit interest, unemployment benefits, Social Security (paid for by a payroll tax), basic income if any, taxes, transit fares.
7. **Colleges and workspace** (`colleges`, `workspace`). Enrollment, dorms and off-campus students (who push up rents near campus); community college classes; office and lab space filling and emptying (remote work empties it), new towers and labs when it fills, conversions to homes.
8. **Towns, schools, skills and climate** (`towns`, `climate`). Property tax under Proposition 2½ pays for schools and services; each town has a school index (0–100, modeled: it starts from town income and follows what the town can spend), families with children lean toward better schools when they move, and children who grow up with better schools start with more skills; schools, work and training change skills; rising seas and floods; the seawall.
9. **Owning a home** (`owning`). Home prices follow rents and mortgage rates (a year's rent over a yield that rises with rates) and adjust over a year or two. Mortgages are 30-year fixed, so a rate rise hits new buyers, not people who already own. Renters with a small down payment buy when the payment fits 36% of income; older owners sell. Payments go to savers.
10. **Housing** (`housing`). Each tenant pays the rent set when they moved in, raised each month (under *Cap rent increases*, by no more than inflation and at most 5% a year, except in new buildings; rents reset between tenants). Renters three months behind on rent can be evicted; *Eviction protections* add a lawyer and up to $7,000 of emergency rental help. Rent, rent burden, people priced out, people moving up, homebuilding where rents beat costs and zoning allows (more under the MBTA Communities law). Zoning room isn't a building: each project first waits on permits, 8 to 17 months for a special permit (up to 6 more when much is already in the works there) with a 12–24% chance abutters appeal, which adds a year or two and kills about 3 in 10 appealed projects. Homes allowed by right (the MBTA Communities law on the town maps, or a city's own by-right rezoning in City Hall) get site-plan review only: 3 to 6 months and rarely appealed. Each project is a building with its own id and height (high-rises downtown and by the subway, low-rise in the suburbs), so the map can show a crane and a rising frame for a year, then the finished building.
11. **Spending**. Visitors and flights through Logan peak in summer; fewer buildings start in the coldest months. Households buy from nine industries, older households more health care, now and then a big medical bill; some spending leaves the region as imports. The rest of the world buys exports, which pay for the imports. Government, towns, Medicare, training, construction and flood repairs buy too.
12. **Firms' books, the bank and the government**. Credit, bankruptcies, new firms (in the industries where demand outruns supply), bank capital, government debt.
13. **Statistics**. Output, inflation, unemployment (of the labor force), inequality, debt and jobs by industry.

Policies are a plain object (`DEFAULTS` in `model.js`); shocks are `applyShock(M, kind)`. Everything random draws from one seeded generator (`rnd`), so **the same seed and the same policy changes and shocks give exactly the same economy**. That is what makes shared codes, "What did it do?" and the tests work.

## Hospitals and nurses

The health-care employers in each place take the names of its hospitals (`src/data/hospitals.js`, with approximate beds), largest first. About 30% of their staff are registered nurses, and nursing posts are kept for nurses. When posts sit empty, hospitals pay travel nurses about twice a staff nurse's pay for half the gap and close beds for the rest (less care sold, higher prices), nurses' pay rises, and some nurses burn out and leave. Each year about 4.5% of the nursing workforce's worth of people start a two-year program; about 9 in 10 pass the NCLEX-RN the first time, and most who don't pass on a retake. *Train more nurses* funds about 70% more places; *Safe-staffing ratios* raise the nurses hospitals need by 15%.

## Money is conserved

The economy keeps its books the way a real one does: money moves from one pocket to another, and it only appears or disappears when it crosses the border. `tests/money.cjs` checks this every month.

- **Money in the economy**: what households have saved (plus dividends and rent owed to them but not yet paid out), plus each firm's cash minus its debt, plus the bank's capital, minus the government's debt.
- **Money crossing the border** (recorded each month in `M.flow`): exports (the rest of the world buying here) minus imports (households buying from outside); plus the savings newcomers bring, minus the savings of households that leave or die (less what an heir here inherits); minus what hospitals pay travel-nurse agencies, which are mostly outside the region.
- **The check**: over one month, the change in money in the economy must equal the money that crossed the border. Anything left over beyond rounding (one millionth of the month's output) is a leak. The unit tests ("Money is conserved: …") check the corridor and Greater Boston, with and without the childcare subsidy, and the 20-year stress test checks every month of every run. Shocks happen between months, so only the month itself is measured.

Two leaks were fixed to make the books balance:

- **Informal childcare.** Without the childcare subsidy, families on the lowest pay pay neighbors about 15% of their income for care instead of paying a center. The model used to count the full center price as spending at childcare centers and bill the gap to the state, for a program that wasn't turned on. Now the state pays nothing, and what the family pays goes to neighbors who aren't working, as income the same month. With the subsidy on, nothing changed.
- **Stolen cash wages.** When a boss doesn't pay for cash work, the money used to leave the worker's savings and go nowhere. Now it stays with the firm, in its cash.

Not fixed yet: a worker paid in cash is hired at 85% of the usual wage, but the monthly payroll step recalculates wages, so the cut only lasts the first month.

### Fixes, December 2026

- **Flood repairs are charged once.** Construction firms get the full repair bill over 6 months. Each month, flooded homeowners pay their half of that month's bill and business owners pay only the rest. Before, homeowners paid their half up front and business owners were also billed the full cost, so the homeowners' money reached no one.
- **Spending on an industry with no firms counts as imports.** If the region has no firm left in an industry (say, no hospital), the money people spend on it now goes to providers outside the region, like a Boston hospital. It used to vanish.
- **Industries with unmet demand get a new firm.** When people are still paying for something the region no longer makes, a new firm opens within a few months, even if the region is at its limit on firms. The region no longer loses all its hospitals for good.
- **Fixed-window scenes get priority before their window closes.** On Beacon Hill, a scene that can only happen in certain months of the term (like the towing-company lobbyist in months 5-14) goes ahead of optional scenes, roll calls and the reporter in its last 4 months. Key story beats still come first. Before, a busy term could crowd it out.
- **The same seed now gives a slightly different economy than before.** Saved games still load.

## City Hall (`src/govern.js`, `src/hall-ui.js`)

Run one city or town. *Run Chelsea as city manager* starts the corridor economy with Chelsea as your city; on the Greater Boston or Massachusetts map, click any town and choose *Run this town*. Your job comes from the town's charter (`src/data/ma-gov.js`, all 351 places): a city manager answers to the council, a mayor to voters, a town administrator or manager to the select board.

**Your streets.** In today's Chelsea, the Desk has a card that opens the Chelsea Twin (`game/twin/`), a map of the real city, with your bus lanes, bus service, new buildings and worn streets on it. `src/twinplan.js` turns decisions into the plan the twin reads; `src/twin-ui.js` holds the card and the full-screen frame. It appears only where the twin's files are on the same website, and nothing from it changes the game.

- **The budget, every April.** Five departments (schools, police and fire, streets and public works, housing and human services, city hall) plus fixed costs nobody can skip (health insurance, pensions, debt, charter and regional school assessments, rising about 6.5% a year). Revenue is the property tax levy, state aid and local receipts. The budget must balance; you can draw on reserves. The levy may rise 2.5% a year plus new growth (homes built in the simulation); past that, voters must pass a Proposition 2½ override, and if they say no the budget is cut to fit.
- **Getting it passed.** Councillors each represent a district (Chelsea: 8 district seats and 3 at-large) and weigh what the proposal does for their households (taxes, schools, safety, streets, rents, jobs) against the fallback budget, plus their own temperament and trust in you. A council can cut a budget but not add to it. In towns, town meeting (open or representative, its turnout skewed toward older homeowners) votes instead. No budget by June means a level-service budget balanced with reserves and cuts.
- **What it does to the economy.** Households in town pay the levy; school and service quality drift toward what they're funded for and feed skills and the map; worn local streets add minutes to every trip in and out; a housing fund adds income-restricted homes; rezoning adds room to build; bus lanes on the town's own streets speed its buses.
- **What isn't yours.** More frequent buses (MBTA), a bus lane on a state highway (MassDOT), extra Chapter 90 road money or Chapter 70 school aid, and rent stabilization (only by a home-rule petition to the Legislature, since the 1994 ballot question) are requests: months to answer, often no. *Who owns what* lists the state highways, parkways and transit in each town.
- **Staying in office.** Residents' approval adapts to change over a couple of years and judges taxes and rents against pay. Councillors face elections every other November (select boards each May) and can lose to challengers running on the district's worst grievance. A manager or administrator whose board's confidence falls below a third at the July review is let go; a mayor below half loses the election.

## The State House (`src/house.js`, `src/house-ui.js`)

Be one of 160 representatives or 40 senators for a real district (`src/data/ma-districts.js`, built by `tools/ma_districts.py` from MassGIS boundaries: the 2021 maps in force since 2022, from the MassGIS HOUSE2021 and SENATE2021 shapefiles; each district is the share of each town's area inside it; a town that covers less than 5% of a district is left out as a sliver along the border, but a district always keeps its main town, even when that town's area share is small, as in Boston's 3rd, 7th, 8th and 9th Suffolk). The simulated households living there are your voters. Each session opens with the vote for Speaker or Senate President; leadership then assigns committees (Ways and Means only to members it trusts). In budget debate you file up to three district amendments (school repairs, streets, a food pantry, a park); leadership folds the ones it likes into consolidated amendments; you vote on the budget (nearly everyone votes yes); in July the governor's line-item vetoes hit some earmarks and leadership decides which to override. What survives raises the services of the towns that get it. Roll calls come on the governor's agenda bills, with leadership's position and your district's estimated opinion side by side; controversial bills usually die without a vote. Your own bills mostly die in committee; formal sessions end July 31 of the second year. Constituent cases (back rent and RAFT, a stuck unemployment claim, MassHealth paperwork, a town's home-rule petition, no heat) arrive every month; your two staffers can take three. Primaries in September and the general election in November of even years; most incumbents run unopposed. A computer-run governor files the budgets. The review: approval, money brought home, cases solved, leadership's trust, loyalty, bills passed, and a portrait (the loyal lieutenant, the rebel, the fixer, the provider, the backbencher). Leaders, challengers and constituents are invented; legislators' real names are deliberately left out of the data.

## The Corner Office (`src/state.js`, `src/gov-ui.js`)

Govern Massachusetts, on the statewide map. Each January you file a budget (the FY2026 $60.9 billion is the starting point: MassHealth, Chapter 70 $7.362 billion, local aid, human services and shelter, transportation and the MBTA, higher education $1.64 billion, housing, public safety, pensions and debt, everything else; the real lines are marked, the rest is our split). Revenue follows the simulated economy: income tax with wages and employment, sales tax with prices, the Fair Share surtax ($2.4 billion), volatile corporate taxes, and federal Medicaid matching that rises and falls with MassHealth, against a consensus forecast that can miss by a percent or two. The House (132–25–1) and Senate (35–5) rewrite your lines toward what each chamber wants (the House: local aid, schools, no broad tax increase; the Senate: human services, housing, higher education), the conference committee draws on the rainy day fund ($8.165 billion, June 2025) and trims to balance, you veto, and the Legislature overrides what its leaders care about. Mid-year shortfalls bring 9C cuts (as in January 2024). Capital gains above the threshold feed the rainy day fund.

What you fund reaches the economy: Chapter 70 and local aid change every town's services and schools (and a City Hall term's aid guess, if you're running a city at the same time); MBTA funding stretches or shortens waits on every line; MassHealth funding moves the uninsured rate, which drags on health; higher education moves college enrollment; housing and human services lower evictions. Your agenda is a set of real bills (housing production, local-option rent stabilization, fare-free buses, workforce training, childcare, nursing, an income-tax cut, congestion pricing, a resilience bond, right to counsel), each with a chance that depends on the leaders' trust, your approval and the chamber that cares. Events drawn from the record: the 2015 winter and the MBTA, the 2022 FTA safety directives, the 2023 shelter overflow (7,500 families, about $930 million a year), the 2024 Steward hospital bankruptcy, federal Medicaid cuts, a ballot question on the income tax (2000), the Cape Cod bridges, teacher strikes, a 62F surplus (2022). People come to the corner office: the Secretary of Administration and Finance, the Speaker, the Senate President, the MBTA's general manager, the Secretary of Health, Chelsea's city manager asking about gateway-city aid, a reporter. Every four years the voters decide; the review scores approval, re-election, reserves, jobs, the uninsured, crowding, rents and laws passed, and draws a portrait (the tax cutter, the transit governor, the saver). The leaders and officials are invented; the institutions and figures are real.

Four choices that change the economy, not just the headlines:
- **The uninsured rate.** Once more than 4% of people are uninsured, health care in the whole region works below capacity, and the drag grows as the rate climbs. Fund MassHealth so the rate falls back to 4% or less, and the drag goes away.
- **A hospital system goes bankrupt.** "Pay to keep the hospitals open" keeps them running. "Let the market sort it out" closes two hospitals for good: their staff are laid off, the jobs don't come back, and the region keeps 3% less health capacity. This lasts through a saved game.
- **The FTA safety directives.** Both choices put slow zones on the subway, so trips take longer. "Fund the fixes" costs more and slows the Red, Orange and Blue lines for about a year and a half; by two years later every slow zone is gone. "Do the minimum" slows the Red and Orange lines for three years.
- **9C cuts.** When revenue falls short mid-year, cutting with 9C takes effect right away: the uninsured rate rises, the MBTA gets less money, and college enrollment and eviction help shrink before the next July budget. Local aid and Chapter 70 are spared. If you don't decide in time, the shortfall is covered from the rainy day fund, just as if you had chosen that, and a note tells you so.

**Stories** (`src/story.js`): Chelsea through its turning points, each in the job that existed then, played at today's scale (today's households, prices and budget; that year's crisis):

| Era | You are | What really happened (the opening) | The test |
|---|---|---|---|
| 2026 | City manager | The $272.4M FY2027 budget, $4.5M from reserves | The standard term |
| 1908 | Chair of the Board of Control | April 12 fire: nearly half the city, 18,000 homeless (56%); the Legislature replaces the mayor and aldermen with an appointed board | Rebuild, then win the 1912 referendum on self-government |
| 1973 | Mayor | October 14 fire: 18 blocks, 300+ buildings, 1,100 homeless, 600 jobless; 1,200 firefighters from 111 departments | Rebuild the district, keep the jobs, win re-election |
| 1991 | Mayor | $9.5M hole, a quarter of workers facing layoff, a $2M override rejected; receiver appointed September 11 | No receiver for three years |
| 1995 | First city manager | The new charter: 11-member council, appointed manager, no reserves | Rebuild reserves; keep the state away |
| 2020 | City manager | Highest COVID-19 rate in the state (1,965 cases, 5,217 per 100,000 by April 30); food lines; $28.5M extra state aid in 2021 | Keep families housed and fed |

Each era has its own organizations (no Shoreline Justice Collective in 1908), its own laws (no Proposition 2½ before 1980, no school-spending floor before 1993, no meals tax before 2009, no CPA before 2000, no 311 line before the 2000s, MassDOT's older names), its own government text and road owners, and its own events. People come to your office (a finance director, the superintendent, a reporter, councillors with grudges, organizers, a federal official) with choices that set flags and come back later. A monthly front page (a newspaper invented for the game) reports what happened. The term review adds the era's own goals, a portrait of what kind of leader you were (no ranking), and what really happened.

**Civic life** (`src/civic.js`):

- **Chelsea as a four-year term.** *Run Chelsea as city manager* builds the corridor with 2.5× the households (about 600 in Chelsea). Every few months something happens: a nor'easter, a police and fire arbitration award, a waterfront development, a fuel-storage permit on Chelsea Creek (the state decides; the city can only testify), Route 1 repairs that send traffic through town, a federal grant cut, a building sale, a heat wave, an employer threatening to leave, a charter-school assessment. Each has two or three choices with costs. After four years you get a term review (approval, council confidence, reserves, services, rents against neighboring places, relations with community groups, affordable homes) and up to three stars.
- **Organizations.** In Chelsea: Shoreline Justice Collective, Two Rivers Community Builders and Casa Unida (real organizations, shown with their public missions; what they ask for and do in the game is invented), plus Broadway businesses, developers, waterfront industry and the city and school unions. Elsewhere, generic equivalents. Each wants something in the budget; meeting it builds goodwill. Grants to nonprofits do things: the housing nonprofit turns city money into affordable homes (about $4 of state tax credits per city dollar), rental help lowers evictions, climate grants plant trees and cut flood damage. Nonprofits can't endorse candidates, but councillors can come out of them: in Chelsea four of the eleven start with ties to the big three, and allies' members help them at election time.
- **Councillors with memory.** Before the vote, councillors who would vote no name a price (sidewalks, a reading program, rental help in their district, or holding the levy to 2%). Agree, and they vote yes; next year they expect it again, and remember a broken promise for two years. The public hearing brings residents and groups to the microphone, and councillors weigh what came up more heavily in that vote.
- **Difficulty and score.** Easy starts from today's reserves, Normal from half of them, and *Replay 1991* is Hard. The term review gives a score (goals met, approval, council confidence, reserves, affordable homes, minus oversight; harder modes multiply it) and a downloadable 1200×630 card and a text summary to share.
- **The school committee and the state floor.** The elected school committee spends the schools line; the city can't set it below the state's required net school spending (Chelsea's FY2027 budget sits 5.6% above it; the floor rises about 2.5% a year). The committee chair speaks up when the schools are squeezed or helped.
- **Tax classification and local options.** Cities may shift the levy onto commercial property, up to 175% of its share of value (Chelsea, like most cities, does); homeowners like a high shift, businesses and their councillors don't. Real local-option revenues: the 0.75% meals tax (a council vote), the Community Preservation Act surcharge (a ballot question; 1.5% with a partial state match, funding housing and open space; Chelsea adopted it in 2016), and the residential exemption (owner-occupants pay less, landlords more).
- **The state budget cycle.** The governor's January budget pencils in an aid figure; you budget on it in April; the final state budget in July comes in a little higher or lower, and Chapter 70 follows enrollment, which follows the families in town.
- **The MBTA as an actor.** Service cuts and fare increases arrive as events the city can't veto: pay for extra service, lobby, fund fare relief, or live with slower buses for a year.
- **Mayoral rivals.** In mayor cities a councillor announces a run a year before the election, on the city's worst grievance; the result turns on approval and the rival's strength.
- **A guided first budget** (a short coach note the first time), and on phones the card is tabbed: Budget, Council, Groups, 311, Requests, About.
- **Fiscal distress and the state.** A year with no reserves and a budget balanced by across-the-board cuts (or a deficit carried forward) is flagged by the Division of Local Services; a second brings a state-appointed fiscal overseer who must approve budgets (no reserve draws, no levy past the limit), as Lawrence got in 2010; a third brings a control board or receiver, as Springfield (2004) and Chelsea (1991), and your job ends. You can ask the Legislature for a fiscal-stability loan with oversight attached. *Replay Chelsea, 1991* starts with the 1991 hole ($9.5 million then, about a quarter of the city's own budget; scaled to today's), no reserves and a failed $2 million override, and asks you to last three years without a takeover.
- **Overrides, as they really go.** Statewide, 23 of 52 override questions passed in FY2025; 74 went to voters in FY2026, the most in decades. Towns that lose and come back within a year or two with a smaller ask usually win, so a second try gets a bonus; a repeat of the same ask within a year is punished. Most towns sit within half a percent of their levy limit (the median excess capacity is 0.4%), so this one starts there too.
- **The pandemic.** When the economy's pandemic shock runs while you govern, the city faces spring 2020: in Chelsea, the highest infection rate in Massachusetts, food lines for blocks, the National Guard delivering boxes. Local public health is the city's; the money arrives from the state and Washington months later.
- **Chelsea's history** is on the card, dated: incorporation (1739, city 1857), the 1908 fire (18,000 homeless, an appointed Board of Control until 1912), the Tobin Bridge (1950), the 1973 fire, receivership (1991), the charter (1995) and its city managers, the Silver Line (2018), 2020, the new station (2021).
- **311 and road owners.** Complaints arrive every month: potholes, signals, bus shelters, flooded underpasses. Fix the city's; forward MassDOT's, DCR's and the MBTA's (the city can't touch them). Residents blame City Hall for anything open three months or more. The map's *Road owners* layer colors the roads between places by owner; click one to see whose it is.

Real figures: Chelsea's FY2027 total ($272.4 million: $156.2 million schools, $116.1 million city, $4.5 million from reserves) is the City Manager's proposed budget (April 2026); the split between departments, the revenue mix and every other town's budget are modeled from size and income. Forms of government are from the Massachusetts Municipal Association's 2020–21 directory, so a few towns have changed since.

## Parties, philosophies and factions (`src/ideology.js`, `src/factions.js`)

As city manager in today's Chelsea you choose how to govern: as a pragmatist, a Democrat, a Republican, an independent, a Libertarian, a democratic socialist or a free-market capitalist. Each path brings its own budget tools, a storyline (teachers' contract and the progressive wing; the taxpayers' slate; good-government report cards; permit reform; tenant organizing) and a platform scorecard at the end of the term.

Whatever you choose, six factions react to what you do: Democrats, Republicans, independents (unenrolled voters), Libertarians, democratic socialists and free-market business. Party shares come from Chelsea's voter registration (Massachusetts Secretary of State, October 2024); the organized left and business carry clout rather than votes. Each faction has **support** (0–100), which follows what it cares about (the levy, services, schools, safety, reserves, affordable homes, evictions, the commercial tax shift, unions, the Chamber, overrides, promises) and **radicalization**, which builds while support stays low. Councillors belong to factions, so faction mood moves votes. A radicalized faction acts: crowds outside City Hall, a taxpayers' slate, a tenants' sit-in, an employer threatening to leave, your own base turning on you. Slates make the next council election riskier for members who aren't on them.

**Political capital** grows with approval and the council's trust. Controversial measures cost capital to adopt, and you can spend 8 capital a vote to bring budget holdouts along. The desk shows capital and each faction's mood; the Council tab has the full table.

Reactive chains: a deep public-safety cut brings crowds, then an engine closed on overtime nights, then a council motion; an override or a shift fight can do the same on the other side. The epilogue reports where each faction ended up.

### On Beacon Hill (`src/politics.js`)

The State House and the governor's office use the same six factions and political capital, with statewide registration (26% Democratic, 8% Republican, 64% unenrolled, October 2024).

- **Legislator.** You choose your label when sworn in: Democrat, Republican, unenrolled, Libertarian, a democratic socialist or a pro-business moderate (both in the Democratic caucus). The Democratic label is the easy road: leadership's trust, real committee seats, better odds for your bills, and a general election you often win unopposed; your threat is the September primary. Republicans start with little trust and face a Democrat in November; unenrolled and Libertarian members sit with neither caucus, skip the primary and face both parties. Every roll call moves the factions. Party storylines: the minority leader's advice (give your idea to a Democrat, or take it to the ballot), the whip's offer to enroll as a Democrat, the socialists' budget pledge, the Chamber's rent-bill fight, carrying leadership's energy bill, the audit of the Legislature, and what radicalized factions do (a sit-in at your office, a taxpayers' scorecard, business money for your opponent).
- **Governor.** Democrat, conservative Republican, moderate business-minded Republican (the Weld and Baker tradition), unenrolled, Libertarian or democratic socialist. Party sets the Legislature's starting trust, your bill odds, how often vetoes are overridden, the November baseline and who challenges you in a primary. Storylines: your own party's leaders sitting on your bill, overridden vetoes and a ballot question, the state committee endorsing your opponent, governing with no party, abolishing boards, mobilizing a movement; and the factions' answers (a teachers' rally, a sales-tax ballot question, a rent stabilization question, a biotech threatening to move).

## 311 (`src/c311.js`)

Calibrated to Boston's public 311 records for 2024 (about 282,000 requests, roughly one per household a year; parking enforcement 22%, then street cleaning, trash barrels, code enforcement, needles, potholes, missed trash, poor property conditions, trees and dead animals; August busiest; 78% closed on time, 67% to 88% by neighborhood). Each month the city's real-scale volume is counted, and the requests that matter most reach your desk, each tied to a council district (and sometimes to one of the residents you follow). Crews are limited by the public works budget: pick what matters this month, and next month a standing rule (oldest, worst, fairest, or council politics first) sends crews to the rest. Requests past their deadline cost that district's councillor trust and residents' patience; the worst one or two a month turn into damage claims, flooded basements after a storm, a crash at a dark corner, rats, needles near a playground, or a family without heat. MassDOT, DCR and MBTA problems are forwarded; when they stall you can spend political capital to have your state representative lean on them. The mix follows the season (potholes after thaws, rodents in summer, trash at move-in, snow in winter) and the city's state (rent burden brings housing complaints; neglected public works brings potholes). The 311 tab shows on-time rates by district; a 311 chart in your office explains its moves. Keeping public works near even is what keeps 311 working; the finance director's plans hold it there.

## Chelsea and its region

Chelsea's map takes in its neighbors as whole cities (Everett, Revere, Winthrop, Malden, Somerville and Cambridge, from ACS household, income, rent and car-ownership figures and ES-202 job counts) beside East Boston and central Boston's neighborhoods: about 290,000 real households, simulated by about 9,000 in Chelsea mode. Their MBTA links are regenerated from the stored Fall 2026 GTFS schedule. The rest of Greater Boston is felt rather than simulated: rents there start from each town's real rent and rise about 1% a year faster than prices (an estimate); renters priced off the map leave for cheaper nearby towns by name (mostly Lynn, Lowell, Lawrence and Brockton), more movers arrive from the region when the map is cheap, and wages respond to the regional labor market, not just the map's. The state's minimum wage and unemployment benefits are anchored to the wage level the model was calibrated at, since a richer region doesn't raise them. Older renters on fixed incomes, and households whose savings cover a year and a half of rent, are not priced out within months.

## Why did it move?

Tap any chart in your office to see why it moved over the three months before that point: approval is split into how residents felt about tax bills, schools, police and fire, streets, rent, jobs and the environment (each part's pull in points, explaining most of each change), your city is set against the region, and the decisions and events of those months are listed. The biggest moves of your term are circled.

On the Economy → Trends tab, each chart has a **Why?** button that explains how that number moved over the past twelve months. It also lists the shocks still running, in plain words: an energy price shock, the pandemic, a technology boom, investors bidding up rents, and industry shocks such as less demand for one industry while the Red Sea is closed or a port strike goes on.

## Your office, month by month (`src/rolecharts.js`)

Each office gets its own charts, recorded every month from the day you take office: approval, reserves, the levy against its Proposition 2½ limit, city services, and your city's rent and unemployment next to the region's (dashed), with markers for budgets passed (B) and elections (E). The School Committee, governor and legislator get their own sets. Small places' unemployment is pulled gently toward the region's, as on the map, because a few hundred simulated workers make a noisy rate. The region's economy charts sit behind "Show the economy underneath" while you hold office. On first launch the page shows only the role picker, and the clock stays paused until you choose a role or Explore.

## Boston today (`src/boston.js`)

Play the mayor of Boston from January 2026, on the Greater Boston map. Boston has a strong-mayor charter: you write the budget, and the 13-member council (nine districts, four at-large) can, since the 2021 charter change, move money between lines without raising the total; you can veto, and nine votes override you. The budget starts from the real FY2027 recommended budget ($4.9 billion, $1.73 billion for the schools; the split among other departments is estimated from the executive summary). Commercial property is taxed at the 175% maximum, the residential exemption is at its 35% maximum, and new growth runs about 2% of the levy a year ($78.1 million in FY2026, the lowest share in over a decade). Storylines: the commercial tax shift the state Senate voted down 33–5 in January 2026; federal cuts to housing vouchers; Mass and Cass; the council's amendments and your veto; BPS closures (about 46,800 students, down from 56,000 in 2017); police overtime past $100 million; White Stadium after the SJC ruling; flooding in East Boston and Charlestown; empty downtown offices; rent control after the SJC kept it off the 2026 ballot; and a fight over a bike lane. Faction shares are Boston's registration (November 2024: 39.7% Democratic, 4.3% Republican, 55.2% unenrolled). The mayor and every character are invented.

## The Chelsea School Committee (`src/school.js`, `src/school-ui.js`)

Chair the nine-member committee (eight district seats and yours, at large). The city runs itself in the background; each spring it offers the schools a budget, and you split it across eight lines (classroom teachers, special education, English learners, counselors and nurses, buildings, transportation, central office, materials) whose costs grow at different rates. Five votes adopt it; you can ask the city for more, or spend political capital on holdouts. What the money does shows up in students meeting expectations, chronic absence, teacher turnover, buses on time and the state's special-education review; a budget that falls behind costs forces a midyear freeze. Storylines: phones in school, a superintendent leaving, newcomer students placed by the state shelter system, a bus contractor that can't hire drivers, a local graduation standard after the 2024 MCAS vote, the teachers' contract and a possible (illegal) strike, a charter school's expansion, chronic absence, a hospital's career pathway, school resource officers, and in a second term the high school building. The same six philosophies apply, with school platforms, and you face voters every two years.

Real anchors (DESE, FY2026): 7,029 students, a $155.8 million foundation budget, $130.8 million in Chapter 70 aid, a $25.1 million required local contribution. How the budget splits across lines is approximate, and the indicators are simulated.

### More storylines (`src/stories2.js`)

Branching chains drawn from real Chelsea and Massachusetts issues, with invented people. Follow-ups only appear on the road you took, and the newer stories take turns with the original ones so each term mixes both.

- **City Hall (today's Chelsea):** the wholesale produce market's twelve new loading docks (jobs against trucks past a school; deny it and the lot comes up for sale); investors turning triple-deckers into short-term rentals (owner-occupied only, a 6% local excise, or no rules); a February blizzard that empties the snow budget, and who gets plowed first; families placed by the state shelter system and a hundred and twenty new students; the homeowner district's councillor pushing a larger residential exemption.
- **State House:** the federal safety review of the T and thirty days without the Orange Line; the vote on limiting emergency shelter stays and a shelter site in your district; the vice-chair's stipend; a retired couple's property-tax bill.
- **Governor:** shut the Orange Line or live with slow zones; the shelter system at seventy-five hundred families; a broken wind-turbine blade off Nantucket; a suburb that refuses MBTA Communities zoning.

### Council districts have neighborhoods

Council districts differ the way real neighborhoods do: some are blocks of owner-occupied homes, others almost all rentals, while the citywide share of homeowners stays what the simulation has. Homeowners feel the property tax about five times as sharply as renters, so a homeowner district tends to elect a fiscally conservative or Republican-leaning councillor and a rental district leans Democratic or left. When a seat turns over, the winner's leaning comes from the district's mix and from how each faction feels about City Hall. Each councillor's card shows the district's homeowner share. (Chelsea has elected a Republican state committeeman to a district council seat; the game's councillors are invented.)

### Winning on your own terms (balance)

An ideological term is scored in four parts, shown as sections on the term card: **keep your job** (council backing and at least 35% approval for a city manager; re-election for a legislator or governor), **your platform** (four goals that differ by philosophy), **your base** (your own faction at 50+ and not organizing against you) and **your weak spot** (the failure your philosophy is known for: a Libertarian city that stops working, socialist finances that don't hold, displacement under a pro-growth manager, schools under a Republican, a structural deficit under a Democrat, a mobilized faction under an independent). One star: you kept your job. Two: all but one platform goal, with your base. Three: all of it. Pragmatists keep the universal scorecard.

Abandoning your ideology costs you: your own faction expects delivery on your platform, a legislator who votes against the base on its issues loses it fast, and a base below 40 drains political capital every month and pulls its councillors away. Party-line goals need at least one real vote; skipping the issue doesn't count.

In a district that doesn't share your party, partisan voters discount you; local credibility (money brought home, constituent cases, votes with the district, and the school-funding and city-deficit crises) is what crosses party lines. The standard Republican platform loses Chelsea's district with about 30% of the vote; a Republican who works those local crises can win it.

`tools/balance/` holds the strategy simulators used to tune this (`node tools/balance/city.cjs lib smart,believer,centrist 31,32`, likewise `rep.cjs` with a district and `gov.cjs`): each plays a philosophy as a believer, a smart ideologue or a centrist and prints the result.

## Reports and challenges

- **Printable report**: from any "What did it do?" report, a one-page summary with the numbers side by side, what changed, who gained and who lost (income left after housing and bills, for the lowest, middle and highest-income fifths, renters, homeowners, parents, retirees and nurses), places, industries and why. Print it or save it as a PDF.
- **Challenges** (`src/challenges.js`): six goals to reach with the policy levers by a deadline, from easy (the Orange Line shutdown) to hard (Roxbury back to work, a soft landing). Each starts the same economy every time and paused, so you can set policies first and compare strategies; results get one to three stars and a printable summary.

## Getting around

- **Walking to the line.** For each route and place, `4_routes.mjs` averages the walk from homes spread over the place to the route's nearest stop or station (capped at 12–15 minutes, beyond which people take a bus, bike or drive to the station). Boarding costs that walk plus half the wait at each end.
- **Crowding.** Every three months the model routes each transit commuter, counts riders on each stretch of the subway, Silver Line, commuter rail and ferries, scales them up to real riders in the busiest hour, and compares that with what the line's scheduled trains carry (about 1,100 people per Red or Orange Line train, 650 Blue, 420 Green, 900 commuter rail, 85 per Silver Line bus). Above about 85% full, people wait for the next one, so waits grow. Buses are left out: at the scale of whole towns, the model's choice between parallel bus routes is too coarse to count.
- **Roads.** Greater Boston has a road network between towns; the corridor has its main roads between neighborhoods (the Tobin Bridge, the harbor tunnels, Storrow Drive, Mass Ave) plus time to find parking. Car owners drive when it's quicker. Congestion rises when more commuters drive than usual and when subway lines are down. A **congestion charge** ($12 a weekday into downtown, or into Boston in Greater Boston) counts as about 25 minutes to the drivers weighing it.

## Starting points and size

- **Start from today's numbers** sets the interest rate, a year of inflation, unemployment and the mortgage spread from `src/data/live-snapshot.js`; on the Corridor Pulse site the collector's daily figures (BLS unemployment, Boston prices and rents; FRED's federal funds and 30-year mortgage rates) replace the snapshot. Refresh the snapshot with `node simulator/tools/snapshot.mjs`.
- **2.5× the households** builds a larger economy (10,000 households in Greater Boston): small towns are less noisy, but it takes a few seconds to build and runs slower.
- Both are part of shared codes, so a shared economy replays the same way.

## Picking a role

The three offices read as paper on a desk: a folder tab names the office, decisions arrive as memos, and the invented local paper runs the headlines. On a phone the page is one column with the office on top and a tab bar at the bottom; the economy's own cards sit behind a "Show the economy underneath" button. The Explore mode keeps the ledger-style dashboard.

### Picking a role

The page opens with a lobby: run Chelsea as city manager (or replay its turning points), govern Massachusetts, serve in the Legislature for a real district, or explore the economy with no role. While a role is active an office bar stays at the top with the date, your standing, what's waiting for you (it pulses when a decision is due), play and pause, and a way back to the lobby. Each office has a briefing built from the state's own figures: how much of a town's required school spending Chapter 70 covers against the median town, aid per student, and its record on Proposition 2½ ballot questions.

## Reading the page

- **City view** (`src/city.js`, the ▶ button above the map) plays a day in the life of the region, one day per month of the economy. Every working household (up to 2,600 figures) leaves home at its own time, walks to a stop, waits as long as the line's rush-hour frequency says, rides the lines the model's fastest route uses (changing where it changes), or drives along the road network, and comes home after its shift; hospitals, the airport and shops also run evening and overnight shifts, part-time parents come home early, remote workers stay home, and people out of work run errands at midday. Trains, buses and ferries run along their real paths as often as the schedule says, less at night; a shut line runs yellow shuttle buses. Night falls from about 7:30 pm. Riders walk to their line's real station or nearest stop, and wait longer where trains are too full to board; drivers slow down in rush-hour traffic; parents stop at childcare or school on the way (the region's education employers stand in for centers and schools; schools close in July and August). Click a figure to follow it: its route, what it's doing now, where it lives and works, and a button to follow the household's story.
- **3D** (a map layer) draws buildings as boxes rising to their modeled heights: the office district, new towers, labs and homes, and the existing housing. At night in city view, homes light up where people are home and offices only where space is in use.

- **Charts**: output, inflation, unemployment, interest rate, inequality, typical rent, home prices (with the mortgage rate and how many own), households (real-world equivalent) and government debt.
- **Headline tiles** above the map: unemployment, inflation, rent, households, new homes and empty offices (real-world equivalents, scaled from the model's households).
- **The map** (`src/map.js`): pick a measure from *Color by*; turn households, firms, buildings, colleges, transit, moves and names on and off (remembered in the browser); ⤢ opens it full screen (Esc closes). Sizes use one blue scale; *Moving* and *Population change* use blue for growth and red for decline. The legend says what the color means and shows only the symbols that are on, and beneath it the five highest and lowest places link to their details. The neighborhood shading is drawn once per month into an off-screen layer, so the animation stays smooth with 4,000 households.
- **Policy sections** fold away; on a phone the dashboard comes first and the policies below it.

## "What did it do?" (`src/report.js`)

When you trigger a shock, three shadow economies start alongside yours: the same economy without the shock, and a twin pair with different luck (with and without). After a few months the report compares them. An effect is reported only when both pairs move the same way and by more than they disagree; everything else is listed as too small to tell apart from chance. While comparing policies A and B, a twin pair with different luck plays the same role.

## Compare policies (`src/duel.js`)

The *Compare policies* view runs the economy forward twice from the current month, once without a policy and once with it (rent cap, eviction protections, vouchers, the MBTA Communities law, affordable childcare, fare-free transit, job training, nursing, basic income, a higher minimum wage, a higher income tax or more government spending), for 2, 5 or 10 years. It runs in small slices so the page keeps working, shows the first pair as soon as it finishes, then runs a second pair with different luck: a difference gets a ✓ only when both pairs move the same way. The result is a headline, four small charts (both futures on the same axes), and a table of unemployment, rent, rent burden, evictions, money left for the lowest and middle fifths, inflation, homes built, home prices, inequality, government debt and population. *Turn it on in my economy* switches the policy on; *Watch it month by month* opens the A and B comparison with the policy in B.

## World events (live from Corridor Pulse)

Five shocks drawn from the news Corridor Pulse watches: **Red Sea closed** (freight and fuel up about 25%, fading over nine months; factory parts late), **a wider war abroad** (oil up 40% over a year; travel and business investment pull back), **a cold snap with a gas squeeze** (energy up 60% for a winter), **the Everett LNG terminal offline** (energy up 30% over six months) and **a port strike** (Conley Terminal and the fuel docks shut two months). On the Corridor Pulse site and athousandhouseholds.com, `live.js` reads `/api/shipping`, `/api/world` and `/api/home`: when Bab el-Mandeb or Suez traffic is down sharply, conflict reporting surges or a country's risk score jumps, or New England is burning oil for power or a cold-weather alert is out, the matching button is tagged **Live** with the reason, the lobby offers it as "Play what's really happening", and *Start from Chelsea today* runs it. Corridor Pulse's "What changed" items for those events carry a **Try it** link straight into the scenario (`#shock=redsea` and so on).

## Follow a family (`src/family.js`)

Pick who to follow: a Chelsea renter, a family with young children, a nurse, a retiree, a family from abroad, any renter or anyone. The card shows their income and rent over the years, their month in dollars (take-home pay, housing, childcare, getting around, everything else, and what's left), and a diary that adds the changes a family would notice to the model's own story: rent increases of 4% or more, falling behind and catching up on rent, raises and cut hours at the same job, three months of rent saved, and a short "a year on" note every year.

## Files

```
simulator/
  build.mjs              builds index.html (Netlify page) and, with --standalone, dist/standalone.html
  index.html             the built page (committed, because the site has no build step)
  src/
    page.html            markup and styles
    model.js             the economy
    map.js               the map canvas (neighborhood shading, dots, lines, zoom)
    report.js            industries card and "What did it do?"
    family.js            follow one household: who to follow, their month in dollars, a diary
    duel.js              compare policies: two futures from today, checked with different luck
    share.js             scenario codes and links
    history-check.js     2019–2024 replay and chart
    tour.js              guided tour
    ui.js                the dashboard: controls, charts, saving, the main loop
    site.js              Netlify only: Leaflet street map, live MBTA, Corridor Pulse data
    site.css             Netlify only styles
    data/
      corridor.js        13 corridor neighborhoods (BPDA, Census QuickFacts, Zumper)
      corridor-geo.js    their boundaries (Code for Germany's Click That 'Hood; ZCTA 02150)
      greater-boston.js  178 towns, boundaries, network, rail lines (generated by tools/)
      routes.js          every MBTA route that runs in the weekday rush, from the MBTA's GTFS schedule: shape, wait, hops (tools/4_routes.mjs)
      live-snapshot.js   today's numbers for "Start from today's numbers" (tools/snapshot.mjs)
      history.js         2019–2024 real data and events
      colleges.js        49 universities, colleges and community colleges (approximate enrollment); where labs cluster
  tests/                 node --test: stability, people, determinism, saves, shocks, history; stress.cjs: 20-year policy stress runs; money.cjs: the economy's books
  tools/                 Python scripts that regenerate data/greater-boston.js
```

The source files are plain scripts that share one scope; `build.mjs` concatenates them in a fixed order inside one function. Tests load them the same way (`tests/helpers.cjs`).

## Build and test

```sh
npm test            # collector + simulator tests (about a minute)
npm run build:sim   # rebuild simulator/index.html
npm run test:stress # 20-year runs of 4 policy scenarios x 5 seeds; fails on impossible states and on money appearing or vanishing (about 9 minutes)
SWEEP=1 npm run test:stress   # plus 10 risky policy combinations (the nightly sweep)
node simulator/build.mjs --standalone   # also writes dist/standalone.html (no street map; e.g. for a claude.ai artifact)
```

Commit the rebuilt `index.html`; Netlify publishes the folder as it is.

No settings or `.env` file are needed to build, test or play.

## Saving and loading

A save (`serialize`/`deserialize` in `src/model.js`) keeps the whole economy: every household and business, policies, history, running shocks with the months they have left, the seawall's start month, hospital names and beds, and when the rent fund last helped each household. Loading a save, or cloning a game for "Compare policies", gives the same economy as playing on would.

Older saves still load. A seawall saved as "not started" stays not started, hospitals missing from an old save get their real names back (in the same order as a new game, with no random numbers), and households the rent fund never helped can still get help.

Shocks now last exactly as long as their news story says: "Tech downturn" runs 18 months whether you keep playing or save and reload. Before, each shock lost a month when it started and another on every load.

## Data

| What | Source | Notes |
|---|---|---|
| Corridor incomes, households, renters | BPDA *Boston in Context: Neighborhoods* (2017–2021 ACS); Census QuickFacts (Chelsea) | |
| Corridor starting rents | Zumper via Boston.com (winter 2020); Chelsea: Census median gross rent | |
| Corridor industry mix | Chelsea: 2017 ES-202; Boston neighborhoods: estimates | |
| MBTA Communities list, boundaries, stations, rail lines | MassGIS, via [xixierin/mbta-typologies](https://github.com/xixierin/mbta-typologies) | |
| Routes, stops, schedules, shapes | MBTA GTFS, Fall 2026 (version D, October 21, 2026) | weekday morning rush |
| Town population, renter share, rent burden, home values, zoning compliance | Census ACS 5-year and the state, via [reframe-biker/mahousing](https://github.com/reframe-biker/mahousing) | |
| Town median income and households | 2023 ACS, from Wikipedia's table | about 65 towns whose rows looked wrong are estimated from home values |
| Jobs by town and industry | 2017 ES-202, via [MAPC DataCommon](https://github.com/MAPC/datacommon) | maritime, airport and tourism shares are estimates |
| Colleges and enrollment | the institutions' public figures | approximate |
| Flood exposure | rough estimates from Climate Ready Boston and state flood maps | illustrative, not official |
| Ages | roughly Massachusetts householder ages | the same mix everywhere |
| Car ownership in the corridor | approximate ACS neighborhood figures | |
| Childcare prices | Playground's 2026 Massachusetts survey (state averages by age) | scaled by local rents |
| Today's numbers | Mass. EOLWD and BLS (unemployment, Boston prices and rents), Federal Reserve, 30-year mortgage average | snapshot dated in the file |
| Schools | modeled from town income and spending | not test scores |
| Evictions | calibrated to roughly 1–2% of renters a year | |
| Unemployment 2019–2024 | BLS LAUS, Boston-Cambridge-Newton, via FRED | |
| Prices 2019–2024 | BLS CPI-U, Boston-Cambridge-Newton (CUUSA103SA0), via FRED | |
| Live unemployment and prices | BLS public API, fetched daily by the collector | |
| House and Senate districts | MassGIS HOUSE2021 and SENATE2021 shapefiles (in force since the 2022 election), via `tools/ma_districts.py` | shares of each town by area |
| School finance by town | DESE, FY2026 Chapter 70 district summary (foundation enrollment and budget, required contribution, Chapter 70 aid, required net school spending), via `tools/ma_finance.py` | 232 towns with their own districts; regional-district towns keep estimates |
| Proposition 2½ debt-exclusion votes | DLS, every vote since 1988 with yes and no counts, via `tools/ma_finance.py` | per-town pass rates shift override odds |
| Proposition 2½ levy limits | DLS Excess Levy Capacity and Override Capacity, FY2007–FY2026 (`MA_LEVY`, latest year per town: levy, limit, excess capacity, ceiling, assessed value, levy ten years earlier) | the real levy sizes every town's budget; the limit and the 2.5% ceiling bind |
| Chelsea FY2027 budget | City Manager's budget letter (April 28, 2026) and the city's OpenGov site: $272.4M by function (education $159.4M, public safety $35.2M, state assessments $26.8M, benefits $21.6M, public works $10.7M, general government $9.5M, health & human services $3.7M, debt $3.0M, other $2.4M) and by revenue (cherry sheet $146.6M, taxes $104.6M, free cash $4.5M, local receipts); FY2026 final for comparison | Chelsea's starting budget, line by line |
| Statewide cherry sheets FY2010–FY2027 | DLS cherry sheet receipts by year (`MA_CS`: total, Chapter 70, UGGA, charter reimbursement) | the governor's briefing on how aid has grown |
| Statewide cherry sheets FY2027 | DLS Final Municipal and Regional School Cherry Sheet estimates (July 2026): Chapter 70 $6.70B to municipalities and $0.96B to regionals, UGGA $1.363B, charter reimbursement $188M, MBTA assessments $203M | used in the governor's budget |

Starting rents outside the corridor, car ownership and travel times are modeled, not measured.

### Regenerating Greater Boston data

```sh
cd simulator/tools
sh fetch_inputs.sh      # clones the three source repositories into input/
python3 1_towns.py      # towns, incomes, households, community types
python3 2_network.py    # transit lines, buses, ferries, roads
python3 3_emit.py       # writes ../src/data/greater-boston.js
node 4_routes.mjs       # writes ../src/data/routes.js from the MBTA schedule in input/gtfs
```

**Transit** comes from the MBTA's own GTFS schedule (`fetch_inputs.sh` downloads it; the built page uses the Fall 2026 feed, version D). For a weekday, `4_routes.mjs` takes every subway, commuter rail, bus and ferry route that runs between 7 and 9 in the morning; for each pattern that runs then (branches, expresses and short trips included) it follows one mid-rush trip stop by stop, noting which town or neighborhood each stop is in and the scheduled minutes between them. The wait to board is half the rush-hour headway, capped at 15 minutes (people time their trips to infrequent service). Routes that don't run in the rush (the CapeFLYER, event trains, seasonal boats) are left out. In Greater Boston, neighboring towns that no MBTA bus links are joined by slower regional buses and rides.

`wiki_income.csv` is the income table as copied; edits there flow through to the towns.

### Regenerating the Massachusetts map

```sh
cd simulator/tools
python3 ma_build.py     # all 351 towns: boundaries, incomes, households, jobs, neighbors, roads -> ../src/data/massachusetts.js
python3 ma_gov.py       # forms of government (input/ma_forms_mma_2020.csv) -> ../src/data/ma-gov.js
node 4_routes.mjs       # also writes the statewide (ma) hops and walking times
```

For the 112 towns with a 2023 ACS income row, incomes are used as published; for the other 239, `ma_build.py` estimates median income from home values, renter share and rent burden with a regression trained on the published towns (typical error about 7% on held-out towns), lowered for the Cape and Islands and the big college towns where seasonal homes or students skew home values.

## Limits

This is a laboratory for intuition, not a forecast. With 4,000 households, a small town holds only a handful, so the map blends small towns' rates toward the regional average. Its normal unemployment is about 4–4.5% in Greater Boston and 5% in the corridor, which includes Roxbury and Chelsea (Boston's is lower, around 3–3.5%), and it recovers from shocks on its own schedule; the history check shows where it is close and where it is off. Its calibration knobs are `U_STAR` (where the central bank and wage setters see full employment), `SEARCH` (openings a job seeker looks at each month) and `SAV0` (months of income households start with) at the top of `model.js`.

## Screen checks

`npm run test:screens` builds the page and opens it in a real browser (Playwright's Chromium) at phone and
desktop sizes: the main page, how to play and feedback; Chelsea from the Start here card to a decision;
Boston, the School Committee and the Legislature; the Governor; and the economist's screen. Each check also
fails if any page error appears or the page scrolls sideways.

## Hosting

See `HOSTING.md`: `dist/a-thousand-households.html` is one complete page for any web host.
