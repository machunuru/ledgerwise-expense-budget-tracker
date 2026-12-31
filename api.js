async function send(path,method='GET',data){
  const res=await fetch('/api'+path,{method,...(data===undefined?{}:{headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})})
  if(res.status===204)return null
  const payload=await res.json()
  if(!res.ok)throw new Error(payload.error||'Request failed.')
  return payload
}
const query=filters=>new URLSearchParams(filters).toString()
export const api={
 list:filters=>send('/expenses?'+query(filters)),
 summary:month=>send('/summary?'+query({month})),
 add:expense=>send('/expenses','POST',expense),
 update:(id,expense)=>send('/expenses/'+id,'PUT',expense),
 remove:id=>send('/expenses/'+id,'DELETE'),
 budget:(month,budget)=>send('/budgets/'+month,'PUT',budget),
 download:filters=>'/api/export.csv?'+query(filters)
}
