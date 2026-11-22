"""Retrospective error audit of saved bird-region and numeric predictions; no fitting."""
from pathlib import Path
import json,argparse
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
p=argparse.ArgumentParser();p.add_argument('--root',type=Path,default=Path.cwd());p.add_argument('--out',type=Path);p.add_argument('--blocks',type=Path);a=p.parse_args();R=a.root;O=a.out or R/'data/processed/supervised/regional_perspective_v1';O.mkdir(parents=True,exist_ok=True)
old=pd.read_csv(R/'data/processed/supervised/regression_adaboost_expansion_v1/all_classification_predictions.csv',dtype={'recording_id':str});old=old[old.task.eq('Binary')&old.scheme.eq('Locations')&old.model.eq('Fixed logistic C=0.1')].copy();old.actual=old.actual.astype(int);old.predicted=old.predicted.astype(int)
new=pd.read_csv(R/'data/processed/supervised/precision_recall_v1/predictions.csv',dtype={'recording_id':str});new=new[new.scheme.eq('Locations')&new.family.eq('Logistic')&new.objective.eq('Accuracy')]
paired=old.merge(new,on='recording_id',suffixes=('_old','_new'),validate='one_to_one');assert len(paired)==184 and paired.fold_old.eq(paired.fold_new).all() and paired.actual_old.eq(paired.actual_new).all()
paired['old_correct']=paired.actual_old.eq(paired.predicted_old);paired['new_correct']=paired.actual_new.eq(paired.predicted_new)
gains=int((~paired.old_correct&paired.new_correct).sum());losses=int((paired.old_correct&~paired.new_correct).sum())
paired.to_csv(O/'paired_predictions.csv',index=False)
meta=pd.read_csv(R/'data/processed/supervised/species_audit_v1/audit_development_data.csv',dtype={'recording_id':str});paired=paired.merge(meta[['recording_id','model_state']],on='recording_id',validate='one_to_one');regional=[]
for state,g in paired.groupby('model_state'):regional.append(dict(state=state,n=len(g),fixed_accuracy=g.old_correct.mean(),tuned_accuracy=g.new_correct.mean(),gains=int((~g.old_correct&g.new_correct).sum()),losses=int((g.old_correct&~g.new_correct).sum())))
pd.DataFrame(regional).to_csv(O/'state_errors.csv',index=False)
num=pd.read_csv(R/'data/processed/supervised/regression_adaboost_expansion_v1/numeric_predictions.csv',dtype={'recording_id':str});num=num[num.model.eq('Linear OLS')].copy();num['absolute_error_hz']=(num.actual_hz-num.predicted_hz).abs();num['relative_error_pct']=100*num.absolute_error_hz/num.actual_hz
num['range']=pd.qcut(num.actual_hz,4,labels=['Lowest quarter','Lower middle','Upper middle','Highest quarter']);ranges=[]
for name,g in num.groupby('range',observed=True):ranges.append(dict(range=str(name),n=len(g),min_hz=g.actual_hz.min(),max_hz=g.actual_hz.max(),mae_hz=g.absolute_error_hz.mean(),median_relative_error_pct=g.relative_error_pct.median()))
pd.DataFrame(ranges).to_csv(O/'numeric_error_ranges.csv',index=False);num.to_csv(O/'numeric_errors.csv',index=False)
summary={'n':184,'corrected_errors':gains,'new_errors':losses,'net_gain':gains-losses,'state_errors':regional,'numeric_error_ranges':ranges,'purpose':'Retrospective diagnostic using all saved predictions; no row exclusion, retraining, new test claim, or threshold optimization. Numeric range bins use observed targets for descriptive error analysis only.'}
(O/'summary.json').write_text(json.dumps(summary,indent=2))
fig,axes=plt.subplots(1,2,figsize=(11,4.5));x=np.arange(3)
axes[0].bar(x-.18,[100*r['fixed_accuracy'] for r in regional],.36,label='Fixed logistic');axes[0].bar(x+.18,[100*r['tuned_accuracy'] for r in regional],.36,label='Accuracy-tuned logistic');axes[0].set_xticks(x,[r['state'] for r in regional]);axes[0].set(ylabel='Correct binary decisions (%)',ylim=(0,100),title='Who benefits from the higher score?');axes[0].legend(fontsize=8)
axes[1].bar(np.arange(4),[r['mae_hz'] for r in ranges],color='#4a7860');axes[1].set_xticks(np.arange(4),[r['range'].replace(' ','\n') for r in ranges]);axes[1].set(ylabel='Mean absolute error (Hz)',title='Where linear regression is least precise')
fig.suptitle('Existing bird analyses viewed through their errors');fig.tight_layout();fig.savefig(O/'error_perspective.png',dpi=160);plt.close(fig)
text=f'The increase from 136 to 138 correct regional predictions consists of {gains} corrected errors and {losses} new errors. It is a net gain of two recordings, not a uniform improvement. The state-by-state comparison shows who gains and who loses. These are retrospective development diagnostics.'
blocks=[{'kind':'paragraph','text':text},{'kind':'figure','file':'regional_perspective_v1/error_perspective.png','caption':'Left: binary TX versus CA/AZ decisions broken down by actual state. Right: numeric prediction errors across four equally sized ranges of observed spectral centroid. All 184 development recordings are retained.'},{'kind':'table','caption':'The same recordings, before and after threshold/candidate tuning','head':['Actual state','Recordings','Fixed accuracy','Tuned accuracy','Errors corrected','New errors'],'rows':[[r['state'],str(r['n']),f"{100*r['fixed_accuracy']:.1f}%",f"{100*r['tuned_accuracy']:.1f}%",str(r['gains']),str(r['losses'])] for r in regional]},{'kind':'paragraph','text':'A high R² shows that the linear model captures much of the spread in spectral centroid. It does not mean every bird recording is predicted precisely, and it does not measure species richness. Splitting its saved errors by frequency range makes those limits visible. These ranges describe errors; they were not used to train or select the model.'},{'kind':'links','links':[{'label':'Paired decisions','href':'/research/regional_perspective_v1/paired_predictions.csv'},{'label':'Regional errors','href':'/research/regional_perspective_v1/state_errors.csv'},{'label':'Numeric error ranges','href':'/research/regional_perspective_v1/numeric_error_ranges.csv'},{'label':'Audit source','href':'/research/regional_perspective_v1/regional_perspective.py'}]}]
if a.blocks:a.blocks.write_text(json.dumps(blocks,indent=2))
print(text)
