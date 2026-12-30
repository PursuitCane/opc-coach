import {useState} from 'react'
import {Login} from '../screens/Login'
import {Market} from '../tabs/Market'
import {HumanSupport} from '../components/HumanSupport'
const fields=['项目名称','目标客户和需求','产品与收入来源','下一步验证计划','成长记录']
const key='opc-guest-v1'
function load():string[]{
 try {const d=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(d))return fields.map((_,i)=>typeof d[i]==='string'?d[i]:'')} catch { /* storage unavailable */ }
 return fields.map(()=>'')
}
export default function App(){
 const [open,enter]=useState(false)
 const [market,show]=useState(false)
 const [data,update]=useState(load)
 const [status,set]=useState('仅保存在此浏览器，共用设备上的其他人也能看到。')
 function edit(i:number,v:string){
 const next=data.map((s,j)=>j===i?v:s);update(next)
 try{localStorage.setItem(key,JSON.stringify(next));set('已保存到此浏览器')}catch{set('保存失败，请先导出备份')}
 }
 if(!open)return <Login onGuest={()=>enter(true)}/>
 return <><header className="landing-header" style={{flexWrap:'wrap',gap:12}}><b>OPC Coach · 访客版</b>
 <button className="btn" onClick={()=>show(!market)}>{market?'返回项目':'服务市场'}</button>
 <button className="btn" onClick={()=>{show(false);enter(false)}}>返回首页</button></header>
 <main style={{maxWidth:market?1100:760,margin:'32px auto',padding:'0 20px'}}>
 {market?<Market/>:<section className="card" style={{padding:28}}><h2>我的项目</h2><p role="status" style={{margin:'12px 0'}}>{status}</p>
 {fields.map((f,i)=><label key={f} style={{display:'block',margin:'18px 0'}}>{f}
 <textarea className="input" rows={i?4:1} style={{display:'block',width:'100%',height:'auto',marginTop:8,padding:12}} value={data[i]} onChange={e=>edit(i,e.target.value)}/></label>)}
 <a className="btn btn-primary" download="OPC-项目记录.txt" href={'data:text/plain;charset=utf-8,'+encodeURIComponent(fields.map((f,i)=>f+'\n'+data[i]).join('\n\n'))}>导出项目记录</a></section>}
 </main><HumanSupport/></>
}
