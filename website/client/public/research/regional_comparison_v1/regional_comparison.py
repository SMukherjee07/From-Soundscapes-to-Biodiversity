"""Training-only threshold and class-balance search; exploratory development data."""
from pathlib import Path
import json, hashlib, argparse
import numpy as np
import pandas as pd
from sklearn.base import clone
from sklearn.pipeline import make_pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import AdaBoostClassifier
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.metrics import accuracy_score, balanced_accuracy_score, f1_score, precision_score, recall_score, average_precision_score, roc_auc_score, confusion_matrix

def run(root,out,target):
    root=Path(root); out=Path(out); out.mkdir(parents=True,exist_ok=True)
    if (out/'protocol.json').exists(): raise RuntimeError('Use a new output directory; existing experiments are immutable.')
    src=root/'data/processed/supervised/species_audit_v1/audit_development_data.csv'
    d=pd.read_csv(src,dtype={'recording_id':str})
    features=json.loads((src.parent/'protocol.json').read_text())['features']
    X=d[features]; y=d.model_state.eq(target).astype(int).to_numpy()
    assert len(d)==184 and d.partition.eq('development').all()
    candidates=[]
    for c in [.001,.01,.1,1]:
        for weight in [None,'balanced']:
            candidates.append(('Logistic',f'C={c}, weights={weight}',make_pipeline(SimpleImputer(strategy='median'),StandardScaler(),LogisticRegression(C=c,class_weight=weight,max_iter=10000,random_state=5612))))
    for depth in [1,2]:
        for leaf in [3,10]:
            for rate in [.05,.3]:
                for weight in [None,'balanced']:
                    candidates.append(('AdaBoost',f'depth={depth}, leaf={leaf}, rate={rate}, weights={weight}',make_pipeline(SimpleImputer(strategy='median'),AdaBoostClassifier(estimator=DecisionTreeClassifier(max_depth=depth,min_samples_leaf=leaf,class_weight=weight,random_state=5612),n_estimators=75,learning_rate=rate,random_state=5612))))
    thresholds=np.linspace(.1,.9,33)
    objectives={'Fixed threshold accuracy':accuracy_score,'Accuracy':accuracy_score,'Balanced recall':balanced_accuracy_score,'Macro F1':lambda a,b:f1_score(a,b,average='macro',zero_division=0)}
    protocol={'target':target+' versus other two states','rows':184,'seed':5612,'outer_folds':5,'inner_folds':3,'candidate_count':len(candidates),'thresholds':thresholds.tolist(),'objectives':list(objectives),'selection':'Candidate and threshold jointly selected on inner out-of-fold predictions, separately per family and objective; outer validation never used for selection. Ties favor threshold closest to 0.5 then candidate order.','status':'Exploratory repeated development analysis; not a new independent test','source_sha256':hashlib.sha256(src.read_bytes()).hexdigest(),'code_sha256':hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),'legacy_test_access':False}
    (out/'protocol.json').write_text(json.dumps(protocol,indent=2))
    predictions=[]; choices=[]; inner_rows=[]; manifest=[]; failures=[]
    for scheme,col in [('Locations','location_group'),('Species + locations','species_location_component')]:
        for fold,(tr,va) in enumerate(StratifiedGroupKFold(5,shuffle=True,random_state=5612).split(X,d.model_state,d[col])):
            a=d.iloc[tr]; b=d.iloc[va]
            assert set(a.location_group).isdisjoint(b.location_group)
            if col=='species_location_component': assert set(a.species_id).isdisjoint(b.species_id)
            inner=list(StratifiedGroupKFold(3,shuffle=True,random_state=5612).split(a,a.model_state,a[col]))
            for i in va:manifest.append(dict(scheme=scheme,fold=fold,recording_id=d.iloc[i].recording_id))
            best={}
            for ci,(family,desc,model) in enumerate(candidates):
                prob=np.full(len(tr),np.nan)
                for it,iv in inner:
                    assert set(a.iloc[it][col]).isdisjoint(a.iloc[iv][col])
                    try: fitted=clone(model).fit(X.iloc[tr[it]],y[tr[it]])
                    except ValueError as e:
                        if 'worse than random' not in str(e): raise
                        failures.append(dict(scheme=scheme,fold=fold,candidate=desc,error=str(e)))
                        break
                    prob[iv]=fitted.predict_proba(X.iloc[tr[iv]])[:,1]
                if not np.isfinite(prob).all(): continue
                for objective,metric in objectives.items():
                    active_thresholds=np.array([.5]) if objective=="Fixed threshold accuracy" else thresholds
                    scores=[metric(y[tr],prob>=t) for t in active_thresholds]
                    ti=max(range(len(active_thresholds)),key=lambda i:(scores[i],-abs(active_thresholds[i]-.5)))
                    score=scores[ti]; threshold=float(active_thresholds[ti]); key=(family,objective)
                    inner_rows.append(dict(scheme=scheme,fold=fold,family=family,objective=objective,candidate=desc,threshold=threshold,score=score))
                    rank=(score,-abs(threshold-.5),-ci)
                    if key not in best or rank>best[key][0]:best[key]=(rank,ci,threshold)
            cache={}
            for (family,objective),(rank,ci,threshold) in best.items():
                if ci not in cache:cache[ci]=clone(candidates[ci][2]).fit(X.iloc[tr],y[tr]).predict_proba(X.iloc[va])[:,1]
                choices.append(dict(scheme=scheme,fold=fold,family=family,objective=objective,candidate=candidates[ci][1],threshold=threshold,inner_score=rank[0]))
                for i,p in zip(va,cache[ci]):predictions.append(dict(scheme=scheme,fold=fold,family=family,objective=objective,recording_id=d.iloc[i].recording_id,actual=int(y[i]),predicted=int(p>=threshold),probability_positive=float(p),threshold=threshold))
            pd.DataFrame(choices).to_csv(out/'selected_settings.csv',index=False)
            print(scheme,fold+1,'/5 complete',flush=True)
    (out/'failed_candidates.json').write_text(json.dumps(failures,indent=2))
    pred=pd.DataFrame(predictions); pred.to_csv(out/'predictions.csv',index=False)
    pd.DataFrame(inner_rows).to_csv(out/'inner_candidates.csv',index=False);pd.DataFrame(manifest).to_csv(out/'fold_manifest.csv',index=False)
    rows=[]
    for (scheme,family,objective),g in pred.groupby(['scheme','family','objective']):
        assert len(g)==184 and g.recording_id.is_unique
        rows.append(dict(scheme=scheme,family=family,objective=objective,n=len(g),accuracy=accuracy_score(g.actual,g.predicted),balanced_accuracy=balanced_accuracy_score(g.actual,g.predicted),macro_f1=f1_score(g.actual,g.predicted,average='macro',zero_division=0),precision=precision_score(g.actual,g.predicted,zero_division=0),recall=recall_score(g.actual,g.predicted),average_precision=average_precision_score(g.actual,g.probability_positive),auc=roc_auc_score(g.actual,g.probability_positive),matrix=confusion_matrix(g.actual,g.predicted,labels=[0,1]).tolist()))
    pd.DataFrame(rows).to_csv(out/'summary.csv',index=False)
    (out/'interactive.json').write_text(json.dumps({'rows':rows},indent=2))
    (out/'completion.json').write_text(json.dumps({'complete':True,'predictions':len(pred),'legacy_test_access':False}))
    print(pd.DataFrame(rows).drop(columns=['matrix']).to_string(index=False))

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--root',required=True);p.add_argument('--out',required=True);a=p.parse_args()
    for target in ['CA','AZ','TX']:run(a.root,Path(a.out)/target,target)
