"""Global bird metadata for supplementing original species; first500 records per taxon."""
from pathlib import Path
import os,json,time,requests,hashlib
from concurrent.futures import ThreadPoolExecutor
from dotenv import load_dotenv
import pandas as pd
ROOT=Path(__file__).resolve().parents[3];RAW=ROOT/'data/raw/external/expanded_species_v1';CACHE=RAW/'metadata';CACHE.mkdir(parents=True,exist_ok=True);load_dotenv(ROOT/'.env');KEY=os.getenv('XENO_CANTO_API_KEY')
def fetch(sp):
 p=CACHE/(sp.replace(' ','_')+'.json')
 if p.exists():return sp
 genus,epithet=sp.split(' ',1)
 for attempt in range(3):
  try:
   r=requests.get('https://xeno-canto.org/api/3/recordings',params={'query':f'grp:birds gen:"{genus}" sp:"{epithet}"','key':KEY,'page':1,'per_page':500},timeout=45)
   if r.status_code==200:
    j=r.json()
    if 'recordings' in j:p.write_text(json.dumps(j,ensure_ascii=False),encoding='utf-8');return sp
  except requests.RequestException:pass
  time.sleep(2)
 return sp+' FAILED'
if __name__=='__main__':
 species=sorted(pd.read_csv(ROOT/'data/processed/supervised/species_audit_v1/audit_development_data.csv').species_id.unique())
 with ThreadPoolExecutor(max_workers=3) as pool:
  for i,sp in enumerate(pool.map(fetch,species)):
   if (i+1)%10==0 or 'FAILED' in sp:print('Global metadata',i+1,'/',len(species),sp,flush=True)
