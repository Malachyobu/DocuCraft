import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { FileText, Receipt, FileCheck2, Plus, Download, Printer, Trash2, Search, Settings2, ChevronDown, Menu, X, Check, ArrowUpRight, Building2, Clock3, Wallet, LayoutDashboard, Copy, Eye, Sparkles } from "lucide-react";
import { jsPDF } from "jspdf";
import "./style.css";

const TYPES = [
  { id:"invoice", label:"Invoice", icon:FileText, prefix:"INV" },
  { id:"quotation", label:"Quotation", icon:FileCheck2, prefix:"QUO" },
  { id:"receipt", label:"Receipt", icon:Receipt, prefix:"RCT" }
];
const money = n => new Intl.NumberFormat("en-NG",{style:"currency",currency:"NGN",maximumFractionDigits:2}).format(Number(n)||0);
const today = () => new Date().toISOString().slice(0,10);
const blankDoc = (type="invoice") => ({
  id: crypto.randomUUID(), type, number:`${TYPES.find(t=>t.id===type).prefix}-${String(Date.now()).slice(-5)}`,
  date:today(), dueDate:today(), status:"Draft", currency:"NGN",
  business:"Your Business Name", businessEmail:"hello@yourbusiness.com", businessPhone:"+234 000 000 0000", businessAddress:"Business address",
  client:"Client / Customer Name", clientEmail:"", clientAddress:"Customer address",
  notes:"Thank you for your business.", terms:"Payment is due within 5 days.",
  tax:0, discount:0, items:[{id:crypto.randomUUID(),description:"Professional service",quantity:1,rate:150000}]
});
function App(){
  const [docs,setDocs]=useState(()=>JSON.parse(localStorage.getItem("docucraft-docs")||"[]"));
  const [active,setActive]=useState("dashboard");
  const [doc,setDoc]=useState(()=>blankDoc());
  const [editing,setEditing]=useState(false);
  const [query,setQuery]=useState("");
  const [mobile,setMobile]=useState(false);
  const [toast,setToast]=useState("");
  useEffect(()=>localStorage.setItem("docucraft-docs",JSON.stringify(docs)),[docs]);
  useEffect(()=>{if(toast){const t=setTimeout(()=>setToast(""),2600);return()=>clearTimeout(t)}},[toast]);
  const totals=useMemo(()=>{
    const subtotal=doc.items.reduce((s,i)=>s+(Number(i.quantity)||0)*(Number(i.rate)||0),0);
    const discount=subtotal*(Number(doc.discount)||0)/100;
    const taxable=subtotal-discount;
    const tax=taxable*(Number(doc.tax)||0)/100;
    return {subtotal,discount,tax,total:taxable+tax};
  },[doc]);
  const stats=useMemo(()=>({
    all:docs.length, invoices:docs.filter(d=>d.type==="invoice").length,
    pending:docs.filter(d=>d.type==="invoice"&&d.status!=="Paid").length,
    revenue:docs.filter(d=>d.status==="Paid").reduce((s,d)=>s+(d.total||0),0)
  }),[docs]);
  function notify(s){setToast(s)}
  function newDocument(type){setDoc(blankDoc(type));setEditing(false);setActive("editor");setMobile(false)}
  function editDocument(d){setDoc({...d});setEditing(true);setActive("editor")}
  function saveDoc(){
    const item={...doc,total:totals.total,subtotal:totals.subtotal,updatedAt:new Date().toISOString()};
    setDocs(prev=>editing?prev.map(x=>x.id===item.id?item:x):[item,...prev]);
    setEditing(true);setDoc(item);notify("Document saved successfully.");
  }
  function update(k,v){setDoc(p=>({...p,[k]:v}))}
  function updateItem(id,k,v){setDoc(p=>({...p,items:p.items.map(i=>i.id===id?{...i,[k]:v}:i)}))}
  function addItem(){update("items",[...doc.items,{id:crypto.randomUUID(),description:"New item",quantity:1,rate:0}])}
  function removeItem(id){update("items",doc.items.filter(i=>i.id!==id))}
  function removeDoc(id){setDocs(p=>p.filter(d=>d.id!==id));notify("Document deleted.")}
  function markPaid(id){setDocs(p=>p.map(d=>d.id===id?{...d,status:"Paid"}:d));notify("Payment status updated.")}
  function exportPDF(d=doc, total=totals.total){
    const pdf=new jsPDF({unit:"mm",format:"a4"});
    let y=22;
    pdf.setFont("helvetica","bold");pdf.setFontSize(24);pdf.setTextColor(24,43,75);pdf.text("DOCUCRAFT",18,y);
    pdf.setFontSize(17);pdf.text(d.type.toUpperCase(),192,y,{align:"right"});
    y+=12;pdf.setFontSize(10);pdf.setFont("helvetica","normal");pdf.setTextColor(80);
    pdf.text(d.business||"",18,y);pdf.text(d.number||"",192,y,{align:"right"});y+=6;
    pdf.text(d.businessAddress||"",18,y);pdf.text(`Date: ${d.date||""}`,192,y,{align:"right"});y+=6;
    pdf.text(d.businessEmail||"",18,y);pdf.text(`Due: ${d.dueDate||""}`,192,y,{align:"right"});y+=15;
    pdf.setTextColor(24,43,75);pdf.setFont("helvetica","bold");pdf.text("BILL TO",18,y);y+=6;
    pdf.setFont("helvetica","normal");pdf.setTextColor(65);pdf.text(d.client||"",18,y);y+=5;
    pdf.text(d.clientAddress||"",18,y);y+=13;
    pdf.setFillColor(24,43,75);pdf.rect(18,y,174,9,"F");pdf.setTextColor(255);pdf.setFont("helvetica","bold");pdf.text("Description",21,y+6);pdf.text("Qty",130,y+6);pdf.text("Rate",151,y+6);pdf.text("Amount",189,y+6,{align:"right"});y+=15;
    pdf.setTextColor(55);pdf.setFont("helvetica","normal");
    d.items.forEach(i=>{if(y>260){pdf.addPage();y=20;}pdf.text(String(i.description||"").slice(0,55),21,y);pdf.text(String(i.quantity),130,y);pdf.text(money(i.rate),151,y);pdf.text(money((+i.quantity||0)*(+i.rate||0)),189,y,{align:"right"});y+=9;});
    y+=5;const sub=d.items.reduce((s,i)=>s+(+i.quantity||0)*(+i.rate||0),0);
    const disc=sub*(+d.discount||0)/100, tax=(sub-disc)*(+d.tax||0)/100;
    [["Subtotal",sub],["Discount",disc],["Tax",tax],["Total",total]].forEach(([label,val],idx)=>{pdf.setFont("helvetica",idx===3?"bold":"normal");pdf.setTextColor(idx===3?24:70,idx===3?43:70,idx===3?75:70);pdf.text(label,145,y);pdf.text(money(val),189,y,{align:"right"});y+=7;});
    y+=10;pdf.setFont("helvetica","bold");pdf.text("Notes",18,y);y+=6;pdf.setFont("helvetica","normal");pdf.text(pdf.splitTextToSize(d.notes||"",170),18,y);y+=14;
    pdf.setFont("helvetica","bold");pdf.text("Terms & Conditions",18,y);y+=6;pdf.setFont("helvetica","normal");pdf.text(pdf.splitTextToSize(d.terms||"",170),18,y);
    pdf.save(`${d.number||"document"}.pdf`);
  }
  const filtered=docs.filter(d=>(d.client+" "+d.number+" "+d.type).toLowerCase().includes(query.toLowerCase()));
  return <div className="app-shell">
    <aside className={`sidebar ${mobile?"open":""}`}>
      <div className="brand"><div className="brand-mark">D</div><div><b>docucraft</b><small>DOCUMENT STUDIO</small></div><button className="mobile-close" onClick={()=>setMobile(false)}><X size={18}/></button></div>
      <div className="side-label">WORKSPACE</div>
      <button className={`nav-item ${active==="dashboard"?"active":""}`} onClick={()=>{setActive("dashboard");setMobile(false)}}><LayoutDashboard size={18}/> Overview</button>
      <button className={`nav-item ${active==="documents"?"active":""}`} onClick={()=>{setActive("documents");setMobile(false)}}><FileText size={18}/> My documents <span>{docs.length}</span></button>
      <div className="side-label space">CREATE NEW</div>
      {TYPES.map(t=><button key={t.id} className="nav-item" onClick={()=>newDocument(t.id)}><t.icon size={18}/> {t.label}</button>)}
      <div className="sidebar-bottom"><div className="upgrade-card"><Sparkles size={18}/><b>Make every document count.</b><p>Simple tools for a more professional business.</p></div><div className="profile"><div className="avatar">U</div><div><b>Your workspace</b><small>Free plan</small></div><Settings2 size={17}/></div></div>
    </aside>
    <main className="main">
      <header className="topbar"><button className="menu-btn" onClick={()=>setMobile(true)}><Menu/></button><div className="crumb">Workspace <span>/</span> {active==="editor"?"Document editor":active==="documents"?"My documents":"Overview"}</div><div className="top-actions"><span className="saved-label"><span className="dot"></span> All changes saved locally</span><button className="primary small" onClick={()=>newDocument("invoice")}><Plus size={16}/> Create document</button></div></header>
      {active==="dashboard"&&<section className="page">
        <div className="welcome"><div><div className="eyebrow">YOUR BUSINESS, BETTER DOCUMENTED</div><h1>Good work deserves<br/><em>great paperwork.</em></h1><p>Create professional invoices, quotations and receipts in just a few clicks.</p><button className="primary" onClick={()=>newDocument("invoice")}><Plus size={17}/> Create a document <ArrowUpRight size={16}/></button></div><div className="hero-art"><div className="hero-sheet"><div className="sheet-head"><div className="mini-logo">D</div><span>INVOICE</span></div><div className="sheet-lines"><i/><i/><i/><i/><i/></div><div className="sheet-total"><small>TOTAL DUE</small><b>₦250,000.00</b></div><div className="sheet-stamp">APPROVED</div></div><div className="float-chip"><Check size={15}/> Ready to send</div></div></div>
        <div className="stats-grid">
          <Stat icon={FileText} label="Total documents" value={stats.all} tone="blue"/>
          <Stat icon={Clock3} label="Awaiting payment" value={stats.pending} tone="orange"/>
          <Stat icon={Wallet} label="Paid revenue" value={money(stats.revenue)} tone="green"/>
          <Stat icon={Building2} label="Invoices created" value={stats.invoices} tone="purple"/>
        </div>
        <div className="section-head"><div><h2>Start with a document</h2><p>Choose what you need to create today.</p></div></div>
        <div className="create-grid">{TYPES.map((t,i)=><button className="create-card" key={t.id} onClick={()=>newDocument(t.id)}><div className={`type-icon type-${t.id}`}><t.icon size={22}/></div><div><b>{t.label}</b><p>{["Request payment for products or services.","Send an offer before work begins.","Confirm that a payment was received."][i]}</p></div><ArrowUpRight size={18} className="card-arrow"/></button>)}</div>
        <div className="section-head recent-head"><div><h2>Recent documents</h2><p>Your latest business paperwork.</p></div><button className="text-btn" onClick={()=>setActive("documents")}>View all <ArrowUpRight size={15}/></button></div>
        <DocumentTable docs={docs.slice(0,5)} onEdit={editDocument} onDelete={removeDoc} onPaid={markPaid}/>
      </section>}
      {active==="documents"&&<section className="page"><div className="page-title"><div><div className="eyebrow">YOUR WORKSPACE</div><h1>My documents</h1><p>Manage, edit and keep track of your business documents.</p></div><button className="primary" onClick={()=>newDocument("invoice")}><Plus size={17}/> New document</button></div><div className="toolbar"><div className="searchbox"><Search size={17}/><input placeholder="Search by client, number or type..." value={query} onChange={e=>setQuery(e.target.value)}/></div><span>{filtered.length} documents</span></div><DocumentTable docs={filtered} onEdit={editDocument} onDelete={removeDoc} onPaid={markPaid}/></section>}
      {active==="editor"&&<section className="editor-page">
        <div className="editor-top"><div><button className="back-link" onClick={()=>setActive("documents")}>← Back to documents</button><h1>{editing?"Edit document":"Create a document"}</h1><p>Fill in the details. Your document preview updates as you type.</p></div><div className="editor-actions"><button className="outline" onClick={()=>exportPDF()}><Download size={16}/> Download PDF</button><button className="primary" onClick={saveDoc}><Check size={16}/> Save document</button></div></div>
        <div className="editor-layout">
          <div className="form-panel">
            <div className="panel-section"><h3>Document type</h3><div className="type-tabs">{TYPES.map(t=><button className={doc.type===t.id?"selected":""} key={t.id} onClick={()=>update("type",t.id)}><t.icon size={16}/>{t.label}</button>)}</div></div>
            <div className="panel-section"><h3>Document details</h3><div className="field-grid"><Field label="Document number"><input value={doc.number} onChange={e=>update("number",e.target.value)}/></Field><Field label="Issue date"><input type="date" value={doc.date} onChange={e=>update("date",e.target.value)}/></Field><Field label="Due date"><input type="date" value={doc.dueDate} onChange={e=>update("dueDate",e.target.value)}/></Field><Field label="Status"><select value={doc.status} onChange={e=>update("status",e.target.value)}><option>Draft</option><option>Sent</option><option>Paid</option><option>Overdue</option></select></Field></div></div>
            <div className="panel-section"><h3>Your business</h3><div className="field-grid"><Field label="Business name"><input value={doc.business} onChange={e=>update("business",e.target.value)}/></Field><Field label="Email"><input value={doc.businessEmail} onChange={e=>update("businessEmail",e.target.value)}/></Field><Field label="Phone"><input value={doc.businessPhone} onChange={e=>update("businessPhone",e.target.value)}/></Field><Field label="Address" full><input value={doc.businessAddress} onChange={e=>update("businessAddress",e.target.value)}/></Field></div></div>
            <div className="panel-section"><h3>Customer details</h3><div className="field-grid"><Field label="Customer / company"><input value={doc.client} onChange={e=>update("client",e.target.value)}/></Field><Field label="Customer email"><input value={doc.clientEmail} onChange={e=>update("clientEmail",e.target.value)}/></Field><Field label="Billing address" full><input value={doc.clientAddress} onChange={e=>update("clientAddress",e.target.value)}/></Field></div></div>
            <div className="panel-section"><div className="section-title-row"><h3>Items & services</h3><button className="text-btn" onClick={addItem}><Plus size={15}/> Add item</button></div><div className="items-head"><span>Description</span><span>Qty</span><span>Rate (₦)</span><span></span></div>{doc.items.map(i=><div className="item-row" key={i.id}><input value={i.description} onChange={e=>updateItem(i.id,"description",e.target.value)}/><input type="number" min="0" value={i.quantity} onChange={e=>updateItem(i.id,"quantity",e.target.value)}/><input type="number" min="0" value={i.rate} onChange={e=>updateItem(i.id,"rate",e.target.value)}/><button className="icon-btn danger" onClick={()=>removeItem(i.id)}><Trash2 size={15}/></button></div>)}</div>
            <div className="panel-section"><h3>Adjustments</h3><div className="field-grid"><Field label="Discount (%)"><input type="number" min="0" max="100" value={doc.discount} onChange={e=>update("discount",e.target.value)}/></Field><Field label="Tax / VAT (%)"><input type="number" min="0" value={doc.tax} onChange={e=>update("tax",e.target.value)}/></Field></div></div>
            <div className="panel-section"><h3>Notes & terms</h3><Field label="Notes"><textarea rows="2" value={doc.notes} onChange={e=>update("notes",e.target.value)}/></Field><Field label="Terms and conditions"><textarea rows="2" value={doc.terms} onChange={e=>update("terms",e.target.value)}/></Field></div>
            <div className="editor-bottom"><button className="outline" onClick={()=>exportPDF()}><Download size={16}/> Download PDF</button><button className="primary" onClick={saveDoc}><Check size={16}/> Save document</button></div>
          </div>
          <div className="preview-panel"><div className="preview-label"><Eye size={16}/> LIVE PREVIEW <span> A4 DOCUMENT</span></div><div className="paper"><div className="paper-top"><div><b className="paper-brand">{doc.business||"Your Business"}</b><small>{doc.businessAddress}<br/>{doc.businessEmail}<br/>{doc.businessPhone}</small></div><div className="paper-type"><b>{doc.type.toUpperCase()}</b><small>{doc.number}</small></div></div><div className="paper-meta"><div><small>BILL TO</small><b>{doc.client||"Customer name"}</b><span>{doc.clientAddress}</span><span>{doc.clientEmail}</span></div><div><small>DOCUMENT DATE</small><b>{doc.date}</b><small>DUE DATE</small><b>{doc.dueDate}</b></div></div><div className="paper-table"><div className="paper-th"><span>DESCRIPTION</span><span>QTY</span><span>RATE</span><span>AMOUNT</span></div>{doc.items.map(i=><div className="paper-tr" key={i.id}><span>{i.description}</span><span>{i.quantity}</span><span>{money(i.rate)}</span><b>{money((+i.quantity||0)*(+i.rate||0))}</b></div>)}</div><div className="paper-sums"><div><span>Subtotal</span><b>{money(totals.subtotal)}</b></div><div><span>Discount ({doc.discount||0}%)</span><b>-{money(totals.discount)}</b></div><div><span>Tax ({doc.tax||0}%)</span><b>{money(totals.tax)}</b></div><div className="grand-total"><span>Total</span><b>{money(totals.total)}</b></div></div><div className="paper-notes"><b>Notes</b><p>{doc.notes}</p><b>Terms & conditions</b><p>{doc.terms}</p></div><div className="paper-footer">Thank you for choosing {doc.business||"us"}.</div></div></div>
        </div>
      </section>}
    </main>
    {toast&&<div className="toast"><Check size={17}/>{toast}</div>}
  </div>
}
function Stat({icon:Icon,label,value,tone}){return <div className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={19}/></div><div><small>{label}</small><b>{value}</b></div></div>}
function Field({label,children,full}){return <label className={`field ${full?"full":""}`}><span>{label}</span>{children}</label>}
function DocumentTable({docs,onEdit,onDelete,onPaid}){return <div className="table-wrap"><table><thead><tr><th>DOCUMENT</th><th>CUSTOMER</th><th>DATE</th><th>AMOUNT</th><th>STATUS</th><th></th></tr></thead><tbody>{docs.length===0?<tr><td colSpan="6" className="empty"><div className="empty-icon"><FileText size={24}/></div><b>No documents yet</b><span>Create your first invoice, quotation or receipt to see it here.</span></td></tr>:docs.map(d=><tr key={d.id}><td><div className="doc-name"><div className={`tiny-icon ${d.type}`}><FileText size={16}/></div><div><b>{d.number}</b><small>{d.type}</small></div></div></td><td>{d.client}</td><td>{d.date}</td><td className="amount">{money(d.total||0)}</td><td><span className={`status ${String(d.status).toLowerCase()}`}>{d.status}</span></td><td><div className="row-actions"><button title="Edit" onClick={()=>onEdit(d)}><Eye size={16}/></button>{d.status!=="Paid"&&d.type==="invoice"&&<button title="Mark paid" onClick={()=>onPaid(d.id)}><Check size={16}/></button>}<button title="Delete" onClick={()=>onDelete(d.id)}><Trash2 size={16}/></button></div></td></tr>)}</tbody></table></div>}
createRoot(document.getElementById("root")).render(<App/>);
