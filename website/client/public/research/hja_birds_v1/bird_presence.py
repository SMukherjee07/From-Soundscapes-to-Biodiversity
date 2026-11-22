"""Bird-only HJA benchmark: site-held-out bird presence and annotated richness."""
from pathlib import Path
import json,hashlib,argparse,warnings
import numpy as np
import pandas as pd
from scipy.io import arff
from sklearn.base import clone
from sklearn.pipeline import make_pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression,Ridge,PoissonRegressor
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import AdaBoostClassifier
from sklearn.model_selection import GroupKFold
from sklearn.metrics import accuracy_score,balanced_accuracy_score,precision_score,recall_score,f1_score,roc_auc_score,average_precision_score,confusion_matrix,mean_squared_error,mean_absolute_error,r2_score
SEED=5612
def dump(p,d):p.write_text(json.dumps(d,indent=2,default=lambda v:v.item() if hasattr(v,'item') else str(v)),encoding='utf-8')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def run(source,out):
    source=Path(source);out=Path(out);out.mkdir(parents=True,exist_ok=True)
    if (out/'protocol.json').exists():raise RuntimeError('Use a new output folder; previous experiments are immutable.')
    d=pd.DataFrame(arff.loadarff(source)[0]);labels=list(d.columns[-19:]);Y=d[labels].eq(b'TRUE').astype(int);rich=Y.sum(axis=1).to_numpy();y=(rich>0).astype(int);groups=d.location.str.decode('utf-8')
    X=d.drop(columns=labels+['location']).copy();X['hasSegments']=X.hasSegments.str.decode('utf-8').astype(float);X=X.astype(float)
    assert len(d)==645 and groups.nunique()==12 and len(labels)==19 and X.shape[1]==259
    protocol={'question_presence':'Can logistic regression and AdaBoost detect annotated bird presence in ten-second clips at held-out forest sites?','question_richness':'Can regularized regression estimate the number of annotated bird species per ten-second clip at held-out sites?','source':'OpenML40588 mirror of Mulan birds / MLSP2013 HJA benchmark','primary_paper':'https://malea.winkler.site/Publications/mlsp2013ma.pdf','n':len(d),'sites':groups.nunique(),'labels':labels,'features':list(X.columns),'excluded':['location as predictor','all 19 target labels as predictors'],'outer':'5 GroupKFold folds by whole site, shuffle=True seed5612','inner':'3 GroupKFold folds by whole site','selection':'Classifier candidate and threshold jointly maximize inner pooled macro F1. Regression alpha minimizes inner pooled RMSE. Outer labels never used for tuning.','thresholds':np.linspace(.2,.8,13).tolist(),'models':'8 logistic settings; 6 AdaBoost settings; Ridge6 alphas; Poisson4 alphas','baselines':['Training majority','Provided segmentation flag','Training mean richness'],'limits':['Precomputed benchmark representations; upstream segmentation/codebook provenance does not establish a fully unseen-site end-to-end audio pipeline','No bird-region accuracy replacement','Presence of an annotated vocal species is not total abundance or complete local biodiversity','Temporal/recordist grouping unavailable in mirror; site grouping is strongest available','One forest benchmark; no claim of continental transfer'],'source_sha256':sha(source),'code_sha256':sha(Path(__file__)),'seed':SEED}
    dump(out/'protocol.json',protocol)
    candidates=[]
    for c in [.01,.1,1,10]:
        for weight in [None,'balanced']:
            candidates.append(('Logistic',f'C={c}; weights={weight}',make_pipeline(SimpleImputer(strategy='median'),StandardScaler(),LogisticRegression(C=c,class_weight=weight,max_iter=5000,random_state=SEED))))
    for depth in [1,2,3]:
        for rate in [.1,1]:
            candidates.append(('AdaBoost',f'depth={depth}; rate={rate}; rounds=75',make_pipeline(SimpleImputer(strategy='median'),AdaBoostClassifier(estimator=DecisionTreeClassifier(max_depth=depth,min_samples_leaf=3,random_state=SEED),n_estimators=75,learning_rate=rate,random_state=SEED))))
    preds=[];numeric=[];choices=[];search=[];manifest=[];warn=[]
    thresholds=np.linspace(.2,.8,13)
    for fold,(tr,va) in enumerate(GroupKFold(5,shuffle=True,random_state=SEED).split(X,y,groups)):
        assert set(groups.iloc[tr]).isdisjoint(groups.iloc[va])
        inner=list(GroupKFold(3).split(X.iloc[tr],y[tr],groups.iloc[tr]));best={}
        for i in va:manifest.append(dict(row_id=int(i),site=groups.iloc[i],fold=fold,actual_presence=int(y[i]),actual_richness=int(rich[i])))
        for ci,(family,desc,model) in enumerate(candidates):
            probability=np.full(len(tr),np.nan)
            for it,iv in inner:
                assert set(groups.iloc[tr[it]]).isdisjoint(groups.iloc[tr[iv]])
                with warnings.catch_warnings(record=True) as ws:
                    warnings.simplefilter('always');m=clone(model).fit(X.iloc[tr[it]],y[tr[it]])
                warn.extend(dict(fold=fold,model=desc,message=str(w.message)) for w in ws)
                probability[iv]=m.predict_proba(X.iloc[tr[iv]])[:,1]
            assert np.isfinite(probability).all()
            scores=[f1_score(y[tr],probability>=t,average='macro',zero_division=0) for t in thresholds]
            ti=max(range(len(thresholds)),key=lambda i:(scores[i],-abs(thresholds[i]-.5)));rank=(scores[ti],-abs(thresholds[ti]-.5),-ci)
            search.append(dict(fold=fold,family=family,settings=desc,threshold=thresholds[ti],inner_macro_f1=scores[ti]))
            if family not in best or rank>best[family][0]:best[family]=(rank,ci,thresholds[ti])
        outputs={}
        for family,(rank,ci,t) in best.items():
            m=clone(candidates[ci][2]).fit(X.iloc[tr],y[tr]);prob=m.predict_proba(X.iloc[va])[:,1];outputs[family]=(prob>=t,prob,t)
            choices.append(dict(fold=fold,model=family,settings=candidates[ci][1],threshold=t,inner_score=rank[0]))
        prior=y[tr].mean();outputs['Training majority']=(np.repeat(prior>=.5,len(va)),np.repeat(prior,len(va)),.5)
        segment=X.iloc[va].hasSegments.to_numpy();outputs['Provided segmentation flag']=(segment>0,segment,.5)
        for name,(guess,prob,t) in outputs.items():
            for i,g,p in zip(va,guess,prob):preds.append(dict(row_id=int(i),site=groups.iloc[i],fold=fold,model=name,actual=int(y[i]),predicted=int(g),probability=float(p),threshold=float(t)))
        for family,alphas,cls in [('Ridge',[.01,.1,1,10,100,1000],Ridge),('Poisson',[.01,.1,1,10],PoissonRegressor)]:
            winner=None
            for alpha in alphas:
                model=make_pipeline(SimpleImputer(strategy='median'),StandardScaler(),cls(alpha=alpha,**({'max_iter':2000} if family=='Poisson' else {})))
                pp=np.full(len(tr),np.nan)
                for it,iv in inner:
                    with warnings.catch_warnings(record=True) as ws:
                        warnings.simplefilter('always');m=clone(model).fit(X.iloc[tr[it]],rich[tr[it]])
                    warn.extend(dict(fold=fold,model=family+' '+str(alpha),message=str(w.message)) for w in ws)
                    pp[iv]=m.predict(X.iloc[tr[iv]])
                rmse=np.sqrt(mean_squared_error(rich[tr],pp));search.append(dict(fold=fold,family=family,settings=str(alpha),inner_rmse=rmse))
                if winner is None or rmse<winner[0]:winner=(rmse,alpha,model)
            rmse,alpha,model=winner;m=model.fit(X.iloc[tr],rich[tr]);pp=m.predict(X.iloc[va]);choices.append(dict(fold=fold,model=family,settings=f'alpha={alpha}',inner_score=rmse))
            for i,p in zip(va,pp):numeric.append(dict(row_id=int(i),site=groups.iloc[i],fold=fold,model=family,actual=int(rich[i]),predicted=float(p)))
        for i in va:numeric.append(dict(row_id=int(i),site=groups.iloc[i],fold=fold,model='Training mean',actual=int(rich[i]),predicted=float(rich[tr].mean())))
        print('Completed held-out site fold',fold+1,'/5',flush=True)
    pd.DataFrame(preds).to_csv(out/'presence_predictions.csv',index=False);pd.DataFrame(numeric).to_csv(out/'richness_predictions.csv',index=False);pd.DataFrame(manifest).to_csv(out/'fold_manifest.csv',index=False);pd.DataFrame(choices).to_csv(out/'selected_settings.csv',index=False);pd.DataFrame(search).to_csv(out/'inner_search.csv',index=False);dump(out/'warnings.json',warn)
    rows=[]
    for name,g in pd.DataFrame(preds).groupby('model'):
        assert len(g)==645 and g.row_id.is_unique
        rows.append(dict(model=name,n=len(g),accuracy=accuracy_score(g.actual,g.predicted),balanced_accuracy=balanced_accuracy_score(g.actual,g.predicted),precision=precision_score(g.actual,g.predicted,zero_division=0),recall=recall_score(g.actual,g.predicted),macro_f1=f1_score(g.actual,g.predicted,average='macro'),auc=roc_auc_score(g.actual,g.probability),average_precision=average_precision_score(g.actual,g.probability),matrix=confusion_matrix(g.actual,g.predicted,labels=[0,1]).tolist()))
    nr=[]
    for name,g in pd.DataFrame(numeric).groupby('model'):nr.append(dict(model=name,rmse=np.sqrt(mean_squared_error(g.actual,g.predicted)),mae=mean_absolute_error(g.actual,g.predicted),r2=r2_score(g.actual,g.predicted),negative_predictions=int((g.predicted<0).sum())))
    pd.DataFrame(rows).to_csv(out/'presence_summary.csv',index=False);pd.DataFrame(nr).to_csv(out/'richness_summary.csv',index=False)
    site=[]
    for (name,s),g in pd.DataFrame(preds).groupby(['model','site']):site.append(dict(model=name,site=s,n=len(g),accuracy=accuracy_score(g.actual,g.predicted),precision=precision_score(g.actual,g.predicted,zero_division=0),recall=recall_score(g.actual,g.predicted,zero_division=0)))
    pd.DataFrame(site).to_csv(out/'site_scores.csv',index=False)
    dump(out/'interactive.json',dict(presence=rows,richness=nr,sites=site,richness_predictions=numeric,n=645,n_sites=int(groups.nunique()),positive=int(y.sum()),negative=int((1-y).sum())))
    dump(out/'completion.json',dict(complete=True,source_sha256=sha(source),code_sha256=sha(Path(__file__)),warnings=len(warn)))
    print(pd.DataFrame(rows).drop(columns='matrix').to_string(index=False));print(pd.DataFrame(nr).to_string(index=False))
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--source',required=True);p.add_argument('--out',required=True);a=p.parse_args();run(a.source,a.out)

