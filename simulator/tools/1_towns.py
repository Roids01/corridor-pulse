import json,csv,math,glob,collections
km=lambda a,b:math.hypot((a[0]-b[0])*81.9,(a[1]-b[1])*111.2)
def rdp(pts,eps):
    if len(pts)<3:return pts
    (x1,y1),(x2,y2)=pts[0],pts[-1];dx,dy=x2-x1,y2-y1;n=math.hypot(dx,dy) or 1e-12
    dm,ix=0,0
    for i in range(1,len(pts)-1):
        d=abs(dy*pts[i][0]-dx*pts[i][1]+x2*y1-y2*x1)/n
        if d>dm:dm,ix=d,i
    if dm>eps:return rdp(pts[:ix+1],eps)[:-1]+rdp(pts[ix:],eps)
    return [pts[0],pts[-1]]
def area(r):return sum(r[i-1][0]*r[i][1]-r[i][0]*r[i-1][1] for i in range(len(r)))/2
def inpoly(x,y,poly):
    c=False;j=len(poly)-1
    for i in range(len(poly)):
        xi,yi=poly[i];xj,yj=poly[j]
        if (yi>y)!=(yj>y) and x<(xj-xi)*(y-yi)/(yj-yi)+xi:c=not c
        j=i
    return c
# 177 MBTA communities + Boston
comm=sorted(x['properties']['municipal'] for x in json.load(open('input/mbta_communities.geojson'))['features'])
names=comm+['Boston']
canon={n.upper():n for n in names};canon['MANCHESTER']='Manchester'
towns={}
for f in json.load(open('input/ma-towns.geojson'))['features']:
    p=f['properties'];nm=canon.get(p['massgis_name'])
    if not nm:continue
    g=f['geometry'];polys=g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]
    rings=[]
    for poly in polys:
        r=[(round(x,5),round(y,5)) for x,y in poly[0]]
        if r[0]==r[-1]:r=r[:-1]
        far=max(range(len(r)),key=lambda i:km(r[0],r[i]));s=rdp(r[:far+1],0.0016)[:-1]+rdp(r[far:]+[r[0]],0.0016)[:-1]
        if len(s)>=4 and abs(area(s))>2e-6:rings.append(s)
    big=max((poly[0] for poly in polys),key=lambda r:abs(area(r)))
    A=area(big);cx=sum((big[i-1][0]+big[i][0])*(big[i-1][0]*big[i][1]-big[i][0]*big[i-1][1]) for i in range(len(big)))/(6*A);cy=sum((big[i-1][1]+big[i][1])*(big[i-1][0]*big[i][1]-big[i][0]*big[i-1][1]) for i in range(len(big)))/(6*A)
    towns[nm]={'name':nm,'geoid':p['GEOID'],'rings':rings,'full':[poly[0] for poly in polys],'c':(cx,cy)}
assert len(towns)==178,(len(towns),set(names)-set(towns))
for t in towns.values():
    d=json.load(open('input/towns/%s.json'%t['geoid']));m=d['metrics'];t['pop']=d['population'];t['renter']=(m.get('renter_share_pct') or 30)/100;t['burden']=m.get('rent_burden_pct');t['hv']=m.get('median_home_value');t['mbta']=d.get('mbta_status')
wiki={r[0]:(int(r[1]),int(r[2]),int(r[3])) for r in csv.reader(open('wiki_income.csv'))}
jobs={r['municipal']:int(r['avgemp']) for r in csv.DictReader(open('input/es202_naics_2d.csv')) if r['cal_year']=='2017' and r['naicscode']=='10'}
good=[]
for t in towns.values():
    w=wiki.get(t['name']);t['incSrc']='est'
    if w:
        inc,hh,pop=w;ok=abs(pop/t['pop']-1)<0.2 and 2.0<t['pop']/hh<3.2 and (inc%250!=0 or inc>=240000)
        if ok:t['inc']=inc;t['hh']=hh;t['incSrc']='acs';good.append(t)
# fit log income ~ log home value + renter share on good rows (least squares)
X=[(1,math.log(t['hv']),t['renter']) for t in good if t['hv']];Y=[math.log(t['inc']) for t in good if t['hv']]
import itertools
def solve(X,Y):
    n=len(X[0]);A=[[sum(x[i]*x[j] for x in X) for j in range(n)] for i in range(n)];b=[sum(x[i]*y for x,y in zip(X,Y)) for i in range(n)]
    for i in range(n):
        p=A[i][i]
        for j in range(i+1,n):
            f=A[j][i]/p;A[j]=[a-f*c for a,c in zip(A[j],A[i])];b[j]-=f*b[i]
    x=[0]*n
    for i in reversed(range(n)):x[i]=(b[i]-sum(A[i][j]*x[j] for j in range(i+1,n)))/A[i][i]
    return x
beta=solve(X,Y);hsb=solve([(1,t['renter']) for t in good],[t['pop']/t['hh'] for t in good]);hs=hsb[0]+hsb[1]*0.4;print('hh size fit',hsb)
res=[abs(math.exp(beta[0]+beta[1]*math.log(t['hv'])+beta[2]*t['renter'])/t['inc']-1) for t in good]
print('fit',beta,'mean abs err',sum(res)/len(res),'avg hh size',hs,'good',len(good))
for t in towns.values():
    if t['incSrc']=='est':
        t['inc']=round(math.exp(beta[0]+beta[1]*math.log(t['hv'])+beta[2]*t['renter']),-2);t['hh']=round(t['pop']/(hsb[0]+hsb[1]*t['renter']))
# Boston and Chelsea anchors
B=towns['Boston'];B['inc']=95000;B['hh']=round(B['pop']/2.35);B['incSrc']='globe'
for t in towns.values():
    t['jobs']=jobs.get(t['name'],jobs.get(t['name']+'-by-the-Sea',0))
    # rent estimate from ACS home value and income, anchored on Chelsea ($1,956, ACS)
    t['rent']=round(min(3400,max(1100,1956*(t['hv']/450600)**0.45*(t['inc']/72220)**0.15)),-1)
towns['Chelsea']['rent']=1956
missing=[t['name'] for t in towns.values() if not t['jobs']];print('no jobs',missing)
# categories
st=json.load(open('input/stations.json'))
RAPID={'Boston','Braintree','Brookline','Cambridge','Chelsea','Everett','Malden','Medford','Milton','Newton','Quincy','Revere','Somerville'}
for t in towns.values():
    cr=any(s['type']=='Commuter Rail' and any(inpoly(s['lng'],s['lat'],r) for r in t['full']) for s in st)
    sq=abs(sum(area(r) for r in t['full']))*81.9*111.2/2.59
    t['cat']='rapid' if t['name'] in RAPID else 'rail' if cr else ('small' if t['pop']<7000 or t['pop']/sq<500 else 'adjacent')
print(collections.Counter(t['cat'] for t in towns.values()))
json.dump({k:{kk:v for kk,v in t.items() if kk!='full'} for k,t in towns.items()},open('towns_built.json','w'))
