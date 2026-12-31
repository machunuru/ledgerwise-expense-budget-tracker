export const categories=['Housing','Food & groceries','Transport','Health','Utilities','Shopping','Education','Entertainment','Other']
export const methods=['UPI','Card','Cash','Bank transfer','Other']
export class InputError extends Error {}
export class NotFound extends Error {}
export function month(value){
  if(typeof value!=='string'||!/^\d{4}-(0[1-9]|1[0-2])$/.test(value)||value.slice(0,4)<'1900'||value.slice(0,4)>'9998')throw new InputError('Month must be YYYY-MM (1900–9998).')
  return value
}
export function date(value){
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))throw new InputError('Date must be YYYY-MM-DD.')
  month(value.slice(0,7));const d=new Date(value+'T00:00:00Z')
  if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==value)throw new InputError('Invalid calendar date.')
  return value
}
export function shiftMonth(value,offset){
  month(value);const [y,m]=value.split('-').map(Number),d=new Date(Date.UTC(y,m-1+offset,1))
  return d.toISOString().slice(0,7)
}
export function localMonth(){const now=new Date();return now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')}
function text(v,field,max,required=false){
  if(v==null&&!required)return ''
  if(typeof v!=='string'||v.trim().length>max||(required&&!v.trim()))throw new InputError(field+' must be '+(required?'1–':'0–')+max+' characters.')
  return v.trim()
}
export function category(value){if(!categories.includes(value))throw new InputError('Invalid category.');return value}
export function money(value,allowZero=false){
  if(typeof value!=='string'||!/^\d{1,7}(?:\.\d{1,2})?$/.test(value))throw new InputError('Amount must be a decimal string, at most 7 whole digits and 2 decimal places.')
  const [whole,fraction='']=value.split('.'),paise=Number(whole)*100+Number(fraction.padEnd(2,'0'))
  if(!Number.isSafeInteger(paise)||paise<0||(!allowZero&&paise===0))throw new InputError('Amount must be positive.')
  return paise
}
export function expense(input){
  if(!input||typeof input!=='object'||Array.isArray(input))throw new InputError('Expense object required.')
  if(!methods.includes(input.method))throw new InputError('Invalid payment method.')
  return {title:text(input.title,'Title',100,true),amount:money(input.amount),category:category(input.category),date:date(input.date),method:input.method,notes:text(input.notes,'Notes',500)}
}
export function budget(input){if(!input||typeof input!=='object')throw new InputError('Budget required.');return {category:category(input.category),amount:money(input.amount,true)}}
export function filters(input={}){
  const d=month(input.month??localMonth()),q=text(input.q,'Search',100);let c=input.category??'all'
  if(c!=='all')category(c)
  return {month:d,q,category:c}
}
export function currency(paise){return new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(paise/100)}
function cell(value){let s=String(value??'');if(/^\s*[=+\-@]/.test(s)||/^[\t\r\n]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}
export function toCsv(rows){return ['date,title,category,amount_inr,method,notes',...rows.map(r=>[r.date,r.title,r.category,(r.amount/100).toFixed(2),r.method,r.notes].map(cell).join(','))].join('\r\n')+'\r\n'}
