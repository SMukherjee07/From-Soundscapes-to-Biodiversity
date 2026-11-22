"""Extract original 50 features as downloads finish; keep one row per recording."""
import os
os.environ['OPENBLAS_NUM_THREADS']='1';os.environ['OMP_NUM_THREADS']='1';os.environ['MKL_NUM_THREADS']='1'
import json,time,hashlib,warnings
from pathlib import Path
from concurrent.futures import ProcessPoolExecutor,wait,FIRST_COMPLETED
import pandas as pd,numpy as np
ROOT=Path(__file__).resolve().parents[3];RAW=ROOT/'data/raw/external/expanded_birds_v1';OUT=ROOT/'data/processed/supervised/expanded_birds_v1';CACHE=OUT/'feature_cache';CACHE.mkdir(exist_ok=True)
FEATURES=json.loads((ROOT/'data/processed/supervised/species_audit_v1/protocol.json').read_text())['features']
def extract(rid):
 path=CACHE/(rid+'.json')
 if path.exists():return json.loads(path.read_text())
 try:
  from expanded_acoustic_features import load_standardized_audio,create_analysis_windows,extract_window_features
  with warnings.catch_warnings(record=True) as notes:
   warnings.simplefilter('always');y,sr,ch=load_standardized_audio(RAW/'audio'/(rid+'.mp3'))
   if sr<20000 or len(y)<44100 or np.max(np.abs(y))<1e-6:raise ValueError('short_or_silent')
   windows=create_analysis_windows(y);values=[extract_window_features(y[w['start_sample']:w['end_sample']]) for w in windows];v=pd.DataFrame(values).replace([np.inf,-np.inf],np.nan).mean()
   f={k:float(v[k.replace('_within_std_mean','_std') if k.startswith('mfcc_') else k[:-5]]) for k in FEATURES}
   if sum(np.isfinite(list(f.values())))<40:raise ValueError('too_many_missing_features')
   result=dict(recording_id=rid,status='ok',n_windows=len(windows),original_sample_rate=sr,original_channels=ch,actual_duration=len(y)/22050,clipped_fraction=float(np.mean(np.abs(y)>=.999)),warning_count=len(notes),**f)
 except Exception as e:result=dict(recording_id=rid,status='failed',reason=type(e).__name__+': '+str(e)[:160])
 path.write_text(json.dumps(result),encoding='utf-8');return result
if __name__=='__main__':
 total=len(pd.read_csv(OUT/'download_selection.csv'));submitted=set();jobs={};results=[];last_count=-1
 with ProcessPoolExecutor(max_workers=3) as pool:
  while True:
   statuspath=OUT/'download_status.csv'
   try:status=pd.read_csv(statuspath,dtype={'recording_id':str}) if statuspath.exists() else pd.DataFrame()
   except (pd.errors.EmptyDataError,PermissionError):time.sleep(1);continue
   if len(status):
    for rid in status.loc[status.status.eq('ok'),'recording_id']:
     if rid not in submitted:jobs[pool.submit(extract,rid)]=rid;submitted.add(rid)
   if jobs:
    done,_=wait(jobs,timeout=2,return_when=FIRST_COMPLETED)
    for job in done:results.append(job.result());del jobs[job]
   else:time.sleep(2)
   if len(results)//25!=last_count:
    last_count=len(results)//25;pd.DataFrame(results).to_csv(OUT/'extracted_features.csv',index=False);print('Extracted',len(results),'download status rows',len(status),'/',total,flush=True)
   if len(status)==total and not jobs:break
 pd.DataFrame(results).to_csv(OUT/'extracted_features.csv',index=False)
 selected=pd.read_csv(OUT/'download_selection.csv',dtype={'recording_id':str});features=pd.DataFrame(results);downloads=pd.read_csv(OUT/'download_status.csv',dtype={'recording_id':str})
 joined=selected.merge(features[features.status.eq('ok')],on='recording_id',validate='one_to_one').merge(downloads[['recording_id','sha256']],on='recording_id',validate='one_to_one')
 # Identical audio under distinct catalogue IDs is never allowed in separate folds.
 duplicates=joined[joined.duplicated('sha256',keep=False)];duplicates.to_csv(OUT/'duplicate_audio.csv',index=False);joined=joined.drop_duplicates('sha256').sort_values('recording_id').reset_index(drop=True);joined.to_csv(OUT/'expanded_features.csv',index=False)
 support=joined.groupby('species_id').agg(recordings=('recording_id','size'),locations=('location_group','nunique'),recordists=('recordist','nunique'));allsp=pd.read_csv(OUT/'selection_species_support.csv').species_id;support.reindex(allsp,fill_value=0).to_csv(OUT/'usable_species_support.csv')
 (OUT/'extraction_complete.json').write_text(json.dumps({'usable':len(joined),'feature_count':len(FEATURES),'features':FEATURES,'failed':int(sum(features.status!='ok')),'duplicates_removed':int(len(features[features.status.eq('ok')])-len(joined))},indent=2))
 print('COMPLETE usable recordings',len(joined),'species',joined.species_id.nunique(),flush=True)
