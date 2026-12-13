import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from 'react'
import {useQuery, QueryClient} from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {X,Inbox,Copy,Check} from 'lucide-react'

export type RecordData=Record<string,any>
export const cache=new QueryClient({defaultOptions:{queries:{retry:false,staleTime:12000,refetchInterval:45000}}})
export const Context=createContext<RecordData>({})
export const useSoc=()=>useContext(Context)
export const severities=['Critical','High','Medium','Low','Info']
export const stages=['New','Triaged','Investigating','Containment','Remediation','Recovery','Closed']
export const roles=['Admin','SOC Manager','Tier 2 Analyst','Tier 1 Analyst','Auditor','Demo Viewer']
export function url(path:string){return '/api'+(path.startsWith('/auth/')?'':'/v1')+path}
export function token(){return sessionStorage.getItem('access')}
export function signout(){sessionStorage.removeItem('access');cache.clear();location.replace('/login')}
export async function api(path:string,method='GET',data?:unknown,auth=token(),file=false){
 const headers=new Headers()
 if(auth)headers.set('Authorization','Bearer '+auth)
 if(data && !(data instanceof FormData))headers.set('Content-Type','application/json')
 const r=await fetch(url(path),{method,headers,body:data instanceof FormData?data:JSON.stringify(data)})
 if(!r.ok){
  if(r.status===401 && token() && auth===token() && !path.includes('/login'))signout()
  const error=await r.json().catch(()=>({}))
  throw new Error(error.error || 'Service unavailable ('+r.status+')')
 }
 if(file){const object=URL.createObjectURL(await r.blob());const a=document.createElement('a');a.href=object
 a.download=r.headers.get('Content-Disposition')?.split('filename=')[1]?.replaceAll('"','')||'heimdall.txt'
 a.click();setTimeout(()=>URL.revokeObjectURL(object),1000);return}
 return r.json()
}
export function useData(path:string){return useQuery({queryKey:[path],queryFn:()=>api(path),enabled:!!path})}
export function useAction(){
 const [error,setError]=useState(''),[busy,setBusy]=useState(false)
 const pending=useRef(false)
 async function run(path:string,data?:unknown,method='POST',after?:(v:any)=>void){
 if(pending.current)return
 pending.current=true;setBusy(true);setError('')
 try{const v=await api(path,method==='download'?'GET':method,data,token(),method==='download')
 if(method!=='download')await cache.invalidateQueries()
 after?.(v)}catch(e){setError((e as Error).message)}finally{pending.current=false;setBusy(false)}
 }
 return {run,busy,feedback:error?<p role="alert">{error}</p>:busy?<small role="status">Working…</small>:null}
}
export function Load({query,children}:{query:any,children:(d:any)=>ReactNode}){
 if(query.error)return <p role="alert">{query.error.message} <button onClick={()=>query.refetch()}>Retry</button></p>
 return query.data!=null?<>{children(query.data)}</>:<div className="skeleton" role="status">Loading records…</div>
}
export function Time({value}:{value:string}){
 const {zone}=useSoc()
 return value?<time dateTime={value} title={value}>{new Date(value).toLocaleString('en-GB',{timeZone:zone==='UTC'?'UTC':undefined,day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false})}</time>:<>—</>
}
export function Badge({value}:{value:string}){return <span className="badge" data-level={value}>{value||'—'}</span>}
export function Empty({text='No matching records'}:{text?:string}){return <div className="empty"><Inbox/>{text}</div>}
export function Panel({title,children,link,to}:{title:string,children:ReactNode,link?:string,to?:string}){
 return <section className="panel"><div className="panelHead"><h2>{title}</h2>{to&&<Link to={to}>{link||'View all'} →</Link>}</div>{children}</section>
}
export function Dialog({title,children,close,drawer=false}:{title:string,children:ReactNode,close:()=>void,drawer?:boolean}){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const el=ref.current!;el.showModal();return ()=>el.close()},[])
 return <dialog aria-label={title} ref={ref} className={drawer?'drawer':''} onCancel={close} onClick={e=>{if(e.target===ref.current)close()}}>
 <article><div className="panelHead"><h2>{title}</h2><button aria-label="Close" onClick={close}><X/></button></div><div className="pad stack">{children}</div></article></dialog>
}
export function Options({items}:{items:string[]}){return items.map(v=><option key={v}>{v}</option>)}
export function Technical({value}:{value:string}){
 const [copied,set]=useState(false)
 return <button className="copy" title="Copy value" onClick={()=>navigator.clipboard.writeText(value).then(()=>set(true),()=>set(false))}>{value}{copied?<Check/>:<Copy/>}</button>
}
export function Pivot({field,value}:{field:string,value:string}){return value?<Link className="mono" to={'/events?'+new URLSearchParams({[field]:value})}>{value}</Link>:<>—</>}
export function values(form:HTMLFormElement){return Object.fromEntries(new FormData(form)) as Record<string,string>}
