"""Supplement all original species globally, without adding these clips to regional tasks."""
import os
os.environ['OPENBLAS_NUM_THREADS']='1';os.environ['OMP_NUM_THREADS']='1'
from pathlib import Path
import json,time,re,hashlib
from concurrent.futures import ThreadPoolExecutor,ProcessPoolExecutor,as_completed
import pandas as pd
import download_expanded as downloader
import extract_expanded as extractor
ROOT=downloader.ROOT;REG=ROOT/'data/processed/supervised/expanded_birds_v1';RAW=ROOT/'data/raw/external/expanded_species_v1';OUT=ROOT/'data/processed/supervised/expanded_species_v1';OUT.mkdir(parents=True,exist_ok=True);(OUT/'feature_cache').mkdir(exist_ok=True)
def initialize_features():
 import extract_expanded as m
 m.RAW=RAW;m.OUT=OUT;m.CACHE=OUT/'feature_cache'
def select():
 regional=pd.read_csv(REG/'expanded_features.csv',dtype={'recording_id':str});allsp=sorted(pd.read_csv(ROOT/'data/processed/supervised/species_audit_v1/audit_development_data.csv').species_id.unique())
 excluded=set(pd.read_csv(ROOT/'data/processed/master_metadata.csv',usecols=['recording_id'],dtype=str).recording_id);excluded.update(pd.read_csv(REG/'download_selection.csv',dtype={'recording_id':str}).recording_id)
 for p in (ROOT/'audio').rglob('*.mp3'):
  found=re.search(r'(\d+)',p.stem)
  if found:excluded.add(found[1])
 candidates=[];picked=[];unavailable=[]
 for sp in allsp:
  p=RAW/'metadata'/(sp.replace(' ','_')+'.json')
  if not p.exists():unavailable.append(sp);continue
  existing=regional[regional.species_id==sp];need=max(0,20-len(existing));pool=[]
  for x in json.loads(p.read_text(encoding='utf-8')).get('recordings',[]):
   rid=str(x['id'])
   if rid in excluded or not x.get('file') or x.get('q') not in ['A','B','C'] or (x.get('gen','')+' '+x.get('sp','')).strip()!=sp:continue
   try:
    lat=float(x['lat']);lon=float(x['lon']);parts=[float(v) for v in x['length'].split(':')];duration=sum(v*60**i for i,v in enumerate(parts[::-1]))
   except (ValueError,KeyError,TypeError):continue
   if not 2<=duration<=120 or not -90<=lat<=90 or not -180<=lon<=180:continue
   if re.search(r'\b(captive|zoo|aviary)\b',x.get('rmk','')+' '+x.get('loc',''),re.I):continue
   row=dict(recording_id=rid,model_state='Global supplement',species_id=sp,common_name=x.get('en'),country=x.get('cnt',''),latitude=lat,longitude=lon,location_group=f'{round(lat,1):.1f},{round(lon,1):.1f}',recordist=x.get('rec',''),date=x.get('date',''),location=x.get('loc',''),quality=x.get('q'),duration_seconds=duration,audio_url=x['file'],license=x.get('lic'),source_url='https://xeno-canto.org/'+rid,rank=downloader.seedhash(rid));pool.append(row);candidates.append(row)
  locations=set(existing.location_group);recordists=existing.recordist.value_counts().to_dict()
  for i in range(min(need,len(pool))):
   winner=min(pool,key=lambda x:(x['location_group'] in locations,recordists.get(x['recordist'],0),x['rank']));pool.remove(winner);picked.append(winner);excluded.add(winner['recording_id']);locations.add(winner['location_group']);recordists[winner['recordist']]=recordists.get(winner['recordist'],0)+1
 pd.DataFrame(candidates).to_csv(OUT/'candidate_metadata.csv',index=False);pd.DataFrame(picked).to_csv(OUT/'download_selection.csv',index=False)
 (OUT/'protocol.json').write_text(json.dumps({'created_before_scores':True,'purpose':'Expand focal bird species classification across original108 species; global supplements never enter regional comparisons.','target_per_species':20,'metadata_budget':'First500 API records per original taxon; cached independently, not chosen by classification scores.','filters':'Same A/B/C,2-120seconds, coordinates, available audio, no explicit captive/zoo/aviary; all countries allowed.','selection':'Top up usable regional recordings toward20per species, favour new spatial cells and less-used recordists, seed5612 hash ties.','regional_base_n':len(regional),'global_selected':len(picked),'metadata_unavailable':unavailable,'species_support_rule':'At least10usable recordings and5spatial cells; include every qualifying original species.','validation':'Same2,5,All-per-class fixed-model learning protocol as regional-species pilot; 5spatial outerfolds and3training-subset seeds.','limits':['Different geographic scope from regional-only cohort; compare training sizes within this cohort, not accuracy across different species sets.','Focal-label closed-set classification; not detection of all simultaneously audible species.','Taxonomy aliases are not guessed or merged.'],'legacy_test_opened':False},indent=2),encoding='utf-8')
 print('Global supplement selected',len(picked),'recordings',flush=True);return pd.DataFrame(picked)
if __name__=='__main__':
 species=sorted(pd.read_csv(ROOT/'data/processed/supervised/species_audit_v1/audit_development_data.csv').species_id.unique())
 while not (REG/'extraction_complete.json').exists() or any(not (RAW/'metadata'/(sp.replace(' ','_')+'.json')).exists() for sp in species):time.sleep(5)
 selected=pd.read_csv(OUT/'download_selection.csv',dtype={'recording_id':str}) if (OUT/'download_selection.csv').exists() else select();downloader.RAW=RAW
 statuses=[];features=[]
 with ThreadPoolExecutor(max_workers=6) as net,ProcessPoolExecutor(max_workers=3,initializer=initialize_features) as cpu:
  jobs=[net.submit(downloader.download,row) for row in selected.to_dict('records')];featurejobs=[]
  for f in as_completed(jobs):
   row=f.result();statuses.append(row)
   if row['status']=='ok':featurejobs.append(cpu.submit(extractor.extract,row['recording_id']))
   if len(statuses)%25==0 or len(statuses)==len(jobs):pd.DataFrame(statuses).to_csv(OUT/'download_status.csv',index=False);print('Global downloads',len(statuses),'/',len(jobs),flush=True)
  for f in as_completed(featurejobs):features.append(f.result())
 pd.DataFrame(features).to_csv(OUT/'extracted_features.csv',index=False)
 good=pd.DataFrame(features);good=selected.merge(good[good.status.eq('ok')],on='recording_id',validate='one_to_one').merge(pd.DataFrame(statuses)[['recording_id','sha256']],on='recording_id',validate='one_to_one');base=pd.read_csv(REG/'expanded_features.csv',dtype={'recording_id':str});base['country']='United States';combined=pd.concat([base,good],ignore_index=True);combined[combined.duplicated('sha256',keep=False)].to_csv(OUT/'duplicate_audio.csv',index=False);combined=combined.drop_duplicates('sha256').sort_values('recording_id').reset_index(drop=True);combined.to_csv(OUT/'expanded_features.csv',index=False)
 support=combined.groupby('species_id').agg(recordings=('recording_id','size'),locations=('location_group','nunique'),recordists=('recordist','nunique'));support.reindex(species,fill_value=0).to_csv(OUT/'usable_species_support.csv')
 (OUT/'extraction_complete.json').write_text(json.dumps({'usable':len(combined),'global_usable':len(good),'features':extractor.FEATURES,'legacy_test_opened':False},indent=2));print('GLOBAL COHORT READY',len(combined),flush=True)
