import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowUpRight, Building2, ChartNoAxesCombined, Handshake, Mail, MapPin, Phone, LogOut, Trash2 } from 'lucide-react'
import { supabase, hasSupabase } from './lib/supabase'
import PartnerIA from './components/PartnerIA'
import './styles.css'

const fallbackProperties = [
  { id:'demo', title:'Terreno estratégico en zona premium', description:'Oportunidad ideal para desarrollo residencial, comercial o mixto.', price:'Consultar', location:'Neuquén, Argentina', area:'260 m²', status:'Disponible', category:'Desarrollo' }
]

function Logo(){return <a className="logo" href="#inicio"><span className="logoMark">NB</span><span className="logoText">CAPITAL</span></a>}

function Navbar({setPage}){return <header className="navbar"><Logo/><nav><button onClick={()=>setPage('home')}>Inicio</button><a href="#servicios">Servicios</a><a href="#oportunidades">Oportunidades</a><a href="#contacto">Contacto</a></nav><button className="navButton" onClick={()=>setPage('admin')}>CRM IA</button></header>}

function Home({setPage}) {
  const [properties, setProperties] = useState(fallbackProperties)
  useEffect(()=>{async function load(){if(!hasSupabase)return; const {data}=await supabase.from('properties').select('*').order('created_at',{ascending:false}); if(data?.length)setProperties(data)} load()},[])
  return <>
    <Navbar setPage={setPage}/>
    <main>
      <section id="inicio" className="hero"><div className="heroTexture"/><div className="heroContent"><p className="eyebrow">NB Capital Real Estate • Partner IA</p><h1>Creamos oportunidades de inversión.</h1><p>Una firma de negocios inmobiliarios con captación inteligente, análisis estratégico y seguimiento comercial potenciado por IA.</p><div className="heroActions"><a className="primaryButton" href="#contacto">Presentar oportunidad <ArrowUpRight size={18}/></a><button className="secondaryButton" onClick={()=>setPage('admin')}>Ver CRM IA</button></div></div></section>
      <section id="servicios" className="section"><div className="sectionTitle centered"><p className="eyebrow">Servicios</p><h2>Operaciones inmobiliarias con estrategia.</h2></div><div className="cards">{[[<Building2/>, 'Comercialización premium','Representamos activos estratégicos.'],[<ChartNoAxesCombined/>, 'Inversores','Analizamos rentabilidad, riesgo y potencial.'],[<Handshake/>, 'Desarrollo de negocios','Conectamos propietarios, empresas y desarrolladores.']].map(([icon,title,text])=><article className="card" key={title}><div className="cardIcon">{icon}</div><h3>{title}</h3><p>{text}</p></article>)}</div></section>
      <section id="oportunidades" className="section opportunities"><div className="sectionTitle centered"><p className="eyebrow">Oportunidades</p><h2>Portfolio disponible.</h2></div><div className="propertyGrid">{properties.map(p=><article className="propertyCard" key={p.id}><div className="propertyImage">{p.cover_url?<img src={p.cover_url}/>:<span>NB</span>}</div><div className="propertyBody"><div className="propertyMeta"><span>{p.category}</span><span>{p.status}</span></div><h3>{p.title}</h3><p>{p.description}</p><div className="propertyInfo"><span>{p.location}</span><span>{p.area}</span><strong>{p.price}</strong></div></div></article>)}</div></section>
      <section id="contacto" className="contact"><div className="contactBox"><div><p className="eyebrow">Contacto</p><h2>Hablemos de la próxima oportunidad.</h2><p>Presentá un activo, desarrollo o inversión para analizarlo con NB Capital Real Estate.</p></div><div className="contactItems"><a href="mailto:geronimo@nbcapital.com"><Mail size={18}/>geronimo@nbcapital.com</a><a href="mailto:jonas@nbcapital.com"><Mail size={18}/>jonas@nbcapital.com</a><a href="tel:+541112345678"><Phone size={18}/>+54 11 1234 5678</a><span><MapPin size={18}/>Argentina</span></div></div></section>
    </main><PartnerIA/></>
}

function Admin({setPage}) {
  const [session,setSession]=useState(null),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[leads,setLeads]=useState([]),[message,setMessage]=useState('')
  useEffect(()=>{if(!hasSupabase)return; supabase.auth.getSession().then(({data})=>setSession(data.session)); const {data:listener}=supabase.auth.onAuthStateChange((_e,s)=>setSession(s)); return()=>listener.subscription.unsubscribe()},[])
  useEffect(()=>{if(session)loadLeads()},[session])
  async function login(e){e.preventDefault(); if(!hasSupabase){setMessage('Falta conectar Supabase.');return} const {error}=await supabase.auth.signInWithPassword({email,password}); setMessage(error?error.message:'')}
  async function loadLeads(){const {data}=await supabase.from('leads').select('*').order('created_at',{ascending:false}); setLeads(data||[])}
  async function deleteLead(id){await supabase.from('leads').delete().eq('id',id); loadLeads()}
  if(!hasSupabase)return <section className="adminPage"><div className="adminBox"><h1>Conectar Supabase</h1><p>Completá .env con tus claves.</p><button className="primaryButton" onClick={()=>setPage('home')}>Volver</button></div></section>
  if(!session)return <section className="adminPage"><form className="adminBox loginBox" onSubmit={login}><h1>CRM IA privado</h1><p>Ingresá para ver leads clasificados por Partner IA.</p><input type="email" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} required/><input type="password" placeholder="Contraseña" value={password} onChange={e=>setPassword(e.target.value)} required/><button className="primaryButton">Entrar</button><button type="button" className="secondaryButton" onClick={()=>setPage('home')}>Volver</button>{message&&<small>{message}</small>}</form></section>
  return <section className="adminPage"><div className="adminHeader"><div><p className="eyebrow">NB Capital CRM</p><h1>Leads IA</h1></div><div className="adminActions"><button className="secondaryButton" onClick={()=>setPage('home')}>Ver web</button><button className="secondaryButton" onClick={()=>supabase.auth.signOut()}><LogOut size={16}/>Salir</button></div></div><div className="leadGrid">{leads.map(lead=><article className={`leadCard ${lead.priority}`} key={lead.id}><div className="leadTop"><strong>{lead.name||'Lead sin nombre'}</strong><span>{lead.score}/100</span></div><p>{lead.summary}</p><div className="leadMeta"><span>Tipo: {lead.client_type}</span><span>Prioridad: {lead.priority}</span><span>Presupuesto: {lead.budget||'-'}</span><span>Zona: {lead.zone||'-'}</span><span>Plazo: {lead.timeline||'-'}</span><span>Tel: {lead.phone||'-'}</span><span>Email: {lead.email||'-'}</span></div><div className="nextAction">{lead.recommended_action}</div><button className="deleteBtn" onClick={()=>deleteLead(lead.id)}><Trash2 size={16}/>Eliminar</button></article>)}</div></section>
}

function App(){const[page,setPage]=useState('home'); return page==='home'?<Home setPage={setPage}/>:<Admin setPage={setPage}/>}
createRoot(document.getElementById('root')).render(<App/>)
