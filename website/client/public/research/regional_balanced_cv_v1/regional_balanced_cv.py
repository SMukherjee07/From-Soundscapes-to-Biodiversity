"""Development-only regional study: nested spatial CV and equal-place weighting.

The original487-recording holdout and external350-recording species test are excluded.
These results are exploratory development evidence, not a replacement final test.
"""
import os
for k in ('OMP_NUM_THREADS','MKL_NUM_THREADS','OPENBLAS_NUM_THREADS'):os.environ[k]='2'
from pathlib import Path
import sys,json,hashlib,time,warnings
from datetime import datetime,timezone
import numpy as np
import pandas as pd
from sklearn.pipeline import make_pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import accuracy_score,f1_score,recall_score,confusion_matrix

SEED=5613
GRIDS={'Logistic':[{'C':c} for c in (.1,1.,10.)],
 'GradientBoosting':[{'max_depth':d,'learning_rate':lr} for d in (2,4) for lr in (.05,.15)],
 'XGBoost':[{'max_depth':d,'learning_rate':lr} for d in (2,4) for lr in (.05,.15)]}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def dump(p,v):p.write_text(json.dumps(v,indent=2,default=lambda x:x.item() if hasattr(x,'item') else str(x)),encoding='utf-8')
def read(p):return json.loads(p.read_text(encoding='utf-8'))
def grouped_folds(d,k,seed):
    rng=np.random.default_rng(seed);mapping={}
    strata=d.groupby(['location_group','model_state']).size().reset_index(name='n').sort_values(['location_group','n','model_state'],ascending=[True,False,True]).drop_duplicates('location_group')
    for state,g in strata.groupby('model_state'):
        cells=sorted(g.location_group.unique());assert len(cells)>=k
        for i,cell in enumerate(rng.permutation(cells)):mapping[cell]=i%k
    folds=d.location_group.map(mapping).to_numpy()
    for f in range(k):
        tr=np.flatnonzero(folds!=f);va=np.flatnonzero(folds==f)
        assert set(d.iloc[tr].location_group).isdisjoint(d.iloc[va].location_group)
        assert d.iloc[va].model_state.nunique()==3
        yield tr,va
def weights(d):
    counts=d.groupby(['model_state','location_group']).recording_id.transform('size')
    cells=d.groupby('model_state').location_group.transform('nunique')
    w=1/(counts*cells);return (w/w.mean()).to_numpy()
def place_score(d,y,p):
    t=d[['model_state','location_group']].copy();t['correct']=y==p
    return float(t.groupby(['model_state','location_group']).correct.mean().groupby(level=0).mean().mean())
def model(name,params):
    if name=='Logistic':return make_pipeline(SimpleImputer(strategy='median'),StandardScaler(),LogisticRegression(**params,max_iter=2000,random_state=SEED))
    if name=='GradientBoosting':return HistGradientBoostingClassifier(**params,max_iter=100,early_stopping=False,random_state=SEED)
    from xgboost import XGBClassifier
    return XGBClassifier(**params,n_estimators=100,reg_lambda=10,objective='multi:softprob',eval_metric='mlogloss',tree_method='hist',n_jobs=2,random_state=SEED)
def fit(m,name,X,y,w):
    kwargs={} if w is None else {'logisticregression__sample_weight' if name=='Logistic' else 'sample_weight':w}
    return m.fit(X,y,**kwargs)
def main():
    outputs=Path(__file__).resolve().parent;out=outputs/'regional_balanced_cv_v1';out.mkdir(exist_ok=True);cache=out/'folds';cache.mkdir(exist_ok=True)
    sys.path.insert(0,str(outputs.parent/'work/python_packages'))
    source=outputs/'regional_expansion_v2/expanded_features.csv';old=outputs/'part5_regional_v1';protocol=read(old/'protocol.json')
    d=pd.read_csv(source,dtype={'recording_id':str});split=pd.read_csv(old/'split.csv',dtype={'recording_id':str});assert sha(source)==protocol['data_sha256'] and sha(old/'split.csv')==protocol['split_sha256']
    reserved=set(split.loc[split.partition.eq('test'),'recording_id']);d=d[d.recording_id.isin(split.loc[split.partition.eq('train'),'recording_id'])].sort_values('recording_id').reset_index(drop=True)
    assert len(d)==1817 and not set(d.recording_id)&reserved
    features=protocol['features'];classes=['AZ','CA','TX'];X=d[features].to_numpy(dtype=float);y=np.array([classes.index(v) for v in d.model_state])
    spec=dict(created_utc=datetime.now(timezone.utc).isoformat(),data_sha256=sha(source),original_split_sha256=sha(old/'split.csv'),seed=SEED,development_rows=len(d),excluded_original_test_rows=len(reserved),outer_folds=5,inner_folds=3,fold_rule='Seeded assignment of distinct spatial cells stratified by their majority state (alphabetical tie break); border cells remain intact; approximately equal cell counts per state per fold, not equal recording counts',features=features,classes=classes,grids=GRIDS,boosting_stages=100,xgboost_lambda=10,variants=['ordinary','state_cell_balanced'],weighting='Each state has equal total training weight; each cell within a state has equal total weight; recordings within a cell share that weight',selection='Mean inner-fold state-and-cell-balanced accuracy; first candidate breaks ties; all transformations fitted on inner training only',primary_metric='Average within-cell accuracy, averaged over cells within each state, then averaged over three states',limits=['Exploratory development study after inspecting prior results; not fresh confirmatory evidence','Old487-row holdout and external350-row species test excluded from all new fitting and scoring','Recordist overlap and neighboring-cell dependence remain','State discrimination is not biodiversity or species identification','Weighting does not create new locations or improve representative sampling'])
    if not (out/'protocol.json').exists():dump(out/'protocol.json',spec)
    else:
        p=read(out/'protocol.json');assert all(p[k]==spec[k] for k in spec if k!='created_utc')
    manifest=d[['recording_id','model_state','location_group','species_id']].copy();manifest['outer_fold']=-1
    results=[];search=[];selected=[];support=[];warnings_log=[];start=time.time()
    for fold,(a,b) in enumerate(grouped_folds(d,5,SEED)):
        manifest.loc[b,'outer_fold']=fold;train=d.iloc[a].reset_index(drop=True);test=d.iloc[b].reset_index(drop=True)
        for state,g in test.groupby('model_state'):support.append(dict(fold=fold,state=state,recordings=len(g),cells=g.location_group.nunique(),shared_recordists=len(set(train.recordist.dropna())&set(g.recordist.dropna()))))
        inner=list(grouped_folds(train,3,SEED+100+fold))
        for variant in spec['variants']:
            for name,grid in GRIDS.items():
                path=cache/f'{fold}_{variant}_{name}.json'
                if path.exists():saved=read(path)
                else:
                    scores=[];rows=[]
                    with warnings.catch_warnings(record=True) as caught:
                        warnings.simplefilter('always')
                        for candidate,params in enumerate(grid):
                            values=[]
                            for inner_fold,(i,j) in enumerate(inner):
                                w=weights(train.iloc[i]) if variant=='state_cell_balanced' else None
                                fitted=fit(model(name,params),name,X[a[i]],y[a[i]],w);pred=fitted.predict(X[a[j]])
                                score=place_score(train.iloc[j],y[a[j]],pred);values.append(score)
                                rows.append(dict(fold=fold,variant=variant,model=name,candidate=candidate,inner_fold=inner_fold,primary_score=score,parameters=params))
                            scores.append(float(np.mean(values)))
                        best=int(np.argmax(scores));params=grid[best];w=weights(train) if variant=='state_cell_balanced' else None
                        fitted=fit(model(name,params),name,X[a],y[a],w);pred=fitted.predict(X[b]).astype(int)
                    saved=dict(fold=fold,variant=variant,model=name,parameters=params,inner_validation_score=scores[best],search=rows,predictions=[dict(recording_id=rid,actual=int(truth),predicted=int(guess)) for rid,truth,guess in zip(test.recording_id,y[b],pred)],warnings=sorted(set(str(w.message) for w in caught)))
                    dump(path,saved);print('Completed',fold+1,'/5',variant,name,flush=True)
                assert [v['recording_id'] for v in saved['predictions']]==test.recording_id.tolist()
                results.extend(dict(model=name,variant=variant,fold=fold,**p) for p in saved['predictions']);search.extend(saved['search']);selected.append({k:saved[k] for k in ['fold','variant','model','parameters','inner_validation_score']});warnings_log.extend(saved['warnings'])
    manifest.to_csv(out/'fold_manifest.csv',index=False);pd.DataFrame(support).to_csv(out/'fold_state_support.csv',index=False)
    preds=pd.DataFrame(results).merge(manifest[['recording_id','model_state','location_group']],on='recording_id',validate='many_to_one');preds.to_csv(out/'predictions.csv',index=False);pd.DataFrame(search).to_csv(out/'inner_validation.csv',index=False);pd.DataFrame(selected).to_csv(out/'selected_settings.csv',index=False);dump(out/'warnings.json',sorted(set(warnings_log)))
    summary=[];state_rows=[];cell_rows=[]
    for (name,variant),g in preds.groupby(['model','variant']):
        assert len(g)==len(d) and g.recording_id.is_unique and set(g.recording_id).isdisjoint(reserved)
        truth=g.actual.to_numpy();pred=g.predicted.to_numpy();score=place_score(g,truth,pred)
        summary.append(dict(model=name,variant=variant,state_cell_balanced_accuracy=score,recording_accuracy=accuracy_score(truth,pred),state_macro_recall=recall_score(truth,pred,average='macro'),macro_f1=f1_score(truth,pred,average='macro'),n=len(g)))
        cm=confusion_matrix(truth,pred,labels=range(3));pd.DataFrame(cm,index=classes,columns=classes).to_csv(out/f'confusion_{name}_{variant}.csv')
        for state,h in g.groupby('model_state'):
            correct=h.actual.eq(h.predicted);cells=h.assign(correct=correct).groupby('location_group').correct.mean()
            state_rows.append(dict(model=name,variant=variant,state=state,recordings=len(h),cells=len(cells),recording_recall=float(correct.mean()),cell_balanced_recall=float(cells.mean())))
            cell_rows.extend(dict(model=name,variant=variant,state=state,location_group=c,accuracy=float(v)) for c,v in cells.items())
    summary=pd.DataFrame(summary).sort_values('state_cell_balanced_accuracy',ascending=False);summary.to_csv(out/'comparison.csv',index=False);pd.DataFrame(state_rows).to_csv(out/'per_state.csv',index=False);cells=pd.DataFrame(cell_rows);cells.to_csv(out/'per_cell.csv',index=False)
    rng=np.random.default_rng(SEED);paired=[]
    for name in GRIDS:
        m=cells[cells.model.eq(name)].pivot(index=['state','location_group'],columns='variant',values='accuracy');bootstrap=[]
        for _ in range(1000):
            deltas=[]
            for state,g in m.groupby(level=0):
                delta=(g.state_cell_balanced-g.ordinary).to_numpy();deltas.append(float(np.mean(rng.choice(delta,size=len(delta),replace=True))))
            bootstrap.append(np.mean(deltas))
        paired.append(dict(model=name,balanced_minus_ordinary=float((m.state_cell_balanced-m.ordinary).groupby(level=0).mean().mean()),descriptive_ci_low=float(np.quantile(bootstrap,.025)),descriptive_ci_high=float(np.quantile(bootstrap,.975))))
    pd.DataFrame(paired).to_csv(out/'paired_weighting_effect.csv',index=False)
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    fig,ax=plt.subplots(figsize=(10,5));labels=[r.model+' / '+r.variant.replace('_',' ') for r in summary.itertuples()];ax.barh(labels[::-1],summary.state_cell_balanced_accuracy.to_numpy()[::-1],color='#27776a');ax.axvline(1/3,color='#9a6a36',linestyle='--',label='Constant-state baseline: 33.3%');ax.set(xlim=(0,1),xlabel='State-and-cell-balanced accuracy',title='Regional development evidence: nested spatial validation');ax.legend();fig.tight_layout();fig.savefig(out/'comparison.png',dpi=160);plt.close(fig)
    dump(out/'verification.json',dict(passed=True,development_rows=len(d),all_methods_same_rows=True,original_test_excluded=True,outer_groups_disjoint=True,minimum_state_cells_per_outer_fold=int(pd.DataFrame(support).cells.min()),nested_selection=True,elapsed_seconds=time.time()-start))
    print(summary.to_string(index=False),flush=True)
if __name__=='__main__':main()
