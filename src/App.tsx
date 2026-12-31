
import { useEffect, useState } from 'react'
import { BrowserRouter, Link, NavLink, Route, Routes } from 'react-router-dom'
import { supabase, supabaseConfigured } from './supabase'

type Teacher={id:string;name:string;subject:string;education?:string;bio?:string;email?:string}
type ClassRoom={id:string;name:string;grade_level:string;shift:string;room?:string;school_year:number;capacity:number;description?:string}
type Entry={id:string;class_id:string;teacher_id?:string;subject:string;weekday:number;start_time:string;end_time:string}
type EventItem={id:string;title:string;event_date:string;category:string;description?:string}
const days=['','Segunda','Terça','Quarta','Quinta','Sexta','Sábado']

function useTable<T>(table:string,order='created_at'){
 const [data,setData]=useState<T[]>([]);const [loading,setLoading]=useState(true);const [error,setError]=useState('')
 useEffect(()=>{supabase.from(table).select('*').order(order).then(({data,error})=>{if(error)setError(error.message);else setData((data??[]) as T[]);setLoading(false)})},[table,order])
 return {data,loading,error}
}
function Shell({children}:{children:React.ReactNode}){
 return <div className="shell">{!supabaseConfigured&&<div className="notice">Faltam as variáveis do Supabase na Vercel.</div>}<header><Link className="brand" to="/"><span>CH</span><div><strong>Colégio Horizonte</strong><small>Ensino Fundamental e Médio</small></div></Link><nav><NavLink to="/">Início</NavLink><NavLink to="/professores">Professores</NavLink><NavLink to="/turmas">Turmas</NavLink><NavLink to="/horarios">Horários</NavLink><NavLink to="/admin">Admin</NavLink></nav></header><main>{children}</main><footer>Colégio Horizonte · Portal escolar</footer></div>
}
function Home(){
 const teachers=useTable<Teacher>('teachers','name');const classes=useTable<ClassRoom>('classes','name');const events=useTable<EventItem>('calendar_events','event_date')
 return <><section className="hero"><p className="eyebrow">Portal escolar</p><h1>Aprender, conviver e construir o futuro.</h1><p>Professores, turmas, grade horária e calendário do Colégio Horizonte em um só lugar.</p><div className="actions"><Link className="button" to="/turmas">Conhecer as turmas</Link><Link className="button ghost" to="/professores">Nossos professores</Link></div></section>
 <section className="stats"><article><strong>{teachers.data.length}</strong><span>professores</span></article><article><strong>{classes.data.length}</strong><span>turmas</span></article><article><strong>{events.data.length}</strong><span>eventos no calendário</span></article></section>
 <section><h2>Próximos eventos</h2>{events.loading?<p>Carregando…</p>:events.data.length===0?<p className="empty">Nenhum evento cadastrado ainda.</p>:<div className="grid">{events.data.map(e=><article className="card" key={e.id}><small>{new Date(e.event_date+'T12:00:00').toLocaleDateString('pt-BR')} · {e.category}</small><h3>{e.title}</h3><p>{e.description}</p></article>)}</div>}</section></>
}
function Teachers(){const {data,loading,error}=useTable<Teacher>('teachers','name');return <section><p className="eyebrow">Equipe</p><h1>Professores</h1>{loading?<p>Carregando…</p>:error?<p className="error">{error}</p>:data.length===0?<p className="empty">Nenhum professor cadastrado ainda. Cadastre na área Admin.</p>:<div className="grid">{data.map(t=><article className="card" key={t.id}><div className="avatar">{t.name.split(' ').map(x=>x[0]).slice(0,2).join('')}</div><h3>{t.name}</h3><strong>{t.subject}</strong><p>{t.bio}</p><small>{t.education}{t.email?` · ${t.email}`:''}</small></article>)}</div>}</section>}
function Classes(){const {data,loading,error}=useTable<ClassRoom>('classes','name');return <section><p className="eyebrow">Matrículas e organização</p><h1>Turmas</h1>{loading?<p>Carregando…</p>:error?<p className="error">{error}</p>:data.length===0?<p className="empty">Nenhuma turma cadastrada ainda. Cadastre na área Admin.</p>:<div className="grid">{data.map(c=><article className="card" key={c.id}><small>{c.school_year} · {c.shift}</small><h3>{c.name}</h3><strong>{c.grade_level}</strong><p>{c.description}</p><small>{c.room?`Sala ${c.room} · `:''}{c.capacity} vagas</small></article>)}</div>}</section>}
function Schedule(){
 const classes=useTable<ClassRoom>('classes','name');const teachers=useTable<Teacher>('teachers','name');const entries=useTable<Entry>('schedule_entries','start_time');const [selected,setSelected]=useState('')
 useEffect(()=>{if(!selected&&classes.data[0])setSelected(classes.data[0].id)},[classes.data,selected])
 const rows=entries.data.filter(e=>e.class_id===selected).sort((a,b)=>a.weekday-b.weekday||a.start_time.localeCompare(b.start_time))
 return <section><p className="eyebrow">Grade horária</p><h1>Horários das turmas</h1><label>Turma<select value={selected} onChange={e=>setSelected(e.target.value)}>{classes.data.map(c=><option key={c.id} value={c.id}>{c.name} · {c.shift}</option>)}</select></label>
 {classes.data.length===0?<p className="empty">Cadastre uma turma na área Admin para montar a grade.</p>:rows.length===0?<p className="empty">Nenhuma aula cadastrada para esta turma.</p>:<div className="tableWrap"><table><thead><tr><th>Dia</th><th>Horário</th><th>Disciplina</th><th>Professor</th></tr></thead><tbody>{rows.map(e=><tr key={e.id}><td>{days[e.weekday]}</td><td>{e.start_time.slice(0,5)}–{e.end_time.slice(0,5)}</td><td>{e.subject}</td><td>{teachers.data.find(t=>t.id===e.teacher_id)?.name??'—'}</td></tr>)}</tbody></table></div>}</section>
}
function Admin(){
 const [email,setEmail]=useState('');const [password,setPassword]=useState('');const [user,setUser]=useState<string|null>(null);const [msg,setMsg]=useState('')
 useEffect(()=>{supabase.auth.getUser().then(({data})=>setUser(data.user?.email??null))},[])
 async function login(e:React.FormEvent){e.preventDefault();const {data,error}=await supabase.auth.signInWithPassword({email,password});if(error)setMsg(error.message);else{setUser(data.user.email??null);setMsg('Login feito. Se sua conta tiver papel admin, você já pode cadastrar pelos formulários abaixo.')}}
 async function addTeacher(e:React.FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget);const {error}=await supabase.from('teachers').insert({name:f.get('name'),subject:f.get('subject'),education:f.get('education'),bio:f.get('bio'),email:f.get('email')});setMsg(error?error.message:'Professor cadastrado.');if(!error)e.currentTarget.reset()}
 async function addClass(e:React.FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget);const {error}=await supabase.from('classes').insert({name:f.get('name'),grade_level:f.get('grade_level'),shift:f.get('shift'),room:f.get('room'),capacity:Number(f.get('capacity')||30),description:f.get('description')});setMsg(error?error.message:'Turma cadastrada.');if(!error)e.currentTarget.reset()}
 if(!user)return <section className="narrow"><p className="eyebrow">Área restrita</p><h1>Admin</h1><form onSubmit={login}><label>E-mail<input type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Senha<input type="password" required value={password} onChange={e=>setPassword(e.target.value)}/></label><button>Entrar</button>{msg&&<p className="error">{msg}</p>}</form></section>
 return <section><p className="eyebrow">Área restrita</p><h1>Admin</h1><p>Logada como {user}. <button className="linkBtn" onClick={async()=>{await supabase.auth.signOut();setUser(null)}}>Sair</button></p>{msg&&<p className="notice">{msg}</p>}
 <div className="grid two"><form className="card" onSubmit={addTeacher}><h3>Novo professor</h3><label>Nome<input name="name" required/></label><label>Disciplina<input name="subject" required/></label><label>Formação<input name="education"/></label><label>E-mail<input name="email" type="email"/></label><label>Apresentação<textarea name="bio"/></label><button>Cadastrar professor</button></form>
 <form className="card" onSubmit={addClass}><h3>Nova turma</h3><label>Nome<input name="name" required placeholder="6ª série A"/></label><label>Série<input name="grade_level" required/></label><label>Turno<select name="shift"><option>Manhã</option><option>Tarde</option><option>Noite</option></select></label><label>Sala<input name="room"/></label><label>Vagas<input name="capacity" type="number" defaultValue="30"/></label><label>Descrição<textarea name="description"/></label><button>Cadastrar turma</button></form></div></section>
}
export default function App(){return <BrowserRouter><Shell><Routes><Route path="/" element={<Home/>}/><Route path="/professores" element={<Teachers/>}/><Route path="/turmas" element={<Classes/>}/><Route path="/horarios" element={<Schedule/>}/><Route path="/admin" element={<Admin/>}/></Routes></Shell></BrowserRouter>}
