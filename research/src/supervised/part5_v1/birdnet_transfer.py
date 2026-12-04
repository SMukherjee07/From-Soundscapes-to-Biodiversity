"""BirdNET2.4 embeddings; contaminated-source CV is selection only, not final evidence.

Final evidence must use the separately reserved post-2023 external collection.
"""
import os
os.environ['TF_CPP_MIN_LOG_LEVEL']='2'
for key in ('OMP_NUM_THREADS','OPENBLAS_NUM_THREADS','MKL_NUM_THREADS','TF_NUM_INTEROP_THREADS','TF_NUM_INTRAOP_THREADS'):os.environ[key]='1'
from pathlib import Path
import argparse,json,hashlib,time
from datetime import datetime,timezone
import numpy as np
import pandas as pd

def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def dump(p,x):p.write_text(json.dumps(x,indent=2),encoding='utf-8')
def read(p):return json.loads(p.read_text(encoding='utf-8'))
def context(args):
    args.out.mkdir(parents=True,exist_ok=True);(args.out/'embeddings').mkdir(exist_ok=True);(args.out/'runtime_cache').mkdir(exist_ok=True)
    os.environ['NUMBA_CACHE_DIR']=str((args.out/'runtime_cache').resolve());os.environ['KERAS_HOME']=str((args.out/'runtime_cache/keras').resolve())
    base=read(args.baseline/'protocol.json');d=pd.read_csv(args.data,dtype={'recording_id':str}).sort_values('recording_id').reset_index(drop=True);m=pd.read_csv(args.baseline/'split.csv',dtype={'recording_id':str})
    assert sha(args.data)==base['data_sha256'] and sha(args.baseline/'split.csv')==base['split_sha256'] and d.recording_id.tolist()==m.recording_id.tolist()
    train=d[m.partition.eq('train')].copy().reset_index(drop=True);train['validation_fold']=m.loc[m.partition.eq('train'),'validation_fold'].to_numpy()
    weights=args.root/'.venv-birdnet/Lib/site-packages/birdnet_analyzer/checkpoints/V2.4/BirdNET_GLOBAL_6K_V2.4_Model_FP32.tflite'
    if not (args.out/'protocol.json').exists():dump(args.out/'protocol.json',dict(created_utc=datetime.now(timezone.utc).isoformat(),model='BirdNET2.4 FP32 frozen embeddings',revision=sha(weights),weights=str(weights),source_data_sha256=base['data_sha256'],split_sha256=base['split_sha256'],classes=base['classes'],training_rows=len(train),window='Mean of up to3 three-second windows at start, middle and end; shorter audio zero-padded to3s;48kHz mono',candidates={'BirdNET_Logistic_C':[.01,.1,1.,10.],'BirdNET_plus_acoustic_Logistic_C':[.01,.1,1.,10.],'BirdNET_RBF_SVC_C':[1.,10.,100.]},selection='Mean accuracy on original training-only spatial folds; candidates fixed before external predictions',release_reference='https://birdnet-team.github.io/BirdNET-Analyzer/stable/models.html#birdnet-2-4',release_date='June2023 (official documentation)',limitations=['Pretrained on Xeno-canto; original-cohort CV may contain pretraining overlap and cannot establish generalization','Use post2023 external recordings for separate final evaluation; dates are supplied metadata, not independent adjudication','Prediction roster remains105; external collection covers only a subset','No location/species-range filtering; no manual taxonomy substitutions required because classifier uses embeddings','Model weights licensed CC-BY-NC-SA4.0; preserve attribution and applicable license terms']))
    p=read(args.out/'protocol.json');assert p['revision']==sha(weights) and p['source_data_sha256']==base['data_sha256']
    return train,base,p

def load_encoder(protocol):
    from birdnet_analyzer import model,config
    config.MODEL_PATH=protocol['weights'];config.TFLITE_THREADS=1
    model.load_model(False)
    return model

def encode_file(path,encoder):
    import librosa
    y,sr=librosa.load(path,sr=48000,mono=True);n=144000
    if len(y)<n:windows=[np.pad(y,(0,n-len(y)))]
    else:windows=[y[s:s+n] for s in sorted(set([0,(len(y)-n)//2,len(y)-n]))]
    values=encoder.embeddings(np.stack(windows).astype('float32'));assert values.shape==(len(windows),1024) and np.isfinite(values).all()
    return values.mean(axis=0).astype('float32')

def extract(args):
    train,base,p=context(args);encoder=load_encoder(p);start=time.perf_counter();failures=[];count=0
    roots=[args.data.parent/'audio',args.root/'data/raw/external/expanded_birds_v1/audio',args.root/'data/raw/external/expanded_species_v1/audio']
    for row in (train.head(args.limit) if args.limit else train).itertuples():
        dest=args.out/'embeddings'/f'{row.recording_id}.npz'
        if dest.exists():continue
        source=next((r/f'{row.recording_id}.mp3' for r in roots if (r/f'{row.recording_id}.mp3').exists()),None)
        if source is None or sha(source)!=row.sha256:raise RuntimeError('Missing or mismatched audio '+row.recording_id)
        try:
            embedding=encode_file(source,encoder);np.savez_compressed(dest,embedding=embedding,recording_id=row.recording_id,audio_sha256=row.sha256,revision=p['revision']);count+=1
        except Exception as exc:
            failures.append(dict(recording_id=row.recording_id,reason=type(exc).__name__+': '+str(exc)[:150]))
            if len(failures)>=3:break
        if count%25==0:
            cached=sum((args.out/'embeddings'/f'{rid}.npz').exists() for rid in train.recording_id);dump(args.out/'progress.json',dict(cached=cached,total=len(train),failed=failures,elapsed_seconds=time.perf_counter()-start));print('BirdNET training embeddings',cached,'/',len(train),flush=True)
    cached=sum((args.out/'embeddings'/f'{rid}.npz').exists() for rid in train.recording_id);result=dict(cached=cached,total=len(train),failed=failures,elapsed_seconds=time.perf_counter()-start,complete=cached==len(train),test_predictions_made=False);dump(args.out/'extraction_status.json',result);print(json.dumps(result),flush=True)

if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('command',choices=['extract','validate']);ap.add_argument('--root',type=Path,required=True);ap.add_argument('--data',type=Path,required=True);ap.add_argument('--baseline',type=Path,required=True);ap.add_argument('--out',type=Path,required=True);ap.add_argument('--limit',type=int,default=0);args=ap.parse_args()
    if args.command=='extract':extract(args)
    else:
        from ast_improvement import validate
        validate(args,context_data=context(args))
