import React,{useState,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {Tickets,Ticket,Compass,Heart,Search,MapPin,CalendarDays,SlidersHorizontal,ChevronLeft,ChevronRight,ArrowUpRight,LayoutGrid,Music2,Palette,Cpu,Activity,Mic,Utensils,Drama,Leaf,Layers,Star,X,Plus,Minus,Settings2} from 'lucide-react'
import '@fontsource-variable/inter'
import './style.css'
import {api,closed,date,local,money,type Show,type Booking,type Session,type Panel} from './client'
const icons:Record<string,typeof Music2>={All:LayoutGrid,Music:Music2,Tech:Cpu,Art:Palette,Sports:Activity,Comedy:Mic,Food:Utensils,Theatre:Drama,Wellness:Leaf}
const pages=['Discover','My bookings','Saved','Manage']
const symbols=[Compass,Ticket,Heart,Settings2]
function App(){
const [user,setUser]=useState<Session>()
const [page,navigate]=useState(0)
const [list,setList]=useState<Show[]>([]),[catalog,setCatalog]=useState<Show[]>([])
const [orders,setOrders]=useState<Booking[]>([])
const [query,search]=useState(''),[category,choose]=useState('All')
const [filters,filter]=useState<Record<string,string>>({})
const [slide,turn]=useState(0)
const [panel,setPanel]=useState<Panel>()
const [error,fail]=useState(''),[notice,message]=useState('')
const [busy,lock]=useState(false),[loading,load]=useState(true)
const [tick,refresh]=useState(0),[,clock]=useState(0)
const [selected,select]=useState<Show>(),[order,pick]=useState<Booking>()
const [count,qty]=useState(1)
const [saved,save]=useState<string[]>(JSON.parse(localStorage.saved||'[]'))
const dialog=useRef<HTMLDialogElement>(null)
const pending=useRef<Show|undefined>(undefined)
const active=category!=='All'||!!query||Object.keys(filters).length>0
function reset(){choose('All');search('');filter({})}
function go(i:number){if(i===1&&!user){open('Log in');return}reset();navigate(i);window.scrollTo(0,0)}
function open(p:Panel,e?:Show,b?:Booking){fail('');qty(1);select(e);pick(b);setPanel(p)}
function book(e:Show){if(!user)pending.current=e;open(user?'Book':'Log in',e)}
function close(){pending.current=undefined;setPanel(undefined);fail('')}
useEffect(()=>{if(panel)dialog.current?.showModal();else dialog.current?.close()},[panel])
useEffect(()=>{if(sessionStorage.token)api<Session>('me').then(setUser).catch(e=>fail(e.message))
 const timer=setInterval(()=>clock(Date.now()),1000);return()=>clearInterval(timer)},[])
useEffect(()=>{if(notice){const t=setTimeout(()=>message(''),3500);return()=>clearTimeout(t)}},[notice])
useEffect(()=>{
 let live=true
 const params=new URLSearchParams(filters)
 if(query.trim())params.set('q',query.trim())
 if(category!=='All')params.set('category',category)
 for(const k of ['from','to'])if(filters[k])params.set(k,new Date(filters[k]+(k==='from'?'T00:00':'T23:59:59.999')).toISOString())
 const handle=setTimeout(async()=>{
 try{
 load(true)
 if(page===1){const data=await api<Booking[]>('bookings/me');if(live)setOrders(data)}
 else{
 const path=page===3?'events/manage':(user?'events/search':'preview')+'?'+params
 const data=await api<Show[]>(path)
 if(live){setList(data);if(!active&&page===0)setCatalog(data)}
 }
 }catch(e){if(live)fail((e as Error).message)}
 finally{if(live)load(false)}
 },query?180:0)
 return()=>{live=false;clearTimeout(handle)}
},[user,page,category,query,filters,tick])
const featured=[...catalog].sort((a,b)=>a.art-b.art).slice(0,4)
const hero=featured[slide%featured.length]
const visible=page===2?list.filter(e=>saved.includes(e.id)):list
const categories=['All',...new Set([...Object.keys(icons).slice(1),...catalog.map(e=>e.category)])]
const current=selected!
async function submit(ev:React.FormEvent<HTMLFormElement>){
 ev.preventDefault()
 if(busy)return
 const data=Object.fromEntries(new FormData(ev.currentTarget)) as Record<string,string>
 lock(true);fail('')
 try{
 if(panel==='Sign up'||panel==='Log in'){
 const account=await api<Session>('auth/'+(panel==='Sign up'?'register':'login'),'POST',data)
 sessionStorage.token=account.token;setUser(account)
 if(pending.current){open('Book',pending.current);pending.current=undefined;return}
 }else if(panel==='Filters'){
 if(data.from&&data.to&&data.from>data.to||data.minPrice&&data.maxPrice&&+data.minPrice>+data.maxPrice)throw Error('Check your range')
 filter(Object.fromEntries(Object.entries(data).filter(([,v])=>v)))
 }else if(panel==='Account'){sessionStorage.removeItem('token');location.reload();return}
 else{
 if(panel==='Book'){await api('events/'+current.id+'/book','POST',{tickets:count});go(1);message('Booking confirmed')}
 if(panel==='Cancel'){await api('bookings/'+order!.id+'/cancel','POST');message('Booking cancelled')}
 if(panel==='Add seats')await api('events/'+current.id+'/add-seats','POST',{seats:+data.seats})
 if(panel==='Delete')await api('events/'+current.id,'DELETE')
 if(panel==='Edit'||panel==='New event')await api(selected?'events/'+selected.id:'events',selected?'PUT':'POST',{...data,price:+data.price,art:+data.art,startsAt:new Date(data.startsAt).toISOString(),...(selected?{}:{seats:+data.seats})})
 refresh(t=>t+1)
 }
 close()
 }catch(e){fail((e as Error).message);refresh(t=>t+1)}finally{lock(false)}
}
function favorite(e:Show){
 const has=saved.includes(e.id)
 return <button className={'heart '+(has?'liked':'')} aria-label={(has?'Unsave ':'Save ')+e.name} onClick={()=>{const next=has?saved.filter(id=>id!==e.id):[...saved,e.id];save(next);localStorage.saved=JSON.stringify(next)}}><Heart fill={has?'currentColor':'none'}/></button>
}
return <>
<header><div className="wrap flex items-center gap-6">
<button className="brand" onClick={()=>go(0)}><Tickets/>Passline</button>
<nav>{pages.map((name,i)=>i!==3||user?.role==='ADMIN'?<button key={name} className={i===page?'active':''} onClick={()=>go(i)}>{React.createElement(symbols[i])}{name}</button>:null)}</nav>
<div className="ml-auto flex items-center gap-2">
{page===0&&<label className="search"><Search/><input placeholder="Search events, venues…" type="search" value={query} onChange={e=>search(e.target.value)}/></label>}
{user?<button className="avatar" aria-label="Account" onClick={()=>open('Account')}>{user.email[0].toUpperCase()}</button>:<><button onClick={()=>open('Log in')}>Log in</button><button className="primary" onClick={()=>open('Sign up')}>Sign up</button></>}
</div></div></header>
<main className="wrap">
{page===0&&!active&&hero&&<section className="hero" style={{backgroundImage:'linear-gradient(90deg,rgba(16,5,29,.83),rgba(20,8,23,.35) 48%,transparent 82%),url(/'+hero.art+'.webp)'}}>
<div className="tag"><Star fill="currentColor"/> Featured event</div>
<h1>{hero.name}</h1>
<div className="meta"><span><CalendarDays/>{date(hero.startsAt)}</span><span><MapPin/>{hero.venue}</span></div>
<div className="flex gap-4 items-center"><button disabled={!!closed(hero)} className="light" onClick={()=>book(hero)}>{closed(hero)||'Get tickets'}<ArrowUpRight/></button><b>{Number(hero.price)?'From ':''}{money(hero.price)}</b></div>
<div className="arrows"><button aria-label="Previous event" onClick={()=>turn((slide+featured.length-1)%featured.length)}><ChevronLeft/></button><button aria-label="Next event" onClick={()=>turn((slide+1)%featured.length)}><ChevronRight/></button></div>
<div className="dots">{featured.map((e,i)=><button key={e.id} aria-label={'Show '+e.name} onClick={()=>turn(i)} className={e.id===hero.id?'on':''}/>)}</div>
</section>}
<div className="title"><h2>{page===0?'Discover events':page===3?'Manage events':pages[page]}</h2>
{page===0&&<div className="flex gap-2">{active&&<button onClick={reset}>Reset</button>}<button className="outlineBtn" onClick={()=>open('Filters')}><SlidersHorizontal/>Filters{Object.keys(filters).length||''}</button></div>}
{page===3&&<button className="primary" onClick={()=>open('New event')}><Plus/>New event</button>}</div>
{page===0&&<div className="chips">{categories.map(c=> <button key={c} className={category===c?'chosen':''} onClick={()=>choose(c)}>{React.createElement(icons[c]||Layers)}{c}</button>)}</div>}
{error&&!panel&&<p role="alert">{error}</p>}
{loading?<p role="status">Loading…</p>:page===1?<>
{!orders.length&&<p>No bookings yet.</p>}
{orders.map(b=><article className="row" key={b.id}><img src={'/'+b.event.art+'.webp'} alt=""/><div className="flex-1"><small className={b.status==='CANCELLED'?'text-gray-500':'text-emerald-700'}>{b.status}</small><h3>{b.event.name}</h3><p>{date(b.event.startsAt)} · {b.event.venue}</p><p>{b.tickets} × {money(b.unitPrice)} · Booked {date(b.bookedAt)}</p><small>#{b.id.slice(0,8)}</small></div><b>{money(b.total)}</b>{b.status==='CONFIRMED'&&Date.parse(b.event.startsAt)>Date.now()&&<button className="outlineBtn" onClick={()=>open('Cancel',b.event,b)}>Cancel</button>}</article>)}</>:<>
{!visible.length&&<div className="empty">{page===2?'Save events with the heart icon.':'No matching events.'}<button onClick={()=>go(0)}>Explore events</button></div>}
<div className={page===3?'':'grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'}>
{visible.map(e=>page===3?<article className="row" key={e.id}><img src={'/'+e.art+'.webp'} alt=""/><div className="flex-1"><small>{e.code} · {e.category}</small><h3>{e.name}</h3><p>{date(e.startsAt)} · {e.venue}</p><p>{e.seats} seats · {money(e.price)}</p></div><div className="flex">{(['Add seats','Edit','Delete'] as const).map(p=><button key={p} onClick={()=>open(p,e)}>{p}</button>)}</div></article>:
<article className="card" key={e.id}>
<div className="cover"><img alt="" src={'/'+e.art+'.webp'}/><span>{e.category}</span>{favorite(e)}</div>
<small>{date(e.startsAt)}</small><h3>{e.name}</h3><p><MapPin/>{e.venue}</p>
<div className="flex items-center justify-between mt-3"><b>{money(e.price)}</b><button className="book" disabled={!!closed(e)} onClick={()=>book(e)}>{closed(e)||'Book'}</button></div></article>)}</div></>}
</main>
{notice&&<div className="toast" role="status">{notice}</div>}
<dialog ref={dialog} onCancel={close} aria-label={panel}>
{panel&&<form key={panel} onSubmit={submit}>
<div className="flex items-center justify-between"><h2>{panel==='Book'?'Get tickets':panel==='Account'?user?.email:panel}</h2><button type="button" aria-label="Close" onClick={close}><X/></button></div>
{(panel==='Log in'||panel==='Sign up')&&<><label>Email<input name="email" type="email" required/></label><label>Password<input name="password" minLength={8} type="password" placeholder="At least 8 characters" required/></label>
<button type="button" onClick={()=>open(panel==='Log in'?'Sign up':'Log in')}>{panel==='Log in'?'New here? Sign up':'Already registered? Log in'}</button></>}
{panel==='Book'&&<><img className="rounded-xl w-full h-36 object-cover" src={'/'+current.art+'.webp'} alt=""/><h3>{current.name}</h3><p>{date(current.startsAt)} · {current.venue}</p><p>{current.seats} available · {money(current.price)} each</p>
<div className="flex justify-between items-center">Tickets<div className="flex items-center"><button type="button" aria-label="Fewer" onClick={()=>qty(Math.max(1,count-1))}><Minus/></button><input className="!w-20 text-center" aria-label="Tickets" type="number" min={1} max={current.seats} required value={count||''} onChange={e=>qty(+e.target.value)}/><button type="button" aria-label="More" onClick={()=>qty(Math.min(current.seats,count+1))}><Plus/></button></div></div><b>Total · {money(Math.round(+current.price*100)*count/100)}</b></>}
{panel==='Cancel'&&<p>Release {order?.tickets} tickets for {current.name}?</p>}
{panel==='Delete'&&<p>Permanently delete {current.name}?</p>}
{panel==='Filters'&&<div className="grid grid-cols-2 gap-3">{['from','to','minPrice','maxPrice'].map((k,i)=><label key={k}>{['From','To','Min price (₹)','Max price (₹)'][i]}<input type={i<2?'date':'number'} min={i<2?undefined:0} step={i<2?1:0.01} name={k} defaultValue={filters[k]}/></label>)}</div>}
{(panel==='Edit'||panel==='New event')&&<>
{(['name','code','venue','category','startsAt','price'] as const).map((k,i)=><label key={k}>{['Name','Code','Venue','Category','Starts','Price (₹)'][i]}<input name={k} required defaultValue={selected&&k==='startsAt'?local(selected.startsAt):selected?.[k]} type={i===4?'datetime-local':i===5?'number':'text'} min={i===5?0:undefined} step={i===5?0.01:undefined}/></label>)}
<label>Artwork<select name="art" defaultValue={selected?.art}>{['Festival','Guitar','Pottery','Conference','Running','Comedy','Market','Dance','Jazz','Yoga'].map((a,i)=><option key={i} value={i}>{a}</option>)}</select></label></>}
{(panel==='New event'||panel==='Add seats')&&<label>Seats<input name="seats" required type="number" min={panel==='New event'?0:1}/></label>}
{error&&<p role="alert">{error}</p>}
<button className="primary" disabled={busy}>{({'Sign up':'Create account','Log in':'Log in',Book:'Confirm booking',Cancel:'Cancel booking',Edit:'Save event','New event':'Save event',Delete:'Delete event',Filters:'Apply filters',Account:'Log out','Add seats':'Add seats'})[panel]}</button>
</form>}</dialog>
</>}
createRoot(document.getElementById('root')!).render(<App/>)

