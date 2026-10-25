// Universities, colleges and community colleges in Greater Boston and the corridor.
// t: research university, college (four-year), cc (community college). s: approximate enrolment (students).
// gb: the town it is in (Greater Boston map); cz: the corridor neighbourhood, when it is on the corridor map.
// Locations and enrolments are approximate, from the institutions' public figures.
const COLLEGES=[
 {n:'Harvard University',t:'research',s:25000,lat:42.3770,lon:-71.1167,gb:'cambridge'},
 {n:'MIT',t:'research',s:11900,lat:42.3601,lon:-71.0942,gb:'cambridge'},
 {n:'Boston University',t:'research',s:37000,lat:42.3505,lon:-71.1054,gb:'boston',cz:'fenway'},
 {n:'Northeastern University',t:'research',s:28000,lat:42.3398,lon:-71.0892,gb:'boston',cz:'fenway'},
 {n:'Longwood medical schools',t:'research',s:4000,lat:42.3359,lon:-71.1049,gb:'boston',cz:'longwood'},
 {n:'MCPHS University',t:'college',s:4000,lat:42.3367,lon:-71.1018,gb:'boston',cz:'longwood'},
 {n:'Simmons University',t:'college',s:5800,lat:42.3390,lon:-71.0997,gb:'boston',cz:'fenway'},
 {n:'Emmanuel College',t:'college',s:2000,lat:42.3410,lon:-71.1020,gb:'boston',cz:'fenway'},
 {n:'MassArt',t:'college',s:2000,lat:42.3374,lon:-71.0990,gb:'boston',cz:'fenway'},
 {n:'Wentworth Institute of Technology',t:'college',s:4000,lat:42.3366,lon:-71.0950,gb:'boston',cz:'missionhill'},
 {n:'Berklee',t:'college',s:7000,lat:42.3466,lon:-71.0870,gb:'boston',cz:'backbay'},
 {n:'Emerson College',t:'college',s:5800,lat:42.3522,lon:-71.0654,gb:'boston',cz:'downtown'},
 {n:'Suffolk University',t:'college',s:6500,lat:42.3586,lon:-71.0619,gb:'boston',cz:'beaconhill'},
 {n:'MGH Institute of Health Professions',t:'college',s:1600,lat:42.3750,lon:-71.0545,gb:'boston',cz:'charlestown'},
 {n:'UMass Boston',t:'research',s:15700,lat:42.3135,lon:-71.0386,gb:'boston'},
 {n:'Bunker Hill Community College',t:'cc',s:9000,lat:42.3742,lon:-71.0695,gb:'boston',cz:'charlestown'},
 {n:'Bunker Hill CC, Chelsea campus',t:'cc',s:1500,lat:42.3916,lon:-71.0346,gb:'chelsea',cz:'chelsea'},
 {n:'Roxbury Community College',t:'cc',s:2500,lat:42.3313,lon:-71.0955,gb:'boston',cz:'roxbury'},
 {n:'Boston College',t:'research',s:15000,lat:42.3355,lon:-71.1685,gb:'newton'},
 {n:'Tufts University',t:'research',s:13000,lat:42.4075,lon:-71.1190,gb:'medford'},
 {n:'Lesley University',t:'college',s:4500,lat:42.3830,lon:-71.1190,gb:'cambridge'},
 {n:'Brandeis University',t:'research',s:5500,lat:42.3657,lon:-71.2597,gb:'waltham'},
 {n:'Bentley University',t:'college',s:5300,lat:42.3870,lon:-71.2210,gb:'waltham'},
 {n:'Babson College',t:'college',s:3600,lat:42.2967,lon:-71.2650,gb:'wellesley'},
 {n:'Wellesley College',t:'college',s:2400,lat:42.2936,lon:-71.3059,gb:'wellesley'},
 {n:'MassBay Community College',t:'cc',s:5500,lat:42.3053,lon:-71.2788,gb:'wellesley'},
 {n:'Quincy College',t:'cc',s:4000,lat:42.2510,lon:-71.0040,gb:'quincy'},
 {n:'UMass Lowell',t:'research',s:17000,lat:42.6545,lon:-71.3247,gb:'lowell'},
 {n:'Middlesex Community College',t:'cc',s:7000,lat:42.6440,lon:-71.3130,gb:'lowell'},
 {n:'Northern Essex Community College',t:'cc',s:5000,lat:42.7840,lon:-71.1080,gb:'haverhill'},
 {n:'Merrimack College',t:'college',s:6000,lat:42.6693,lon:-71.1225,gb:'northandover'},
 {n:'North Shore Community College',t:'cc',s:5000,lat:42.4614,lon:-70.9478,gb:'lynn'},
 {n:'Salem State University',t:'college',s:7000,lat:42.5045,lon:-70.8920,gb:'salem'},
 {n:'Endicott College',t:'college',s:5000,lat:42.5503,lon:-70.8462,gb:'beverly'},
 {n:'Gordon College',t:'college',s:1800,lat:42.5895,lon:-70.8230,gb:'wenham'},
 {n:'Framingham State University',t:'college',s:5000,lat:42.2984,lon:-71.4363,gb:'framingham'},
 {n:'WPI',t:'research',s:7400,lat:42.2746,lon:-71.8063,gb:'worcester'},
 {n:'Clark University',t:'research',s:4000,lat:42.2510,lon:-71.8236,gb:'worcester'},
 {n:'College of the Holy Cross',t:'college',s:3200,lat:42.2378,lon:-71.8077,gb:'worcester'},
 {n:'Worcester State University',t:'college',s:6000,lat:42.2681,lon:-71.8445,gb:'worcester'},
 {n:'MCPHS University, Worcester',t:'college',s:1500,lat:42.2690,lon:-71.8000,gb:'worcester'},
 {n:'Quinsigamond Community College',t:'cc',s:7000,lat:42.3110,lon:-71.7960,gb:'worcester'},
 {n:'Fitchburg State University',t:'college',s:5000,lat:42.5875,lon:-71.8189,gb:'fitchburg'},
 {n:'Bridgewater State University',t:'college',s:9500,lat:41.9887,lon:-70.9690,gb:'bridgewater'},
 {n:'Stonehill College',t:'college',s:2500,lat:42.0560,lon:-71.0800,gb:'easton'},
 {n:'Wheaton College',t:'college',s:1800,lat:41.9670,lon:-71.1830,gb:'norton'},
 {n:'Massasoit Community College',t:'cc',s:6000,lat:42.0640,lon:-71.0010,gb:'brockton'},
 {n:'Bristol Community College',t:'cc',s:6500,lat:41.7160,lon:-71.1200,gb:'fallriver'},
 {n:'Massachusetts Maritime Academy',t:'college',s:1700,lat:41.7400,lon:-70.6200,gb:'bourne'}];
// where offices and labs cluster: the share of new workspace that is lab space, by place
const LAB_SHARE={cambridge:0.6,longwood:0.8,fenway:0.35,boston:0.3,watertown:0.5,waltham:0.4,lexington:0.5,bedford:0.4,somerville:0.4,woburn:0.3,burlington:0.3,charlestown:0.3,downtown:0.15,backbay:0.1,worcester:0.2,lowell:0.2,newton:0.15,needham:0.2};
// a point in the business district where office towers stand, when it is not the centre of the area
const CORE_POINT={boston:[-71.0570,42.3555],cambridge:[-71.0860,42.3625],downtown:[-71.0570,42.3555],backbay:[-71.0790,42.3490],worcester:[-71.8020,42.2626],quincy:[-71.0020,42.2510],lowell:[-71.3100,42.6450]};
if(typeof module!=='undefined')module.exports={COLLEGES,LAB_SHARE,CORE_POINT};
