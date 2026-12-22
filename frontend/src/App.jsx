import React, { useEffect, useMemo, useState } from 'react';
import { Link, Routes, Route, useNavigate, useParams } from 'react-router-dom';

const API = 'http://localhost:5000/api';
const token = () => localStorage.getItem('wanderly_token');
const savedUser = () => JSON.parse(localStorage.getItem('wanderly_user') || 'null');

async function api(path, options = {}) {
  const response = await fetch(API + path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token() ? { Authorization: `Bearer ${token()}` } : {}),
      ...(options.headers || {})
    }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'Something went wrong');
  return data;
}
function useLoad(path) {
  const [data, setData] = useState([]);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  useEffect(() => { api(path).then(setData).catch(e => setError(e.message)); }, [path, reload]);
  return { data, error, refresh: () => setReload(x => x + 1) };
}
function Header() {
  const [user, setUser] = useState(savedUser());
  useEffect(() => {
    const update = () => setUser(savedUser());
    window.addEventListener('storage', update);
    return () => window.removeEventListener('storage', update);
  }, []);
  function logout() {
    localStorage.removeItem('wanderly_token'); localStorage.removeItem('wanderly_user');
    window.location.href = '/';
  }
  return <header><Link className="brand" to="/">WANDERLY</Link><nav>
    <Link to="/">Home</Link><Link to="/destinations">Destinations</Link><Link to="/packages">Packages</Link>
    <Link to="/favorites">Favorites</Link><Link to="/contact">Contact</Link>
    {user ? <><Link to="/profile">My Profile</Link>{user.role === 'admin' && <Link to="/admin">Admin</Link>}<button className="small" onClick={logout}>Logout</button></> : <Link to="/login">Login</Link>}
  </nav></header>;
}
function Home() {
  const { data: destinations } = useLoad('/destinations');
  const { data: packages } = useLoad('/packages');
  return <><section className="hero"><div><p className="eyebrow">DISCOVER • EXPLORE • EXPERIENCE</p><h1>Your next journey<br/>starts here.</h1><p>Find beautiful destinations and memorable travel packages.</p><Link className="btn" to="/destinations">Explore destinations</Link></div></section>
    <main className="wrap"><h2>Why travel with Wanderly?</h2><div className="tiles"><div>✈️<h3>Curated trips</h3><p>Explore hand-picked travel ideas.</p></div><div>🏝️<h3>Beautiful places</h3><p>Find your next favourite destination.</p></div><div>💬<h3>Easy inquiries</h3><p>Contact our team for trip details.</p></div></div>
    <h2>Popular destinations</h2><div className="cards">{destinations.slice(0,3).map(d=><DestinationCard key={d.id} item={d}/>)}</div>
    <h2>Travel packages</h2><div className="cards">{packages.slice(0,3).map(p=><PackageCard key={p.id} item={p}/>)}</div></main></>;
}
function DestinationCard({item}) {
  const [fav, setFav] = useState((JSON.parse(localStorage.getItem('wanderly_favs') || '[]')).includes(item.id));
  function toggle() { const ids = JSON.parse(localStorage.getItem('wanderly_favs') || '[]'); const next = ids.includes(item.id) ? ids.filter(x=>x!==item.id) : [...ids,item.id]; localStorage.setItem('wanderly_favs',JSON.stringify(next)); setFav(!fav); }
  return <article className="card">{item.image_url && <img src={item.image_url} alt={item.name}/>}<div className="pad"><h3>{item.name}</h3><p className="muted">{item.location}</p><p>{item.description}</p><div className="actions"><Link className="btn" to={`/destinations/${item.id}`}>View details</Link><button className="ghost" onClick={toggle}>{fav?'♥ Saved':'♡ Favorite'}</button></div></div></article>;
}
function Destinations() {
  const {data, error} = useLoad('/destinations');
  const [query,setQuery]=useState(''); const [place,setPlace]=useState('all');
  const places=useMemo(()=>['all',...new Set(data.map(d=>d.location))],[data]);
  const filtered=data.filter(d=>(`${d.name} ${d.location} ${d.description||''}`).toLowerCase().includes(query.toLowerCase()) && (place==='all'||d.location===place));
  return <main className="wrap"><h1>Explore Destinations</h1><div className="filters"><input placeholder="Search destinations..." value={query} onChange={e=>setQuery(e.target.value)}/><select value={place} onChange={e=>setPlace(e.target.value)}>{places.map(p=><option key={p} value={p}>{p==='all'?'All locations':p}</option>)}</select></div>{error&&<p className="error">{error}</p>}<div className="cards">{filtered.map(d=><DestinationCard key={d.id} item={d}/>)}</div>{!filtered.length&&<p>No destinations found.</p>}</main>;
}
function DestinationDetails() {
  const {id}=useParams(); const {data,error}=useLoad('/destinations'); const item=data.find(d=>String(d.id)===id);
  if(error)return <main className="wrap error">{error}</main>; if(!item)return <main className="wrap"><p>Loading destination details...</p></main>;
  return <main className="wrap detail">{item.image_url&&<img src={item.image_url} alt={item.name}/>}<div><p className="eyebrow">DESTINATION GUIDE</p><h1>{item.name}</h1><h3>{item.location}</h3><p>{item.description}</p><p>Discover local experiences, plan your travel dates and explore packages for this destination.</p><Link className="btn" to="/packages">View travel packages</Link></div></main>;
}
function Favorites() {
  const {data,error}=useLoad('/destinations'); const ids=JSON.parse(localStorage.getItem('wanderly_favs')||'[]'); const items=data.filter(d=>ids.includes(d.id));
  return <main className="wrap"><h1>Your Favorites</h1>{error&&<p>{error}</p>}<div className="cards">{items.map(d=><DestinationCard key={d.id} item={d}/>)}</div>{!items.length&&<p>No favorites saved yet. Browse destinations and tap Favorite.</p>}</main>;
}
function Packages() {
  const {data,error}=useLoad('/packages'); const [sort,setSort]=useState('default'); const [max,setMax]=useState('');
  let items=[...data]; if(max)items=items.filter(p=>Number(p.price)<=Number(max)); if(sort==='low')items.sort((a,b)=>a.price-b.price); if(sort==='high')items.sort((a,b)=>b.price-a.price);
  return <main className="wrap"><h1>Travel Packages</h1><div className="filters"><select value={sort} onChange={e=>setSort(e.target.value)}><option value="default">Recommended order</option><option value="low">Price: Low to High</option><option value="high">Price: High to Low</option></select><input type="number" min="0" placeholder="Maximum budget (₹)" value={max} onChange={e=>setMax(e.target.value)}/></div>{error&&<p className="error">{error}</p>}<div className="cards">{items.map(p=><PackageCard key={p.id} item={p}/>)}</div>{!items.length&&<p>No packages match your filter.</p>}</main>;
}
function PackageCard({ item: p }) {
  const [msg, setMsg] = useState('');
  const [travelDate, setTravelDate] = useState('');

  async function book() {
    setMsg('');

    if (!token()) {
      setMsg('Please login first to book.');
      return;
    }

    if (!travelDate) {
      setMsg('Please select your travel date.');
      return;
    }

    try {
      const r = await api('/bookings', {
        method: 'POST',
        body: JSON.stringify({
          package_id: p.id,
          travel_date: travelDate
        })
      });

      setMsg(r.message);
      setTravelDate('');
    } catch (e) {
      setMsg(e.message);
    }
  }

  return (
    <article className="card pad">
      <span className="pill">{p.duration || 'Flexible dates'}</span>
      <h3>{p.title}</h3>
      <p>{p.destination_name || ''}</p>
      <p>{p.description}</p>
      <h2>₹{Number(p.price).toLocaleString('en-IN')}</h2>

      <label>Select Travel Date</label>
      <input
        type="date"
        min={new Date().toLocaleDateString('en-CA')}
        value={travelDate}
        onChange={e => setTravelDate(e.target.value)}
      />

      <button onClick={book}>Request booking</button>

      {msg && <p className="notice">{msg}</p>}
    </article>
  );
}
function Contact() {
  const [form,setForm]=useState({name:'',email:'',message:''}),[msg,setMsg]=useState('');
  async function submit(e){e.preventDefault();try{const r=await api('/inquiries',{method:'POST',body:JSON.stringify(form)});setMsg(r.message);setForm({name:'',email:'',message:''});}catch(e){setMsg(e.message);}}
  return <main className="wrap narrow"><h1>Contact / Inquiry</h1><p>Tell us what kind of trip you are planning.</p><form onSubmit={submit}><input required placeholder="Your name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/><input required type="email" placeholder="Email address" value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/><textarea required placeholder="Your message" value={form.message} onChange={e=>setForm({...form,message:e.target.value})}/><button>Submit inquiry</button></form>{msg&&<p>{msg}</p>}</main>;
}
function Login() {
  const [mode,setMode]=useState('login'),[form,setForm]=useState({name:'',email:'',password:''}),[msg,setMsg]=useState('');const nav=useNavigate();
  async function submit(e){e.preventDefault();try{if(mode==='register'){const r=await api('/auth/register',{method:'POST',body:JSON.stringify(form)});setMsg(r.message+' Please login.');setMode('login');}else{const r=await api('/auth/login',{method:'POST',body:JSON.stringify({email:form.email,password:form.password})});localStorage.setItem('wanderly_token',r.token);localStorage.setItem('wanderly_user',JSON.stringify(r.user));nav(r.user.role==='admin'?'/admin':'/profile');window.dispatchEvent(new Event('storage'));}}catch(e){setMsg(e.message);}}
  return <main className="wrap narrow"><h1>{mode==='login'?'Login':'Create account'}</h1><div className="switch"><button className="ghost" onClick={()=>{setMode('login');setMsg('');}}>Login</button><button className="ghost" onClick={()=>{setMode('register');setMsg('');}}>Register</button></div><form onSubmit={submit}>{mode==='register'&&<input required placeholder="Full name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/>}<input required type="email" placeholder="Email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/><input required minLength="6" type="password" placeholder="Password (min 6 characters)" value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/><button>{mode==='login'?'Login':'Register'}</button></form>{msg&&<p>{msg}</p>}<p className="muted">Admin uses the credentials configured in backend/.env.</p></main>;
}
function Profile() {
  const user=savedUser(); const [bookings,setBookings]=useState([]),[msg,setMsg]=useState('');
  useEffect(()=>{if(user?.role==='user')api('/bookings/mine').then(setBookings).catch(e=>setMsg(e.message));},[]);
  if(!user)return <main className="wrap"><h1>Please login</h1><Link to="/login">Login here</Link></main>;
  return <main className="wrap"><h1>My Profile</h1><section className="profile"><p><b>Name:</b> {user.name}</p><p><b>Email:</b> {user.email}</p><p><b>Account type:</b> {user.role}</p></section>{user.role==='user'&&<><h2>My Bookings</h2>{msg&&<p>{msg}</p>}<ul>{bookings.map(b=><li key={b.id}>{b.package_title} — {b.status} {b.travel_date||''}</li>)}</ul>{!bookings.length&&!msg&&<p>No bookings yet.</p>}</>}</main>;
}
function Admin() {
  const [users,setUsers]=useState([]),[inquiries,setInquiries]=useState([]),[bookings,setBookings]=useState([]),[destinations,setDestinations]=useState([]),[packages,setPackages]=useState([]),[msg,setMsg]=useState('');
  const [dest,setDest]=useState({name:'',location:'',description:'',image_url:''}); const [pkg,setPkg]=useState({title:'',destination_id:'',duration:'',price:'',description:''});
  async function load(){try{const [u,i,b,d,p]=await Promise.all(['/admin/users','/admin/inquiries','/admin/bookings','/destinations','/packages'].map(x=>api(x)));setUsers(u);setInquiries(i);setBookings(b);setDestinations(d);setPackages(p);}catch(e){setMsg(e.message);}}
  useEffect(()=>{load();},[]);
  async function addDestination(e){e.preventDefault();try{await api('/destinations',{method:'POST',body:JSON.stringify(dest)});setDest({name:'',location:'',description:'',image_url:''});setMsg('Destination added.');load();}catch(e){setMsg(e.message);}}
  async function deleteDestination(id){if(!window.confirm('Delete this destination?'))return;try{await api(`/destinations/${id}`,{method:'DELETE'});load();}catch(e){setMsg(e.message);}}
  async function addPackage(e){e.preventDefault();try{await api('/packages',{method:'POST',body:JSON.stringify(pkg)});setPkg({title:'',destination_id:'',duration:'',price:'',description:''});setMsg('Package added.');load();}catch(e){setMsg(e.message);}}
  async function status(id,value){try{await api(`/admin/bookings/${id}`,{method:'PATCH',body:JSON.stringify({status:value})});load();}catch(e){setMsg(e.message);}}
  return <main className="wrap"><h1>Admin Dashboard</h1>{msg&&<p className="notice">{msg}</p>}<div className="stats"><div><b>{users.length}</b>Users</div><div><b>{inquiries.length}</b>Inquiries</div><div><b>{bookings.length}</b>Bookings</div><div><b>{destinations.length}</b>Destinations</div></div>
  <h2>Manage Destinations</h2><form className="admin-form" onSubmit={addDestination}><input required placeholder="Destination name" value={dest.name} onChange={e=>setDest({...dest,name:e.target.value})}/><input required placeholder="Location" value={dest.location} onChange={e=>setDest({...dest,location:e.target.value})}/><input placeholder="Image URL" value={dest.image_url} onChange={e=>setDest({...dest,image_url:e.target.value})}/><textarea placeholder="Description" value={dest.description} onChange={e=>setDest({...dest,description:e.target.value})}/><button>Add destination</button></form><ul>{destinations.map(d=><li key={d.id}>{d.name} — {d.location} <button className="danger small" onClick={()=>deleteDestination(d.id)}>Delete</button></li>)}</ul>
  <h2>Manage Packages</h2><form className="admin-form" onSubmit={addPackage}><input required placeholder="Package title" value={pkg.title} onChange={e=>setPkg({...pkg,title:e.target.value})}/><select value={pkg.destination_id} onChange={e=>setPkg({...pkg,destination_id:e.target.value})}><option value="">Choose destination</option>{destinations.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select><input placeholder="Duration" value={pkg.duration} onChange={e=>setPkg({...pkg,duration:e.target.value})}/><input required type="number" min="0" placeholder="Price" value={pkg.price} onChange={e=>setPkg({...pkg,price:e.target.value})}/><textarea placeholder="Description" value={pkg.description} onChange={e=>setPkg({...pkg,description:e.target.value})}/><button>Add package</button></form><ul>{packages.map(p=><li key={p.id}>{p.title} — ₹{p.price}</li>)}</ul>
  <h2>Bookings</h2><ul>{bookings.map(b=><li key={b.id}>{b.user_name} — {b.package_title} — {b.status} <select value={b.status} onChange={e=>status(b.id,e.target.value)}><option value="pending">Pending</option><option value="confirmed">Confirmed</option><option value="cancelled">Cancelled</option></select></li>)}</ul>
  <h2>Inquiries</h2><ul>{inquiries.map(i=><li key={i.id}>{i.name} ({i.email}): {i.message}</li>)}</ul><h2>Registered Users</h2><ul>{users.map(u=><li key={u.id}>{u.name} — {u.email} ({u.role})</li>)}</ul></main>;
}
export default function App(){return <><Header/><Routes><Route path="/" element={<Home/>}/><Route path="/destinations" element={<Destinations/>}/><Route path="/destinations/:id" element={<DestinationDetails/>}/><Route path="/packages" element={<Packages/>}/><Route path="/favorites" element={<Favorites/>}/><Route path="/contact" element={<Contact/>}/><Route path="/login" element={<Login/>}/><Route path="/profile" element={<Profile/>}/><Route path="/admin" element={<Admin/>}/><Route path="*" element={<main className="wrap"><h1>Page not found</h1><Link to="/">Go home</Link></main>}/></Routes><footer>© 2026 Wanderly Travel Portal · Explore the world with confidence</footer></>}
