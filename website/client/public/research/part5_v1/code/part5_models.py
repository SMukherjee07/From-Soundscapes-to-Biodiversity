"""Spatially grouped, resumable Part 5 comparisons on real bird recordings.

Commands: prepare, tune, evaluate. No test predictions are made during tuning.
"""
import os
for key in ('OMP_NUM_THREADS','OPENBLAS_NUM_THREADS','MKL_NUM_THREADS'):
    os.environ[key]='2'
from pathlib import Path
import argparse, hashlib, json, sys, time, warnings
from datetime import datetime, timezone
import itertools
import importlib.metadata
import numpy as np
import pandas as pd
import joblib
from sklearn.model_selection import StratifiedGroupKFold, ParameterGrid
from sklearn.pipeline import make_pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler, KBinsDiscretizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.linear_model import LogisticRegression
from sklearn.neural_network import MLPClassifier
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import AdaBoostClassifier, HistGradientBoostingClassifier
from sklearn.metrics import accuracy_score, f1_score, recall_score, log_loss, confusion_matrix
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

SEED=5612
MODELS=['NaiveBayes','DecisionTree','Logistic','AdaBoost','GradientBoosting','XGBoost','MLP']
GRIDS={
 'NaiveBayes':dict(bins=[3,5],alpha=[.1,1.]),
 'DecisionTree':dict(depth=[3,8],leaf=[2,5]),
 'Logistic':dict(C=[.01,.1,1.,10.]),
 'AdaBoost':dict(depth=[1,3],learning_rate=[.1,.5]),
 'GradientBoosting':dict(depth=[2,4],learning_rate=[.05,.15]),
 'XGBoost':dict(depth=[2,4],learning_rate=[.05,.15],reg_lambda=[1.,10.]),
 'MLP':dict(width=[64,128],alpha=[.01,.1])}

def sha(path): return hashlib.sha256(path.read_bytes()).hexdigest()
def dump(path,value):
    tmp=path.with_suffix('.tmp')
    tmp.write_text(json.dumps(value,indent=2,default=lambda x:x.item() if hasattr(x,'item') else str(x)),encoding='utf-8')
    tmp.replace(path)
def read(path): return json.loads(path.read_text(encoding='utf-8'))
def now(): return datetime.now(timezone.utc).isoformat()
def load(args):
    d=pd.read_csv(args.data,dtype={'recording_id':str}).sort_values('recording_id').reset_index(drop=True)
    features=read(args.root/'data/processed/supervised/expanded_species_v1/learning_protocol.json')['feature_columns']
    label='species_id' if args.target=='species' else 'model_state'
    classes=sorted(d[label].unique()); y=np.array([classes.index(v) for v in d[label]])
    assert d.recording_id.is_unique and len(features)==50
    assert np.isfinite(d[features].to_numpy()).sum(axis=1).min()>=40
    return d,features,classes,y

def prepare(args):
    out=args.out;out.mkdir(parents=True,exist_ok=True)
    for folder in ('checkpoints','models','figures'): (out/folder).mkdir(exist_ok=True)
    if (out/'protocol.json').exists():
        verify(args);print('Reusing fixed protocol and split',flush=True);return
    d,features,classes,y=load(args)
    # Coverage-only rule, fixed before any model fitting or score inspection.
    eligible=[]
    for outer_fold,(a,b) in enumerate(StratifiedGroupKFold(5,shuffle=True,random_state=SEED).split(d,y,d.location_group)):
        if set(y[a])!=set(range(len(classes))) or set(y[b])!=set(range(len(classes))):continue
        inner=list(StratifiedGroupKFold(3,shuffle=True,random_state=SEED+1).split(d.iloc[a],y[a],d.iloc[a].location_group))
        if all(set(y[a[it]])==set(range(len(classes))) for it,iv in inner):eligible.append((outer_fold,a,b))
    if not eligible:raise RuntimeError('No fixed-seed fold satisfies class coverage; no models fitted')
    outer_fold,tr,te=eligible[0]
    assert set(d.iloc[tr].location_group).isdisjoint(d.iloc[te].location_group)
    assert set(y[tr])==set(range(len(classes))), 'Training split lacks a class; do not fit'
    folds=list(StratifiedGroupKFold(3,shuffle=True,random_state=SEED+1).split(d.iloc[tr],y[tr],d.iloc[tr].location_group))
    manifest=d[['recording_id','location_group','recordist']].copy();manifest['partition']='test';manifest.loc[tr,'partition']='train';manifest['validation_fold']=-1
    for f,(a,b) in enumerate(folds):
        assert set(y[tr[a]])==set(range(len(classes))), f'Inner training fold {f} lacks a class'
        assert set(d.iloc[tr[a]].location_group).isdisjoint(d.iloc[tr[b]].location_group)
        manifest.loc[tr[b],'validation_fold']=f
    manifest.to_csv(out/'split.csv',index=False)
    pd.DataFrame({'label':classes,'encoded':range(len(classes))}).to_csv(out/'label_encoding.csv',index=False)
    overlap=set(d.iloc[tr].recordist.dropna())&set(d.iloc[te].recordist.dropna())
    dump(out/'protocol.json',dict(created_utc=now(),seed=SEED,outer_fold=outer_fold,split_rule='First fixed-seed spatial fold covering every class in train/test and all inner training folds; labels only, no score-based choice',target=args.target,label_column='species_id' if args.target=='species' else 'model_state',features=features,classes=classes,n=len(d),n_train=len(tr),n_test=len(te),train_cells=d.iloc[tr].location_group.nunique(),test_cells=d.iloc[te].location_group.nunique(),shared_recordists=len(overlap),test_class_count=len(set(y[te])),data_sha256=sha(args.data),split_sha256=sha(out/'split.csv'),grids=GRIDS,round_cap=args.rounds,selection='Mean spatial-fold validation accuracy; ties prefer fewer rounds then candidate order. Macro-F1 reported separately.',boosting='Histogram gradient boosting, explicit staged validation, no random internal early stopping.',xgboost='Inner-fold early stopping on validation multiclass log-loss, patience20. Final primary model uses fold0 for early stopping; fit/validation counts reported.',limits=['Exploratory evaluation: existing cohort has been examined previously','Spatial cells are not independent ecological populations; recordist overlap remains','Focal-bird identification is not species richness','Regional state composition is imbalanced; use macro recall and per-state recall'],test_policy='All models and settings frozen before a single final shared test evaluation; no test-driven retuning'))
    d.head(8)[['recording_id','species_id','model_state']+features[:5]].to_csv(out/'sample_data.csv',index=False)
    for name,idx in [('sample',np.arange(min(6,len(d)))),('train',tr[:6]),('test',te[:6])]:
        frame=d.iloc[idx][['recording_id','species_id']+features[:3]].copy()
        frame[features[:3]]=frame[features[:3]].round(3)
        fig,ax=plt.subplots(figsize=(12,2.7));ax.axis('off');table=ax.table(cellText=frame.values,colLabels=frame.columns,loc='center');table.auto_set_font_size(False);table.set_fontsize(7);table.scale(1,1.5);ax.set_title(f'{name.title()} data — actual recordings');fig.savefig(out/'figures'/f'{name}_data.png',dpi=160,bbox_inches='tight');plt.close(fig)
    print(json.dumps({k:read(out/'protocol.json')[k] for k in ('n','n_train','n_test','train_cells','test_cells','shared_recordists','test_class_count')}),flush=True)

def verify(args):
    p=read(args.out/'protocol.json')
    assert sha(args.data)==p['data_sha256'],'Frozen input changed'
    assert sha(args.out/'split.csv')==p['split_sha256'],'Frozen split changed'
    assert args.target==p['target']
    return p

def estimator(name,p,rounds,k):
    if name=='NaiveBayes':return make_pipeline(SimpleImputer(strategy='median'),KBinsDiscretizer(n_bins=p['bins'],encode='onehot',strategy='quantile',quantile_method='averaged_inverted_cdf',subsample=None),MultinomialNB(alpha=p['alpha']))
    if name=='Logistic':return make_pipeline(SimpleImputer(strategy='median'),StandardScaler(),LogisticRegression(C=p['C'],max_iter=3000,random_state=SEED))
    if name=='MLP':return make_pipeline(SimpleImputer(strategy='median'),StandardScaler(),MLPClassifier(hidden_layer_sizes=(p['width'],),alpha=p['alpha'],max_iter=300,early_stopping=False,random_state=SEED))
    if name=='DecisionTree':return make_pipeline(SimpleImputer(strategy='median'),DecisionTreeClassifier(max_depth=p['depth'],min_samples_leaf=p['leaf'],random_state=SEED))
    if name=='AdaBoost':return make_pipeline(SimpleImputer(strategy='median'),AdaBoostClassifier(estimator=DecisionTreeClassifier(max_depth=p['depth'],min_samples_leaf=3,random_state=SEED),learning_rate=p['learning_rate'],n_estimators=rounds,random_state=SEED))
    if name=='GradientBoosting':return HistGradientBoostingClassifier(max_iter=rounds,max_depth=p['depth'],max_leaf_nodes=2**p['depth'],learning_rate=p['learning_rate'],min_samples_leaf=10,l2_regularization=1.,max_bins=64,early_stopping=False,random_state=SEED)
    if name=='XGBoost':
        from xgboost import XGBClassifier
        return XGBClassifier(n_estimators=rounds,max_depth=p['depth'],learning_rate=p['learning_rate'],reg_lambda=p['reg_lambda'],objective='multi:softprob',num_class=k,tree_method='hist',max_bin=64,n_jobs=2,random_state=SEED,eval_metric=['merror','mlogloss'],early_stopping_rounds=20)
    raise ValueError(name)

def tune(args):
    protocol=verify(args);d,features,classes,y=load(args);k=len(classes)
    manifest=pd.read_csv(args.out/'split.csv',dtype={'recording_id':str});assert manifest.recording_id.tolist()==d.recording_id.tolist()
    train=np.flatnonzero(manifest.partition.eq('train'));X=d[features].to_numpy(dtype=float)
    cap=protocol['round_cap']
    for name in args.models:
        if name not in protocol['grids']:
            # Extension declaration is saved before its first fit and before any test evaluation.
            extension=args.out/f'extension_protocol_{name}.json'
            if not extension.exists():dump(extension,dict(created_utc=now(),model=name,grid=GRIDS[name],selection=protocol['selection'],reason='Feature-based neural-network extension on exactly the same spatial split; no internal random validation split'))
            protocol['grids'][name]=read(extension)['grid']
        chosen_path=args.out/f'selected_{name}.json'
        if chosen_path.exists() and (args.out/'models'/f'{name}.joblib').exists():print(name,'already selected and fitted',flush=True);continue
        all_rows=[];curve_rows=[]
        for c,p in enumerate(ParameterGrid(protocol['grids'][name])):
            for f in range(3):
                path=args.out/'checkpoints'/f'{name}_{c}_{f}.json'
                if path.exists():result=read(path)
                else:
                    a=train[manifest.iloc[train].validation_fold.to_numpy()!=f];b=train[manifest.iloc[train].validation_fold.to_numpy()==f]
                    model=estimator(name,p,cap,k);started=time.perf_counter()
                    with warnings.catch_warnings(record=True) as caught:
                        warnings.simplefilter('always')
                        if name=='XGBoost':model.fit(X[a],y[a],eval_set=[(X[b],y[b])],verbose=False)
                        else:model.fit(X[a],y[a])
                    curves=[]
                    if name in ('GradientBoosting','AdaBoost'):
                        if name=='AdaBoost':stages=model[-1].staged_predict_proba(model[0].transform(X[b]))
                        else:stages=model.staged_predict_proba(X[b])
                        for r,proba in enumerate(stages,1):
                            pred=proba.argmax(axis=1)
                            curves.append(dict(rounds=r,accuracy=accuracy_score(y[b],pred),log_loss=log_loss(y[b],proba,labels=np.arange(k))))
                    elif name=='XGBoost':
                        ev=model.evals_result()['validation_0']
                        curves=[dict(rounds=r+1,accuracy=1-float(error),log_loss=float(loss)) for r,(error,loss) in enumerate(zip(ev['merror'],ev['mlogloss']))]
                    pred=model.predict(X[b]); rounds=int(model.best_iteration+1) if name=='XGBoost' else cap
                    result=dict(model=name,candidate=c,fold=f,parameters=p,accuracy=accuracy_score(y[b],pred),macro_f1=f1_score(y[b],pred,labels=np.arange(k),average='macro',zero_division=0),rounds=rounds,seconds=time.perf_counter()-started,warnings=sorted(set(str(w.message) for w in caught)),curves=curves)
                    dump(path,result);print(name,'candidate',c+1,'fold',f+1,'accuracy',round(result['accuracy'],4),'seconds',round(result['seconds'],1),flush=True)
                all_rows.append({key:value for key,value in result.items() if key not in ('curves','warnings')})
                curve_rows.extend(dict(model=name,candidate=c,fold=f,**r) for r in result['curves'])
        pd.DataFrame(all_rows).to_csv(args.out/f'{name}_validation.csv',index=False)
        curves=pd.DataFrame(curve_rows)
        if len(curves):curves.to_csv(args.out/f'{name}_validation_curves.csv',index=False)
        if name in ('GradientBoosting','AdaBoost'):
            scores=curves.groupby(['candidate','rounds'],as_index=False).accuracy.mean()
            # AdaBoost can stop before cap; only compare rounds available in every fold.
            support=curves.groupby(['candidate','rounds']).fold.nunique()
            scores=scores[[support.loc[(r.candidate,r.rounds)]==3 for r in scores.itertuples()]]
            best=scores.sort_values(['accuracy','rounds','candidate'],ascending=[False,True,True]).iloc[0]
            candidate=int(best.candidate); rounds=int(best['rounds']);score=float(best.accuracy)
        else:
            scores=pd.DataFrame(all_rows).groupby('candidate',as_index=False).accuracy.mean().sort_values(['accuracy','candidate'],ascending=[False,True])
            best=scores.iloc[0];candidate=int(best.candidate);score=float(best.accuracy);rounds=cap
        params=list(ParameterGrid(protocol['grids'][name]))[candidate]
        selected=dict(model=name,parameters=params,rounds=rounds,validation_accuracy=score,selection_utc=now(),data_sha256=protocol['data_sha256'],split_sha256=protocol['split_sha256'])
        model=estimator(name,params,rounds,k)
        if name=='XGBoost':
            a=train[manifest.iloc[train].validation_fold.to_numpy()!=0];b=train[manifest.iloc[train].validation_fold.to_numpy()==0]
            model.fit(X[a],y[a],eval_set=[(X[b],y[b])],verbose=False)
            selected.update(fit_rows=len(a),early_stopping_rows=len(b),rounds=int(model.best_iteration+1))
        else:
            model.fit(X[train],y[train]);selected.update(fit_rows=len(train),early_stopping_rows=0)
        joblib.dump(model,args.out/'models'/f'{name}.joblib');dump(chosen_path,selected)
        dump(args.out/f'runtime_{name}.json',dict(python=sys.version,code_sha256=sha(Path(__file__)),versions={package:importlib.metadata.version(package) for package in ('numpy','pandas','scikit-learn','joblib','matplotlib')},xgboost_version=__import__('xgboost').__version__ if name=='XGBoost' else None))
        if len(curves):
            fig,ax=plt.subplots(figsize=(9,5))
            for c,g in curves.groupby('candidate'):
                s=g.groupby('rounds').agg(accuracy=('accuracy','mean'),folds=('fold','nunique'));s=s[s.folds.eq(3)];ax.plot(s.index,1-s.accuracy,label=str(list(ParameterGrid(protocol['grids'][name]))[int(c)]))
            ax.set(xlabel='Boosting rounds',ylabel='Mean validation error',title=name+' — spatial validation only');ax.legend(fontsize=6);fig.tight_layout();fig.savefig(args.out/'figures'/f'{name}_validation_error.png',dpi=170);plt.close(fig)
            if name=='XGBoost':
                fig,axes=plt.subplots(1,2,figsize=(12,4))
                for c,g in curves.groupby('candidate'):
                    s=g.groupby('rounds').agg(accuracy=('accuracy','mean'),folds=('fold','nunique'));s=s[s.folds.eq(3)]
                    axes[0].plot(s.index,s.accuracy,label=f'Setting {int(c)+1}')
                stop_curve=curves[curves.candidate.eq(candidate)&curves.fold.eq(0)]
                axes[1].plot(stop_curve['rounds'],stop_curve.log_loss)
                axes[1].axvline(selected['rounds'],linestyle='--',label=f"Selected round {selected['rounds']}")
                axes[0].set(xlabel='Boosting rounds',ylabel='Validation accuracy',title='Settings compared within training data')
                axes[1].set(xlabel='Boosting rounds',ylabel='Validation log-loss',title='Final early-stopping fold');axes[1].legend(fontsize=7);axes[0].legend(fontsize=6,ncol=2)
                fig.tight_layout();fig.savefig(args.out/'figures'/'XGBoost_validation_accuracy_loss.png',dpi=170);plt.close(fig)
        print('FROZEN',name,json.dumps(selected),flush=True)

def evaluate(args):
    protocol=verify(args)
    if (args.out/'final_comparison.csv').exists(): print('Final comparison already exists; no test reevaluation.');return
    selections={name:read(args.out/f'selected_{name}.json') for name in MODELS}
    models={name:joblib.load(args.out/'models'/f'{name}.joblib') for name in MODELS}
    for name,s in selections.items():assert s['data_sha256']==protocol['data_sha256'] and s['split_sha256']==protocol['split_sha256']
    # Exclusive marker prevents an accidental second test evaluation.
    with (args.out/'test_evaluation_log.json').open('x',encoding='utf-8') as stream:
        json.dump(dict(started_utc=now(),selections=selections,model_hashes={n:sha(args.out/'models'/f'{n}.joblib') for n in MODELS}),stream,indent=2)
    d,features,classes,y=load(args);m=pd.read_csv(args.out/'split.csv');test=np.flatnonzero(m.partition.eq('test'));train=np.flatnonzero(m.partition.eq('train'));X=d[features].to_numpy(dtype=float);k=len(classes)
    truth=y[test];groups=d.iloc[test].location_group.to_numpy();unique=np.unique(groups);group_rows=[np.flatnonzero(groups==v) for v in unique]
    rng=np.random.default_rng(SEED);boot=[np.concatenate([group_rows[i] for i in rng.integers(0,len(unique),len(unique))]) for _ in range(1000)]
    rows=[];predictions=[];recalls=[];guesses={}
    for name in MODELS+['TrainingMajority']:
        if name=='TrainingMajority':pred=np.repeat(np.bincount(y[train],minlength=k).argmax(),len(test))
        else:pred=models[name].predict(X[test]).astype(int)
        guesses[name]=pred
        ci=np.quantile([np.mean(pred[b]==truth[b]) for b in boot],[.025,.975])
        rows.append(dict(model=name,n_test=len(test),accuracy=accuracy_score(truth,pred),accuracy_ci_low=ci[0],accuracy_ci_high=ci[1],macro_f1=f1_score(truth,pred,labels=np.arange(k),average='macro',zero_division=0),macro_recall=recall_score(truth,pred,labels=np.arange(k),average='macro',zero_division=0),fit_rows=selections[name]['fit_rows'] if name in selections else len(train)))
        cm=confusion_matrix(truth,pred,labels=np.arange(k));pd.DataFrame(cm,index=classes,columns=classes).to_csv(args.out/f'confusion_{name}.csv')
        fig,ax=plt.subplots(figsize=(12,10) if k>10 else (6,5));im=ax.imshow(cm/np.maximum(cm.sum(axis=1,keepdims=True),1),vmin=0,vmax=1,cmap='Greens');ax.set(xlabel='Predicted label',ylabel='Actual label',title=name+' — held-out test');ax.set_xticks(range(k),classes,rotation=90,fontsize=4 if k>10 else 9);ax.set_yticks(range(k),classes,fontsize=4 if k>10 else 9);fig.colorbar(im,ax=ax,label='Fraction within actual class');fig.tight_layout();fig.savefig(args.out/'figures'/f'confusion_{name}.png',dpi=180);plt.close(fig)
        for i,c in enumerate(classes):recalls.append(dict(model=name,label=c,test_support=int(cm[i].sum()),recall=float(cm[i,i]/cm[i].sum()) if cm[i].sum() else None))
        predictions.extend(dict(model=name,recording_id=rid,actual=classes[a],predicted=classes[p]) for rid,a,p in zip(d.iloc[test].recording_id,truth,pred))
    comparison=pd.DataFrame(rows).sort_values('accuracy',ascending=False)
    fig,ax=plt.subplots(figsize=(9,5));plot=comparison.iloc[::-1];ax.barh(plot.model,plot.accuracy,color='#23624c');ax.errorbar(plot.accuracy,plot.model,xerr=np.vstack([plot.accuracy-plot.accuracy_ci_low,plot.accuracy_ci_high-plot.accuracy]),fmt='none',ecolor='#b98036',capsize=3);ax.set(xlabel='Held-out accuracy (descriptive spatial-bootstrap intervals)',title=f'{args.target.title()} task — fixed models, shared test set',xlim=(0,1));fig.tight_layout();fig.savefig(args.out/'figures'/'final_comparison.png',dpi=170);plt.close(fig)
    paired=[]
    for a,b in itertools.combinations(MODELS,2):
        diff=(guesses[a]==truth).astype(float)-(guesses[b]==truth).astype(float)
        lo,hi=np.quantile([diff[idx].mean() for idx in boot],[.025,.975]);paired.append(dict(model_a=a,model_b=b,accuracy_difference=diff.mean(),ci_low=lo,ci_high=hi))
    pd.DataFrame(paired).to_csv(args.out/'paired_accuracy_differences.csv',index=False)
    pd.DataFrame(predictions).to_csv(args.out/'test_predictions.csv',index=False);pd.DataFrame(recalls).to_csv(args.out/'per_class_recall.csv',index=False)
    importance=pd.DataFrame({'feature':features,'gain_importance':models['XGBoost'].feature_importances_}).sort_values('gain_importance',ascending=False);importance.to_csv(args.out/'xgboost_feature_importance.csv',index=False)
    fig,ax=plt.subplots(figsize=(9,6));top=importance.head(15).iloc[::-1];ax.barh(top.feature,top.gain_importance,color='#23624c');ax.set(xlabel='Normalized split gain (not causal importance)',title='XGBoost: acoustic feature importance');fig.tight_layout();fig.savefig(args.out/'figures'/'xgboost_feature_importance.png',dpi=170);plt.close(fig)
    comparison.to_csv(args.out/'final_comparison.csv',index=False);print(comparison.to_string(index=False),flush=True)

if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('command',choices=['prepare','tune','evaluate']);ap.add_argument('--root',type=Path,required=True);ap.add_argument('--data',type=Path,required=True);ap.add_argument('--out',type=Path,required=True);ap.add_argument('--target',choices=['species','regional'],default='species');ap.add_argument('--rounds',type=int,default=150);ap.add_argument('--models',nargs='+',choices=MODELS,default=MODELS);ap.add_argument('--package-dir',type=Path)
    args=ap.parse_args()
    if args.package_dir:sys.path.insert(0,str(args.package_dir.resolve()))
    {'prepare':prepare,'tune':tune,'evaluate':evaluate}[args.command](args)
