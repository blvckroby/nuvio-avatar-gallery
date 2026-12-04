import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  Search, Copy, Check, Plus, SlidersHorizontal, X, ArrowUpRight,
  Sparkles, Image as ImageIcon, Heart, ShieldCheck, LogIn, LogOut,
  Upload, Link as LinkIcon, CheckCircle2, XCircle, Clock3, Trash2,
  Menu, ChevronDown, ExternalLink, LayoutGrid, CircleHelp
} from 'lucide-react';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = SUPABASE_URL && SUPABASE_KEY ? createClient(SUPABASE_URL, SUPABASE_KEY) : null;
const DEMO_KEY = 'nuvio-gallery-demo-v1';
const categories = ['Tutti', 'Anime', 'Cinema', 'Serie TV', 'Gaming', 'Sport', 'Artistici', 'Minimal', 'Altro'];
const demoAvatars = [
  {id:'a1',name:'Midnight Blue',category:'Artistici',description:'Ritratto notturno dai toni blu e cinematografici.',image_url:'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=700&h=700&fit=crop&crop=faces',status:'approved'},
  {id:'a2',name:'Golden Hour',category:'Artistici',description:'Luce calda e ritratto essenziale.',image_url:'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=700&h=700&fit=crop&crop=faces',status:'approved'},
  {id:'a3',name:'Neon Dreams',category:'Gaming',description:'Estetica neon con atmosfera cyberpunk.',image_url:'https://images.unsplash.com/photo-1535223289827-42f1e9919769?w=700&h=700&fit=crop',status:'approved'},
  {id:'a4',name:'Soft Focus',category:'Minimal',description:'Un look pulito e contemporaneo.',image_url:'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=700&h=700&fit=crop&crop=faces',status:'approved'},
  {id:'a5',name:'Urban Soul',category:'Cinema',description:'Ritratto urbano dal carattere deciso.',image_url:'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=700&h=700&fit=crop&crop=faces',status:'approved'},
  {id:'a6',name:'Monochrome',category:'Minimal',description:'Contrasto delicato in bianco e nero.',image_url:'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=700&h=700&fit=crop&crop=faces',status:'approved'},
  {id:'a7',name:'Electric',category:'Anime',description:'Un ritratto illustrativo ad alto impatto.',image_url:'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=700&h=700&fit=crop&crop=faces',status:'approved'},
  {id:'a8',name:'The Explorer',category:'Sport',description:'Spirito libero e outdoor.',image_url:'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=700&h=700&fit=crop&crop=faces',status:'approved'}
];

function readDemo() {
  try {
    const saved = JSON.parse(localStorage.getItem(DEMO_KEY));
    if (saved) return saved;
  } catch {}
  const initial = { avatars: demoAvatars, favorites: [] };
  localStorage.setItem(DEMO_KEY, JSON.stringify(initial));
  return initial;
}
function saveDemo(data) { localStorage.setItem(DEMO_KEY, JSON.stringify(data)); }
function validUrl(value) { try { const u = new URL(value); return ['http:','https:'].includes(u.protocol); } catch { return false; } }
function readFileAsDataUrl(file) { return new Promise((resolve,reject)=>{ const reader=new FileReader(); reader.onload=()=>resolve(reader.result); reader.onerror=()=>reject(new Error('Impossibile leggere il file selezionato')); reader.readAsDataURL(file); }); }

export default function App() {
  const [avatars,setAvatars] = useState([]);
  const [category,setCategory] = useState('Tutti');
  const [query,setQuery] = useState('');
  const [selected,setSelected] = useState(null);
  const [view,setView] = useState('home');
  const [showSubmit,setShowSubmit] = useState(false);
  const [showLogin,setShowLogin] = useState(false);
  const [session,setSession] = useState(null);
  const [isAdmin,setIsAdmin] = useState(false);
  const [favorites,setFavorites] = useState([]);
  const [toast,setToast] = useState('');
  const [mobileMenu,setMobileMenu] = useState(false);
  const [loading,setLoading] = useState(true);
  const [demoMode] = useState(!supabase);
  const [sort,setSort] = useState('recent');

  const notify = (msg) => { setToast(msg); window.clearTimeout(window.__toastTimer); window.__toastTimer = window.setTimeout(()=>setToast(''),2600); };

  const refresh = async () => {
    if (!supabase) {
      const d = readDemo(); setAvatars(d.avatars); setFavorites(d.favorites || []); setLoading(false); return;
    }
    const { data: { session: s } } = await supabase.auth.getSession();
    setSession(s);
    if (s) {
      const { data: p } = await supabase.from('profiles').select('role').eq('id',s.user.id).maybeSingle();
      setIsAdmin(p?.role === 'admin');
    } else setIsAdmin(false);
    const { data, error } = await supabase.from('avatars').select('*').order('created_at',{ascending:false});
    if (error) notify('Errore nel caricamento del catalogo');
    setAvatars(data || []);
    setLoading(false);
  };
  useEffect(() => {
    refresh();
    if (supabase) {
      const { data: { subscription } } = supabase.auth.onAuthStateChange(() => refresh());
      return () => subscription.unsubscribe();
    }
  }, []);

  const approved = avatars.filter(a=>a.status==='approved');
  const filtered = useMemo(() => {
    let list = view === 'favorites' ? approved.filter(a=>favorites.includes(a.id)) : approved;
    if (category !== 'Tutti') list = list.filter(a=>a.category===category);
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter(a=>(a.name+' '+a.description+' '+a.category).toLowerCase().includes(q));
    }
    return [...list].sort((a,b)=>sort==='az'?a.name.localeCompare(b.name):new Date(b.created_at||0)-new Date(a.created_at||0));
  },[avatars,category,query,view,favorites,sort]);

  const updateDemo = (fn) => {
    const d = readDemo(); fn(d); saveDemo(d); setAvatars(d.avatars); setFavorites(d.favorites||[]);
  };
  const copyUrl = async (url) => {
    try { await navigator.clipboard.writeText(url); notify('Link copiato negli appunti'); }
    catch { notify('Impossibile copiare automaticamente il link'); }
  };
  const toggleFavorite = (id) => {
    if (!supabase) updateDemo(d=>{ d.favorites = d.favorites.includes(id)?d.favorites.filter(x=>x!==id):[...d.favorites,id]; });
    else setFavorites(p=>p.includes(id)?p.filter(x=>x!==id):[...p,id]);
  };
  const submitAvatar = async (payload) => {
    let imageUrl = payload.image_url;
    if (payload.file) {
      if (!supabase && payload.file.size > 3 * 1024 * 1024) throw new Error('In modalità demo il file deve essere inferiore a 3 MB.');
      if (supabase) {
        const ext = payload.file.name.split('.').pop().toLowerCase();
        const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
        const {error:upErr} = await supabase.storage.from('avatars').upload(path,payload.file,{upsert:false});
        if (upErr) throw upErr;
        const {data} = supabase.storage.from('avatars').getPublicUrl(path);
        imageUrl = data.publicUrl;
      } else imageUrl = await readFileAsDataUrl(payload.file);
    }
    if (!imageUrl) throw new Error('Seleziona un’immagine o inserisci un URL valido.');
    if (!supabase) updateDemo(d=>{d.avatars.unshift({name:payload.name,description:payload.description,category:payload.category,image_url:imageUrl,id:'p'+Date.now(),status:'pending'});});
    else {
      const {error} = await supabase.from('avatars').insert({name:payload.name,description:payload.description,category:payload.category,image_url:imageUrl,status:'pending',submitted_by:session?.user?.id||null});
      if (error) throw error;
      await refresh();
    }
    setShowSubmit(false); notify('Proposta inviata: sarà visibile dopo l’approvazione');
  };

  const updateAvatar = async (id,payload) => {
    let imageUrl = payload.image_url;
    if (payload.file) {
      if (!supabase && payload.file.size > 3 * 1024 * 1024) throw new Error('In modalità demo il file deve essere inferiore a 3 MB.');
      if (supabase) {
        const ext = payload.file.name.split('.').pop().toLowerCase();
        const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
        const {error:upErr} = await supabase.storage.from('avatars').upload(path,payload.file,{upsert:false});
        if (upErr) throw upErr;
        const {data} = supabase.storage.from('avatars').getPublicUrl(path);
        imageUrl = data.publicUrl;
      } else imageUrl = await readFileAsDataUrl(payload.file);
    }
    if (!imageUrl) throw new Error('Seleziona un’immagine o inserisci un URL valido.');
    const changes = {name:payload.name,description:payload.description,category:payload.category,image_url:imageUrl};
    if (!supabase) updateDemo(d=>{d.avatars=d.avatars.map(a=>a.id===id?{...a,...changes}:a);});
    else { const {error}=await supabase.from('avatars').update(changes).eq('id',id); if(error) throw error; await refresh(); }
    notify('Avatar aggiornato');
  };
  const moderate = async (id,status) => {
    if (!supabase) updateDemo(d=>{d.avatars=d.avatars.map(a=>a.id===id?{...a,status}:a);});
    else {
      const {error}=await supabase.from('avatars').update({status,approved_at:status==='approved'?new Date().toISOString():null}).eq('id',id);
      if(error){notify('Operazione non riuscita');return;} await refresh();
    }
    notify(status==='approved'?'Avatar pubblicato':'Proposta aggiornata');
  };
  const removeAvatar = async (id) => {
    if (!confirm('Eliminare definitivamente questo avatar?')) return;
    if (!supabase) updateDemo(d=>{d.avatars=d.avatars.filter(a=>a.id!==id);});
    else { const {error}=await supabase.from('avatars').delete().eq('id',id); if(error){notify('Eliminazione non riuscita');return;} await refresh(); }
    notify('Avatar eliminato');
  };
  const login = async (email,password) => {
    if (!supabase) {
      // Demo only: any non-empty credentials unlock the local moderation preview.
      if (!email.trim() || !password) throw new Error('Inserisci email e password per continuare.');
      setIsAdmin(true); setShowLogin(false); setView('admin'); notify('Accesso demo: le modifiche restano in questo browser'); return;
    }
    const {error}=await supabase.auth.signInWithPassword({email,password}); if(error) throw error;
    setShowLogin(false); await refresh(); setView('admin');
  };
  const logout = async () => { if(supabase) await supabase.auth.signOut(); setSession(null);setIsAdmin(false);setView('home');notify('Sessione terminata'); };

  const openAdmin = () => {
    if (isAdmin) setView('admin');
    else setShowLogin(true);
  };

  return <div className="app-shell">
    <div className="ambient ambient-one"/><div className="ambient ambient-two"/>
    <header className="topbar">
      <a className="brand" href="#" onClick={e=>{e.preventDefault();setView('home');setCategory('Tutti')}}>
        <span className="brand-mark"><Sparkles size={17}/></span><span>NUVIO<span className="brand-light"> / AVATAR GALLERY</span></span>
      </a>
      <nav className={mobileMenu?'nav-links open':'nav-links'}>
        <button className={view==='home'?'nav-active':''} onClick={()=>{setView('home');setMobileMenu(false)}}>Esplora</button>
        <button className={view==='favorites'?'nav-active':''} onClick={()=>{setView('favorites');setMobileMenu(false)}}>Preferiti</button>
        <button onClick={()=>{setShowSubmit(true);setMobileMenu(false)}}>Proponi un avatar <Plus size={14}/></button>
      </nav>
      <div className="header-actions">
        <button className="admin-link" onClick={openAdmin}><ShieldCheck size={15}/><span>{isAdmin?'Dashboard':'Admin'}</span></button>
        <button className="mobile-toggle" onClick={()=>setMobileMenu(v=>!v)}><Menu/></button>
      </div>
    </header>

    {view==='admin' ? <AdminPage avatars={avatars} isAdmin={isAdmin} session={session} onLogin={()=>setShowLogin(true)} onLogout={logout} onModerate={moderate} onDelete={removeAvatar} onEdit={updateAvatar} onBack={()=>setView('home')}/> :
    <>
      <main>
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-dot"/> THE COMMUNITY AVATAR LIBRARY</div>
            <h1>La tua identità.<br/><span>La tua immagine.</span></h1>
            <p className="hero-description">Esplora una raccolta curata di avatar per Nuvio. Trova quello giusto, copia il link e personalizza la tua esperienza.</p>
            <div className="hero-buttons">
              <button className="button button-primary" onClick={()=>document.getElementById('catalogo')?.scrollIntoView({behavior:'smooth'})}>Esplora la galleria <ArrowUpRight size={16}/></button>
              <button className="button button-ghost" onClick={()=>setShowSubmit(true)}>Contribuisci <Plus size={16}/></button>
            </div>
            <div className="hero-meta"><span><strong>{approved.length.toString().padStart(2,'0')}</strong> avatar pubblicati</span><i/> <span>Accesso libero, senza registrazione</span></div>
          </div>
          <div className="hero-art">
            <div className="hero-art-glow"/>
            <div className="hero-photo hero-photo-main"><img src={demoAvatars[0].image_url} alt="Avatar in evidenza"/></div>
            <div className="hero-photo hero-photo-small"><img src={demoAvatars[2].image_url} alt="Anteprima avatar"/></div>
            <div className="floating-label"><span className="live-dot"/> CURATED COLLECTION <b>001—{String(approved.length).padStart(3,'0')}</b></div>
            <div className="art-caption"><span>PERSONALIZE YOUR PROFILE</span><Sparkles size={15}/></div>
          </div>
        </section>

        <section className="catalog-section" id="catalogo">
          <div className="section-heading">
            <div><div className="eyebrow">DISCOVER YOUR LOOK</div><h2>{view==='favorites'?'I tuoi preferiti':'Esplora gli avatar'}<span className="count-pill">{filtered.length}</span></h2></div>
            <div className="sort-control"><SlidersHorizontal size={15}/><select value={sort} onChange={e=>setSort(e.target.value)}><option value="recent">Più recenti</option><option value="az">Nome A–Z</option></select><ChevronDown size={13}/></div>
          </div>
          <div className="toolbar">
            <div className="search-box"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Cerca per nome, categoria o stile..."/>{query&&<button onClick={()=>setQuery('')}><X size={15}/></button>}<kbd>⌘ K</kbd></div>
            <button className="filter-button" onClick={()=>setCategory('Tutti')}><LayoutGrid size={16}/> Tutte le categorie</button>
          </div>
          <div className="category-row">{categories.map(c=><button key={c} className={category===c?'category-chip active':'category-chip'} onClick={()=>setCategory(c)}>{c}</button>)}</div>

          {loading ? <div className="empty-state"><div className="spinner"/><p>Caricamento galleria…</p></div> :
          filtered.length ? <div className="avatar-grid">{filtered.map((a,i)=><AvatarCard key={a.id} avatar={a} index={i} favorite={favorites.includes(a.id)} onOpen={()=>setSelected(a)} onCopy={()=>copyUrl(a.image_url)} onFavorite={()=>toggleFavorite(a.id)}/>)}</div> :
          <div className="empty-state"><div className="empty-icon"><ImageIcon size={25}/></div><h3>Nessun avatar trovato</h3><p>Prova a cambiare ricerca o categoria.</p><button className="button button-ghost" onClick={()=>{setQuery('');setCategory('Tutti');setView('home')}}>Azzera filtri</button></div>}
        </section>
        <section className="contribute-banner"><div className="contribute-icon"><Sparkles/></div><div><div className="eyebrow">MADE BETTER TOGETHER</div><h3>Hai un avatar da condividere?</h3><p>Aiuta la community a crescere: invia la tua immagine e, dopo una rapida verifica, entrerà nella galleria.</p></div><button className="button button-primary" onClick={()=>setShowSubmit(true)}>Proponi un avatar <ArrowUpRight size={16}/></button></section>
      </main>
      <footer><div className="footer-brand">NUVIO <span>/ AVATAR GALLERY</span></div><span>Una raccolta per la community Nuvio.</span><button onClick={()=>setShowSubmit(true)}>Invia un avatar <ArrowUpRight size={13}/></button><span className="copyright">© 2026</span></footer>
    </>}

    {selected&&<AvatarModal avatar={selected} onClose={()=>setSelected(null)} onCopy={()=>copyUrl(selected.image_url)} favorite={favorites.includes(selected.id)} onFavorite={()=>toggleFavorite(selected.id)}/>}
    {showSubmit&&<SubmitModal onClose={()=>setShowSubmit(false)} onSubmit={submitAvatar} notify={notify}/>}
    {showLogin&&<LoginModal onClose={()=>setShowLogin(false)} onLogin={login}/>}
    {toast&&<div className="toast"><CheckCircle2 size={17}/>{toast}</div>}
    {demoMode&&<div className="demo-ribbon"><span/> MODALITÀ DEMO <span className="demo-divider"/> Dati salvati solo su questo browser</div>}
  </div>;
}

function AvatarCard({avatar,index,favorite,onOpen,onCopy,onFavorite}) {
  return <article className="avatar-card" style={{'--delay':`${index*45}ms`}}>
    <button className="card-image" onClick={onOpen} aria-label={`Apri ${avatar.name}`}><img src={avatar.image_url} alt={avatar.name} loading="lazy"/><span className="image-overlay"><span>Visualizza <ArrowUpRight size={15}/></span></span></button>
    <div className="card-info"><div><h3>{avatar.name}</h3><span>{avatar.category}</span></div><button className={favorite?'icon-button favorited':'icon-button'} onClick={onFavorite} aria-label="Aggiungi ai preferiti"><Heart size={17} fill={favorite?'currentColor':'none'}/></button></div>
    <button className="copy-card" onClick={onCopy}><Copy size={14}/> Copia link immagine</button>
  </article>;
}

function AvatarModal({avatar,onClose,onCopy,favorite,onFavorite}) {
  return <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&onClose()}><div className="detail-modal">
    <button className="modal-close" onClick={onClose}><X/></button><div className="detail-image"><img src={avatar.image_url} alt={avatar.name}/></div>
    <div className="detail-content"><div className="eyebrow">AVATAR DETAILS</div><h2>{avatar.name}</h2><span className="detail-category">{avatar.category}</span><p>{avatar.description||'Avatar selezionato dalla community Nuvio.'}</p>
      <div className="url-label"><LinkIcon size={14}/> LINK DIRETTO IMMAGINE</div><div className="url-field"><span>{avatar.image_url}</span><button onClick={onCopy}><Copy size={15}/></button></div>
      <button className="button button-primary full-button" onClick={onCopy}><Copy size={16}/> Copia link per Nuvio</button>
      <button className="text-button" onClick={onFavorite}><Heart size={15} fill={favorite?'currentColor':'none'}/>{favorite?'Rimuovi dai preferiti':'Aggiungi ai preferiti'}</button>
      <p className="micro-note"><CircleHelp size={13}/> Incolla l'URL nel campo avatar di Nuvio.</p>
    </div>
  </div></div>;
}

function SubmitModal({onClose,onSubmit,notify,initialAvatar=null}) {
  const [name,setName]=useState(initialAvatar?.name||''),[description,setDescription]=useState(initialAvatar?.description||''),[category,setCategory]=useState(initialAvatar?.category||'Altro'),[url,setUrl]=useState(initialAvatar?.image_url||''),[file,setFile]=useState(null),[busy,setBusy]=useState(false);
  const editing=Boolean(initialAvatar);
  const fileRef=useRef();
  const submit=async e=>{e.preventDefault();if(!name.trim()||(!file&&!validUrl(url))){notify('Inserisci un nome e un’immagine valida');return;}setBusy(true);try{await onSubmit({name:name.trim(),description:description.trim(),category,image_url:url.trim(),file});}catch(err){notify(err.message||'Errore durante l’invio');}finally{setBusy(false);}};
  return <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&onClose()}><div className="form-modal"><div className="modal-head"><div><div className="eyebrow">COMMUNITY SUBMISSION</div><h2>{editing?'Modifica avatar':'Proponi un avatar'}</h2><p>{editing?'Aggiorna i dettagli e l’immagine dell’avatar.':'Condividi un’immagine con la community.'}</p></div><button className="modal-close inline-close" onClick={onClose}><X/></button></div>
    <form onSubmit={submit}><label>Nome avatar<input required maxLength="60" value={name} onChange={e=>setName(e.target.value)} placeholder="Es. Midnight Blue"/></label>
      <label>Categoria<select value={category} onChange={e=>setCategory(e.target.value)}>{categories.filter(c=>c!=='Tutti').map(c=><option key={c}>{c}</option>)}</select></label>
      <label>Descrizione <span className="optional">OPZIONALE</span><textarea rows="2" maxLength="180" value={description} onChange={e=>setDescription(e.target.value)} placeholder="Descrivi brevemente l'avatar..."/></label>
      <div className="form-divider"><span>IMMAGINE</span></div>
      <button type="button" className="upload-zone" onClick={()=>fileRef.current?.click()}><Upload size={20}/><strong>{file?file.name:(editing?'Sostituisci immagine':'Carica un’immagine')}</strong><span>JPG, PNG, WEBP o GIF · massimo 3 MB in demo</span></button><input ref={fileRef} hidden type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={e=>{const f=e.target.files?.[0];if(f&&f.size>3*1024*1024){notify('In modalità demo il file deve essere inferiore a 3 MB');return;}setFile(f||null);}}/>
      <div className="or-divider">oppure inserisci un URL</div><label className="url-input"><LinkIcon size={15}/><input value={url} onChange={e=>{setUrl(e.target.value);if(e.target.value)setFile(null)}} placeholder="https://..."/></label>
      <p className="form-hint"><ShieldCheck size={14}/> La proposta sarà pubblicata solo dopo la moderazione.</p>
      <button className="button button-primary full-button" disabled={busy}>{busy?(editing?'Salvataggio…':'Invio in corso…'):(editing?'Salva modifiche':'Invia proposta')} <ArrowUpRight size={16}/></button>
    </form>
  </div></div>;
}

function LoginModal({onClose,onLogin}) {
  const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const submit=async e=>{e.preventDefault();setBusy(true);setError('');try{await onLogin(email,password);}catch(err){setError(err.message||'Accesso non riuscito');}finally{setBusy(false);}};
  return <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&onClose()}><div className="login-modal"><button className="modal-close" onClick={onClose}><X/></button><div className="login-icon"><ShieldCheck/></div><div className="eyebrow">RESTRICTED AREA</div><h2>Accesso admin</h2><p>Accedi per gestire le proposte della community.</p><form onSubmit={submit}><label>Email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="admin@email.com"/></label><label>Password<input type="password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="••••••••"/></label>{error&&<div className="error-message">{error}</div>}<button className="button button-primary full-button" disabled={busy}>{busy?'Accesso…':'Accedi'} <LogIn size={15}/></button></form></div></div>;
}

function AdminPage({avatars,isAdmin,session,onLogin,onLogout,onModerate,onDelete,onEdit,onBack}) {
  const [tab,setTab]=useState('pending');
  const [editing,setEditing]=useState(null);
  const pending=avatars.filter(a=>a.status==='pending'),approved=avatars.filter(a=>a.status==='approved'),rejected=avatars.filter(a=>a.status==='rejected');
  const list=tab==='pending'?pending:tab==='approved'?approved:rejected;
  return <><main className="admin-page"><button className="back-link" onClick={onBack}>← Torna alla galleria</button>
    <div className="admin-heading"><div><div className="eyebrow">CONTROL CENTER</div><h1>Dashboard <span>admin.</span></h1><p>Gestisci la raccolta e modera i contributi della community.</p></div>{isAdmin?<button className="button button-ghost" onClick={onLogout}><LogOut size={15}/> Esci</button>:<button className="button button-primary" onClick={onLogin}><LogIn size={15}/> Accedi</button>}</div>
    {!isAdmin?<div className="admin-locked"><ShieldCheck size={30}/><h2>Area riservata</h2><p>{!session ? 'Modalità demo: inserisci qualsiasi email e password per provare la moderazione locale. In produzione servirà un account admin Supabase.' : 'Accedi con un account amministratore per visualizzare e moderare le proposte.'}</p><button className="button button-primary" onClick={onLogin}>Accedi al pannello</button></div>:
    <><div className="stats-grid"><Stat label="In attesa" value={pending.length} icon={<Clock3/>}/><Stat label="Pubblicati" value={approved.length} icon={<CheckCircle2/>}/><Stat label="Rifiutati" value={rejected.length} icon={<XCircle/>}/></div>
      <div className="admin-tabs">{[['pending','In attesa',pending.length],['approved','Pubblicati',approved.length],['rejected','Rifiutati',rejected.length]].map(([k,l,n])=><button key={k} className={tab===k?'selected':''} onClick={()=>setTab(k)}>{l}<span>{n}</span></button>)}</div>
      <div className="admin-list">{list.length?list.map(a=><div className="admin-item" key={a.id}><img src={a.image_url} alt=""/><div className="admin-item-info"><strong>{a.name}</strong><span>{a.category} · {a.description||'Nessuna descrizione'}</span><a href={a.image_url} target="_blank" rel="noreferrer">Apri immagine <ExternalLink size={12}/></a></div><div className="admin-item-actions">{a.status!=='approved'&&<button className="approve-button" onClick={()=>onModerate(a.id,'approved')}><Check size={15}/> Approva</button>}{a.status!=='rejected'&&<button className="reject-button" onClick={()=>onModerate(a.id,'rejected')}><X size={15}/> Rifiuta</button>}<button className="edit-button" onClick={()=>setEditing(a)} title="Modifica avatar"><SlidersHorizontal size={15}/> Modifica</button><button className="delete-button" onClick={()=>onDelete(a.id)} title="Elimina avatar"><Trash2 size={15}/></button></div></div>):<div className="empty-state"><h3>Nessun elemento</h3><p>Non ci sono avatar in questa sezione.</p></div>}</div>
    </>}
  </main>
    {editing&&<SubmitModal initialAvatar={editing} onClose={()=>setEditing(null)} onSubmit={async payload=>{try{await onEdit(editing.id,payload);setEditing(null);}catch(err){window.alert(err.message||'Errore durante il salvataggio');}}} notify={msg=>window.alert(msg)}/>}
  </>;
}
function Stat({label,value,icon}){return <div className="stat-card"><span>{icon}</span><div><strong>{value}</strong><small>{label}</small></div></div>}
