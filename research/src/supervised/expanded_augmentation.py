"""Original-development versus augmented training on identical new spatial holdouts."""
import os
os.environ['OPENBLAS_NUM_THREADS']='1';os.environ['OMP_NUM_THREADS']='1';os.environ['MKL_NUM_THREADS']='1'
from pathlib import Path
import json,time
import numpy as np,pandas as pd
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.metrics import accuracy_score,precision_score,recall_score,balanced_accuracy_score
from expanded_learning_curves import models,ROOT,OUT
if __name__=='__main__':
 while not (OUT/'extraction_complete.json').exists():time.sleep(5)
 new=pd.read_csv(OUT/'expanded_features.csv',dtype={'recording_id':str});old=pd.read_csv(ROOT/'data/processed/supervised/species_audit_v1/audit_development_data.csv',dtype={'recording_id':str});meta=pd.read_csv(ROOT/'data/processed/master_metadata.csv',usecols=['recording_id','latitude','longitude'],dtype={'recording_id':str});old=old.merge(meta,on='recording_id',validate='one_to_one');old['location_group']=[f'{round(a,1):.1f},{round(b,1):.1f}' for a,b in zip(old.latitude,old.longitude)]
 features=json.loads((OUT/'extraction_complete.json').read_text())['features'];assert set(old.recording_id).isdisjoint(new.recording_id)
 (OUT/'augmentation_protocol.json').write_text(json.dumps({'created_before_scores':True,'baseline':'Original development data excluding any test spatial cell','augmented':'Same original rows plus new outer-training rows','outer_folds':'Identical new-recording spatial folds used in regional learning curves','models':'Same fixed settings as regional learning curves','legacy_test_opened':False,'interpretation':'Direct new-data augmentation comparison; collection composition changes too. Matched-size learning curves separately examine volume within the new collection.'},indent=2))
 predictions=[];fits=[]
 folds=list(StratifiedGroupKFold(5,shuffle=True,random_state=5612).split(new,new.model_state,new.location_group))
 for fold,(tr,va) in enumerate(folds):
  test=new.iloc[va];base=old[~old.location_group.isin(test.location_group)];aug=pd.concat([base,new.iloc[tr]],ignore_index=True)
  for mode,train in [('Original development',base),('Original plus new',aug)]:
   assert set(train.location_group).isdisjoint(test.location_group)
   for target in ['CA','AZ','TX']:
    yy=train.model_state.eq(target).astype(int)
    for name,model in models().items():
     model.fit(train[features],yy);guess=model.predict(test[features]);fits.append(dict(fold=fold,training=mode,target=target,model=name,n_train=len(train),n_test=len(test)))
     for (_,row),g in zip(test.iterrows(),guess):predictions.append(dict(fold=fold,training=mode,target=target,model=name,recording_id=row.recording_id,location_group=row.location_group,actual=int(row.model_state==target),predicted=int(g)))
  print('Augmentation fold',fold+1,'/5 complete',flush=True)
 p=pd.DataFrame(predictions);p.to_csv(OUT/'augmentation_predictions.csv',index=False);pd.DataFrame(fits).to_csv(OUT/'augmentation_fits.csv',index=False);rows=[]
 for (mode,target,name),g in p.groupby(['training','target','model']):
  assert len(g)==len(new) and g.recording_id.is_unique
  rows.append(dict(training=mode,target=target,model=name,n=len(g),accuracy=accuracy_score(g.actual,g.predicted),precision=precision_score(g.actual,g.predicted,zero_division=0),recall=recall_score(g.actual,g.predicted),balanced_accuracy=balanced_accuracy_score(g.actual,g.predicted)))
 s=pd.DataFrame(rows);s.to_csv(OUT/'augmentation_summary.csv',index=False);print(s.to_string(index=False));(OUT/'augmentation_complete.json').write_text(json.dumps({'complete':True,'n_test':len(new)}))
