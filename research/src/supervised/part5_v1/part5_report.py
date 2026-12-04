"""Build diagnostic tables and conceptual website figures from frozen outputs."""
from pathlib import Path
import json
import pandas as pd
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch

HERE=Path(__file__).resolve().parent
for name in ('part5_species_v2','part5_regional_v1'):
    out=HERE/name; p=json.loads((out/'protocol.json').read_text());m=pd.read_csv(out/'split.csv',dtype={'recording_id':str});pred=pd.read_csv(out/'test_predictions.csv',dtype={'recording_id':str})
    joined=pred.merge(m[['recording_id','location_group']],on='recording_id',validate='many_to_one');joined['correct']=joined.actual.eq(joined.predicted)
    cells=joined.groupby(['model','location_group'],as_index=False).agg(accuracy=('correct','mean'),recordings=('recording_id','size'))
    cells.to_csv(out/'per_cell_accuracy.csv',index=False)
    cells.groupby('model').agg(equal_cell_weight_accuracy=('accuracy','mean'),test_cells=('location_group','size')).to_csv(out/'cell_weighted_sensitivity.csv')
    reference=joined[joined.model.eq('Logistic')]
    reference.groupby('actual').agg(recordings=('recording_id','size'),spatial_cells=('location_group','nunique')).to_csv(out/'test_class_spatial_support.csv')
    errors=pred[pred.actual.ne(pred.predicted)].groupby(['model','actual','predicted']).size().reset_index(name='count').sort_values(['model','count'],ascending=[True,False])
    errors.groupby('model',group_keys=False).head(15).to_csv(out/'top_confusions.csv',index=False)
    settings=[]
    for file in sorted(out.glob('selected_*.json')):
        s=json.loads(file.read_text());model=s['model'];settings.append(dict(model=model,parameters=json.dumps(s['parameters']),boosting_rounds=s['rounds'] if model in ('AdaBoost','GradientBoosting','XGBoost') else None,neural_epoch_budget=300 if model=='MLP' else None,fit_rows=s['fit_rows'],early_stopping_rows=s['early_stopping_rows'],validation_accuracy=s['validation_accuracy']))
    pd.DataFrame(settings).to_csv(out/'settings_summary.csv',index=False)

dest=HERE/'part5_explainers';dest.mkdir(exist_ok=True)
def box(ax,x,y,w,h,text,color='#e4eee8',size=12):
    ax.add_patch(FancyBboxPatch((x,y),w,h,boxstyle='round,pad=0.02',facecolor=color,edgecolor='#23624c',linewidth=1.5))
    ax.text(x+w/2,y+h/2,text,ha='center',va='center',fontsize=size,color='#193c32')
def arrow(ax,x1,y1,x2,y2):ax.annotate('',xy=(x2,y2),xytext=(x1,y1),arrowprops=dict(arrowstyle='->',lw=1.8,color='#23624c'))
fig,ax=plt.subplots(figsize=(12,6));ax.set(xlim=(0,12),ylim=(0,6));ax.axis('off')
ax.text(6,5.65,'Gradient boosting: add small corrections',ha='center',fontsize=20,color='#193c32')
box(ax,.2,3.7,2.2,1,'Starting score\n'+r'$F_0$');box(ax,3.25,3.7,2.2,1,'Small tree correction\n'+r'$\eta h_1(x)$');box(ax,6.3,3.7,2.2,1,'Next correction\n'+r'$\eta h_2(x)$');box(ax,9.35,3.7,2.4,1,'Updated score\n'+r'$F_2(x)$')
ax.text(2.82,4.2,'+',ha='center',fontsize=26);ax.text(5.87,4.2,'+',ha='center',fontsize=26);ax.text(8.92,4.2,'=',ha='center',fontsize=26)
box(ax,.7,1.8,4.7,1.2,'What should the next tree learn?\nThe direction that reduces the loss:\n'+r'$-\partial\ell(y,F)/\partial F$',size=12)
box(ax,6.3,1.8,4.9,1.2,'For squared-error loss:\n'+r'$\ell=\frac{1}{2}(y-F)^2$'+'\nThe negative gradient is the residual: '+r'$y-F$',size=12)
arrow(ax,5.45,2.4,6.2,2.4)
ax.text(6,1.0,r'$\eta$'+' is the learning rate: it shrinks each correction.',ha='center',fontsize=13)
ax.text(6,.5,'For multiclass classification, corrections act on class scores, not integer species IDs.',ha='center',fontsize=11)
ax.text(6,.08,'Conceptual diagram. Performance evidence comes from the separate real-data validation curves.',ha='center',fontsize=9,color='#555555')
fig.tight_layout();fig.savefig(dest/'gradient_boosting_running_sum.png',dpi=180);plt.close(fig)

fig,ax=plt.subplots(figsize=(12,6));ax.set(xlim=(0,12),ylim=(0,6));ax.axis('off')
ax.text(6,5.65,'XGBoost balances fit and tree complexity',ha='center',fontsize=20,color='#193c32')
ax.text(6,4.7,r'$\mathrm{Objective}=\sum_i\ell(y_i,\hat{y}_i)+\sum_t\left[\gamma T_t+\frac{\lambda}{2}\sum_j w_{tj}^{2}\right]$',ha='center',fontsize=22)
box(ax,.5,2.25,3.3,1.55,'Prediction loss\n\nHow wrong are the\ntraining predictions?',size=13)
box(ax,4.35,2.25,3.3,1.55,'Leaf-count penalty\n'+r'$\gamma T$'+'\nCharges for additional leaves',size=13)
box(ax,8.2,2.25,3.3,1.55,'Leaf-weight penalty\n'+r'$\frac{\lambda}{2}\sum_j w_j^2$'+'\nDiscourages large corrections',size=13)
ax.text(6,1.4,'This run tunes depth, learning rate and lambda; gamma remains at its default of zero.',ha='center',fontsize=12)
ax.text(6,.85,'Early stopping watches a spatial validation fold and retains the best log-loss round.',ha='center',fontsize=12)
ax.text(6,.3,'Conceptual diagram. The companion figure shows the actual validation trajectory and stopping round.',ha='center',fontsize=10,color='#555555')
fig.tight_layout();fig.savefig(dest/'xgboost_regularized_objective.png',dpi=180);plt.close(fig)
print('Diagnostic tables and two conceptual figures saved; no models refitted or test predictions repeated.')
