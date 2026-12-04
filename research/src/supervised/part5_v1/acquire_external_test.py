"""Reserve a post-2023 external recording collection before model inference."""
from pathlib import Path
import argparse,json,hashlib,re,time
from concurrent.futures import ThreadPoolExecutor,ProcessPoolExecutor,as_completed
import pandas as pd
import requests
from expand_regional import extract_one

def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def dump(path,x):path.write_text(json.dumps(x,indent=2),encoding='utf-8')
def main(args):
    out=args.out;out.mkdir(parents=True,exist_ok=True)
    for f in ('audio','status','feature_cache','runtime_cache'):(out/f).mkdir(exist_ok=True)
    import os
    os.environ['NUMBA_CACHE_DIR']=str((out/'runtime_cache').resolve())
    current=pd.read_csv(args.data,dtype={'recording_id':str});roster=sorted(current.species_id.unique());cells=set(current.location_group);people=set(current.recordist.dropna());excluded=set(current.recording_id);hashes=set(current.sha256.dropna())
    excluded.update(pd.read_csv(args.root/'data/processed/master_metadata.csv',usecols=['recording_id'],dtype=str).recording_id)
    for source in [args.root/'data/processed/supervised/expanded_birds_v1/download_selection.csv',args.root/'data/processed/supervised/expanded_species_v1/download_selection.csv',args.data.parent/'download_selection.csv']:
        if source.exists():excluded.update(pd.read_csv(source,dtype={'recording_id':str}).recording_id)
    selection=out/'selection.csv'
    if not selection.exists():
        selected=[];support=[]
        for sp in roster:
            path=args.root/'data/raw/external/expanded_species_v1/metadata'/(sp.replace(' ','_')+'.json');pool=[]
            records=json.loads(path.read_text(encoding='utf-8')).get('recordings',[]) if path.exists() else []
            seen=set()
            for r in records:
                rid=str(r['id'])
                if rid in excluded or rid in seen or (r.get('gen','')+' '+r.get('sp','')).strip()!=sp:continue
                if r.get('q') not in ('A','B','C') or not r.get('file'):continue
                try:
                    lat,lon=float(r['lat']),float(r['lon']);length=sum(float(v)*60**i for i,v in enumerate(r['length'].split(':')[::-1]));date=pd.to_datetime(r.get('date'),errors='coerce')
                except (ValueError,TypeError,KeyError):continue
                if pd.isna(date) or date<pd.Timestamp('2024-01-01') or date>pd.Timestamp('2026-12-04') or not (3<=length<=120 and -90<=lat<=90 and -180<=lon<=180):continue
                cell=f'{lat:.1f},{lon:.1f}'
                if cell in cells or re.search(r'\b(captive|zoo|aviary)\b',r.get('rmk','')+' '+r.get('loc',''),re.I):continue
                seen.add(rid);pool.append(dict(recording_id=rid,species_id=sp,common_name=r.get('en'),latitude=lat,longitude=lon,location_group=cell,recordist=r.get('rec',''),date=r.get('date'),country=r.get('cnt'),location=r.get('loc'),quality=r['q'],duration_seconds=length,audio_url=r['file'],license=r.get('lic'),source_url='https://xeno-canto.org/'+rid,rank=hashlib.sha256(('5612|external|'+rid).encode()).hexdigest()))
            count=len(pool);used_cells=set();used_people=set()
            for _ in range(min(args.per_species,len(pool))):
                row=min(pool,key=lambda r:(r['location_group'] in used_cells,r['recordist'] in people,r['recordist'] in used_people,r['rank']));pool.remove(row);selected.append(row);used_cells.add(row['location_group']);used_people.add(row['recordist'])
            support.append(dict(species_id=sp,candidates=count,selected=min(args.per_species,count)))
        pd.DataFrame(selected).to_csv(selection,index=False);pd.DataFrame(support).to_csv(out/'selection_support.csv',index=False)
        dump(out/'protocol.json',dict(purpose='Additional external test, never training; approved as a separate test with incomplete species coverage',prediction_roster=roster,selection='Up to5 per original species, deterministic; post2023 recording dates, A/B/C,3-120s, valid coordinates, cells absent from entire existing cohort; no explicit captive metadata; prefer new recordists and distinct cells',date_window=['2024-01-01','2026-12-04'],source_data_sha256=sha(args.data),selection_sha256=sha(selection),declared_before_predictions=True,model_basis='Official BirdNET2.4 documentation dates acoustic model to June2023; metadata dates reduce but do not prove absence of reposted/misdated audio',model_reference='https://birdnet-team.github.io/BirdNET-Analyzer/stable/models.html#birdnet-2-4',limits=['Incomplete species coverage must be stated; prediction task remains105 labels','No geography filter or narrowed species list at inference','Public recording dates and focal labels are not independently adjudicated','Spatial-cell separation does not guarantee recordist independence','Do not tune on this collection or substitute its scores for the original holdout']))
    else:assert json.loads((out/'protocol.json').read_text())['source_data_sha256']==sha(args.data)
    selected=pd.read_csv(selection,dtype={'recording_id':str});print('Reserved',len(selected),'recordings across',selected.species_id.nunique(),'of105 species',flush=True)
    def download(row):
        path=out/'audio'/f"{row['recording_id']}.mp3";status=out/'status'/f"{row['recording_id']}.json"
        if status.exists() and path.exists():
            saved=json.loads(status.read_text())
            if saved.get('status')=='ok' and sha(path)==saved['sha256']:return saved
        result=dict(recording_id=row['recording_id'],status='failed')
        for attempt in range(3):
            try:
                url=row['audio_url'];url='https:'+url if url.startswith('//') else url
                with requests.get(url,timeout=(15,60),stream=True) as response:
                    if response.status_code!=200:raise ValueError('HTTP_'+str(response.status_code))
                    if 'text/html' in response.headers.get('content-type',''):raise ValueError('HTML_response')
                    b=bytearray()
                    for chunk in response.iter_content(65536):
                        b.extend(chunk)
                        if len(b)>25_000_000:raise ValueError('size_limit')
                    if not b:raise ValueError('empty_audio')
                tmp=path.with_suffix('.part');tmp.write_bytes(b);tmp.replace(path);result.update(status='ok',sha256=sha(path),bytes=len(b));break
            except Exception as exc:
                result['reason']=str(exc) if isinstance(exc,ValueError) else type(exc).__name__
                if result['reason'] in ('size_limit','HTTP_404','HTTP_410'):break
                time.sleep(attempt+1)
        dump(status,result);return result
    statuses=[]
    with ThreadPoolExecutor(max_workers=4) as pool:
        for future in as_completed([pool.submit(download,r) for r in selected.to_dict('records')]):
            statuses.append(future.result())
            if len(statuses)%25==0:print('External downloads',len(statuses),'/',len(selected),flush=True)
    pd.DataFrame(statuses).to_csv(out/'download_status.csv',index=False)
    unique=[];duplicate=[]
    for row in sorted(statuses,key=lambda r:r['recording_id']):
        if row['status']!='ok':continue
        if row['sha256'] in hashes:duplicate.append(row);continue
        hashes.add(row['sha256']);unique.append(row)
    features=[]
    with ProcessPoolExecutor(max_workers=1) as pool:
        for future in as_completed([pool.submit(extract_one,args.root,out,row) for row in unique]):
            features.append(future.result())
            if len(features)%25==0:print('External features',len(features),'/',len(unique),flush=True)
    pd.DataFrame(features).to_csv(out/'extraction.csv',index=False);pd.DataFrame(duplicate).to_csv(out/'duplicate_audio.csv',index=False)
    features=pd.DataFrame(features);usable=selected.merge(features[features.status.eq('ok')],on='recording_id',validate='one_to_one')
    assert set(usable.location_group).isdisjoint(cells) and set(usable.recording_id).isdisjoint(excluded)
    usable.to_csv(out/'external_features.csv',index=False);usable.groupby('species_id').agg(recordings=('recording_id','size'),cells=('location_group','nunique')).reindex(roster,fill_value=0).to_csv(out/'final_species_support.csv')
    result=dict(selected=len(selected),downloaded=sum(r['status']=='ok' for r in statuses),usable=len(usable),species_represented=usable.species_id.nunique(),prediction_classes=105,spatial_cells=usable.location_group.nunique(),shared_cells_with_development=0,shared_recordists=len(set(usable.recordist.dropna())&people),data_sha256=sha(out/'external_features.csv'),model_predictions_made=False)
    dump(out/'completion.json',result);print(json.dumps(result),flush=True)

if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('--root',type=Path,required=True);ap.add_argument('--data',type=Path,required=True);ap.add_argument('--out',type=Path,required=True);ap.add_argument('--per-species',type=int,default=5);main(ap.parse_args())
