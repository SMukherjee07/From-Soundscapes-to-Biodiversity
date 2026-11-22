"""Recheck elastic-net candidates where the initial search reported solver limits.
Only inner validation is used; no additional test or outer score is optimized.
"""
from pathlib import Path
import json,warnings,itertools,argparse,hashlib
import numpy as np
import pandas as pd
from sklearn.pipeline import make_pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.metrics import accuracy_score
def run(root):
    root=Path(root);out=root/'data/processed/supervised/regression_adaboost_expansion_v1'
    if (out/'convergence_audit.json').exists():print((out/'convergence_audit.json').read_text());return
    d=pd.read_csv(root/'data/processed/supervised/species_audit_v1/audit_development_data.csv');features=json.loads((root/'data/processed/supervised/species_audit_v1/protocol.json').read_text())['features'];y=d.model_state.eq('TX').astype(int);notes=pd.read_csv(out/'fit_warnings.csv');selected=pd.read_csv(out/'selected_settings.csv');records=[];summaries=[]
    for scheme,fold in notes[['scheme','fold']].drop_duplicates().itertuples(index=False,name=None):
        col='location_group' if scheme=='Locations' else 'species_location_component';outer=list(StratifiedGroupKFold(5,shuffle=True,random_state=5612).split(d,d.model_state,d[col]));tr,_=outer[fold];a=d.iloc[tr];target=y.iloc[tr];inner=list(StratifiedGroupKFold(3,shuffle=True,random_state=5612).split(a,a.model_state,a[col]));scores=[]
        for ratio,c,weight in itertools.product([.5,1.],[.01,.1,1,10],[None,'balanced']):
            fold_scores=[]
            for j,(it,iv) in enumerate(inner):
                m=make_pipeline(SimpleImputer(strategy='median'),StandardScaler(),LogisticRegression(solver='saga',l1_ratio=ratio,C=c,class_weight=weight,max_iter=30000,random_state=5612))
                with warnings.catch_warnings(record=True) as ws:
                    warnings.simplefilter('always');m.fit(a.iloc[it][features],target.iloc[it])
                score=accuracy_score(target.iloc[iv],m.predict(a.iloc[iv][features]));fold_scores.append(score);records.append(dict(scheme=scheme,outer_fold=fold,inner_fold=j,l1_ratio=ratio,C=c,class_weight=str(weight),accuracy=score,iterations=int(m[-1].n_iter_.max()),warning_count=len(ws)))
            scores.append(dict(l1_ratio=ratio,C=c,class_weight=str(weight),mean_accuracy=float(np.mean(fold_scores))))
        historic=selected[(selected.scheme==scheme)&(selected.fold==fold)&(selected.model=='LogisticRegression')].iloc[0];best=max(scores,key=lambda r:r['mean_accuracy']);summaries.append(dict(scheme=scheme,fold=int(fold),original_selected_inner_accuracy=float(historic.inner_accuracy),best_rechecked_elastic_accuracy=best['mean_accuracy'],higher_than_original_winner=bool(best['mean_accuracy']>historic.inner_accuracy+1e-12),best_rechecked_parameters=best))
        print('Convergence audit:',scheme,fold,flush=True)
    pd.DataFrame(records).to_csv(out/'convergence_audit_fits.csv',index=False);report=dict(purpose='Higher-iteration inner-fold numerical check; no outer-score selection',max_iter=30000,contexts=summaries,remaining_warnings=sum(r['warning_count'] for r in records),code_sha256=hashlib.sha256(Path(__file__).read_bytes()).hexdigest());(out/'convergence_audit.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--root',type=Path,default=Path.cwd());a=p.parse_args();run(a.root)
