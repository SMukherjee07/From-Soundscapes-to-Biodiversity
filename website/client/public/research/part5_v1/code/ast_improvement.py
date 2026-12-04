"""Frozen AST audio embeddings and training-only spatial validation.

No held-out test embeddings or predictions are produced by this script.
Run with the separate work/ast_env environment. Resume extraction from its cache.
"""
import os
for key in ('OMP_NUM_THREADS','OPENBLAS_NUM_THREADS','MKL_NUM_THREADS'):
    os.environ[key]='2'
os.environ['HF_HUB_DISABLE_TELEMETRY']='1'
os.environ['HF_HUB_DISABLE_SYMLINKS_WARNING']='1'
from pathlib import Path
import argparse,hashlib,json,time,sys
from datetime import datetime,timezone
import numpy as np
import pandas as pd

MODEL='MIT/ast-finetuned-audioset-10-10-0.4593'
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def dump(path,data):
    temp=path.with_suffix('.tmp');temp.write_text(json.dumps(data,indent=2,default=lambda x:x.item() if hasattr(x,'item') else str(x)),encoding='utf-8');temp.replace(path)
def read(path):return json.loads(path.read_text(encoding='utf-8'))

def context(args):
    args.out.mkdir(parents=True,exist_ok=True)
    (args.out/'embeddings').mkdir(exist_ok=True)
    cache=args.out/'runtime_cache';cache.mkdir(exist_ok=True)
    os.environ['NUMBA_CACHE_DIR']=str(cache.resolve());os.environ['HF_HOME']=str((args.out/'huggingface').resolve())
    d=pd.read_csv(args.data,dtype={'recording_id':str}).sort_values('recording_id').reset_index(drop=True)
    split=pd.read_csv(args.baseline/'split.csv',dtype={'recording_id':str});base=read(args.baseline/'protocol.json')
    assert sha(args.data)==base['data_sha256'] and sha(args.baseline/'split.csv')==base['split_sha256']
    assert d.recording_id.tolist()==split.recording_id.tolist()
    train=d[split.partition.eq('train')].copy().reset_index(drop=True)
    train['validation_fold']=split.loc[split.partition.eq('train'),'validation_fold'].to_numpy()
    assert train.species_id.nunique()==105
    protocol=args.out/'protocol.json'
    if not protocol.exists():
        from huggingface_hub import HfApi
        revision=HfApi().model_info(MODEL).sha
        dump(protocol,dict(created_utc=datetime.now(timezone.utc).isoformat(),model=MODEL,revision=revision,precision='dynamic_int8' if args.quantize else 'float32',source_data_sha256=base['data_sha256'],split_sha256=base['split_sha256'],training_rows=len(train),classes=base['classes'],partition='Training rows only; no original held-out test prediction permitted',window='One deterministic centered ten-second window per recording; shorter recordings use all available audio and the pretrained extractor padding',embedding='Frozen AST pooler_output; classifier head not used',normalization='Original pretrained AudioSet input normalization; downstream scaling fit inside each training fold',candidates={'AST_Logistic_C':[.01,.1,1.,10.],'AST_plus_acoustic_Logistic_C':[.01,.1,1.,10.],'AST_RBF_SVC_C':[1.,10.,100.]},selection='Mean accuracy on the three original training-only spatial folds; macro-F1 secondary; fixed candidate order breaks ties',limitations=['AudioSet pretraining overlap with these Xeno-canto recordings is unchecked','Model family proposed after observing the earlier handcrafted-feature benchmark; exploratory research','Central window may miss some calls; do not change pooling based on test scores','The original test set is already examined; a new independent evaluation collection is needed for a confirmatory improvement claim']))
    p=read(protocol);assert p['source_data_sha256']==base['data_sha256'] and p['split_sha256']==base['split_sha256']
    assert p.get('precision','float32')==('dynamic_int8' if args.quantize else 'float32'), 'Use a separate folder for different encoder precision'
    return train,base,p

def extract(args):
    train,base,protocol=context(args)
    from transformers import ASTFeatureExtractor,ASTModel
    import torch,librosa
    torch.set_num_threads(args.threads)
    feature_extractor=ASTFeatureExtractor.from_pretrained(MODEL,revision=protocol['revision'],cache_dir=args.out/'huggingface')
    model,loading=ASTModel.from_pretrained(MODEL,revision=protocol['revision'],cache_dir=args.out/'huggingface',use_safetensors=True,output_loading_info=True)
    dump(args.out/'checkpoint_loading.json',loading)
    assert not loading.get('missing_keys') and not loading.get('mismatched_keys'), 'Encoder weights were not fully loaded'
    model.eval()
    if args.quantize:model=torch.ao.quantization.quantize_dynamic(model,{torch.nn.Linear},dtype=torch.qint8)
    audio_roots=[args.data.parent/'audio',args.root/'data/raw/external/expanded_birds_v1/audio',args.root/'data/raw/external/expanded_species_v1/audio']
    rows=train.head(args.limit) if args.limit else train
    start=time.perf_counter();timings=[];failed=[]
    for row in rows.itertuples():
        dest=args.out/'embeddings'/f'{row.recording_id}.npz'
        if dest.exists():continue
        audio=next((root/f'{row.recording_id}.mp3' for root in audio_roots if (root/f'{row.recording_id}.mp3').exists()),None)
        if audio is None:failed.append(dict(recording_id=row.recording_id,reason='audio_missing'));continue
        if sha(audio)!=row.sha256:raise RuntimeError('Audio hash differs: '+row.recording_id)
        began=time.perf_counter()
        try:
            waveform,sr=librosa.load(audio,sr=16000,mono=True)
            length=160000;offset=max(0,(len(waveform)-length)//2);waveform=waveform[offset:offset+length]
            inputs=feature_extractor(waveform,sampling_rate=16000,return_tensors='pt')
            with torch.inference_mode():embedding=model(**inputs).pooler_output[0].cpu().numpy().astype('float32')
            assert embedding.shape==(768,) and np.isfinite(embedding).all()
            np.savez_compressed(dest,embedding=embedding,recording_id=row.recording_id,audio_sha256=row.sha256,revision=protocol['revision'])
            elapsed=time.perf_counter()-began;timings.append(elapsed)
        except Exception as exc:
            failed.append(dict(recording_id=row.recording_id,reason=type(exc).__name__+': '+str(exc)[:200]))
            if len(failed)>=3:break
        if len(timings)%10==0:
            cached=sum((args.out/'embeddings'/f'{rid}.npz').exists() for rid in train.recording_id)
            dump(args.out/'progress.json',dict(cached=cached,total=len(train),failed=failed,median_seconds_per_recording=float(np.median(timings)),elapsed_seconds=time.perf_counter()-start,test_embeddings_created=False))
            print('Training embeddings',cached,'/',len(train),'median seconds',round(float(np.median(timings)),2),flush=True)
        if args.max_minutes and (time.perf_counter()-start)>args.max_minutes*60:break
    cached=sum((args.out/'embeddings'/f'{rid}.npz').exists() for rid in train.recording_id)
    status=dict(training_rows=len(train),cached=cached,new_embeddings=len(timings),failed=failed,elapsed_seconds=time.perf_counter()-start,median_seconds_per_recording=float(np.median(timings)) if timings else None,complete=cached==len(train),test_embeddings_created=False)
    dump(args.out/'extraction_status.json',status);print(json.dumps(status),flush=True)

def validate(args,context_data=None):
    train,base,protocol=context_data if context_data is not None else context(args)
    from sklearn.pipeline import make_pipeline
    from sklearn.preprocessing import StandardScaler
    from sklearn.impute import SimpleImputer
    from sklearn.linear_model import LogisticRegression
    from sklearn.svm import SVC
    from sklearn.metrics import accuracy_score,f1_score
    import joblib
    vectors=[]
    for row in train.itertuples():
        path=args.out/'embeddings'/f'{row.recording_id}.npz'
        if not path.exists():raise RuntimeError('Extraction incomplete; no partial-cohort scores allowed')
        z=np.load(path);assert str(z['audio_sha256'])==row.sha256 and str(z['revision'])==protocol['revision'];vectors.append(z['embedding'])
    X=np.stack(vectors);acoustic=train[base['features']].to_numpy();classes=protocol['classes'];y=np.array([classes.index(s) for s in train.species_id]);k=len(classes)
    specs=[(name,c) for name,values in protocol['candidates'].items() for c in values]
    records=[];predictions=[];cache=args.out/'validation';cache.mkdir(exist_ok=True)
    for candidate,(name,c) in enumerate(specs):
        values=np.concatenate([X,acoustic],axis=1) if '_plus_acoustic_' in name else X
        for fold in range(3):
            a=np.flatnonzero(train.validation_fold.ne(fold));b=np.flatnonzero(train.validation_fold.eq(fold));assert set(train.iloc[a].location_group).isdisjoint(train.iloc[b].location_group)
            file=cache/f'{candidate}_{fold}.json'
            if file.exists():result=read(file)
            else:
                classifier=SVC(C=c,kernel='rbf',gamma='scale') if name.endswith('RBF_SVC_C') else LogisticRegression(C=c,max_iter=3000,random_state=5612)
                model=make_pipeline(SimpleImputer(strategy='median'),StandardScaler(),classifier).fit(values[a],y[a]);pred=model.predict(values[b])
                result=dict(candidate=candidate,model=name,C=c,fold=fold,accuracy=accuracy_score(y[b],pred),macro_f1=f1_score(y[b],pred,labels=np.arange(k),average='macro',zero_division=0),predictions=[dict(recording_id=rid,actual=int(actual),predicted=int(guess)) for rid,actual,guess in zip(train.iloc[b].recording_id,y[b],pred)])
                dump(file,result);print(name,c,'fold',fold+1,'validation accuracy',round(result['accuracy'],4),flush=True)
            records.append({key:value for key,value in result.items() if key!='predictions'});predictions.extend(dict(candidate=candidate,fold=fold,**p) for p in result['predictions'])
    scores=pd.DataFrame(records);scores.to_csv(args.out/'validation_scores.csv',index=False);pd.DataFrame(predictions).to_csv(args.out/'validation_predictions.csv',index=False)
    summary=scores.groupby(['candidate','model','C'],as_index=False).agg(mean_accuracy=('accuracy','mean'),mean_macro_f1=('macro_f1','mean'));summary=summary.sort_values(['mean_accuracy','candidate'],ascending=[False,True]);summary.to_csv(args.out/'validation_comparison.csv',index=False)
    best=summary.iloc[0];name=best.model;c=float(best.C);values=np.concatenate([X,acoustic],axis=1) if '_plus_acoustic_' in name else X
    classifier=SVC(C=c,kernel='rbf',gamma='scale') if name.endswith('RBF_SVC_C') else LogisticRegression(C=c,max_iter=3000,random_state=5612)
    model=make_pipeline(SimpleImputer(strategy='median'),StandardScaler(),classifier).fit(values,y);joblib.dump(model,args.out/'selected_classifier.joblib')
    dump(args.out/'selection.json',dict(selection_utc=datetime.now(timezone.utc).isoformat(),model=name,C=c,mean_validation_accuracy=float(best.mean_accuracy),mean_validation_macro_f1=float(best.mean_macro_f1),training_rows=len(train),test_evaluated=False,checkpoint_revision=protocol['revision'],classifier_sha256=sha(args.out/'selected_classifier.joblib')))
    print(summary.to_string(index=False),flush=True)

if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('command',choices=['extract','validate']);ap.add_argument('--root',type=Path,required=True);ap.add_argument('--data',type=Path,required=True);ap.add_argument('--baseline',type=Path,required=True);ap.add_argument('--out',type=Path,required=True);ap.add_argument('--limit',type=int,default=0);ap.add_argument('--threads',type=int,default=2);ap.add_argument('--max-minutes',type=float,default=0);ap.add_argument('--quantize',action='store_true')
    args=ap.parse_args();{'extract':extract,'validate':validate}[args.command](args)
