"""Separate biodiversity analysis: nested leave-one-site-out annotated richness."""
import os
for key in ('OMP_NUM_THREADS','OPENBLAS_NUM_THREADS','MKL_NUM_THREADS'):os.environ[key]='1'
from pathlib import Path
import argparse,json,hashlib,sys,warnings
import numpy as np
import pandas as pd
from scipy.io import arff
from sklearn.model_selection import GroupKFold,LeaveOneGroupOut,ParameterGrid
from sklearn.pipeline import make_pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import Ridge,PoissonRegressor
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.metrics import mean_squared_error,mean_absolute_error,r2_score
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

def dump(path,value):path.write_text(json.dumps(value,indent=2,default=lambda v:v.item() if hasattr(v,'item') else str(v)),encoding='utf-8')
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
GRIDS={'Ridge':{'alpha':[1.,10.,100.,1000.]},'Poisson':{'alpha':[.1,1.,10.]},'GradientBoosting':{'depth':[2,3],'learning_rate':[.05,.1]},'XGBoost':{'depth':[2,3],'learning_rate':[.05,.1]}}
def model(name,p):
    if name=='Ridge':return make_pipeline(SimpleImputer(strategy='median'),StandardScaler(),Ridge(alpha=p['alpha']))
    if name=='Poisson':return make_pipeline(SimpleImputer(strategy='median'),StandardScaler(),PoissonRegressor(alpha=p['alpha'],max_iter=2000))
    if name=='GradientBoosting':return HistGradientBoostingRegressor(loss='poisson',max_iter=150,max_depth=p['depth'],learning_rate=p['learning_rate'],min_samples_leaf=10,l2_regularization=1.,early_stopping=False,random_state=5612)
    from xgboost import XGBRegressor
    return XGBRegressor(objective='count:poisson',n_estimators=150,max_depth=p['depth'],learning_rate=p['learning_rate'],reg_lambda=1.,tree_method='hist',n_jobs=1,random_state=5612)

def main(args):
    out=args.out;out.mkdir(parents=True,exist_ok=True);(out/'folds').mkdir(exist_ok=True)
    if (out/'comparison.csv').exists():print('Completed richness results already exist.');return
    d=pd.DataFrame(arff.loadarff(args.source)[0]);labels=list(d.columns[-19:]);y=d[labels].eq(b'TRUE').sum(axis=1).to_numpy();groups=d.location.str.decode('utf-8').to_numpy()
    X=d.drop(columns=labels+['location']).copy();X['hasSegments']=X.hasSegments.str.decode('utf-8').astype(float);X=X.astype(float)
    assert len(d)==645 and len(np.unique(groups))==12 and X.shape[1]==259
    if (out/'protocol.json').exists():assert json.loads((out/'protocol.json').read_text())['source_sha256']==sha(args.source)
    else:dump(out/'protocol.json',dict(target='Number of annotated bird species per ten-second clip, not total local biodiversity',source_sha256=sha(args.source),features=list(X.columns),labels=labels,n=645,sites=12,outer='Leave one of the 12 actual locations out; every recording predicted once',inner='Three GroupKFold folds by location within outer training; choose lowest pooled inner RMSE',grids=GRIDS,boosting_rounds=150,limits=['Previously examined benchmark: exploratory comparison','Supplied segmentation/codebook representations are not refitted inside folds; not independent end-to-end audio validation','One forest benchmark, 19 annotated species; no abundance or continental biodiversity claim']))
    all_predictions=[];searches=[];choices=[];warning_rows=[]
    for fold,(train,test) in enumerate(LeaveOneGroupOut().split(X,y,groups)):
        path=out/'folds'/f'{fold}.json'
        if path.exists():result=json.loads(path.read_text())
        else:
            assert set(groups[train]).isdisjoint(groups[test]);inner=list(GroupKFold(3).split(X.iloc[train],y[train],groups[train]));predictions=[];search=[];chosen=[];warn=[]
            for name,grid in GRIDS.items():
                best=None
                for c,params in enumerate(ParameterGrid(grid)):
                    guesses=np.full(len(train),np.nan)
                    for a,b in inner:
                        assert set(groups[train[a]]).isdisjoint(groups[train[b]])
                        with warnings.catch_warnings(record=True) as caught:
                            warnings.simplefilter('always');fit=model(name,params).fit(X.iloc[train[a]],y[train[a]])
                        warn.extend(dict(fold=fold,model=name,warning=str(w.message)) for w in caught)
                        guesses[b]=fit.predict(X.iloc[train[b]])
                    rmse=float(np.sqrt(mean_squared_error(y[train],guesses)));search.append(dict(fold=fold,model=name,candidate=c,parameters=params,inner_rmse=rmse))
                    if best is None or rmse<best[0]:best=(rmse,params)
                score,params=best;fit=model(name,params).fit(X.iloc[train],y[train]);pred=fit.predict(X.iloc[test]);chosen.append(dict(fold=fold,site=groups[test[0]],model=name,parameters=params,inner_rmse=score))
                predictions.extend(dict(row_id=int(i),site=groups[i],model=name,actual=int(y[i]),predicted=float(p)) for i,p in zip(test,pred))
            predictions.extend(dict(row_id=int(i),site=groups[i],model='TrainingMean',actual=int(y[i]),predicted=float(y[train].mean())) for i in test)
            result=dict(predictions=predictions,search=search,chosen=chosen,warnings=warn);dump(path,result)
            print('Completed richness site',fold+1,'/12',groups[test[0]],flush=True)
        all_predictions.extend(result['predictions']);searches.extend(result['search']);choices.extend(result['chosen']);warning_rows.extend(result['warnings'])
    predictions=pd.DataFrame(all_predictions);predictions.to_csv(out/'predictions.csv',index=False);pd.DataFrame(searches).to_csv(out/'inner_validation.csv',index=False);pd.DataFrame(choices).to_csv(out/'selected_settings.csv',index=False);dump(out/'warnings.json',warning_rows)
    rows=[];sites=[];rng=np.random.default_rng(5612);unique=np.unique(groups);draws=rng.integers(0,len(unique),(1000,len(unique)))
    for name,g in predictions.groupby('model'):
        g=g.sort_values('row_id');assert len(g)==645 and g.row_id.is_unique
        indices=[np.flatnonzero(g.site.to_numpy()==site) for site in unique]
        estimates=[np.sqrt(mean_squared_error(g.actual.to_numpy()[idx],g.predicted.to_numpy()[idx])) for draw in draws for idx in [np.concatenate([indices[i] for i in draw])]]
        low,high=np.quantile(estimates,[.025,.975]);rows.append(dict(model=name,rmse=np.sqrt(mean_squared_error(g.actual,g.predicted)),mae=mean_absolute_error(g.actual,g.predicted),r2=r2_score(g.actual,g.predicted),negative_predictions=int(g.predicted.lt(0).sum()),rmse_ci_low=low,rmse_ci_high=high))
        for site,s in g.groupby('site'):sites.append(dict(model=name,site=site,n=len(s),rmse=np.sqrt(mean_squared_error(s.actual,s.predicted)),mae=mean_absolute_error(s.actual,s.predicted)))
    result=pd.DataFrame(rows).sort_values('rmse');result.to_csv(out/'comparison.csv',index=False);pd.DataFrame(sites).to_csv(out/'site_errors.csv',index=False)
    fig,ax=plt.subplots(figsize=(8,5));p=result.iloc[::-1];ax.barh(p.model,p.rmse,color='#23624c');ax.set(xlabel='RMSE: annotated species per clip (lower is better)',title='Annotated richness — leave one location out');fig.tight_layout();fig.savefig(out/'richness_comparison.png',dpi=170);plt.close(fig)
    dump(out/'completion.json',dict(complete=True,n_predictions_per_model=645,outer_sites=12,source_sha256=sha(args.source),code_sha256=sha(Path(__file__))))
    print(result.to_string(index=False),flush=True)

if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('--source',type=Path,required=True);ap.add_argument('--out',type=Path,required=True);ap.add_argument('--package-dir',type=Path,required=True);args=ap.parse_args();sys.path.insert(0,str(args.package_dir.resolve()));main(args)
