"""Frozen-model external evaluation. Never use this collection for model selection."""
import os
for key in ('OMP_NUM_THREADS','OPENBLAS_NUM_THREADS','MKL_NUM_THREADS'):os.environ[key]='2'
from pathlib import Path
import argparse,json,hashlib,sys
from datetime import datetime,timezone
import numpy as np
import pandas as pd

def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def read(p):return json.loads(p.read_text(encoding='utf-8'))
def dump(p,x):p.write_text(json.dumps(x,indent=2,default=lambda v:v.item() if hasattr(v,'item') else str(v)),encoding='utf-8')
def main(a):
    out=a.outputs/'external_comparison_v1';out.mkdir(exist_ok=True)
    source=a.outputs/'external_post2023_v1';data=source/'external_features.csv';d=pd.read_csv(data,dtype={'recording_id':str}).sort_values('recording_id').reset_index(drop=True)
    base=a.outputs/'part5_species_v2';bp=read(base/'protocol.json');classes=bp['classes'];assert sha(data)==read(source/'completion.json')['data_sha256']
    folders={'AST':a.outputs/'ast_improvement_int8_v1','BirdNET':a.outputs/'birdnet_transfer_v1'}
    paths={p.stem:p for p in (base/'models').glob('*.joblib')};paths.update({n:p/'selected_classifier.joblib' for n,p in folders.items()})
    hashes={n:sha(p) for n,p in paths.items()}
    for n,p in folders.items():assert hashes[n]==read(p/'selection.json')['classifier_sha256']
    frozen=out/'frozen_protocol.json'
    if not frozen.exists():dump(frozen,dict(frozen_utc=datetime.now(timezone.utc).isoformat(),data_sha256=sha(data),model_hashes=hashes,rows=len(d),supported_species=d.species_id.nunique(),prediction_classes=len(classes),selection={n:read(p/'selection.json') for n,p in folders.items()},metrics='Accuracy; macro F1 and recall over83 supported species; full105 macro metrics separately; paired spatial-cell bootstrap1000 seed5612. Same350 recordings for all models. No external tuning.'))
    protocol=read(frozen);assert protocol['model_hashes']==hashes and protocol['data_sha256']==sha(data)
    cache=out/'runtime_cache';cache.mkdir(exist_ok=True);os.environ['NUMBA_CACHE_DIR']=str(cache.resolve())
    if a.command in ('AST','BirdNET'):
        name=a.command;p=read(folders[name]/'protocol.json');dest=out/name;dest.mkdir(exist_ok=True)
        if name=='AST':
            import torch,librosa
            from transformers import ASTFeatureExtractor,ASTModel
            from ast_improvement import MODEL
            torch.set_num_threads(4)
            extractor=ASTFeatureExtractor.from_pretrained(MODEL,revision=p['revision'],cache_dir=folders[name]/'huggingface',local_files_only=True)
            encoder=ASTModel.from_pretrained(MODEL,revision=p['revision'],cache_dir=folders[name]/'huggingface',local_files_only=True,use_safetensors=True).eval()
            encoder=torch.ao.quantization.quantize_dynamic(encoder,{torch.nn.Linear},dtype=torch.qint8)
        else:
            from birdnet_transfer import load_encoder,encode_file
            assert sha(Path(p['weights']))==p['revision'];encoder=load_encoder(p)
        for i,row in enumerate(d.itertuples()):
            target=dest/f'{row.recording_id}.npz';audio=source/'audio'/f'{row.recording_id}.mp3';assert sha(audio)==row.sha256
            if target.exists():
                z=np.load(target);assert str(z['audio_sha256'])==row.sha256 and str(z['revision'])==p['revision'];continue
            if name=='AST':
                waveform,_=librosa.load(audio,sr=16000,mono=True);offset=max(0,(len(waveform)-160000)//2)
                inputs=extractor(waveform[offset:offset+160000],sampling_rate=16000,return_tensors='pt')
                with torch.inference_mode():embedding=encoder(**inputs).pooler_output[0].cpu().numpy().astype('float32')
            else:embedding=encode_file(audio,encoder)
            assert embedding.shape==((768,) if name=='AST' else (1024,)) and np.isfinite(embedding).all()
            np.savez_compressed(target,embedding=embedding,audio_sha256=row.sha256,revision=p['revision'])
            if (i+1)%50==0:print(name,'external embeddings',i+1,'/',len(d),flush=True)
        print(name,'complete',len(d),flush=True);return
    if a.command=='evaluate':
        if (out/'test_evaluation_log.json').exists():raise SystemExit('External evaluation already started; use verify to inspect saved predictions.')
        import joblib
        sys.path.insert(0,str(a.outputs.parent/'work/python_packages'))
        models={n:joblib.load(p) for n,p in paths.items()};X=d[bp['features']].to_numpy(dtype=float);vectors={}
        for n,p in folders.items():
            arrays=[];revision=read(p/'protocol.json')['revision']
            for row in d.itertuples():
                z=np.load(out/n/f'{row.recording_id}.npz');assert str(z['audio_sha256'])==row.sha256 and str(z['revision'])==revision;arrays.append(z['embedding'])
            vectors[n]=np.stack(arrays)
        with (out/'test_evaluation_log.json').open('x') as f:json.dump(dict(started_utc=datetime.now(timezone.utc).isoformat(),model_hashes=hashes,data_sha256=sha(data)),f,indent=2)
        result=d[['recording_id','species_id','location_group']].copy();result['actual']=[classes.index(s) for s in d.species_id]
        for name,model in models.items():
            values=X
            if name in vectors:
                values=vectors[name]
                if '_plus_acoustic_' in read(folders[name]/'selection.json')['model']:values=np.concatenate([values,X],axis=1)
            result[name]=model.predict(values).astype(int)
        split=pd.read_csv(base/'split.csv',dtype={'recording_id':str});development=pd.read_csv(a.outputs/'regional_expansion_v2/expanded_species_105_features.csv',dtype={'recording_id':str})
        majority=development[development.recording_id.isin(split.loc[split.partition.eq('train'),'recording_id'])].species_id.value_counts().idxmax();result['TrainingMajority']=classes.index(majority)
        result.to_csv(out/'test_predictions.csv',index=False)
    saved=pd.read_csv(out/'test_predictions.csv',dtype={'recording_id':str})
    assert saved.recording_id.is_unique and saved.recording_id.tolist()==d.recording_id.tolist()
    assert saved.species_id.tolist()==d.species_id.tolist() and saved.actual.tolist()==[classes.index(s) for s in d.species_id]
    assert saved.location_group.tolist()==d.location_group.tolist()
    assert read(out/'test_evaluation_log.json')['model_hashes']==hashes
    report(out,classes)
    dump(out/'completed_evaluation.json',dict(completed_utc=datetime.now(timezone.utc).isoformat(),predictions_sha256=sha(out/'test_predictions.csv'),data_sha256=sha(data),rows=len(saved)))

def report(out,classes):
    from sklearn.metrics import accuracy_score,f1_score,recall_score,confusion_matrix
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    r=pd.read_csv(out/'test_predictions.csv',dtype={'recording_id':str});y=r.actual.to_numpy();support=np.unique(y);names=r.columns[4:];groups=[np.flatnonzero(r.location_group.eq(g)) for g in sorted(r.location_group.unique())];rng=np.random.default_rng(5612)
    samples=[np.concatenate([groups[i] for i in rng.integers(0,len(groups),len(groups))]) for _ in range(1000)];rows=[];boots={};recalls=[]
    for n in names:
        pred=r[n].to_numpy();assert np.isin(pred,np.arange(len(classes))).all()
        b=np.array([(pred[s]==y[s]).mean() for s in samples]);boots[n]=b;cm=confusion_matrix(y,pred,labels=np.arange(len(classes)));pd.DataFrame(cm,index=classes,columns=classes).to_csv(out/f'confusion_{n}.csv')
        rows.append(dict(model=n,accuracy=accuracy_score(y,pred),accuracy_low=np.quantile(b,.025),accuracy_high=np.quantile(b,.975),macro_f1_supported=f1_score(y,pred,labels=support,average='macro',zero_division=0),macro_recall_supported=recall_score(y,pred,labels=support,average='macro',zero_division=0),macro_f1_roster105=f1_score(y,pred,labels=np.arange(len(classes)),average='macro',zero_division=0),test_rows=len(r),supported_species=len(support),prediction_classes=len(classes)))
        for i in support:recalls.append(dict(model=n,species=classes[i],support=int(cm[i].sum()),recall=float(cm[i,i]/cm[i].sum())))
        fig,ax=plt.subplots(figsize=(9,8));im=ax.imshow(cm,cmap='Blues');ax.set(xlabel='Predicted species index (fixed105 roster)',ylabel='Labelled species index',title=f'{n}: external collection,350 recordings /83 represented species');fig.colorbar(im,ax=ax,label='Recordings');fig.tight_layout();fig.savefig(out/f'confusion_{n}.png',dpi=150);plt.close(fig)
    table=pd.DataFrame(rows).sort_values('accuracy',ascending=False);table.to_csv(out/'final_comparison.csv',index=False);pd.DataFrame(recalls).to_csv(out/'per_species_recall.csv',index=False)
    paired=[]
    for n in ('AST','BirdNET'):
        delta=boots[n]-boots['Logistic'];paired.append(dict(model=n,reference='Logistic',accuracy_gain=float(table.set_index('model').loc[n,'accuracy']-table.set_index('model').loc['Logistic','accuracy']),gain_low=np.quantile(delta,.025),gain_high=np.quantile(delta,.975)))
    pd.DataFrame(paired).to_csv(out/'paired_improvement.csv',index=False)
    fig,ax=plt.subplots(figsize=(10,6));t=table.iloc[::-1];ax.barh(t.model,t.accuracy,color=['#247b72' if n in ('BirdNET','AST') else '#6a7b87' for n in t.model]);ax.errorbar(t.accuracy,t.model,xerr=[t.accuracy-t.accuracy_low,t.accuracy_high-t.accuracy],fmt='none',ecolor='#253d40',capsize=3);ax.set(xlim=(0,1),xlabel='Accuracy (descriptive spatial-cell bootstrap 95% interval)',title='Same external recordings, fixed 105-label prediction task');fig.tight_layout();fig.savefig(out/'comparison.png',dpi=170);plt.close(fig)
    dump(out/'verification.json',dict(passed=True,rows=len(r),unique_ids=bool(r.recording_id.is_unique),supported_species=len(support),prediction_classes=len(classes),metrics_recomputed_from_saved_predictions=True,no_new_predictions_in_report=True))
    print(table[['model','accuracy','macro_f1_supported']].to_string(index=False),flush=True)

if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('command',choices=['AST','BirdNET','evaluate','verify']);ap.add_argument('--outputs',type=Path,default=Path(__file__).resolve().parent);main(ap.parse_args())
