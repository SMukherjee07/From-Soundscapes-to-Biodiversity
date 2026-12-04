"""Resumable real-data regional expansion; no models or test scores are used."""
import os
for name in ('OPENBLAS_NUM_THREADS', 'OMP_NUM_THREADS', 'MKL_NUM_THREADS'):
    os.environ[name] = '1'
import argparse, hashlib, json, re, sys, time, importlib.metadata
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor, ProcessPoolExecutor, as_completed
import pandas as pd
import requests

def save_json(path, value):
    temp = path.with_suffix('.tmp')
    temp.write_text(json.dumps(value, indent=2), encoding='utf-8')
    temp.replace(path)

EXTRACTOR = None
def extract_one(root, out, status):
    global EXTRACTOR
    if EXTRACTOR is None:
        source = (root/'research/src/supervised/extract_expanded.py').read_text()
        source = source.split("if __name__=='__main__':")[0]
        source = re.sub(r"ROOT=Path\(__file__\).*?CACHE.mkdir\(exist_ok=True\)", "ROOT=PROJECT_ROOT;RAW=NEW_OUT;OUT=NEW_OUT;CACHE=OUT/'feature_cache'", source)
        sys.path.insert(0,str(root/'research/src/supervised'))
        namespace = {'__file__':str(root/'research/src/supervised/extract_expanded.py'),'PROJECT_ROOT':root,'NEW_OUT':out}
        exec(compile(source,'existing_feature_extractor','exec'),namespace)
        EXTRACTOR = namespace['extract']
    result = EXTRACTOR(status['recording_id'])
    result['sha256'] = status['sha256']
    return result

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--root', type=Path, required=True)
    ap.add_argument('--per-state', type=int, default=500)
    ap.add_argument('--workers', type=int, default=4)
    ap.add_argument('--out', type=Path)
    ap.add_argument('--download-only', action='store_true')
    ap.add_argument('--extract-only', action='store_true')
    ap.add_argument('--cpu-workers', type=int, default=3)
    ap.add_argument('--limit', type=int, default=0, help='Real-recording execution check; selection stays fixed')
    args = ap.parse_args()
    root = args.root
    out = args.out or root/'research/outputs/part5_v1/regional_expansion_v2'
    out.mkdir(parents=True, exist_ok=True)
    cache_root = out/'runtime_cache'
    cache_root.mkdir(exist_ok=True)
    os.environ['NUMBA_CACHE_DIR'] = str(cache_root.resolve())
    versions = {}
    for package in ('numpy','pandas','requests','librosa','scikit-maad','soundfile','numba'):
        try: versions[package] = importlib.metadata.version(package)
        except importlib.metadata.PackageNotFoundError: versions[package] = None
    save_json(out/'runtime.json',dict(python=sys.version,packages=versions,script_sha256=hashlib.sha256(Path(__file__).read_bytes()).hexdigest()))
    for sub in ('audio', 'status', 'feature_cache'):
        (out/sub).mkdir(exist_ok=True)
    base = pd.read_csv(root/'data/processed/supervised/expanded_birds_v1/expanded_features.csv', dtype={'recording_id':str})
    species_base = pd.read_csv(root/'data/processed/supervised/expanded_species_v1/expanded_features.csv', dtype={'recording_id':str})
    roster = set(pd.read_csv(root/'data/processed/supervised/species_audit_v1/audit_development_data.csv').species_id)
    excluded = set(species_base.recording_id) | set(base.recording_id)
    excluded.update(pd.read_csv(root/'data/processed/master_metadata.csv', usecols=['recording_id'], dtype=str).recording_id)
    for p in (root/'audio').rglob('*.mp3'):
        match = re.search(r'(\d+)', p.stem)
        if match: excluded.add(match[1])
    selection_path = out/'download_selection.csv'
    if selection_path.exists():
        selected = pd.read_csv(selection_path, dtype={'recording_id':str})
    else:
        picked = []; seen = set(excluded)
        states = {'TX':('Texas',25.8,36.5,-106.7,-93.5), 'CA':('California',32.5,42,-124.5,-114.1), 'AZ':('Arizona',31.3,37,-114.9,-109)}
        for state, (name, south, north, west, east) in states.items():
            records = json.loads((root/f'data/raw/external/expanded_birds_v1/metadata_{state}.json').read_text(encoding='utf-8'))
            pool = []
            for x in records:
                rid = str(x['id']); sp = (x.get('gen','')+' '+x.get('sp','')).strip()
                if rid in seen or sp not in roster or x.get('q') not in ('A','B','C') or not x.get('file') or x.get('cnt') != 'United States': continue
                try:
                    lat,lon = float(x['lat']),float(x['lon'])
                    duration = sum(float(v)*60**i for i,v in enumerate(x['length'].split(':')[::-1]))
                except (ValueError,KeyError,TypeError): continue
                if not (south<=lat<=north and west<=lon<=east and 2<=duration<=120): continue
                if not re.search(r'\b'+name+r'\b', x.get('loc','')): continue
                if re.search(r'\b(captive|zoo|aviary)\b', x.get('rmk','')+' '+x.get('loc',''), re.I): continue
                seen.add(rid)
                pool.append(dict(recording_id=rid,model_state=state,species_id=sp,common_name=x.get('en'),latitude=lat,longitude=lon,location_group=f'{lat:.1f},{lon:.1f}',recordist=x.get('rec',''),date=x.get('date',''),location=x.get('loc',''),quality=x['q'],duration_seconds=duration,audio_url=x['file'],license=x.get('lic'),source_url='https://xeno-canto.org/'+rid,rank=hashlib.sha256(('5612|'+rid).encode()).hexdigest()))
            existing = base[base.model_state.eq(state)]
            cells = set(existing.location_group); people = existing.recordist.value_counts().to_dict(); counts = existing.species_id.value_counts().to_dict()
            n = min(args.per_state, len(pool))
            for _ in range(n):
                row = min(pool, key=lambda r:(r['location_group'] in cells, counts.get(r['species_id'],0), people.get(r['recordist'],0),r['rank']))
                pool.remove(row); picked.append(row); cells.add(row['location_group'])
                counts[row['species_id']] = counts.get(row['species_id'],0)+1
                people[row['recordist']] = people.get(row['recordist'],0)+1
            print(state, 'selected', n, flush=True)
        if not picked: raise RuntimeError('No eligible unused cached recordings')
        selected = pd.DataFrame(picked); selected.to_csv(selection_path,index=False)
        save_json(out/'protocol.json', dict(seed=5612,per_state_budget=args.per_state,selection='Original 108-species roster; new cells, species coverage, recordist diversity, deterministic ties',filters='Existing A/B/C, 2-120s, United States, state locality plus bounding box; no explicit captive metadata',limitations=['State locality and bounding box are not polygon verification','Spatial cells and recordists can remain dependent','Focal recordings are not biodiversity censuses'],evaluation='Not assigned here. Freeze evaluation groups before model fitting. Existing cohort is exploratory.',source='Cached real Xeno-canto metadata; availability not assumed',selection_sha256=hashlib.sha256(selection_path.read_bytes()).hexdigest()))
    work = selected.head(args.limit) if args.limit else selected
    def download(row):
        rid = row['recording_id']; status_path = out/'status'/f'{rid}.json'; audio = out/'audio'/f'{rid}.mp3'
        if status_path.exists() and audio.exists():
            saved = json.loads(status_path.read_text())
            if saved.get('status') == 'ok' and hashlib.sha256(audio.read_bytes()).hexdigest() == saved['sha256']: return saved
        if args.extract_only:
            if status_path.exists():
                saved = json.loads(status_path.read_text())
                if saved.get('status') != 'ok': return saved
            return dict(recording_id=rid,status='not_downloaded')
        result = dict(recording_id=rid,status='failed')
        url = row['audio_url']; url = 'https:'+url if url.startswith('//') else url
        for attempt in range(3):
            try:
                with requests.get(url,stream=True,timeout=(15,60)) as response:
                    if response.status_code != 200: raise ValueError('HTTP_'+str(response.status_code))
                    if 'text/html' in response.headers.get('content-type',''): raise ValueError('HTML_response')
                    data = bytearray()
                    for chunk in response.iter_content(65536):
                        data.extend(chunk)
                        if len(data)>25_000_000: raise ValueError('size_limit')
                    if not data: raise ValueError('empty_audio')
                temp = audio.with_suffix('.part'); temp.write_bytes(data); temp.replace(audio)
                result = dict(recording_id=rid,status='ok',bytes=len(data),sha256=hashlib.sha256(data).hexdigest()); break
            except Exception as e:
                result['reason'] = str(e)[:80] if isinstance(e,ValueError) else type(e).__name__
                if isinstance(e,ValueError) and str(e) in ('size_limit','HTTP_404','HTTP_410'): break
                time.sleep(attempt+1)
        save_json(status_path,result); return result
    statuses = []
    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        jobs = [pool.submit(download,r) for r in work.to_dict('records')]
        for future in as_completed(jobs):
            statuses.append(future.result())
            if len(statuses)%25 == 0 or len(statuses)==len(jobs):
                status_name = 'extraction_input_status.csv' if args.extract_only else ('check_download_status.csv' if args.limit else 'download_status.csv')
                pd.DataFrame(statuses).to_csv(out/status_name,index=False)
                print('Audio checked' if args.extract_only else 'Downloads',len(statuses),'/',len(jobs),'ok',sum(s['status']=='ok' for s in statuses),flush=True)
    if args.download_only: return
    # Execute existing extraction definitions with redirected paths, avoiding imports
    # that create or alter previous experiment output directories.
    old_hashes = set(species_base.sha256.dropna()) | set(base.sha256.dropna()); seen_hashes=set(old_hashes)
    features=[]; duplicates=[]; unique=[]
    for s in sorted(statuses,key=lambda s:s['recording_id']):
        if s['status']!='ok': continue
        if s['sha256'] in seen_hashes: duplicates.append(s); continue
        seen_hashes.add(s['sha256'])
        unique.append(s)
    with ProcessPoolExecutor(max_workers=args.cpu_workers) as pool:
        jobs = [pool.submit(extract_one,root,out,s) for s in unique]
        for future in as_completed(jobs):
            features.append(future.result())
            if len(features)%25==0 or len(features)==len(jobs):
                pd.DataFrame(features).to_csv(out/'extracted_features.csv',index=False)
                print('Extracted',len(features),'/',len(jobs),flush=True)
    pd.DataFrame(duplicates).to_csv(out/'duplicate_audio.csv',index=False)
    if not features: raise RuntimeError('No unique recordings extracted; inspect download_status.csv')
    extracted = pd.DataFrame(features); extracted.to_csv(out/'extracted_features.csv',index=False)
    new = selected.merge(extracted[extracted.status.eq('ok')],on='recording_id',validate='one_to_one')
    combined = pd.concat([base,new],ignore_index=True).drop_duplicates('recording_id')
    combined.to_csv(out/'expanded_features.csv',index=False)
    combined.groupby(['model_state','species_id']).agg(recordings=('recording_id','size'),locations=('location_group','nunique'),recordists=('recordist','nunique')).to_csv(out/'species_state_support.csv')
    # Freeze the original 105-species task; extra data never changes its roster.
    old_support = species_base.groupby('species_id').agg(n=('recording_id','size'),cells=('location_group','nunique'))
    fixed_roster = old_support.index[(old_support.n>=10)&(old_support.cells>=5)]
    assert len(fixed_roster)==105, 'Original species roster changed; review before proceeding'
    old_species = species_base[species_base.species_id.isin(fixed_roster)]
    updated_species = pd.concat([old_species,new[new.species_id.isin(fixed_roster)]],ignore_index=True)
    assert updated_species.recording_id.is_unique and combined.recording_id.is_unique
    updated_species.to_csv(out/'expanded_species_105_features.csv',index=False)
    summary=dict(selected=len(selected),attempted=len(work),downloaded=sum(s['status']=='ok' for s in statuses),new_usable=len(new),failed_extraction=int(extracted.status.ne('ok').sum()),duplicate_audio=len(duplicates),combined_regional=len(combined),state_counts=combined.model_state.value_counts().to_dict(),fixed_species_count=len(fixed_roster),species_recordings_before=len(old_species),species_recordings_after=len(updated_species),partial_run=bool(args.limit) or any(s['status']=='not_downloaded' for s in statuses))
    save_json(out/'completion.json',summary); print(json.dumps(summary),flush=True)

if __name__ == '__main__': main()
