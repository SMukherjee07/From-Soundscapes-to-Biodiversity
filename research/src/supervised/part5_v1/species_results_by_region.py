"""Describe existing species-test predictions by region; no fitting or new inference."""
from pathlib import Path
import json
import pandas as pd
from sklearn.metrics import f1_score

def main():
    base=Path(__file__).resolve().parent;out=base/'species_by_region_v1';out.mkdir(exist_ok=True)
    data=pd.read_csv(base/'regional_expansion_v2/expanded_species_105_features.csv',dtype={'recording_id':str})
    pred=pd.read_csv(base/'part5_species_v2/test_predictions.csv',dtype={'recording_id':str})
    joined=pred.merge(data[['recording_id','model_state','location_group','species_id']],on='recording_id',validate='many_to_one')
    assert len(joined)==len(pred) and joined.actual.eq(joined.species_id).all()
    rows=[]
    for (model,region),g in joined.groupby(['model','model_state']):
        assert g.recording_id.is_unique
        rows.append(dict(model=model,region=region,recordings=len(g),spatial_cells=g.location_group.nunique(),represented_species=g.actual.nunique(),accuracy=float(g.actual.eq(g.predicted).mean()),macro_f1_supported=f1_score(g.actual,g.predicted,labels=sorted(g.actual.unique()),average='macro',zero_division=0)))
    table=pd.DataFrame(rows);table.to_csv(out/'comparison.csv',index=False)
    table[table.region.isin(['CA','AZ','TX'])].pivot(index='model',columns='region',values='accuracy').to_csv(out/'state_accuracy.csv')
    table[table.model.eq('Logistic')][['region','recordings','spatial_cells','represented_species']].to_csv(out/'support.csv',index=False)
    (out/'protocol.json').write_text(json.dumps(dict(task='105-label focal-species identification, descriptive regional breakdown of original saved616-row predictions',no_new_model_fits=True,no_new_test_predictions=True,scope='Acquired CA/AZ/TX cohorts plus global supplement. Do not infer intrinsic state difficulty: species composition and support differ.',limitations=['Previously examined exploratory holdout','Small per-region species samples and unequal locations','No BirdNET or AST results here: these models were evaluated on a separate global external collection','Global supplement is an acquisition category, not one geographical region']),indent=2))
    print(table[table.model.eq('Logistic')].to_string(index=False))
if __name__=='__main__':main()
