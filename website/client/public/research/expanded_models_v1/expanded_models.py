"""Nested development-only searches; untouched outer folds within each search.
Historical exploration means these are not prospective final-test estimates.
"""
from pathlib import Path
import argparse,json,hashlib,sys
from datetime import datetime,timezone
import numpy as np
import pandas as pd
from sklearn.pipeline import Pipeline
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler,KBinsDiscretizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.linear_model import LogisticRegression
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import AdaBoostClassifier
from sklearn.dummy import DummyClassifier
from sklearn.model_selection import StratifiedGroupKFold,GridSearchCV
from sklearn.metrics import accuracy_score,f1_score,balanced_accuracy_score
def dump(p,x):p.write_text(json.dumps(x,indent=2,default=lambda v:v.item() if hasattr(v,'item') else str(v)),encoding='utf-8')
def run(root,out):
    root=Path(root).resolve();out=Path(out).resolve();out.mkdir(parents=True,exist_ok=True)
    if (out/'summary.csv').exists():print(pd.read_csv(out/'summary.csv').to_string(index=False));return
    if (out/'protocol.json').exists():raise RuntimeError('Partial run exists; use new output directory.')
    source=root/'data/processed/supervised/species_audit_v1/audit_development_data.csv';d=pd.read_csv(source,dtype={'recording_id':str})
    original=json.loads((root/'data/processed/supervised/species_audit_v1/protocol.json').read_text());allf=original['features'];temporal=['temporal_entropy_mean','rms_mean_mean','rms_std_mean','zcr_mean_mean','zcr_std_mean'];families={'all50':allf,'without_MFCC24':[f for f in allf if not f.startswith('mfcc_')],'temporal5':temporal}
    selectors=[ColumnTransformer([('features','passthrough',f)],remainder='drop') for f in families.values()]
    def pipe(m,scale=False,bins=False):return Pipeline([('select',selectors[0]),('impute',SimpleImputer(strategy='median')),('representation',KBinsDiscretizer(n_bins=5,encode='onehot',strategy='quantile',quantile_method='averaged_inverted_cdf',subsample=None) if bins else StandardScaler() if scale else 'passthrough'),('model',m)])
    specs={
     'Multinomial NB':(pipe(MultinomialNB(),bins=True),{'select':selectors,'representation__n_bins':[3,5,8],'model__alpha':[.1,1,10]}),
     'Logistic':(pipe(LogisticRegression(max_iter=5000,random_state=5612),scale=True),{'select':selectors,'model__C':[.01,.1,1,10]}),
     'Decision tree':(pipe(DecisionTreeClassifier(random_state=5612)),{'model__max_depth':[1,3,5],'model__min_samples_leaf':[3,5,10]}),
     'AdaBoost':(pipe(AdaBoostClassifier(estimator=DecisionTreeClassifier(random_state=5612),random_state=5612)),{'model__estimator__max_depth':[1,2],'model__n_estimators':[25,100],'model__learning_rate':[.05,.2,1.]})}
    dump(out/'protocol.json',dict(created_utc=datetime.now(timezone.utc).isoformat(),scope='Development-only; two split schemes on same184 rows; 5 outer/3 inner grouped folds, seed5612; no legacy test',objective='Inner mean macro-F1; outer scores report complete tuning procedure',families=families,grids={n:g for n,(_,g) in specs.items()},candidate_counts={'Multinomial NB':27,'Logistic':12,'Decision tree':9,'AdaBoost':12},limits=['Outer folds reused across models for paired descriptive comparison','Prior development exploration remains; not prospective external validation','No tuning of split seeds or thresholds','No winner promoted to final legacy test'],source_sha256=hashlib.sha256(source.read_bytes()).hexdigest(),code_sha256=hashlib.sha256(Path(__file__).read_bytes()).hexdigest()))
    rows=[];preds=[];choices=[];searchrows=[];fold_manifest=[]
    for scheme,col in [('Location grouped','location_group'),('Unseen species + locations','species_location_component')]:
        for outer,(tr,va) in enumerate(StratifiedGroupKFold(5,shuffle=True,random_state=5612).split(d,d.model_state,d[col])):
            a=d.iloc[tr];b=d.iloc[va];assert set(a[col]).isdisjoint(b[col]);assert a.model_state.nunique()==3 and b.model_state.nunique()==3
            if col=='species_location_component':assert set(a.species_id).isdisjoint(b.species_id) and set(a.location_group).isdisjoint(b.location_group)
            inner=list(StratifiedGroupKFold(3,shuffle=True,random_state=5612).split(a,a.model_state,a[col]))
            for it,iv in inner:assert set(a.iloc[it][col]).isdisjoint(a.iloc[iv][col]) and a.iloc[it].model_state.nunique()==3
            for idx in va:fold_manifest.append(dict(scheme=scheme,fold=outer,recording_id=d.iloc[idx].recording_id))
            for name,(model,grid) in specs.items():
                search=GridSearchCV(model,grid,cv=inner,scoring='f1_macro',n_jobs=1,error_score='raise',refit=True).fit(a[allf],a.model_state)
                guess=search.predict(b[allf]);chosen={k:v for k,v in search.best_params_.items() if k!='select'}
                selected=search.best_estimator_['select'].transformers[0][2];chosen['feature_family']=next(n for n,f in families.items() if f==selected)
                choices.append(dict(scheme=scheme,fold=outer,model=name,inner_macro_f1=search.best_score_,parameters=json.dumps(chosen)))
                for params,score,sd in zip(search.cv_results_['params'],search.cv_results_['mean_test_score'],search.cv_results_['std_test_score']):searchrows.append(dict(scheme=scheme,fold=outer,model=name,params=str(params),inner_mean_macro_f1=score,inner_fold_sd=sd))
                rows.append(dict(scheme=scheme,fold=outer,model=name,n=len(b),accuracy=accuracy_score(b.model_state,guess),macro_f1=f1_score(b.model_state,guess,labels=['AZ','CA','TX'],average='macro'),balanced_accuracy=balanced_accuracy_score(b.model_state,guess)))
                for row,p in zip(b.itertuples(),guess):preds.append(dict(scheme=scheme,fold=outer,model=name,recording_id=row.recording_id,actual=row.model_state,predicted=p))
            prior=DummyClassifier(strategy='prior').fit(a[allf],a.model_state);guess=prior.predict(b[allf]);rows.append(dict(scheme=scheme,fold=outer,model='Prior',n=len(b),accuracy=accuracy_score(b.model_state,guess),macro_f1=f1_score(b.model_state,guess,labels=['AZ','CA','TX'],average='macro'),balanced_accuracy=balanced_accuracy_score(b.model_state,guess)))
            for row,p in zip(b.itertuples(),guess):preds.append(dict(scheme=scheme,fold=outer,model='Prior',recording_id=row.recording_id,actual=row.model_state,predicted=p))
            print(scheme,'outer fold',outer+1,'complete',flush=True)
            pd.DataFrame(rows).to_csv(out/'outer_fold_scores.csv',index=False)
    predictions=pd.DataFrame(preds);predictions.to_csv(out/'oof_predictions.csv',index=False);pd.DataFrame(choices).to_csv(out/'selected_settings.csv',index=False);pd.DataFrame(searchrows).to_csv(out/'inner_search_scores.csv',index=False);pd.DataFrame(fold_manifest).to_csv(out/'outer_fold_manifest.csv',index=False)
    totals=[]
    for (scheme,model),g in predictions.groupby(['scheme','model']):
        assert len(g)==184 and g.recording_id.is_unique
        f=pd.DataFrame(rows);f=f[f.scheme.eq(scheme)&f.model.eq(model)]
        totals.append(dict(scheme=scheme,model=model,correct=int(g.actual.eq(g.predicted).sum()),n=184,pooled_accuracy=accuracy_score(g.actual,g.predicted),pooled_macro_f1=f1_score(g.actual,g.predicted,average='macro'),mean_fold_macro_f1=f.macro_f1.mean(),fold_macro_f1_sd=f.macro_f1.std()))
    summary=pd.DataFrame(totals);summary.to_csv(out/'summary.csv',index=False);print(summary.to_string(index=False))
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--root',type=Path,default=Path.cwd());p.add_argument('--output',type=Path);a=p.parse_args();run(a.root,a.output or a.root/'data/processed/supervised/expanded_models_v1')
