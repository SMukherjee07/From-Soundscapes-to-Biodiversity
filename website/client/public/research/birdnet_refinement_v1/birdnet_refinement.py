"""Development-only BirdNET head and audio-pooling experiments.

Never reads audio or predictions from either existing test collection.
Commands: prepare, extract, sparse, dense, finalize. Separate encoder/head environments.
"""
import os
for k in ('OMP_NUM_THREADS','OPENBLAS_NUM_THREADS','MKL_NUM_THREADS','TF_NUM_INTEROP_THREADS','TF_NUM_INTRAOP_THREADS'):os.environ[k]='2'
os.environ['TF_CPP_MIN_LOG_LEVEL']='3'
from pathlib import Path
from datetime import datetime,timezone
import argparse,json,hashlib,time,warnings
import numpy as np
import pandas as pd
SEED=5614
ROOT=Path(r'C:\Users\Samanwita\Downloads\from-soundscapes-to-biodiversity')
OUT=Path(__file__).resolve().parent
DEST=OUT/'birdnet_refinement_v1'
HEADS=[dict(width=128,dropout=.3,weight_decay=.001),dict(width=256,dropout=.5,weight_decay=.01)]
EPOCHS=[20,40,80]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def read(p):return json.loads(p.read_text(encoding='utf-8'))
def dump(p,v):
    temp=p.with_suffix('.tmp');temp.write_text(json.dumps(v,indent=2,default=lambda x:x.item() if hasattr(x,'item') else str(x)),encoding='utf-8');temp.replace(p)
def context():
    DEST.mkdir(exist_ok=True)
    for f in ['windows','validation','runtime_cache','models']:(DEST/f).mkdir(exist_ok=True)
    os.environ['NUMBA_CACHE_DIR']=str(DEST/'runtime_cache')
    base=read(OUT/'part5_species_v2/protocol.json');old=read(OUT/'birdnet_transfer_v1/protocol.json');data=OUT/'regional_expansion_v2/expanded_species_105_features.csv';splitpath=OUT/'part5_species_v2/split.csv'
    assert sha(data)==base['data_sha256'] and sha(splitpath)==base['split_sha256'] and old['source_data_sha256']==base['data_sha256']
    d=pd.read_csv(data,dtype={'recording_id':str}).sort_values('recording_id').reset_index(drop=True);split=pd.read_csv(splitpath,dtype={'recording_id':str});assert d.recording_id.tolist()==split.recording_id.tolist()
    train=d[split.partition.eq('train')].copy().reset_index(drop=True);train['validation_fold']=split.loc[split.partition.eq('train'),'validation_fold'].to_numpy()
    assert len(train)==2473 and train.species_id.nunique()==105
    spec=dict(created_utc=datetime.now(timezone.utc).isoformat(),seed=SEED,source_data_sha256=sha(data),split_sha256=sha(splitpath),encoder_revision=old['revision'],classes=base['classes'],training_rows=len(train),representations=['mean3','mean_dense','max_dense','mean_max_dense'],windows='Frozen BirdNET2.4;48kHz mono;3-second windows at evenly spaced positions; use3/5/7/9 windows according to duration, capped9; one zero-padded window for clips shorter than3s. Odd counts include start/middle/end. No label- or model-score-based crop selection.',heads=HEADS,epoch_candidates=EPOCHS,logistic_C=[.1,1.,10.],optimizer=dict(name='AdamW',learning_rate=.001,batch_size=64),normalization='StandardScaler fitted only on fold training recordings; finite embeddings required',selection='Highest mean accuracy on the SAME3 original spatial development folds; candidate identifier breaks ties. MacroF1 reported separately. Fixed epoch counts selected across folds, not per-fold optimal checkpoints.',test_policy='No inference on old616-row holdout or previously examined350-row external collection. Independent new evaluation required for a new improvement claim.',limitations=['Development CV was used in earlier searches and is selection-conditioned','BirdNET pretraining overlap remains unresolved in development data','Frozen encoder only: neural classifier head training is not full encoder fine-tuning','No augmented windows are treated as independent recordings; all windows of a recording stay in its fold','Short crops can miss the labelled focal bird or include other species','The external77.1% result remains the original frozen-model result'])
    if not (DEST/'protocol.json').exists():dump(DEST/'protocol.json',spec)
    else:assert all(read(DEST/'protocol.json')[k]==v for k,v in spec.items() if k!='created_utc')
    return train,base,old

ENCODER=None
def initialize_encoder(p):
    global ENCODER
    os.environ['NUMBA_CACHE_DIR']=str(DEST/'runtime_cache')
    from birdnet_transfer import load_encoder
    ENCODER=load_encoder(p)
def encode_row(row):
    import librosa
    dest=DEST/'windows'/f"{row['recording_id']}.npz"
    if dest.exists():
        z=np.load(dest);assert str(z['audio_sha256'])==row['sha256'];return dict(recording_id=row['recording_id'],cached=True,windows=len(z['embeddings']))
    roots=[OUT/'regional_expansion_v2/audio',ROOT/'data/raw/external/expanded_birds_v1/audio',ROOT/'data/raw/external/expanded_species_v1/audio']
    audio=next((r/f"{row['recording_id']}.mp3" for r in roots if (r/f"{row['recording_id']}.mp3").exists()),None)
    assert audio is not None and sha(audio)==row['sha256']
    began=time.time();y,_=librosa.load(audio,sr=48000,mono=True);n=144000
    if len(y)<n:starts=np.array([0]);windows=np.pad(y,(0,n-len(y)))[None,:]
    else:
        count=max(3,min(9,len(y)//n));count=count-1 if count%2==0 else count
        starts=np.unique(np.linspace(0,len(y)-n,count).astype(int));windows=np.stack([y[s:s+n] for s in starts])
    embedding=ENCODER.embeddings(windows.astype('float32')).astype('float32');assert embedding.shape==(len(starts),1024) and np.isfinite(embedding).all()
    revision=read(DEST/'protocol.json')['encoder_revision']
    old=np.load(OUT/'birdnet_transfer_v1/embeddings'/f"{row['recording_id']}.npz")
    assert str(old['audio_sha256'])==row['sha256'] and str(old['revision'])==revision
    indices=sorted(set([0,len(starts)//2,len(starts)-1]));three=embedding[indices].mean(axis=0);reference=old['embedding']
    similarity=float(np.dot(three,reference)/(np.linalg.norm(three)*np.linalg.norm(reference)))
    assert similarity>.999, 'Start/middle/end extraction does not reproduce original encoder features'
    np.savez_compressed(dest,embeddings=embedding,starts_samples=starts,audio_sha256=row['sha256'],revision=revision,baseline_cosine=similarity)
    return dict(recording_id=row['recording_id'],cached=False,windows=len(starts),seconds=time.time()-began,baseline_cosine=similarity)
def extract(workers):
    from concurrent.futures import ProcessPoolExecutor,as_completed
    train,base,old=context();assert sha(Path(old['weights']))==old['revision'];began=time.time();stats=[]
    with ProcessPoolExecutor(max_workers=workers,initializer=initialize_encoder,initargs=(old,)) as pool:
        futures=[pool.submit(encode_row,r) for r in train[['recording_id','sha256']].to_dict('records')]
        for future in as_completed(futures):
            stats.append(future.result())
            if len(stats)%50==0:
                dump(DEST/'extraction_progress.json',dict(completed=len(stats),total=len(train),elapsed_seconds=time.time()-began));print('Development window embeddings',len(stats),'/',len(train),flush=True)
    pd.DataFrame(stats).to_csv(DEST/'extraction_summary.csv',index=False);dump(DEST/'extraction_complete.json',dict(rows=len(stats),elapsed_seconds=time.time()-began,test_audio_read=False));print('Dense extraction complete',flush=True)

def arrays(representations):
    train,base,old=context();x={r:[] for r in representations}
    for row in train.itertuples():
        if 'mean3' in x:
            z=np.load(OUT/'birdnet_transfer_v1/embeddings'/f'{row.recording_id}.npz');assert str(z['audio_sha256'])==row.sha256 and str(z['revision'])==old['revision'];x['mean3'].append(z['embedding'])
        if any(r!='mean3' for r in x):
            z=np.load(DEST/'windows'/f'{row.recording_id}.npz');assert str(z['audio_sha256'])==row.sha256 and str(z['revision'])==old['revision'];v=z['embeddings'];assert np.isfinite(v).all()
            for name in x:
                if name=='mean_dense':x[name].append(v.mean(axis=0))
                if name=='max_dense':x[name].append(v.max(axis=0))
                if name=='mean_max_dense':x[name].append(np.concatenate([v.mean(axis=0),v.max(axis=0)]))
    return train,base,{r:np.stack(v).astype('float32') for r,v in x.items()}
def neural(input_dim,head):
    import torch
    return torch.nn.Sequential(torch.nn.Linear(input_dim,head['width']),torch.nn.ReLU(),torch.nn.Dropout(head['dropout']),torch.nn.Linear(head['width'],105))
def save_prediction(path,candidate,rep,family,setting,fold,ids,y,pred,extra=None):
    from sklearn.metrics import accuracy_score,f1_score
    result=dict(candidate=candidate,representation=rep,family=family,setting=setting,fold=fold,accuracy=accuracy_score(y,pred),macro_f1=f1_score(y,pred,labels=np.arange(105),average='macro',zero_division=0),predictions=[dict(recording_id=rid,actual=int(a),predicted=int(b)) for rid,a,b in zip(ids,y,pred)])
    if extra:result.update(extra)
    dump(path,result)
def validate(representations):
    import torch,joblib
    from sklearn.preprocessing import StandardScaler
    from sklearn.linear_model import LogisticRegression
    from sklearn.pipeline import make_pipeline
    torch.set_num_threads(2)
    train,base,x=arrays(representations);y=np.array([base['classes'].index(v) for v in train.species_id]);began=time.time()
    for rep,X in x.items():
        for fold in range(3):
            a=np.flatnonzero(train.validation_fold.ne(fold));b=np.flatnonzero(train.validation_fold.eq(fold));assert set(train.iloc[a].location_group).isdisjoint(train.iloc[b].location_group)
            for c in [.1,1.,10.]:
                candidate=f'{rep}_logistic_C{c:g}';path=DEST/'validation'/f'{candidate}_fold{fold}.json'
                if path.exists():continue
                if rep=='mean3':
                    old=read(OUT/'birdnet_transfer_v1/validation'/f'{[.01,.1,1.,10.].index(c)}_{fold}.json');assert [r['recording_id'] for r in old['predictions']]==train.iloc[b].recording_id.tolist();pred=np.array([r['predicted'] for r in old['predictions']])
                else:
                    m=make_pipeline(StandardScaler(),LogisticRegression(C=c,max_iter=3000,random_state=5612)).fit(X[a],y[a]);pred=m.predict(X[b])
                save_prediction(path,candidate,rep,'logistic',dict(C=c),fold,train.iloc[b].recording_id,y[b],pred)
            for h,head in enumerate(HEADS):
                paths={e:DEST/'validation'/f'{rep}_neural_h{h}_e{e}_fold{fold}.json' for e in EPOCHS}
                if all(p.exists() for p in paths.values()):continue
                torch.manual_seed(SEED+fold);scaler=StandardScaler().fit(X[a]);xa=torch.from_numpy(scaler.transform(X[a]).astype('float32'));xb=torch.from_numpy(scaler.transform(X[b]).astype('float32'));ya=torch.from_numpy(y[a]).long()
                m=neural(X.shape[1],head);optimizer=torch.optim.AdamW(m.parameters(),lr=.001,weight_decay=head['weight_decay']);loss_fn=torch.nn.CrossEntropyLoss();history=[]
                for epoch in range(1,max(EPOCHS)+1):
                    m.train();permutation=torch.randperm(len(a));total=0.
                    for start in range(0,len(a),64):
                        idx=permutation[start:start+64];optimizer.zero_grad();loss=loss_fn(m(xa[idx]),ya[idx]);assert torch.isfinite(loss);loss.backward();optimizer.step();total+=float(loss.detach())*len(idx)
                    history.append(total/len(a))
                    if epoch in EPOCHS:
                        m.eval()
                        with torch.inference_mode():pred=m(xb).argmax(dim=1).numpy()
                        candidate=f'{rep}_neural_h{h}_e{epoch}';save_prediction(paths[epoch],candidate,rep,'neural',dict(**head,epochs=epoch),fold,train.iloc[b].recording_id,y[b],pred,dict(training_loss=history.copy()))
                print('Completed',rep,'fold',fold+1,'neural head',h+1,'elapsed',round(time.time()-began),'s',flush=True)
        summarize(False)
    print('Validation complete:',','.join(representations),flush=True)

def summarize(final):
    files=list((DEST/'validation').glob('*.json'));rows=[];preds=[]
    for path in files:
        r=read(path);rows.append({k:r[k] for k in ['candidate','representation','family','setting','fold','accuracy','macro_f1']});preds.extend(dict(candidate=r['candidate'],fold=r['fold'],**v) for v in r['predictions'])
    scores=pd.DataFrame(rows);summary=scores.groupby(['candidate','representation','family'],as_index=False).agg(mean_validation_accuracy=('accuracy','mean'),mean_macro_f1=('macro_f1','mean'),folds=('fold','nunique'));summary=summary[summary.folds.eq(3)].sort_values(['mean_validation_accuracy','candidate'],ascending=[False,True]);summary.to_csv(DEST/'validation_comparison.csv',index=False);scores.to_csv(DEST/'validation_scores.csv',index=False);pd.DataFrame(preds).to_csv(DEST/'validation_predictions.csv',index=False)
    if not final:return
    assert len(summary)==36 and len(scores)==108,'Incomplete predeclared search'
    import torch,joblib
    from sklearn.preprocessing import StandardScaler
    from sklearn.pipeline import make_pipeline
    from sklearn.linear_model import LogisticRegression
    torch.set_num_threads(2);best=summary.iloc[0];setting=read(DEST/'validation'/f'{best.candidate}_fold0.json')['setting'];train,base,arrays_by_rep=arrays([best.representation]);X=arrays_by_rep[best.representation];y=np.array([base['classes'].index(v) for v in train.species_id])
    if best.family=='logistic':
        m=make_pipeline(StandardScaler(),LogisticRegression(**setting,max_iter=3000,random_state=5612)).fit(X,y);path=DEST/'models/selected_classifier.joblib';joblib.dump(m,path)
    else:
        torch.manual_seed(SEED);scaler=StandardScaler().fit(X);xa=torch.from_numpy(scaler.transform(X).astype('float32'));ya=torch.from_numpy(y).long();m=neural(X.shape[1],setting);opt=torch.optim.AdamW(m.parameters(),lr=.001,weight_decay=setting['weight_decay']);loss_fn=torch.nn.CrossEntropyLoss()
        for epoch in range(setting['epochs']):
            m.train();permutation=torch.randperm(len(X))
            for start in range(0,len(X),64):
                idx=permutation[start:start+64];opt.zero_grad();loss=loss_fn(m(xa[idx]),ya[idx]);loss.backward();opt.step()
        path=DEST/'models/selected_classifier.pt';torch.save(dict(state_dict=m.state_dict(),input_dim=X.shape[1],setting=setting,classes=base['classes']),path);joblib.dump(scaler,DEST/'models/selected_scaler.joblib')
    original=float(read(OUT/'birdnet_transfer_v1/selection.json')['mean_validation_accuracy'])
    dump(DEST/'selection.json',dict(selected_utc=datetime.now(timezone.utc).isoformat(),candidate=best.candidate,representation=best.representation,family=best.family,setting=setting,mean_validation_accuracy=float(best.mean_validation_accuracy),original_mean_validation_accuracy=original,validation_gain=float(best.mean_validation_accuracy-original),training_rows=len(train),classifier_sha256=sha(path),test_evaluated=False,claim='Development model selection only; no new held-out improvement established'))
    print(summary.to_string(index=False),flush=True)

if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('command',choices=['prepare','extract','sparse','dense','finalize']);ap.add_argument('--workers',type=int,default=2);a=ap.parse_args()
    if a.command=='prepare':context();print('Fixed development-only protocol prepared.')
    elif a.command=='extract':extract(a.workers)
    elif a.command=='sparse':validate(['mean3'])
    elif a.command=='dense':validate(['mean_dense','max_dense','mean_max_dense'])
    else:context();summarize(True)
