"""Predetermined metadata-only sampling and resumable bird audio download."""
from pathlib import Path
import json,re,hashlib,time,requests,threading
import pandas as pd
from concurrent.futures import ThreadPoolExecutor,as_completed
ROOT=Path(__file__).resolve().parents[3];RAW=ROOT/'data/raw/external/expanded_birds_v1';OUT=ROOT/'data/processed/supervised/expanded_birds_v1';OUT.mkdir(parents=True,exist_ok=True)
STATES={'CA':('California',32.5,42.,-124.5,-114.1),'AZ':('Arizona',31.3,37.,-114.9,-109.),'TX':('Texas',25.8,36.5,-106.7,-93.5)}
def seedhash(s):return hashlib.sha256(('5612|'+s).encode()).hexdigest()
def select():
 source=ROOT/'data/processed/supervised/species_audit_v1/audit_development_data.csv';dev=pd.read_csv(source,dtype={'recording_id':str});species=sorted(dev.species_id.unique())
 excluded=set(dev.recording_id)
 for p in (ROOT/'audio').rglob('*.mp3'):
  found=re.search(r'(\d+)',p.stem)
  if found:excluded.add(found[1])
 # IDs only; no legacy-test partition, features, predictions or labels read.
 excluded.update(pd.read_csv(ROOT/'data/processed/master_metadata.csv',usecols=['recording_id'],dtype=str).recording_id)
 rows=[];seen=set()
 for state,(name,latmin,latmax,lonmin,lonmax) in STATES.items():
  for x in json.loads((RAW/f'metadata_{state}.json').read_text(encoding='utf-8')):
   sp=(x.get('gen','')+' '+x.get('sp','')).strip();rid=str(x['id'])
   if sp not in species or rid in excluded or rid in seen:continue
   if not x.get('file') or x.get('q') not in ['A','B','C'] or x.get('cnt')!='United States':continue
   try:
    lat=float(x['lat']);lon=float(x['lon']);parts=[float(v) for v in x['length'].split(':')];duration=sum(v*60**i for i,v in enumerate(parts[::-1]))
   except (ValueError,KeyError,TypeError):continue
   if not 2<=duration<=120 or not latmin<=lat<=latmax or not lonmin<=lon<=lonmax or not re.search(r'\b'+name+r'\b',x.get('loc','')):continue
   if re.search(r'\b(captive|zoo|aviary)\b',x.get('rmk','')+' '+x.get('loc',''),re.I):continue
   seen.add(rid);rows.append(dict(recording_id=rid,model_state=state,species_id=sp,common_name=x.get('en'),latitude=lat,longitude=lon,location_group=f'{round(lat,1):.1f},{round(lon,1):.1f}',recordist=x.get('rec',''),date=x.get('date',''),location=x.get('loc',''),quality=x.get('q'),duration_seconds=duration,audio_url=x['file'],license=x.get('lic'),source_url='https://xeno-canto.org/'+rid,rank=seedhash(rid)))
 candidates=pd.DataFrame(rows);candidates.to_csv(OUT/'candidate_metadata.csv',index=False)
 picked=[];state_counts={s:0 for s in STATES}
 for sp in sorted(species,key=lambda sp:(sum(candidates.species_id==sp),sp)):
  pool=candidates[candidates.species_id==sp].to_dict('records');locations=set();recordists={};local_state={s:0 for s in STATES}
  for i in range(min(20,len(pool))):
   winner=min(pool,key=lambda x:(x['location_group'] in locations,recordists.get(x['recordist'],0),local_state[x['model_state']],state_counts[x['model_state']],x['rank']))
   pool.remove(winner);picked.append(winner);locations.add(winner['location_group']);recordists[winner['recordist']]=recordists.get(winner['recordist'],0)+1;local_state[winner['model_state']]+=1;state_counts[winner['model_state']]+=1
 selected=pd.DataFrame(picked);selected.to_csv(OUT/'download_selection.csv',index=False)
 support=selected.groupby('species_id').agg(selected=('recording_id','size'),locations=('location_group','nunique'),recordists=('recordist','nunique')).reindex(species,fill_value=0);support.to_csv(OUT/'selection_species_support.csv')
 protocol={'seed':5612,'purpose':'Test training-data quantity with unchanged handcrafted acoustic features and identical held-out recordings across training sizes.','original_species_count':len(species),'target_per_species':20,'species_selection':'All original development species; no performance-based species selection. Missing or unsupported species are reported.','candidate_filters':'US; state-name locality plus bounding box; A/B/C quality; 2-120 seconds; valid coordinates and audio; omit explicit captive/zoo/aviary metadata.','sampling':'Greedy, favour new 0.1-degree location cells, then less-used recordists, balance states within species and globally, seeded SHA256 tie-break.','old_ids_excluded':len(excluded),'selected_recordings':len(selected),'state_counts':state_counts,'feature_policy':'Exact original notebook 50 feature definitions; all complete nonoverlapping 10-second windows averaged per recording, short files use whole duration.','species_support_rule':'At least 10 usable recordings across at least 5 distinct location cells; fixed before scores.','validation':'5 spatially grouped outer folds; learning curves share test rows and fixed model settings. Nested training subsets only; no threshold search using test labels.','learning_curve_sizes':'Regional: 184, 500 and all available outer-training recordings. Species: 2, 5 and all available training examples per supported species.','legacy_test_opened':False,'limitations':['Repeated development follow-up; curated focal-species clips are not passive soundscape detection.','0.1-degree cells are spatial blocks, not guaranteed independent populations.','Recordists may occur in more than one spatial block.','State contrasts can reflect species composition and recording conditions.'],'original_source_sha256':hashlib.sha256(source.read_bytes()).hexdigest(),'selection_sha256':hashlib.sha256((OUT/'download_selection.csv').read_bytes()).hexdigest()}
 (OUT/'protocol.json').write_text(json.dumps(protocol,indent=2),encoding='utf-8');print('Selected',len(selected),'recordings:',state_counts,'species',len(support),'supported metadata',sum((support.selected>=10)&(support.locations>=5)),flush=True)
 return selected

HTTP_LOCAL=threading.local()
def download(row):
 if not hasattr(HTTP_LOCAL,'session'):HTTP_LOCAL.session=requests.Session()
 audio=RAW/'audio';audio.mkdir(exist_ok=True);p=audio/(row['recording_id']+'.mp3')
 result={'recording_id':row['recording_id']}
 for attempt in range(3):
  try:
   if not p.exists():
    u=row['audio_url'];u='https:'+u if u.startswith('//') else u
    with HTTP_LOCAL.session.get(u,timeout=(15,60),stream=True) as response:
     if response.status_code!=200:result.update(status='failed',reason='HTTP '+str(response.status_code));time.sleep(2*(attempt+1));continue
     if 'text/html' in response.headers.get('content-type',''):result.update(status='failed',reason='HTML response');continue
     b=bytearray()
     for chunk in response.iter_content(65536):
      b.extend(chunk)
      if len(b)>25_000_000:raise ValueError('over_25MB_limit')
     if not b:raise ValueError('empty_audio')
     p.write_bytes(b)
   result.update(status='ok',bytes=p.stat().st_size,sha256=hashlib.sha256(p.read_bytes()).hexdigest());return result
  except ValueError as e:
   result.update(status='failed',reason=str(e));return result
  except Exception as e:result.update(status='failed',reason=type(e).__name__)
  time.sleep(1)
 return result
if __name__=='__main__':
 selected=pd.read_csv(OUT/'download_selection.csv',dtype={'recording_id':str}) if (OUT/'download_selection.csv').exists() else select()
 results=[]
 with ThreadPoolExecutor(max_workers=4) as pool:
  jobs=[pool.submit(download,row) for row in selected.to_dict('records')]
  for fut in as_completed(jobs):
   results.append(fut.result())
   if len(results)%25==0 or len(results)==len(jobs):
    pd.DataFrame(results).to_csv(OUT/'download_status.csv',index=False);print('Downloaded',len(results),'/',len(jobs),'ok',sum(x['status']=='ok' for x in results),flush=True)

