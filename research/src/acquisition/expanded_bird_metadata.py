"""Fetch bird-only regional metadata; API credentials never written to logs."""
import os,json,time,requests
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from dotenv import load_dotenv
ROOT=Path(__file__).resolve().parents[3]
OUT=ROOT/'data/raw/external/expanded_birds_v1';OUT.mkdir(parents=True,exist_ok=True)
load_dotenv(ROOT/'.env');KEY=os.getenv('XENO_CANTO_API_KEY')
def state_fetch(st,name):
 cache=OUT/'metadata';cache.mkdir(exist_ok=True)
 rows=[];page=1
 while True:
  p=cache/f'{st}_{page}.json'
  if p.exists():data=json.loads(p.read_text(encoding='utf-8'))
  else:
   data=None
   for attempt in range(3):
    try:
     response=requests.get('https://xeno-canto.org/api/3/recordings',params={'query':f'grp:birds cnt:"United States" loc:"{name}"','key':KEY,'page':page,'per_page':500},timeout=45)
     if response.status_code==200:
      data=response.json();break
     print(st,page,'HTTP',response.status_code,flush=True)
    except requests.RequestException as e:print(st,page,type(e).__name__,flush=True)
    time.sleep(3)
   if not data or 'recordings' not in data:raise RuntimeError(f'Metadata failed: {st} page {page}')
   p.write_text(json.dumps(data,ensure_ascii=False),encoding='utf-8')
  rows+=data['recordings'];print(st,'metadata',page,'/',data['numPages'],flush=True)
  if page>=int(data['numPages']):break
  page+=1;time.sleep(.75)
 (OUT/f'metadata_{st}.json').write_text(json.dumps(rows,ensure_ascii=False),encoding='utf-8')
 return st,len(rows)
if __name__=='__main__':
 with ThreadPoolExecutor(max_workers=3) as pool:print(list(pool.map(lambda s:state_fetch(*s),[('CA','California'),('AZ','Arizona'),('TX','Texas')])))
