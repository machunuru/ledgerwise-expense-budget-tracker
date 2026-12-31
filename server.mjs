import express from 'express'
import {resolve,dirname} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {createStore} from './store.mjs'
import {InputError,NotFound,toCsv} from './domain.mjs'
const root=dirname(fileURLToPath(import.meta.url))
export function createApp(store,dist=resolve(root,'dist')){
  const app=express()
  app.disable('x-powered-by')
  app.use((req,res,next)=>{res.set('X-Content-Type-Options','nosniff');res.set('Referrer-Policy','no-referrer');if(req.path.startsWith('/api/'))res.set('Cache-Control','no-store');next()})
  app.use(express.json({limit:'16kb'}))
  const requireJson=(req,res,next)=>{if(!req.is('application/json'))return next(new InputError('Content-Type must be application/json.'));next()}
  const id=req=>{const value=Number(req.params.id);if(!Number.isSafeInteger(value)||value<1)throw new InputError('Invalid expense ID.');return value}
  app.get('/api/expenses',(req,res)=>res.json(store.list(req.query)))
  app.post('/api/expenses',requireJson,(req,res)=>res.status(201).json(store.add(req.body)))
  app.get('/api/expenses/:id',(req,res)=>res.json(store.get(id(req))))
  app.put('/api/expenses/:id',requireJson,(req,res)=>res.json(store.update(id(req),req.body)))
  app.delete('/api/expenses/:id',(req,res)=>{store.remove(id(req));res.status(204).end()})
  app.get('/api/summary',(req,res)=>res.json(store.summary(req.query.month)))
  app.put('/api/budgets/:month',requireJson,(req,res)=>res.json(store.setBudget(req.params.month,req.body)))
  app.get('/api/export.csv',(req,res)=>{const csv=toCsv(store.list(req.query));res.set('Content-Disposition','attachment; filename="ledgerwise-expenses.csv"');res.type('text/csv').send(csv)})
  app.use('/api',(req,res)=>res.status(404).json({error:'Endpoint not found.'}))
  app.use(express.static(dist,{index:'index.html'}))
  app.use((req,res)=>res.status(404).json({error:'Not found. Build the frontend with npm run build.'}))
  app.use((err,req,res,next)=>{if(res.headersSent)return next(err);if(err instanceof InputError||err.type==='entity.parse.failed')return res.status(400).json({error:err instanceof InputError?err.message:'Invalid JSON.'})
    if(err instanceof NotFound)return res.status(404).json({error:err.message})
    if(err.type==='entity.too.large')return res.status(413).json({error:'Request too large.'})
    console.error(err);return res.status(500).json({error:'Unexpected server error.'})})
  return app
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const store=createStore(process.env.DB_PATH||resolve(root,'ledgerwise.sqlite'),{seed:process.env.DEMO_DATA!=='false'})
  const server=createApp(store).listen(Number(process.env.PORT||8080),'127.0.0.1',()=>console.log('Ledgerwise | http://127.0.0.1:'+(process.env.PORT||8080)))
  const stop=()=>server.close(()=>{store.close();process.exit(0)})
  process.on('SIGINT',stop);process.on('SIGTERM',stop)
}
