import csv,json,collections
SEC=['health','edu','prof','retail','build','make','sea','other','air']
MAP={'62':'health','61':'edu','51':'prof','52':'prof','53':'prof','54':'prof','55':'prof','56':'prof','44-45':'retail','72':'retail','71':'retail','23':'build','31-33':'make'}
# airport, hotels and visitors: part of accommodation & food and of arts & entertainment everywhere, plus Logan's share of transport
AIRPORT={'Boston':0.45,'Winthrop':0.2,'Revere':0.15,'Chelsea':0.1}
# maritime estimate: fishing (NAICS 11) in coastal towns, part of manufacturing in fishing ports (seafood processing), part of transport in port towns
FISHPORT={'New Bedford':0.5,'Gloucester':0.4,'Rockport':0.2,'Scituate':0.1,'Plymouth':0.05,'Marshfield':0.05,'Salem':0.05}
PORT={'Boston':0.15,'Chelsea':0.35,'Everett':0.25,'Quincy':0.15,'Fall River':0.12,'New Bedford':0.45,'Gloucester':0.45,'Salem':0.2,'Revere':0.05,'Hingham':0.2,'Hull':0.3,'Winthrop':0.1,'Lynn':0.05,'Beverly':0.05,'Newburyport':0.15,'Plymouth':0.1,'Scituate':0.2,'Marblehead':0.2}
COAST=set(FISHPORT)|set(PORT)|{'Rockport','Ipswich','Newbury','Salisbury','Manchester','Swampscott','Nahant','Duxbury','Cohasset','Kingston','Wareham','Fairhaven','Marion','Essex','Rowley'}
rows=[x for x in csv.DictReader(open('input/es202_naics_2d.csv')) if x['cal_year']=='2017']
by=collections.defaultdict(dict)
for x in rows:by[x['municipal']].setdefault(x['naicscode'],int(x['avgemp'] or 0))
def mix(town):
    d=by.get(town) or by.get(town+'-by-the-Sea')
    tot=d.get('10',0);v=collections.Counter()
    for k,n in d.items():
        if k=='10':continue
        s=MAP.get(k)
        if k=='11':
            if town in COAST:v['sea']+=n
            else:v['other']+=n
            continue
        if k=='31-33' and town in FISHPORT:v['sea']+=n*FISHPORT[town];v['make']+=n*(1-FISHPORT[town]);continue
        if k in('72','71'):v['air']+=n*0.3;v['retail']+=n*0.7;continue
        if k=='48-49':
            a=AIRPORT.get(town,0);p=PORT.get(town,0);v['air']+=n*a;v['sea']+=n*p;v['other']+=n*(1-a-p);continue
        v[s or 'other']+=n
    rest=tot-sum(v.values())
    if rest>0:v['other']+=rest
    t=sum(v.values()) or 1
    return [round(v[s]/t,4) for s in SEC],tot
if __name__=='__main__':
    for t in ['Boston','Chelsea','New Bedford','Gloucester','Cambridge','Worcester']:
        m,tot=mix(t);print(t,tot,dict(zip(SEC,m)))
