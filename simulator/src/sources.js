// ---- where the numbers come from: every key figure, its source, and how solid it is ----
const SRC_KIND={o:['Official','Taken from a public record'],c:['Calibrated','Set so the simulation lands near real figures'],e:['Estimated','A reasoned approximation; real figures welcome'],s:['Simulated','How the game works, not a measurement'],i:['Invented','Made up for the story']};
const SRC_ROWS=[
  ['city','Chelsea’s budget: $272.4 million ($156.2 million schools, $116.1 million city), with a $4.5 million reserve draw','City Manager’s proposed FY2027 budget','o'],
  ['city','The city manager’s powers: hiring on merit and fitness, 30 days for the council to reject board appointments, 7 votes to remove','Chelsea City Charter, Sections 4-1 and 4-2','o'],
  ['city','11 councillors: 8 by district, 3 at large','City of Chelsea','o'],
  ['city','Community Preservation: adopted 2016 with 66.5%, a 1.5% surcharge','City of Chelsea','o'],
  ['city','Proposition 2½, budgets the council can cut but not raise, state aid','State law and the Division of Local Services','o'],
  ['city','Website and app accessibility deadlines (April 26, 2027 and 2028)','U.S. Justice Department rule, as extended in April 2026','o'],
  ['city','The state’s 30% renovation rule for access','521 CMR 3.3, Architectural Access Board','o'],
  ['city','Neighborhoods, council districts and street names','City maps and lists','o'],
  ['city','311 volume and its seasons','A per-household rate and typical seasonal patterns','c'],
  ['city','Boston’s budget: $4.8 billion (FY2026) and $4.9 billion recommended (FY2027); the 2021 charter change','City of Boston budget documents','o'],
  ['city','The “getting around” access score and what curb ramps do to it','Game design','s'],
  ['school','School budget $156.2 million; special education about $22.7 million','Chelsea budgets FY2023 to FY2027 (special education and pupil services)','o'],
  ['school','Chapter 70 aid, foundation budget and required local contribution','Department of Elementary and Secondary Education, FY2026','o'],
  ['school','Students meeting expectations: 18% reading, 20% math','2025 MCAS results','o'],
  ['school','About 6,100 students in Chelsea’s schools; 7,029 counted for state aid','District enrollment and DESE foundation enrollment','o'],
  ['school','Students placed outside the district, cost per placement, reimbursement threshold','Approximations for an urban Massachusetts district','e'],
  ['school','Circuit breaker: up to 75%, a year later, subject to appropriation','State special-education reimbursement program','o'],
  ['school','Chronic absence, teacher turnover, buses on time','Plausible starting values','s'],
  ['gov','The FY2026 state budget and revenue','The signed budget and the consensus revenue agreement; some lines split by estimate (the game marks which)','c'],
  ['gov','Chapter 70 aid for every district; Proposition 2½ override history','DESE FY2026 and the Division of Local Services','o'],
  ['gov','Forms of government for all 351 cities and towns','Massachusetts Municipal Association directory, 2020–21','o'],
  ['gov','14 counties, their seats and what’s left of county government','A county table prepared for the game, and state records','o'],
  ['gov','The RIDE’s on-time rate and unfilled personal care hours','Plausible starting values; the programs are real','e'],
  ['gov','The state’s website accessibility deadline: April 26, 2027','U.S. Justice Department rule, as extended in April 2026','o'],
  ['rep','160 House and 40 Senate districts, with their towns','Massachusetts legislative districts','o'],
  ['rep','How bills move: committees, reporting deadlines, conference','Joint rules of the Legislature, simplified','c'],
  ['all','Births and deaths: statewide about 11 births and 7 deaths per 1,000 people a year (Massachusetts: about 10 and 9). Chelsea’s younger households likely have more births than the game gives them','Calibrated to U.S. life tables and typical birth rates','c'],
  ['all','Households: wages, rents, jobs, moves, ages','Calibrated to Census medians and unemployment near 4 to 5%','c'],
  ['all','Approval, political capital, factions and how much each choice moves them','Game design, tuned so a steady official lands near half approval','s'],
  ['all','Six-month forecasts','The game’s own simulation, run forward on copies','s'],
  ['all','Every official, staffer, resident and scene','Invented, including the community organizations','i']];
function srcHTML(job){const rows=SRC_ROWS.filter(r=>r[0]===job||r[0]==='all');
  return'<details class="src-page"><summary>Where the numbers come from</summary><p class="note">Each figure, its source, and how solid it is. Official numbers come from public records; simulated ones are how the game works.</p><table class="src-t"><thead><tr><th scope="col">What</th><th scope="col">Source</th><th scope="col">How solid</th></tr></thead><tbody>'+
    rows.map(r=>'<tr><td>'+r[1]+'</td><td>'+r[2]+'</td><td><span class="src-k src-'+r[3]+'" title="'+SRC_KIND[r[3]][1]+'">'+SRC_KIND[r[3]][0]+'</span></td></tr>').join('')+'</tbody></table></details><p class="note src-priv">Privacy: on athousandhouseholds.com we count visits with Cloudflare Web Analytics, which uses no cookies and collects no personal information. Your game is saved only in your own browser. Feedback you choose to send is stored so we can improve the game.</p>';}
if(typeof module!=='undefined'&&module.exports)Object.assign(module.exports,{srcHTML,SRC_ROWS});
