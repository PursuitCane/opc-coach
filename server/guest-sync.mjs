import express from 'express'
import fs from 'node:fs/promises'
import {createHash} from 'node:crypto'
import path from 'node:path'

const root='/data'
const repo='PursuitCane/opc-coach'
const sha=s=>/^[a-f0-9]{40}$/.test(s)
const digest=data=>createHash('sha256').update(data).digest('hex')
const current=root+'/current'
const previous=root+'/previous'
const readVersion=()=>fs.readFile(current+'/version.txt','utf8').then(s=>s.trim()).catch(()=>null)
const app=express()
app.disable('x-powered-by')
app.get('/api/health',async(_,res)=>res.json({ok:true,mode:'guest',revision:await readVersion()}))
app.use('/api',(_,res)=>res.sendStatus(404))
app.use((req,res,next)=>{res.set('Cache-Control','no-cache');next()})
app.use(express.static(current))
app.use('/assets',express.static(previous+'/assets'))
app.use(async(req,res,next)=>await readVersion()?res.sendStatus(404):next())
app.use(express.static('/app/guest/site'))
app.use(express.static('/app/dist',{index:false}))
app.listen(Number(process.env.PORT||8080),'0.0.0.0')
async function get(url,limit){
 const api=url.startsWith('https://api.github.com/') && url.includes('/contents/')
 const res=await fetch(url,{signal:AbortSignal.timeout(30000),redirect:'error',
  headers:api?{accept:'application/vnd.github.raw+json'}:{}})
 if(!res.ok)throw Error(url+' HTTP '+res.status)
 let size=0,parts=[]
 for await(const part of res.body){
  size+=part.length
  if(size>limit)throw Error('file too large')
  parts.push(part)
 }
 return Buffer.concat(parts)
}
async function switchLink(link,name){
 const tmp=link+'-next'
 await fs.rm(tmp,{force:true})
 await fs.symlink(name,tmp)
 await fs.rename(tmp,link)
}
async function update(){
 const head=JSON.parse(await get('https://api.github.com/repos/'+repo+'/git/ref/heads/guest-dist',50000)).object.sha
 if(!sha(head))throw Error('invalid commit')
 const old=await fs.readlink(current).catch(()=>null)
 if(old===head)return
 const base='https://raw.githubusercontent.com/'+repo+'/'+head+'/'
 async function download(file, limit){
  try{return await get(base+file,limit)}
  catch{return get('https://api.github.com/repos/'+repo+'/contents/'+file+'?ref='+head,limit)}
 }
 const {revision,files}=JSON.parse(await download('manifest.json',500000))
 if(!sha(revision)||!files['index.html']||!Object.keys(files).some(f=>/^assets\/.*\.js$/.test(f)))throw Error('invalid manifest')
 const stage=path.join(root,head)
 await fs.mkdir(stage,{recursive:true})
 let size=0
 for(const [file,hash] of Object.entries(files)){
  if(!file.split('/').every(x=>x&&!x.startsWith('.')&&!x.includes('\\'))||file==='version.txt'||!/^[a-f0-9]{64}$/.test(hash))throw Error('invalid file')
  const target=path.join(stage,file)
  await fs.mkdir(path.dirname(target),{recursive:true})
  let found=false
  for(const dir of [stage,current,'/app/dist']){
   const local=path.join(dir,file)
   const data=await fs.readFile(local).catch(()=>null)
   if(data && digest(data)===hash){
    if(local!==target)await fs.copyFile(local,target)
    found=true;size+=data.length;break
   }
  }
  if(!found){
   const data=await download(file.split('/').map(encodeURIComponent).join('/'),32000000)
   if(digest(data)!==hash)throw Error('checksum failed '+file)
   await fs.writeFile(target,data)
   size+=data.length
  }
  if(size>220000000)throw Error('site too large')
 }
 await fs.writeFile(stage+'/version.txt',revision+'\n')
 if(old)await switchLink(previous,old)
 await switchLink(current,head)
 console.log('Published',revision)
 for(const name of await fs.readdir(root)){
  if(sha(name)&&name!==head&&name!==old)await fs.rm(root+'/'+name,{recursive:true})
 }
}
async function poll(){
 try{await update()}catch(e){console.error('Guest update:',e.message,e.cause?.code||'')}
 setTimeout(poll,90000)
}
poll()
