"""Exploratory nested reanalysis of seven development-reserved soundscape sessions.
Select index families and Poisson regularization within each outer training set.
"""
from pathlib import Path
import argparse,json,hashlib
from datetime import datetime,timezone
import numpy as np
import pandas as pd
from sklearn.pipeline import Pipeline
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LinearRegression,PoissonRegressor
from sklearn.model_selection import LeaveOneGroupOut,GridSearchCV
from sklearn.dummy import DummyRegressor
from sklearn.metrics import mean_squared_error,mean_absolute_error,r2_score
def run(root,out):
    root=Path(root).resolve();out=Path(out).resolve();out.mkdir(parents=True,exist_ok=True)
    if (out/'summary.csv').exists():print(pd.read_csv(out/'summary.csv').to_string(index=False));return
    if (out/'protocol.json').exists():raise RuntimeError('Partial run exists; use a new output folder.')
    source=root/'data/processed/biodiversity/richness_pilot_v1/interval_features_and_reference.csv';d=pd.read_csv(source);fs=['aci','adi','ndsi','bioacoustic_index'];families=[fs,*[[f] for f in fs]];selectors=[ColumnTransformer([('indices','passthrough',f)]) for f in families]
    def pipeline(m):return Pipeline([('select',selectors[0]),('impute',SimpleImputer(strategy='median')),('scale',StandardScaler()),('model',m)])
    specs={'Nested linear':(pipeline(LinearRegression()),{'select':selectors}),'Nested Poisson':(pipeline(PoissonRegressor(max_iter=1000)),{'select':selectors,'model__alpha':[.01,.1,1,10]})}
    protocol=dict(utc=datetime.now(timezone.utc).isoformat(),status='Exploratory nested follow-up after fixed pilot results; no fresh external test',outer='Leave one whole session out; seven outer folds',inner='Leave one of remaining six sessions out; choose minimum mean validation MAE',families=families,poisson_alpha=[.01,.1,1,10],baselines=['Training mean','Constant zero'],rules=['No outer validation row fits scaling, imputation or selection','No clipping of linear predictions','All models and sessions reported','No claim that seven sessions represent independent habitats'],source_sha256=hashlib.sha256(source.read_bytes()).hexdigest(),code_sha256=hashlib.sha256(Path(__file__).read_bytes()).hexdigest())
    (out/'protocol.json').write_text(json.dumps(protocol,indent=2),encoding='utf-8');pred=[];selected=[];scores=[];innerrows=[]
    for tr,va in LeaveOneGroupOut().split(d,groups=d.session_utc):
        a=d.iloc[tr];b=d.iloc[va];session=b.session_utc.iloc[0];inner=list(LeaveOneGroupOut().split(a,groups=a.session_utc));assert len(inner)==6
        for name,(m,grid) in specs.items():
            s=GridSearchCV(m,grid,cv=inner,scoring='neg_mean_absolute_error',n_jobs=1,error_score='raise').fit(a[fs],a.annotated_named_richness);guess=s.predict(b[fs]);chosen=s.best_estimator_['select'].transformers[0][2]
            selected.append(dict(session=session,model=name,indices='+'.join(chosen),alpha=s.best_params_.get('model__alpha',None),inner_mae=-s.best_score_))
            for params,value in zip(s.cv_results_['params'],s.cv_results_['mean_test_score']):innerrows.append(dict(session=session,model=name,parameters=str(params),mean_inner_mae=-value))
            for row,p in zip(b.itertuples(),guess):pred.append(dict(model=name,session=session,interval_id=row.interval_id,actual=row.annotated_named_richness,predicted=p))
        for name,m in [('Training mean',DummyRegressor()),('Constant zero',DummyRegressor(strategy='constant',constant=0))]:
            m.fit(a[fs],a.annotated_named_richness);guess=m.predict(b[fs])
            for row,p in zip(b.itertuples(),guess):pred.append(dict(model=name,session=session,interval_id=row.interval_id,actual=row.annotated_named_richness,predicted=p))
        print('Nested richness:',session,flush=True)
    predictions=pd.DataFrame(pred);predictions.to_csv(out/'oof_predictions.csv',index=False);pd.DataFrame(selected).to_csv(out/'selected_settings.csv',index=False);pd.DataFrame(innerrows).to_csv(out/'inner_scores.csv',index=False)
    def metric(g):return dict(n=len(g),mae=mean_absolute_error(g.actual,g.predicted),rmse=np.sqrt(mean_squared_error(g.actual,g.predicted)),r2=r2_score(g.actual,g.predicted) if g.actual.var()>0 else None,negative_predictions=int(g.predicted.lt(0).sum()))
    summary=pd.DataFrame([dict(model=n,**metric(g)) for n,g in predictions.groupby('model')]);summary.to_csv(out/'summary.csv',index=False)
    pd.DataFrame([dict(model=n,session=s,**metric(g)) for (n,s),g in predictions.groupby(['model','session'])]).to_csv(out/'session_scores.csv',index=False)
    print(summary.to_string(index=False))
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('--root',type=Path,default=Path.cwd());a.add_argument('--output',type=Path);args=a.parse_args();run(args.root,args.output or args.root/'data/processed/biodiversity/richness_nested_v1')
