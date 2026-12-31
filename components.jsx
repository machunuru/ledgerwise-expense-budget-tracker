import React,{useState,useRef,useEffect} from 'react'
import {categories,methods,currency} from './domain.mjs'
const icons={'Housing':'⌂','Food & groceries':'◷','Transport':'↔','Health':'＋','Utilities':'ϟ','Shopping':'▢','Education':'▤','Entertainment':'★','Other':'·'}
export function CategoryIcon({category}){return <span className={'category-icon cat-'+categories.indexOf(category)} aria-hidden="true">{icons[category]}</span>}
export function MetricCards({summary}){
  const noBudget=summary&&summary.totalBudget===0
  const spent=summary?.spent??0,previous=summary?.previous??0
  const change=summary&&previous?(spent-previous)/previous*100:null
  const metrics=[
    ['Total expenses',summary?currency(spent):'—',change===null?'No prior-month spending to compare':(change>0?'+':'')+change.toFixed(1)+'% vs previous month','↘'],
    ['Monthly budget',summary?currency(summary.totalBudget):'—','Sum of category budgets','▣'],
    ['Budget remaining',summary?(noBudget?'Not set':currency(summary.remaining)):'—',noBudget?'Set category budgets to get started':summary?.remaining<0?'Overall budget exceeded':'Budget minus total expenses','◈'],
    ['Transactions',summary?.count??'—',summary?summary.overCategories+' categories over budget':'','▤']
  ]
  return <section className="metrics" aria-label="Monthly overview">{metrics.map(([name,value,detail,icon],i)=><article className={'metric metric-'+i} key={name}><div className="metric-top"><span>{name}</span><span className="metric-icon" aria-hidden="true">{icon}</span></div><strong className={i===2&&summary?.remaining<0?'negative':''}>{value}</strong><small>{detail}</small></article>)}</section>
}
export function WeeklyChart({summary}){
  const values=summary?.weekly??[0,0,0,0,0],max=Math.max(1,...values)
  return <section className="panel chart-panel"><header className="section-head"><div><h2>Spending activity</h2><p>Expenses by week of the selected month</p></div><span className="key"><i/> Expenses</span></header>
    <div className="chart" role="img" aria-label={'Weekly expenses: '+values.map(currency).join(', ')}>
      {values.map((amount,i)=><div className="chart-col" key={i}><div className="bar-track"><span className="bar-value" title={currency(amount)}>{currency(amount)}</span><div className="bar" style={{height:(amount/max*100)+'%'}}/></div><span className="week-label">{['1–7','8–14','15–21','22–28','29–31'][i]}</span></div>)}
    </div><div className="chart-foot"><span>Day of month</span><span>{summary?currency(summary.spent):'—'} total</span></div>
  </section>
}
export function BudgetPanel({summary,onBudget,onCategory}){
  return <section className="panel budget-panel"><header className="section-head"><div><h2>Category budgets</h2><p>Compare actual spending with your limits</p></div><button className="outline" onClick={()=>onBudget('Housing')}>Set budget</button></header>
  <div className="budgets">{(summary?.byCategory??[]).map(row=>{const ratio=row.limit?row.spent/row.limit:0;return <div className="budget-row" key={row.category}><CategoryIcon category={row.category}/><div className="budget-main"><div className="budget-title"><button className="link-btn" onClick={()=>onCategory(row.category)}>{row.category}</button><button className={'budget-amount '+(row.over?'negative':'')} onClick={()=>onBudget(row.category)} title={'Edit '+row.category+' budget'}>{currency(row.spent)} / {row.limit?currency(row.limit):'No limit'}</button></div><div className="progress" aria-label={row.limit?Math.round(ratio*100)+'% used':'Budget not set'}><i className={row.over?'over':''} style={{width:Math.min(1,ratio)*100+'%'}}/></div></div></div>})}</div>
  {summary?.unbudgeted>0&&<p className="warning">{currency(summary.unbudgeted)} spent in categories without budgets.</p>}
  </section>
}
function Dialog({title,description,onClose,busy,children}){
 const ref=useRef(null);useEffect(()=>{ref.current.showModal()},[])
 return <dialog ref={ref} className="dialog" aria-label={title} onCancel={e=>{e.preventDefault();if(!busy)onClose()}}><header><div><h2>{title}</h2><p>{description}</p></div><button className="icon-button" type="button" aria-label="Close dialog" disabled={busy} onClick={onClose}>×</button></header>{children}</dialog>
}
export function ExpenseForm({item,month,onSave,onClose}){
 const now=new Date(),today=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0')
 const [form,setForm]=useState(item?{...item,amount:(item.amount/100).toFixed(2)}:{title:'',amount:'',category:categories[1],date:today.startsWith(month)?today:month+'-01',method:'UPI',notes:''})
 const [busy,setBusy]=useState(false),[error,setError]=useState('')
 const change=e=>setForm(f=>({...f,[e.target.name]:e.target.value}))
 async function submit(e){e.preventDefault();setBusy(true);setError('');try{await onSave(form)}catch(err){setError(err.message);setBusy(false)}}
 return <Dialog title={item?'Edit expense':'Add expense'} description="Record an expense in Indian rupees." onClose={onClose} busy={busy}><form onSubmit={submit}>
 <label>Description<input name="title" value={form.title} onChange={change} maxLength={100} required autoFocus placeholder="e.g. Weekly groceries"/></label>
 <div className="form-grid"><label>Amount (₹)<input name="amount" inputMode="decimal" pattern="[0-9]{1,7}([.][0-9]{1,2})?" value={form.amount} onChange={change} required placeholder="0.00"/></label><label>Date<input name="date" type="date" value={form.date} onChange={change} required/></label>
 <label>Category<select name="category" value={form.category} onChange={change}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
 <label>Payment method<select name="method" value={form.method} onChange={change}>{methods.map(m=><option key={m}>{m}</option>)}</select></label></div>
 <label>Notes<textarea name="notes" value={form.notes} onChange={change} rows={3} maxLength={500} placeholder="Optional details"/></label>
 {error&&<p className="error" role="alert">{error}</p>}<div className="dialog-actions"><button type="button" className="outline" disabled={busy} onClick={onClose}>Cancel</button><button className="primary" disabled={busy}>{busy?'Saving…':'Save expense'}</button></div>
 </form></Dialog>
}
export function BudgetForm({category,summary,month,onSave,onClose}){
 const [selected,setSelected]=useState(category)
 const amountFor=c=>{const n=summary?.byCategory.find(r=>r.category===c)?.limit;return n?(n/100).toFixed(2):''}
 const [amount,setAmount]=useState(()=>amountFor(category)),[busy,setBusy]=useState(false),[error,setError]=useState('')
 async function submit(e){e.preventDefault();setBusy(true);setError('');try{await onSave({category:selected,amount})}catch(err){setError(err.message);setBusy(false)}}
 return <Dialog title="Set category budget" description={'Monthly limit for '+month+'. Enter 0 to remove a budget.'} onClose={onClose} busy={busy}><form onSubmit={submit}>
 <label>Category<select value={selected} onChange={e=>{setSelected(e.target.value);setAmount(amountFor(e.target.value))}}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
 <label>Budget amount (₹)<input value={amount} onChange={e=>setAmount(e.target.value)} inputMode="decimal" pattern="[0-9]{1,7}([.][0-9]{1,2})?" required autoFocus placeholder="0.00"/></label>
 {error&&<p className="error" role="alert">{error}</p>}<div className="dialog-actions"><button type="button" className="outline" onClick={onClose} disabled={busy}>Cancel</button><button className="primary" disabled={busy}>{busy?'Saving…':'Save budget'}</button></div></form></Dialog>
}
export function ExpenseTable({rows,loading,onEdit,onDelete,busy}){
 return <div className="table-wrap"><table><thead><tr><th>Transaction</th><th>Category</th><th>Date</th><th>Method</th><th className="number">Amount</th><th>Actions</th></tr></thead><tbody>
 {loading?<tr><td className="empty" colSpan={6}>Loading expenses…</td></tr>:!rows.length?<tr><td className="empty" colSpan={6}>No matching expenses. Try a different filter or add a record.</td></tr>:rows.map(row=><tr key={row.id}><td><div className="transaction"><CategoryIcon category={row.category}/><div><strong>{row.title}</strong>{row.notes&&<small title={row.notes}>{row.notes}</small>}</div></div></td><td><span className="pill">{row.category}</span></td><td>{new Intl.DateTimeFormat('en-IN',{day:'2-digit',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(row.date+'T00:00:00Z'))}</td><td>{row.method}</td><td className="number amount">{currency(row.amount)}</td><td><div className="row-actions"><button className="icon-button" disabled={busy} title="Edit" aria-label={'Edit '+row.title} onClick={()=>onEdit(row)}>✎</button><button className="icon-button delete" disabled={busy} title="Delete" aria-label={'Delete '+row.title} onClick={()=>onDelete(row)}>×</button></div></td></tr>)}
 </tbody></table></div>
}
