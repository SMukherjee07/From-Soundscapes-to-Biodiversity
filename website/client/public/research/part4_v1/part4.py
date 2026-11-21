"""Part 4: development selection, immutable freeze, then legacy-test reporting.
Run from repository root: python research/src/supervised/part4.py select
Then: python research/src/supervised/part4.py evaluate
Existing results are reused. For independent reruns use --output work/part4-rerun.
"""
from pathlib import Path
import argparse, hashlib, json, sys, platform
from datetime import datetime, timezone
import numpy as np
import pandas as pd
import sklearn
from sklearn.base import clone
from sklearn.pipeline import make_pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler, KBinsDiscretizer
from sklearn.linear_model import LinearRegression, LogisticRegression
from sklearn.ensemble import AdaBoostClassifier
from sklearn.tree import DecisionTreeClassifier
from sklearn.naive_bayes import MultinomialNB
from sklearn.dummy import DummyClassifier, DummyRegressor
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.metrics import accuracy_score, balanced_accuracy_score, f1_score, confusion_matrix, mean_squared_error, mean_absolute_error, r2_score, brier_score_loss
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

ROOT=next(p for p in Path(__file__).resolve().parents if (p/'data/processed/supervised/v1').exists())
ART=ROOT/'data/processed/supervised/v1/assignment_artifacts_20261030T020845905141Z'
SPLIT=ROOT/'data/processed/supervised/v1/splits/group_stratified_20261030T012037371263Z/primary_split_manifest.csv'
DEFAULT=ROOT/'data/processed/supervised/part4_v1'
FEATURES=json.loads((ART/'artifact_manifest.json').read_text())['feature_allowlist']
LINEAR=['temporal_entropy_mean','rms_mean_mean','rms_std_mean','zcr_mean_mean','zcr_std_mean']
TARGET='spectral_centroid_mean_mean'
SEED=5612
plt.rcParams.update({'font.size':11,'axes.spines.top':False,'axes.spines.right':False,'figure.facecolor':'#f7f4e9','axes.facecolor':'#f7f4e9','axes.labelcolor':'#193c32','text.color':'#193c32','savefig.facecolor':'#f7f4e9'})
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def dump(p,d): p.write_text(json.dumps(d,indent=2,default=lambda x:x.item() if hasattr(x,'item') else str(x)),encoding='utf-8')
def read(p): return json.loads(p.read_text(encoding='utf-8'))
def frame(name): return pd.read_csv(ART/name,dtype={'recording_id':str})
def save(out,name):
    plt.tight_layout();plt.savefig(out/(name+'.png'),dpi=170,bbox_inches='tight');plt.close()
def logistic(c): return make_pipeline(SimpleImputer(strategy='median'),StandardScaler(),LogisticRegression(C=c,max_iter=5000,random_state=SEED))
def nb(): return make_pipeline(SimpleImputer(strategy='median'),KBinsDiscretizer(n_bins=5,encode='onehot',strategy='quantile',quantile_method='averaged_inverted_cdf',subsample=None),MultinomialNB(alpha=1,fit_prior=True))
def ada(n,lr): return make_pipeline(SimpleImputer(strategy='median'),AdaBoostClassifier(estimator=DecisionTreeClassifier(max_depth=1,random_state=SEED),n_estimators=n,learning_rate=lr,random_state=SEED))
def lin(): return make_pipeline(SimpleImputer(strategy='median'),StandardScaler(),LinearRegression())
def select(out=DEFAULT):
    out=Path(out);out.mkdir(parents=True,exist_ok=True)
    if (out/'frozen_protocol.json').exists(): print('Retained existing freeze.');return
    d=frame('development_train.csv');y=d.model_state;binary=y.eq('TX').astype(int)
    assert len(d)==184 and d.recording_id.is_unique
    folds=list(StratifiedGroupKFold(5,shuffle=True,random_state=SEED).split(d,y,d.location_group))
    manifest=d[['recording_id','location_group','model_state']].copy();manifest['validation_fold']=-1
    rows=[]; curves=[]; linear_cv=[]
    for f,(tr,va) in enumerate(folds):
        assert set(d.iloc[tr].location_group).isdisjoint(d.iloc[va].location_group)
        assert binary.iloc[tr].nunique()==2 and binary.iloc[va].nunique()==2
        manifest.loc[va,'validation_fold']=f
        for c in [.01,.1,1,10]:
            m=logistic(c).fit(d.iloc[tr][FEATURES],binary.iloc[tr]);p=m.predict(d.iloc[va][FEATURES])
            rows.append(dict(model='Logistic',parameter=c,fold=f,macro_f1=f1_score(binary.iloc[va],p,average='macro'),accuracy=accuracy_score(binary.iloc[va],p)))
        m=nb().fit(d.iloc[tr][FEATURES],binary.iloc[tr]);p=m.predict(d.iloc[va][FEATURES])
        rows.append(dict(model='Binary NB',parameter=1.,fold=f,macro_f1=f1_score(binary.iloc[va],p,average='macro'),accuracy=accuracy_score(binary.iloc[va],p)))
        for lr in [.05,.2,.5,1.]:
            m=ada(200,lr).fit(d.iloc[tr][FEATURES],y.iloc[tr]);z=m[0].transform(d.iloc[va][FEATURES])
            preds=list(m[-1].staged_predict(z))
            for n in range(1,201):
                p=preds[min(n,len(preds))-1]
                curves.append(dict(fold=f,learning_rate=lr,rounds=n,accuracy=accuracy_score(y.iloc[va],p),macro_f1=f1_score(y.iloc[va],p,average='macro'),actual_rounds=min(n,len(preds))))
        for name,m in [('Linear',lin()),('Training-mean baseline',DummyRegressor())]:
            m.fit(d.iloc[tr][LINEAR],d.iloc[tr][TARGET]);p=m.predict(d.iloc[va][LINEAR])
            linear_cv.append(dict(model=name,fold=f,rmse_hz=np.sqrt(mean_squared_error(d.iloc[va][TARGET],p)),r2=r2_score(d.iloc[va][TARGET],p)))
        print('Completed development fold',f+1,flush=True)
    cv=pd.DataFrame(rows);curve=pd.DataFrame(curves)
    cv.to_csv(out/'classification_validation.csv',index=False);curve.to_csv(out/'adaboost_validation_rounds.csv',index=False)
    pd.DataFrame(linear_cv).to_csv(out/'linear_validation.csv',index=False);manifest.to_csv(out/'development_folds.csv',index=False)
    chosen_c=float(cv[cv.model.eq('Logistic')].groupby('parameter').macro_f1.mean().sort_values(ascending=False,kind='stable').index[0])
    candidates=curve[curve.rounds.isin([10,25,50,100,200])].groupby(['learning_rate','rounds'],as_index=False).agg(mean_macro_f1=('macro_f1','mean'),mean_accuracy=('accuracy','mean'))
    candidates=candidates.sort_values(['mean_macro_f1','rounds','learning_rate'],ascending=[False,True,True]);candidates.to_csv(out/'adaboost_selection.csv',index=False);best=candidates.iloc[0]
    inputs=[ART/'development_train.csv',ART/'heldout_test.csv',ART/'artifact_manifest.json',SPLIT,Path(__file__)]
    dump(out/'frozen_protocol.json',dict(frozen_utc=datetime.now(timezone.utc).isoformat(),status='Post-test exploratory extension; 52-row legacy test inspected in Part 3 on 2026-11-01',seed=SEED,features=FEATURES,linear_features=LINEAR,numeric_target=TARGET,binary_target='is_texas = 1 if model_state == TX else 0; CA/AZ = 0',binary_rationale='Fixed geographic contrast, motivated by regional discrimination; not selected by new test scores',linear_rationale='Predict spectral center of mass from temporal amplitude and zero-crossing measurements; no spectral predictors or deterministic target constituents',selection='Mean five-fold development macro-F1; AdaBoost ties prefer fewer rounds then smaller learning rate; logistic ties prefer smaller C',threshold=.5,logistic_C=chosen_c,ada_rounds=int(best['rounds']),ada_learning_rate=float(best.learning_rate),nb='Fixed Part 3 five quantile bins, alpha=1, empirical prior; refit to binary labels',linear='Five prespecified temporal features; OLS with intercept; no target transform or clipping',versions=dict(python=platform.python_version(),sklearn=sklearn.__version__,numpy=np.__version__,pandas=pd.__version__),inputs={str(p.relative_to(ROOT)):sha(p) for p in inputs},limitations=['Exact-coordinate separation does not exclude nearby-site, recordist or species dependence','Validation used for selection is optimistic; fold SD is not a confidence interval','No new prospective test claims; do not retune after this evaluation','Regional classification and spectral prediction are not species richness estimates']))
    print('Frozen selections:',chosen_c,int(best['rounds']),float(best.learning_rate))
    fig,ax=plt.subplots(figsize=(9,5))
    for lr,g in curve.groupby('learning_rate'):
        s=g.groupby('rounds').accuracy.agg(['mean','std']);ax.plot(s.index,s['mean'],label=f'learning rate {lr:g}');ax.fill_between(s.index,s['mean']-s['std'],s['mean']+s['std'],alpha=.07)
    ax.set(xlabel='Maximum boosting rounds',ylabel='Mean grouped validation accuracy',title='Development only: more rounds need not help',ylim=(0,1));ax.legend(ncol=2);save(out,'validation_rounds')

def evaluate(out=DEFAULT):
    out=Path(out);protocol=read(out/'frozen_protocol.json')
    for p,h in protocol['inputs'].items(): assert sha(ROOT/p)==h,'Frozen input changed: '+p
    if (out/'results.json').exists(): print((out/'results.json').read_text());return
    if (out/'evaluation_started.json').exists(): raise RuntimeError('Interrupted evaluation: inspect existing artifacts, then use a new output directory.')
    d=frame('development_train.csv');t=frame('heldout_test.csv');split=pd.read_csv(SPLIT,dtype={'recording_id':str}).set_index('recording_id')
    for df,part,n in [(d,'development',184),(t,'test',52)]:
        assert len(df)==n and df.recording_id.is_unique
        assert set(df.recording_id)==set(split.index[split.partition.eq(part)])
        assert (split.loc[df.recording_id,'model_state'].to_numpy()==df.model_state.to_numpy()).all()
        assert (split.loc[df.recording_id,'location_group'].to_numpy()==df.location_group.to_numpy()).all()
    assert set(d.location_group).isdisjoint(t.location_group) and set(d.recording_id).isdisjoint(t.recording_id)
    assert np.isfinite(d[FEATURES]).all().all() and np.isfinite(t[FEATURES]).all().all()
    dump(out/'evaluation_started.json',dict(utc=datetime.now(timezone.utc).isoformat(),freeze_sha256=sha(out/'frozen_protocol.json')))
    results={};predictions=[];reg=[];group_rows=[];models={}
    configs=[('Logistic',logistic(protocol['logistic_C']),True),('Binary NB',nb(),True),('Binary prior',DummyClassifier(strategy='prior'),True),('AdaBoost',ada(protocol['ada_rounds'],protocol['ada_learning_rate']),False)]
    for name,m,binary in configs:
        yt=t.model_state.eq('TX').astype(int) if binary else t.model_state
        yd=d.model_state.eq('TX').astype(int) if binary else d.model_state
        m.fit(d[FEATURES],yd);p=m.predict(t[FEATURES]);labels=[0,1] if binary else ['CA','AZ','TX'];cm=confusion_matrix(yt,p,labels=labels)
        results[name]=dict(accuracy=accuracy_score(yt,p),correct=int((yt==p).sum()),macro_f1=f1_score(yt,p,average='macro'),balanced_accuracy=balanced_accuracy_score(yt,p),confusion=cm.tolist(),labels=labels)
        prob=m.predict_proba(t[FEATURES]);models[name]=m
        if binary: results[name]['brier']=brier_score_loss(yt,prob[:,list(m.classes_).index(1)])
        for i in range(len(t)): predictions.append(dict(model=name,recording_id=t.iloc[i].recording_id,location_group=t.iloc[i].location_group,state=t.iloc[i].model_state,actual=yt.iloc[i],predicted=p[i],correct=int(yt.iloc[i]==p[i])))
        for state in ['CA','AZ','TX']:
            ix=t.model_state.eq(state);group_rows.append(dict(model=name,state=state,n=int(ix.sum()),accuracy=accuracy_score(yt[ix],p[ix])))
        fig,ax=plt.subplots(figsize=(5,4));ax.imshow(cm,cmap='Greens',vmin=0)
        for i in range(len(labels)):
            for j in range(len(labels)): ax.text(j,i,str(cm[i,j]),ha='center',va='center',color='white' if cm[i,j]>cm.max()/2 else '#183e30',fontsize=17)
        names=['CA/AZ','TX'] if binary else labels
        ax.set(xticks=range(len(labels)),xticklabels=names,yticks=range(len(labels)),yticklabels=names,xlabel='Predicted',ylabel='Actual',title=f'{name}: {int((yt==p).sum())}/52 correct');save(out,name.lower().replace(' ','_')+'_confusion')
    for name,m in [('Linear',lin()),('Training-mean baseline',DummyRegressor())]:
        m.fit(d[LINEAR],d[TARGET]);p=m.predict(t[LINEAR]);results[name]=dict(rmse_hz=np.sqrt(mean_squared_error(t[TARGET],p)),mae_hz=mean_absolute_error(t[TARGET],p),r2=r2_score(t[TARGET],p),negative_predictions=int((p<0).sum()))
        for i in range(len(t)): reg.append(dict(model=name,recording_id=t.iloc[i].recording_id,location_group=t.iloc[i].location_group,state=t.iloc[i].model_state,actual_hz=t.iloc[i][TARGET],predicted_hz=p[i],residual_hz=t.iloc[i][TARGET]-p[i]))
        if name=='Linear':
            coef=m[-1].coef_/m[1].scale_;pd.DataFrame(dict(feature=LINEAR,hz_per_unit=coef,hz_per_training_sd=m[-1].coef_)).to_csv(out/'linear_coefficients.csv',index=False)
            results[name]['intercept_hz']=float(m[-1].intercept_-np.dot(coef,m[1].mean_))
            fig,axs=plt.subplots(1,2,figsize=(11,4.4))
            for state,color in zip(['CA','AZ','TX'],['#236f52','#b16b27','#426a9d']):
                ix=t.model_state.eq(state);axs[0].scatter(t.loc[ix,TARGET],p[ix],label=state,c=color);axs[1].scatter(p[ix],t.loc[ix,TARGET]-p[ix],c=color)
            lo=min(t[TARGET].min(),p.min());hi=max(t[TARGET].max(),p.max());axs[0].plot([lo,hi],[lo,hi],'k--',lw=1);axs[0].legend();axs[0].set(xlabel='Actual spectral centroid (Hz)',ylabel='Predicted centroid (Hz)',title='Legacy test: acoustic reconstruction');axs[1].axhline(0,color='black',ls='--');axs[1].set(xlabel='Predicted centroid (Hz)',ylabel='Actual minus predicted (Hz)',title='Errors reveal remaining structure');save(out,'linear_predictions')
    m=models['Logistic'];pd.DataFrame(dict(feature=FEATURES,log_odds_per_training_sd=m[-1].coef_[0],odds_ratio_per_training_sd=np.exp(m[-1].coef_[0]))).to_csv(out/'logistic_coefficients.csv',index=False)
    pd.DataFrame(predictions).to_csv(out/'classification_predictions.csv',index=False);pd.DataFrame(reg).to_csv(out/'regression_predictions.csv',index=False);pd.DataFrame(group_rows).to_csv(out/'errors_by_state.csv',index=False)
    historical=pd.read_csv(ROOT/'data/processed/supervised/v1/final_holdout_v1/metrics.csv');tree=historical[historical.model.eq('Gini_depth3')].iloc[0]
    results['Historical selected tree']=dict(accuracy=float(tree.accuracy),correct=int(tree.correct),note='Saved historical result; no reselection or refit')
    results['comparisons']=dict(ada_minus_tree_percentage_points=100*(results['AdaBoost']['accuracy']-tree.accuracy),logistic_minus_nb_percentage_points=100*(results['Logistic']['accuracy']-results['Binary NB']['accuracy']))
    # Paired coordinate-group bootstrap: descriptive interval, not a cure for reused test data.
    pred=pd.DataFrame(predictions);old=pd.read_csv(ROOT/'data/processed/supervised/v1/final_holdout_v1/predictions.csv',dtype={'recording_id':str});old=old[old.model.eq('Gini_depth3')].set_index('recording_id')
    rng=np.random.default_rng(SEED);intervals={}
    for a,b in [('Logistic','Binary NB'),('AdaBoost','Historical selected tree')]:
        pa=pred[pred.model.eq(a)].set_index('recording_id').loc[t.recording_id,'correct'].to_numpy()
        pb=(old.loc[t.recording_id,'actual']==old.loc[t.recording_id,'predicted']).to_numpy() if b.startswith('Historical') else pred[pred.model.eq(b)].set_index('recording_id').loc[t.recording_id,'correct'].to_numpy()
        groups=t.location_group.unique();ixs=[np.flatnonzero(t.location_group.to_numpy()==g) for g in groups];diff=pa-pb.astype(int);draws=[]
        for _ in range(2000):
            ix=np.concatenate([ixs[j] for j in rng.integers(len(groups),size=len(groups))]);draws.append(float(diff[ix].mean()*100))
        intervals[a+' minus '+b]=dict(percentile_95_pp=np.quantile(draws,[.025,.975]).tolist(),groups=len(groups),bootstrap_draws=2000,interpretation='Descriptive paired group bootstrap, conditional on this reused cohort; not prospective confirmation')
    results['paired_intervals']=intervals
    for df,name in [(d,'development'),(t,'legacy_test'),(pd.concat([d,t]),'labeled_data')]:
        df=df.copy();df['is_texas']=df.model_state.eq('TX').astype(int);df.to_csv(out/(name+'.csv'),index=False)
        show=df[['recording_id','model_state','is_texas',TARGET,'zcr_mean_mean']].head(6).copy();show[TARGET]=show[TARGET].round(1);show['zcr_mean_mean']=show.zcr_mean_mean.round(3)
        fig,ax=plt.subplots(figsize=(11,2.7));ax.axis('off');table=ax.table(cellText=show.values,colLabels=['Recording ID','State','is_texas','Centroid (Hz)','Zero-crossing rate'],loc='center',cellLoc='center');table.auto_set_font_size(False);table.set_fontsize(11);table.scale(1,1.7);ax.set_title(name.replace('_',' ').title()+' — first six rows; full CSV linked');save(out,name+'_sample')
    dump(out/'results.json',results);print(json.dumps(results,indent=2))

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('phase',choices=['select','evaluate']);parser.add_argument('--output',type=Path,default=DEFAULT);args=parser.parse_args();globals()[args.phase](args.output)
