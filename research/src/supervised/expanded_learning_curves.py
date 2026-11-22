"""Matched-test learning curves: only training-data quantity changes within each model/task."""
import os
os.environ['OPENBLAS_NUM_THREADS']='1';os.environ['OMP_NUM_THREADS']='1';os.environ['MKL_NUM_THREADS']='1'
from pathlib import Path
import json,hashlib,warnings,time
import numpy as np,pandas as pd
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.pipeline import make_pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import AdaBoostClassifier
from sklearn.tree import DecisionTreeClassifier
from sklearn.dummy import DummyClassifier
from sklearn.metrics import accuracy_score,precision_score,recall_score,f1_score,balanced_accuracy_score,confusion_matrix
ROOT=Path(__file__).resolve().parents[3];OUT=ROOT/'data/processed/supervised/expanded_birds_v1';SEEDS=[5612,2026,104729]
def models(species=False):
 return {'Logistic':make_pipeline(SimpleImputer(strategy='median'),StandardScaler(),LogisticRegression(C=1 if species else .1,max_iter=5000,random_state=5612)), 'AdaBoost':make_pipeline(SimpleImputer(strategy='median'),AdaBoostClassifier(estimator=DecisionTreeClassifier(max_depth=3 if species else 2,min_samples_leaf=3,random_state=5612),n_estimators=150 if species else 75,learning_rate=.3,random_state=5612)), 'Training majority':DummyClassifier(strategy='prior')}
def subset(tr,y,seed,size,species):
 rng=np.random.default_rng(seed);classes=sorted(set(y[tr]));buckets=[rng.permutation(tr[y[tr]==c]) for c in classes]
 if size=='All':return tr.copy()
 if species:counts=[min(int(size),len(b)) for b in buckets]
 else:
  n=min(int(size),len(tr));ideal=np.array([len(b) for b in buckets])*n/len(tr);counts=np.floor(ideal).astype(int)
  for j in np.argsort(-(ideal-counts))[:n-sum(counts)]:counts[j]+=1
 return np.concatenate([b[:k] for b,k in zip(buckets,counts)])
def run():
 while not (OUT/'extraction_complete.json').exists():time.sleep(5)
 d=pd.read_csv(OUT/'expanded_features.csv',dtype={'recording_id':str});features=json.loads((OUT/'extraction_complete.json').read_text())['features']
 support=d.groupby('species_id').agg(recordings=('recording_id','size'),locations=('location_group','nunique'))
 eligible=support.index[(support.recordings>=10)&(support.locations>=5)].tolist();assert len(eligible)>=2
 pd.DataFrame({'species_id':eligible}).to_csv(OUT/'species_model_cohort.csv',index=False)
 protocol={'created_before_scores':True,'seeds':SEEDS,'regional_training_sizes':[184,500,'All'],'species_training_per_class':[2,5,'All'],'regional_logistic':'C=.1, StandardScaler, median imputation','regional_adaboost':'75 estimators, depth2, leaf3, learning rate .3','species_logistic':'C=1, StandardScaler, median imputation','species_adaboost':'150 estimators, depth3, leaf3, learning rate .3','baseline':'Training majority separately for every training subset','threshold':'.5; no threshold or hyperparameter optimization in this quantity experiment','folds':'5 StratifiedGroupKFold shuffle seed5612, grouped by 0.1-degree spatial cell; same state-stratified folds for CA, AZ and TX; species-stratified folds for supported species cohort','feature_columns':features,'n_recordings':len(d),'n_species_supported':len(eligible),'species_support':'At least10 recordings and5 spatial cells; all qualifying original species included','statistics':'Per-seed pooled out-of-fold metrics; seed means are descriptive, repeats are not independent observations; spatial-block bootstrap for paired accuracy difference','feature_sha256':hashlib.sha256((OUT/'expanded_features.csv').read_bytes()).hexdigest()}
 (OUT/'learning_protocol.json').write_text(json.dumps(protocol,indent=2),encoding='utf-8')
 preds=[];manifest=[];fitrows=[];notices=[]
 for task in ['CA','AZ','TX','Species']:
  species=task=='Species';frame=d[d.species_id.isin(eligible)].reset_index(drop=True) if species else d
  y=frame.species_id.to_numpy() if species else frame.model_state.eq(task).astype(int).to_numpy();strata=frame.species_id if species else frame.model_state
  X=frame[features];splits=list(StratifiedGroupKFold(5,shuffle=True,random_state=5612).split(X,strata,frame.location_group));sizes=['2','5','All'] if species else ['184','500','All']
  for fold,(tr,va) in enumerate(splits):
   assert set(frame.iloc[tr].location_group).isdisjoint(frame.iloc[va].location_group)
   assert set(y[va]).issubset(set(y[tr]))
   for i in va:manifest.append(dict(task=task,fold=fold,recording_id=frame.iloc[i].recording_id,location_group=frame.iloc[i].location_group))
   allcache={}
   for seed in SEEDS:
    previous=set()
    for size in sizes:
     ti=subset(tr,y if species else strata.to_numpy(),seed,size,species);assert previous.issubset(set(ti));previous=set(ti)
     for name,model in models(species).items():
      if size=='All' and name in allcache:guess=allcache[name]
      else:
       with warnings.catch_warnings(record=True) as ws:
        warnings.simplefilter('always');model.fit(X.iloc[ti],y[ti]);guess=model.predict(X.iloc[va])
       for w in ws:notices.append(dict(task=task,fold=fold,seed=seed,size=size,model=name,message=str(w.message)))
       if size=='All':allcache[name]=guess
      fitrows.append(dict(task=task,fold=fold,seed=seed,size=size,model=name,train_n=len(ti),test_n=len(va),training_ids_sha256=hashlib.sha256(','.join(frame.iloc[ti].recording_id).encode()).hexdigest()))
      for i,g in zip(va,guess):preds.append(dict(task=task,fold=fold,seed=seed,size=size,model=name,recording_id=frame.iloc[i].recording_id,location_group=frame.iloc[i].location_group,actual=y[i],predicted=g))
   print(task,'fold',fold+1,'/5 complete',flush=True)
  pd.DataFrame(preds).to_csv(OUT/'learning_predictions.csv',index=False);pd.DataFrame(fitrows).to_csv(OUT/'learning_fits.csv',index=False)
 pd.DataFrame(manifest).to_csv(OUT/'learning_fold_manifest.csv',index=False);(OUT/'fit_warnings.json').write_text(json.dumps(notices,indent=2))
 p=pd.DataFrame(preds);summaries=[];classrows=[]
 for (task,seed,size,name),g in p.groupby(['task','seed','size','model']):
  assert g.recording_id.is_unique
  yy=g.actual.astype(str) if task=='Species' else g.actual.astype(int);pp=g.predicted.astype(str) if task=='Species' else g.predicted.astype(int)
  args={'average':'macro','labels':eligible} if task=='Species' else {'average':'binary'}
  summaries.append(dict(task=task,seed=seed,size=size,model=name,n=len(g),accuracy=accuracy_score(yy,pp),precision=precision_score(yy,pp,zero_division=0,**args),recall=recall_score(yy,pp,zero_division=0,**args),macro_f1=f1_score(yy,pp,average='macro',zero_division=0),balanced_accuracy=balanced_accuracy_score(yy,pp)))
  if task=='Species':
   for c in eligible:
    classrows.append(dict(seed=seed,size=size,model=name,species_id=c,support=int(sum(yy==c)),precision=precision_score(yy==c,pp==c,zero_division=0),recall=recall_score(yy==c,pp==c,zero_division=0)))
 s=pd.DataFrame(summaries);s.to_csv(OUT/'learning_seed_metrics.csv',index=False);pd.DataFrame(classrows).to_csv(OUT/'species_class_metrics.csv',index=False)
 metrics=['accuracy','precision','recall','macro_f1','balanced_accuracy'];mean=s.groupby(['task','size','model'])[metrics].mean().reset_index();mean.to_csv(OUT/'learning_summary.csv',index=False)
 delta=[]
 for task in ['CA','AZ','TX','Species']:
  for name in models(task=='Species'):
   g=p[(p.task==task)&(p.model==name)].copy();g['correct']=(g.actual==g.predicted).astype(float)
   table=g.groupby(['recording_id','location_group','size']).correct.mean().unstack('size');small='2' if task=='Species' else '184'
   table['delta']=table['All']-table[small];groups=table.reset_index().groupby('location_group').delta.agg(['sum','count']);rng=np.random.default_rng(5612);draw=rng.integers(0,len(groups),(2000,len(groups)));boot=groups['sum'].to_numpy()[draw].sum(1)/groups['count'].to_numpy()[draw].sum(1)
   delta.append(dict(task=task,model=name,accuracy_change=float(table.delta.mean()),lower=float(np.quantile(boot,.025)),upper=float(np.quantile(boot,.975)),n=len(table),spatial_groups=len(groups)))
 pd.DataFrame(delta).to_csv(OUT/'paired_accuracy_change.csv',index=False)
 (OUT/'learning_complete.json').write_text(json.dumps({'completed':True,'recordings':len(d),'species_classes':len(eligible),'legacy_test_opened':False,'summaries':len(mean)},indent=2));print(mean.to_string(index=False),flush=True)
if __name__=='__main__':run()
