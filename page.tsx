"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient, SupabaseClient } from "@supabase/supabase-js";

type Row = Record<string, any>;
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
let client: SupabaseClient | null = null;
if (supabaseUrl && supabaseKey) client = createClient(supabaseUrl, supabaseKey);

const money = (v: any) => "₦" + Number(v || 0).toLocaleString("en-NG");
const today = () => new Date().toISOString().slice(0, 10);

export default function Home() {
  const [session, setSession] = useState<any>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [section, setSection] = useState("Overview");
  const [products, setProducts] = useState<Row[]>([]);
  const [customers, setCustomers] = useState<Row[]>([]);
  const [orders, setOrders] = useState<Row[]>([]);
  const [expenses, setExpenses] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [productForm, setProductForm] = useState({ name:"", sku:"", category:"Trousers", size:"", color:"", cost_price:"", selling_price:"", stock_quantity:"", low_stock_threshold:"2" });
  const [customerForm, setCustomerForm] = useState({ full_name:"", phone:"", address:"" });
  const [expenseForm, setExpenseForm] = useState({ description:"", amount:"", expense_date:today() });
  const [orderForm, setOrderForm] = useState({ customer_id:"", total_amount:"", delivery_fee:"", notes:"" });

  async function loadData() {
    if (!client) return;
    setBusy(true);
    const [p,c,o,e] = await Promise.all([
      client.from("products").select("*").order("created_at", {ascending:false}),
      client.from("customers").select("*").order("created_at", {ascending:false}),
      client.from("orders").select("*").order("created_at", {ascending:false}),
      client.from("expenses").select("*").order("created_at", {ascending:false})
    ]);
    if (p.error || c.error || o.error || e.error) setNotice((p.error || c.error || o.error || e.error)?.message || "Could not load records.");
    setProducts(p.data || []); setCustomers(c.data || []); setOrders(o.data || []); setExpenses(e.data || []);
    setBusy(false);
  }

  useEffect(() => {
    if (!client) return;
    client.auth.getSession().then(({data}) => setSession(data.session));
    const {data: listener} = client.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => { if (session) loadData(); }, [session]);

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    if (!client) return setNotice("Add your Supabase Project URL and Publishable key in hosting environment variables first.");
    setBusy(true); setNotice("");
    const {error} = await client.auth.signInWithPassword({email, password});
    setBusy(false); if (error) setNotice(error.message);
  }

  async function addRecord(table: string, values: Row, reset: () => void) {
    if (!client) return;
    setBusy(true); setNotice("");
    const {error} = await client.from(table).insert(values);
    setBusy(false);
    if (error) setNotice(error.message);
    else { setNotice("Saved successfully."); reset(); loadData(); }
  }

  const revenue = orders.reduce((n,o) => n + Number(o.subtotal ?? (Number(o.total_amount||0)-Number(o.delivery_fee||0))), 0);
  const costs = orders.reduce((n,o) => n + Number(o.total_cost||0), 0);
  const expenseTotal = expenses.reduce((n,e) => n + Number(e.amount||0), 0);
  const lowStock = products.filter(p => Number(p.stock_quantity||0) <= Number(p.low_stock_threshold||0));
  const profitEstimate = revenue - costs - expenseTotal;

  if (!session) return <main className="loginWrap"><section className="loginCard">
    <div className="brandMark">TT</div><p className="eyebrow">PRIVATE OWNER ACCESS</p>
    <h1>THUG <span>THEEM</span></h1><p className="muted">Business Manager</p>
    {!supabaseUrl || !supabaseKey ? <div className="notice">Hosting setup is incomplete. Add the two Supabase environment variables listed in the README before signing in.</div> : null}
    <form onSubmit={signIn} className="stack">
      <label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required placeholder="Your owner email"/></label>
      <label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required placeholder="Your password"/></label>
      <button disabled={busy}>{busy ? "Please wait…" : "Sign in"}</button>
    </form>
    {notice && <p className="notice">{notice}</p>}
    <p className="tiny">Owner-only access · Secured by Supabase authentication</p>
  </section></main>;

  return <main className="shell">
    <aside className="sidebar"><div className="brand"><b>THUG <i>THEEM</i></b><small>BUSINESS MANAGER</small></div>
      <nav>{["Overview","Products & Stock","Customers","Orders","Expenses"].map(s=><button key={s} className={section===s?"nav active":"nav"} onClick={()=>setSection(s)}>{s}</button>)}</nav>
      <button className="logout" onClick={()=>client?.auth.signOut()}>Sign out</button>
    </aside>
    <section className="main">
      <header><div><p className="eyebrow">OWNER WORKSPACE</p><h2>{section}</h2></div><div className="ownerTag">● OWNER</div></header>
      {notice && <div className="notice" onClick={()=>setNotice("")}>{notice}　×</div>}
      {section==="Overview" && <>
        <div className="cards">
          <Metric title="Sales revenue" value={money(revenue)}/><Metric title="Expenses" value={money(expenseTotal)}/><Metric title="Estimated profit" value={money(profitEstimate)}/><Metric title="Products in catalogue" value={products.length}/>
        </div>
        <div className="panel"><div className="panelHead"><h3>Low-stock watch</h3><span>{lowStock.length} items</span></div>
          {lowStock.length ? lowStock.map(p=><div className="line" key={p.id}><b>{p.name}</b><span>{p.stock_quantity} left · alert at {p.low_stock_threshold}</span></div>) : <p className="muted">No products currently below their alert level.</p>}
        </div>
        <div className="panel"><div className="panelHead"><h3>Recent orders</h3><button className="smallBtn" onClick={()=>setSection("Orders")}>View all</button></div>
          {orders.slice(0,5).map(o=><div className="line" key={o.id}><span>Order {String(o.id).slice(0,8)}</span><b>{money(o.total_amount)}</b></div>)}
          {!orders.length && <p className="muted">Your orders will appear here.</p>}
        </div>
      </>}
      {section==="Products & Stock" && <><div className="panel"><h3>Add product</h3><form className="formGrid" onSubmit={e=>{e.preventDefault();addRecord("products",{...productForm,cost_price:Number(productForm.cost_price),selling_price:Number(productForm.selling_price),stock_quantity:Number(productForm.stock_quantity),low_stock_threshold:Number(productForm.low_stock_threshold)},()=>setProductForm({name:"",sku:"",category:"Trousers",size:"",color:"",cost_price:"",selling_price:"",stock_quantity:"",low_stock_threshold:"2"}));}}>
        {Object.entries(productForm).map(([k,v])=><label key={k}>{k.replaceAll("_"," ")}<input value={v} onChange={e=>setProductForm({...productForm,[k]:e.target.value})} required={k!=="sku"&&k!=="color"&&k!=="size"}/></label>)}<button disabled={busy}>Save product</button>
      </form></div><div className="panel"><h3>Stock list</h3><div className="tableWrap"><table><thead><tr><th>Product</th><th>SKU</th><th>Price</th><th>Stock</th></tr></thead><tbody>{products.map(p=><tr key={p.id}><td>{p.name}</td><td>{p.sku||"—"}</td><td>{money(p.selling_price)}</td><td>{p.stock_quantity}</td></tr>)}</tbody></table></div></div></>}
      {section==="Customers" && <><div className="panel"><h3>Add customer</h3><form className="formGrid" onSubmit={e=>{e.preventDefault();addRecord("customers",customerForm,()=>setCustomerForm({full_name:"",phone:"",address:""}));}}>{Object.entries(customerForm).map(([k,v])=><label key={k}>{k.replaceAll("_"," ")}<input value={v} onChange={e=>setCustomerForm({...customerForm,[k]:e.target.value})} required={k==="full_name"}/></label>)}<button disabled={busy}>Save customer</button></form></div><div className="panel"><h3>Customer list</h3>{customers.map(c=><div className="line" key={c.id}><b>{c.full_name||c.name}</b><span>{c.phone||""}</span></div>)}</div></>}
      {section==="Orders" && <><div className="panel"><h3>Record order</h3><form className="formGrid" onSubmit={e=>{e.preventDefault();const delivery=Number(orderForm.delivery_fee||0), total=Number(orderForm.total_amount||0);addRecord("orders",{customer_id:orderForm.customer_id||null,subtotal:total,delivery_fee:delivery,total_amount:total+delivery,status:"pending",payment_status:"unpaid",notes:orderForm.notes},()=>setOrderForm({customer_id:"",total_amount:"",delivery_fee:"",notes:""}));}}><label>Customer<select value={orderForm.customer_id} onChange={e=>setOrderForm({...orderForm,customer_id:e.target.value})}><option value="">Walk-in / not selected</option>{customers.map(c=><option key={c.id} value={c.id}>{c.full_name||c.name}</option>)}</select></label><label>Order amount (₦)<input type="number" min="0" value={orderForm.total_amount} onChange={e=>setOrderForm({...orderForm,total_amount:e.target.value})} required/></label><label>Delivery fee (₦)<input type="number" min="0" value={orderForm.delivery_fee} onChange={e=>setOrderForm({...orderForm,delivery_fee:e.target.value})}/></label><label>Notes<input value={orderForm.notes} onChange={e=>setOrderForm({...orderForm,notes:e.target.value})}/></label><button disabled={busy}>Save order</button></form><p className="tiny">Delivery is recorded separately and added to the amount due. This basic form does not yet attach individual products or deduct stock.</p></div><div className="panel"><h3>Orders</h3>{orders.map(o=><div className="line" key={o.id}><span>{String(o.id).slice(0,8)} · {o.status||"pending"}</span><b>{money(o.total_amount)}</b></div>)}</div></>}
      {section==="Expenses" && <><div className="panel"><h3>Record expense</h3><form className="formGrid" onSubmit={e=>{e.preventDefault();addRecord("expenses",{description:expenseForm.description,amount:Number(expenseForm.amount),expense_date:expenseForm.expense_date},()=>setExpenseForm({description:"",amount:"",expense_date:today()}));}}><label>Description<input value={expenseForm.description} onChange={e=>setExpenseForm({...expenseForm,description:e.target.value})} required/></label><label>Amount (₦)<input type="number" min="0" value={expenseForm.amount} onChange={e=>setExpenseForm({...expenseForm,amount:e.target.value})} required/></label><label>Date<input type="date" value={expenseForm.expense_date} onChange={e=>setExpenseForm({...expenseForm,expense_date:e.target.value})}/></label><button disabled={busy}>Save expense</button></form></div><div className="panel"><h3>Expense history</h3>{expenses.map(x=><div className="line" key={x.id}><span>{x.description}</span><b>{money(x.amount)}</b></div>)}</div></>}
      <footer>THUG THEEM · Private business records · {busy?"Syncing…":"Cloud sync ready"}</footer>
    </section>
  </main>;
}

function Metric({title,value}:{title:string,value:string|number}) { return <div className="metric"><p>{title}</p><strong>{value}</strong></div>; }
