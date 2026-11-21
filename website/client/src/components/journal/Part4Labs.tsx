import { useId, useState } from 'react';
import './part4.css';

export function SigmoidLab() {
  const id = useId();
  const [score, setScore] = useState(0);
  const probability = 1 / (1 + Math.exp(-score));
  return <section className="p4-lab" aria-labelledby={id}>
    <p className="p4-eyebrow">FIELD LAB · ILLUSTRATION</p>
    <h3 id={id}>From acoustic evidence to a probability</h3>
    <p>Move the illustrative linear score z = intercept + Σ coefficient × standardized measurement. This demonstration does not change the fitted model or its fixed 0.5 threshold.</p>
    <label htmlFor={`${id}-score`}>Linear score z: <strong>{score.toFixed(1)}</strong></label>
    <input id={`${id}-score`} type="range" min="-6" max="6" step="0.1" value={score} onChange={e => setScore(Number(e.target.value))} />
    <div className="p4-meter" aria-hidden="true"><span style={{ width: `${100 * probability}%` }} /><i /></div>
    <output aria-live="polite" className="p4-readout">P(Texas) = {(100 * probability).toFixed(1)}% · {probability > .5 ? 'Texas' : 'California / Arizona'}</output>
    <p>p = 1 / (1 + e⁻ᶻ). At exactly 0.5, scikit-learn's binary prediction chooses class 0 here. A probability describes this sampled regional task; it is not the probability that a habitat is biodiverse.</p>
  </section>;
}

export function BoostLab() {
  const id = useId();
  const [error, setError] = useState(.4);
  const [rate, setRate] = useState(1);
  const alpha = rate * (Math.log((1-error)/error) + Math.log(2));
  const multiplier = Math.exp(alpha);
  return <section className="p4-lab" aria-labelledby={id}>
    <p className="p4-eyebrow">FIELD LAB · THREE-CLASS SAMME</p>
    <h3 id={id}>How a mistake changes the next stump</h3>
    <p>This illustrative round uses three classes, as in the CA/AZ/TX model. Weighted error ε is the share of current row weight misclassified, not necessarily the fraction of recordings.</p>
    <label htmlFor={`${id}-error`}>Weighted error ε: <strong>{error.toFixed(2)}</strong></label>
    <input id={`${id}-error`} type="range" min="0.05" max="0.65" step="0.01" value={error} onChange={e => setError(Number(e.target.value))} />
    <label htmlFor={`${id}-rate`}>Learning rate η: <strong>{rate.toFixed(2)}</strong></label>
    <input id={`${id}-rate`} type="range" min="0.05" max="1" step="0.05" value={rate} onChange={e => setRate(Number(e.target.value))} />
    <output aria-live="polite" className="p4-readout">Stump vote α = {alpha.toFixed(3)} · misclassified row weight × {multiplier.toFixed(2)}</output>
    <div className="p4-weight"><span>Correct row · ×1</span><b style={{ width: `${100 / multiplier}%` }} /></div>
    <div className="p4-weight"><span>Incorrect row · ×{multiplier.toFixed(2)}</span><b style={{ width: '100%' }} /></div>
    <p>α = η[ln((1−ε)/ε) + ln(3−1)]. Multiply incorrect rows by eᵅ, leave correct rows unchanged, then normalize all weights. The final class receives the greatest sum of stump votes. A stump with ε ≥ 2/3 is rejected; perfect classification stops boosting. These sliders do not retune the reported model.</p>
  </section>;
}
