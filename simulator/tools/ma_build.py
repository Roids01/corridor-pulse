# Builds ../src/data/massachusetts.js: all 351 cities and towns, their boundaries, neighbours, roads and regional buses.
# Run after fetch_inputs.sh (and 1_towns.py, whose income table it reuses). Transit (MBTA routes) comes from 4_routes.mjs.
#   python3 ma_build.py
import json, csv, math, collections, itertools
from sectors import mix
km = lambda a, b: math.hypot((a[0]-b[0])*81.9, (a[1]-b[1])*111.2)
ID = lambda n: n.lower().replace(' ', '').replace('-', '')
HUB = (-71.0589, 42.3601)

def rdp(pts, eps):
    if len(pts) < 3: return pts
    (x1, y1), (x2, y2) = pts[0], pts[-1]; dx, dy = x2-x1, y2-y1; n = math.hypot(dx, dy) or 1e-12
    dm, ix = 0, 0
    for i in range(1, len(pts)-1):
        d = abs(dy*pts[i][0]-dx*pts[i][1]+x2*y1-y2*x1)/n
        if d > dm: dm, ix = d, i
    if dm > eps: return rdp(pts[:ix+1], eps)[:-1]+rdp(pts[ix:], eps)
    return [pts[0], pts[-1]]
def area(r): return sum(r[i-1][0]*r[i][1]-r[i][0]*r[i-1][1] for i in range(len(r)))/2
def inpoly(x, y, poly):
    c = False; j = len(poly)-1
    for i in range(len(poly)):
        xi, yi = poly[i]; xj, yj = poly[j]
        if (yi > y) != (yj > y) and x < (xj-xi)*(y-yi)/(yj-yi)+xi: c = not c
        j = i
    return c
def title(s):
    small = {'by', 'the', 'of'}
    return ' '.join(w.capitalize() if i == 0 or w.lower() not in small else w.lower() for i, w in enumerate(s.replace('-', ' - ').split())).replace(' - ', '-')

# ---- towns: every municipality in the state boundary file ----
mbta = {x['properties']['municipal'].upper(): x['properties']['municipal'] for x in json.load(open('input/mbta_communities.geojson'))['features']}
towns = {}
for f in json.load(open('input/ma-towns.geojson'))['features']:
    p = f['properties']; up = p['massgis_name']
    nm = mbta.get(up) or ('Boston' if up == 'BOSTON' else 'Manchester' if up.startswith('MANCHESTER') else title(up.lower()))
    g = f['geometry']; polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
    rings = []
    for poly in polys:
        r = [(round(x, 4), round(y, 4)) for x, y in poly[0]]
        if r[0] == r[-1]: r = r[:-1]
        far = max(range(len(r)), key=lambda i: km(r[0], r[i])); s = rdp(r[:far+1], 0.0024)[:-1]+rdp(r[far:]+[r[0]], 0.0024)[:-1]
        if len(s) >= 4 and abs(area(s)) > 4e-6: rings.append(s)
    big = max((poly[0] for poly in polys), key=lambda r: abs(area(r)))
    A = area(big); cx = sum((big[i-1][0]+big[i][0])*(big[i-1][0]*big[i][1]-big[i][0]*big[i-1][1]) for i in range(len(big)))/(6*A); cy = sum((big[i-1][1]+big[i][1])*(big[i-1][0]*big[i][1]-big[i][0]*big[i-1][1]) for i in range(len(big)))/(6*A)
    if not rings: rings = [[(round(x, 4), round(y, 4)) for x, y in big[::max(1, len(big)//12)]]]
    towns[nm] = {'name': nm, 'geoid': p['GEOID'], 'rings': rings, 'full': [poly[0] for poly in polys], 'c': (cx, cy), 'isMBTA': up in mbta or up == 'BOSTON'}
print('towns', len(towns), 'MBTA communities', sum(t['isMBTA'] for t in towns.values()))
assert len(towns) == 351, len(towns)

# ---- people and homes: state data per town; incomes measured (ACS, via the Greater Boston build) or estimated ----
gb = json.load(open('towns_built.json'))
for t in towns.values():
    d = json.load(open('input/towns/%s.json' % t['geoid'])); m = d['metrics']
    t['pop'] = d['population']; t['county'] = d.get('county'); t['renter'] = (m.get('renter_share_pct') or 25)/100; t['burden'] = m.get('rent_burden_pct'); t['hv'] = m.get('median_home_value') or 350000; t['mbtaStatus'] = d.get('mbta_status')
    if t['name'] in gb: t.update({k: gb[t['name']][k] for k in ('inc', 'hh', 'incSrc', 'rent', 'cat')})
# the same fit 1_towns.py uses: log income from log home value and renter share, fitted on towns with measured incomes
good = [t for t in towns.values() if t.get('incSrc') == 'acs']
def solve(X, Y):
    n = len(X[0]); A = [[sum(x[i]*x[j] for x in X) for j in range(n)] for i in range(n)]; b = [sum(x[i]*y for x, y in zip(X, Y)) for i in range(n)]
    for i in range(n):
        for j in range(i+1, n):
            f = A[j][i]/A[i][i]; A[j] = [a-f*c for a, c in zip(A[j], A[i])]; b[j] -= f*b[i]
    x = [0]*n
    for i in reversed(range(n)): x[i] = (b[i]-sum(A[i][j]*x[j] for j in range(i+1, n)))/A[i][i]
    return x
beta = solve([(1, math.log(t['hv']), t['renter']) for t in good], [math.log(t['inc']) for t in good])
hsb = solve([(1, t['renter']) for t in good], [t['pop']/t['hh'] for t in good])
# hold-out check: refit without each tenth of the measured towns and report the error on them
errs = []
for k in range(10):
    tr = [t for i, t in enumerate(good) if i % 10 != k]; te = [t for i, t in enumerate(good) if i % 10 == k]
    b = solve([(1, math.log(t['hv']), t['renter']) for t in tr], [math.log(t['inc']) for t in tr])
    errs += [abs(math.exp(b[0]+b[1]*math.log(t['hv'])+b[2]*t['renter'])/t['inc']-1) for t in te]
print('income estimate: median error on held-out measured towns %.0f%%' % (100*sorted(errs)[len(errs)//2]))
jobs = {r['municipal']: int(r['avgemp'] or 0) for r in csv.DictReader(open('input/es202_naics_2d.csv')) if r['cal_year'] == '2017' and r['naicscode'] == '10'}
def jobsOf(n):
    for k in (n, n+'-by-the-Sea', n.replace(' Town', ''), n+' Town'):
        if k in jobs: return jobs[k], k
    return 0, None
st = json.load(open('input/stations.json'))
for t in towns.values():
    if 'inc' not in t:
        # second homes on the Cape and Islands, and students in college towns, lift home values or lower incomes beyond what the fit expects
        adj = 0.8 if t['county'] in ('Barnstable County', 'Dukes County', 'Nantucket County') else 0.8 if t['name'] in ('Amherst', 'Williamstown', 'South Hadley') else 1
        t['inc'] = round(adj*math.exp(beta[0]+beta[1]*math.log(t['hv'])+beta[2]*t['renter']), -2); t['hh'] = max(30, round(t['pop']/max(1.6, hsb[0]+hsb[1]*t['renter']))); t['incSrc'] = 'est'
        t['rent'] = round(min(3400, max(900, 1956*(t['hv']/450600)**0.45*(t['inc']/72220)**0.15)), -1)
        sq = abs(sum(area(r) for r in t['full']))*81.9*111.2/2.59
        t['cat'] = 'outside'  # not an MBTA Community: the zoning law and its building do not apply
        t['dense'] = t['pop']/max(0.5, sq)
    t['jobs'], t['jobsKey'] = jobsOf(t['name'])
print('no jobs data:', [t['name'] for t in towns.values() if not t['jobs']])
print(collections.Counter(t['cat'] for t in towns.values()), collections.Counter(t['incSrc'] for t in towns.values()))

# ---- neighbours (shared boundary points) and roads ----
vx = collections.defaultdict(set)
for t in towns.values():
    for poly in t['full']:
        for x, y in poly: vx[(round(x, 3), round(y, 3))].add(t['name'])
cnt = collections.Counter()
for ns in vx.values():
    for a, b in itertools.combinations(sorted(ns), 2): cnt[(a, b)] += 1
adj = [p for p, c in cnt.items() if c >= 2]
# islands: a road-and-ferry link to the nearest mainland town
for isl, port, mins in [('Nantucket', 'Barnstable', 140), ('Edgartown', 'Falmouth', 75), ('Oak Bluffs', 'Falmouth', 65), ('Tisbury', 'Falmouth', 60), ('Gosnold', 'New Bedford', 90)]:
    if isl in towns and port in towns and not any(isl in p for p in adj): adj.append((isl, port)); towns[isl]['ferryMin'] = mins
print('adjacent pairs', len(adj))
C = {n: t['c'] for n, t in towns.items()}
edges, road = [], []
for a, b in adj:
    d = km(C[a], C[b]); inner = km(C[a], HUB) < 14 or km(C[b], HUB) < 14
    if 'ferryMin' in towns[a] or 'ferryMin' in towns[b]:
        m = towns[a].get('ferryMin') or towns[b].get('ferryMin'); road.append([ID(a), ID(b), m, 0]); edges.append([ID(a), ID(b), m+20, 'local']); continue
    edges.append([ID(a), ID(b), round(d*1.3/18*60, 1), 'local'])  # regional buses (the state's regional transit authorities) and rides
    road.append([ID(a), ID(b), round(d*1.2/(28 if inner else 70)*60, 1), 1 if inner else 0])
lines = {'local': {'name': 'Regional buses and rides', 'color': '#999999', 'wait': 20, 'kind': 'bus'}}

# ---- emit ----
FLOOD = {'Boston': .10, 'Chelsea': .25, 'Revere': .25, 'Winthrop': .40, 'Hull': .55, 'Quincy': .15, 'Everett': .10, 'Lynn': .05, 'Nahant': .30, 'Swampscott': .05, 'Salem': .08, 'Marblehead': .08, 'Gloucester': .10, 'Rockport': .08, 'Newburyport': .08, 'Salisbury': .30, 'Newbury': .20, 'Ipswich': .05, 'Hingham': .05, 'Cohasset': .08, 'Scituate': .25, 'Marshfield': .20, 'Duxbury': .12, 'Plymouth': .04, 'Kingston': .05, 'Weymouth': .05, 'Braintree': .02, 'Milton': .01, 'Cambridge': .05, 'Somerville': .03, 'Medford': .02, 'Malden': .03, 'Beverly': .04, 'Manchester': .05, 'Essex': .10, 'New Bedford': .05, 'Fall River': .03, 'Wareham': .25, 'Rowley': .05, 'Saugus': .08, 'Danvers': .02, 'Peabody': .01, 'Fairhaven': .15, 'Marion': .15,
         # Cape Cod, the islands and the South Coast (rough estimates)
         'Provincetown': .20, 'Truro': .08, 'Wellfleet': .10, 'Eastham': .08, 'Orleans': .10, 'Chatham': .12, 'Harwich': .08, 'Brewster': .05, 'Dennis': .08, 'Yarmouth': .08, 'Barnstable': .07, 'Mashpee': .05, 'Falmouth': .08, 'Bourne': .08, 'Sandwich': .06, 'Nantucket': .15, 'Edgartown': .10, 'Oak Bluffs': .15, 'Tisbury': .10, 'Aquinnah': .05, 'Chilmark': .04, 'West Tisbury': .03, 'Gosnold': .30, 'Mattapoisett': .15, 'Westport': .10, 'Dartmouth': .05, 'Somerset': .03, 'Swansea': .05}
order = sorted(towns, key=lambda n: (n != 'Boston', n))
totj = sum(towns[n]['jobs'] for n in order)
Z = []
for n in order:
    t = towns[n]; sj = mix(t['jobsKey'] or n)[0] if t['jobs'] else [0.15, 0.1, 0.1, 0.2, 0.08, 0.1, 0, 0.27, 0]
    Z.append({'id': ID(n), 'name': n, 'hh': t['hh'], 'median': int(t['inc']), 'renter': round(t['renter'], 3), 'rent': int(t['rent']), 'jobs': round(t['jobs']/totj, 6), 'jobsN': t['jobs'],
              'cat': t['cat'], 'noCar': round(min(0.45, 0.03+0.40*t['renter']**2+(0.06 if t['cat'] == 'rapid' else 0)), 3), 'burden0': t['burden'], 'mbta': t.get('mbtaStatus'), 'src': t['incSrc'], 'sj': sj, 'flood': FLOOD.get(n, 0), 'c': [round(t['c'][0], 4), round(t['c'][1], 4)]})
G = [{'id': ID(n), 'name': n, 'polys': [[[x, y] for x, y in r] for r in towns[n]['rings']]} for n in order]
out = '// Massachusetts: all 351 cities and towns. Generated by tools/ma_build.py from MassGIS boundaries, state housing and job data, and ACS incomes\n'
out += '// (measured for Greater Boston; elsewhere estimated from home values and renter shares, src:"est").\n'
out += 'const MA_ZONES=' + json.dumps(Z, separators=(',', ':')) + ';\n'
out += 'const GEO_MA=' + json.dumps(G, separators=(',', ':')) + ';\n'
out += 'const NET_MA=' + json.dumps({'lines': lines, 'edges': edges, 'road': road}, separators=(',', ':')) + ';\n'
open('../src/data/massachusetts.js', 'w').write(out)
print(len(out)//1024, 'KB', sum(len(r) for g in G for r in g['polys']), 'boundary points')
