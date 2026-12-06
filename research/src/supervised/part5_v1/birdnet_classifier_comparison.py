"""Small, resumable development-only comparison; never predicts on either test set."""
import os
for key in ('OMP_NUM_THREADS','OPENBLAS_NUM_THREADS','MKL_NUM_THREADS'):
    os.environ[key]='2'
import sys,time,json,warnings
from pathlib import Path
ROOT=Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT.parent/'work/python_packages'))
import numpy as np
import pandas as pd
from sklearn.ensemble import AdaBoostClassifier,HistGradientBoostingClassifier
from sklearn.tree import DecisionTreeClassifier
from sklearn.neural_network import MLPClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from sklearn.metrics import accuracy_score,f1_score
from xgboost import XGBClassifier
from birdnet_refinement import arrays,dump

DEST=ROOT/'birdnet_classifier_comparison_v1'
DEST.mkdir(exist_ok=True)
configs=[(family,n) for family in ['AdaBoost','GradientBoosting','XGBoost','MLP'] for n in [0,1]]
protocol=dict(representation='max_dense',development_rows=2473,classes=105,folds='Original three saved spatial development folds',selection='Mean fold accuracy; candidate name breaks ties',new_candidates=8,logistic_candidates_reused=3,total_compared_candidates=11,settings=dict(AdaBoost='depth 3, learning rate .3, 50 or 100 stages',GradientBoosting='depth 3, learning rate .1, 50 or 100 stages; early_stopping=False',XGBoost='depth 3, learning rate .1, lambda 10, 50 or 100 stages',MLP='StandardScaler, 128 hidden units, alpha .01 or .1, 150 maximum epochs; early_stopping=False'),limitations=['Representation previously selected on these same development folds; scores are selection-conditioned','Previous refinement searched 36 candidates, in addition to earlier experiments','BirdNET pretraining overlap remains unresolved','No new test-set evidence; external 77.1% remains unchanged'],test_evaluated=False)
if (DEST/'protocol.json').exists():
    assert json.loads((DEST/'protocol.json').read_text())==protocol
else:dump(DEST/'protocol.json',protocol)
train,base,data=arrays(['max_dense']);X=data['max_dense'];y=np.array([base['classes'].index(v) for v in train.species_id])
train[['recording_id','species_id','location_group','validation_fold']].to_csv(DEST/'development_rows.csv',index=False)
def model(family,n):
    stages=[50,100][n]
    if family=='AdaBoost':return AdaBoostClassifier(DecisionTreeClassifier(max_depth=3,random_state=5615),n_estimators=stages,learning_rate=.3,random_state=5615)
    if family=='GradientBoosting':return HistGradientBoostingClassifier(max_depth=3,learning_rate=.1,max_iter=stages,early_stopping=False,random_state=5615)
    if family=='XGBoost':return XGBClassifier(max_depth=3,learning_rate=.1,n_estimators=stages,reg_lambda=10,tree_method='hist',n_jobs=2,random_state=5615,objective='multi:softprob',num_class=105)
    return make_pipeline(StandardScaler(),MLPClassifier((128,),alpha=[.01,.1][n],max_iter=150,early_stopping=False,random_state=5615))
began=time.time()
for family,n in configs:
    for fold in range(3):
        path=DEST/f'{family}_{n}_fold{fold}.json'
        if path.exists():continue
        a=np.flatnonzero(train.validation_fold.ne(fold));b=np.flatnonzero(train.validation_fold.eq(fold))
        assert set(train.iloc[a].location_group).isdisjoint(train.iloc[b].location_group)
        assert len(np.unique(y[a]))==105
        print(f'Starting {family} setting {n+1}, fold {fold+1}',flush=True);start=time.time()
        with warnings.catch_warnings(record=True) as caught:
            warnings.simplefilter('always');m=model(family,n);m.fit(X[a],y[a]);p=m.predict(X[b])
        r=dict(candidate=f'{family}_{n}',family=family,fold=fold,accuracy=accuracy_score(y[b],p),macro_f1=f1_score(y[b],p,labels=np.arange(105),average='macro',zero_division=0),seconds=time.time()-start,warnings=[str(w.message) for w in caught],predictions=[dict(recording_id=i,actual=int(t),predicted=int(v)) for i,t,v in zip(train.iloc[b].recording_id,y[b],p)])
        dump(path,r);print(f"{family} setting {n+1}, fold {fold+1}: {r['accuracy']:.4%} ({r['seconds']:.1f}s)",flush=True)
rows=[]
for path in DEST.glob('*_fold*.json'):
    r=json.loads(path.read_text());pred=r['predictions'];fold=r['fold'];b=train[train.validation_fold.eq(fold)]
    assert [v['recording_id'] for v in pred]==b.recording_id.tolist()
    assert [v['actual'] for v in pred]==[base['classes'].index(v) for v in b.species_id]
    assert np.isclose(r['accuracy'],accuracy_score([v['actual'] for v in pred],[v['predicted'] for v in pred]))
    rows.append({k:r[k] for k in ['candidate','family','fold','accuracy','macro_f1','seconds']})
cached=pd.read_csv(ROOT/'birdnet_refinement_v1/validation_scores.csv')
for r in cached[(cached.representation=='max_dense')&(cached.family=='logistic')].itertuples():
    rows.append(dict(candidate=r.candidate,family='Logistic (cached)',fold=r.fold,accuracy=r.accuracy,macro_f1=r.macro_f1,seconds=0))
scores=pd.DataFrame(rows);assert len(scores)==33
scores.to_csv(DEST/'fold_scores.csv',index=False)
summary=scores.groupby(['family','candidate'],as_index=False).agg(mean_accuracy=('accuracy','mean'),macro_f1=('macro_f1','mean'),folds=('fold','nunique'))
assert summary.folds.eq(3).all()
summary=summary.sort_values(['mean_accuracy','candidate'],ascending=[False,True]);summary.to_csv(DEST/'all_candidates.csv',index=False)
best=summary.drop_duplicates('family');best.to_csv(DEST/'best_by_model.csv',index=False)
report='SAME CLASSIFIERS, BIRDNET EMBEDDINGS, DEVELOPMENT SPATIAL CV\n\n'+best.to_string(index=False)+'\n\n8 new configurations x 3 spatial folds; 3 cached logistic configurations.\nPreviously selected representation; not independent confirmation. No test sets evaluated.\nExternal headline remains 77.1%.\n'
(DEST/'RESULTS.txt').write_text(report,encoding='utf-8');dump(DEST/'verification.json',dict(passed=True,new_fits=24,total_candidate_fold_scores=33,development_rows=2473,test_evaluated=False,elapsed_seconds=time.time()-began))
print(report,flush=True)
