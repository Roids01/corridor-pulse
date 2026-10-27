// households, median income (ACS), renter share, typical rent ($/mo), share of jobs located here, and the industry mix of those jobs
// industry mix order: health, education, tech/finance/professional, shops & food, construction, manufacturing, maritime, government & other, airport & tourism.
// noCar: share of households without a car (approximate, from ACS neighbourhood figures).
// flood: rough share of homes exposed to a severe coastal flood with about a foot of sea level rise (estimated from Climate Ready Boston maps).
// Chelsea's mix is from 2017 state ES-202 data; the Boston neighbourhoods' mixes are estimates.
const CORRIDOR=[
 {id:'chelsea',noCar:0.3,name:'Chelsea',hh:13716,median:72179,renter:0.74,rent:1956,jobs:0.08,sj:[0.1398, 0.0775, 0.169, 0.1602, 0.012, 0.0805, 0.0325, 0.2995, 0.0291],flood:0.25},
 {id:'eastboston',noCar:0.36,name:'East Boston',hh:16925,median:71520,renter:0.747,rent:2000,jobs:0.08,sj:[0.08, 0.03, 0.06, 0.15, 0.06, 0.03, 0.08, 0.16, 0.35],flood:0.3},
 {id:'charlestown',noCar:0.25,name:'Charlestown',hh:9278,median:140846,renter:0.514,rent:2500,jobs:0.04,sj:[0.25, 0.03, 0.2, 0.13, 0.07, 0.03, 0.07, 0.2, 0.02],flood:0.15},
 {id:'northend',noCar:0.5,name:'North End',hh:5732,median:107574,renter:0.752,rent:2300,jobs:0.02,sj:[0.05, 0.02, 0.15, 0.45, 0.05, 0.02, 0.06, 0.15, 0.05],flood:0.12},
 {id:'westend',noCar:0.5,name:'West End',hh:3742,median:135210,renter:0.808,rent:3000,jobs:0.05,sj:[0.55, 0.05, 0.15, 0.09, 0.03, 0.02, 0, 0.1, 0.01],flood:0.03},
 {id:'beaconhill',noCar:0.52,name:'Beacon Hill',hh:4981,median:123570,renter:0.641,rent:2400,jobs:0.02,sj:[0.1, 0.05, 0.3, 0.17, 0.03, 0.02, 0, 0.3, 0.03],flood:0},
 {id:'downtown',noCar:0.55,name:'Downtown',hh:4946,median:109697,renter:0.61,rent:3330,jobs:0.26,sj:[0.05, 0.06, 0.52, 0.08, 0.04, 0.01, 0.03, 0.15, 0.06],flood:0.1},
 {id:'backbay',noCar:0.45,name:'Back Bay',hh:9814,median:110403,renter:0.704,rent:3000,jobs:0.14,sj:[0.06, 0.05, 0.45, 0.17, 0.04, 0.01, 0, 0.14, 0.08],flood:0.05},
 {id:'southend',noCar:0.42,name:'South End',hh:16082,median:100978,renter:0.657,rent:2900,jobs:0.06,sj:[0.3, 0.05, 0.15, 0.24, 0.07, 0.03, 0, 0.15, 0.01],flood:0.05},
 {id:'fenway',noCar:0.6,name:'Fenway',hh:11172,median:44284,renter:0.912,rent:2440,jobs:0.06,sj:[0.15, 0.35, 0.1, 0.22, 0.03, 0.02, 0, 0.1, 0.03],flood:0.03},
 {id:'longwood',noCar:0.55,name:'Longwood',hh:223,median:55000,renter:0.915,rent:2440,jobs:0.13,sj:[0.75, 0.15, 0.03, 0.04, 0.01, 0, 0, 0.02, 0],flood:0},
 {id:'missionhill',noCar:0.5,name:'Mission Hill',hh:6211,median:50087,renter:0.915,rent:1890,jobs:0.02,sj:[0.3, 0.15, 0.05, 0.24, 0.05, 0.02, 0, 0.18, 0.01],flood:0},
 {id:'roxbury',noCar:0.42,name:'Roxbury',hh:20616,median:37884,renter:0.755,rent:2200,jobs:0.04,sj:[0.2, 0.15, 0.08, 0.19, 0.1, 0.04, 0, 0.23, 0.01],flood:0},
 // Chelsea's neighboring cities, whole (ACS households, income, rent and car-free shares; industry mixes from the state's ES-202 by town).
 // Their jobs are on the same scale as the Boston neighborhoods' (real job counts, ES-202: Cambridge 124,000, Somerville 27,000, Malden 13,500, Everett 12,300,
 // Revere 10,400, Winthrop 2,100; downtown Boston's 0.26 stands for roughly 200,000), so people here commute into Boston and Cambridge as they do.
 {id:'everett',noCar:0.255,name:'Everett',hh:17007,median:79658,renter:0.642,rent:2180,jobs:0.016,sj:[0.1132, 0, 0.1868, 0.2211, 0.0886, 0.0669, 0.0102, 0.2813, 0.0319],flood:0.1,town:1},
 {id:'revere',noCar:0.186,name:'Revere',hh:21647,median:81121,renter:0.49,rent:2120,jobs:0.0135,sj:[0.1548, 0, 0.1235, 0.3002, 0.0451, 0, 0.0026, 0.322, 0.052],flood:0.25,town:1},
 {id:'winthrop',noCar:0.104,name:'Winthrop',hh:8539,median:106357,renter:0.431,rent:2290,jobs:0.003,sj:[0.1285, 0, 0.1123, 0.2307, 0.1276, 0, 0.001, 0.3349, 0.065],flood:0.4,town:1},
 {id:'malden',noCar:0.222,name:'Malden',hh:32285,median:95298,renter:0.574,rent:2270,jobs:0.0175,sj:[0.2061, 0.0899, 0.1435, 0.137, 0.0496, 0.0935, 0, 0.251, 0.0294],flood:0.03,town:1},
 {id:'somerville',noCar:0.266,name:'Somerville',hh:39745,median:127056,renter:0.664,rent:2850,jobs:0.035,sj:[0.203, 0, 0.2076, 0.2435, 0.0264, 0.0363, 0, 0.2355, 0.0478],flood:0.03,town:1},
 {id:'cambridge',noCar:0.266,name:'Cambridge',hh:47414,median:124200,renter:0.664,rent:3030,jobs:0.16,sj:[0.0907, 0.2375, 0.418, 0.1111, 0.0099, 0.0259, 0, 0.0785, 0.0283],flood:0.05,town:1}
];
if(typeof module!=='undefined')module.exports={CORRIDOR};
