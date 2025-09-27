// FX Exchange POS — Buy/Sell spread-based profit (GitHub Pages + Firestore)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, setPersistence, browserLocalPersistence, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, addDoc, deleteDoc, doc, onSnapshot, serverTimestamp, query, orderBy } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// Config (yours)
const firebaseConfig = {
  apiKey: "AIzaSyBkd7-HCBC39f7w4LvZNar-y7nYuw5durs",
  authDomain: "exchange-service-pos.firebaseapp.com",
  projectId: "exchange-service-pos",
  storageBucket: "exchange-service-pos.firebasestorage.app",
  messagingSenderId: "365840758107",
  appId: "1:365840758107:web:9047af741a8b756cb9967e",
  measurementId: "G-2XY6Q65FG2"
};

// Init
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
setPersistence(auth, browserLocalPersistence);

// DOM helpers
const $=(s)=>document.querySelector(s);
const fmt=(n,min=2)=>(n??0).toLocaleString(undefined,{minimumFractionDigits:min,maximumFractionDigits:2});

// Elements
const whoami=$('#whoami'); const staffName=$('#staffName');
const btnLogin=$('#btnLogin'); const btnLogout=$('#btnLogout'); const btnTheme=$('#btnTheme');
const rateSellMmkPerThb=$('#rateSellMmkPerThb'); const rateSellThbPer100k=$('#rateSellThbPer100k');
const rateBuyMmkPerThb=$('#rateBuyMmkPerThb'); const rateBuyThbPer100k=$('#rateBuyThbPer100k');
const rateDateTime=$('#rateDateTime'); const spread=$('#spread');

const txType=$('#txType'); const thbAmount=$('#thbAmount'); const mmkAmount=$('#mmkAmount'); const profitMmk=$('#profitMmk'); const mmkLabel=$('#mmkLabel');
const note=$('#note'); const btnCompute=$('#btnCompute'); const btnSave=$('#btnSave'); const btnReset=$('#btnReset');
const btnExportCSV=$('#btnExportCSV'); const btnExportViewCSV=$('#btnExportViewCSV'); const search=$('#search'); const tblBody=$('#tbl tbody');
// Invoice
const invoice=$('#invoice'); const invoiceCard=$('#invoiceCard'); const btnPrint=$('#btnPrint'); const btnSavePNG=$('#btnSavePNG'); const btnCloseInv=$('#btnCloseInv');
const iType=$('#iType'); const iThb=$('#iThb'); const iMmk=$('#iMmk'); const iSell=$('#iSell'); const iBuy=$('#iBuy'); const iSpread=$('#iSpread'); const iProfit=$('#iProfit'); const iNote=$('#iNote');
const invDate=$('#invDate'); const invStaff=$('#invStaff'); const invType=$('#invType');

// Theme
const state={theme:localStorage.getItem('theme')||'dark',rows:[],user:null};
function applyTheme(){ if(state.theme==='light') document.body.classList.add('light'); else document.body.classList.remove('light'); }
applyTheme(); btnTheme.addEventListener('click',()=>{ state.theme=state.theme==='light'?'dark':'light'; localStorage.setItem('theme',state.theme); applyTheme(); });

// Rate sync helpers
function syncFromSellMmk(){ const s=parseFloat(rateSellMmkPerThb.value); if(s>0) rateSellThbPer100k.value=(100000/s).toFixed(2); syncSpread(); }
function syncFromSellThb(){ const t=parseFloat(rateSellThbPer100k.value); if(t>0) rateSellMmkPerThb.value=(100000/t).toFixed(2); syncSpread(); }
function syncFromBuyMmk(){ const b=parseFloat(rateBuyMmkPerThb.value); if(b>0) rateBuyThbPer100k.value=(100000/b).toFixed(2); syncSpread(); }
function syncFromBuyThb(){ const t=parseFloat(rateBuyThbPer100k.value); if(t>0) rateBuyMmkPerThb.value=(100000/t).toFixed(2); syncSpread(); }
function syncSpread(){ const s=parseFloat(rateSellMmkPerThb.value)||0; const b=parseFloat(rateBuyMmkPerThb.value)||0; spread.value=(s-b).toFixed(2); }

rateSellMmkPerThb.addEventListener('input', syncFromSellMmk);
rateSellThbPer100k.addEventListener('input', syncFromSellThb);
rateBuyMmkPerThb.addEventListener('input', syncFromBuyMmk);
rateBuyThbPer100k.addEventListener('input', syncFromBuyThb);

// Compute
function compute(){
  const type=txType.value; const thb=parseFloat(thbAmount.value)||0;
  const sell=parseFloat(rateSellMmkPerThb.value)||0; const buy=parseFloat(rateBuyMmkPerThb.value)||0;
  if(!thb || !sell || !buy){ return; }
  const spr = sell - buy;
  if(type==='SELL_THB'){ // we sell THB; customer pays sell rate
    mmkAmount.value = (thb * sell).toFixed(2);
  } else { // BUY_THB; we pay buy rate
    mmkAmount.value = (thb * buy).toFixed(2);
  }
  profitMmk.value = (thb * spr).toFixed(2);
}
btnCompute.addEventListener('click', compute);
thbAmount.addEventListener('keydown', e=>{ if(e.key==='Enter') compute(); });
txType.addEventListener('change', ()=>{
  mmkLabel.textContent = txType.value==='SELL_THB' ? 'Customer pays (MMK)' : 'We pay (MMK)';
  compute();
});

// Auth modal
const authModal=$('#authModal'); const btnCloseModal=$('#btnCloseModal'); const email=$('#email'); const password=$('#password'); const isSignup=$('#isSignup'); const btnAuthSubmit=$('#btnAuthSubmit');
btnLogin.addEventListener('click',()=>{ authModal.classList.remove('hide'); email.focus(); });
btnCloseModal.addEventListener('click',()=> authModal.classList.add('hide'));
btnAuthSubmit.addEventListener('click', async ()=>{
  try{
    const em=email.value.trim(); const pw=password.value;
    if(!em || !pw){ alert('Enter email and password.'); return; }
    if(isSignup.checked) await createUserWithEmailAndPassword(auth, em, pw);
    else await signInWithEmailAndPassword(auth, em, pw);
    authModal.classList.add('hide'); email.value=''; password.value=''; isSignup.checked=false;
  }catch(e){
    alert('Login error: '+e.message+'\nTips: Enable Email/Password in Firebase Auth and add your GitHub Pages domain to Authorized domains.');
  }
});
btnLogout.addEventListener('click', async ()=>{ try{ await signOut(auth);}catch(e){ alert(e.message);} });

// Auth state
let unsub=null;
onAuthStateChanged(auth, user=>{
  state.user=user;
  if(user){
    whoami.textContent = user.email ? `Signed in: ${user.email}` : `Signed in`;
    btnLogin.classList.add('hide'); btnLogout.classList.remove('hide');
    startRecordsListener();
  } else {
    whoami.textContent = 'Signed out';
    btnLogin.classList.remove('hide'); btnLogout.classList.add('hide');
    stopRecordsListener(); state.rows=[]; render();
  }
});

// Firestore
function startRecordsListener(){
  if(unsub) unsub();
  const qy=query(collection(db,'records'), orderBy('createdAt','desc'));
  unsub=onSnapshot(qy,(snap)=>{ state.rows=snap.docs.map(d=>({id:d.id,...d.data()})); render(); },
    (err)=> alert('Read error: '+err.message));
}
function stopRecordsListener(){ if(unsub){unsub(); unsub=null;} }

// Save
btnSave.addEventListener('click', async ()=>{
  if(!state.user){ alert('Please login first.'); return; }
  try{
    compute();
    const row={
      createdAt:serverTimestamp(),
      rateDateTime:rateDateTime.value||new Date().toISOString(),
      sellMmkPerThb:parseFloat(rateSellMmkPerThb.value)||0,
      buyMmkPerThb:parseFloat(rateBuyMmkPerThb.value)||0,
      spreadMmkPerThb:parseFloat(spread.value)||0,
      type:txType.value,
      thb:parseFloat(thbAmount.value)||0,
      mmk:parseFloat(mmkAmount.value)||0,
      profitMmk:parseFloat(profitMmk.value)||0,
      note:note.value||'',
      staff:staffName.value||'-',
      uid:state.user.uid
    };
    await addDoc(collection(db,'records'), row); resetTx();
  }catch(e){ alert('Save failed: '+e.message); }
});
function resetTx(){ thbAmount.value=''; mmkAmount.value=''; profitMmk.value=''; note.value=''; }

// Delete
async function delRow(id){ if(!state.user){ alert('Please login first.'); return; } if(!confirm('Delete this record?')) return;
  try{ await deleteDoc(doc(db,'records',id)); }catch(e){ alert('Delete failed: '+e.message); } }

// Render
function filteredRows(){ const q=(search.value||'').toLowerCase();
  return state.rows.filter(r=> !q || (r.note||'').toLowerCase().includes(q) || (r.staff||'').toLowerCase().includes(q) || (r.type||'').toLowerCase().includes(q) );
}
function render(){ const rows=filteredRows(); tblBody.innerHTML='';
  rows.forEach((r,i)=>{ const tr=document.createElement('tr'); const dt=r.rateDateTime?new Date(r.rateDateTime).toLocaleString():'';
    tr.innerHTML=`
      <td>${i+1}</td><td>${dt}</td><td>${r.type==='SELL_THB'?'Sell THB':'Buy THB'}</td>
      <td>${fmt(r.thb)}</td><td>${fmt(r.mmk)}</td><td>${fmt(r.sellMmkPerThb)}</td><td>${fmt(r.buyMmkPerThb)}</td>
      <td>${fmt(r.spreadMmkPerThb)}</td><td>${fmt(r.profitMmk)}</td>
      <td>${r.staff||''}</td><td>${r.note||''}</td>
      <td><button class="btn" data-inv="${r.id}">Open</button></td>
      <td><button class="btn ghost" data-del="${r.id}">✕</button></td>`;
    tblBody.appendChild(tr);
  });
}
search.addEventListener('input',render);

// Table actions
tblBody.addEventListener('click',(e)=>{
  const inv=e.target.getAttribute('data-inv'); const del=e.target.getAttribute('data-del');
  if(inv) openInvoice(inv); if(del) delRow(del);
});

// Invoice
function openInvoice(id){ const r=state.rows.find(x=>x.id===id); if(!r) return;
  invDate.textContent=`Date: ${r.rateDateTime?new Date(r.rateDateTime).toLocaleString():''}`;
  invStaff.textContent=`Staff: ${r.staff||''}`;
  invType.textContent=`Type: ${r.type==='SELL_THB'?'Sell THB to customer':'Buy THB from customer'}`;
  iType.textContent = r.type==='SELL_THB'?'Sell THB':'Buy THB';
  iThb.textContent = fmt(r.thb);
  iMmk.textContent = fmt(r.mmk);
  iSell.textContent = fmt(r.sellMmkPerThb);
  iBuy.textContent = fmt(r.buyMmkPerThb);
  iSpread.textContent = fmt(r.spreadMmkPerThb);
  iProfit.textContent = fmt(r.profitMmk);
  iNote.textContent = r.note || '-';
  invoice.classList.remove('hide');
  btnPrint.onclick=()=>window.print(); btnSavePNG.onclick=async()=>{
    if(!window.html2canvas){ alert('html2canvas not loaded.'); return; }
    const canvas=await html2canvas(invoiceCard); const a=document.createElement('a'); a.download=`invoice_${id}.png`; a.href=canvas.toDataURL('image/png'); a.click();
  };
}
btnCloseInv.addEventListener('click',()=> invoice.classList.add('hide'));

// CSV
function toCSV(rows){ const header=['Date','Type','THB','MMK','SELL_MMK_per_THB','BUY_MMK_per_THB','Spread','Profit_MMK','Staff','Note'];
  const body=rows.map(r=>[ r.rateDateTime?new Date(r.rateDateTime).toLocaleString().replace(/,/g,' '):'', r.type, r.thb, r.mmk, r.sellMmkPerThb, r.buyMmkPerThb, r.spreadMmkPerThb, r.profitMmk, r.staff||'', (r.note||'').replace(/"/g,'""') ]);
  const lines=[header.join(','), ...body.map(cols=> cols.map(v=> typeof v==='string' && v.includes(',')?`"${v}"`:v).join(',')) ]; return lines.join('\n'); }
function download(name,text){ const blob=new Blob([text],{type:'text/csv;charset=utf-8;'}); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000); }
btnExportCSV.addEventListener('click',()=> download('fx_records_all.csv', toCSV(state.rows)));
btnExportViewCSV.addEventListener('click',()=> download('fx_records_view.csv', toCSV(filteredRows())));

// Defaults
if(!rateDateTime.value){ const now=new Date(); const pad=(n)=>String(n).padStart(2,'0'); rateDateTime.value=`${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`; }
rateSellMmkPerThb.value='125.00'; syncFromSellMmk();
rateBuyMmkPerThb.value='124.00'; syncFromBuyMmk();
