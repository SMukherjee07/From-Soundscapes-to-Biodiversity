# Answers to the ten research questions

Evidence extension, 21 November 2026. Regional diagnostics use development data only; historical results retain their original cohorts. Study B is a seven-session, single-site pilot.

## 1. How does the acoustic character of recordings differ across California, Arizona, and Texas?

**Descriptive regional differences, limited causal interpretation.** Development median spectral centroid is 3469 Hz in Arizona, 2306 Hz in California and 2985 Hz in Texas. Median ACI is much closer: 434.0, 433.4 and 426.0, respectively. Different descriptors therefore do not tell the same regional story. These are distributions of acquired focal recordings, not representative soundscape averages for entire states.

Species, recorder, habitat and acquisition choices remain entangled with region. The 184 development recordings supply these summaries; earlier EDA used historical cohorts. New independent sites, balanced species and recorded conditions are needed to separate geographic from sampling mechanisms.

## 2. How much acoustic variation occurs among recordings of different bird species?

**Species association is supported; its size is sample-dependent.** Historical PCA analysis of 172 recordings from 56 species reported a state-adjusted species partial R² of 0.477 across nine retained components. That is a historical multivariate association, not classifier accuracy. In the new development-only subset, 45 species have repeated observations (121 recordings); descriptive between-species fractions are 0.479 for ACI and 0.641 for ADI. These unadjusted variance fractions are inflated by sparse groups and are not independent causal effect estimates.

Of 108 development species, 63 are singletons. Species-level variance and new-species identification cannot be estimated reliably for those species. The new species-held-out validation addresses transfer of regional discrimination, not accurate identification of unseen species.

## 3. Which acoustic characteristics tend to vary together?

**Strong redundancy is directly observed.** Development Spearman correlation is 0.952 between mean zero-crossing rate and spectral centroid, 0.926 between spectral centroid and rolloff, and 0.987 between the two NDSI-related summaries. The original Part 4 linear model reconstructs spectral centroid with legacy-test R² 0.934. This strong reconstruction is consistent with shared frequency information, not an independent biological relationship.

Correlation does not identify which measurement is biologically meaningful. All feature-family choices in the expanded model search occur inside inner training folds. Their instability across outer folds argues against declaring a single universally best acoustic feature set.

## 4. How do duration, recording quality, season, and time of day differ across regions?

**Sampling conditions differ and are incompletely observed.** Development median duration is 31.8 seconds in AZ, 24.4 in CA and 18.5 in TX. Quality A/B counts are AZ 14/52, CA 23/42 and TX 16/37. Spring contributes AZ 22/66, CA 24/65 and TX 25/53 recordings. Median reported hour is 9.5, 10 and 10, with five missing hours overall. These descriptions reveal unequal recording conditions and seasonal coverage.

Reported local clock times are not a common solar-time measure. Season and time are not randomized, and the data do not support attributing model errors to one condition independently. In Study B, one selected session per month also entangles month, time of day and session.

## 5. How evenly are species represented within the acquired acoustic sample?

**Strongly uneven; overlap limits controlled comparisons.** There are 108 species among 184 development recordings, including 63 singleton species. Only 28 species occur in multiple states, covering 87 recordings. Texas has 53 recordings and 53 species in development. Only four species occur in all three states, so equal-count three-state matching would yield just 12 recordings. These are sampling counts, not ecological species-richness comparisons among states.

The defensible matched analysis is limited to AZ–CA: 54 recordings, 21 shared species and equal counts per species per state. AZ–TX and CA–TX yield only 16 and 14 matched recordings; their support is reported without fitting unstable comparative CV experiments.

## 6. How does the geographic distribution of recordings shape the patterns visible in the data?

**The unit of separation materially changes the result.** The development cohort occupies 136 exact-coordinate groups. Linking any recordings sharing either a species or a coordinate produces 79 connected components; the largest contains 32 recordings. Holding out these components prevents both species and exact-location overlap. The expanded tree achieves 51.1% location-grouped OOF accuracy but 38.0% under this stricter split. These are different validation conditions, not a paired causal effect of species.

Exact coordinates do not guarantee separation from nearby sites or shared recordists. Species composition can also correlate with unmeasured habitat and recording conditions even when species names do not cross folds. No claim of geographic representativeness follows from grouped CV alone.

## 7. How consistently do acoustic characteristics distinguish different groups of recordings?

**Modest discrimination, sensitive to task and validation design.** Fixed-model repeated grouped CV gives NB mean OOF accuracy 50.7%, ranging 49.5–51.6% across three seeds. Its species-and-location-held-out mean is 48.4%, ranging 43.5–51.6%. In the separate expanded nested search, NB scores 45.1% on species-and-location-held-out folds versus a 31.0% prior baseline. These protocols answer different questions; repeated fixed settings and nested tuning should not be merged into one ranking.

The historical 52-row test remains unchanged: three-state NB 27/52, selected tree 17/52, Part 4 AdaBoost 21/52. It was previously inspected and is not fresh confirmation of the extensions. Seed ranges and fold SDs are sensitivity summaries, not confidence intervals.

## 8. Can patterns among many acoustic measurements reveal meaningful ecological or geographic structure?

**Acoustic structure exists; ecological meaning needs independent evidence.** Historical K-means and hierarchical analyses found two-cluster solutions with silhouettes 0.1402 and 0.1840; these suggest weak separation rather than sharply distinct communities. The historical density-based methods did not find a multi-cluster solution meeting the saved coverage criterion. Species association in PCA and new grouped prediction show structure in acoustic measurements, but a cluster is not automatically an ecological community.

Expanded NB and logistic searches compare all 50 features, 24 non-MFCC features and five temporal features. Selected families differ across folds. Thus a simpler representation can be useful, but we do not infer a universal ecological axis or choose a favorable representation using test scores.

## 9. How reliably can acoustic information distinguish species or other meaningful groups across regions?

**Some regional transfer; species identification remains untested.** On the balanced AZ–CA species-matched subset, fixed NB averages 54.9% accuracy against 50% for the prior; logistic averages 48.8%, the tree 52.5% and AdaBoost 49.4%. Holding species composition more nearly constant leaves only modest separation in this small contrast. In the broader cohort, some discrimination survives holding out species and locations together. This does not support the simple conclusion that all regional performance is memorized species identity.

The species-only lookup is weak because many species are unseen or sparsely represented; on matched folds it can be systematically misleading when the held-out row belongs to the other state. Its failure does not rule out species confounding. Species identification itself would require a separate adequately replicated target and evaluation design.

## 10. When does acoustic information provide useful evidence of biodiversity—and when does that evidence become uncertain?

**Biological evidence at coarse scales, unreliable minute-level estimates.** Study B now supplies a direct biological reference: 420 one-minute intervals from seven development-reserved Sapsucker Woods sessions. A fixed four-index linear model achieves pooled out-of-session RMSE 1.186 species/minute and R² 0.309, versus RMSE 1.605 for the training-mean baseline. Yet all seven within-session R² values are negative, and 53 predictions are negative counts. It captures some broad differences while failing to estimate minute-to-minute richness dependably.

There are 243 intervals with zero named species and 25 with unknown annotations. Zero named annotations do not prove absence. Nested index selection worsens linear performance (RMSE 1.527; R² −0.147); nested Poisson remains nonnegative but weak (RMSE 1.395; R² 0.044). Seven sessions at one site cannot establish cross-habitat reliability. New independently reserved sessions and sites are necessary before operational biodiversity estimation.