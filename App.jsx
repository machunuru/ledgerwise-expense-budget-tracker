import React,{useEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {api} from './api.js'
import {categories,currency,localMonth,shiftMonth} from './domain.mjs'
import {MetricCards,WeeklyChart,BudgetPanel,ExpenseForm,BudgetForm,ExpenseTable} from './components.jsx'
import './styles.css'
function App(){
 const [month,setMonth]=useState(localMonth),[q,setQ]=useState(''),[category,setCategory]=useState('all')
 const [summary,setSummary]=useState(null),[rows,setRows]=useState([]),[loading,setLoading]=useState(true)
 const [refresh,setRefresh]=useState(0),[dialog,setDialog]=useState(null),[notice,setNotice]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false)
 const filters={month,q,category}
 useEffect(()=>{let stale=false;setLoading(true);setError('')
 Promise.all([api.summary(month),api.list({month,q,category})]).then(([s,r])=>{if(!stale){setSummary(s);setRows(r)}}).catch(e=>{if(!stale){setError(e.message);setRows([]);setSummary(null)}}).finally(()=>{if(!stale)setLoading(false)})
 return ()=>{stale=true}},[month,q,category,refresh])
 const monthSummary=summary?.month===month?summary:null
 function changed(message){setDialog(null);setNotice(message);setRefresh(v=>v+1)}
 async function saveExpense(data){if(dialog.item)await api.update(dialog.item.id,data);else await api.add(data);setMonth(data.date.slice(0,7));setQ('');setCategory('all');changed('Expense saved.')}
 async function saveBudget(data){await api.budget(month,data);changed(data.amount==='0'?'Budget updated.':'Budget saved.')}
 async function remove(row){if(!window.confirm('Delete expense "'+row.title+'"?'))return;setBusy(true);try{await api.remove(row.id);changed('Expense deleted.')}catch(e){setError(e.message)}finally{setBusy(false)}}
 const label=new Intl.DateTimeFormat('en-IN',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(month+'-01T00:00:00Z'))
 return <div className="shell">
 <aside><a href="#" className="brand" aria-label="Ledgerwise home"><span className="brand-icon">◩</span><span>ledger<span>wise</span><small>Expense workspace</small></span></a><nav aria-label="Dashboard navigation"><a className="nav-link active" href="#overview"><span>◫</span> Overview</a><a className="nav-link" href="#budgets"><span>◈</span> Category budgets</a><a className="nav-link" href="#transactions"><span>▤</span> Transactions</a></nav>
 <div className="side-summary"><p>YOUR MONTH</p><strong>{label}</strong><div className="side-track"><i style={{width:monthSummary?.totalBudget?Math.min(100,monthSummary.spent/monthSummary.totalBudget*100)+'%':'0%'}}/></div><small>{monthSummary?currency(monthSummary.spent):'—'} spent</small></div>
 <div className="side-bottom"><i/> <div><strong>Local workspace</strong><small>SQLite · no cloud sync</small></div></div></aside>
 <main><header className="top"><span>Workspace <b>/</b> Overview</span><span className="tag">INR · ₹</span></header><div className="content" id="overview">
 <section className="heading"><div><h1>Expense overview</h1><p>Track everyday spending and manage monthly category budgets.</p></div><button className="primary" disabled={busy} onClick={()=>setDialog({kind:'expense',item:null})}>＋ Add expense</button></section>
 <div className="month-row"><span className="month-label">Reporting month</span><div className="month-chooser"><button className="icon-button" aria-label="Previous month" disabled={month==='1900-01'} onClick={()=>setMonth(m=>shiftMonth(m,-1))}>‹</button><input type="month" min="1900-01" max="9998-12" aria-label="Reporting month" value={month} onChange={e=>{if(/^\d{4}-(0[1-9]|1[0-2])$/.test(e.target.value)&&e.target.value>='1900-01'&&e.target.value<='9998-12')setMonth(e.target.value)}}/><button className="icon-button" aria-label="Next month" disabled={month==='9998-12'} onClick={()=>setMonth(m=>shiftMonth(m,1))}>›</button></div><button className="text-button" onClick={()=>setMonth(localMonth())}>Current month</button></div>
 {error&&<p className="error" role="alert">{error}</p>}{notice&&<p className="notice" role="status">{notice}</p>}
 <MetricCards summary={monthSummary}/>
 <div className="analytics"><WeeklyChart summary={monthSummary}/><div id="budgets"><BudgetPanel summary={monthSummary} onBudget={c=>setDialog({kind:'budget',category:c})} onCategory={c=>{setCategory(c);document.getElementById('transactions').scrollIntoView({behavior:'smooth'})}}/></div></div>
 <section className="panel records" id="transactions"><header className="section-head"><div><h2>Transactions</h2><p>{loading?'Loading records…':rows.length+' records · '+currency(rows.reduce((n,r)=>n+r.amount,0))+' filtered total'}</p></div><a className="outline" href={api.download(filters)}>↓ Export CSV</a></header>
 <div className="filters"><label className="search"><span aria-hidden="true">⌕</span><input type="search" value={q} maxLength={100} onChange={e=>setQ(e.target.value)} aria-label="Search expenses" placeholder="Search description, notes or method…"/></label><select aria-label="Filter category" value={category} onChange={e=>setCategory(e.target.value)}><option value="all">All categories</option>{categories.map(c=><option key={c}>{c}</option>)}</select>{(q||category!=='all')&&<button className="text-button" onClick={()=>{setQ('');setCategory('all')}}>Clear filters</button>}</div><ExpenseTable rows={rows} loading={loading} onEdit={item=>setDialog({kind:'expense',item})} onDelete={remove} busy={busy}/>
 </section><footer>Ledgerwise · Local educational project. Demo expenses are fictional and are not financial advice.</footer>
 </div></main>{dialog?.kind==='expense'&&<ExpenseForm item={dialog.item} month={month} onSave={saveExpense} onClose={()=>setDialog(null)}/>}
 {dialog?.kind==='budget'&&<BudgetForm category={dialog.category} summary={monthSummary} month={month} onSave={saveBudget} onClose={()=>setDialog(null)}/>}
 </div>
}
createRoot(document.getElementById('root')).render(<App/>)
