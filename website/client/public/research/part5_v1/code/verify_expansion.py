"""Verify completed real-data expansion against the untouched source cohorts."""
import argparse, json
from pathlib import Path
import numpy as np
import pandas as pd

ap=argparse.ArgumentParser()
ap.add_argument('--root',type=Path,required=True)
ap.add_argument('--out',type=Path,required=True)
args=ap.parse_args()
out=args.out
summary=json.loads((out/'completion.json').read_text())
assert not summary['partial_run'], 'Acquisition/extraction is incomplete'
base=pd.read_csv(args.root/'data/processed/supervised/expanded_birds_v1/expanded_features.csv',dtype={'recording_id':str})
old_species=pd.read_csv(args.root/'data/processed/supervised/expanded_species_v1/expanded_features.csv',dtype={'recording_id':str})
regional=pd.read_csv(out/'expanded_features.csv',dtype={'recording_id':str})
species=pd.read_csv(out/'expanded_species_105_features.csv',dtype={'recording_id':str})
features=json.loads((args.root/'data/processed/supervised/expanded_species_v1/learning_protocol.json').read_text())['feature_columns']
assert len(features)==50
for data in (regional,species):
    assert data.recording_id.is_unique
    assert not np.isinf(data[features].to_numpy()).any()
    assert data[features].notna().sum(axis=1).ge(40).all()
    assert data.species_id.notna().all() and data.location_group.notna().all()
pd.testing.assert_frame_equal(base.set_index('recording_id')[features].sort_index(),regional.set_index('recording_id').loc[base.recording_id,features].sort_index(),check_dtype=False)
assert species.species_id.nunique()==105
support=old_species.groupby('species_id').agg(n=('recording_id','size'),cells=('location_group','nunique'))
roster=set(support.index[(support.n>=10)&(support.cells>=5)])
assert set(species.species_id)==roster
old_eligible=old_species[old_species.species_id.isin(roster)]
pd.testing.assert_frame_equal(old_eligible.set_index('recording_id')[features].sort_index(),species.set_index('recording_id').loc[old_eligible.recording_id,features].sort_index(),check_dtype=False)
new=regional[~regional.recording_id.isin(base.recording_id)]
assert new.sha256.is_unique
assert not set(new.sha256)&set(old_species.sha256.dropna())
assert summary['downloaded']==summary['new_usable']+summary['failed_extraction']+summary['duplicate_audio']
assert len(regional)==len(base)+len(new)==summary['combined_regional']
assert len(species)==summary['species_recordings_after']
result={'passed':True,'checks':['original 50-feature values preserved','unique recording identifiers','original 105-species roster retained','no infinite features; at least 40 present per recording','new exact-audio duplicates excluded','download and extraction counts reconcile'],'summary':summary}
(out/'verification.json').write_text(json.dumps(result,indent=2),encoding='utf-8')
print(json.dumps(result,indent=2))
