// GitHub Pages + Firestore build — Email/Password Login + Logout
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, setPersistence, browserLocalPersistence, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, addDoc, deleteDoc, doc, onSnapshot, serverTimestamp, query, orderBy } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// Your config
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
const rateThbPer100k=$('#rateThbPer100k'); const rateMmkPerThb=$('#rateMmkPerThb'); const rateDateTime=$('#rateDateTime');
const direction=$('#direction'); const amountSource=$('#amountSource'); const amountTarget=$('#amountTarget');
const checkMoney=$('#checkMoney'); const receiveMoney=$('#receiveMoney'); const profit=$('#profit');
const paymentStatus=$('#paymentStatus'); const note=$('#note');
const btnCompute=$('#btnCompute'); const btnSave=$('#btnSave'); const btnReset=$('#btnReset');
const btnExportCSV=$('#btnExportCSV'); const btnExportViewCSV=$('#btnExportViewCSV'); const search=$('#search'); const tblBody=$('#tbl tbody');
// Invoice
const invoice=$('#invoice'); const invoiceCard=$('#invoiceCard'); const btnPrint=$('#btnPrint'); const btnSavePNG=$('#btnSavePNG'); const btnCloseInv=$('#btnCloseInv');
const invDate=$('#invDate'); const invStaff=$('#invStaff'); const invStatus=$('#invStatus'); const invDir=$('#invDir'); const invSource=$('#invSource');
const invTarget=$('#invTarget'); const invRateA=$('#invRateA'); const invRateB=$('#invRateB'); const invCheck=$('#invCheck'); const invReceive=$('#invReceive');
const invProfit=$('#invProfit'); const invNote=$('#invNote');
// Modal
const authModal=$('#authModal'); const btnCloseModal=$('#btnCloseModal'); const email=$('#email'); const password=$('#password'); const isSignup=$('#isSignup'); const btnAuthSubmit=$('#btnAuthSubmit');

// Theme
const state={theme:localStorage.getItem('theme')||'dark',rows:[],user:null};
function applyTheme(){ if(state.theme==='light') document.body.classList.add('light'); else document.body.classList.remove('light'); }
applyTheme(); btnTheme.addEventListener('click',()=>{ state.theme=state.theme==='light'?'dark':'light'; localStorage.setItem('theme',state.theme); applyTheme(); });

// Rates sync
function syncRates(from){ const A=parseFloat(rateThbPer100k.value); const B=parseFloat(rateMmkPerThb.value);
  if(from==='A' && !isNaN(A) && A>0) rateMmkPerThb.value=(100000/A).toFixed(2);
  if(from==='B' && !isNaN(B) && B>0) rateThbPer100k.value=(100000/B).toFixed(2);
}
rateThbPer100k.addEventListener('input',()=>syncRates('A')); rateMmkPerThb.addEventListener('input',()=>syncRates('B'));
function syncProfit(){ const r=parseFloat(receiveMoney.value)||0; const c=parseFloat(checkMoney.value)||0; profit.value=(r-c).toFixed(2); }
receiveMoney.addEventListener('input',syncProfit); checkMoney.addEventListener('input',syncProfit);
function computeTarget(){ const dir=direction.value; const src=parseFloat(amountSource.value); const A=parseFloat(rateThbPer100k.value); const B=parseFloat(rateMmkPerThb.value);
  if(isNaN(src)) return; if(dir==='MMK_TO_THB'){ if(!isNaN(A)&&A>0) amountTarget.value=(src/100000*A).toFixed(2); else if(!isNaN(B)&&B>0) amountTarget.value=(src/B).toFixed(2);
  } else { if(!isNaN(B)&&B>0) amountTarget.value=(src*B).toFixed(2); else if(!isNaN(A)&&A>0) amountTarget.value=(src*100000/A).toFixed(2); } }
btnCompute.addEventListener('click',computeTarget); amountSource.addEventListener('keydown',e=>{ if(e.key==='Enter') computeTarget(); });

// Auth modal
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
  const q=query(collection(db,'records'), orderBy('createdAt','desc'));
  unsub=onSnapshot(q,(snap)=>{ state.rows=snap.docs.map(d=>({id:d.id,...d.data()})); render(); },
    (err)=> alert('Read error: '+err.message+'\nIf you see "insufficient permissions", login or update your Firestore rules.'));
}
function stopRecordsListener(){ if(unsub){unsub(); unsub=null;} }

// Save
btnSave.addEventListener('click', async ()=>{
  if(!state.user){ alert('Please login first.'); return; }
  try{
    const row={ createdAt:serverTimestamp(), rateDateTime:rateDateTime.value||new Date().toISOString(),
      rateA:parseFloat(rateThbPer100k.value)||0, rateB:parseFloat(rateMmkPerThb.value)||0, dir:direction.value,
      source:parseFloat(amountSource.value)||0, target:parseFloat(amountTarget.value)||0, check:parseFloat(checkMoney.value)||0,
      receive:parseFloat(receiveMoney.value)||0, profit:parseFloat(profit.value)||0, status:paymentStatus.value,
      note:note.value||'', staff:staffName.value||'-', uid:state.user.uid };
    await addDoc(collection(db,'records'), row); resetTx();
  }catch(e){ alert('Save failed: '+e.message); }
});
function resetTx(){ amountSource.value=''; amountTarget.value=''; checkMoney.value=''; receiveMoney.value=''; profit.value=''; note.value=''; }

// Delete
async function delRow(id){ if(!state.user){ alert('Please login first.'); return; } if(!confirm('Delete this record?')) return;
  try{ await deleteDoc(doc(db,'records',id)); }catch(e){ alert('Delete failed: '+e.message); } }

// Render
function filteredRows(){ const q=(search.value||'').toLowerCase();
  return state.rows.filter(r=> !q || (r.note||'').toLowerCase().includes(q) || (r.staff||'').toLowerCase().includes(q) || (r.status||'').toLowerCase().includes(q) || (r.dir||'').toLowerCase().includes(q) );
}
function render(){ const rows=filteredRows(); tblBody.innerHTML='';
  rows.forEach((r,i)=>{ const tr=document.createElement('tr'); const dt=r.rateDateTime?new Date(r.rateDateTime).toLocaleString():'';
    tr.innerHTML=`
      <td>${i+1}</td><td>${dt}</td><td>${r.dir==='MMK_TO_THB'?'MMK→THB':'THB→MMK'}</td>
      <td>${fmt(r.source)}</td><td>${fmt(r.target)}</td><td>${fmt(r.rateA)}</td><td>${fmt(r.rateB)}</td>
      <td>${fmt(r.check)}</td><td>${fmt(r.receive)}</td><td>${fmt((r.receive||0)-(r.check||0))}</td>
      <td>${r.status||''}</td><td>${r.staff||''}</td><td>${r.note||''}</td>
      <td><button class="btn" data-inv="${r.id}">Open</button></td>
      <td><button class="btn ghost" data-del="${r.id}">✕</button></td>`;
    tblBody.appendChild(tr);
  });
}
search.addEventListener('input',render);

tblBody.addEventListener('click',(e)=>{
  const inv=e.target.getAttribute('data-inv'); const del=e.target.getAttribute('data-del');
  if(inv) openInvoice(inv); if(del) delRow(del);
});

// Invoice
function openInvoice(id){ const r=state.rows.find(x=>x.id===id); if(!r) return;
  invDate.textContent=`Date: ${new Date(r.rateDateTime).toLocaleString()}`; invStaff.textContent=`Staff: ${r.staff}`; invStatus.textContent=`Status: ${r.status}`;
  invDir.textContent=r.dir==='MMK_TO_THB'?'MMK → THB':'THB → MMK'; invSource.textContent=fmt(r.source); invTarget.textContent=fmt(r.target);
  invRateA.textContent=fmt(r.rateA); invRateB.textContent=fmt(r.rateB); invCheck.textContent=fmt(r.check); invReceive.textContent=fmt(r.receive);
  invProfit.textContent=fmt((r.receive||0)-(r.check||0)); invNote.textContent=r.note||'-'; invoice.classList.remove('hide');
  btnPrint.onclick=()=>window.print(); btnSavePNG.onclick=async()=>{
    if(!window.html2canvas){ alert('html2canvas not loaded.'); return; }
    const canvas=await html2canvas(invoiceCard); const a=document.createElement('a'); a.download=`invoice_${id}.png`; a.href=canvas.toDataURL('image/png'); a.click();
  };
}
btnCloseInv.addEventListener('click',()=> invoice.classList.add('hide'));

// CSV
function toCSV(rows){ const header=['Date','Direction','Source','Target','Rate_THB_per_100k','Rate_MMK_per_THB','Check','Receive','Profit','Status','Staff','Note'];
  const body=rows.map(r=>[ r.rateDateTime?new Date(r.rateDateTime).toLocaleString().replace(/,/g,' '):'', r.dir, r.source, r.target, r.rateA, r.rateB, r.check, r.receive, ((r.receive||0)-(r.check||0)).toFixed(2), r.status||'', r.staff||'', (r.note||'').replace(/"/g,'""') ]);
  const lines=[header.join(','), ...body.map(cols=> cols.map(v=> typeof v==='string' && v.includes(',')?`"${v}"`:v).join(',')) ]; return lines.join('\n'); }
function download(name,text){ const blob=new Blob([text],{type:'text/csv;charset=utf-8;'}); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000); }
btnExportCSV.addEventListener('click',()=> download('exchange_records_all.csv', toCSV(state.rows)));
btnExportViewCSV.addEventListener('click',()=> download('exchange_records_view.csv', toCSV(filteredRows())));

// Defaults
if(!rateDateTime.value){ const now=new Date(); const pad=(n)=>String(n).padStart(2,'0'); rateDateTime.value=`${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`; }
if(!rateThbPer100k.value && !rateMmkPerThb.value){ rateThbPer100k.value='750'; syncRates('A'); }
