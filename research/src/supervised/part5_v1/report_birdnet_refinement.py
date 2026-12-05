"""Verify and report the fixed development-only representation/head search."""
from pathlib import Path
import json,hashlib
import numpy as np
import pandas as pd
from sklearn.metrics import accuracy_score,f1_score
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

def main():
    out=Path(__file__).resolve().parent;d=out/'birdnet_refinement_v1';protocol=json.loads((d/'protocol.json').read_text());selection=json.loads((d/'selection.json').read_text())
    pred=pd.read_csv(d/'validation_predictions.csv',dtype={'recording_id':str});scores=pd.read_csv(d/'validation_scores.csv');summary=pd.read_csv(d/'validation_comparison.csv');split=pd.read_csv(out/'part5_species_v2/split.csv',dtype={'recording_id':str});train=split[split.partition.eq('train')];reserved=set(split.loc[split.partition.eq('test'),'recording_id'])
    assert len(summary)==36 and len(scores)==108 and not set(pred.recording_id)&reserved
    assert set(pred.recording_id)==set(train.recording_id)
    for (candidate,fold),g in pred.groupby(['candidate','fold']):
        assert g.recording_id.is_unique and set(g.recording_id)==set(train.loc[train.validation_fold.eq(fold),'recording_id'])
        saved=scores[(scores.candidate==candidate)&(scores.fold==fold)].iloc[0]
        assert np.isclose(accuracy_score(g.actual,g.predicted),saved.accuracy)
        assert np.isclose(f1_score(g.actual,g.predicted,labels=np.arange(105),average='macro',zero_division=0),saved.macro_f1)
    for row in summary.itertuples():
        assert np.isclose(scores[scores.candidate.eq(row.candidate)].accuracy.mean(),row.mean_validation_accuracy)
    baseline=summary[summary.candidate.eq('mean3_logistic_C1')].iloc[0];assert np.isclose(baseline.mean_validation_accuracy,selection['original_mean_validation_accuracy'])
    chosen=selection['candidate'];assert chosen==summary.iloc[0].candidate
    by_family=summary.sort_values(['mean_validation_accuracy','candidate'],ascending=[False,True]).drop_duplicates(['representation','family']);by_family.to_csv(d/'best_by_representation_and_head.csv',index=False)
    matched=scores[scores.candidate.isin([chosen,'mean3_logistic_C1'])].pivot(index='fold',columns='candidate',values='accuracy');matched['difference']=matched[chosen]-matched['mean3_logistic_C1'];matched.to_csv(d/'paired_fold_comparison.csv')
    records=pd.read_csv(out/'regional_expansion_v2/expanded_species_105_features.csv',dtype={'recording_id':str});roster=protocol['classes'];annotated=pred[pred.candidate.eq(chosen)].merge(records[['recording_id','species_id','model_state']],on='recording_id',validate='one_to_one');assert annotated.species_id.tolist()==[roster[i] for i in annotated.actual]
    original_predictions=pred[pred.candidate.eq('mean3_logistic_C1')].set_index('recording_id').predicted
    annotated['baseline_predicted']=annotated.recording_id.map(original_predictions)
    per_species=[]
    for species,g in annotated.groupby('species_id'):
        selected_recall=float(g.actual.eq(g.predicted).mean());original_recall=float(g.actual.eq(g.baseline_predicted).mean())
        per_species.append(dict(species_id=species,development_recordings=len(g),recall=selected_recall,original_recall=original_recall,recall_change=selected_recall-original_recall))
    pd.DataFrame(per_species).to_csv(d/'selected_per_species_recall.csv',index=False)
    # Required cache integrity: every development recording, same encoder, no test IDs.
    files=list((d/'windows').glob('*.npz'));assert {p.stem for p in files}==set(train.recording_id)
    cosines=[];counts=[]
    for path in files:
        z=np.load(path);assert str(z['revision'])==protocol['encoder_revision'];cosines.append(float(z['baseline_cosine']));counts.append(len(z['embeddings']))
    result=dict(passed=True,candidates=36,fold_results=108,development_recordings=len(train),test_recordings_used=0,all_metrics_recomputed=True,baseline_reproduced=True,encoder_baseline_min_cosine=min(cosines),window_counts={str(n):counts.count(n) for n in sorted(set(counts))},no_new_test_accuracy=True)
    (d/'verification.json').write_text(json.dumps(result,indent=2))
    label={'mean3':'Original: mean of up to3 windows','mean_dense':'Denser windows: mean','max_dense':'Denser windows: maximum','mean_max_dense':'Denser windows: mean + maximum'}
    fig,ax=plt.subplots(figsize=(10,6));t=by_family.sort_values('mean_validation_accuracy');names=[label[r.representation]+' / '+('neural head' if r.family=='neural' else 'logistic') for r in t.itertuples()];ax.barh(names,t.mean_validation_accuracy,color=['#207c6c' if r=='neural' else '#6e8391' for r in t.family]);ax.axvline(baseline.mean_validation_accuracy,color='#ae6b24',linestyle='--',label='Original selected logistic classifier');ax.set(xlim=(0,1),xlabel='Mean spatial-fold validation accuracy (development only)',title='Audio pooling and classifier-head search');ax.legend(loc='lower right');fig.tight_layout();fig.savefig(d/'development_comparison.png',dpi=170);plt.close(fig)
    best_neural=summary[summary.family.eq('neural')].iloc[0];prefix=best_neural.candidate.rsplit('_e',1)[0];fig,axs=plt.subplots(1,2,figsize=(11,4))
    for fold in range(3):
        r=json.loads((d/'validation'/f'{prefix}_e80_fold{fold}.json').read_text());axs[0].plot(np.arange(1,81),r['training_loss'],label=f'Fold{fold+1}')
        vals=[json.loads((d/'validation'/f'{prefix}_e{e}_fold{fold}.json').read_text())['accuracy'] for e in [20,40,80]];axs[1].plot([20,40,80],vals,'o-',label=f'Fold{fold+1}')
    axs[0].set(xlabel='Training epoch',ylabel='Training cross-entropy');axs[1].set(xlabel='Predeclared epoch candidate',ylabel='Spatial validation accuracy',ylim=(0,1));axs[1].legend();fig.suptitle('Best neural configuration: training and development validation');fig.tight_layout();fig.savefig(d/'neural_learning_curves.png',dpi=170);plt.close(fig)
    best=float(selection['mean_validation_accuracy']);old=float(selection['original_mean_validation_accuracy']);gain=100*(best-old)
    text=f'''BIRDNET REFINEMENT — DEVELOPMENT RESULTS ONLY

Original spatial validation accuracy: {old:.2%}
Selected new spatial validation accuracy: {best:.2%}
Difference: {gain:+.2f} percentage points
Selected candidate: {chosen}
Selected family: {selection['family']}
Selected representation: {selection['representation']}
Training recordings:2473; prediction roster:105 species.

The fixed search covered36 candidate configurations on3 spatial development folds.
Both existing test sets were excluded. The earlier77.1% external accuracy remains
the result of the ORIGINAL model, not this newly selected model.

These are selection-conditioned development scores on recordings whose overlap
with BirdNET pretraining is unresolved. A higher score here is not evidence of
equivalent performance on new recordings. A new reserved evaluation collection
is needed to assess whether the improvement transfers.

The BirdNET encoder stayed frozen. Neural training, where used, updates only
the downstream classifier. All audio windows belonging to a recording remain
within its original spatial fold; no crop is treated as an independent example.

The selected classifier was refitted on all2473 development recordings and saved
in birdnet_refinement_v1/models. Existing models and test results are preserved.
'''
    (out/'BIRDNET-REFINEMENT-RESULTS.txt').write_text(text,encoding='utf-8');print(text)
if __name__=='__main__':main()
