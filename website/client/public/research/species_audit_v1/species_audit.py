"""Development-only species-confounding audit. No legacy-test file is loaded.
Usage: python research/src/supervised/species_audit.py --root .
New runs require an empty output directory; completed runs reuse results.
"""
from pathlib import Path
import argparse,json,hashlib,itertools,platform
from datetime import datetime,timezone
import numpy as np
import pandas as pd
import sklearn
from sklearn.pipeline import make_pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler,KBinsDiscretizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.linear_model import LogisticRegression
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import AdaBoostClassifier
from sklearn.dummy import DummyClassifier
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.metrics import accuracy_score,balanced_accuracy_score,f1_score
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
SEEDS=[5612,2026,104729]
STATES=['AZ','CA','TX']
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def dump(p,obj):p.write_text(json.dumps(obj,indent=2,default=lambda v:v.item() if hasattr(v,'item') else str(v)),encoding='utf-8')
def models():
    return {'Prior':DummyClassifier(strategy='prior'),
      'Multinomial NB':make_pipeline(SimpleImputer(strategy='median'),KBinsDiscretizer(n_bins=5,encode='onehot',strategy='quantile',quantile_method='averaged_inverted_cdf',subsample=None),MultinomialNB(alpha=1)),
      'Logistic C=0.1':make_pipeline(SimpleImputer(strategy='median'),StandardScaler(),LogisticRegression(C=.1,max_iter=5000,random_state=5612)),
      'Gini depth 3':make_pipeline(SimpleImputer(strategy='median'),DecisionTreeClassifier(max_depth=3,min_samples_leaf=5,random_state=42)),
      'AdaBoost 25':make_pipeline(SimpleImputer(strategy='median'),AdaBoostClassifier(estimator=DecisionTreeClassifier(max_depth=1,random_state=5612),n_estimators=25,learning_rate=1,random_state=5612))}
def joint_groups(d):
    parent=list(range(len(d)))
    def find(x):
        while parent[x]!=x:parent[x]=parent[parent[x]];x=parent[x]
        return x
    for col in ['location_group','species_id']:
        for indices in d.groupby(col).indices.values():
            for i in indices[1:]:parent[find(int(i))]=find(int(indices[0]))
    return np.array([find(i) for i in range(len(d))])
def run(root,out):
    root=Path(root).resolve();out=Path(out).resolve();out.mkdir(parents=True,exist_ok=True)
    if (out/'summary.json').exists():print((out/'summary.json').read_text());return
    if (out/'protocol.json').exists():raise RuntimeError('Partial audit exists; inspect it and select a new --output directory.')
    source=root/'data/processed/supervised/part4_v1/development.csv';meta=root/'data/processed/master_metadata.csv'
    d=pd.read_csv(source,dtype={'recording_id':str});features=[c for c in d.columns if c not in ['recording_id','model_state','location_group','partition','is_texas']]
    m=pd.read_csv(meta,dtype={'recording_id':str});cols=['recording_id','species_id','duration_seconds','quality','season','hour']
    d=d.merge(m[cols],on='recording_id',validate='one_to_one').reset_index(drop=True)
    assert len(d)==184 and len(features)==50 and d.species_id.notna().all() and d.partition.eq('development').all()
    d['species_location_component']=joint_groups(d)
    ct=pd.crosstab(d.species_id,d.model_state).reindex(columns=STATES,fill_value=0);ct.to_csv(out/'development_species_by_state.csv')
    d.to_csv(out/'audit_development_data.csv',index=False)
    support=[];matched={}
    for a,b in itertools.combinations(STATES,2):
        chunks=[];rng=np.random.default_rng(5612)
        for species,row in ct.iterrows():
            n=int(min(row[a],row[b]))
            if n:
                for state in [a,b]:
                    group=d[d.species_id.eq(species)&d.model_state.eq(state)]
                    chunks.append(group.iloc[rng.choice(len(group),size=n,replace=False)])
        x=pd.concat(chunks).reset_index(drop=True);key=a+' vs '+b;matched[key]=x
        x[['recording_id','species_id','model_state','location_group']].to_csv(out/('matched_'+a+'_'+b+'_manifest.csv'),index=False)
        support.append(dict(contrast=key,species=x.species_id.nunique(),recordings=len(x),locations=x.location_group.nunique(),status='Exploratory CV' if len(x)>=30 else 'Descriptive only: too little support for stable CV'))
    pd.DataFrame(support).to_csv(out/'matched_support.csv',index=False)
    protocol=dict(created_utc=datetime.now(timezone.utc).isoformat(),purpose='Post-test development-only diagnostic; no legacy-test access or new final model selection',seeds=SEEDS,full_folds=5,matched_folds=3,features=features,scenarios=['Location grouped, raw features','Location grouped, fold-residualized features','Joint species/location component grouped, raw features','AZ vs CA species-count-matched, location grouped'],models='Fixed historical NB/tree, fixed AdaBoost25 and C=.1 logistic, training prior; species-only empirical lookup with prior fallback',residualization='For each feature subtract training mean for that species; validation species absent from training use global training mean. Species identity is privileged metadata, not a deployment predictor. Singleton training species yield zero residuals.',matching='Development-only, balanced counts per species per state; seed5612; includes only shared species. All-three-state exact matching would leave 12 recordings and is not modeled.',limits=['Seeds reuse the same recordings; do not treat repetitions as independent samples','Settings partly informed by earlier development analysis; no unbiased nested-selection claim','Residualization removes some state signal with species effects; it does not identify a causal regional effect','Matched species can remain unbalanced within individual folds','Species-only baseline diagnoses sample composition, not acoustic performance'],inputs={str(source.relative_to(root)):sha(source),str(meta.relative_to(root)):sha(meta)},code_sha256=sha(Path(__file__)),versions=dict(python=platform.python_version(),sklearn=sklearn.__version__,pandas=pd.__version__,numpy=np.__version__))
    dump(out/'protocol.json',protocol)
    records=[];foldrows=[];manifest=[];coverage=[];skipped=[]
    scenarios=[('Location grouped',d,'location_group',False,5),('Species residualized',d,'location_group',True,5),('Unseen species + locations',d,'species_location_component',False,5),('AZ–CA species matched',matched['AZ vs CA'],'location_group',False,3)]
    for scenario,df,groupcol,residual,nfold in scenarios:
        y=df.model_state.to_numpy();X=df[features];classes=sorted(set(y))
        for seed in SEEDS:
            folds=list(StratifiedGroupKFold(nfold,shuffle=True,random_state=seed).split(X,y,df[groupcol]))
            for fold,(tr,va) in enumerate(folds):
                train=df.iloc[tr];val=df.iloc[va]
                assert set(train[groupcol]).isdisjoint(val[groupcol])
                if groupcol=='species_location_component':
                    assert set(train.species_id).isdisjoint(val.species_id)
                    assert set(train.location_group).isdisjoint(val.location_group)
                if len(set(y[tr]))!=len(classes) or len(set(y[va]))!=len(classes):
                    skipped.append(dict(scenario=scenario,seed=seed,fold=fold,reason='A class is absent from training or validation'));continue
                for i in va:manifest.append(dict(scenario=scenario,seed=seed,fold=fold,recording_id=df.iloc[i].recording_id,group=str(df.iloc[i][groupcol])))
                known=val.species_id.isin(train.species_id)
                coverage.append(dict(scenario=scenario,seed=seed,fold=fold,n=len(va),known_species_rows=int(known.sum())))
                xt=X.iloc[tr].copy();xv=X.iloc[va].copy()
                if residual:
                    means=train.groupby('species_id')[features].mean();fallback=train[features].mean()
                    def residuals(frame):
                        centers=means.reindex(frame.species_id).set_axis(frame.index).fillna(fallback)
                        return frame[features]-centers
                    xt=residuals(train);xv=residuals(val)
                specs=models()
                for name,model in specs.items():
                    model.fit(xt,y[tr]);pred=model.predict(xv)
                    foldrows.append(dict(scenario=scenario,seed=seed,fold=fold,model=name,n=len(va),accuracy=accuracy_score(y[va],pred),balanced_accuracy=balanced_accuracy_score(y[va],pred),macro_f1=f1_score(y[va],pred,labels=classes,average='macro',zero_division=0)))
                    for idx,guess in zip(va,pred):records.append(dict(scenario=scenario,seed=seed,fold=fold,model=name,recording_id=df.iloc[idx].recording_id,actual=y[idx],predicted=guess))
                prior=train.model_state.value_counts().reindex(classes,fill_value=0);lookup=pd.crosstab(train.species_id,train.model_state).reindex(columns=classes,fill_value=0)
                # Symmetric unit pseudocount avoids zeros; observed counts determine argmax.
                lookup=lookup+1
                pred=np.array([lookup.loc[s].idxmax() if s in lookup.index else prior.idxmax() for s in val.species_id])
                name='Species-only lookup'
                foldrows.append(dict(scenario=scenario,seed=seed,fold=fold,model=name,n=len(va),accuracy=accuracy_score(y[va],pred),balanced_accuracy=balanced_accuracy_score(y[va],pred),macro_f1=f1_score(y[va],pred,labels=classes,average='macro',zero_division=0)))
                for idx,guess in zip(va,pred):records.append(dict(scenario=scenario,seed=seed,fold=fold,model=name,recording_id=df.iloc[idx].recording_id,actual=y[idx],predicted=guess))
            print(scenario,'seed',seed,'complete',flush=True)
    predictions=pd.DataFrame(records);scores=pd.DataFrame(foldrows);predictions.to_csv(out/'oof_predictions.csv',index=False);scores.to_csv(out/'fold_scores.csv',index=False);pd.DataFrame(manifest).to_csv(out/'fold_manifest.csv',index=False);pd.DataFrame(coverage).to_csv(out/'species_coverage.csv',index=False)
    seedrows=[]
    for (scenario,seed,model),g in predictions.groupby(['scenario','seed','model']):
        assert g.recording_id.is_unique
        seedrows.append(dict(scenario=scenario,seed=seed,model=model,n=len(g),accuracy=accuracy_score(g.actual,g.predicted),macro_f1=f1_score(g.actual,g.predicted,average='macro'),balanced_accuracy=balanced_accuracy_score(g.actual,g.predicted)))
    ss=pd.DataFrame(seedrows);ss.to_csv(out/'seed_scores.csv',index=False)
    summary=ss.groupby(['scenario','model'],as_index=False).agg(mean_accuracy=('accuracy','mean'),min_accuracy=('accuracy','min'),max_accuracy=('accuracy','max'),mean_macro_f1=('macro_f1','mean'),mean_balanced_accuracy=('balanced_accuracy','mean'),n=('n','min'));summary.to_csv(out/'comparison.csv',index=False)
    # Development descriptors answer research questions without new test inspection.
    metadata=[]
    for state,g in d.groupby('model_state'):
        metadata.append(dict(state=state,n=len(g),species=g.species_id.nunique(),locations=g.location_group.nunique(),median_duration_seconds=g.duration_seconds.median(),q1_duration=g.duration_seconds.quantile(.25),q3_duration=g.duration_seconds.quantile(.75),missing_quality=int(g.quality.isna().sum()),missing_hour=int(g.hour.isna().sum()),median_reported_hour=g.hour.median()))
    pd.DataFrame(metadata).to_csv(out/'metadata_by_state.csv',index=False)
    for col in ['quality','season']:pd.crosstab(d.model_state,d[col].fillna('Missing')).to_csv(out/(col+'_by_state.csv'))
    corr=d[features].corr(method='spearman');pairs=[]
    for i,a in enumerate(features):
        for b in features[i+1:]:pairs.append(dict(feature_a=a,feature_b=b,spearman_r=float(corr.loc[a,b])))
    correlations=pd.DataFrame(pairs);correlations['absolute_r']=correlations.spearman_r.abs();correlations.sort_values('absolute_r',ascending=False).to_csv(out/'feature_correlations.csv',index=False)
    sizes=d.species_id.value_counts();rep=d[d.species_id.isin(sizes[sizes>=2].index)];variances=[]
    for feature in features:
        total=((rep[feature]-rep[feature].mean())**2).sum();within=((rep[feature]-rep.groupby('species_id')[feature].transform('mean'))**2).sum()
        variances.append(dict(feature=feature,repeated_species_rows=len(rep),descriptive_between_species_fraction=1-within/total if total else None))
    pd.DataFrame(variances).to_csv(out/'descriptive_species_variance.csv',index=False)
    plt.rcParams.update({'font.size':11,'figure.facecolor':'#f7f4e9','axes.facecolor':'#f7f4e9','savefig.facecolor':'#f7f4e9','axes.spines.top':False,'axes.spines.right':False})
    shared=ct[ct.gt(0).sum(axis=1)>=2];fig,ax=plt.subplots(figsize=(7,9));im=ax.imshow(shared.values,cmap='Greens',vmin=0,vmax=shared.values.max());ax.set(xticks=range(3),xticklabels=STATES,yticks=range(len(shared)),yticklabels=shared.index,title='Development species shared across states')
    for i in range(len(shared)):
        for j in range(3):ax.text(j,i,str(shared.iloc[i,j]),ha='center',va='center',color='white' if shared.iloc[i,j]>=2 else '#183e30')
    fig.tight_layout();fig.savefig(out/'species_overlap.png',dpi=170,bbox_inches='tight');plt.close(fig)
    fig,axs=plt.subplots(2,2,figsize=(13,10));order=list(models())+['Species-only lookup']
    for ax,(scenario,_,_,_,_) in zip(axs.flat,scenarios):
        g=summary[summary.scenario.eq(scenario)].set_index('model').reindex(order);means=g.mean_accuracy.to_numpy();ax.barh(order,means,color=['#879685','#34775a','#537da1','#a17e44','#856b9a','#b46d50']);ax.errorbar(means,range(len(order)),xerr=np.array([means-g.min_accuracy.to_numpy(),g.max_accuracy.to_numpy()-means]),fmt='none',ecolor='#193d2e',capsize=3);ax.set(xlim=(0,1),xlabel='OOF accuracy: mean and range across 3 seeds',title=scenario);ax.invert_yaxis()
    fig.suptitle('Development diagnostics only — targets and cohorts differ by panel');fig.tight_layout();fig.savefig(out/'audit_comparison.png',dpi=160,bbox_inches='tight');plt.close(fig)
    report=dict(n_development=len(d),species=len(ct),singleton_species=int((sizes==1).sum()),shared_species=len(shared),shared_species_rows=int(shared.values.sum()),three_state_species=int(ct.gt(0).all(axis=1).sum()),matched_three_state_rows=int(ct.min(axis=1).sum()*3),locations=d.location_group.nunique(),joint_components=d.species_location_component.nunique(),largest_component=int(d.species_location_component.value_counts().max()),matched_support=support,skipped_folds=skipped,comparison=summary.to_dict('records'),metadata=metadata,interpretation='Exploratory repeated OOF diagnostics; range across seeds is sensitivity, not a confidence interval. No new test score or final-model selection.')
    dump(out/'summary.json',report);print(json.dumps(report,indent=2))
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('--root',type=Path,default=Path.cwd());a.add_argument('--output',type=Path);args=a.parse_args();run(args.root,args.output or args.root/'data/processed/supervised/species_audit_v1')
