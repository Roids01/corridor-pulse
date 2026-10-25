import json,math,itertools,collections
T=json.load(open('towns_built.json'))
km=lambda a,b:math.hypot((a[0]-b[0])*81.9,(a[1]-b[1])*111.2)
ID=lambda n:n.lower().replace(' ','').replace('-','')
C={n:t['c'] for n,t in T.items()};HUB=(-71.0589,42.3601)
# --- adjacency from moderately simplified full boundaries
full={}
for f in json.load(open('input/ma-towns.geojson'))['features']:
    nm=next((n for n in T if n.upper()==f['properties']['massgis_name'] or (n=='Manchester' and f['properties']['massgis_name']=='MANCHESTER')),None)
    if not nm:continue
    g=f['geometry'];polys=g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]
    pts=[p for poly in polys for p in poly[0][::3]];full[nm]=pts
grid=collections.defaultdict(set)
for n,pts in full.items():
    for x,y in pts:grid[(int(x/0.004),int(y/0.004))].add(n)
nb=set()
for cell,ns in grid.items():
    cx,cy=cell;near=set()
    for dx in(-1,0,1):
        for dy in(-1,0,1):near|=grid.get((cx+dx,cy+dy),set())
    for a in ns:
        for b in near:
            if a<b:nb.add((a,b))
vx=collections.defaultdict(set)
for f in json.load(open('input/ma-towns.geojson'))['features']:
    nm=next((n for n in T if n.upper()==f['properties']['massgis_name']),None)
    if not nm:continue
    g=f['geometry'];polys=g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]
    for poly in polys:
        for x,y in poly[0]:vx[(round(x,3),round(y,3))].add(nm)
cnt=collections.Counter()
for k,ns in vx.items():
    for a2,b2 in itertools.combinations(sorted(ns),2):cnt[(a2,b2)]+=1
adj=[p for p,c in cnt.items() if c>=2]
print('adjacent pairs',len(adj))
# --- lines (ordered town lists)
RT={'Red':[['Somerville','Cambridge','Boston','Quincy','Braintree']],
    'Orange':[['Malden','Medford','Somerville','Boston']],
    'Blue':[['Revere','Boston']],
    'Green':[['Medford','Somerville','Cambridge','Boston','Brookline','Newton']],
    'Mattapan':[['Boston','Milton']],
    'SL3':[['Chelsea','Boston']]}
CR={'CR-Newburyport':[['Boston','Chelsea','Lynn','Swampscott','Salem','Beverly','Manchester','Gloucester','Rockport'],['Beverly','Hamilton','Ipswich','Rowley','Newburyport']],
 'CR-Haverhill':[['Boston','Malden','Melrose','Wakefield','Reading','Wilmington','Andover','Lawrence','Haverhill']],
 'CR-Lowell':[['Boston','Medford','Winchester','Woburn','Wilmington','Billerica','Lowell']],
 'CR-Fitchburg':[['Boston','Cambridge','Belmont','Waltham','Weston','Lincoln','Concord','Acton','Littleton','Ayer','Shirley','Leominster','Fitchburg','Westminster']],
 'CR-Worcester':[['Boston','Newton','Wellesley','Natick','Framingham','Ashland','Southborough','Westborough','Grafton','Worcester']],
 'CR-Needham':[['Boston','Needham']],
 'CR-Franklin':[['Boston','Dedham','Westwood','Norwood','Walpole','Norfolk','Franklin'],['Walpole','Foxborough']],
 'CR-Providence':[['Boston','Westwood','Canton','Sharon','Mansfield','Attleboro'],['Canton','Stoughton']],
 'CR-Kingston':[['Boston','Quincy','Braintree','Weymouth','Abington','Whitman','Hanson','Halifax','Kingston']],
 'CR-Greenbush':[['Braintree','Weymouth','Hingham','Cohasset','Scituate']],
 'CR-NewBedford':[['Boston','Quincy','Braintree','Holbrook','Brockton','Bridgewater','Middleborough','Taunton','Freetown','Fall River'],['Taunton','New Bedford']]}
for L in list(RT.values())+list(CR.values()):
    for seq in L:
        for n in seq:assert n in T,n
LINES={'Red':('Red Line','#DA291C',4),'Orange':('Orange Line','#ED8B00',4),'Blue':('Blue Line','#003DA5',4),'Green':('Green Line','#00843D',4),'Mattapan':('Mattapan trolley','#DA291C',6),'SL3':('Silver Line 3','#7C878E',6)}
NAMES={'CR-Newburyport':'Newburyport/Rockport Line','CR-Haverhill':'Haverhill Line','CR-Lowell':'Lowell Line','CR-Fitchburg':'Fitchburg Line','CR-Worcester':'Framingham/Worcester Line','CR-Needham':'Needham Line','CR-Franklin':'Franklin/Foxboro Line','CR-Providence':'Providence/Stoughton Line','CR-Kingston':'Kingston Line','CR-Greenbush':'Greenbush Line','CR-NewBedford':'Fall River/New Bedford Line'}
lines={};edges=[]
spd={'Red':30,'Orange':30,'Blue':30,'Green':18,'Mattapan':18,'SL3':20}
for l,seqs in RT.items():
    lines[l]={'name':LINES[l][0],'color':LINES[l][1],'wait':LINES[l][2],'kind':'rapid','lanes':l=='SL3'}
    for s in seqs:
        for a,b in zip(s,s[1:]):edges.append([ID(a),ID(b),round(km(C[a],C[b])*1.25/spd[l]*60+1,1),l])
for l,seqs in CR.items():
    lines[l]={'name':NAMES[l],'color':'#80276C','wait':16,'kind':'rail'}
    for s in seqs:
        for a,b in zip(s,s[1:]):edges.append([ID(a),ID(b),round(km(C[a],C[b])*1.15/62*60+1,1),l])
# buses: MBTA bus area ~ within 21 km of downtown, plus Lynn/Salem/Beverly corridor; elsewhere slower regional buses
mbta_bus=lambda n:km(C[n],HUB)<21 or n in('Lynn','Swampscott','Salem','Peabody','Beverly','Brockton')
lines['ferry']={'name':'Harbor ferries','color':'#008EAA','wait':28,'kind':'ferry'}
for a2 in ['Hingham','Hull','Winthrop','Lynn','Salem']:
    edges.append([ID(a2),'boston',round(km(C[a2],HUB)*1.15/30*60,1),'ferry'])
lines['bus']={'name':'MBTA buses','color':'#FFC72C','wait':9,'kind':'bus','lanes':True}
lines['local']={'name':'Regional buses and rides','color':'#999999','wait':20,'kind':'bus'}
road=[]
for a,b in adj:
    d=km(C[a],C[b]);inner=km(C[a],HUB)<14 or km(C[b],HUB)<14
    l='bus' if mbta_bus(a) and mbta_bus(b) else 'local'
    edges.append([ID(a),ID(b),round(d*1.3/(13 if l=='bus' else 18)*60,1),l])
    road.append([ID(a),ID(b),round(d*1.2/(28 if inner else 70)*60,1),1 if inner else 0])
print('edges',len(edges),'road',len(road))
json.dump({'lines':lines,'edges':edges,'road':road},open('net_gb.json','w'))
