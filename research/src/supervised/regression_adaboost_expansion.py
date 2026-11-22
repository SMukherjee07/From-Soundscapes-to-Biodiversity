"""Expanded regression/AdaBoost experiments using development recordings only.
Nested grouped validation; no historical test files are opened.
"""
from pathlib import Path
import argparse,json,hashlib,warnings
from datetime import datetime,timezone
import numpy as np
import pandas as pd
from sklearn.pipeline import Pipeline,make_pipeline
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler,PowerTransformer,PolynomialFeatures,KBinsDiscretizer
from sklearn.decomposition import PCA
from sklearn.feature_selection import SelectKBest,f_classif
from sklearn.linear_model import LogisticRegression,LinearRegression,Ridge
from sklearn.ensemble import AdaBoostClassifier
from sklearn.tree import DecisionTreeClassifier
from sklearn.naive_bayes import MultinomialNB
from sklearn.dummy import DummyClassifier,DummyRegressor
from sklearn.model_selection import StratifiedGroupKFold,GridSearchCV,RandomizedSearchCV
from sklearn.metrics import accuracy_score,balanced_accuracy_score,f1_score,confusion_matrix,brier_score_loss,roc_auc_score,mean_absolute_error,mean_squared_error,r2_score
SEED=5612
TEMPORAL=['temporal_entropy_mean','rms_mean_mean','rms_std_mean','zcr_mean_mean','zcr_std_mean']
def dump(p,x):p.write_text(json.dumps(x,indent=2,default=lambda v:v.item() if hasattr(v,'item') else str(v)),encoding='utf-8')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def run(root,out):
    root=Path(root).resolve();out=Path(out).resolve();out.mkdir(parents=True,exist_ok=True)
    if (out/'completion.json').exists():print(pd.read_csv(out/'classification_summary.csv').to_string(index=False));return
    if (out/'protocol.json').exists():raise RuntimeError('Incomplete run exists; inspect it, then use a new output folder.')
    source=root/'data/processed/supervised/species_audit_v1/audit_development_data.csv';d=pd.read_csv(source,dtype={'recording_id':str});features=json.loads((root/'data/processed/supervised/species_audit_v1/protocol.json').read_text())['features'];assert len(d)==184 and len(features)==50 and d.partition.eq('development').all()
    X=d[features];yb=d.model_state.eq('TX').astype(int);ym=d.model_state;yn=d.spectral_centroid_mean_mean
    temporal=ColumnTransformer([('temporal','passthrough',TEMPORAL)])
    def lp():return Pipeline([('select','passthrough'),('impute',SimpleImputer(strategy='median')),('scale',StandardScaler()),('shape','passthrough'),('model',LogisticRegression(max_iter=5000,random_state=SEED))])
    basic={'model__C':[.001,.01,.1,1,10,100],'model__class_weight':[None,'balanced']}
    grids=[dict(basic),dict(basic,scale=[PowerTransformer(method='yeo-johnson')]),dict(basic,shape=[PCA(n_components=.9,svd_solver='full')]),{'shape':[SelectKBest(f_classif,k=10),SelectKBest(f_classif,k=25)],'model__C':[.01,.1,1,10],'model__class_weight':[None,'balanced']},{'select':[temporal],'shape':[PolynomialFeatures(degree=2,include_bias=False)],'model__C':[.01,.1,1,10]},{'model__solver':['saga'],'model__l1_ratio':[.5,1.],'model__C':[.01,.1,1,10],'model__class_weight':[None,'balanced']}]
    ap=make_pipeline(SimpleImputer(strategy='median'),AdaBoostClassifier(estimator=DecisionTreeClassifier(random_state=SEED),random_state=SEED))
    adagrid={'adaboostclassifier__n_estimators':[25,75,150,300],'adaboostclassifier__learning_rate':[.01,.05,.1,.3,1.],'adaboostclassifier__estimator__max_depth':[1,2,3,4],'adaboostclassifier__estimator__min_samples_leaf':[1,3,5,10]}
    protocol=dict(created_utc=datetime.now(timezone.utc).isoformat(),status='Exploratory development-only extension; all184 rows have prior research history; no fresh prospective performance claim',outer='5 grouped folds seed5612 stratified by original three-state labels',inner='3 grouped folds, same grouping and original labels; preprocessing/feature selection fitted inside inner folds',binary_target='TX=1; CA/AZ=0, unchanged from Part4',multiclass_target='AZ/CA/TX unchanged',numeric_target='spectral centroid Hz; only five temporal inputs',classification_selection='mean inner accuracy; fixed probability threshold0.5; report macro-F1, balanced accuracy, recall, Brier and AUC alongside accuracy',numeric_selection='minimum inner RMSE',logistic_grids=grids,logistic_candidate_count=72,adaboost_grid=adagrid,adaboost_random_candidates=36,numeric_models=['fixed OLS linear','fixed polynomial-degree2 OLS','nested Ridge:degree1/2 and alpha .001/.01/.1/1/10/100/1000','training mean'],schemes=['location grouped binary and multiclass','joint species/location grouped binary'],aspiration='Investigate >88% accuracy; not a selection stopping rule, promised outcome or excuse to redefine labels',rules=['No legacy-test access','All searched methods reported, including worse results','No after-the-fact threshold changes, row exclusions or target changes','No accuracy label for R²','Across-fold intervals are descriptive; independent data required for confirmation'],input_sha256=sha(source),code_sha256=sha(Path(__file__)))
    dump(out/'protocol.json',protocol)
    foldrecords=[];preds=[];settings=[];innerrecords=[];numeric=[];numfolds=[];numchoices=[];warning_records=[];foldmanifest=[]
    def search_fit(search,a,labels,task,scheme,fold):
        with warnings.catch_warnings(record=True) as notices:
            warnings.simplefilter('always');search.fit(a,labels)
        for w in notices:warning_records.append(dict(task=task,scheme=scheme,fold=fold,category=w.category.__name__,message=str(w.message)))
        settings.append(dict(task=task,scheme=scheme,fold=fold,model=type(search.best_estimator_[-1]).__name__,inner_accuracy=search.best_score_,parameters=str(search.best_params_)))
        for params,score,sd in zip(search.cv_results_['params'],search.cv_results_['mean_test_score'],search.cv_results_['std_test_score']):innerrecords.append(dict(task=task,scheme=scheme,fold=fold,model=type(search.best_estimator_[-1]).__name__,parameters=str(params),mean_accuracy=score,fold_sd=sd))
        return search.best_estimator_
    def score_model(m,name,task,scheme,fold,tr,va,target):
        m.fit(X.iloc[tr],target.iloc[tr]);guess=m.predict(X.iloc[va]);prob=m.predict_proba(X.iloc[va]);classes=list(m.classes_)
        record=dict(task=task,scheme=scheme,fold=fold,model=name,n=len(va),accuracy=accuracy_score(target.iloc[va],guess),balanced_accuracy=balanced_accuracy_score(target.iloc[va],guess),macro_f1=f1_score(target.iloc[va],guess,average='macro',zero_division=0))
        foldrecords.append(record)
        for idx,g,pr in zip(va,guess,prob):preds.append(dict(task=task,scheme=scheme,fold=fold,model=name,recording_id=d.iloc[idx].recording_id,location_group=d.iloc[idx].location_group,actual=target.iloc[idx],predicted=g,probability_tx=float(pr[classes.index(1)]) if task=='Binary' else float(pr[classes.index('TX')])))
    for scheme,col in [('Locations','location_group'),('Species + locations','species_location_component')]:
        outer=list(StratifiedGroupKFold(5,shuffle=True,random_state=SEED).split(X,ym,d[col]))
        for fold,(tr,va) in enumerate(outer):
            a=d.iloc[tr];b=d.iloc[va];assert set(a[col]).isdisjoint(b[col])
            if col=='species_location_component':assert set(a.species_id).isdisjoint(b.species_id) and set(a.location_group).isdisjoint(b.location_group)
            inner=list(StratifiedGroupKFold(3,shuffle=True,random_state=SEED).split(a,a.model_state,a[col]))
            for it,iv in inner:assert set(a.iloc[it][col]).isdisjoint(a.iloc[iv][col]) and a.iloc[it].model_state.nunique()==3 and a.iloc[iv].model_state.nunique()==3
            for idx in va:foldmanifest.append(dict(scheme=scheme,fold=fold,recording_id=d.iloc[idx].recording_id,group=str(d.iloc[idx][col])))
            log=search_fit(GridSearchCV(lp(),grids,cv=inner,scoring='accuracy',n_jobs=1,error_score='raise'),X.iloc[tr],yb.iloc[tr],'Binary',scheme,fold)
            score_model(log,'Expanded logistic','Binary',scheme,fold,tr,va,yb)
            boost=search_fit(RandomizedSearchCV(ap,adagrid,n_iter=36,cv=inner,scoring='accuracy',random_state=SEED,n_jobs=1,error_score='raise'),X.iloc[tr],yb.iloc[tr],'Binary',scheme,fold)
            score_model(boost,'Expanded AdaBoost','Binary',scheme,fold,tr,va,yb)
            nb=make_pipeline(SimpleImputer(strategy='median'),KBinsDiscretizer(n_bins=5,encode='onehot',strategy='quantile',quantile_method='averaged_inverted_cdf',subsample=None),MultinomialNB(alpha=1))
            for name,m in [('Binary NB',nb),('Training prior',DummyClassifier(strategy='prior'))]:score_model(m,name,'Binary',scheme,fold,tr,va,yb)
            if scheme=='Locations':
                boost3=search_fit(RandomizedSearchCV(ap,adagrid,n_iter=36,cv=inner,scoring='accuracy',random_state=SEED,n_jobs=1,error_score='raise'),X.iloc[tr],ym.iloc[tr],'Three states',scheme,fold)
                score_model(boost3,'Expanded AdaBoost','Three states',scheme,fold,tr,va,ym)
                score_model(make_pipeline(SimpleImputer(strategy='median'),DecisionTreeClassifier(max_depth=3,min_samples_leaf=5,random_state=42)),'Fixed selected tree','Three states',scheme,fold,tr,va,ym)
                score_model(DummyClassifier(strategy='prior'),'Training prior','Three states',scheme,fold,tr,va,ym)
                ridge=make_pipeline(SimpleImputer(strategy='median'),StandardScaler(),PolynomialFeatures(include_bias=False),Ridge())
                rs=GridSearchCV(ridge,{'polynomialfeatures__degree':[1,2],'ridge__alpha':[.001,.01,.1,1,10,100,1000]},cv=inner,scoring='neg_root_mean_squared_error',n_jobs=1,error_score='raise').fit(a[TEMPORAL],yn.iloc[tr]);numchoices.append(dict(fold=fold,inner_rmse=-rs.best_score_,parameters=str(rs.best_params_)))
                for name,m in [('Linear OLS',make_pipeline(SimpleImputer(strategy='median'),StandardScaler(),LinearRegression())),('Quadratic OLS',make_pipeline(SimpleImputer(strategy='median'),StandardScaler(),PolynomialFeatures(degree=2,include_bias=False),LinearRegression())),('Nested Ridge',rs.best_estimator_),('Training mean',DummyRegressor())]:
                    m.fit(a[TEMPORAL],yn.iloc[tr]);guess=m.predict(b[TEMPORAL]);numfolds.append(dict(model=name,fold=fold,rmse=np.sqrt(mean_squared_error(yn.iloc[va],guess)),mae=mean_absolute_error(yn.iloc[va],guess),r2=r2_score(yn.iloc[va],guess)))
                    for idx,g in zip(va,guess):numeric.append(dict(model=name,fold=fold,recording_id=d.iloc[idx].recording_id,actual_hz=yn.iloc[idx],predicted_hz=g))
            pd.DataFrame(foldrecords).to_csv(out/'classification_fold_scores.csv',index=False);pd.DataFrame(settings).to_csv(out/'selected_settings.csv',index=False);pd.DataFrame(warning_records).to_csv(out/'fit_warnings.csv',index=False)
            print(scheme,'outer fold',fold+1,'complete',flush=True)
    pred=pd.DataFrame(preds);pred.to_csv(out/'classification_predictions.csv',index=False);pd.DataFrame(innerrecords).to_csv(out/'inner_candidate_scores.csv',index=False);pd.DataFrame(foldmanifest).to_csv(out/'fold_manifest.csv',index=False);summary=[];matrices={}
    for (task,scheme,name),g in pred.groupby(['task','scheme','model']):
        assert len(g)==184 and g.recording_id.is_unique
        labels=[0,1] if task=='Binary' else ['AZ','CA','TX'];yy=g.actual.astype(int) if task=='Binary' else g.actual;pp=g.predicted.astype(int) if task=='Binary' else g.predicted
        row=dict(task=task,scheme=scheme,model=name,n=len(g),correct=int((yy==pp).sum()),accuracy=accuracy_score(yy,pp),balanced_accuracy=balanced_accuracy_score(yy,pp),macro_f1=f1_score(yy,pp,average='macro',zero_division=0))
        if task=='Binary':row.update(brier=brier_score_loss(yy,g.probability_tx),auc=roc_auc_score(yy,g.probability_tx),tx_recall=float(((pp==1)&(yy==1)).sum()/(yy==1).sum()))
        summary.append(row);matrices[task+' | '+scheme+' | '+name]=dict(labels=labels,counts=confusion_matrix(yy,pp,labels=labels).tolist())
    pd.DataFrame(summary).to_csv(out/'classification_summary.csv',index=False);dump(out/'confusion_matrices.json',matrices)
    num=pd.DataFrame(numeric);num.to_csv(out/'numeric_predictions.csv',index=False);pd.DataFrame(numchoices).to_csv(out/'numeric_selected_settings.csv',index=False);pd.DataFrame(numfolds).to_csv(out/'numeric_fold_scores.csv',index=False)
    ns=[]
    for name,g in num.groupby('model'):ns.append(dict(model=name,n=len(g),rmse_hz=np.sqrt(mean_squared_error(g.actual_hz,g.predicted_hz)),mae_hz=mean_absolute_error(g.actual_hz,g.predicted_hz),r2=r2_score(g.actual_hz,g.predicted_hz)))
    pd.DataFrame(ns).to_csv(out/'numeric_summary.csv',index=False)
    dump(out/'completion.json',dict(completed_utc=datetime.now(timezone.utc).isoformat(),legacy_test_access=False,classification_tasks=['fixed binaryTX vsCAAZ','fixed three states'],models_above_88_accuracy=[r for r in summary if r['accuracy']>.88],warnings_count=len(warning_records)))
    print(pd.DataFrame(summary).to_string(index=False));print(pd.DataFrame(ns).to_string(index=False))
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('--root',type=Path,default=Path.cwd());a.add_argument('--output',type=Path);args=a.parse_args();run(args.root,args.output or args.root/'data/processed/supervised/regression_adaboost_expansion_v1')
