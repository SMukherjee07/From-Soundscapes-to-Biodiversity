"""Recompute reported metrics from saved predictions, without rerunning models."""
import argparse,json,hashlib,sys,importlib.metadata
from pathlib import Path
import numpy as np
import pandas as pd
from sklearn.metrics import accuracy_score,f1_score,recall_score,confusion_matrix
from sklearn.model_selection import ParameterGrid
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

ap=argparse.ArgumentParser();ap.add_argument('--out',type=Path,required=True);args=ap.parse_args();out=args.out
protocol=json.loads((out/'protocol.json').read_text());manifest=pd.read_csv(out/'split.csv',dtype={'recording_id':str})
train=manifest[manifest.partition.eq('train')];test=manifest[manifest.partition.eq('test')]
assert set(train.location_group).isdisjoint(test.location_group)
for f in range(3):assert set(train.loc[train.validation_fold.ne(f),'location_group']).isdisjoint(train.loc[train.validation_fold.eq(f),'location_group'])
predictions=pd.read_csv(out/'test_predictions.csv',dtype={'recording_id':str});summary=pd.read_csv(out/'final_comparison.csv');classes=protocol['classes']
log=json.loads((out/'test_evaluation_log.json').read_text())
for row in summary.itertuples():
    p=predictions[predictions.model.eq(row.model)]
    assert p.recording_id.is_unique and set(p.recording_id)==set(test.recording_id)
    assert np.isclose(row.accuracy,accuracy_score(p.actual,p.predicted))
    assert np.isclose(row.macro_f1,f1_score(p.actual,p.predicted,labels=classes,average='macro',zero_division=0))
    assert np.isclose(row.macro_recall,recall_score(p.actual,p.predicted,labels=classes,average='macro',zero_division=0))
    cm=pd.read_csv(out/f'confusion_{row.model}.csv',index_col=0)
    assert np.array_equal(cm.to_numpy(),confusion_matrix(p.actual,p.predicted,labels=classes))
    if row.model!='TrainingMajority':
        selected=json.loads((out/f'selected_{row.model}.json').read_text())
        assert selected['selection_utc']<=log['started_utc']
        assert hashlib.sha256((out/'models'/f'{row.model}.joblib').read_bytes()).hexdigest()==log['model_hashes'][row.model]
warnings=[]
for file in (out/'checkpoints').glob('*.json'):
    record=json.loads(file.read_text())
    for message in record.get('warnings',[]):warnings.append(dict(checkpoint=file.name,warning=message))
pd.DataFrame(warnings,columns=['checkpoint','warning']).to_csv(out/'training_warnings.csv',index=False)

# Render curves from saved validation predictions only. XGBoost tails can have
# fewer folds after stopping; pooled curves include only rounds with all 3 folds.
for name in ('AdaBoost','GradientBoosting','XGBoost'):
    curves=pd.read_csv(out/f'{name}_validation_curves.csv')
    fig,ax=plt.subplots(figsize=(10,5))
    for c,g in curves.groupby('candidate'):
        means=g.groupby('rounds').agg(accuracy=('accuracy','mean'),folds=('fold','nunique'));means=means[means.folds.eq(3)]
        params=list(ParameterGrid(protocol['grids'][name]))[int(c)]
        ax.plot(means.index,1-means.accuracy,label=', '.join(f'{key}={value:g}' for key,value in params.items()))
    ax.set(xlabel='Boosting rounds (one tree per class per round for multiclass GB/XGB)',ylabel='Mean validation error',title=name+' — three spatial validation folds')
    ax.legend(fontsize=7);fig.tight_layout();fig.savefig(out/'figures'/f'{name}_validation_error.png',dpi=170);plt.close(fig)
    if name=='XGBoost':
        selected=json.loads((out/'selected_XGBoost.json').read_text());candidate=list(ParameterGrid(protocol['grids'][name])).index(selected['parameters'])
        curve=curves[(curves.candidate==candidate)&curves.fold.eq(0)]
        fig,axes=plt.subplots(1,2,figsize=(12,4))
        for c,g in curves.groupby('candidate'):
            s=g.groupby('rounds').agg(accuracy=('accuracy','mean'),folds=('fold','nunique'));s=s[s.folds.eq(3)]
            axes[0].plot(s.index,s.accuracy,label=f'Setting {int(c)+1}')
        axes[0].set(xlabel='Boosting rounds',ylabel='Mean validation accuracy',title='Eight settings — shared three-fold support');axes[0].legend(fontsize=7,ncol=2)
        axes[1].plot(curve['rounds'],curve.log_loss,color='#23624c');axes[1].axvline(selected['rounds'],color='#b98036',linestyle='--',label=f"Selected round {selected['rounds']}")
        axes[1].set(xlabel='Boosting rounds',ylabel='Validation log-loss',title='Final early-stopping fold (training data only)');axes[1].legend(fontsize=8)
        fig.tight_layout();fig.savefig(out/'figures'/'XGBoost_validation_accuracy_loss.png',dpi=170);plt.close(fig)

report=dict(passed=True,checks=['training and test spatial groups disjoint','inner spatial groups disjoint','every model uses identical test recording IDs','accuracy, macro-F1 and macro-recall recomputed from saved predictions','all confusion matrices reconcile','all selections predate test evaluation','model hashes unchanged since test evaluation'],n_train=len(train),n_test=len(test),test_cells=test.location_group.nunique(),largest_test_cell=int(test.location_group.value_counts().max()),training_warning_records=len(warnings),limitations=protocol['limits'])
(out/'verification.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
versions=dict(python=sys.version,packages={p:importlib.metadata.version(p) for p in ('numpy','pandas','scikit-learn','matplotlib','joblib')},xgboost='3.2.0 (isolated work/python_packages install)')
(out/'software_versions.json').write_text(json.dumps(versions,indent=2),encoding='utf-8')
print(json.dumps(report,indent=2))
