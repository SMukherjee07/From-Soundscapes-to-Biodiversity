"""Fixed-model references on exactly the expanded study's outer folds.
Run only after regression_adaboost_expansion.py has completed.
"""
from pathlib import Path
import argparse,json,hashlib
import numpy as np
import pandas as pd
from sklearn.pipeline import make_pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import AdaBoostClassifier
from sklearn.tree import DecisionTreeClassifier
from sklearn.metrics import accuracy_score,balanced_accuracy_score,f1_score,confusion_matrix,brier_score_loss,roc_auc_score
def run(root,out=None):
    root=Path(root);out=Path(out) if out else root/'data/processed/supervised/regression_adaboost_expansion_v1';assert (out/'completion.json').exists()
    if (out/'reference_predictions.csv').exists():print('Retained fixed references.');return
    d=pd.read_csv(root/'data/processed/supervised/species_audit_v1/audit_development_data.csv',dtype={'recording_id':str}).set_index('recording_id');features=json.loads((root/'data/processed/supervised/species_audit_v1/protocol.json').read_text())['features'];folds=pd.read_csv(out/'fold_manifest.csv',dtype={'recording_id':str});pred=[]
    for (scheme,fold),v in folds.groupby(['scheme','fold']):
        tr=d.loc[folds[folds.scheme.eq(scheme)&folds.fold.ne(fold)].recording_id];va=d.loc[v.recording_id]
        specs=[('Binary','Fixed logistic C=0.1',make_pipeline(SimpleImputer(strategy='median'),StandardScaler(),LogisticRegression(C=.1,max_iter=5000,random_state=5612))),('Binary','Fixed AdaBoost 25',make_pipeline(SimpleImputer(strategy='median'),AdaBoostClassifier(estimator=DecisionTreeClassifier(max_depth=1,random_state=5612),n_estimators=25,learning_rate=1,random_state=5612)))]
        if scheme=='Locations':specs.append(('Three states','Fixed AdaBoost 25',make_pipeline(SimpleImputer(strategy='median'),AdaBoostClassifier(estimator=DecisionTreeClassifier(max_depth=1,random_state=5612),n_estimators=25,learning_rate=1,random_state=5612))))
        for task,name,m in specs:
            yt=tr.model_state.eq('TX').astype(int) if task=='Binary' else tr.model_state;yv=va.model_state.eq('TX').astype(int) if task=='Binary' else va.model_state;m.fit(tr[features],yt);pr=m.predict(va[features]);proba=m.predict_proba(va[features]);classes=list(m.classes_)
            for i,(idx,row) in enumerate(va.iterrows()):pred.append(dict(task=task,scheme=scheme,fold=fold,model=name,recording_id=idx,location_group=row.location_group,actual=yv.loc[idx],predicted=pr[i],probability_tx=float(proba[i,classes.index(1 if task=='Binary' else 'TX')])) )
    ref=pd.DataFrame(pred);ref.to_csv(out/'reference_predictions.csv',index=False)
    allp=pd.concat([pd.read_csv(out/'classification_predictions.csv',dtype={'recording_id':str}),ref],ignore_index=True);allp.to_csv(out/'all_classification_predictions.csv',index=False)
    rows=[];matrices={}
    for (task,scheme,name),g in allp.groupby(['task','scheme','model']):
        yy=g.actual.astype(int) if task=='Binary' else g.actual;pp=g.predicted.astype(int) if task=='Binary' else g.predicted;labels=[0,1] if task=='Binary' else ['AZ','CA','TX'];assert len(g)==184 and g.recording_id.is_unique
        r=dict(task=task,scheme=scheme,model=name,n=len(g),correct=int((yy==pp).sum()),accuracy=accuracy_score(yy,pp),balanced_accuracy=balanced_accuracy_score(yy,pp),macro_f1=f1_score(yy,pp,average='macro',zero_division=0))
        if task=='Binary':r.update(tx_recall=float(((pp==1)&(yy==1)).sum()/(yy==1).sum()),brier=brier_score_loss(yy,g.probability_tx),auc=roc_auc_score(yy,g.probability_tx))
        rows.append(r);matrices[task+' | '+scheme+' | '+name]=dict(labels=labels,counts=confusion_matrix(yy,pp,labels=labels).tolist())
    pd.DataFrame(rows).to_csv(out/'all_classification_summary.csv',index=False);(out/'all_confusion_matrices.json').write_text(json.dumps(matrices,indent=2))
    # Conditional paired resampling of outer validation groups; no refitting.
    intervals=[];rng=np.random.default_rng(5612)
    for task,scheme,a,b in [('Binary','Locations','Expanded logistic','Fixed logistic C=0.1'),('Binary','Locations','Expanded AdaBoost','Fixed AdaBoost 25'),('Binary','Species + locations','Expanded logistic','Fixed logistic C=0.1'),('Binary','Species + locations','Expanded AdaBoost','Fixed AdaBoost 25'),('Three states','Locations','Expanded AdaBoost','Fixed AdaBoost 25')]:
        x=allp[allp.task.eq(task)&allp.scheme.eq(scheme)];pa=x[x.model.eq(a)].set_index('recording_id').loc[d.index];pb=x[x.model.eq(b)].set_index('recording_id').loc[d.index];delta=pa.actual.astype(str).eq(pa.predicted.astype(str)).astype(int)-pb.actual.astype(str).eq(pb.predicted.astype(str)).astype(int)
        groups=d['location_group' if scheme=='Locations' else 'species_location_component'];units=[np.flatnonzero(groups.to_numpy()==g) for g in groups.unique()];draw=[]
        for _ in range(2000):indices=np.concatenate([units[k] for k in rng.integers(len(units),size=len(units))]);draw.append(100*delta.iloc[indices].mean())
        low,high=np.quantile(draw,[.025,.975]);intervals.append(dict(task=task,scheme=scheme,comparison=a+' minus '+b,difference_pp=100*delta.mean(),lower_pp=low,upper_pp=high))
    pd.DataFrame(intervals).to_csv(out/'paired_group_sensitivity.csv',index=False)
    (out/'reference_protocol.json').write_text(json.dumps(dict(purpose='Fixed historical settings refitted to identical outer folds; binary AdaBoost reference uses the historical25-round settings on binary labels',code_sha256=hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),intervals='2000 paired group bootstrap resamples of saved OOF errors; conditional descriptive intervals, not refitted or prospective confidence bounds'),indent=2))
    print(pd.DataFrame(rows).to_string(index=False))
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--root',type=Path,default=Path.cwd());p.add_argument('--output',type=Path);a=p.parse_args();run(a.root,a.output)
