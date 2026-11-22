"""Study B: leave-one-session-out richness pilot, separate from regional labels.
Run: python research/src/supervised/richness_pilot.py --root .
Audio is local only. --features path.csv reproduces fits from saved numeric inputs.
"""
from pathlib import Path
import argparse,json,hashlib,platform
from datetime import datetime,timezone
import numpy as np
import pandas as pd
import sklearn
from sklearn.pipeline import make_pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LinearRegression,PoissonRegressor
from sklearn.dummy import DummyRegressor
from sklearn.metrics import mean_squared_error,mean_absolute_error,r2_score
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
FEATURES=['aci','adi','ndsi','bioacoustic_index']
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def dump(p,obj):p.write_text(json.dumps(obj,indent=2,default=lambda x:x.item() if hasattr(x,'item') else str(x)),encoding='utf-8')
def metrics(y,p):return dict(rmse=float(np.sqrt(mean_squared_error(y,p))),mae=float(mean_absolute_error(y,p)),r2=float(r2_score(y,p)) if len(y)>1 and np.var(y)>0 else None)
def run(root,out,feature_file=None):
    root=Path(root).resolve();out=Path(out).resolve();out.mkdir(parents=True,exist_ok=True)
    if (out/'summary.json').exists():print((out/'summary.json').read_text());return
    if (out/'protocol.json').exists():raise RuntimeError('Partial run exists; inspect it and use a new output directory.')
    pilot=root/'data/processed/biodiversity/ssw_pilot_20261030T225429974265Z';manifest=pilot/'pilot_manifest.csv';reference=pilot/'pilot_interval_reference.csv';roles=pilot/'session_roles.csv'
    files=pd.read_csv(manifest);ref=pd.read_csv(reference);role=pd.read_csv(roles).set_index('session_utc')
    assert len(files)==7 and files.session_utc.nunique()==7 and len(ref)==420 and ref.interval_id.is_unique
    assert all(role.loc[s,'role']=='development_reserved_pilot_session' for s in files.session_utc)
    protocol=dict(created_utc=datetime.now(timezone.utc).isoformat(),purpose='Exploratory biological reference pilot; all seven sessions were previously reserved for development',target='annotated_named_richness: distinct named annotated species overlapping each one-minute interval; unknown annotations excluded from count but flagged',unit='60-second nonoverlapping interval, grouped by recording/session; one site only',features=FEATURES,preprocessing='32kHz mono; no amplitude normalization; Hann 1024-sample spectrogram, overlap512, detrend=False; amplitude for ACI/ADI/BI, amplitude squared for NDSI; ADI0–10kHz 1kHz bins threshold−50dB; NDSI1–2kHz versus2–8kHz; BI2–8kHz',models=['OLS linear, no clipping','Poisson log-link, fixed alpha=1','Training-mean baseline'],evaluation='Leave one of seven sessions out; imputation and standard scaling fitted on remaining six; no parameter search or outcome-based exclusions',limits=['420 minutes are clustered in seven sessions, not 420 independent sites','No geographically independent validation: all recordings from Sapsucker Woods','Month/time/session effects are entangled with one selected file per month','Zero named annotations do not prove absence; unknown calls are not counted as named species','Hand-built features avoid BirdNET model-training-overlap issues for this pilot','OLS permits negative counts; Poisson enforces positive means but does not establish equidispersion'],inputs={str(p.relative_to(root)):sha(p) for p in [manifest,reference,roles]},versions=dict(python=platform.python_version(),sklearn=sklearn.__version__,numpy=np.__version__,pandas=pd.__version__),code_sha256=sha(Path(__file__)))
    if feature_file:protocol['provided_feature_file_sha256']=sha(Path(feature_file))
    dump(out/'protocol.json',protocol)
    if feature_file:
        extracted=pd.read_csv(feature_file)[['interval_id',*FEATURES]]
    else:
        import soundfile as sf
        import maad
        from maad import sound,features
        extracted=[];audio_manifest=[]
        for item in files.itertuples():
            path=root/'data/raw/external/sapsucker_woods_7079380/audio'/item.Filename
            with sf.SoundFile(path) as stream:
                assert stream.samplerate==32000 and stream.channels==1 and len(stream)==3600*32000
                for minute in range(60):
                    x=stream.read(60*32000,dtype='float64');assert len(x)==60*32000
                    amp,tn,fn,ext=sound.spectrogram(x,32000,nperseg=1024,noverlap=512,mode='amplitude',detrend=False)
                    aci=features.acoustic_complexity_index(amp)[2]
                    adi=features.acoustic_diversity_index(amp,fn,fmax=10000,bin_step=1000,dB_threshold=-50)
                    ndsi=features.soundscape_index(amp**2,fn,flim_bioPh=(2000,8000),flim_antroPh=(1000,2000))[0]
                    bi=features.bioacoustics_index(amp,fn,flim=(2000,8000))
                    extracted.append(dict(interval_id=Path(item.Filename).stem+'_m'+str(minute).zfill(2),aci=aci,adi=adi,ndsi=ndsi,bioacoustic_index=bi))
            audio_manifest.append(dict(Filename=item.Filename,sha256=sha(path),sample_rate=32000,channels=1,duration_seconds=3600))
            print('Extracted 60 intervals:',item.Filename,flush=True)
        extracted=pd.DataFrame(extracted);pd.DataFrame(audio_manifest).to_csv(out/'audio_provenance.csv',index=False)
        dump(out/'feature_environment.json',dict(scikit_maad=maad.__version__,soundfile=sf.__version__))
    data=ref.merge(extracted,on='interval_id',validate='one_to_one');assert len(data)==420 and np.isfinite(data[FEATURES]).all().all()
    data.to_csv(out/'interval_features_and_reference.csv',index=False)
    preds=[];folds=[];coefs=[];manifestrows=[]
    for session in sorted(data.session_utc.unique()):
        tr=data[data.session_utc.ne(session)];va=data[data.session_utc.eq(session)];assert len(va)==60 and set(tr.Filename).isdisjoint(va.Filename)
        for row in va.itertuples():manifestrows.append(dict(interval_id=row.interval_id,validation_session=session))
        models={'Linear':make_pipeline(SimpleImputer(strategy='median'),StandardScaler(),LinearRegression()),'Poisson alpha=1':make_pipeline(SimpleImputer(strategy='median'),StandardScaler(),PoissonRegressor(alpha=1,max_iter=1000)),'Training mean':DummyRegressor()}
        for name,m in models.items():
            m.fit(tr[FEATURES],tr.annotated_named_richness);p=m.predict(va[FEATURES]);folds.append(dict(model=name,session=session,n=60,actual_mean=float(va.annotated_named_richness.mean()),negative_predictions=int((p<0).sum()),**metrics(va.annotated_named_richness,p)))
            for row,guess in zip(va.itertuples(),p):preds.append(dict(model=name,interval_id=row.interval_id,session=session,minute_index=row.minute_index,actual=row.annotated_named_richness,predicted=guess,has_unknown_annotation=row.has_unknown_annotation))
            if name=='Linear':
                for f,b in zip(FEATURES,m[-1].coef_/m[1].scale_):coefs.append(dict(held_out_session=session,feature=f,count_per_unit=b))
    predictions=pd.DataFrame(preds);scores=pd.DataFrame(folds);predictions.to_csv(out/'oof_predictions.csv',index=False);scores.to_csv(out/'session_scores.csv',index=False);pd.DataFrame(coefs).to_csv(out/'linear_coefficient_stability.csv',index=False);pd.DataFrame(manifestrows).to_csv(out/'session_fold_manifest.csv',index=False)
    totals=[];subgroups=[]
    for name,g in predictions.groupby('model'):
        totals.append(dict(model=name,n=len(g),negative_predictions=int((g.predicted<0).sum()),**metrics(g.actual,g.predicted)))
        for flag,h in g.groupby('has_unknown_annotation'):subgroups.append(dict(model=name,unknown_flag=bool(flag),n=len(h),**metrics(h.actual,h.predicted)))
    pd.DataFrame(totals).to_csv(out/'pooled_metrics.csv',index=False);pd.DataFrame(subgroups).to_csv(out/'unknown_annotation_diagnostics.csv',index=False)
    plt.rcParams.update({'font.size':11,'figure.facecolor':'#f7f4e9','axes.facecolor':'#f7f4e9','savefig.facecolor':'#f7f4e9','axes.spines.top':False,'axes.spines.right':False})
    fig,axs=plt.subplots(1,2,figsize=(12,4.8))
    for ax,name in zip(axs,['Linear','Poisson alpha=1']):
        for session,g in predictions[predictions.model.eq(name)].groupby('session'):ax.scatter(g.actual,g.predicted,s=15,alpha=.6,label=session)
        g=predictions[predictions.model.eq(name)];lim=max(g.actual.max(),g.predicted.max());ax.plot([0,lim],[0,lim],'k--',lw=1);ax.set(xlabel='Annotated named species per minute',ylabel='Out-of-session prediction',title=name)
    axs[1].legend(fontsize=8);fig.suptitle('Study B: seven-session pilot, not independent external validation');fig.tight_layout();fig.savefig(out/'richness_predictions.png',dpi=170,bbox_inches='tight');plt.close(fig)
    pivot=scores.pivot(index='session',columns='model',values='rmse');ax=pivot.plot.bar(figsize=(10,5),color=['#34775a','#b8873d','#879685']);ax.set(ylabel='Held-out-session RMSE (species/minute)',xlabel='Held-out UTC session',title='Does the model beat a training-mean prediction?');plt.xticks(rotation=30,ha='right');plt.tight_layout();plt.savefig(out/'session_errors.png',dpi=170,bbox_inches='tight');plt.close()
    summary=dict(n_intervals=420,n_sessions=7,target_range=[int(data.annotated_named_richness.min()),int(data.annotated_named_richness.max())],zero_named_intervals=int(data.annotated_named_richness.eq(0).sum()),unknown_intervals=int(data.has_unknown_annotation.sum()),metrics=totals,session_mean_richness=data.groupby('session_utc').annotated_named_richness.mean().to_dict(),limits=protocol['limits'])
    dump(out/'summary.json',summary);print(json.dumps(summary,indent=2))
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('--root',type=Path,default=Path.cwd());a.add_argument('--output',type=Path);a.add_argument('--features',type=Path);args=a.parse_args();run(args.root,args.output or args.root/'data/processed/biodiversity/richness_pilot_v1',args.features)
