import {DatabaseSync} from 'node:sqlite'
import {budget,expense,filters,month,shiftMonth,localMonth,categories,NotFound} from './domain.mjs'
import {demo} from './sample.mjs'
export function createStore(path=':memory:',{seed=true,clock=localMonth}={}){
  const db=new DatabaseSync(path)
  db.exec(`PRAGMA foreign_keys=ON;
  CREATE TABLE IF NOT EXISTS expenses(id INTEGER PRIMARY KEY,title TEXT NOT NULL,amount INTEGER NOT NULL CHECK(amount>0),category TEXT NOT NULL,date TEXT NOT NULL,method TEXT NOT NULL,notes TEXT NOT NULL DEFAULT '');
  CREATE INDEX IF NOT EXISTS ix_date_category ON expenses(date,category);
  CREATE TABLE IF NOT EXISTS budgets(month TEXT NOT NULL,category TEXT NOT NULL,amount INTEGER NOT NULL CHECK(amount>0),PRIMARY KEY(month,category));
  CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT NOT NULL);`)
  const transaction=fn=>{db.exec('BEGIN IMMEDIATE');try{const v=fn();db.exec('COMMIT');return v}catch(e){db.exec('ROLLBACK');throw e}}
  const get=id=>{const row=db.prepare('SELECT * FROM expenses WHERE id=?').get(id);if(!row)throw new NotFound('Expense not found.');return row}
  function add(input){const e=expense(input);return get(Number(db.prepare('INSERT INTO expenses (title,amount,category,date,method,notes) VALUES(?,?,?,?,?,?)').run(e.title,e.amount,e.category,e.date,e.method,e.notes).lastInsertRowid))}
  function setBudget(m,input){month(m);const b=budget(input);if(b.amount===0)db.prepare('DELETE FROM budgets WHERE month=? AND category=?').run(m,b.category)
    else db.prepare('INSERT INTO budgets(month,category,amount) VALUES(?,?,?) ON CONFLICT(month,category) DO UPDATE SET amount=excluded.amount').run(m,b.category,b.amount)
    return {month:m,...b}}
  if(seed&&!db.prepare("SELECT value FROM settings WHERE key='seeded'").get()){
    transaction(()=>{const m=month(clock()),data=demo(m);for(const e of data.expenses)add(e);for(const [category,amount] of data.budgets)setBudget(m,{category,amount});db.prepare("INSERT INTO settings VALUES('seeded','yes')").run()})
  }
  function list(input={}){const f=filters({...input,month:input.month??clock()});const args=[f.month+'-01',shiftMonth(f.month,1)+'-01'],w=['date>=?','date<?']
    if(f.category!=='all'){w.push('category=?');args.push(f.category)}
    if(f.q){const term='%'+f.q.replace(/[\\%_]/g,'\\$&')+'%';w.push("(title LIKE ? ESCAPE '\\' OR notes LIKE ? ESCAPE '\\' OR method LIKE ? ESCAPE '\\')");args.push(term,term,term)}
    return db.prepare('SELECT * FROM expenses WHERE '+w.join(' AND ')+' ORDER BY date DESC,id DESC').all(...args)}
  function summary(m=clock()){month(m);const next=shiftMonth(m,1),prev=shiftMonth(m,-1)
    const totals=db.prepare('SELECT COALESCE(SUM(amount),0) AS spent,COUNT(*) AS count FROM expenses WHERE date>=? AND date<?').get(m+'-01',next+'-01')
    const previous=db.prepare('SELECT COALESCE(SUM(amount),0) AS spent FROM expenses WHERE date>=? AND date<?').get(prev+'-01',m+'-01').spent
    const spending=new Map(db.prepare('SELECT category, SUM(amount) AS spent,COUNT(*) AS count FROM expenses WHERE date>=? AND date<? GROUP BY category').all(m+'-01',next+'-01').map(r=>[r.category,r]))
    const limits=new Map(db.prepare('SELECT category,amount FROM budgets WHERE month=?').all(m).map(r=>[r.category,r.amount]))
    const byCategory=categories.map(category=>{const spent=spending.get(category)?.spent??0,limit=limits.get(category)??0;return {category,spent,limit,count:spending.get(category)?.count??0,over:limit>0&&spent>limit}})
    const totalBudget=byCategory.reduce((n,r)=>n+r.limit,0)
    const unbudgeted=byCategory.filter(r=>!r.limit).reduce((n,r)=>n+r.spent,0)
    const weekly=[0,0,0,0,0]
    for(const row of db.prepare('SELECT CAST((CAST(substr(date,9,2) AS INTEGER)-1)/7 AS INTEGER) AS week,SUM(amount) AS spent FROM expenses WHERE date>=? AND date<? GROUP BY week').all(m+'-01',next+'-01'))weekly[row.week]=row.spent
    return {month:m,...totals,previous,weekly,byCategory,totalBudget,remaining:totalBudget-totals.spent,unbudgeted,overCategories:byCategory.filter(r=>r.over).length}
  }
  return {get,add,list,summary,setBudget,update(id,input){const e=expense(input);get(id);db.prepare('UPDATE expenses SET title=?,amount=?,category=?,date=?,method=?,notes=? WHERE id=?').run(e.title,e.amount,e.category,e.date,e.method,e.notes,id);return get(id)},remove(id){get(id);db.prepare('DELETE FROM expenses WHERE id=?').run(id)},close(){db.close()}}
}
