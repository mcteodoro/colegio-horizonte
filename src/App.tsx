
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
 const [teachers,setTeachers]=useState<Teacher[]>([]);const [classes,setClasses]=useState<ClassRoom[]>([]);const [entries,setEntries]=useState<Entry[]>([]);const [events,setEvents]=useState<EventItem[]>([])
 const [editTeacher,setEditTeacher]=useState<Teacher|null>(null);const [editClass,setEditClass]=useState<ClassRoom|null>(null);const [editEvent,setEditEvent]=useState<EventItem|null>(null)
 async function load(){
  const [a,b,c,d]=await Promise.all([supabase.from('teachers').select('*').order('name'),supabase.from('classes').select('*').order('name'),supabase.from('schedule_entries').select('*').order('start_time'),supabase.from('calendar_events').select('*').order('event_date')])
  if(a.data)setTeachers(a.data as Teacher[]);if(b.data)setClasses(b.data as ClassRoom[]);if(c.data)setEntries(c.data as Entry[]);if(d.data)setEvents(d.data as EventItem[])
 }
 useEffect(()=>{supabase.auth.getUser().then(({data})=>setUser(data.user?.email??null))},[])
 useEffect(()=>{if(user)load()},[user])
 async function login(e:React.FormEvent){e.preventDefault();const {data,error}=await supabase.auth.signInWithPassword({email,password});if(error)setMsg(error.message);else{setUser(data.user.email??null);setMsg('Login feito.')}}
 async function save(table:string,payload:Record<string,unknown>,id?:string,ok='Salvo.'){
  const q=id?supabase.from(table).update(payload).eq('id',id):supabase.from(table).insert(payload)
  const {error}=await q;setMsg(error?error.message:ok);if(!error)load();return !error
 }
 async function remove(table:string,id:string,label:string){
  if(!confirm(`Excluir ${label}?`))return
  const {error}=await supabase.from(table).delete().eq('id',id);setMsg(error?error.message:'Excluído.');if(!error)load()
 }
 if(!user)return <section className="narrow"><p className="eyebrow">Área restrita</p><h1>Admin</h1><form onSubmit={login}><label>E-mail<input type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Senha<input type="password" required value={password} onChange={e=>setPassword(e.target.value)}/></label><button>Entrar</button>{msg&&<p className="error">{msg}</p>}</form></section>
 return <section><p className="eyebrow">Área restrita</p><h1>Admin</h1><p>Logada como {user}. <button className="linkBtn" onClick={async()=>{await supabase.auth.signOut();setUser(null)}}>Sair</button></p>{msg&&<p className="notice">{msg}</p>}
 <div className="grid two">
 <form className="card" key={editTeacher?.id??'new-teacher'} onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget);if(await save('teachers',{name:f.get('name'),subject:f.get('subject'),education:f.get('education'),bio:f.get('bio'),email:f.get('email')},editTeacher?.id,'Professor salvo.')){setEditTeacher(null);e.currentTarget.reset()}}}>
  <h3>{editTeacher?'Editar professor':'Novo professor'}</h3><label>Nome<input name="name" required defaultValue={editTeacher?.name}/></label><label>Disciplina<input name="subject" required defaultValue={editTeacher?.subject}/></label><label>Formação<input name="education" defaultValue={editTeacher?.education}/></label><label>E-mail<input name="email" type="email" defaultValue={editTeacher?.email}/></label><label>Apresentação<textarea name="bio" defaultValue={editTeacher?.bio}/></label><button>{editTeacher?'Salvar alterações':'Cadastrar professor'}</button>{editTeacher&&<button type="button" className="linkBtn" onClick={()=>setEditTeacher(null)}>Cancelar edição</button>}
 </form>
 <form className="card" key={editClass?.id??'new-class'} onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget);if(await save('classes',{name:f.get('name'),grade_level:f.get('grade_level'),shift:f.get('shift'),room:f.get('room'),capacity:Number(f.get('capacity')||30),description:f.get('description')},editClass?.id,'Turma salva.')){setEditClass(null);e.currentTarget.reset()}}}>
  <h3>{editClass?'Editar turma':'Nova turma'}</h3><label>Nome<input name="name" required defaultValue={editClass?.name} placeholder="6ª série A"/></label><label>Série<input name="grade_level" required defaultValue={editClass?.grade_level}/></label><label>Turno<select name="shift" defaultValue={editClass?.shift??'Manhã'}><option>Manhã</option><option>Tarde</option><option>Noite</option></select></label><label>Sala<input name="room" defaultValue={editClass?.room}/></label><label>Vagas<input name="capacity" type="number" defaultValue={editClass?.capacity??30}/></label><label>Descrição<textarea name="description" defaultValue={editClass?.description}/></label><button>{editClass?'Salvar alterações':'Cadastrar turma'}</button>{editClass&&<button type="button" className="linkBtn" onClick={()=>setEditClass(null)}>Cancelar edição</button>}
 </form>
 <form className="card" onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget);if(await save('schedule_entries',{class_id:f.get('class_id'),teacher_id:f.get('teacher_id')||null,subject:f.get('subject'),weekday:Number(f.get('weekday')),start_time:f.get('start_time'),end_time:f.get('end_time')},undefined,'Aula cadastrada.'))e.currentTarget.reset()}}>
  <h3>Nova aula na grade</h3><label>Turma<select name="class_id" required>{classes.map(c=><option key={c.id} value={c.id}>{c.name} · {c.shift}</option>)}</select></label><label>Professor<select name="teacher_id"><option value="">Sem professor</option>{teachers.map(t=><option key={t.id} value={t.id}>{t.name} · {t.subject}</option>)}</select></label><label>Disciplina<input name="subject" required/></label><label>Dia<select name="weekday">{days.slice(1).map((d,i)=><option key={d} value={i+1}>{d}</option>)}</select></label><label>Início<input name="start_time" type="time" required/></label><label>Término<input name="end_time" type="time" required/></label><button>Cadastrar aula</button>
 </form>
 <form className="card" key={editEvent?.id??'new-event'} onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget);if(await save('calendar_events',{title:f.get('title'),event_date:f.get('event_date'),category:f.get('category'),description:f.get('description')},editEvent?.id,'Evento salvo.')){setEditEvent(null);e.currentTarget.reset()}}}>
  <h3>{editEvent?'Editar evento':'Novo evento'}</h3><label>Título<input name="title" required defaultValue={editEvent?.title}/></label><label>Data<input name="event_date" type="date" required defaultValue={editEvent?.event_date}/></label><label>Categoria<input name="category" defaultValue={editEvent?.category??'Evento'}/></label><label>Descrição<textarea name="description" defaultValue={editEvent?.description}/></label><button>{editEvent?'Salvar alterações':'Cadastrar evento'}</button>{editEvent&&<button type="button" className="linkBtn" onClick={()=>setEditEvent(null)}>Cancelar edição</button>}
 </form>
 </div>
 <h2>Professores ({teachers.length})</h2><div className="grid">{teachers.map(t=><article className="card" key={t.id}><h3>{t.name}</h3><strong>{t.subject}</strong><p>{t.bio}</p><button onClick={()=>setEditTeacher(t)}>Editar</button> <button className="linkBtn" onClick={()=>remove('teachers',t.id,t.name)}>Excluir</button></article>)}</div>
 <h2>Turmas ({classes.length})</h2><div className="grid">{classes.map(c=><article className="card" key={c.id}><h3>{c.name}</h3><strong>{c.grade_level} · {c.shift}</strong><p>{c.description}</p><button onClick={()=>setEditClass(c)}>Editar</button> <button className="linkBtn" onClick={()=>remove('classes',c.id,c.name)}>Excluir</button></article>)}</div>
 <h2>Aulas na grade ({entries.length})</h2><div className="grid">{entries.map(e=><article className="card" key={e.id}><h3>{e.subject}</h3><p>{classes.find(c=>c.id===e.class_id)?.name} · {days[e.weekday]} {e.start_time.slice(0,5)}–{e.end_time.slice(0,5)}</p><small>{teachers.find(t=>t.id===e.teacher_id)?.name??'Sem professor'}</small><br/><button className="linkBtn" onClick={()=>remove('schedule_entries',e.id,'esta aula')}>Excluir aula</button></article>)}</div>
 <h2>Eventos ({events.length})</h2><div className="grid">{events.map(e=><article className="card" key={e.id}><small>{new Date(e.event_date+'T12:00:00').toLocaleDateString('pt-BR')} · {e.category}</small><h3>{e.title}</h3><p>{e.description}</p><button onClick={()=>setEditEvent(e)}>Editar</button> <button className="linkBtn" onClick={()=>remove('calendar_events',e.id,e.title)}>Excluir</button></article>)}</div>
 </section>
}
export default function App(){return <BrowserRouter><Shell><Routes><Route path="/" element={<Home/>}/><Route path="/professores" element={<Teachers/>}/><Route path="/turmas" element={<Classes/>}/><Route path="/horarios" element={<Schedule/>}/><Route path="/admin" element={<Admin/>}/></Routes></Shell></BrowserRouter>}
