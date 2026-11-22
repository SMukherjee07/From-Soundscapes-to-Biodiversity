"""Exploratory feature follow-up; same fixed site folds, no outer threshold tuning."""
from pathlib import Path
import json,hashlib,argparse
import numpy as np
import pandas as pd
from scipy.io import arff
from sklearn.base import clone
from sklearn.pipeline import make_pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler
from sklearn.compose import ColumnTransformer
from sklearn.kernel_approximation import Nystroem
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import AdaBoostClassifier
from sklearn.tree import DecisionTreeClassifier
from sklearn.model_selection import GroupKFold
from sklearn.metrics import f1_score,accuracy_score,precision_score,recall_score,balanced_accuracy_score,confusion_matrix,roc_auc_score,average_precision_score
def run(source,base,out):
    source=Path(source);base=Path(base);out=Path(out);out.mkdir(parents=True,exist_ok=True)
    if (out/'protocol.json').exists():raise RuntimeError('Use a new directory.')
    d=pd.DataFrame(arff.loadarff(source)[0]);y=d.iloc[:,-19:].eq(b'TRUE').any(axis=1).astype(int).to_numpy();groups=d.location.str.decode('utf-8');X=d.iloc[:,:-19].drop(columns='location');X['hasSegments']=X.hasSegments.str.decode('utf-8').astype(float);X=X.astype(float)
    folds=pd.read_csv(base/'fold_manifest.csv');candidates=[]
    for gamma in [.001,.01,.1,1]:
        for c in [1,10]:
            candidates.append(('Nonlinear logistic',f'RBF gamma={gamma}; C={c}; components=128',make_pipeline(SimpleImputer(strategy='median'),StandardScaler(),Nystroem(gamma=gamma,n_components=128,random_state=5612),LogisticRegression(C=c,max_iter=5000,random_state=5612))))
    families={'all':list(X.columns),'spectral':[f for f in X if f.startswith('audio.')],'segments':[f for f in X if not f.startswith('audio.')]}
    for fname,features in families.items():
        for depth in [2,4]:
            for rate in [.1,.5]:
                candidates.append(('Feature-focused AdaBoost',f'{fname}; depth={depth}; rate={rate}; rounds=150',make_pipeline(ColumnTransformer([('features','passthrough',features)]),SimpleImputer(strategy='median'),AdaBoostClassifier(estimator=DecisionTreeClassifier(max_depth=depth,min_samples_leaf=3,random_state=5612),n_estimators=150,learning_rate=rate,random_state=5612))))
    protocol={'status':'Exploratory follow-up after examining earlier HJA results, not independent confirmation','source_sha256':hashlib.sha256(source.read_bytes()).hexdigest(),'code_sha256':hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),'folds_sha256':hashlib.sha256((base/'fold_manifest.csv').read_bytes()).hexdigest(),'outer':'identical5 whole-location folds from first study','inner':'3 whole-location folds','selection':'pooled inner macro F1 selects candidate and threshold jointly','thresholds':np.linspace(.2,.8,13).tolist(),'candidates':[(a,b) for a,b,_ in candidates],'features':families,'limits':'Uses provided benchmark features; nonlinear logistic uses an RBF feature map fitted on training data. No claim of end-to-end audio independence.'}
    (out/'protocol.json').write_text(json.dumps(protocol,indent=2))
    preds=[];choices=[];search=[]
    for fold in sorted(folds.fold.unique()):
        va=folds.loc[folds.fold.eq(fold),'row_id'].to_numpy();tr=folds.loc[folds.fold.ne(fold),'row_id'].to_numpy();assert set(groups.iloc[va]).isdisjoint(groups.iloc[tr]);inner=list(GroupKFold(3).split(X.iloc[tr],y[tr],groups.iloc[tr]));best={}
        for ci,(family,desc,model) in enumerate(candidates):
            prob=np.full(len(tr),np.nan)
            for it,iv in inner:
                m=clone(model).fit(X.iloc[tr[it]],y[tr[it]]);prob[iv]=m.predict_proba(X.iloc[tr[iv]])[:,1]
            scores=[f1_score(y[tr],prob>=t,average='macro') for t in np.linspace(.2,.8,13)];ti=max(range(13),key=lambda i:(scores[i],-abs(np.linspace(.2,.8,13)[i]-.5)));t=np.linspace(.2,.8,13)[ti];rank=(scores[ti],-abs(t-.5),-ci)
            search.append(dict(fold=int(fold),model=family,settings=desc,threshold=float(t),score=float(scores[ti])))
            if family not in best or rank>best[family][0]:best[family]=(rank,ci,t)
        for family,(rank,ci,t) in best.items():
            m=clone(candidates[ci][2]).fit(X.iloc[tr],y[tr]);prob=m.predict_proba(X.iloc[va])[:,1];choices.append(dict(fold=int(fold),model=family,settings=candidates[ci][1],threshold=float(t),inner_score=rank[0]))
            for i,p in zip(va,prob):preds.append(dict(row_id=int(i),site=groups.iloc[i],fold=int(fold),model=family,actual=int(y[i]),predicted=int(p>=t),probability=float(p),threshold=float(t)))
        print('Feature follow-up fold',fold+1,'/5',flush=True)
    pd.DataFrame(preds).to_csv(out/'presence_predictions.csv',index=False);pd.DataFrame(choices).to_csv(out/'selected_settings.csv',index=False);pd.DataFrame(search).to_csv(out/'inner_search.csv',index=False)
    rows=[]
    for name,g in pd.DataFrame(preds).groupby('model'):
        rows.append(dict(model=name,n=len(g),accuracy=accuracy_score(g.actual,g.predicted),balanced_accuracy=balanced_accuracy_score(g.actual,g.predicted),precision=precision_score(g.actual,g.predicted),recall=recall_score(g.actual,g.predicted),macro_f1=f1_score(g.actual,g.predicted,average='macro'),auc=roc_auc_score(g.actual,g.probability),average_precision=average_precision_score(g.actual,g.probability),matrix=confusion_matrix(g.actual,g.predicted,labels=[0,1]).tolist()))
    (out/'summary.json').write_text(json.dumps(rows,indent=2));pd.DataFrame(rows).to_csv(out/'summary.csv',index=False)
    (out/'completion.json').write_text(json.dumps({'complete':True}));print(pd.DataFrame(rows).drop(columns='matrix').to_string(index=False))
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--source',required=True);p.add_argument('--base',required=True);p.add_argument('--out',required=True);a=p.parse_args();run(a.source,a.base,a.out)
