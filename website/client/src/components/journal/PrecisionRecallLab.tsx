import { useEffect, useId, useState } from 'react';
import './expanded-evidence.css';
type Result={scheme:string;family:string;objective:string;accuracy:number;balanced_accuracy:number;precision:number;recall:number;macro_f1:number;average_precision:number;matrix:number[][]};
export function PrecisionRecallLab(){
  const id=useId();const [rows,setRows]=useState<Result[]>([]);const [error,setError]=useState(false);
  const [scheme,setScheme]=useState('Locations');const [family,setFamily]=useState('Logistic');const [objective,setObjective]=useState('Macro F1');
  useEffect(()=>{const c=new AbortController();fetch('/research/precision_recall_v1/interactive.json',{signal:c.signal}).then(r=>{if(!r.ok)throw Error();return r.json();}).then(d=>setRows(d.rows)).catch(e=>{if(e.name!=='AbortError')setError(true)});return()=>c.abort()},[]);
  if(error)return <p>The comparison could not load. Download the results table below.</p>;
  const r=rows.find(r=>r.scheme===scheme&&r.family===family&&r.objective===objective);
  if(!r)return <p role="status">Loading precision and recall comparisonsâ€¦</p>;
  const pct=(v:number)=>(v*100).toFixed(1)+'%';
  return <section className="expanded-lab" aria-labelledby={id}><h3 id={id}>Which mistakes should the model reduce?</h3>
    <p>Each choice shows a completed experiment on the same 184 development recordings. Parameters and decision thresholds were chosen using only training folds. The controls compare saved results; they do not tune against the displayed outcomes.</p>
    <div className="expanded-lab__controls"><label>Model<select value={family} onChange={e=>setFamily(e.target.value)}><option>Logistic</option><option>AdaBoost</option></select></label><label>Training goal<select value={objective} onChange={e=>setObjective(e.target.value)}><option>Accuracy</option><option>Balanced recall</option><option>Macro F1</option></select></label><label>Hold out<select value={scheme} onChange={e=>setScheme(e.target.value)}><option>Locations</option><option>Species + locations</option></select></label></div>
    <div className="expanded-lab__readout" aria-live="polite"><strong>Accuracy {pct(r.accuracy)} Â· Texas precision {pct(r.precision)} Â· Texas recall {pct(r.recall)}</strong><span>Average recall across classes {pct(r.balanced_accuracy)} Â· Macro F1 {r.macro_f1.toFixed(3)} Â· Average precision {r.average_precision.toFixed(3)}</span></div>
    <p>Precision asks: of the recordings called Texas, how many were actually Texas? Recall asks: of all Texas recordings, how many did we find? Macro F1 balances precision and recall separately for each class, then averages the two scores.</p>
    <div className="expanded-lab__table"><table><caption>Actual labels in rows; predicted labels in columns</caption><thead><tr><th scope="col">Actual / predicted</th><th scope="col">CA/AZ</th><th scope="col">TX</th></tr></thead><tbody>{r.matrix.map((cells,i)=><tr key={i}><th scope="row">{i?'TX':'CA/AZ'}</th>{cells.map((v,j)=><td key={j} className={i===j?'expanded-lab__correct':''}>{v}</td>)}</tr>)}</tbody></table></div>
    <p>A more sensitive model can find more Texas recordings while making more false alarms. These repeated development experiments are exploratory; a new independent cohort is needed before choosing a model for deployment.</p>
  </section>
}
