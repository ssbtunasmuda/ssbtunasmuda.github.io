const KEY="simssb_v1";
// Supabase client is configured in supabase-config.js
let supabaseClient=null, currentUser=null, syncTimer=null, applyingRemote=false, cloudSaveChain=Promise.resolve();
const CLOUD_TABLE="simssb_app_state";
const CLOUD_CLIENT_ID=window.crypto?.randomUUID?.()||("tab-"+Date.now()+"-"+Math.random().toString(36).slice(2));
function cloudStatus(message,ok=true){const el=document.querySelector("#cloudStatus");if(el){el.textContent=message;el.style.color=ok?"#16734a":"#b42318"}}
function loginScreen(message="Masuk untuk membuka SIM-SSB"){
 document.querySelector(".sidebar").style.display="none";
 document.querySelector(".main").innerHTML=`<section style="max-width:430px;margin:8vh auto;padding:28px;background:white;border:1px solid #dce5df;border-radius:16px;box-shadow:0 12px 35px #173d3215"><div style="font-size:12px;letter-spacing:2px;color:#557568;font-weight:700">SIM-SSB TUNAS MUDA</div><h1 style="margin:8px 0 4px">Masuk Aplikasi</h1><p style="color:#66756d">${message}</p><form id="loginForm"><label style="display:block;margin:14px 0 6px">Email</label><input class="input" style="width:100%" name="email" type="email" required autocomplete="username"><label style="display:block;margin:14px 0 6px">Password</label><input class="input" style="width:100%" name="password" type="password" required autocomplete="current-password"><button class="btn" style="width:100%;margin-top:20px">Masuk</button><p id="loginError" style="color:#b42318;font-size:13px"></p></form><small style="color:#718078">Akun pengguna dibuat oleh administrator melalui Supabase Authentication.</small><p style="margin:16px 0 0;text-align:center"><a href="./galeri.html" style="color:#236447;font-weight:700">Lihat galeri kegiatan tanpa login ↗</a></p></section>`;
 document.querySelector('#loginForm').addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(e.target);const btn=e.target.querySelector('button');btn.disabled=true;btn.textContent='Memeriksa...';const {error}=await supabaseClient.auth.signInWithPassword({email:f.get('email'),password:f.get('password')});if(error){document.querySelector('#loginError').textContent=error.message;btn.disabled=false;btn.textContent='Masuk';}else{location.reload();}});
}

async function startCloudApp(){
 if(!window.supabase||!window.SIMSSB_CONFIG?.url||!window.SIMSSB_CONFIG?.anonKey){loginScreen('Konfigurasi Supabase belum diisi. Lengkapi file supabase-config.js.');return;}
 supabaseClient=window.supabase.createClient(window.SIMSSB_CONFIG.url,window.SIMSSB_CONFIG.anonKey);
 const {data:{session}}=await supabaseClient.auth.getSession();
 if(!session){loginScreen();return;}
 currentUser=session.user;document.querySelector('.sidebar').style.display='';
 const {data,error}=await supabaseClient.from(CLOUD_TABLE).select('payload').eq('id',1).maybeSingle();
 if(error){loginScreen('Tidak dapat membaca database: '+error.message);return;}
 if(data?.payload){db=normalizeDb(data.payload);localStorage.setItem(KEY,JSON.stringify(db));}
 else {const local=JSON.parse(localStorage.getItem(KEY)||'null');if(local)db=normalizeDb(local);const {error:upErr}=await supabaseClient.from(CLOUD_TABLE).upsert({id:1,payload:db,updated_by:currentUser.id,updated_client:CLOUD_CLIENT_ID});if(upErr){loginScreen('Gagal menyiapkan data awal: '+upErr.message);return;}}
 // Migrasi penilaian bersifat non-destruktif: arsip screening, progres,
 // rekomendasi, dan rapor yang sudah ada tetap dipertahankan.
 db.assessments=Array.isArray(db.assessments)?db.assessments:[];
 db.monthlyAssessments=Array.isArray(db.monthlyAssessments)?db.monthlyAssessments:[];
 db.recommendations=Array.isArray(db.recommendations)?db.recommendations:[];
 db.reports=Array.isArray(db.reports)?db.reports:[];
 const top=document.querySelector('.top-right');top.innerHTML=`<span id="cloudStatus" class="small">● Online</span><span class="small">${esc(currentUser.email||'Pengguna')}</span><button class="btn light" id="exportBtn">Ekspor data</button><button class="btn light" id="logoutBtn">Keluar</button>`;
 document.querySelector('#exportBtn').onclick=exportData;
 document.querySelector('#logoutBtn').onclick=async()=>{await supabaseClient.auth.signOut();location.reload();};
 render();
 supabaseClient.channel('simssb-shared-state').on('postgres_changes',{event:'*',schema:'public',table:CLOUD_TABLE,filter:'id=eq.1'},payload=>{if(payload.new?.updated_client===CLOUD_CLIENT_ID)return;applyingRemote=true;db=normalizeDb(payload.new.payload);localStorage.setItem(KEY,JSON.stringify(db));render();applyingRemote=false;cloudStatus('● Tersinkronisasi');}).subscribe();
 supabaseClient.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_OUT')location.reload();});
}
function linkedPlayerId(record){return String(record?.playerId??record?.player??"");}
function normalizeLinkedRecords(records){
 if(!Array.isArray(records))return [];
 records.forEach(r=>{const id=linkedPlayerId(r);if(id){r.playerId=id;r.player=id;}});
 return records;
}
function normalizeDb(value){const d=value||seed;d.groups=Array.isArray(d.groups)&&d.groups.length?d.groups:['U9','U10','U15'];d.settings={...seed.settings,...(d.settings||{})};d.feeTypes=Array.isArray(d.feeTypes)?d.feeTypes:seed.feeTypes.map(x=>({...x}));d.transactionCategories=Array.isArray(d.transactionCategories)?d.transactionCategories:["SPP / Iuran","Pendaftaran","Donasi / Sponsor","Seragam dan perlengkapan","Sewa lapangan","Transportasi","Konsumsi","Peralatan latihan","Honor pelatih","Administrasi","Lain-lain"];d.bills=Array.isArray(d.bills)?d.bills:[];d.gallery=Array.isArray(d.gallery)?d.gallery:[];d.gallery.forEach(g=>{if(typeof g.isPublic!=="boolean")g.isPublic=false;});d.journalEntries=Array.isArray(d.journalEntries)?d.journalEntries:[];d.accounts=Array.isArray(d.accounts)&&d.accounts.length?d.accounts:DEFAULT_ACCOUNTS.map(x=>({...x}));DEFAULT_ACCOUNTS.forEach(a=>{if(!d.accounts.some(x=>x.code===a.code))d.accounts.push({...a})});['players','sessions','attendance','assessments','monthlyAssessments','recommendations','transactions','reports','matches'].forEach(k=>{if(!Array.isArray(d[k]))d[k]=[]});normalizeLinkedRecords(d.assessments);normalizeLinkedRecords(d.monthlyAssessments);normalizeLinkedRecords(d.reports);d.players.forEach(p=>{p.birthPlace=p.birthPlace||'';p.height=p.height||'';p.weight=p.weight||'';p.foot=p.foot||'';p.parents=p.parents||p.guardian||'';p.photo=p.photo||'';if(p.group&&!d.groups.includes(p.group))d.groups.push(p.group)});d.sessions.forEach(x=>{if(x.group&&!d.groups.includes(x.group))d.groups.push(x.group)});return d;}

const DEFAULT_ACCOUNTS=[{code:"1-100",name:"Kas",type:"Aset"},{code:"1-110",name:"Bank",type:"Aset"},{code:"1-200",name:"Piutang Iuran",type:"Aset"},{code:"1-300",name:"Perlengkapan",type:"Aset"},{code:"2-100",name:"Utang Usaha",type:"Liabilitas"},{code:"3-100",name:"Saldo Dana",type:"Ekuitas"},{code:"4-100",name:"Pendapatan Iuran Siswa",type:"Pendapatan"},{code:"4-200",name:"Pendapatan Pendaftaran",type:"Pendapatan"},{code:"4-300",name:"Donasi dan Sponsor",type:"Pendapatan"},{code:"4-400",name:"Pendapatan Lain-lain",type:"Pendapatan"},{code:"5-100",name:"Beban Operasional",type:"Beban"},{code:"5-200",name:"Beban Perlengkapan Latihan",type:"Beban"},{code:"5-300",name:"Beban Transportasi",type:"Beban"},{code:"5-400",name:"Beban Honor Pelatih",type:"Beban"}];

function accountForTransaction(t){
 const c=String(t.category||"Lain-lain").trim().toLowerCase();
 if(t.type==="Masuk"||t.type==="Pemasukan"){
  if(c.includes("saldo awal")||c.includes("modal awal"))return "3-100";
  if(c.includes("spp")||c.includes("iuran"))return "4-100";
  if(c.includes("daftar"))return "4-200";
  if(c.includes("donasi")||c.includes("sponsor"))return "4-300";
  return "4-400";
 }
 if(c.includes("transport"))return "5-300";
 if(c.includes("honor"))return "5-400";
 if(c.includes("seragam")||c.includes("perlengkapan")||c.includes("peralatan"))return "5-200";
 return "5-100";
}
function createJournalForTransaction(t){
 if(!t||!t.id||db.journalEntries.some(j=>j.sourceTransactionId===t.id))return null;
 const amount=Number(t.amount)||0;
 if(amount<=0)return null;
 const incoming=t.type==="Masuk"||t.type==="Pemasukan";
 const journal={
  id:`j-${t.id}`,date:t.date||today(),number:t.receiptNo||`JU-${String(t.id).slice(0,8)}`,
  note:`${t.note||t.category||"Transaksi"}${t.party?` — ${t.party}`:""}`,
  debitCode:incoming?"1-100":accountForTransaction(t),
  creditCode:incoming?accountForTransaction(t):"1-100",
  amount,createdAt:t.createdAt||new Date().toISOString(),sourceTransactionId:t.id
 };
 db.journalEntries.push(journal);
 return journal;
}
function syncTransactionJournal(t){
 const linked=db.journalEntries.find(j=>j.sourceTransactionId===t.id);
 if(linked)db.journalEntries=db.journalEntries.filter(j=>j.sourceTransactionId!==t.id);
 return createJournalForTransaction(t);
}

const seed={players:[],sessions:[],attendance:[],assessments:[],recommendations:[],transactions:[],journalEntries:[],accounts:DEFAULT_ACCOUNTS.map(x=>({...x})),bills:[],reports:[],groups:["U9","U10","U15"],feeTypes:[{id:"fee-spp",name:"SPP Bulanan",amount:25000,frequency:"monthly",active:true}],settings:{club:"SSB Tunas Muda",subtitle:"Tunjungseto",logo:"",fee:25000,chairName:"",secretaryName:"",treasurerName:"",headCoachName:"",chairSignature:"",secretarySignature:"",treasurerSignature:"",headCoachSignature:""}};
let db=normalizeDb(JSON.parse(localStorage.getItem(KEY)||"null")||seed);
// Data keuangan dimuat apa adanya; tidak ada migrasi otomatis pada transaksi atau jurnal.
const save=()=>{localStorage.setItem(KEY,JSON.stringify(db));if(!supabaseClient||!currentUser||applyingRemote)return;const snapshot=JSON.parse(JSON.stringify(db));clearTimeout(syncTimer);cloudStatus('● Menyimpan...');syncTimer=setTimeout(()=>{cloudSaveChain=cloudSaveChain.then(async()=>{const {error}=await supabaseClient.from(CLOUD_TABLE).upsert({id:1,payload:snapshot,updated_by:currentUser.id,updated_client:CLOUD_CLIENT_ID});if(error){cloudStatus('Gagal sinkron: '+error.message,false);throw error;}cloudStatus('● Online · tersimpan',true);}).catch(error=>{console.error('Sinkronisasi Supabase gagal:',error);});},400);};
const groupOptions=(selected="")=>db.groups.map(g=>`<option value="${esc(g)}" ${g===selected?"selected":""}>${esc(g)}</option>`).join("");
const clubName=()=>db.settings.club||"Nama SSB";
const clubSubtitle=()=>db.settings.subtitle||"";
const officerFields={chair:{label:"Ketua SSB",name:"chairName",signature:"chairSignature"},secretary:{label:"Sekretaris",name:"secretaryName",signature:"secretarySignature"},treasurer:{label:"Bendahara",name:"treasurerName",signature:"treasurerSignature"},coach:{label:"Pelatih Kepala",name:"headCoachName",signature:"headCoachSignature"}};
function officerSignature(role,lead="") {const o=officerFields[role],name=db.settings[o.name]||"",sig=db.settings[o.signature]||"";return `<div class="officer-sign">${lead?`<div>${esc(lead)}</div>`:""}<div>${esc(o.label)}</div>${sig?`<img src="${sig}" alt="Tanda tangan ${esc(o.label)}">`:`<div class="officer-sign-space"></div>`}<b>${esc(name||"................................")}</b></div>`}
function signatureStyles(){return `.officer-sign{width:205px;max-width:100%;text-align:center;display:inline-flex;flex-direction:column;align-items:center;vertical-align:top;margin:20px 12px 0;font-size:12px}.officer-sign img{display:block;width:auto;max-width:155px;height:55px;object-fit:contain;margin:3px auto}.officer-sign-space{height:58px}.officer-sign b{display:block;border-top:1px solid #333;padding:5px 8px 0;min-width:150px}`;}
function refreshBrand(){const name=clubName(),sub=clubSubtitle();document.title=`SIM-SSB ${name}`;const brand=document.querySelector(".brand");if(brand){brand.querySelector("b").textContent=name.toUpperCase();brand.querySelector("small").textContent=(sub?sub+" · ":"")+"SIM-SSB";const crest=brand.querySelector(".crest");crest.innerHTML=db.settings.logo?`<img src="${db.settings.logo}" alt="Logo SSB">`:"SSB";}const eyebrow=document.querySelector(".eyebrow");if(eyebrow)eyebrow.textContent=(name+" "+sub).trim().toUpperCase();const foot=document.querySelector("footer");if(foot)foot.innerHTML=`© <span id="year">${new Date().getFullYear()}</span> ${esc(name)} ${esc(sub)} · SIM-SSB`; }
const $=s=>document.querySelector(s), esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money=n=>new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(Number(n)||0);
const today=()=>new Date().toISOString().slice(0,10);
const VALID_PAGES=["dashboard","players","ranking","groups","attendance","assessment","statistics","matches","recommendations","finance","reports","settings","liveMatch"];
let page=VALID_PAGES.includes(sessionStorage.getItem("simssb_active_page"))?sessionStorage.getItem("simssb_active_page"):"dashboard";
function go(p){page=p;sessionStorage.setItem("simssb_active_page",p);document.querySelectorAll(".nav").forEach(b=>b.classList.toggle("active",b.dataset.page===p));$("#pageTitle").textContent=({dashboard:"Dashboard",players:"Data Pemain",ranking:"Ranking OVR Pemain",attendance:"Absensi",assessment:"Screening Teknis",finance:"Keuangan",reports:"Rapor 3 Bulanan",settings:"Pengaturan",groups:"Kelompok Pemain",statistics:"Statistik Pemain",matches:"Statistik Pertandingan",liveMatch:"Pertandingan Berlangsung"})[p];render()}
$("#nav").addEventListener("click",e=>{let b=e.target.closest("[data-page]");if(b)go(b.dataset.page)});
function stat(label,value,foot){return `<div class="card"><div class="stat-label">${label}</div><div class="stat-value">${value}</div><div class="stat-foot">${foot}</div></div>`}
function render(){save();refreshBrand();document.querySelectorAll(".nav").forEach(b=>b.classList.toggle("active",b.dataset.page===page));const titles={dashboard:"Dashboard",players:"Data Pemain",ranking:"Ranking OVR Pemain",attendance:"Absensi",assessment:"Screening Teknis",finance:"Keuangan",reports:"Rapor 3 Bulanan",settings:"Pengaturan",groups:"Kelompok Pemain",statistics:"Statistik Pemain",matches:"Statistik Pertandingan",liveMatch:"Pertandingan Berlangsung"};$("#pageTitle").textContent=titles[page]||"Dashboard";const root=$("#app");if(page==="dashboard")root.innerHTML=dashboard();if(page==="players")root.innerHTML=playersPage();if(page==="ranking")root.innerHTML=rankingPage();if(page==="groups")root.innerHTML=groupsPage();if(page==="attendance")root.innerHTML=attendancePage();if(page==="assessment")root.innerHTML=screeningPage();if(page==="finance")root.innerHTML=financePage();if(page==="reports")root.innerHTML=reportsPage();if(page==="settings")root.innerHTML=settingsPage();if(page==="statistics")root.innerHTML=statisticsPage();if(page==="matches")root.innerHTML=matchesPage();if(page==="liveMatch")root.innerHTML=liveMatchPage();paginateLongTables(root)}
// Semua tabel daftar di halaman utama otomatis dibatasi 10 baris per halaman.
window.longTablePages=window.longTablePages||{};
function paginateLongTables(root){
 if(!root)return;
 root.querySelectorAll("table").forEach((table,index)=>{
  const tbody=table.tBodies[0];if(!tbody)return;
  const rows=Array.from(tbody.rows),size=10,key=`${page}-${index}`;
  let nav=table.parentElement.querySelector(`:scope > .table-pagination`);
  if(rows.length<=size){if(nav)nav.remove();rows.forEach(r=>r.hidden=false);return;}
  const pages=Math.ceil(rows.length/size);let current=Math.max(0,Math.min(window.longTablePages[key]||0,pages-1));window.longTablePages[key]=current;
  rows.forEach((row,i)=>row.hidden=!(i>=current*size&&i<(current+1)*size));
  if(!nav){nav=document.createElement("div");nav.className="table-pagination";table.insertAdjacentElement("afterend",nav);}
  nav.innerHTML=`<button type="button" class="btn light" data-step="-1" ${current===0?"disabled":""}>‹ Sebelumnya</button><span>Halaman ${current+1} dari ${pages} · ${rows.length} data</span><button type="button" class="btn light" data-step="1" ${current>=pages-1?"disabled":""}>Berikutnya ›</button>`;
  nav.querySelectorAll("button").forEach(button=>button.addEventListener("click",()=>{window.longTablePages[key]=current+Number(button.dataset.step);paginateLongTables(root)}));
 });
}
function dashboard(){
 let active=db.players.filter(p=>p.status==="Aktif"||!p.status).length;
 let att=db.attendance.filter(a=>a.status==="Hadir").length,total=db.attendance.length;
 let inc=db.transactions.filter(t=>t.type==="Masuk").reduce((v,t)=>v+(+t.amount||0),0),out=db.transactions.filter(t=>t.type==="Keluar").reduce((v,t)=>v+(+t.amount||0),0);
 let rate=total?Math.round(att/total*100):0;
 return `<section class="dash-hero"><div><span class="dash-kicker">SISTEM MANAJEMEN SEKOLAH SEPAK BOLA</span><h2>Selamat datang di ${esc(clubName())}</h2><p>Ringkasan administrasi dan perkembangan pembinaan pemain.</p><button class="btn dash-cta" onclick="go('players')">Kelola data pemain <b>→</b></button></div><div class="hero-emblem">${db.settings.logo?`<img src="${db.settings.logo}" alt="Logo SSB">`:`<span>TM</span>`}</div></section>
 <div class="grid stats dash-stats">${stat("Pemain aktif",active,"Pemain terdaftar")}${stat("Sesi latihan",db.sessions.length,"Sesi tercatat")}${stat("Kehadiran",rate+"%",att+" dari "+total+" catatan hadir")}${stat("Saldo kas",money(inc-out),"Pemasukan dikurangi pengeluaran")}</div>
 <div class="grid dash-panels"><div class="card dash-card"><div class="section-head"><div><span class="dash-kicker">DISTRIBUSI</span><h2>Komposisi kelompok</h2></div><span class="muted small">${db.groups.length} kelompok</span></div>${db.groups.map(g=>{let n=db.players.filter(p=>p.group===g&&(p.status==="Aktif"||!p.status)).length;return `<div class="group-line"><div><b>${esc(g)}</b><span>${n} pemain</span></div><div class="bar"><i style="width:${active?n/active*100:0}%"></i></div></div>`}).join("")||`<p class="empty">Belum ada kelompok pemain.</p>`}</div>
 <div class="card dash-card"><div class="section-head"><div><span class="dash-kicker">MONITORING</span><h2>Ringkasan aktivitas</h2></div><span class="activity-mark">●</span></div><div class="activity-list"><div><span class="activity-icon">♟</span><p><b>${db.players.length} profil pemain</b><small>Database pemain</small></p></div><div><span class="activity-icon">◉</span><p><b>${db.assessments.length} penilaian</b><small>Perkembangan pemain</small></p></div><div><span class="activity-icon">✧</span><p><b>${db.recommendations.length} rekomendasi</b><small>Catatan pembinaan</small></p></div><div><span class="activity-icon">▤</span><p><b>${db.reports.length} rapor</b><small>Rapor yang telah dibuat</small></p></div></div></div></div>
 <section class="dash-gallery"><div class="section-head"><div><span class="dash-kicker">GALERI KEGIATAN</span><h2>Kenangan Kegiatan Club</h2><p class="muted small">Kelola foto dan tentukan dokumentasi yang boleh dilihat masyarakat.</p></div><div class="actions"><a class="btn light" href="./galeri.html">Lihat galeri publik</a><button class="btn" onclick="galleryUpload()">＋ Tambah foto kegiatan</button></div></div><div class="gallery-grid">${(db.gallery||[]).slice().sort((a,b)=>(b.createdAt||'').localeCompare(a.createdAt||'')).map(item=>`<article class="gallery-card"><img src="${item.image}" alt="${esc(item.title||'Foto kegiatan SSB')}" loading="lazy"><div class="gallery-caption"><b>${esc(item.title||'Kegiatan SSB')}</b><small>${esc(item.date||'')} ${item.description?`· ${esc(item.description)}`:''}</small><label class="gallery-public-toggle"><input type="checkbox" ${item.isPublic?'checked':''} onchange="setGalleryPublic('${item.id}',this.checked)"> Tampilkan untuk publik</label><small class="gallery-state ${item.isPublic?'is-public':''}">${item.isPublic?'Terlihat tanpa login':'Hanya terlihat oleh pengurus'}</small><button class="gallery-delete" onclick="removeGalleryPhoto('${item.id}')" title="Hapus foto">Hapus</button></div></article>`).join('')||`<div class="gallery-empty"><span>📷</span><b>Belum ada foto kegiatan</b><small>Tambahkan foto latihan, pertandingan, atau acara club agar tampil di dashboard.</small></div>`}</div><p class="muted small" style="margin:12px 0 0">Tautan untuk dibagikan: <a href="./galeri.html" target="_blank" rel="noopener">Halaman Galeri Publik</a></p></section>
 <div class="dash-bottom"><div><span class="dash-kicker">AKSES CEPAT</span><h2>Menu administrasi</h2></div><div class="quick-links"><button onclick="go('attendance')">▣ <span>Absensi</span></button><button onclick="go('assessment')">◉ <span>Penilaian</span></button><button onclick="go('finance')">▥ <span>Keuangan</span></button><button onclick="go('reports')">▤ <span>Rapor pemain</span></button></div></div>`;
}
function galleryUpload(){
 modal("Tambah foto kegiatan",`<form id="galleryForm" class="form-grid"><div class="field full"><label>Judul kegiatan *</label><input class="input" name="title" required maxlength="80" placeholder="Contoh: Latihan bersama kelompok U10"></div><div class="field"><label>Tanggal kegiatan</label><input class="input" type="date" name="date" value="${today()}"></div><div class="field"><label>Foto kegiatan *</label><input class="input" type="file" id="galleryImage" accept="image/png,image/jpeg,image/webp" required><small class="muted small">JPG, PNG, atau WEBP. Maksimal 5 MB; foto akan diperkecil otomatis.</small></div><div class="field full"><label>Keterangan (opsional)</label><textarea class="input" name="description" rows="2" maxlength="180" placeholder="Ceritakan singkat kegiatan ini"></textarea></div><div class="field full"><label class="gallery-public-toggle"><input type="checkbox" name="isPublic"> Publikasikan foto ini agar dapat dilihat siapa saja tanpa login</label><small class="muted small">Centang hanya jika foto sudah mendapat izin orang tua/wali dan layak dibagikan secara umum.</small></div></form>`,saveGalleryPhoto);
}
async function saveGalleryPhoto(){
 const form=$("#galleryForm"),data=new FormData(form),file=$("#galleryImage")?.files?.[0];
 if(!String(data.get('title')||'').trim())return alert('Judul kegiatan wajib diisi.');
 if(!file)return alert('Pilih foto kegiatan terlebih dahulu.');
 if(!file.type.startsWith('image/'))return alert('File harus berupa gambar.');
 if(file.size>5*1024*1024)return alert('Ukuran foto maksimal 5 MB.');
 const btn=$("#modalSubmit");btn.disabled=true;btn.textContent='Memproses foto...';
 try{
  const image=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=()=>reject(new Error('Foto gagal dibaca.'));reader.onload=()=>{const img=new Image();img.onerror=()=>reject(new Error('Format foto tidak dapat dibuka.'));img.onload=()=>{const max=1440,scale=Math.min(1,max/Math.max(img.width,img.height)),canvas=document.createElement('canvas');canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);resolve(canvas.toDataURL('image/jpeg',.78));};img.src=reader.result;};reader.readAsDataURL(file);});
  const item={id:'gal-'+Date.now()+'-'+Math.random().toString(36).slice(2,7),title:String(data.get('title')).trim(),date:String(data.get('date')||''),description:String(data.get('description')||'').trim(),image,isPublic:data.get('isPublic')==='on',createdAt:new Date().toISOString()};
  db.gallery=db.gallery||[];db.gallery.push(item);save();
  if(item.isPublic){const {error}=await upsertPublicGalleryItem(item);if(error){item.isPublic=false;save();throw new Error('Foto tersimpan untuk pengurus, tetapi belum dapat dipublikasikan. Jalankan public-gallery-setup.sql di SQL Editor proyek Supabase yang digunakan aplikasi, tunggu beberapa detik, lalu coba lagi. Detail: '+error.message);}}
  closeModal();render();
 }catch(error){alert(error.message||'Foto gagal disimpan.');btn.disabled=false;btn.textContent='Simpan';}
}
async function upsertPublicGalleryItem(item){if(!supabaseClient)return {error:new Error('Koneksi Supabase belum tersedia.')};return await supabaseClient.from('simssb_public_gallery').upsert({id:item.id,title:item.title,date:item.date||null,description:item.description||'',image:item.image,is_public:true,created_at:item.createdAt||new Date().toISOString()});}
async function setGalleryPublic(id,makePublic){const item=(db.gallery||[]).find(x=>x.id===id);if(!item)return;item.isPublic=!!makePublic;save();if(makePublic){const {error}=await upsertPublicGalleryItem(item);if(error){item.isPublic=false;save();alert('Gagal memublikasikan foto. Tabel Supabase public.simssb_public_gallery belum tersedia atau schema cache belum diperbarui. Jalankan file public-gallery-setup.sql di SQL Editor pada proyek Supabase yang sama dengan aplikasi, lalu tunggu beberapa detik dan coba lagi. Detail: '+error.message);}}else if(supabaseClient){const {error}=await supabaseClient.from('simssb_public_gallery').delete().eq('id',id);if(error){item.isPublic=true;save();alert('Gagal menyembunyikan foto dari publik: '+error.message);}}render();}
async function removeGalleryPhoto(id){const item=(db.gallery||[]).find(x=>x.id===id);if(!item)return;if(!confirm(`Hapus foto "${item.title||'kegiatan'}" dari galeri?`))return;if(supabaseClient){const {error}=await supabaseClient.from('simssb_public_gallery').delete().eq('id',id);if(error)return alert('Foto gagal dihapus dari galeri publik: '+error.message);}db.gallery=db.gallery.filter(x=>x.id!==id);save();render();}

function playerPerformance(p){
 const screening=latestScreening(p.id),stats=screening?screeningStats(screening,p.position):null,ovr=stats?.rating??null;
 return {score:ovr,ovr,month:"",screenDate:screening?.date||"",source:ovr!==null?"OVR hasil screening":"Belum ada screening"};
}
function playerRankings(){
 const players=db.players.filter(p=>p.status!=="Nonaktif"&&p.status!=="Keluar").map(p=>({...p,positionCode:normalizedPosition(p.position),performance:playerPerformance(p)}));
 const groups=[...new Set(players.map(p=>p.positionCode||"Belum diatur"))];
 return groups.map(pos=>{const list=players.filter(p=>(p.positionCode||"Belum diatur")===pos).sort((a,b)=>(b.performance.ovr??-1)-(a.performance.ovr??-1)||a.name.localeCompare(b.name));return {pos,list:list.map((p,i)=>({...p,rank:p.performance.ovr===null?null:i+1}))};});
}
function rankingPanel(){const groups=playerRankings();return `<section class="card ranking-section"><div class="section-head"><div><h3>Ranking OVR Pemain</h3><span class="muted small">Peringkat murni berdasarkan OVR dari hasil screening teknis. Gunakan filter kelompok usia dan posisi untuk menyaring pemain.</span></div><button class="btn light" onclick="go('statistics')">Lihat statistik</button></div>${groups.length?groups.map(g=>`<div class="ranking-group"><h4>${esc(g.pos)} <span>${g.list.length} pemain</span></h4><div class="table-wrap"><table><thead><tr><th>Rank</th><th>Pemain</th><th>Kelompok</th><th>Posisi</th><th>OVR</th><th>Tanggal screening</th><th>Level</th></tr></thead><tbody>${g.list.map(p=>`<tr><td>${p.rank?`<span class="rank-number rank-${p.rank<=3?p.rank:0}">${p.rank}</span>`:`—`}</td><td><b>${esc(p.name)}</b></td><td>${esc(p.group||"—")}</td><td>${esc(p.positionCode||"—")}</td><td><b>${p.performance.ovr??"—"}${p.performance.ovr!==null?"/100":""}</b></td><td>${esc(p.performance.screenDate||"—")}</td><td>${p.performance.ovr===null?"Belum screening":esc(ratingTier(p.performance.ovr))}</td></tr>`).join("")}</tbody></table></div></div>`).join(""):`<p class="empty">Belum ada pemain aktif.</p>`}<p class="muted small">Ranking merupakan alat bantu pemilihan pemain berdasarkan OVR screening, bukan keputusan otomatis susunan pemain.</p></section>`}
function rankingPage(){
 const all=db.players.filter(p=>p.status!=="Nonaktif"&&p.status!=="Keluar"),groups=playerRankings(),rated=all.filter(p=>playerPerformance(p).ovr!==null).length;
 return `<div class="section-head"><div><h2>Ranking OVR Pemain</h2><span class="muted small">Urutkan seluruh pemain atau saring berdasarkan kelompok usia dan posisi bermain.</span></div><button class="btn light" onclick="go('players')">Data pemain</button></div>
 <div class="grid three ranking-summary">${stat("Pemain aktif",all.length,"Semua posisi")}${stat("Sudah memiliki OVR",rated,"Dari screening")}${stat("Belum memiliki OVR",Math.max(0,all.length-rated),"Perlu screening")}</div>
 <div class="card"><div class="toolbar ranking-filters"><select id="rankGroup" onchange="filterRanking()"><option value="">Semua kelompok usia</option>${groupOptions()}</select><select id="rankPosition" onchange="filterRanking()"><option value="">Semua posisi</option>${PLAYER_POSITIONS.map(([p,n])=>`<option value="${p}">${p} · ${n}</option>`).join("")}</select><select id="rankSort" onchange="filterRanking()"><option value="desc">OVR tertinggi</option><option value="asc">OVR terendah</option></select></div><div class="table-wrap"><table><thead><tr><th>Rank</th><th>Nama pemain</th><th>Kelompok</th><th>Posisi</th><th>OVR</th><th>Screening terakhir</th><th>Level</th></tr></thead><tbody id="rankingRows">${rankingRows(all)}</tbody></table></div></div><p class="muted small">Contoh: pilih kelompok U9 dan posisi RW untuk menampilkan hanya pemain U9 yang bermain sebagai RW. Ranking hanya membandingkan pemain dengan OVR screening yang tersedia.</p>`;
}
function rankingRows(players){
 const sort=$("#rankSort")?.value||"desc",list=players.map(p=>({...p,positionCode:normalizedPosition(p.position),performance:playerPerformance(p)})).sort((a,b)=>{const av=a.performance.ovr??(sort==="desc"?-1:101),bv=b.performance.ovr??(sort==="desc"?-1:101);return (sort==="desc"?bv-av:av-bv)||a.name.localeCompare(b.name)});
 let rank=0;return list.map(p=>{if(p.performance.ovr!==null)rank++;return `<tr><td>${p.performance.ovr===null?"—":`<span class="rank-number rank-${rank<=3?rank:0}">${rank}</span>`}</td><td><b>${esc(p.name)}</b></td><td>${esc(p.group||"—")}</td><td>${esc(p.positionCode||"—")}</td><td><b>${p.performance.ovr??"—"}${p.performance.ovr!==null?"/100":""}</b></td><td>${esc(p.performance.screenDate||"—")}</td><td>${p.performance.ovr===null?"Belum screening":esc(ratingTier(p.performance.ovr))}</td></tr>`}).join("")||`<tr><td colspan="7" class="empty">Tidak ada pemain sesuai filter.</td></tr>`;
}
function filterRanking(){
 const group=$("#rankGroup")?.value||"",pos=$("#rankPosition")?.value||"";
 const players=db.players.filter(p=>p.status!=="Nonaktif"&&p.status!=="Keluar"&&(!group||p.group===group)&&(!pos||normalizedPosition(p.position)===pos));
 $("#rankingRows").innerHTML=rankingRows(players);
}
function playersPage(){return `<div class="section-head"><div><h2>Database Pemain</h2><span class="muted small">Biodata dan informasi wali</span></div><div class="actions"><button class="btn light" onclick="downloadPlayerTemplate()">Unduh Template Excel</button><button class="btn light" onclick="printAllPlayerCards()">Cetak Kartu Aktif</button><button class="btn light" onclick="document.getElementById('playerImportFile').click()">Import Excel</button><button class="btn" onclick="playerForm()">+ Tambah pemain</button><input id="playerImportFile" type="file" accept=".xlsx,.xls,.csv" hidden onchange="importPlayersExcel(this)"></div></div><div class="notice" style="margin-bottom:14px">Import pemain melalui file Excel (.xlsx/.xls). Isi kolom <b>Nama</b> dan <b>Kelompok</b>; kolom lainnya boleh dikosongkan. Posisi dapat diisi dengan kode GK, CB, RB, LB, DMF, CMF, AMF, RMF, LMF, RW, LW, ST, atau CF. Data baru akan ditambahkan tanpa menimpa data pemain yang sudah ada.</div><div class="toolbar"><input class="input" id="searchPlayer" placeholder="Cari nama / nomor induk..." oninput="filterPlayers()"><select id="groupFilter" onchange="filterPlayers()"><option value="">Semua kelompok</option>${groupOptions()}</select></div><div class="card table-wrap"><table><thead><tr><th>No. Induk</th><th>Nama</th><th>Kelompok</th><th>Posisi</th><th>Tanggal lahir</th><th>Wali / WhatsApp</th><th>Status</th><th>Aksi</th></tr></thead><tbody id="playerRows">${playerRows(db.players)}</tbody></table></div>${rankingPanel()}`}

function groupsPage(){return `<div class="section-head"><div><h2>Kelompok Pemain</h2><span class="muted small">Kelola kelompok usia SSB</span></div><button class="btn" onclick="groupForm()">+ Tambah kelompok</button></div><div class="card table-wrap"><table><thead><tr><th>Nama kelompok</th><th>Pemain aktif</th><th>Total pemain</th><th>Sesi latihan</th><th>Aksi</th></tr></thead><tbody>${db.groups.map(g=>{let all=db.players.filter(p=>p.group===g),active=all.filter(p=>p.status!=="Nonaktif").length,sessions=db.sessions.filter(s=>s.group===g).length;return `<tr><td><span class="pill">${esc(g)}</span></td><td>${active}</td><td>${all.length}</td><td>${sessions}</td><td><button class="btn danger" onclick="removeGroup('${esc(g).replace(/'/g,"\\'")}')">Hapus</button></td></tr>`}).join("")||`<tr><td colspan="5" class="empty">Belum ada kelompok pemain.</td></tr>`}</tbody></table></div>`}

const PLAYER_COLUMNS=["No Induk","Nama","Kelompok","Tempat Lahir","Tanggal Lahir","Sekolah / Kelas","Nama Wali","WhatsApp Wali","Alamat","Posisi Bermain","Tinggi Badan (cm)","Berat Badan (kg)","Kaki Terkuat","Status"];
function downloadPlayerTemplate(){
 if(!window.XLSX)return alert("Fitur Excel belum termuat. Periksa koneksi internet lalu muat ulang aplikasi.");
 const rows=[PLAYER_COLUMNS,["TM-2026-0001","Nama Pemain","U9","Kebumen","2016-05-20","SD Negeri 1","Nama Wali","081234567890","Tunjungseto","ST",140,35,"Kanan","Aktif"]];
 const ws=XLSX.utils.aoa_to_sheet(rows);
 ws["!cols"]=[{wch:18},{wch:28},{wch:14},{wch:20},{wch:16},{wch:22},{wch:24},{wch:20},{wch:32},{wch:20},{wch:19},{wch:19},{wch:16},{wch:14}];
 ws["!autofilter"]={ref:`A1:N${rows.length}`};ws["!freeze"]={xSplit:0,ySplit:1};
 const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,"Data Pemain");
 const guide=XLSX.utils.aoa_to_sheet([["PETUNJUK PENGISIAN TEMPLATE"],["Kolom wajib: Nama dan Kelompok."],["Tanggal Lahir gunakan format YYYY-MM-DD (contoh: 2016-05-20)."],["Status: Aktif, Nonaktif, atau Keluar."],["No Induk boleh kosong; sistem akan membuat nomor otomatis."],["Foto pemain dan logo tidak diimpor dari Excel. Unggah melalui profil pemain dan Pengaturan."]]);
 guide["!cols"]=[{wch:105}];XLSX.utils.book_append_sheet(wb,guide,"Petunjuk");
 XLSX.writeFile(wb,"Template_Data_Pemain_SSB_Tunas_Muda.xlsx");
}
function importPlayersExcel(input){
 const file=input.files&&input.files[0];if(!file)return;
 if(!window.XLSX){alert("Fitur Excel belum termuat. Periksa koneksi internet lalu muat ulang aplikasi.");input.value="";return}
 const reader=new FileReader();
 reader.onload=e=>{
  try{
   const wb=XLSX.read(e.target.result,{type:"array",cellDates:true});
   const ws=wb.Sheets[wb.SheetNames[0]];const rows=XLSX.utils.sheet_to_json(ws,{defval:"",raw:false});
   if(!rows.length)throw new Error("File Excel tidak memiliki baris data.");
   const norm=v=>String(v??"").trim().toLowerCase().replace(/[ _/-]+/g,"");
   const pick=(row,...keys)=>{for(const k of keys){const found=Object.keys(row).find(h=>norm(h)===norm(k));if(found!==undefined)return String(row[found]??"").trim()}return ""};
   let added=0,skipped=0,errors=[];
   rows.forEach((r,i)=>{
    const name=pick(r,"Nama","Nama Lengkap"),group=pick(r,"Kelompok","Kelompok Usia","Group");
    if(!name&&!group)return;
    if(!name||!group){skipped++;errors.push(`Baris ${i+2}: Nama atau Kelompok kosong`);return}
    const code=pick(r,"No Induk","Nomor Induk","Kode");
    if(code&&db.players.some(p=>String(p.code).toLowerCase()===code.toLowerCase())){skipped++;errors.push(`Baris ${i+2}: No Induk ${code} sudah terdaftar`);return}
    let birth=pick(r,"Tanggal Lahir","Tanggal lahir");
    if(birth&&/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(birth)){const [a,b,c]=birth.split("/");birth=`${c}-${b.padStart(2,"0")}-${a.padStart(2,"0")}`}
    if(birth&&/^\d{4}-\d{2}-\d{2}T/.test(birth))birth=birth.slice(0,10);
    if(!db.groups.includes(group))db.groups.push(group);
    db.players.push({id:crypto.randomUUID(),code:code||`TM-${new Date().getFullYear()}-${String(db.players.length+1).padStart(4,"0")}`,name,group,birthPlace:pick(r,"Tempat Lahir","Kota Lahir"),birth,school:pick(r,"Sekolah / Kelas","Sekolah","Kelas"),guardian:pick(r,"Nama Wali","Wali"),parents:pick(r,"Nama Wali","Wali"),phone:pick(r,"WhatsApp Wali","WhatsApp","No HP","Telepon"),address:pick(r,"Alamat"),position:pick(r,"Posisi Bermain","Posisi"),height:pick(r,"Tinggi Badan (cm)","Tinggi Badan","Tinggi"),weight:pick(r,"Berat Badan (kg)","Berat Badan","Berat"),foot:pick(r,"Kaki Terkuat","Kaki"),status:pick(r,"Status")||"Aktif",photo:""});added++;
   });
   save();render();alert(`Import selesai.\nBerhasil ditambahkan: ${added} pemain\nDilewati: ${skipped} baris${errors.length?"\n\nCatatan:\n"+errors.slice(0,10).join("\n"):""}`);
  }catch(err){alert("Gagal membaca file Excel: "+err.message)}
  input.value="";
 };
 reader.onerror=()=>{alert("File gagal dibaca.");input.value=""};reader.readAsArrayBuffer(file);
}

function playerRows(list){return list.length?list.map(p=>`<tr><td>${esc(p.code)}</td><td><button class="link-name" onclick="playerDetail('${p.id}')">${esc(p.name)}</button><div class="muted small">${esc(p.school||"")}</div></td><td><span class="pill">${esc(p.group)}</span></td><td><b>${esc(normalizedPosition(p.position)||"—")}</b></td><td>${esc(p.birth||"—")}</td><td>${esc(p.guardian||"—")}<div class="muted small">${esc(p.phone||"")}</div></td><td>${esc(p.status||"Aktif")}</td><td><div class="actions"><button onclick="playerForm('${p.id}')">Edit</button><button onclick="printPlayerCard('${p.id}')">Kartu</button><button onclick="removePlayer('${p.id}')">Hapus</button></div></td></tr>`).join(""):`<tr><td colspan="8" class="empty">Belum ada data pemain.</td></tr>`}
function filterPlayers(){let q=$("#searchPlayer").value.toLowerCase(),g=$("#groupFilter").value;$("#playerRows").innerHTML=playerRows(db.players.filter(p=>(!g||p.group===g)&&(`${p.name} ${p.code} ${p.position||""}`.toLowerCase().includes(q))));paginateLongTables($("#app"))}
function modal(title,body,submit,label="Simpan"){
 $("#modalRoot").innerHTML=`<div class="modal-back" onclick="if(event.target===this)closeModal()"><div class="modal" role="dialog" aria-modal="true"><h2 class="modal-title">${title}</h2><div class="modal-body">${body}</div><div class="modal-actions"><button class="btn light" onclick="closeModal()">Batal</button><button class="btn" id="modalSubmit">${label}</button></div></div></div>`;
 $("#modalSubmit").onclick=submit;
}
function closeModal(){$("#modalRoot").innerHTML=""}
function playerForm(id){
 let p=db.players.find(x=>x.id===id)||{};
 const section=(title,desc,fields)=>`<section class="player-form-section"><div class="player-form-section-head"><h3>${title}</h3><p>${desc}</p></div><div class="form-grid">${fields}</div></section>`;
 const field=(label,html,full=false)=>`<div class="field${full?' full':''}"><label>${label}</label>${html}</div>`;
 const text=(name,value='',placeholder='')=>`<input class="input" name="${name}" value="${esc(value)}" ${placeholder?`placeholder="${placeholder}"`:''}>`;
 const select=(name,options,value='')=>`<select class="input" name="${name}">${options.map(([v,l])=>`<option value="${v}" ${value===v?'selected':''}>${l}</option>`).join('')}</select>`;
 const identity=[
  field('Nama lengkap *',`<input class="input" name="name" required maxlength="100" placeholder="Nama lengkap pemain" value="${esc(p.name||'')}">`),
  field('Nama panggilan',text('nickname',p.nickname,'Nama yang biasa dipanggil')),
  field('Nomor induk pemain',text('code',p.code,'Kosongkan untuk dibuat otomatis')),
  field('Kelompok usia *',`<select class="input" name="group" required>${groupOptions(p.group||db.groups[0]||'')}</select>`),
  field('Tempat lahir',text('birthPlace',p.birthPlace,'Kota/kabupaten')),
  field('Tanggal lahir',`<input class="input" type="date" name="birth" value="${esc(p.birth||'')}">`),
  field('Jenis kelamin',select('gender',[['','Pilih jenis kelamin'],['Laki-laki','Laki-laki'],['Perempuan','Perempuan']],p.gender||'')),
  field('Desa / kelurahan',text('village',p.village,'Desa atau kelurahan'))
 ].join('');
 const football=[
  field('Posisi utama pemain *',`<select class="input" name="position" required><option value="">Pilih posisi</option>${PLAYER_POSITIONS.map(([code,label])=>`<option value="${code}" ${normalizedPosition(p.position)===code?'selected':''}>${code} · ${label}</option>`).join('')}</select><small class="muted">Posisi menjadi dasar bobot perhitungan OVR.</small>`),
  field('Kaki terkuat',select('foot',[['','Pilih kaki terkuat'],['Kanan','Kanan'],['Kiri','Kiri'],['Keduanya','Keduanya']],p.foot||'')),
  field('Tinggi badan (cm)',`<input class="input" type="number" min="0" max="250" step="0.1" name="height" value="${esc(p.height||'')}" placeholder="Contoh: 145">`),
  field('Berat badan (kg)',`<input class="input" type="number" min="0" max="200" step="0.1" name="weight" value="${esc(p.weight||'')}" placeholder="Contoh: 38">`),
  field('Tanggal bergabung',`<input class="input" type="date" name="joinDate" value="${esc(p.joinDate||p.joinedAt||'')}">`),
  field('Status pemain',select('status',[['Aktif','Aktif'],['Nonaktif','Nonaktif'],['Keluar','Keluar']],p.status||'Aktif'))
 ].join('');
 const guardian=[
  field('Nama orang tua / wali',text('parents',p.parents||p.guardian,'Nama orang tua atau wali')),
  field('Nomor WhatsApp',`<input class="input" type="tel" name="phone" maxlength="20" placeholder="08xxxxxxxxxx" value="${esc(p.phone||'')}">`),
  field('Sekolah',text('school',p.school,'Nama sekolah')),
  field('Kelas',text('schoolClass',p.schoolClass,'Contoh: VII / 7')),
  field('Alamat lengkap',`<textarea class="input" name="address" rows="3" placeholder="Dusun, RT/RW, desa, kecamatan">${esc(p.address||'')}</textarea>`,true)
 ].join('');
 modal(id?"Edit biodata pemain":"Tambah pemain",`
  <div class="player-form-intro"><b>Formulir Biodata Pemain</b><p>Lengkapi identitas, informasi sepak bola, dan kontak orang tua/wali. Kolom bertanda * wajib diisi.</p></div>
  <form id="playerForm" class="player-form">
   ${section('01 · Identitas Pemain','Data dasar untuk identifikasi dan administrasi pemain.',identity)}
   ${section('02 · Informasi Sepak Bola','Data fisik dan posisi untuk kebutuhan pembinaan serta perhitungan OVR.',football)}
   ${section('03 · Orang Tua / Wali','Informasi kontak keluarga dan pendidikan pemain.',guardian)}
  </form>`,
  ()=>{let form=$("#playerForm");if(!form.reportValidity())return;let d=Object.fromEntries(new FormData(form));if(!d.name.trim())return alert("Nama wajib diisi");d.position=normalizedPosition(d.position);d.guardian=d.parents;if(id){if(!d.code)d.code=p.code||"";Object.assign(p,d);}else{if(!d.code)d.code="TM-"+new Date().getFullYear()+"-"+String(db.players.length+1).padStart(4,"0");db.players.push({id:crypto.randomUUID(),...d,photo:""});}save();closeModal();render()})
}
function playerDetail(id){
 const p=db.players.find(x=>x.id===id);if(!p)return;
 const photo=p.photo?`<img class="player-photo" src="${p.photo}" alt="Foto ${esc(p.name)}">`:`<div class="player-photo placeholder-photo">Foto pemain</div>`;
 const rows=[["Nama",p.name],["Tempat lahir",p.birthPlace],["Tanggal lahir",p.birth],["Tinggi badan",p.height?`${p.height} cm`:""],["Berat badan",p.weight?`${p.weight} kg`:""],["Kaki terkuat",p.foot],["Orang tua / wali",p.parents||p.guardian],["Nomor WA",p.phone],["Posisi utama",normalizedPosition(p.position)||"Belum diatur"],["Status",p.status],["Kelompok",p.group]];
 modal("Profil pemain",`<div class="player-profile">${photo}<div class="profile-data">${rows.map(([k,v])=>`<div><span>${k}</span><b>${esc(v||"—")}</b></div>`).join("")}</div></div>
 <div class="actions" style="margin-top:14px;flex-wrap:wrap"><button type="button" class="btn light" onclick="window.statPlayerId='${p.id}';closeModal();go('statistics')">Lihat statistik pemain</button><button type="button" class="btn light" onclick="playerForm('${p.id}')">Edit biodata</button><button type="button" class="btn light" onclick="downloadPlayerBio('${p.id}')">Unduh biodata PDF</button><button type="button" class="btn" onclick="assessmentForm()">Input screening</button></div>
 <div class="field full" style="margin-top:16px"><label>Foto pemain</label><div class="actions" style="flex-wrap:wrap"><button type="button" class="btn" onclick="openPlayerPhotoEditor('${p.id}')">${p.photo?'Ganti / sesuaikan foto':'Tambah foto'}</button>${p.photo?`<button type="button" class="btn danger" onclick="removePlayerPhoto('${p.id}')">Hapus foto</button>`:''}</div><small class="muted">Foto yang disimpan akan digunakan pada profil dan kartu pemain.</small></div>`,null,"Tutup");
}
function removePlayerPhoto(id){const p=db.players.find(x=>x.id===id);if(!p?.photo)return;if(!confirm(`Hapus foto pemain ${p.name}?`))return;p.photo="";save();playerDetail(id);}
function openPlayerPhotoEditor(id){
 const p=db.players.find(x=>x.id===id);if(!p)return;
 modal("Atur foto pemain",`<div class="field"><label>Pilih foto (JPG, PNG, WEBP · maksimal 5 MB)</label><input class="input" id="photoEditorFile" type="file" accept="image/png,image/jpeg,image/webp"></div>
 <div style="display:grid;place-items:center;margin:14px 0"><canvas id="photoCropCanvas" width="360" height="480" style="width:min(100%,270px);aspect-ratio:3/4;object-fit:contain;background:#edf2ee;border:1px solid #dce5df;border-radius:10px"></canvas></div>
 <div class="form-grid"><div class="field full"><label>Zoom</label><input id="photoZoom" type="range" min="1" max="3" step="0.05" value="1"></div><div class="field"><label>Geser horizontal</label><input id="photoX" type="range" min="-100" max="100" value="0"></div><div class="field"><label>Geser vertikal</label><input id="photoY" type="range" min="-100" max="100" value="0"></div></div><small class="muted">Atur zoom dan posisi sampai wajah serta badan terlihat pas pada bingkai.</small>`,()=>{
  if(!window.photoEditorImage)return alert("Pilih foto terlebih dahulu.");
  const out=document.createElement('canvas');out.width=720;out.height=960;const ctx=out.getContext('2d');drawPlayerPhotoCrop(ctx,window.photoEditorImage,720,960,Number($('#photoZoom').value),Number($('#photoX').value),Number($('#photoY').value));p.photo=out.toDataURL('image/jpeg',.86);window.photoEditorImage=null;save();playerDetail(id);
 },"Simpan foto");
 window.photoEditorImage=null;
 const file=$('#photoEditorFile'),canvas=$('#photoCropCanvas');
 const draw=()=>{if(!window.photoEditorImage)return;const ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);drawPlayerPhotoCrop(ctx,window.photoEditorImage,canvas.width,canvas.height,Number($('#photoZoom').value),Number($('#photoX').value),Number($('#photoY').value));};
 file.addEventListener('change',()=>{const f=file.files?.[0];if(!f)return;if(!f.type.startsWith('image/')){alert('File harus berupa gambar.');file.value='';return;}if(f.size>5*1024*1024){alert('Ukuran foto maksimal 5 MB.');file.value='';return;}const url=URL.createObjectURL(f),img=new Image();img.onload=()=>{window.photoEditorImage=img;draw();URL.revokeObjectURL(url)};img.onerror=()=>alert('Foto tidak dapat dibuka.');img.src=url;});
 ['photoZoom','photoX','photoY'].forEach(k=>$('#'+k).addEventListener('input',draw));
 if(p.photo){const img=new Image();img.onload=()=>{window.photoEditorImage=img;draw();};img.src=p.photo;}
}
function drawPlayerPhotoCrop(ctx,img,w,h,zoom=1,x=0,y=0){
 const scale=Math.max(w/img.width,h/img.height)*zoom,sw=w/scale,sh=h/scale;
 const maxX=Math.max(0,img.width-sw),maxY=Math.max(0,img.height-sh);
 const sx=maxX*(x+100)/200,sy=maxY*(y+100)/200;
 ctx.drawImage(img,sx,sy,sw,sh,0,0,w,h);
}

function downloadPlayerBio(id){
 const p=db.players.find(x=>x.id===id);if(!p)return alert("Data pemain tidak ditemukan.");
 const w=window.open("","_blank");if(!w)return alert("Izinkan pop-up browser untuk membuat PDF biodata.");
 const logo=db.settings.logo?`<img src="${db.settings.logo}" style="width:76px;height:76px;object-fit:contain">`:"";
 const photo=p.photo?`<img src="${p.photo}" class="photo">`:`<div class="photo placeholder">FOTO PEMAIN</div>`;
 const fields=[["Nama lengkap",p.name],["Nama panggilan",p.nickname],["Nomor induk",p.code],["Tempat, tanggal lahir",formatBirth(p)],["Jenis kelamin",p.gender],["Alamat",p.address],["Desa",p.village],["Sekolah",p.school],["Kelas",p.schoolClass],["Kelompok usia",p.group],["Posisi bermain",p.position],["Kaki dominan",p.foot],["Tinggi badan",p.height?`${p.height} cm`:""],["Berat badan",p.weight?`${p.weight} kg`:""],["Tanggal bergabung",p.joinDate||p.joinedAt],["Nama orang tua / wali",p.parents||p.guardian],["Nomor WhatsApp",p.phone],["Status pemain",p.status]];
 const rows=fields.map(([k,v])=>`<tr><th>${esc(k)}</th><td>${esc(v||"—")}</td></tr>`).join("");
 w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Biodata ${esc(p.name)}</title><style>
 *{box-sizing:border-box}body{font:12px Arial,sans-serif;color:#263b30;margin:0;padding:22px;background:#fff}
 .head{display:flex;align-items:center;gap:16px;border-bottom:3px double #a98d55;padding-bottom:13px}
 .head h1{font-size:19px;margin:0 0 5px}.head p{margin:0;color:#68756c}
 h2{text-align:center;font-size:16px;letter-spacing:1px;margin:20px 0}
 .body{display:grid;grid-template-columns:145px 1fr;gap:18px;align-items:start}
 .photo{width:135px;height:165px;object-fit:cover;border:1px solid #cbd5ce;border-radius:5px}
 .placeholder{display:grid;place-items:center;background:#f3f5f2;color:#819087;font-size:11px}
 table{width:100%;border-collapse:collapse}th,td{border:1px solid #d5ddd7;padding:7px 9px;text-align:left;vertical-align:top}
 th{width:38%;background:#f1f4f1;font-weight:700}
 .foot{margin-top:28px;display:flex;justify-content:space-between;gap:30px}.sign{text-align:center;width:210px}
 .sign img{height:50px;max-width:160px;object-fit:contain;display:block;margin:0 auto}
 .line{border-top:1px solid #444;padding-top:6px;margin-top:48px}
 @page{size:A4;margin:14mm}@media print{body{padding:0}}
 </style></head><body><div class="head">${logo}<div><h1>${esc(clubName().toUpperCase())}</h1><p>${esc(clubSubtitle())}</p><p>Dokumen identitas resmi pemain</p></div></div><h2>BIODATA PEMAIN</h2><div class="body">${photo}<table>${rows}</table></div><div class="foot"><div><b>Catatan:</b><p>Data biodata ini dicetak dari sistem administrasi SSB.</p></div><div class="sign">Mengetahui,<br>Ketua SSB${db.settings.chairSignature?`<img src="${db.settings.chairSignature}">`:`<div style="height:50px"></div>`}<div class="line"><b>${esc(db.settings.chairName||"")}</b></div></div></div><script>window.onload=()=>window.print()<\/script></body></html>`);
 w.document.close();
}

function formatBirth(p){const d=p.birth?new Date(p.birth+"T00:00:00"):null;return [p.birthPlace,d&&!isNaN(d)?d.toLocaleDateString("id-ID",{day:"2-digit",month:"long",year:"numeric"}):p.birth].filter(Boolean).join(", ")}
function cardMarkup(p){
 const logo=db.settings.logo?`<img class="card-logo" src="${db.settings.logo}" alt="Logo SSB">`:`<div class="card-logo-fallback">TM</div>`;
 const photo=p.photo?`<img class="card-photo" src="${p.photo}" alt="Foto ${esc(p.name||"pemain")}">`:`<div class="card-photo card-photo-empty">FOTO</div>`;
 const address=p.address||p.alamat||"—";
 return `<article class="id-card">
   <header class="id-head">
     <div class="id-logo">${logo}</div>
     <div class="id-heading"><strong>${esc(clubName())}</strong><small>${esc(clubSubtitle())}</small></div>
     <div class="id-logo id-logo-right">${logo}</div>
   </header>
   <div class="id-body">
     ${photo}
     <section class="id-info">
       <h2>KARTU PEMAIN</h2>
       <div class="id-field"><b>Nama Lengkap</b><span>:</span><strong>${esc(p.name||"—")}</strong></div>
       <div class="id-field"><b>NIS</b><span>:</span><strong>${esc(p.code||"—")}</strong></div>
       <div class="id-field"><b>T.T.L</b><span>:</span><strong>${esc(formatBirth(p)||"—")}</strong></div>
       <div class="id-field"><b>Kelas</b><span>:</span><strong>${esc(p.group||"—")}</strong></div>
       <div class="id-field"><b>Alamat</b><span>:</span><strong>${esc(address)}</strong></div>
     </section>
   </div>
   <div class="id-ribbon"><span></span><b>SSB TUNAS MUDA</b></div>
 </article>`;
}
function printPlayerCard(id){const p=db.players.find(x=>x.id===id);if(p)printCards([p]);}
function printAllPlayerCards(){const list=db.players.filter(p=>p.status!=="Nonaktif"&&p.status!=="Keluar");if(!list.length)return alert("Belum ada pemain aktif untuk dicetak.");printCards(list);}
function printCards(list){
 const w=window.open("","_blank");if(!w)return alert("Izinkan pop-up browser untuk mencetak kartu.");
 w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Kartu Pemain - ${esc(clubName())}</title><style>
 @page{size:A4;margin:10mm}
 *{box-sizing:border-box}
 body{margin:0;font-family:Arial,sans-serif;color:#073d54}
 .print-grid{display:grid;grid-template-columns:repeat(2,85.6mm);gap:6mm;align-content:start}
 .id-card{width:85.6mm;height:53.98mm;position:relative;overflow:hidden;isolation:isolate;border:0;border-radius:1.2mm;background:#fbfaf7;break-inside:avoid;page-break-inside:avoid}
 .id-head{height:14mm;background:#06445c;color:#fff;display:grid;grid-template-columns:16mm 1fr 16mm;align-items:center;padding:1.5mm 3mm;gap:2mm}
 .id-logo{width:12mm;height:12mm;display:grid;place-items:center}
 .card-logo{width:100%;height:100%;object-fit:contain}
 .card-logo-fallback{width:10mm;height:10mm;border-radius:50%;background:#d7a52c;color:#073d54;display:grid;place-items:center;font-weight:900;font-size:8pt}
 .id-heading{text-align:center;min-width:0}
 .id-heading strong{display:block;font-size:11pt;line-height:1.1;letter-spacing:.2pt;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 .id-heading small{display:block;font-size:6.2pt;margin-top:1mm;color:#e7f0f2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 .id-body{height:34mm;display:flex;gap:4mm;padding:3.5mm 4mm 2mm;align-items:flex-start;background:radial-gradient(ellipse at 50% 45%,#fff 0%,#fbfaf7 72%,#f0efeb 100%)}
 .card-photo{width:16mm;height:26mm;flex:0 0 16mm;object-fit:cover;object-position:center 20%;border: .45mm solid #aab7bd;border-radius:2mm;background:#fff}
 .card-photo-empty{display:grid;place-items:center;color:#73838a;font-size:8pt;font-weight:bold}
 .id-info{flex:1;min-width:0;padding-top:.3mm}
 .id-info h2{font-size:12pt;line-height:1;margin:0 0 2mm;color:#06445c;letter-spacing:.2pt}
 .id-field{display:grid;grid-template-columns:23mm 2mm minmax(0,1fr);gap:1mm;align-items:start;margin:.85mm 0;font-size:6.4pt;line-height:1.18;color:#06445c}
 .id-field b{font-size:6.4pt;font-weight:700}
 .id-field span{font-weight:bold}
 .id-field strong{font-weight:600;overflow-wrap:anywhere;color:#183f4d}
 .id-ribbon{position:absolute;bottom:0;left:0;right:0;height:5.8mm;background:#ffd000;display:flex;align-items:center;justify-content:flex-end;padding-right:4mm;color:#06445c;font-size:6pt;letter-spacing:.8pt;font-weight:900}
 .id-ribbon:before{content:"";position:absolute;left:0;top:0;width:48%;height:100%;background:#06445c;clip-path:polygon(0 0,88% 0,100% 100%,0 100%)}
 .id-ribbon b{position:relative;z-index:1}
 @media print{body{print-color-adjust:exact;-webkit-print-color-adjust:exact}.print-grid{gap:5mm}}
 </style></head><body><main class="print-grid">${list.map(cardMarkup).join("")}</main><script>window.onload=()=>{setTimeout(()=>window.print(),500)};<\/script></body></html>`);
 w.document.close();
}
function removePlayer(id){if(confirm("Hapus pemain ini? Riwayat transaksi/penilaian sebaiknya diarsipkan. Tindakan ini hanya menghapus profil lokal.")){db.players=db.players.filter(p=>p.id!==id);render()}}
function attendancePage(){return `<div class="section-head"><div><h2>Absensi Latihan</h2><span class="muted small">Pilih sesi, status pemain sudah otomatis Hadir. Ubah hanya pemain yang izin, sakit, atau alpa.</span></div><button class="btn" onclick="sessionForm()">+ Buat sesi</button></div><div class="card table-wrap"><table><thead><tr><th>Tanggal</th><th>Kelompok</th><th>Materi / lokasi</th><th>Hadir</th><th>Izin</th><th>Sakit</th><th>Alpa</th><th>Aksi</th></tr></thead><tbody>${db.sessions.length?db.sessions.slice().reverse().map(s=>{let a=db.attendance.filter(x=>x.session===s.id);return `<tr><td>${esc(s.date)}</td><td>${esc(s.group)}</td><td>${esc(s.material||"Latihan")}<div class="muted small">${esc(s.location||"")}</div></td>${["Hadir","Izin","Sakit","Alpa"].map(st=>`<td>${a.filter(x=>x.status===st).length}</td>`).join("")}<td><div class="actions"><button class="btn light" onclick="takeAttendance('${s.id}')">Buka absensi</button><button class="btn danger" onclick="removeAttendanceSession('${s.id}')">Hapus</button></div></td></tr>`}).join(""):`<tr><td colspan="8" class="empty">Belum ada sesi latihan.</td></tr>`}</tbody></table></div>`}
function sessionForm(){modal("Buat sesi latihan",`<form id="sessionForm" class="form-grid"><div class="field"><label>Tanggal</label><input class="input" type="date" name="date" value="${today()}" required></div><div class="field"><label>Kelompok</label><select name="group" required>${groupOptions()}</select></div><div class="field"><label>Materi latihan</label><input class="input" name="material"></div><div class="field"><label>Lokasi</label><input class="input" name="location"></div></form>`,()=>{let form=$("#sessionForm");if(!form.reportValidity())return;let d=Object.fromEntries(new FormData(form));db.sessions.push({id:crypto.randomUUID(),...d});save();closeModal();render()})}
// Presensi ditampilkan 10 pemain per halaman agar seluruh anggota kelompok tetap dapat diakses di HP.
window.attendanceDraft = {};
window.attendancePageIndex = 0;
function renderAttendanceModalPage(){
 const body=document.querySelector("#modalRoot .modal-body");if(!body)return;
 const ps=window.attendancePlayers||[],pageSize=10,totalPages=Math.max(1,Math.ceil(ps.length/pageSize));
 window.attendancePageIndex=Math.max(0,Math.min(window.attendancePageIndex,totalPages-1));
 const start=window.attendancePageIndex*pageSize,visible=ps.slice(start,start+pageSize);
 const rows=visible.map(p=>{const status=window.attendanceDraft[p.id]||"Hadir";return `<tr><td><b>${esc(p.name)}</b><div class="muted small">${esc(p.code||"")}</div></td><td><select class="attendance-status" data-player="${p.id}" onchange="attendanceSetStatus(this.dataset.player,this.value)">${["Hadir","Izin","Sakit","Alpa"].map(v=>`<option ${v===status?"selected":""}>${v}</option>`).join("")}</select></td></tr>`}).join("");
 body.innerHTML=`<div class="attendance-toolbar"><b>${ps.length} pemain · Halaman ${window.attendancePageIndex+1}/${totalPages}</b><button type="button" class="btn light" onclick="attendanceSetAll('Hadir')">Semua Hadir</button><button type="button" class="btn light" onclick="attendanceSetAll('Alpa')">Semua Alpa</button></div><div class="table-wrap attendance-table"><table><thead><tr><th>Nama pemain</th><th style="width:145px">Status kehadiran</th></tr></thead><tbody>${rows}</tbody></table></div><div class="attendance-pagination"><button type="button" class="btn light" onclick="attendanceGoPage(-1)" ${window.attendancePageIndex===0?"disabled":""}>‹ Sebelumnya</button><span>Menampilkan ${start+1}–${Math.min(start+pageSize,ps.length)} dari ${ps.length} pemain</span><button type="button" class="btn light" onclick="attendanceGoPage(1)" ${window.attendancePageIndex>=totalPages-1?"disabled":""}>Berikutnya ›</button></div><p class="muted small">Pilih status tiap pemain, lalu simpan. Perubahan tetap tersimpan saat berpindah halaman.</p>`;
}
function attendanceSetStatus(player,status){window.attendanceDraft[player]=status;}
function attendanceSetAll(status){(window.attendancePlayers||[]).forEach(p=>window.attendanceDraft[p.id]=status);renderAttendanceModalPage();}
function attendanceGoPage(delta){window.attendancePageIndex+=delta;renderAttendanceModalPage();}
function takeAttendance(id){
 const s=db.sessions.find(x=>x.id===id);if(!s)return;
 const ps=db.players.filter(p=>p.group===s.group&&p.status!=="Nonaktif"&&p.status!=="Keluar");
 if(!ps.length)return alert("Belum ada pemain aktif pada kelompok ini.");
 window.attendancePlayers=ps;window.attendancePageIndex=0;window.attendanceDraft={};
 ps.forEach(p=>{const a=db.attendance.find(x=>x.session===id&&x.player===p.id);window.attendanceDraft[p.id]=a?.status||"Hadir";});
 modal(`Absensi ${s.group} · ${s.date}`,`<div class="muted small">Memuat daftar pemain...</div>`,()=>{
   ps.forEach(p=>{const status=window.attendanceDraft[p.id]||"Hadir";let old=db.attendance.find(a=>a.session===id&&a.player===p.id);if(old)old.status=status;else db.attendance.push({id:crypto.randomUUID(),session:id,player:p.id,status});});
   save();closeModal();render();
 });
 renderAttendanceModalPage();
}
const SCREENING_GROUPS=[
 {key:"physical",label:"Fisik",items:[["speed","Kecepatan lari"],["agility","Kelincahan"],["endurance","Daya tahan"],["balance","Keseimbangan"],["coordination","Koordinasi tubuh"]]},
 {key:"technical",label:"Teknik",items:[["control","Kontrol bola"],["shortPass","Passing pendek"],["longPass","Passing panjang"],["dribbling","Dribbling"],["shooting","Shooting"],["firstTouch","First touch"],["heading","Heading"]]},
 {key:"game",label:"Pemahaman permainan",items:[["positioning","Pemahaman posisi"],["decision","Pengambilan keputusan"],["reading","Membaca situasi"],["teamwork","Kerja sama tim"],["offBall","Pergerakan tanpa bola"]]},
 {key:"mental",label:"Mental & sikap",items:[["discipline","Disiplin"],["motivation","Semangat berlatih"],["confidence","Percaya diri"],["sportsmanship","Sportivitas"],["learning","Kemauan belajar"],["cooperation","Kerja sama"]]},
 {key:"goalkeeper",label:"Kiper (opsional)",items:[["reflex","Refleks"],["catching","Menangkap bola"],["gkPosition","Posisi tubuh"],["bravery","Keberanian"],["distribution","Distribusi bola"]]}
];
const SCREENING_RUBRICS={
 speed:['Sulit menyelesaikan lari pendek dan tertinggal jauh','Mampu berlari dan mengejar lawan pada situasi umum','Akselerasi cepat dan konsisten unggul dalam duel lari'],
 agility:['Sulit mengubah arah dan sering kehilangan kontrol tubuh','Dapat mengubah arah dengan kontrol cukup baik','Perubahan arah cepat, seimbang, dan tetap menguasai gerak'],
 endurance:['Cepat lelah dan sulit menjaga intensitas','Mampu mengikuti sebagian besar sesi dengan jeda wajar','Menjaga intensitas dan fokus hingga akhir sesi'],
 balance:['Sering kehilangan keseimbangan saat bergerak/berkontak','Cukup stabil saat berlari, berhenti, dan menerima kontak ringan','Sangat stabil saat bergerak, berputar, dan berduel'],
 coordination:['Gerak anggota tubuh belum selaras','Gerak dasar cukup selaras saat latihan','Gerakan kompleks terkoordinasi dan konsisten'],
 control:['Bola sering lepas saat menerima atau menguasai','Mampu mengontrol bola pada umpan yang relatif mudah','Kontrol pertama terarah dan efektif dalam tekanan'],
 shortPass:['Umpan pendek sering tidak tepat sasaran','Umpan pendek cukup akurat pada jarak dekat','Umpan pendek akurat, terukur, dan tepat waktu'],
 longPass:['Belum mampu mengirim bola jauh dengan terarah','Umpan jauh kadang mencapai rekan sasaran','Umpan jauh akurat dengan bobot dan arah yang tepat'],
 dribbling:['Sulit membawa bola sambil bergerak','Mampu menggiring melewati ruang sederhana','Menggiring dengan kontrol rapat dan efektif melewati tekanan'],
 shooting:['Tendangan belum terarah dan teknik dasar belum stabil','Tendangan cukup terarah dari posisi yang sesuai','Tendangan akurat dengan teknik dan pilihan waktu yang baik'],
 firstTouch:['Sentuhan pertama sering menjauhkan bola','Sentuhan pertama cukup menjaga penguasaan','Sentuhan pertama mengarahkan bola untuk aksi berikutnya'],
 heading:['Belum tepat waktu atau arah saat menyundul','Mampu menyundul bola pada situasi sederhana','Timing, arah, dan keberanian duel udara sangat baik'],
 positioning:['Sering berada di ruang yang tidak mendukung permainan','Mulai menempati ruang sesuai peran dan situasi','Konsisten memilih posisi yang memberi keuntungan tim'],
 decision:['Sering terlambat atau salah memilih tindakan','Memilih tindakan sederhana yang cukup tepat','Cepat memilih opsi paling efektif sesuai situasi'],
 reading:['Terlambat mengenali arah dan perubahan permainan','Mampu membaca situasi yang terlihat jelas','Antisipatif membaca ruang, lawan, dan arah permainan'],
 teamwork:['Jarang mendukung rekan atau menjaga struktur tim','Cukup terlibat dalam kerja sama dasar','Aktif mendukung, berkomunikasi, dan menjaga struktur tim'],
 offBall:['Pergerakan tanpa bola jarang membuka ruang','Sesekali mencari ruang dan memberi opsi umpan','Konsisten menciptakan ruang dan opsi bagi rekan'],
 discipline:['Sering mengabaikan instruksi dan aturan latihan','Umumnya mengikuti instruksi dan aturan','Konsisten tertib, tepat waktu, dan menjalankan instruksi'],
 motivation:['Kurang terlibat dan mudah berhenti mencoba','Mengikuti latihan dengan semangat cukup stabil','Antusias, tekun, dan berinisiatif dalam latihan'],
 confidence:['Ragu mencoba tindakan dasar','Berani mencoba pada situasi yang dikenal','Percaya diri mengambil inisiatif tanpa mengabaikan keputusan tim'],
 sportsmanship:['Sering bereaksi tidak sportif','Umumnya menghormati rekan, lawan, dan keputusan','Selalu menunjukkan sikap hormat dan menerima hasil dengan baik'],
 learning:['Sulit menerima masukan dan mengulang kesalahan','Menerima masukan dan mencoba memperbaiki','Aktif meminta masukan dan cepat menerapkan koreksi'],
 cooperation:['Sulit bekerja sama dan berbagi peran','Dapat bekerja sama dalam tugas sederhana','Kooperatif, komunikatif, dan membantu rekan secara konsisten'],
 reflex:['Reaksi terhadap bola lambat dan sering terlambat','Mampu merespons tembakan yang terlihat jelas','Reaksi cepat dan tepat pada berbagai arah bola'],
 catching:['Sering gagal menangkap atau mengamankan bola','Mampu menangkap bola yang relatif mudah','Menangkap dan mengamankan bola dengan teknik konsisten'],
 gkPosition:['Posisi awal sering tidak tepat','Posisi cukup sesuai dengan arah serangan','Selalu menyesuaikan posisi dan sudut dengan situasi'],
 bravery:['Ragu menghadapi bola dan duel di area gawang','Cukup berani mengambil bola pada situasi aman','Berani dan tepat mengambil keputusan keluar/bertahan'],
 distribution:['Distribusi bola sering tidak terarah','Distribusi cukup akurat pada pilihan sederhana','Distribusi akurat dan membantu memulai serangan']
};
function rubricHint(key){const r=SCREENING_RUBRICS[key];return r?`1: ${r[0]} | 2: di antara level 1 dan 3 | 3: ${r[1]} | 4: di antara level 3 dan 5 | 5: ${r[2]}`:'Gunakan standar observasi yang sama antar-pelatih.';}
const screenAvg=(obj,keys)=>{let vals=keys.map(k=>Number(obj?.[k])).filter(n=>n>0);return vals.length?vals.reduce((a,b)=>a+b,0)/vals.length:0};
const PLAYER_POSITIONS=[
 ["GK","Goalkeeper"],["CB","Center Back"],["RB","Right Back"],["LB","Left Back"],
 ["DMF","Defensive Midfielder"],["CMF","Central Midfielder"],["AMF","Attacking Midfielder"],
 ["RMF","Right Midfielder"],["LMF","Left Midfielder"],["RW","Right Winger"],["LW","Left Winger"],
 ["ST","Striker"],["CF","Center Forward"]
];
const POSITION_WEIGHTS={
 GK:{goalkeeper:1},
 CB:{pace:.08,shooting:.03,passing:.12,dribbling:.05,defending:.47,physicality:.25},
 RB:{pace:.20,shooting:.04,passing:.13,dribbling:.14,defending:.29,physicality:.20},
 LB:{pace:.20,shooting:.04,passing:.13,dribbling:.14,defending:.29,physicality:.20},
 DMF:{pace:.08,shooting:.04,passing:.25,dribbling:.08,defending:.35,physicality:.20},
 CMF:{pace:.12,shooting:.08,passing:.28,dribbling:.17,defending:.15,physicality:.20},
 AMF:{pace:.10,shooting:.18,passing:.25,dribbling:.27,defending:.05,physicality:.15},
 RMF:{pace:.19,shooting:.10,passing:.22,dribbling:.23,defending:.08,physicality:.18},
 LMF:{pace:.19,shooting:.10,passing:.22,dribbling:.23,defending:.08,physicality:.18},
 RW:{pace:.20,shooting:.20,passing:.12,dribbling:.28,defending:.03,physicality:.17},
 LW:{pace:.20,shooting:.20,passing:.12,dribbling:.28,defending:.03,physicality:.17},
 ST:{pace:.16,shooting:.38,passing:.08,dribbling:.16,defending:.02,physicality:.20},
 CF:{pace:.12,shooting:.27,passing:.20,dribbling:.21,defending:.03,physicality:.17}
};
function normalizedPosition(value){
 const raw=String(value||"").trim().toUpperCase();
 const aliases={KIPER:"GK","PENJAGA GAWANG":"GK",GOALKEEPER:"GK",BEK:"CB","BEK TENGAH":"CB","CENTER BACK":"CB",
 "BEK KANAN":"RB","RIGHT BACK":"RB","BEK KIRI":"LB","LEFT BACK":"LB",
 "GELANDANG BERTAHAN":"DMF","DEFENSIVE MIDFIELDER":"DMF","GELANDANG":"CMF","GELANDANG TENGAH":"CMF","CENTRAL MIDFIELDER":"CMF",
 "GELANDANG SERANG":"AMF","ATTACKING MIDFIELDER":"AMF","GELANDANG KANAN":"RMF","RIGHT MIDFIELDER":"RMF",
 "GELANDANG KIRI":"LMF","LEFT MIDFIELDER":"LMF","SAYAP KANAN":"RW","RIGHT WINGER":"RW",
 "SAYAP KIRI":"LW","LEFT WINGER":"LW","PENYERANG":"ST","STRIKER":"ST","CENTER FORWARD":"CF"};
 return PLAYER_POSITIONS.some(x=>x[0]===raw)?raw:(aliases[raw]||"");
}
function playerRecommendations(stats,pos){
 const keys=[["pace","Kecepatan"],["shooting","Penyelesaian akhir"],["passing","Passing"],["dribbling","Kontrol & dribbling"],["defending","Bertahan"],["physicality","Kondisi fisik"]];
 const relevant=pos==="GK"?[["goalkeeper","Teknik penjaga gawang"],["physical","Fisik"],["game","Pemahaman permainan"],["mental","Mental"]]:keys;
 const values=relevant.map(([k,n])=>({key:k,label:n,value:Number(stats?.[k]||0)})).filter(x=>x.value>0).sort((a,b)=>b.value-a.value);
 if(!values.length)return {strength:"Belum cukup data",focus:"Lengkapi screening pemain"};
 const best=values.slice(0,2).map(x=>x.label),weak=values.slice(-2).reverse().map(x=>x.label);
 return {strength:best.join(" dan "),weakness:weak.join(" dan "),focus:weak.join(" dan ")};
}
function screeningStats(a,positionOverride){
 const out={};
 if(a&&!a.attributes){
  const legacy={physical:Number(a.physical)||0,technical:Number(a.technical)||0,game:Number(a.tactical)||0,mental:Number(a.mental||a.character)||0};
  const vals=Object.values(legacy).filter(v=>v>=1&&v<=5),overall=vals.length?vals.reduce((x,y)=>x+y,0)/vals.length:0;
  out.physical=legacy.physical;out.technical=legacy.technical;out.game=legacy.game;out.mental=legacy.mental;out.overall=overall;
  out.position=normalizedPosition(positionOverride||db.players.find(x=>String(x.id)===linkedPlayerId(a))?.position);
  out.rating=null;out.recommendations=playerRecommendations(out,out.position);return out;
 }
 const attrs=a?.attributes||a||{};
 SCREENING_GROUPS.forEach(g=>{out[g.key]=screenAvg(attrs,g.items.map(x=>x[0]))});
 const avg=keys=>screenAvg(attrs,keys);
 out.pace=avg(["speed","agility","endurance"]);
 out.shooting=avg(["shooting","decision","confidence"]);
 out.passing=avg(["shortPass","longPass","teamwork","cooperation"]);
 out.dribbling=avg(["control","dribbling","firstTouch","coordination"]);
 out.defending=avg(["positioning","reading","discipline","decision"]);
 out.physicality=avg(["speed","endurance","balance","coordination","agility"]);
 const p=db.players.find(x=>x.id===a?.player),pos=normalizedPosition(positionOverride||p?.position);
 out.position=pos;
 const gkKeys=SCREENING_GROUPS.find(g=>g.key==="goalkeeper").items.map(x=>x[0]);
 const gkValues=gkKeys.map(k=>Number(attrs[k])).filter(n=>n>=1&&n<=5);
 out.goalkeeperComplete=gkValues.length===gkKeys.length;
 out.goalkeeperRating=out.goalkeeperComplete?Math.round(gkValues.reduce((x,y)=>x+y,0)/gkValues.length*20):null;
 if(pos==="GK"){
   out.overall=out.goalkeeperComplete?gkValues.reduce((x,y)=>x+y,0)/gkValues.length:0;
   out.rating=out.goalkeeperComplete?Math.round(out.overall*20):null;
 } else {
   const w=POSITION_WEIGHTS[pos]||{pace:1/6,shooting:1/6,passing:1/6,dribbling:1/6,defending:1/6,physicality:1/6};
   const keys=["pace","shooting","passing","dribbling","defending","physicality"];
   out.overall=keys.reduce((sum,k)=>sum+(out[k]||0)*(w[k]||0),0);
   out.rating=pos&&keys.every(k=>out[k]>0)?Math.round(out.overall*20):null;
 }
 out.recommendations=playerRecommendations(out,pos);
 return out;
}
function latestScreening(playerId,from="0000-00-00",to="9999-99-99"){
 return db.assessments.filter(a=>linkedPlayerId(a)===String(playerId)&&String(a.date||'')>=from&&String(a.date||'')<=to&&a.attributes&&hasScreeningData(a)).sort(screeningOrder)[0]||null;
}
function ratingTier(n){return n>=90?"Sangat Berkembang":n>=70?"Berkembang Baik":n>=50?"Cukup Berkembang":"Membutuhkan Pendampingan"}

function radarChart(stats,size=300){
 const axes=[["Fisik","physical"],["Teknik","technical"],["Taktik","game"],["Mental","mental"]];
 const cx=size/2,cy=size/2,r=size*.34,levels=[20,40,60,80,100];
 const point=(v,i)=>{const ang=(-Math.PI/2)+(Math.PI*2*i/axes.length),rr=r*Math.max(0,Math.min(100,v||0))/100;return `${cx+Math.cos(ang)*rr},${cy+Math.sin(ang)*rr}`};
 const rings=levels.map(v=>`<polygon points="${axes.map((a,i)=>point(v,i)).join(" ")}" fill="none" stroke="#d8dfd9" stroke-width="1"/>`).join("");
 const spokes=axes.map((a,i)=>{const ang=(-Math.PI/2)+(Math.PI*2*i/axes.length);return `<line x1="${cx}" y1="${cy}" x2="${cx+Math.cos(ang)*r}" y2="${cy+Math.sin(ang)*r}" stroke="#c8d2ca"/>`}).join("");
 const poly=axes.map((a,i)=>point(Math.round((stats?.[a[1]]||0)*20),i)).join(" ");
 const labels=axes.map((a,i)=>{const ang=(-Math.PI/2)+(Math.PI*2*i/axes.length),rr=r+24;return `<text x="${cx+Math.cos(ang)*rr}" y="${cy+Math.sin(ang)*rr+4}" text-anchor="middle" font-size="11" font-weight="700" fill="#314b3d">${a[0]}</text>`}).join("");
 return `<svg class="radar-chart" viewBox="0 0 ${size} ${size}" role="img" aria-label="Grafik radar statistik pemain">${rings}${spokes}<polygon points="${poly}" fill="#4d936c" fill-opacity=".28" stroke="#286b49" stroke-width="2.5"/>${axes.map((a,i)=>{let [x,y]=point(Math.round((stats?.[a[1]]||0)*20),i).split(",");return `<circle cx="${x}" cy="${y}" r="3.5" fill="#286b49"/>`}).join("")}${labels}</svg>`;
}
function statBar(label,value){let n=Math.round((Number(value)||0)*20);return `<div class="Atribut-stat-row"><span>${label}</span><div class="bar"><i style="width:${n}%"></i></div><b>${n||"—"}</b></div>`}
function progressValues(item){return ['physical','technical','tactical','mental','discipline'].map(k=>Number(item?.scores?.[k])).filter(v=>Number.isFinite(v)&&v>=1&&v<=5);}
function progressAverage(item){const vals=progressValues(item);return vals.length===5?vals.reduce((a,b)=>a+b,0)/5:null;}
function monthlyProgressForPlayer(playerId,start='0000-00',end='9999-99'){
 const from=String(start||'0000-00').slice(0,7),to=String(end||'9999-99').slice(0,7);
 return db.monthlyAssessments.filter(x=>linkedPlayerId(x)===String(playerId)&&String(x.month||'')>=from&&String(x.month||'')<=to)
  .sort((a,b)=>String(a.month||'').localeCompare(String(b.month||''))||String(a.updatedAt||'').localeCompare(String(b.updatedAt||'')));
}
function hasScreeningData(a){return !!(a&&(a.attributes&&Object.values(a.attributes).some(v=>Number(v)>=1&&Number(v)<=5)||['physical','technical','tactical','mental','character'].some(k=>Number(a[k])>=1&&Number(a[k])<=5)||SCREENING_GROUPS.some(g=>g.items.some(([k])=>Number(a[k])>=1&&Number(a[k])<=5))));}
function screeningOrder(a,b){return String(b.date||'').localeCompare(String(a.date||''))||String(b.createdAt||'').localeCompare(String(a.createdAt||''));}
function trendSvg(items,labelKey,valueFn,title){
 const data=items.map(x=>({label:String(x[labelKey]||''),value:valueFn(x)})).filter(x=>Number.isFinite(x.value));
 if(data.length<2)return `<p class="muted small">Grafik membutuhkan minimal dua periode penilaian.</p>`;
 const W=620,H=190,L=38,R=16,T=16,B=42,plotW=W-L-R,plotH=H-T-B;
 const x=i=>L+(data.length===1?plotW/2:i*plotW/(data.length-1)),y=v=>T+plotH-(Math.max(0,Math.min(100,v))/100)*plotH;
 const pts=data.map((d,i)=>`${x(i)},${y(d.value)}`).join(' ');
 const grid=[0,25,50,75,100].map(v=>`<line x1="${L}" y1="${y(v)}" x2="${W-R}" y2="${y(v)}" stroke="#ddd4c3"/><text x="${L-8}" y="${y(v)+4}" text-anchor="end" font-size="10" fill="#78685b">${v}</text>`).join('');
 const dots=data.map((d,i)=>`<circle cx="${x(i)}" cy="${y(d.value)}" r="4" fill="#438d78"><title>${esc(d.label)}: ${d.value.toFixed(1)}</title></circle><text x="${x(i)}" y="${H-20}" text-anchor="middle" font-size="10" fill="#78685b">${esc(d.label.slice(0,10))}</text>`).join('');
 return `<div class="assessment-trend"><h4>${esc(title)}</h4><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}">${grid}<polyline points="${pts}" fill="none" stroke="#438d78" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${dots}</svg></div>`;
}
function screeningComparison(history,position){
 if(history.length<2)return `<div class="notice">Perbandingan screening akan tersedia setelah pemain memiliki minimal dua hasil screening.</div>`;
 const ordered=history.slice().sort((a,b)=>(a.date||'').localeCompare(b.date||'')),prev=ordered[ordered.length-2],curr=ordered[ordered.length-1],a=screeningStats(prev,position),b=screeningStats(curr,position);
 const rows=[['OVR','rating'],['Fisik','physical'],['Teknik','technical'],['Pemahaman permainan','game'],['Mental','mental']];
 return `<div class="card" style="margin-top:16px"><h3>Perbandingan Screening Sebelumnya</h3><p class="muted small">${esc(prev.date||'—')} dibanding ${esc(curr.date||'—')}</p><div class="table-wrap"><table><thead><tr><th>Komponen</th><th>Sebelumnya</th><th>Terbaru</th><th>Perubahan</th></tr></thead><tbody>${rows.map(([name,key])=>{const x=key==='rating'?a.rating:Math.round((a[key]||0)*20),y=key==='rating'?b.rating:Math.round((b[key]||0)*20),delta=x==null||y==null?null:y-x;return `<tr><td>${name}</td><td>${x??'—'}</td><td><b>${y??'—'}</b></td><td>${delta===null?'—':delta>0?`+${delta}`:delta}</td></tr>`}).join('')}</tbody></table></div></div>`;
}
function statisticsPage(){let active=db.players.filter(p=>p.status!=="Nonaktif"&&p.status!=="Keluar"),first=active[0]?.id||"",selected=window.statPlayerId||first,p=db.players.find(x=>x.id===selected),a=p?latestScreening(p.id):null,st=a?screeningStats(a):null;if(!p)return `<div class="card empty">Tambahkan pemain untuk melihat statistik.</div>`;let groups=SCREENING_GROUPS.filter(g=>g.key!=="goalkeeper"||(a&&a.attributes&&g.items.some(x=>a.attributes[x[0]]))).map(g=>({g,v:st?.[g.key]||0}));let history=db.assessments.filter(x=>linkedPlayerId(x)===String(p.id)&&hasScreeningData(x)).sort((x,y)=>String(x.date||'').localeCompare(String(y.date||''))||String(x.createdAt||'').localeCompare(String(y.createdAt||''))),monthlyHistory=monthlyProgressForPlayer(p.id);return `<div class="section-head"><div><h2>Player Statistics</h2><span class="muted small">Kartu atribut ala Atribut · pembaruan setiap 3 bulan</span></div><div class="actions"><button class="btn light" onclick="go('assessment')">Input screening</button><button class="btn" onclick="go('reports')">Buat rapor</button></div></div><div class="toolbar"><select class="input" onchange="window.statPlayerId=this.value;render()">${active.map(x=>`<option value="${x.id}" ${x.id===p.id?"selected":""}>${esc(x.name)} · ${esc(x.group)}</option>`).join("")}</select></div><div class="fifa-player-card"><div class="fifa-card-top"><div class="fifa-card-rating">${st?.rating??"—"}<small>OVR</small></div><div class="fifa-card-club">TM</div></div><div class="fifa-card-portrait">${p.photo?`<img src="${p.photo}" alt="Foto ${esc(p.name)}">`:`<span>TM</span>`}</div><div class="fifa-card-info"><div class="fifa-card-position">${esc(normalizedPosition(p.position)||"POSISI —")} <span>${esc(p.group||"—")}</span></div><div class="fifa-card-name">${esc(p.name)}</div><div class="fifa-card-meta">${esc(p.foot||"Kaki belum diatur")} · ${st?.rating!==null&&st?.rating!==undefined?ratingTier(st.rating):"OVR belum lengkap"}</div><div class="fifa-card-bottom"><span>SSB TUNAS MUDA</span><span>${a?`SCREENING ${esc(a.date)}`:"BELUM DINILAI"}</span></div></div></div>${st?.rating!==null&&st?.rating!==undefined?`<div class="card fc-face-stats">${(st.position==="GK"?[["DIV","distribution"],["HAN","catching"],["REF","reflex"],["POS","gkPosition"],["BRV","bravery"],["PHY","physical"]]:[["PAC","pace"],["SHO","shooting"],["PAS","passing"],["DRI","dribbling"],["DEF","defending"],["PHY","physicality"]]).map(([label,key])=>`<div><b>${Math.round((st.position==="GK"?(key==="physical"?st.physical:st.goalkeeper?st.goalkeeper:screenAvg(a.attributes,[key])):st[key]||0)*20)}</b><span>${label}</span></div>`).join("")}</div>`:`<div class="notice">OVR belum tersedia. Lengkapi screening utama${/\b(gk|kiper|penjaga gawang|goalkeeper)\b/i.test(p.position||"")?" dan atribut kiper":""}.</div>`}${st?.recommendations?`<div class="card" style="margin-top:14px"><h3>Rekomendasi Pengembangan · ${esc(st.position||"Posisi belum ditentukan")}</h3><p><b>Kekuatan utama:</b> ${esc(st.recommendations.strength)}</p><p><b>Kekurangan pemain:</b> ${esc(st.recommendations.weakness||"Belum tersedia")}</p><p><b>Prioritas latihan:</b> ${esc(st.recommendations.focus)}</p><p class="muted small">Analisis otomatis berdasarkan atribut terkuat dan atribut dengan nilai terendah sesuai posisi pemain.</p></div>`:""}<div class="card radar-card"><div><h3>Radar Atribut Pemain</h3><p class="muted small">Visualisasi ringkas empat aspek utama berdasarkan screening terakhir.</p>${st?radarChart(st,300):`<p class="empty">Grafik akan muncul setelah screening pertama.</p>`}</div><div class="radar-legend">${["Fisik","Teknik","Taktik","Mental"].map((n,i)=>`<div><span>${n}</span><b>${st?Math.round((st[["physical","technical","game","mental"][i]]||0)*20):"—"}</b></div>`).join("")}</div></div><div class="grid Atribut-groups">${groups.map(({g,v})=>`<div class="card Atribut-panel"><h3>${g.label} <b>${v?Math.round(v*20):"—"}</b></h3>${g.items.map(([k,n])=>statBar(n,a?.attributes?.[k])).join("")}</div>`).join("")}</div><div class="card" style="margin-top:16px"><div class="section-head"><div><h3>Riwayat perkembangan</h3><span class="muted small">Rating keseluruhan per screening</span></div></div>${history.length?`<div class="table-wrap"><table><thead><tr><th>Tanggal</th><th>OVR</th><th>Fisik</th><th>Teknik</th><th>Pemahaman</th><th>Mental</th><th>Kategori</th><th>Aksi</th></tr></thead><tbody>${history.map(x=>{let z=screeningStats(x);return `<tr><td>${esc(x.date)}</td><td><b>${z.rating??"—"}</b></td><td>${Math.round(z.physical*20)}</td><td>${Math.round(z.technical*20)}</td><td>${Math.round(z.game*20)}</td><td>${Math.round(z.mental*20)}</td><td>${z.rating===null?'Arsip lama':ratingTier(z.rating)}</td><td><button class="btn danger" onclick="removeRecord('assessments','${x.id}','screening pemain')">Hapus</button></td></tr>`}).join("")}</tbody></table></div>`:`<p class="empty">Belum ada riwayat screening. Lakukan screening pertama sebagai baseline pemain.</p>`}</div>${history.filter(x=>x.attributes).length>1?trendSvg(history.filter(x=>x.attributes).slice().sort((x,y)=>(x.date||'').localeCompare(y.date||'')),'date',x=>screeningStats(x,p.position).rating??0,'Grafik perkembangan OVR'):''}${screeningComparison(history.filter(x=>x.attributes),p.position)}${monthlyHistory.filter(x=>progressAverage(x)!==null).length>1?trendSvg(monthlyHistory.filter(x=>progressAverage(x)!==null),'month',x=>progressAverage(x)*20,'Grafik progres bulanan'):''}<div class="card" style="margin-top:16px"><div class="section-head"><div><h3>Penilaian Progres Bulanan</h3><span class="muted small">Pemantauan latihan bulanan, terpisah dari screening utama</span></div><button class="btn" onclick="monthlyProgressForm('${p.id}')">+ Input progres</button></div>${monthlyHistory.length?`<div class="table-wrap"><table><thead><tr><th>Bulan</th><th>Fisik</th><th>Teknik</th><th>Taktik</th><th>Mental</th><th>Disiplin</th><th>Rata-rata</th><th>Pelatih</th><th>Aksi</th></tr></thead><tbody>${monthlyHistory.map(x=>{let avg=progressAverage(x)?.toFixed(2)??'—';return `<tr><td>${esc(x.month||'—')}</td><td>${x.scores?.physical??'—'}</td><td>${x.scores?.technical??'—'}</td><td>${x.scores?.tactical??'—'}</td><td>${x.scores?.mental??'—'}</td><td>${x.scores?.discipline??'—'}</td><td><b>${avg}</b></td><td>${esc(x.coach||'—')}</td><td><button class="btn danger" onclick="removeRecord('monthlyAssessments','${x.id}','progres bulanan')">Hapus</button></td></tr>`}).join('')}</tbody></table></div>`:`<p class="empty">Belum ada progres bulanan. Input evaluasi setelah sesi latihan atau akhir bulan.</p>`}</div>`}function monthlyProgressForm(playerId){
 const players=db.players.filter(p=>p.status!=="Nonaktif"&&p.status!=="Keluar");
 if(!players.length)return alert("Tambahkan pemain aktif terlebih dahulu.");
 const selected=players.find(p=>p.id===playerId)||players[0],month=today().slice(0,7);
 modal("Penilaian Progres Bulanan",`<form id="monthlyProgressForm" class="form-grid">
 <div class="field full"><label>Pemain *</label><select name="player" required>${players.map(p=>`<option value="${p.id}" ${p.id===selected.id?"selected":""}>${esc(p.name)} · ${esc(p.group||"")}</option>`).join("")}</select></div>
 <div class="field"><label>Bulan evaluasi *</label><input class="input" type="month" name="month" value="${month}" required></div><div class="field"><label>Pelatih / penguji</label><input class="input" name="coach" placeholder="Nama pelatih"></div>
 ${[['physical','Fisik'],['technical','Teknik'],['tactical','Taktik / pemahaman permainan'],['mental','Mental & sikap'],['discipline','Disiplin']].map(([k,n])=>`<div class="field"><label>${n} (1–5) *</label><select name="${k}" required><option value="">Pilih nilai</option>${[1,2,3,4,5].map(v=>`<option value="${v}">${v} · ${['','Sangat kurang','Kurang','Cukup','Baik','Sangat baik'][v]}</option>`).join('')}</select></div>`).join('')}
 <div class="field full"><label>Catatan perkembangan</label><textarea name="notes" placeholder="Perubahan yang terlihat selama latihan..."></textarea></div><div class="field full"><label>Kelebihan yang terlihat</label><textarea name="strengths"></textarea></div><div class="field full"><label>Target latihan bulan berikutnya</label><textarea name="targets"></textarea></div></form><div id="monthlyPreview" class="notice"><b>Pratinjau progres:</b> Pilih kelima nilai untuk melihat rata-rata.</div><p class="notice">Nilai progres bulanan tidak mengubah OVR screening utama. Data ini digunakan untuk membaca konsistensi perkembangan dan menyusun rapor.</p>`,()=>{
 const f=document.querySelector('#monthlyProgressForm');if(!f.reportValidity())return;const d=Object.fromEntries(new FormData(f));const scores={physical:Number(d.physical),technical:Number(d.technical),tactical:Number(d.tactical),mental:Number(d.mental),discipline:Number(d.discipline)};
 const duplicate=db.monthlyAssessments.find(x=>linkedPlayerId(x)===String(d.player)&&x.month===d.month);if(duplicate&&!confirm('Penilaian bulan ini untuk pemain tersebut sudah ada. Ganti dengan data baru?'))return;
 const record={id:duplicate?.id||crypto.randomUUID(),playerId:d.player,player:d.player,month:d.month,coach:d.coach,scores,notes:d.notes,strengths:d.strengths,targets:d.targets,updatedAt:new Date().toISOString()};if(duplicate)Object.assign(duplicate,record);else db.monthlyAssessments.push(record);
 save();closeModal();window.statPlayerId=d.player;render();alert('Penilaian progres bulanan berhasil disimpan dan terhubung ke statistik pemain.');
 },"Simpan progres bulanan");
 const form=document.querySelector('#monthlyProgressForm'),preview=document.querySelector('#monthlyPreview');
 const update=()=>{const d=Object.fromEntries(new FormData(form)),vals=['physical','technical','tactical','mental','discipline'].map(k=>Number(d[k])).filter(v=>v>=1&&v<=5),avg=vals.length?vals.reduce((a,b)=>a+b,0)/vals.length:null;preview.innerHTML=`<b>Pratinjau progres sebelum simpan</b><div>Rata-rata: <strong>${avg===null?'Belum lengkap':avg.toFixed(2)+'/5 ('+(avg*20).toFixed(0)+'/100)'}</strong></div><small class="muted">Nilai ini menjadi ringkasan progres, bukan OVR pemain.</small>`;};
 form.addEventListener('change',update);update();
}
function screeningPage(){
 const rows=db.assessments.filter(hasScreeningData).slice().sort(screeningOrder);
 const monthly=db.monthlyAssessments.slice().sort((a,b)=>(b.month||"").localeCompare(a.month||"")||(b.updatedAt||"").localeCompare(a.updatedAt||""));
 const monthlyMarkup=monthly.length?`<div class="table-wrap"><table><thead><tr><th>Bulan</th><th>Pemain</th><th>Kelompok</th><th>Fisik</th><th>Teknik</th><th>Taktik</th><th>Mental</th><th>Disiplin</th><th>Rata-rata</th><th>Pelatih</th><th>Catatan</th><th>Aksi</th></tr></thead><tbody>${monthly.map(x=>{const p=db.players.find(y=>String(y.id)===linkedPlayerId(x)),avg=progressAverage(x)?.toFixed(2)??'—';return `<tr><td><b>${esc(x.month||'—')}</b></td><td>${esc(p?.name||'Pemain tidak ditemukan')}</td><td>${esc(p?.group||'—')}</td><td>${x.scores?.physical??'—'}</td><td>${x.scores?.technical??'—'}</td><td>${x.scores?.tactical??'—'}</td><td>${x.scores?.mental??'—'}</td><td>${x.scores?.discipline??'—'}</td><td><b>${avg}</b></td><td>${esc(x.coach||'—')}</td><td>${esc(x.notes||'—')}</td><td><button class="btn danger" onclick="removeRecord('monthlyAssessments','${x.id}','progres bulanan')">Hapus</button></td></tr>`}).join('')}</tbody></table></div>`:`<div class="empty">Belum ada hasil progres bulanan. Klik <b>+ Progres Bulanan</b>, simpan penilaian, lalu hasilnya akan tampil di tabel ini.</div>`;
 return `<div class="section-head"><div><h2>Screening Teknis Pemain</h2><span class="muted small">Lakukan screening berkala setiap 3 bulan. Nilai screening menjadi dasar OVR dan rapor pemain.</span></div><div class="actions"><button class="btn light" onclick="monthlyProgressForm()">+ Progres Bulanan</button><button class="btn" onclick="assessmentForm()">+ Input Screening</button></div></div><div class="card table-wrap"><h3>Hasil Screening Utama</h3><table><thead><tr><th>Tanggal</th><th>Pemain</th><th>Kelompok</th><th>Posisi</th><th>OVR</th><th>Pelatih / Penguji</th><th>Aksi</th></tr></thead><tbody>${rows.map(x=>{const p=db.players.find(y=>String(y.id)===linkedPlayerId(x)),st=screeningStats(x,p?.position);return `<tr><td>${esc(x.date||"—")}</td><td><b>${esc(p?.name||"Pemain tidak ditemukan")}</b></td><td>${esc(p?.group||"—")}</td><td>${esc(normalizedPosition(p?.position)||"—")}</td><td><b>${st.rating??"—"}</b></td><td>${esc(x.coach||"—")}</td><td><button class="btn danger" onclick="removeRecord('assessments','${x.id}','screening pemain')">Hapus</button></td></tr>`}).join("")||`<tr><td colspan="7" class="empty">Belum ada hasil screening. Input screening pertama untuk memulai penilaian OVR.</td></tr>`}</tbody></table></div><div class="card" style="margin-top:16px"><div class="section-head"><div><h3>Hasil Progres Bulanan</h3><span class="muted small">Semua evaluasi bulanan yang sudah disimpan, terpisah dari OVR screening.</span></div><span class="badge">${monthly.length} catatan</span></div>${monthlyMarkup}</div>`;
}
function assessmentForm(){if(!db.players.length)return alert("Tambahkan pemain terlebih dahulu.");const sections=SCREENING_GROUPS.map(g=>`<div class="field full screening-section"><h3>${g.label}</h3><div class="screening-grid">${g.items.map(([k,n])=>`<label title="${esc(rubricHint(k))}">${n}<select name="${k}"><option value="">${g.key==="goalkeeper"?"Tidak dinilai":"Pilih nilai"}</option>${[1,2,3,4,5].map(v=>`<option value="${v}">${v} · ${["","Sangat kurang","Kurang","Cukup","Baik","Sangat baik"][v]}</option>`).join("")}</select><small class="muted">Arahkan kursor ke indikator untuk melihat rubrik nilai 1–5.</small></label>`).join("")}</div></div>`).join("");modal("Screening & penilaian pemain",`<form id="assessForm" class="form-grid"><div class="field full"><label>Pemain</label><select name="player">${db.players.filter(p=>p.status!=="Nonaktif"&&p.status!=="Keluar").map(p=>`<option value="${p.id}">${esc(p.name)} · ${esc(p.group)} · ${esc(normalizedPosition(p.position))}</option>`).join("")}</select><small class="muted">OVR otomatis mengikuti posisi utama pada biodata pemain. Ubah posisi melalui Data Pemain jika diperlukan.</small></div><div class="field"><label>Tanggal screening</label><input class="input" type="date" name="date" value="${today()}" required></div><div class="field"><label>Pelatih / penguji</label><input class="input" name="coach" placeholder="Nama pelatih"></div>${sections}<div class="field full"><label>Catatan fisik</label><textarea name="physicalNotes"></textarea></div><div class="field full"><label>Catatan teknik</label><textarea name="technicalNotes"></textarea></div><div class="field full"><label>Catatan pemahaman permainan</label><textarea name="gameNotes"></textarea></div><div class="field full"><label>Catatan mental & sikap</label><textarea name="mentalNotes"></textarea></div><div class="field full"><label>Potensi / kelebihan pemain</label><textarea name="strengths"></textarea></div><div class="field full"><label>Aspek yang perlu ditingkatkan & program latihan</label><textarea name="targets"></textarea></div></form><div id="screeningPreview" class="notice"><b>Pratinjau hasil:</b> Lengkapi nilai untuk melihat perkiraan OVR sebelum disimpan.</div><p class="notice"><b>Panduan skala penilaian:</b> 1 = Sangat kurang (belum mampu / perlu pendampingan intensif); 2 = Kurang (mulai mampu tetapi belum konsisten); 3 = Cukup (mampu pada situasi sederhana); 4 = Baik (mampu dan cukup konsisten); 5 = Sangat baik (sangat konsisten dan dapat diterapkan dalam situasi pertandingan). Gunakan pengamatan latihan/pertandingan dengan standar yang sama antar-pelatih. Atribut kiper wajib dilengkapi jika posisi pemain adalah GK.</p>`,()=>{let f=$("#assessForm");if(!f.reportValidity())return;let d=Object.fromEntries(new FormData(f)),attrs={};SCREENING_GROUPS.forEach(g=>g.items.forEach(([k])=>{if(d[k]!=="")attrs[k]=Number(d[k]);delete d[k]}));let base=SCREENING_GROUPS.slice(0,4).flatMap(g=>g.items.map(x=>x[0]));if(base.some(k=>!attrs[k]))return alert("Lengkapi seluruh 23 komponen screening fisik, teknik, pemahaman permainan, dan mental.");const selectedPlayer=db.players.find(p=>p.id===d.player),isGK=/\b(gk|kiper|penjaga gawang|goalkeeper)\b/i.test(selectedPlayer?.position||"");if(isGK&&SCREENING_GROUPS.find(g=>g.key==="goalkeeper").items.some(([k])=>!attrs[k]))return alert("Pemain berposisi kiper wajib melengkapi 5 atribut khusus kiper.");let record={id:crypto.randomUUID(),playerId:d.player,player:d.player,date:d.date,coach:d.coach,attributes:attrs,notes:[d.physicalNotes,d.technicalNotes,d.gameNotes,d.mentalNotes].filter(Boolean).join(" | "),physicalNotes:d.physicalNotes,technicalNotes:d.technicalNotes,gameNotes:d.gameNotes,mentalNotes:d.mentalNotes,strengths:d.strengths,targets:d.targets};db.assessments.push(record);save();closeModal();render();alert(`Screening tersimpan. ${screeningStats(record).rating!==null?`Rating OVR: ${screeningStats(record).rating}/100.`:"OVR belum tersedia; periksa kelengkapan atribut."}`)},"Simpan screening")
 const form=document.querySelector('#assessForm'),preview=document.querySelector('#screeningPreview');
 const updatePreview=()=>{const data=Object.fromEntries(new FormData(form));const attrs={};SCREENING_GROUPS.forEach(g=>g.items.forEach(([k])=>{if(data[k])attrs[k]=Number(data[k])}));const player=db.players.find(x=>x.id===data.player),stats=screeningStats({player:data.player,attributes:attrs},player?.position);const complete=SCREENING_GROUPS.slice(0,4).flatMap(g=>g.items.map(x=>x[0])).every(k=>attrs[k]);preview.innerHTML=`<b>Pratinjau hasil sebelum simpan</b><div>OVR perkiraan: <strong>${complete&&stats.rating!==null?stats.rating+'/100':'Belum lengkap'}</strong></div><small class="muted">OVR akhir mengikuti posisi utama dan seluruh atribut wajib.</small>`;};
 form.addEventListener('change',updatePreview);updatePreview();
}

const MATCH_METRICS=[
 ["pass","Passing","Percobaan passing","Berhasil"],
 ["shot","Shooting","Jumlah tembakan","Tepat sasaran"],
 ["dribble","Dribbling","Percobaan dribbling","Berhasil"],
 ["tackle","Tackle","Percobaan tackle","Berhasil"],
 ["cross","Crossing","Percobaan crossing","Akurat"]
];
function matchPct(success,total){return total>0?Math.round(success/total*100):0}
// Mode live: setiap ketukan langsung mengubah catatan pertandingan dan memicu simpan otomatis.
window.liveSelectedPlayer=null;
function liveMatchSetup(){
 if(!db.players.length)return alert("Tambahkan pemain terlebih dahulu.");
 const groups=[...new Set(db.players.filter(p=>p.status!=="Nonaktif"&&p.status!=="Keluar").map(p=>p.group).filter(Boolean))];
 modal("Mulai pencatatan pertandingan",`<form id="liveSetup" class="form-grid">
 <div class="field"><label>Tanggal</label><input class="input" type="date" name="date" value="${today()}" required></div>
 <div class="field"><label>Kelompok</label><select class="input" name="group">${groups.map(g=>`<option>${esc(g)}</option>`).join("")}</select></div>
 <div class="field"><label>Nama lawan</label><input class="input" name="opponent" placeholder="Nama tim lawan"></div>
 <div class="field"><label>Pelatih</label><input class="input" name="coach" placeholder="Nama pelatih pencatat"></div>
 <div class="field"><label>Durasi babak (menit)</label><input class="input" type="number" name="halfMinutes" value="25" min="1" max="60"></div>
 <div class="field"><label>Jumlah babak</label><select class="input" name="halves"><option value="2">2 babak</option><option value="4">4 kuarter</option></select></div>
 </form><p class="notice">Pilih kelompok terlebih dahulu. Pemain dapat dipilih dan diganti selama pertandingan berlangsung. Statistik tersimpan setiap kali tombol aksi ditekan.</p>`,()=>{
 const f=$("#liveSetup");if(!f.reportValidity())return;const d=Object.fromEntries(new FormData(f));
 const roster=db.players.filter(p=>p.group===d.group&&p.status!=="Nonaktif"&&p.status!=="Keluar");if(!roster.length)return alert("Tidak ada pemain aktif di kelompok ini.");
 const m={id:crypto.randomUUID(),date:d.date,group:d.group,opponent:d.opponent,coach:d.coach,score:"0-0",goals:0,notes:"",status:"live",half:1,halves:Number(d.halves),halfMinutes:Number(d.halfMinutes),startedAt:new Date().toISOString(),players:roster.map(p=>({player:p.id,played:false,stats:Object.fromEntries(MATCH_METRICS.map(([k])=>[k,{attempts:0,success:0}])),goals:0,assists:0,minutes:0,interceptions:0,recoveries:0,notes:""}))};
 db.matches.push(m);window.liveSelectedPlayer=roster[0].id;window.liveMatchId=m.id;save();closeModal();go("liveMatch");
 },"Mulai sekarang");
}
function liveMatchRecord(){return db.matches.find(m=>m.id===window.liveMatchId&&m.status==="live")||db.matches.find(m=>m.status==="live")||null}
function liveMatchPage(){
 const m=liveMatchRecord();if(!m)return `<div class="card"><p>Tidak ada pertandingan yang sedang berjalan.</p><button class="btn" onclick="go('matches')">Kembali</button></div>`;
 const roster=m.players||[];if(!roster.some(x=>x.player===window.liveSelectedPlayer))window.liveSelectedPlayer=roster[0]?.player;
 const x=roster.find(y=>y.player===window.liveSelectedPlayer)||roster[0],p=db.players.find(y=>y.id===x?.player);
 const pname=id=>db.players.find(y=>y.id===id)?.name||"Pemain";
 const metrics=MATCH_METRICS.map(([k,n])=>{const z=x.stats?.[k]||{attempts:0,success:0};return `<div class="live-stat"><div><b>${n}</b><strong>${k==="shot"?`${z.attempts}/${z.success}`:`${z.success}/${z.attempts}`}</strong><small>${matchPct(z.success,z.attempts)}% berhasil</small></div><div class="live-stat-actions"><button onclick="liveAction('${k}','fail')" aria-label="Tambah percobaan gagal">− Gagal</button><button class="success" onclick="liveAction('${k}','success')">✓ Berhasil</button></div></div>`}).join("");
 const played=roster.filter(y=>y.played).length;
 return `<div class="live-top"><div><span class="live-label">● PENCATATAN LANGSUNG</span><h2>${esc(m.opponent||"Pertandingan")}</h2><p>${esc(m.group)} · ${esc(m.date)} · ${esc(m.coach||"Pelatih")}</p></div><div class="live-score"><small>SKOR</small><b>${esc(m.score||"0-0")}</b><button class="btn light" onclick="liveEditScore()">Ubah skor</button></div></div>
 <div class="live-controls"><div><small>PERIODE</small><b>${m.half}/${m.halves} · ${m.half<=Math.ceil(m.halves/2)?(m.halves===2?"Babak ":"Kuarter ")+(m.half):"Periode "+m.half}</b></div><button class="btn light" onclick="liveNextHalf()">Periode berikutnya →</button><span class="live-saved">● Tersimpan otomatis</span></div>
 <div class="notice">Cara input: pilih pemain, lalu ketuk <b>✓ Berhasil</b> atau <b>− Gagal</b>. Tidak perlu mengetik angka. Untuk shooting, berhasil berarti tepat sasaran.</div>
 <div class="card live-player-picker"><label>Pemain yang sedang dicatat</label><select class="input" onchange="window.liveSelectedPlayer=this.value;render()">${roster.map(y=>`<option value="${y.player}" ${y.player===x.player?"selected":""}>${esc(pname(y.player))}</option>`).join("")}</select><button class="btn light" onclick="liveTogglePlayed('${x.player}')">${x.played?"✓ Sudah dimainkan":"＋ Tandai dimainkan"}</button></div>
 <div class="live-layout"><section class="card"><div class="section-head"><div><h3>${esc(p?.name||"Pemain")}</h3><span class="muted small">Ketuk tombol sesuai kejadian di lapangan</span></div></div>${metrics}
 <div class="live-extra"><button onclick="liveSimple('goals')">⚽ Gol <b>${x.goals||0}</b></button><button onclick="liveSimple('assists')">🅰 Assist <b>${x.assists||0}</b></button><button onclick="liveSimple('interceptions')">✋ Intersep <b>${x.interceptions||0}</b></button><button onclick="liveSimple('recoveries')">↩ Recovery <b>${x.recoveries||0}</b></button></div>
 <label class="field live-note">Catatan singkat pemain<textarea id="liveNote" placeholder="Contoh: umpan progresif bagus">${esc(x.notes||"")}</textarea></label><button class="btn" onclick="liveSaveNote()">Simpan catatan</button></section>
 <aside class="card"><h3>Daftar pemain</h3><p class="muted small">${played} dari ${roster.length} pemain ditandai bermain</p>${roster.map(y=>`<button class="live-roster ${y.player===x.player?"active":""}" onclick="window.liveSelectedPlayer='${y.player}';render()"><span>${esc(pname(y.player))}</span><b>${(y.goals||0)} G · ${(y.stats?.pass?.success||0)}/${(y.stats?.pass?.attempts||0)} P</b></button>`).join("")}</aside></div>
 <div class="live-footer"><button class="btn light" onclick="go('matches')">Simpan & keluar</button><button class="btn danger" onclick="liveFinish()">Akhiri pertandingan</button></div>`;
}
function liveGetPlayer(){const m=liveMatchRecord();return {m,x:m?.players?.find(y=>y.player===window.liveSelectedPlayer)}}
function liveAction(key,result){const {m,x}=liveGetPlayer();if(!m||!x)return;const z=x.stats[key]||(x.stats[key]={attempts:0,success:0});z.attempts++;if(result==="success")z.success++;x.played=true;save();render();}
function liveSimple(key){const {m,x}=liveGetPlayer();if(!m||!x)return;x[key]=(Number(x[key])||0)+1;x.played=true;if(key==="goals")m.goals=(Number(m.goals)||0)+1;save();render();}
function liveTogglePlayed(id){const {m}=liveGetPlayer();const x=m?.players.find(y=>y.player===id);if(x){x.played=!x.played;save();render();}}
function liveSaveNote(){const {x}=liveGetPlayer();if(!x)return;x.notes=$("#liveNote").value;save();alert("Catatan tersimpan.")}
function liveEditScore(){const m=liveMatchRecord();if(!m)return;const v=prompt("Masukkan skor, contoh 2-1",m.score||"0-0");if(v!==null){m.score=v.trim();save();render();}}
function liveNextHalf(){const m=liveMatchRecord();if(!m)return;if(m.half>=m.halves)return alert("Ini sudah periode terakhir. Akhiri pertandingan jika selesai.");m.half++;save();render();}
function liveFinish(){const m=liveMatchRecord();if(!m)return;if(!confirm("Akhiri pertandingan dan simpan statistik final?"))return;m.status="finished";m.finishedAt=new Date().toISOString();m.players.forEach(x=>{if(x.played&&!(x.minutes>0))x.minutes=m.halfMinutes*m.half;});save();window.liveMatchId=null;go("matches");alert("Pertandingan selesai. Statistik tersimpan.");}
function matchesPage(){
 const rows=db.matches.slice().sort((a,b)=>b.date.localeCompare(a.date));
 const totalPlayers=new Set(rows.flatMap(m=>(m.players||[]).map(x=>x.player))).size;
 return `<div class="section-head"><div><h2>Statistik Performa Pertandingan</h2><span class="muted small">Catat aksi individu pemain pada setiap pertandingan</span></div><button class="btn" onclick="liveMatchSetup()">▶ Mulai pertandingan live</button></div>
 <div class="grid stats" style="margin-bottom:16px">${stat("Total pertandingan",rows.length,"Pertandingan tercatat")}${stat("Pemain terlibat",totalPlayers,"Pemain unik")}${stat("Total gol",rows.reduce((n,m)=>n+(Number(m.goals)||0),0),"Gol seluruh pertandingan")}${stat("Rata-rata pemain / laga",rows.length?(rows.reduce((n,m)=>n+(m.players||[]).filter(x=>x.played).length,0)/rows.length).toFixed(1):"0","Pemain dimainkan")}</div>
 <div class="notice" style="margin-bottom:14px"><b>Cara membaca:</b> Passing 10/15 = 10 berhasil dari 15 percobaan. Shooting 5/1 = 5 tembakan, 1 tepat sasaran. Persentase dihitung otomatis. Masukkan angka berhasil lebih kecil atau sama dengan jumlah percobaan.</div>
 <div class="card table-wrap"><table><thead><tr><th>Tanggal</th><th>Lawan</th><th>Kelompok</th><th>Skor</th><th>Pemain</th><th>Gol</th><th>Pelatih</th><th>Aksi</th></tr></thead><tbody>${rows.length?rows.map(m=>`<tr><td>${esc(m.date)}</td><td><b>${esc(m.opponent||"Latihan internal")}</b></td><td>${esc(m.group||"—")}</td><td><b>${esc(m.score||"—")}</b></td><td>${(m.players||[]).filter(x=>x.played).length}</td><td>${m.goals||0}</td><td>${esc(m.coach||"—")}</td><td><div class="actions">${m.status==="live"?`<button class="btn" onclick="window.liveMatchId='${m.id}';window.liveSelectedPlayer='${m.players?.[0]?.player||""}';go('liveMatch')">Lanjutkan</button>`:""}<button onclick="matchDetail('${m.id}')">Detail</button><button onclick="removeMatch('${m.id}')">Hapus</button></div></td></tr>`).join(""):`<tr><td colspan="8" class="empty">Belum ada statistik pertandingan. Klik “Catat pertandingan” untuk mulai.</td></tr>`}</tbody></table></div>`;
}
function matchForm(){
 if(!db.players.length)return alert("Tambahkan pemain terlebih dahulu.");
 const groups=[...new Set(db.players.map(p=>p.group).filter(Boolean))];
 const group=groups[0]||db.groups[0]||"";
 const roster=()=>db.players.filter(p=>p.group===($("#matchGroup")?.value||group)&&p.status!=="Nonaktif"&&p.status!=="Keluar");
 const playerRows=()=>roster().map(p=>`<div class="match-player"><label class="match-player-head"><input type="checkbox" name="played_${p.id}" checked><b>${esc(p.name)}</b><small>${esc(p.position||p.group||"")}</small></label><div class="match-metrics">${MATCH_METRICS.map(([k,n,a,b])=>`<label>${n}<span><input class="input match-num" type="number" min="0" value="0" name="${k}_total_${p.id}" aria-label="${a}"><i>/</i><input class="input match-num" type="number" min="0" value="0" name="${k}_success_${p.id}" aria-label="${b}"></span></label>`).join("")}<label>Gol<input class="input" type="number" min="0" value="0" name="goals_${p.id}"></label><label>Assist<input class="input" type="number" min="0" value="0" name="assists_${p.id}"></label><label>Menit bermain<input class="input" type="number" min="0" max="150" value="0" name="minutes_${p.id}"></label><label>Intersep<input class="input" type="number" min="0" value="0" name="interceptions_${p.id}"></label><label>Recovery<input class="input" type="number" min="0" value="0" name="recoveries_${p.id}"></label></div><label class="match-note">Catatan pelatih <input class="input" name="notes_${p.id}" placeholder="Contoh: visi bermain bagus, perlu lebih cepat melepas bola"></label></div>`).join("");
 modal("Catat statistik pertandingan",`<form id="matchForm" class="form-grid">
 <div class="field"><label>Tanggal pertandingan *</label><input class="input" type="date" name="date" value="${today()}" required></div>
 <div class="field"><label>Kelompok *</label><select class="input" id="matchGroup" name="group">${groups.map(g=>`<option value="${esc(g)}">${esc(g)}</option>`).join("")}</select></div>
 <div class="field"><label>Nama lawan</label><input class="input" name="opponent" placeholder="Nama tim lawan"></div>
 <div class="field"><label>Skor akhir</label><input class="input" name="score" placeholder="Contoh: 2-1"></div>
 <div class="field"><label>Nama pelatih</label><input class="input" name="coach" placeholder="Pelatih pencatat"></div>
 <div class="field"><label>Gol tim</label><input class="input" type="number" name="teamGoals" min="0" value="0"></div>
 <div class="field full"><label>Catatan pertandingan</label><textarea name="notes" placeholder="Evaluasi umum pertandingan"></textarea></div>
 <div class="field full"><h3>Statistik individu pemain</h3><p class="muted small">Centang pemain yang dimainkan. Isi angka kiri sebagai total percobaan dan angka kanan sebagai aksi berhasil/tepat sasaran.</p><div id="matchRoster">${playerRows()}</div></div>
 </form>`,()=>{
 const f=$("#matchForm");if(!f.reportValidity())return;
 const d=Object.fromEntries(new FormData(f));const list=roster();const players=[];
 for(const p of list){
  const played=!!f.elements[`played_${p.id}`]?.checked;
  if(!played)continue;
  const stats={};
  for(const [k] of MATCH_METRICS){
   const total=Number(d[`${k}_total_${p.id}`])||0,success=Number(d[`${k}_success_${p.id}`])||0;
   if(success>total)return alert(`${p.name}: jumlah ${k} berhasil tidak boleh melebihi percobaan.`);
   stats[k]={attempts:total,success};
  }
  players.push({player:p.id,played:true,stats,goals:Number(d[`goals_${p.id}`])||0,assists:Number(d[`assists_${p.id}`])||0,minutes:Number(d[`minutes_${p.id}`])||0,interceptions:Number(d[`interceptions_${p.id}`])||0,recoveries:Number(d[`recoveries_${p.id}`])||0,notes:d[`notes_${p.id}`]||""});
 }
 if(!players.length)return alert("Pilih minimal satu pemain yang dimainkan.");
 db.matches.push({id:crypto.randomUUID(),date:d.date,group:d.group,opponent:d.opponent,score:d.score,coach:d.coach,goals:Number(d.teamGoals)||0,notes:d.notes,players});
 save();closeModal();render();alert("Statistik pertandingan berhasil disimpan.");
 },"Simpan statistik");
 const groupSelect=$("#matchGroup");
 groupSelect.addEventListener("change",()=>{$("#matchRoster").innerHTML=playerRows();});
}
function matchDetail(id){
 const m=db.matches.find(x=>x.id===id);if(!m)return;
 const rows=(m.players||[]).map(x=>{const p=db.players.find(y=>y.id===x.player);return `<tr><td><b>${esc(p?.name||"Pemain diarsipkan")}</b></td>${MATCH_METRICS.map(([k,n])=>{const attempts=x.stats?.[k]?.attempts||0,success=x.stats?.[k]?.success||0;const shown=k==="shot"?`${attempts}/${success}`:`${success}/${attempts}`;return `<td>${shown}<small class="muted"> (${matchPct(success,attempts)}%)</small></td>`}).join("")}<td>${x.goals||0}</td><td>${x.assists||0}</td><td>${x.minutes||0}'</td><td>${esc(x.notes||"—")}</td></tr>`}).join("");
 modal(`Detail pertandingan · ${esc(m.opponent||"Pertandingan")}`,`<p><b>${esc(m.date)}</b> · ${esc(m.group)} · Skor ${esc(m.score||"—")}</p><p class="muted small">Pelatih: ${esc(m.coach||"—")} · ${esc(m.notes||"Tidak ada catatan umum")}</p><div class="table-wrap"><table><thead><tr><th>Pemain</th>${MATCH_METRICS.map(x=>`<th>${x[1]}</th>`).join("")}<th>Gol</th><th>Assist</th><th>Menit</th><th>Catatan</th></tr></thead><tbody>${rows}</tbody></table></div>`,()=>closeModal(),"Tutup");
}
function removeMatch(id){if(!confirm("Hapus catatan pertandingan beserta statistik individunya?"))return;db.matches=db.matches.filter(m=>m.id!==id);save();render();}

function accountOptions(selected=""){return db.accounts.map(a=>`<option value="${esc(a.code)}" ${a.code===selected?"selected":""}>${esc(a.code)} — ${esc(a.name)}</option>`).join("")}
function journalRows(list){
 return list.length?list.slice().sort((x,y)=>(y.date||"").localeCompare(x.date||"")).map(j=>{
  const debitName=db.accounts.find(x=>x.code===j.debitCode)?.name||"Akun tidak ditemukan";
  const creditName=db.accounts.find(x=>x.code===j.creditCode)?.name||"Akun tidak ditemukan";
  const amount=Number(j.amount)||0;
  return `<tr><td>${esc(j.date)}</td><td>${esc(j.number||"—")}</td><td>${esc(j.note)}</td><td>${esc(j.debitCode)} — ${esc(debitName)}</td><td class="num"><b>${money(amount)}</b></td><td>${esc(j.creditCode)} — ${esc(creditName)}</td><td class="num"><b>${money(amount)}</b></td><td><button class="btn danger" onclick="deleteJournal('${j.id}')">Hapus</button></td></tr>`;
 }).join(""):`<tr><td colspan="8" class="empty">Belum ada jurnal umum.</td></tr>`;
}
function journalForm(){modal("Tambah jurnal umum",`<form id="journalForm" class="form-grid">
<div class="field"><label>Tanggal</label><input class="input" type="date" name="date" value="${today()}" required></div>
<div class="field"><label>Nomor bukti (opsional)</label><input class="input" name="number" placeholder="Contoh: JU-001"></div>
<div class="field full"><label>Keterangan transaksi</label><textarea name="note" required placeholder="Contoh: Penerimaan iuran siswa bulan Juni"></textarea></div>
<div class="field"><label>Akun debit</label><select class="input" name="debitCode" required>${accountOptions("1-100")}</select></div>
<div class="field"><label>Akun kredit</label><select class="input" name="creditCode" required>${accountOptions("4-100")}</select></div>
<div class="field full"><label>Nominal (Rp)</label><input class="input" type="number" name="amount" min="1" step="1" required placeholder="100000"></div>
</form><p class="muted small">Sistem mencatat nilai yang sama pada sisi debit dan kredit. Pastikan pemilihan akun sesuai bukti transaksi.</p>`,()=>{const f=$("#journalForm");if(!f.reportValidity())return;const d=Object.fromEntries(new FormData(f));d.amount=Number(d.amount);if(d.debitCode===d.creditCode)return alert("Akun debit dan kredit harus berbeda.");if(!Number.isFinite(d.amount)||d.amount<=0)return alert("Nominal harus lebih dari nol.");d.id=crypto.randomUUID();d.number=d.number||`JU-${d.date.replaceAll("-","")}-${String(Date.now()).slice(-4)}`;d.createdAt=new Date().toISOString();db.journalEntries.push(d);save();closeModal();render() },"Simpan jurnal")}
function deleteJournal(id){if(!confirm("Hapus jurnal ini?"))return;db.journalEntries=db.journalEntries.filter(j=>j.id!==id);save();render()}
function trialBalanceData(){return db.accounts.map(a=>{const debit=db.journalEntries.filter(j=>j.debitCode===a.code).reduce((v,j)=>v+(+j.amount||0),0),credit=db.journalEntries.filter(j=>j.creditCode===a.code).reduce((v,j)=>v+(+j.amount||0),0);return {...a,debit,credit,saldoDebit:Math.max(0,debit-credit),saldoKredit:Math.max(0,credit-debit)}}).filter(a=>a.debit||a.credit)}
function trialBalanceMarkup(){const rows=trialBalanceData();const td=rows.reduce((v,a)=>v+a.saldoDebit,0),tk=rows.reduce((v,a)=>v+a.saldoKredit,0);return `<table><thead><tr><th>Kode</th><th>Nama rekening</th><th>Jenis</th><th>Total debit</th><th>Total kredit</th><th>Saldo debit</th><th>Saldo kredit</th></tr></thead><tbody>${rows.map(a=>`<tr><td>${esc(a.code)}</td><td>${esc(a.name)}</td><td>${esc(a.type)}</td><td>${money(a.debit)}</td><td>${money(a.credit)}</td><td>${money(a.saldoDebit)}</td><td>${money(a.saldoKredit)}</td></tr>`).join("")||`<tr><td colspan="7" class="empty">Belum ada jurnal untuk dihitung.</td></tr>`}</tbody><tfoot><tr><th colspan="5">Total saldo</th><th>${money(td)}</th><th>${money(tk)}</th></tr></tfoot></table><p class="muted small" style="padding:10px 12px;margin:0">Status: ${td===tk?'<b style="color:#16804a">Seimbang</b>':'<b style="color:#b42318">Belum seimbang</b>'} · Total saldo debit dan kredit harus sama.</p>`}
function renderJournalLedger(){const el=$("#journalLedgerArea");if(el)el.innerHTML=journalLedgerMarkup()}
function journalLedgerMarkup(){const code=$("#journalLedgerAccount")?.value||db.accounts[0]?.code;const a=db.accounts.find(x=>x.code===code);if(!a)return '<p class="empty">Belum ada rekening.</p>';let bal=0;const rows=db.journalEntries.filter(j=>j.debitCode===code||j.creditCode===code).sort((x,y)=>(x.date||"").localeCompare(y.date||"")).map(j=>{const d=j.debitCode===code?+j.amount:0,k=j.creditCode===code?+j.amount:0;bal+=d-k;return `<tr><td>${esc(j.date)}</td><td>${esc(j.number)}</td><td>${esc(j.note)}</td><td>${d?money(d):"—"}</td><td>${k?money(k):"—"}</td><td><b>${money(bal)}</b></td></tr>`}).join("");return `<div style="padding:12px"><b>${esc(a.code)} — ${esc(a.name)}</b></div><table><thead><tr><th>Tanggal</th><th>No. Bukti</th><th>Keterangan</th><th>Debit</th><th>Kredit</th><th>Saldo mutasi</th></tr></thead><tbody>${rows||'<tr><td colspan="6" class="empty">Belum ada mutasi rekening ini.</td></tr>'}</tbody></table>`}
function printTrialBalance(){const w=window.open("","_blank");if(!w)return alert("Izinkan pop-up browser untuk mencetak.");w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Neraca Saldo</title><style>body{font:12px Arial;padding:20px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #aaa;padding:7px;text-align:left}</style></head><body><h2>${esc(clubName())} — Neraca Saldo</h2><p>Dicetak ${today()}</p>${trialBalanceMarkup()}</body></html>`);w.document.close();w.print()}
function financePage(){
 let income=db.transactions.filter(t=>t.type==="Masuk").reduce((s,t)=>s+ +(t.amount||0),0),expense=db.transactions.filter(t=>t.type==="Keluar").reduce((s,t)=>s+ +(t.amount||0),0);
 const unpaid=db.bills.filter(b=>b.status!=="Lunas").reduce((s,b)=>s+ +(b.amount||0),0);
 return `<div class="grid stats">${stat("Total pemasukan",money(income),"Termasuk pembayaran tagihan")}${stat("Total pengeluaran",money(expense),"Biaya operasional tercatat")}${stat("Saldo kas",money(income-expense),"Pemasukan dikurangi pengeluaran")}${stat("Sisa tagihan",money(unpaid),db.bills.filter(b=>b.status!=="Lunas").length+" tagihan belum lunas")}</div>
 <div class="section-head"><div><h2>Pengaturan jenis biaya</h2><span class="muted small">SPP awal Rp25.000 per bulan; nominal dapat diubah sesuai kesepakatan</span></div><button class="btn" onclick="feeTypeForm()">+ Tambah biaya</button></div>
 <div class="card table-wrap"><table><thead><tr><th>Nama biaya</th><th>Nominal</th><th>Skema</th><th>Status</th><th>Aksi</th></tr></thead><tbody>${db.feeTypes.map(f=>`<tr><td><b>${esc(f.name)}</b></td><td>${money(f.amount)}</td><td>${f.frequency==="monthly"?"Per bulan":"Sekali bayar"}</td><td>${f.active?"Aktif":"Nonaktif"}</td><td><div class="actions"><button onclick="feeTypeForm('${f.id}')">Edit</button><button class="btn danger" onclick="deleteFeeType('${f.id}')">Hapus</button></div></td></tr>`).join("")||`<tr><td colspan="5" class="empty">Belum ada jenis biaya.</td></tr>`}</tbody></table></div>
 <div class="section-head" style="margin-top:24px"><div><h2>Tagihan pemain</h2><span class="muted small">Buat tagihan, catat pelunasan, dan cetak kwitansi pembayaran</span></div><button class="btn" onclick="generateBillsForm()">+ Buat tagihan</button></div>
 <div class="toolbar"><select id="billFilter" onchange="filterBills()"><option value="">Semua status</option><option>Belum lunas</option><option>Lunas</option></select><input class="input" id="billSearch" placeholder="Cari nama pemain / tagihan..." oninput="filterBills()"></div>
 <div class="card table-wrap"><table><thead><tr><th>Pemain</th><th>Jenis biaya</th><th>Periode</th><th>Jatuh tempo</th><th>Nominal</th><th>Status</th><th>Aksi</th></tr></thead><tbody id="billRows">${billRows(db.bills)}</tbody></table></div>
 <div class="section-head" style="margin-top:24px"><div><h2>Buku kas dan transaksi</h2><span class="muted small">Catat pemasukan lain maupun pengeluaran operasional SSB</span></div><button class="btn" onclick="transactionForm()">+ Catat transaksi</button></div>
 <div class="toolbar"><input class="input" id="transactionSearch" placeholder="Cari kategori / keterangan..." oninput="filterTransactions()"><select id="transactionType" onchange="filterTransactions()"><option value="">Semua transaksi</option><option>Masuk</option><option>Keluar</option></select></div>
 <div class="card table-wrap"><table><thead><tr><th>Tanggal</th><th>No. Bukti</th><th>Jenis</th><th>Kategori</th><th>Keterangan</th><th>Nominal</th><th>Aksi</th></tr></thead><tbody id="transactionRows">${transactionRows(db.transactions)}</tbody></table></div>
 <div class="section-head" style="margin-top:28px"><div><h2>Jurnal umum (debit & kredit)</h2><span class="muted small">Transaksi kas dan pembayaran tagihan otomatis diposting ke jurnal berpasangan</span></div><button class="btn" onclick="journalForm()">+ Tambah jurnal</button></div>
 <div class="notice" style="margin-bottom:12px">Setiap transaksi dari Buku Kas maupun pembayaran tagihan otomatis membentuk jurnal debit-kredit. Jurnal otomatis terhubung dengan transaksi asal; jika transaksi dihapus, jurnal terkait ikut dihapus. Jurnal manual tetap dapat ditambahkan dari tombol Tambah jurnal.</div>
 <div class="card table-wrap"><table><thead><tr><th>Tanggal</th><th>No. Bukti</th><th>Keterangan</th><th>Akun debit</th><th>Debit (Rp)</th><th>Akun kredit</th><th>Kredit (Rp)</th><th>Aksi</th></tr></thead><tbody>${journalRows(db.journalEntries)}</tbody></table></div>
 <div class="section-head" style="margin-top:24px"><div><h2>Neraca saldo</h2><span class="muted small">Rekap saldo debit dan kredit dari seluruh jurnal</span></div><button class="btn light" onclick="printTrialBalance()">Cetak neraca saldo</button></div>
 <div class="card table-wrap" id="trialBalanceArea">${trialBalanceMarkup()}</div>
 <div class="section-head" style="margin-top:24px"><div><h2>Buku besar per rekening</h2><span class="muted small">Telusuri mutasi jurnal berdasarkan kode rekening</span></div></div>
 <div class="card" style="padding:16px;margin-bottom:12px"><div class="field"><label>Pilih rekening</label><select class="input" id="journalLedgerAccount" onchange="renderJournalLedger()">${accountOptions()}</select></div></div>
 <div class="card table-wrap" id="journalLedgerArea">${journalLedgerMarkup()}</div>
 <div class="section-head" style="margin-top:28px"><div><h2>Laporan keuangan</h2><span class="muted small">Arus kas, buku besar, dan laporan laba rugi berdasarkan transaksi tersimpan</span></div><button class="btn light" onclick="printFinanceReports()">Cetak laporan</button></div>
 <div class="card" style="padding:16px;margin-bottom:16px"><div class="form-grid"><div class="field"><label>Dari tanggal</label><input class="input" type="date" id="finStart" value="${new Date(new Date().getFullYear(),new Date().getMonth(),1).toISOString().slice(0,10)}" onchange="renderFinanceReports()"></div><div class="field"><label>Sampai tanggal</label><input class="input" type="date" id="finEnd" value="${today()}" onchange="renderFinanceReports()"></div><div class="field"><label>Akun / kategori buku besar</label><select id="ledgerCategory" onchange="renderFinanceReports()"><option value="">Semua kategori</option>${[...new Set(db.transactions.map(t=>t.category||"Lain-lain"))].sort().map(c=>`<option>${esc(c)}</option>`).join("")}</select></div></div></div>
 <div id="financeReportArea">${financeReportMarkup()}</div>
 <div class="notice" style="margin-top:14px">Pembayaran tagihan yang ditandai lunas otomatis masuk ke pemasukan dan memiliki tombol cetak kwitansi. Transaksi pengeluaran mengurangi saldo kas dan dapat dicetak sebagai bukti pengeluaran.</div>`;
}
function financeReportMarkup(){
 const start=$('#finStart')?.value||'0000-01-01',end=$('#finEnd')?.value||'9999-12-31',cat=$('#ledgerCategory')?.value||'';
 const all=db.transactions.slice().filter(t=>t.date).sort((a,b)=>(a.date||'').localeCompare(b.date||''));
 const before=all.filter(t=>t.date<start).reduce((v,t)=>v+(t.type==='Masuk'?1:-1)*(Number(t.amount)||0),0);
 const period=all.filter(t=>t.date>=start&&t.date<=end);
 const masuk=period.filter(t=>t.type==='Masuk').reduce((v,t)=>v+(Number(t.amount)||0),0);
 const keluar=period.filter(t=>t.type==='Keluar').reduce((v,t)=>v+(Number(t.amount)||0),0);
 let running=before;
 const cashRows=period.map(t=>{let debit=t.type==='Masuk'?Number(t.amount)||0:0,credit=t.type==='Keluar'?Number(t.amount)||0:0;running+=debit-credit;return `<tr><td>${esc(t.date)}</td><td>${esc(t.receiptNo||'—')}</td><td>${esc(t.category||'—')}</td><td>${esc(t.note||'—')}</td><td class="num">${debit?money(debit):'—'}</td><td class="num">${credit?money(credit):'—'}</td><td class="num"><b>${money(running)}</b></td></tr>`}).join('');
 const ledger=period.filter(t=>!cat||(t.category||'Lain-lain')===cat);
 let balance=0;
 const ledgerRows=ledger.map(t=>{let debit=t.type==='Masuk'?Number(t.amount)||0:0,credit=t.type==='Keluar'?Number(t.amount)||0:0;balance+=debit-credit;return `<tr><td>${esc(t.date)}</td><td>${esc(t.receiptNo||'—')}</td><td>${esc(t.type)}</td><td>${esc(t.note||'—')}</td><td class="num">${debit?money(debit):'—'}</td><td class="num">${credit?money(credit):'—'}</td><td class="num"><b>${money(balance)}</b></td></tr>`}).join('');
 const revenueGroups=[...new Set(period.filter(t=>t.type==='Masuk').map(t=>t.category||'Pendapatan lain-lain'))].sort().map(name=>({name,total:period.filter(t=>t.type==='Masuk'&&(t.category||'Pendapatan lain-lain')===name).reduce((v,t)=>v+(Number(t.amount)||0),0)}));
 const expenseGroups=[...new Set(period.filter(t=>t.type==='Keluar').map(t=>t.category||'Beban lain-lain'))].sort().map(name=>({name,total:period.filter(t=>t.type==='Keluar'&&(t.category||'Beban lain-lain')===name).reduce((v,t)=>v+(Number(t.amount)||0),0)}));
 const totalPendapatan=revenueGroups.reduce((v,x)=>v+x.total,0);
 const totalBeban=expenseGroups.reduce((v,x)=>v+x.total,0);
 const surplus=totalPendapatan-totalBeban;
 return `<div class="grid stats">${stat('Saldo awal',money(before),'Akumulasi transaksi sebelum periode')}${stat('Kas masuk',money(masuk),'Pemasukan dalam periode')}${stat('Kas keluar',money(keluar),'Pengeluaran dalam periode')}${stat('Saldo akhir',money(before+masuk-keluar),'Saldo awal + masuk − keluar')}</div>
 <div class="section-head"><div><h3>Laporan arus kas</h3><span class="muted small">${esc(start)} sampai ${esc(end)}</span></div></div>
 <div class="card table-wrap"><table><thead><tr><th>Tanggal</th><th>No. Bukti</th><th>Kategori</th><th>Keterangan</th><th>Kas masuk</th><th>Kas keluar</th><th>Saldo kas</th></tr></thead><tbody>${cashRows||'<tr><td colspan="7" class="empty">Tidak ada transaksi pada periode ini.</td></tr>'}</tbody><tfoot><tr><th colspan="4">Total periode</th><th>${money(masuk)}</th><th>${money(keluar)}</th><th>${money(before+masuk-keluar)}</th></tr></tfoot></table></div>
 <div class="section-head" style="margin-top:24px"><div><h3>Buku besar ${cat?'— '+esc(cat):'— semua kategori'}</h3><span class="muted small">Mutasi debit/kredit dan saldo berjalan dalam periode terpilih</span></div></div>
 <div class="card table-wrap"><table><thead><tr><th>Tanggal</th><th>No. Bukti</th><th>Jenis</th><th>Keterangan</th><th>Debit</th><th>Kredit</th><th>Saldo akun</th></tr></thead><tbody>${ledgerRows||'<tr><td colspan="7" class="empty">Tidak ada mutasi untuk akun/periode ini.</td></tr>'}</tbody><tfoot><tr><th colspan="4">Total mutasi</th><th>${money(ledger.filter(t=>t.type==='Masuk').reduce((a,t)=>a+(Number(t.amount)||0),0))}</th><th>${money(ledger.filter(t=>t.type==='Keluar').reduce((a,t)=>a+(Number(t.amount)||0),0))}</th><th>${money(balance)}</th></tr></tfoot></table></div>
 <div class="section-head" style="margin-top:24px"><div><h3>Laporan laba rugi</h3><span class="muted small">Periode ${esc(start)} sampai ${esc(end)} · basis kas</span></div></div>
 <div class="card table-wrap"><table><tbody>
 <tr><th colspan="2">PENDAPATAN</th></tr>
 ${revenueGroups.map(x=>`<tr><td>${esc(x.name)}</td><td class="num">${money(x.total)}</td></tr>`).join('')||'<tr><td colspan="2" class="empty">Belum ada pendapatan pada periode ini.</td></tr>'}
 <tr><th>Total Pendapatan</th><th class="num">${money(totalPendapatan)}</th></tr>
 <tr><th colspan="2">BEBAN / PENGELUARAN</th></tr>
 ${expenseGroups.map(x=>`<tr><td>${esc(x.name)}</td><td class="num">${money(x.total)}</td></tr>`).join('')||'<tr><td colspan="2" class="empty">Belum ada beban pada periode ini.</td></tr>'}
 <tr><th>Total Beban</th><th class="num">${money(totalBeban)}</th></tr>
 <tr><th>${surplus>=0?'SURPLUS (LABA)':'DEFISIT (RUGI)'}</th><th class="num">${money(Math.abs(surplus))}</th></tr>
 </tbody></table></div>
 <p class="muted small">Catatan: Laporan laba rugi ini disusun dengan basis kas dari transaksi Masuk dan Keluar yang tercatat pada periode. Pendapatan dan beban dikelompokkan menurut kategori transaksi; tagihan yang belum dibayar tidak dihitung sebagai pendapatan. Ini merupakan laporan sederhana untuk pengelolaan kas SSB, bukan laporan akuntansi akrual. Buku besar merupakan rekap mutasi kas per kategori, bukan sistem jurnal berpasangan. Saldo awal dihitung dari transaksi sebelum tanggal awal laporan.</p>`;
}
function renderFinanceReports(){const el=$('#financeReportArea');if(el)el.innerHTML=financeReportMarkup()}
function printFinanceReports(){
 const area=$('#financeReportArea');if(!area)return;
 const w=window.open('','_blank');if(!w)return alert('Izinkan pop-up browser untuk mencetak laporan.');
 w.document.write(`<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Laporan Keuangan - Arus Kas, Buku Besar, Laba Rugi</title><style>body{font:12px Arial;color:#222;padding:20px}h2,h3{margin:18px 0 8px}table{border-collapse:collapse;width:100%;margin:10px 0 22px}th,td{border:1px solid #bbb;padding:7px;text-align:left}th{background:#eee}.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.stat{border:1px solid #bbb;padding:10px}.muted{color:#555;font-size:11px}.num{text-align:right}@media print{button{display:none}}</style></head><body><h2>${esc(clubName())} — Laporan Keuangan</h2><p>Periode: ${esc($('#finStart')?.value||'')} s.d. ${esc($('#finEnd')?.value||'')}</p>${area.innerHTML}<div class="finance-approvals">${officerSignature("secretary","Disusun oleh")}${officerSignature("treasurer","Diperiksa dan disahkan")}${officerSignature("chair","Mengetahui")}</div><style>${signatureStyles()}</style></body></html>`);
 w.document.close();w.focus();setTimeout(()=>w.print(),300);
}
function transactionRows(list){return list.length?list.slice().reverse().map(t=>`<tr><td>${esc(t.date||"—")}</td><td>${esc(t.receiptNo||"—")}</td><td><span class="pill ${t.type==="Keluar"?"red":""}">${esc(t.type)}</span></td><td>${esc(t.category||"—")}</td><td>${esc(t.note||"—")}</td><td>${money(t.amount)}</td><td><div class="actions"><button class="btn light" onclick="printReceipt('${t.id}')">Cetak ${t.type==="Keluar"?"bukti":"kwitansi"}</button><button class="btn danger" onclick="removeRecord('transactions','${t.id}','transaksi keuangan')">Hapus</button></div></td></tr>`).join(""):`<tr><td colspan="7" class="empty">Belum ada transaksi.</td></tr>`}
function filterTransactions(){let q=($('#transactionSearch')?.value||'').toLowerCase(),type=$('#transactionType')?.value||'';let rows=db.transactions.filter(t=>(!type||t.type===type)&&(`${t.category||''} ${t.note||''} ${t.receiptNo||''}`).toLowerCase().includes(q));$('#transactionRows').innerHTML=transactionRows(rows)}
function transactionCategoryOptions(selected=""){return db.transactionCategories.map(c=>`<option value="${esc(c)}" ${c===selected?"selected":""}>${esc(c)}</option>`).join("")}
function addTransactionCategory(){
 const name=prompt("Masukkan nama kategori transaksi baru:");
 if(!name||!name.trim())return;
 const clean=name.trim();
 if(db.transactionCategories.some(c=>c.toLowerCase()===clean.toLowerCase()))return alert("Kategori tersebut sudah tersedia.");
 db.transactionCategories.push(clean);db.transactionCategories.sort((x,y)=>x.localeCompare(y,"id"));save();
 const select=$("#transactionForm select[name=category]");
 if(select){select.innerHTML=transactionCategoryOptions(clean);select.value=clean;}
}
function transactionForm(){modal("Catat transaksi keuangan",`<form id="transactionForm" class="form-grid"><div class="field"><label>Tanggal transaksi</label><input class="input" type="date" name="date" value="${today()}" required></div><div class="field"><label>Jenis transaksi</label><select name="type" required><option value="Masuk">Pemasukan</option><option value="Keluar">Pengeluaran</option></select></div><div class="field"><label>Kategori</label><div style="display:flex;gap:8px;align-items:center"><select name="category" required style="flex:1;min-width:0">${transactionCategoryOptions("SPP / Iuran")}</select><button type="button" class="btn light" onclick="addTransactionCategory()">+ Kategori</button></div></div><div class="field"><label>Nominal (Rp)</label><input class="input" type="number" name="amount" min="1" step="1" required placeholder="Contoh: 150000"></div><div class="field full"><label>Keterangan transaksi</label><textarea name="note" required placeholder="Contoh: Pembelian bola latihan / pemasukan donasi"></textarea></div><div class="field full"><label>Nama penyetor / penerima (opsional)</label><input class="input" name="party" placeholder="Nama orang atau pihak terkait"></div></form><p class="muted small">Nomor bukti dibuat otomatis setelah transaksi disimpan.</p>`,()=>{let f=$('#transactionForm');if(!f.reportValidity())return;let d=Object.fromEntries(new FormData(f));d.amount=Number(d.amount);if(!Number.isFinite(d.amount)||d.amount<=0)return alert('Nominal harus lebih dari nol.');let id=crypto.randomUUID(),no=`${d.type==='Masuk'?'KW':'BK'}-${d.date.replaceAll('-','')}-${String(Date.now()).slice(-5)}`;const tx={id,...d,receiptNo:no,createdAt:new Date().toISOString()};db.transactions.push(tx);createJournalForTransaction(tx);save();closeModal();render();if(confirm('Transaksi berhasil dicatat. Cetak bukti transaksi sekarang?'))printReceipt(id)},"Simpan transaksi")}
function printReceipt(id){let t=db.transactions.find(x=>x.id===id);if(!t)return alert('Transaksi tidak ditemukan.');let w=window.open('','_blank');if(!w)return alert('Izinkan pop-up browser untuk mencetak.');let incoming=t.type==='Masuk';let amountWords=numberToWordsIDR(t.amount);w.document.write(`<!doctype html><html lang="id"><head><meta charset="utf-8"><title>${incoming?'Kwitansi':'Bukti Pengeluaran'} ${esc(t.receiptNo||'')}</title><style>@page{size:A5 portrait;margin:12mm}body{font:14px Arial,sans-serif;color:#263b30;padding:8px}.paper{border:2px solid #344f3d;padding:24px;max-width:720px;margin:auto}.head{text-align:center;border-bottom:3px double #b69a62;padding-bottom:12px}.head h1{font: bold 22px Georgia;margin:0 0 5px}.head p{margin:3px}.title{text-align:center;font:bold 20px Georgia;letter-spacing:2px;margin:24px 0}.meta{display:flex;justify-content:space-between;border-bottom:1px solid #aaa;padding-bottom:10px}.line{margin:22px 0;line-height:2}.amount{font-size:20px;font-weight:bold;border:1px dashed #777;padding:12px;margin:16px 0}.sign{margin:42px 0 0 auto;text-align:center;width:210px}.sign img{display:block;max-width:150px;height:58px;object-fit:contain;margin:4px auto}.sign b{display:block;border-top:1px solid #333;padding-top:5px}.foot{font-size:11px;color:#666;margin-top:28px}@media print{body{padding:0}.paper{border:2px solid #344f3d}}</style></head><body><div class="paper"><div class="head">${db.settings.logo?`<img src="${db.settings.logo}" style="width:58px;height:58px;object-fit:contain">`:''}<h1>${esc(clubName().toUpperCase())}</h1><p>${esc(clubSubtitle())}</p></div><div class="title">${incoming?'KWITANSI PEMBAYARAN':'BUKTI PENGELUARAN'}</div><div class="meta"><span>No. ${esc(t.receiptNo||'—')}</span><span>Tanggal: ${esc(t.date||'—')}</span></div><div class="line">${incoming?'Telah diterima dari':'Telah dibayarkan kepada'}: <b>${esc(t.party||'____________________________')}</b><br>Untuk pembayaran / keperluan: <b>${esc(t.note||t.category||'—')}</b><br>Kategori: ${esc(t.category||'—')}</div><div class="amount">${money(t.amount)}<div style="font-size:12px;font-weight:normal;margin-top:6px">Terbilang: ${esc(amountWords)} rupiah</div></div><div class="sign">${esc(clubSubtitle())}, ${esc(t.date||today())}<br>${incoming?'Penerima':'Bendahara / Penerima'}<br>${db.settings.treasurerSignature?`<img src="${db.settings.treasurerSignature}" alt="Tanda tangan bendahara">`:'<div style="height:58px"></div>'}<b>${esc(db.settings.treasurerName||'')}</b></div><div class="foot">Dokumen dicetak dari SIM-SSB ${esc(clubName())}. Simpan sebagai arsip keuangan.</div></div><script>window.onload=()=>window.print()<\/script></body></html>`);w.document.close()}
function numberToWordsIDR(value){let n=Math.floor(Number(value)||0);if(n===0)return 'nol';const a=['','satu','dua','tiga','empat','lima','enam','tujuh','delapan','sembilan','sepuluh','sebelas'];function words(x){if(x<12)return a[x];if(x<20)return words(x-10)+' belas';if(x<100)return words(Math.floor(x/10))+' puluh '+words(x%10);if(x<200)return 'seratus '+words(x-100);if(x<1000)return words(Math.floor(x/100))+' ratus '+words(x%100);if(x<2000)return 'seribu '+words(x-1000);if(x<1000000)return words(Math.floor(x/1000))+' ribu '+words(x%1000);if(x<1000000000)return words(Math.floor(x/1000000))+' juta '+words(x%1000000);if(x<1000000000000)return words(Math.floor(x/1000000000))+' miliar '+words(x%1000000000);return String(x)}return words(n).replace(/\s+/g,' ').trim()}

function billRows(list){return list.length?list.slice().reverse().map(b=>{let p=db.players.find(x=>x.id===b.player),f=db.feeTypes.find(x=>x.id===b.feeType),t=db.transactions.find(x=>x.id===b.transactionId);return `<tr><td>${esc(p?.name||"Pemain diarsipkan")}</td><td>${esc(b.feeName||f?.name||"Biaya")}</td><td>${esc(b.period||"Sekali bayar")}</td><td>${esc(b.dueDate||"—")}</td><td>${money(b.amount)}</td><td><span class="pill ${b.status==="Lunas"?"":"red"}">${b.status}</span></td><td><div class="actions">${b.status!=="Lunas"?`<button class="btn light" onclick="markBillPaid('${b.id}')">Tandai lunas</button>`:t?`<button class="btn light" onclick="printReceipt('${t.id}')">Cetak kwitansi</button>`:''}<button class="btn danger" onclick="removeBill('${b.id}')">Hapus</button></div></td></tr>`}).join(""):`<tr><td colspan="7" class="empty">Belum ada tagihan. Buat tagihan pertama melalui tombol di atas.</td></tr>`}
function filterBills(){let q=($("#billSearch")?.value||"").toLowerCase(),f=$("#billFilter")?.value||"";let rows=db.bills.filter(b=>{let p=db.players.find(x=>x.id===b.player);return (!f||b.status===f)&&(`${p?.name||""} ${b.feeName||""}`).toLowerCase().includes(q)});$("#billRows").innerHTML=billRows(rows)}
function feeTypeForm(id){let f=db.feeTypes.find(x=>x.id===id)||{name:"",amount:25000,frequency:"monthly",active:true};modal(id?"Edit jenis biaya":"Tambah jenis biaya",`<form id="feeForm" class="form-grid"><div class="field full"><label>Nama biaya *</label><input class="input" name="name" required value="${esc(f.name)}" placeholder="SPP, seragam, turnamen..."></div><div class="field"><label>Nominal (Rp) *</label><input class="input" type="number" min="1" name="amount" required value="${f.amount}"></div><div class="field"><label>Pola pembayaran</label><select name="frequency"><option value="monthly" ${f.frequency==="monthly"?"selected":""}>Per bulan</option><option value="once" ${f.frequency==="once"?"selected":""}>Sekali bayar</option></select></div><div class="field"><label>Status</label><select name="active"><option value="true" ${f.active?"selected":""}>Aktif</option><option value="false" ${!f.active?"selected":""}>Nonaktif</option></select></div></form>`,()=>{let form=$("#feeForm");if(!form.reportValidity())return;let d=Object.fromEntries(new FormData(form));d.amount=Number(d.amount);d.active=d.active==="true";if(id)Object.assign(f,d);else db.feeTypes.push({id:crypto.randomUUID(),...d});save();closeModal();render()})}
function deleteFeeType(id){if(confirm("Hapus jenis biaya ini? Tagihan yang sudah dibuat tetap tersimpan.")){db.feeTypes=db.feeTypes.filter(f=>f.id!==id);save();render()}}
function generateBillsForm(){if(!db.players.some(p=>p.status!=="Nonaktif"&&p.status!=="Keluar"))return alert("Belum ada pemain aktif.");let fees=db.feeTypes.filter(f=>f.active);if(!fees.length)return alert("Tambahkan jenis biaya aktif terlebih dahulu.");modal("Buat tagihan pemain",`<form id="generateBillsForm" class="form-grid"><div class="field full"><label>Jenis biaya</label><select name="feeType">${fees.map(f=>`<option value="${f.id}">${esc(f.name)} · ${money(f.amount)} · ${f.frequency==="monthly"?"Per bulan":"Sekali bayar"}</option>`).join("")}</select></div><div class="field"><label>Bulan tagihan</label><input class="input" type="month" name="month" value="${today().slice(0,7)}"></div><div class="field"><label>Jatuh tempo</label><input class="input" type="date" name="dueDate" value="${today()}"></div><div class="field full"><label>Target pemain</label><select name="target"><option value="all">Semua pemain aktif</option>${db.groups.map(g=>`<option value="${esc(g)}">Kelompok ${esc(g)}</option>`).join("")}</select></div></form><p class="muted small">Tagihan yang sama untuk pemain dan periode yang sama tidak akan dibuat dua kali.</p>`,()=>{let form=$("#generateBillsForm");if(!form.reportValidity())return;let d=Object.fromEntries(new FormData(form)),fee=db.feeTypes.find(f=>f.id===d.feeType);let players=db.players.filter(p=>(p.status!=="Nonaktif"&&p.status!=="Keluar")&&(d.target==="all"||p.group===d.target));let period=fee.frequency==="monthly"?d.month:"Sekali bayar";let added=0;players.forEach(p=>{let exists=db.bills.some(b=>b.player===p.id&&b.feeType===fee.id&&b.period===period);if(!exists){db.bills.push({id:crypto.randomUUID(),player:p.id,feeType:fee.id,feeName:fee.name,period,amount:fee.amount,dueDate:d.dueDate,status:"Belum lunas",createdAt:today()});added++}});save();closeModal();render();alert(`${added} tagihan berhasil dibuat.`)})}
function markBillPaid(id){let b=db.bills.find(x=>x.id===id);if(!b)return;if(confirm("Tandai tagihan ini sudah lunas dan catat sebagai pemasukan?")){b.status="Lunas";b.paidAt=today();let player=db.players.find(p=>p.id===b.player),txId=crypto.randomUUID(),date=today();let tx={id:txId,date,type:"Masuk",category:b.feeName||"Pembayaran iuran",note:`Pembayaran ${b.period} - ${player?.name||"Pemain"}`,party:player?.name||"Wali pemain",amount:Number(b.amount)||0,receiptNo:`KW-${date.replaceAll('-','')}-${String(Date.now()).slice(-5)}`,billId:b.id};db.transactions.push(tx);createJournalForTransaction(tx);b.transactionId=txId;save();render();if(confirm("Pembayaran tersimpan. Cetak kwitansi sekarang?"))printReceipt(txId)}}
function removeBill(id){if(confirm("Hapus tagihan ini?")){db.bills=db.bills.filter(b=>b.id!==id);save();render()}}
function reportScreening(r){
 const from=r?.start||"0000-00-00",to=r?.end||"9999-99-99";
 const linked=db.assessments.filter(a=>linkedPlayerId(a)===linkedPlayerId(r)&&String(a.date||'')>=from&&String(a.date||'')<=to&&hasScreeningData(a));
 if(linked.length){const ordered=linked.sort(screeningOrder);return ordered.find(a=>a.attributes)||ordered[0];}
 const saved=r?.screening;
 if(saved&&hasScreeningData(saved))return saved;
 return null;
}
function reportScoreMarkup(screen,positionOverride){
 if(!screen)return `<p class="muted">Belum ada nilai screening pada periode rapor ini. Silakan input screening dengan tanggal yang sesuai, lalu buat ulang rapor.</p>`;
 const attrs=screen.attributes||null;
 const player=db.players.find(x=>x.id===linkedPlayerId(screen));
 const stats=screen?screeningStats(screen,positionOverride||player?.position):null;
 let rows=[];
 if(attrs){
  rows=SCREENING_GROUPS.filter(g=>["physical","technical","game","mental","goalkeeper"].includes(g.key)).map(g=>({label:g.label,value:screenAvg(attrs,g.items.map(x=>x[0])),items:g.items.filter(([k])=>Number(attrs[k])>0).map(([k,n])=>({label:n,value:Number(attrs[k])}))})).filter(g=>g.value>0);
 }else{
  const avg=(keys)=>{const vals=keys.map(k=>Number(screen[k])).filter(n=>n>0);return vals.length?vals.reduce((a,b)=>a+b,0)/vals.length:0};
  rows=[{label:"Fisik",value:avg(["physical"])},{label:"Teknik",value:avg(["technical"])},{label:"Pemahaman permainan",value:avg(["tactical"])},{label:"Mental & sikap",value:avg(["mental","character"])}].filter(x=>x.value>0);
 }
 return `<p><b>Tanggal screening:</b> ${esc(screen.date||"—")} &nbsp; <b>Pelatih/penguji:</b> ${esc(screen.coach||"—")}</p>${stats?.rating!==null&&stats?.rating!==undefined?`<div class="ovr-result"><b>${stats.rating}</b><span>/100 OVR</span><small>${esc(ratingTier(stats.rating))} · Posisi ${esc(stats.position||"—")}</small></div>`:""}<table class="report-scores"><tr><th>Aspek Penilaian</th><th>Rata-rata (1–5)</th></tr>${rows.map(x=>`<tr><td>${esc(x.label)}</td><td>${x.value.toFixed(2)}</td></tr>`).join("")}</table>${attrs?`<h3>Rincian Hasil Screening Atribut</h3>${rows.map(g=>`<h4>${esc(g.label)} · ${g.value.toFixed(2)}/5</h4><table class="report-scores"><tr><th>Atribut</th><th>Nilai</th><th>Keterangan</th></tr>${g.items.map(x=>`<tr><td>${esc(x.label)}</td><td>${x.value}/5</td><td>${["","Sangat kurang","Kurang","Cukup","Baik","Sangat baik"][x.value]}</td></tr>`).join("")}</table>`).join("")}`:""}`;
}
function reportScreeningNotesMarkup(screen){
 if(!screen)return "";
 const blocks=[["Catatan fisik",screen.physicalNotes],["Catatan teknik",screen.technicalNotes],["Catatan pemahaman permainan",screen.gameNotes],["Catatan mental & sikap",screen.mentalNotes],["Kelebihan / potensi pemain",screen.strengths],["Aspek yang perlu ditingkatkan & program latihan",screen.targets]].filter(x=>String(x[1]||"").trim());
 return blocks.length?`<h3>Catatan Hasil Screening dari Pelatih</h3>${blocks.map(([label,value])=>`<p><b>${esc(label)}:</b><br>${esc(value).replace(/\n/g,"<br>")}</p>`).join("")}`:"";
}
function reportsPage(){return `<div class="section-head"><div><h2>Rapor Pemain</h2><span class="muted small">Rapor berdasarkan hasil screening teknis terakhir dalam periode 3 bulan</span></div><button class="btn" onclick="reportForm()">+ Buat rapor</button></div><div class="card table-wrap"><table><thead><tr><th>Periode</th><th>Pemain</th><th>Kelompok</th><th>Posisi</th><th>Nilai rapor</th><th>Progres bulanan</th><th>PDF / WhatsApp</th><th>Aksi</th></tr></thead><tbody>${db.reports.length?db.reports.slice().reverse().map(r=>{let p=db.players.find(x=>x.id===linkedPlayerId(r)),screen=reportScreening(r),st=screen?screeningStats(screen,r.position||p?.position):null;return `<tr><td>${esc(r.period||`${r.start} – ${r.end}`)}</td><td>${esc(p?.name||"—")}</td><td>${esc(p?.group||"—")}</td><td>${esc(r.position||p?.position||"—")}</td><td>${st?.rating!==null&&st?.rating!==undefined?`<b>${st.rating}/100 OVR</b>`:r.rating!==null&&r.rating!==undefined?`<b>${r.rating}/100 OVR</b>`:`Belum ada nilai`}</td><td>${monthlyProgressForPlayer(linkedPlayerId(r),r.start,r.end).length} catatan</td><td><div class="actions"><button onclick="downloadReport('${r.id}')">Unduh PDF</button><button onclick="sendWA('${r.id}')">WhatsApp</button></div></td><td><button class="btn danger" onclick="removeRecord('reports','${r.id}','rapor')">Hapus</button></td></tr>`}).join(""):`<tr><td colspan="8" class="empty">Belum ada rapor.</td></tr>`}</tbody></table></div><div class="notice" style="margin-top:14px">Nilai rapor dan OVR diambil dari hasil screening teknis dalam periode yang dipilih. Disarankan melakukan screening setiap 3 bulan.</div>`}
function reportForm(){let eligible=db.players.filter(p=>p.status!=="Nonaktif"&&p.status!=="Keluar");if(!eligible.length)return alert("Tambahkan pemain aktif terlebih dahulu.");modal("Buat rapor 3 bulanan",`<form id="reportForm" class="form-grid"><div class="field full"><label>Pemain</label><select name="player">${eligible.map(p=>`<option value="${p.id}">${esc(p.name)} · ${esc(p.group)}</option>`).join("")}</select></div><div class="field"><label>Periode 3 bulan · mulai</label><input class="input" type="date" name="start" value="${new Date(Date.now()-90*86400000).toISOString().slice(0,10)}" required></div><div class="field"><label>Periode 3 bulan · selesai</label><input class="input" type="date" name="end" value="${today()}" required></div><div class="field full"><label>Evaluasi pelatih</label><textarea name="summary" placeholder="Tuliskan perkembangan pemain secara singkat..."></textarea></div><div class="field full"><label>Rekomendasi pelatih</label><textarea name="target" placeholder="Tuliskan fokus latihan atau saran untuk periode berikutnya..."></textarea></div></form>`,()=>{let form=$("#reportForm");if(!form.reportValidity())return;let d=Object.fromEntries(new FormData(form));if(d.end<d.start)return alert("Tanggal selesai tidak boleh sebelum tanggal mulai.");let scores=db.assessments.filter(a=>linkedPlayerId(a)===String(d.player)&&String(a.date||'')>=d.start&&String(a.date||'')<=d.end&&hasScreeningData(a)).sort(screeningOrder),screen=scores.find(a=>a.attributes)||scores[0]||null,reportPlayer=db.players.find(p=>p.id===d.player),reportPosition=reportPlayer?.position||"",stats=screen?screeningStats(screen,reportPosition):null;let legacyKeys=["technical","physical","tactical","mental","character"],legacyValues=screen?legacyKeys.map(k=>Number(screen[k])).filter(n=>n>0):[],avg=stats&&stats.overall>0?stats.overall.toFixed(2):(legacyValues.length?(legacyValues.reduce((s,n)=>s+n,0)/legacyValues.length).toFixed(2):"—");let sessions=db.sessions.filter(s=>s.date>=d.start&&s.date<=d.end).map(s=>s.id),att=db.attendance.filter(a=>a.player===d.player&&sessions.includes(a.session)),present=att.filter(a=>a.status==="Hadir").length;d.summary=d.summary||screen?.strengths||screen?.notes||"";d.target=d.target||screen?.targets||"";const monthlyScores=monthlyProgressForPlayer(d.player,d.start,d.end);db.reports.push({id:crypto.randomUUID(),playerId:d.player,...d,position:reportPosition,average:avg,rating:stats?stats.rating:null,screening:screen||null,screeningId:screen?.id||null,monthlyAssessments:monthlyScores.map(x=>x.id),present,total:att.length,scores});save();closeModal();render();if(!screen&&!monthlyScores.length)alert("Raport tersimpan, tetapi belum ditemukan screening maupun progres bulanan pada periode tersebut.")})}
function reportDevelopmentMarkup(screen,position){
 if(!screen)return "";
 const st=screeningStats(screen,position);
 if(!st?.recommendations)return "";
 return `<section class="report-development"><div class="report-development-kicker">Evaluasi kemampuan pemain</div><h3>Rekomendasi Pengembangan · ${esc(st.position||position||"Posisi belum ditentukan")}</h3><p><b>Kekuatan utama:</b> ${esc(st.recommendations.strength||"Belum tersedia")}</p><p><b>Kekurangan pemain:</b> ${esc(st.recommendations.weakness||"Belum tersedia")}</p><p><b>Prioritas latihan:</b> ${esc(st.recommendations.focus||"Belum tersedia")}</p><p class="muted">Analisis otomatis berdasarkan atribut terkuat dan atribut dengan nilai terendah sesuai posisi pemain.</p></section>`;
}
function reportMonthlyProgressMarkup(report){
 const rows=monthlyProgressForPlayer(linkedPlayerId(report),report?.start,report?.end);
 if(!rows.length)return '<h3>Progres Bulanan</h3><p class="muted">Belum ada penilaian progres bulanan pada periode ini.</p>';
 const avgRows=rows.map(x=>({month:x.month,avg:progressAverage(x)})).filter(x=>x.avg!==null);
 const trend=avgRows.length?`<p><b>Rata-rata progres periode:</b> ${(avgRows.reduce((a,x)=>a+x.avg,0)/avgRows.length).toFixed(2)}/5 (${(avgRows.reduce((a,x)=>a+x.avg,0)/avgRows.length*20).toFixed(0)}/100)</p>`:'';
 return `<h3>Progres Bulanan</h3>${trend}<table><thead><tr><th>Bulan</th><th>Fisik</th><th>Teknik</th><th>Taktik</th><th>Mental</th><th>Disiplin</th><th>Rata-rata</th><th>Catatan</th></tr></thead><tbody>${rows.map(x=>`<tr><td>${esc(x.month||'—')}</td><td>${x.scores?.physical??'—'}</td><td>${x.scores?.technical??'—'}</td><td>${x.scores?.tactical??'—'}</td><td>${x.scores?.mental??'—'}</td><td>${x.scores?.discipline??'—'}</td><td>${progressAverage(x)?.toFixed(2)??'—'}</td><td>${esc(x.notes||'—')}</td></tr>`).join('')}</tbody></table>`;
}
function downloadReport(id){let r=db.reports.find(x=>x.id===id);if(!r)return alert("Data raport tidak ditemukan.");let p=db.players.find(x=>x.id===linkedPlayerId(r)),screen=reportScreening(r),w=window.open("","_blank");if(!w)return alert("Izinkan pop-up untuk membuat PDF.");let scoreHtml=reportScoreMarkup(screen,r.position||p?.position);w.document.write(`<html><head><meta charset="utf-8"><title>Rapor ${esc(p?.name)}</title><style>body{font:14px Arial;padding:35px;color:#173d32}h1{text-align:center}table{width:100%;border-collapse:collapse;margin:20px 0}td,th{border:1px solid #bbb;padding:9px;text-align:left}.muted{color:#666}.sign{display:flex;justify-content:flex-end;margin-top:55px}.sign>div{text-align:center;width:220px}.sign img{height:58px;max-width:180px;object-fit:contain;display:block;margin:0 auto}.radar-chart{width:260px;max-width:100%;height:auto}.ovr-result{display:inline-flex;flex-direction:column;align-items:center;border:2px solid #b69a62;border-radius:12px;padding:12px 22px;margin:8px 0 14px}.ovr-result b{font-size:34px;line-height:1}.ovr-result small{margin-top:5px;color:#666}.report-development{margin:22px 0;padding:16px 18px;border:1px solid #cdbf9f;border-radius:10px;background:#faf8f1;break-inside:avoid}.report-development h3{margin:0 0 14px;color:#173d32}.report-development p{margin:10px 0}.report-development .muted{font-size:12px;color:#666;margin-top:14px}@media print{body{padding:12mm}}</style></head><body><h1>${esc(clubName().toUpperCase())}</h1>${db.settings.logo?`<div style="text-align:center"><img src="${db.settings.logo}" style="width:85px;height:85px;object-fit:contain"></div>`:""}<h2 style="text-align:center">RAPOR PERKEMBANGAN PEMAIN</h2><p>Nama: ${esc(p?.name)}<br>Posisi: ${esc(r.position||p?.position||"Belum diatur")}<br>Nomor induk: ${esc(p?.code)}<br>Kelompok: ${esc(p?.group)}<br>Periode: ${esc(r.start)} s.d. ${esc(r.end)}</p><h3>Nilai Perkembangan</h3>${scoreHtml}${reportDevelopmentMarkup(screen,r.position||p?.position)}${reportScreeningNotesMarkup(screen)}${reportMonthlyProgressMarkup(r)}<h3>Catatan / Evaluasi Pelatih</h3><p>${esc(r.summary||screen?.strengths||screen?.notes||"Belum ada catatan tambahan dari pelatih.")}</p><h3>Rekomendasi Pelatih</h3><p>${esc(r.target||screen?.targets||"Belum ada rekomendasi latihan dari pelatih.")}</p><div class="approval">${officerSignature("coach","Pelatih Kepala")}${officerSignature("chair","Mengetahui")}</div><style>${signatureStyles()}</style><script>window.onload=()=>window.print()<\/script></body></html>`);w.document.close()}
function sendWA(id){let r=db.reports.find(x=>x.id===id),p=db.players.find(x=>x.id===linkedPlayerId(r));if(!p?.phone)return alert("Nomor WhatsApp wali belum diisi.");let phone=p.phone.replace(/\D/g,"").replace(/^0/,"62");let msg=encodeURIComponent(`Assalamu'alaikum. Kami menyampaikan rapor perkembangan ${p.name} dari SSB Tunas Muda Tunjungseto periode ${r.start} sampai ${r.end}. Silakan unduh PDF rapor melalui aplikasi lalu lampirkan pada pesan ini. Terima kasih.`);window.open(`https://wa.me/${phone}?text=${msg}`,"_blank")}
// Penghapusan data operasional dengan konfirmasi dan penyimpanan langsung.
function removeRecord(collection,id,label){
  if(!Array.isArray(db[collection]))return;
  const record=db[collection].find(item=>item.id===id);
  if(!record)return alert("Data tidak ditemukan atau sudah dihapus.");
  if(!confirm(`Hapus ${label} ini? Data yang dihapus tidak dapat dikembalikan kecuali dari cadangan.`))return;
  db[collection]=db[collection].filter(item=>item.id!==id);
  if(collection==="transactions")db.journalEntries=db.journalEntries.filter(j=>j.sourceTransactionId!==id);
  save();
  render();
}
function removeAttendanceSession(id){
  const session=db.sessions.find(item=>item.id===id);
  if(!session)return alert("Sesi latihan tidak ditemukan.");
  const count=db.attendance.filter(item=>item.session===id).length;
  if(!confirm(`Hapus sesi ${session.date} · ${session.group}? Sebanyak ${count} catatan absensi pada sesi ini juga akan dihapus.`))return;
  db.attendance=db.attendance.filter(item=>item.session!==id);
  db.sessions=db.sessions.filter(item=>item.id!==id);
  save();
  render();
}
function settingsPage(){const officers=Object.entries(officerFields).map(([key,o])=>`<div class="officer-setting"><h3>${o.label}</h3><div class="field"><label>Nama ${o.label}</label><input class="input" name="${o.name}" value="${esc(db.settings[o.name]||"")}" placeholder="Masukkan nama ${o.label.toLowerCase()}"></div><div class="field"><label>Upload tanda tangan ${o.label}</label><input class="input" type="file" id="${o.signature}" accept="image/png,image/jpeg,image/webp"><small class="muted small">PNG transparan disarankan, maksimal 2 MB.</small><div class="logo-preview">${db.settings[o.signature]?`<img src="${db.settings[o.signature]}" alt="Tanda tangan ${o.label}">`:`<span>Belum ada tanda tangan</span>`}</div><button type="button" class="btn light" onclick="removeOfficerSignature('${key}')">Hapus tanda tangan</button></div></div>`).join("");return `<div class="grid two"><div class="card" style="max-width:760px"><h2>Identitas SSB</h2><p class="muted small">Atur identitas lembaga yang digunakan pada seluruh dokumen.</p><form id="settingsForm" class="form-grid" style="margin-top:18px"><div class="field full"><label>Nama SSB</label><input class="input" name="club" required value="${esc(db.settings.club)}"></div><div class="field full"><label>Desa / identitas tambahan</label><input class="input" name="subtitle" value="${esc(db.settings.subtitle||"")}" placeholder="Contoh: Tunjungseto"></div><div class="field"><label>Nominal iuran bulanan (Rp)</label><input class="input" type="number" min="0" name="fee" value="${db.settings.fee||0}"></div><div class="field"><label>Catatan iuran</label><input class="input" name="note" value="${esc(db.settings.note||"Belum ditetapkan")}"></div><div class="field full"><label>Logo SSB</label><input class="input" type="file" id="clubLogo" accept="image/png,image/jpeg,image/webp"><div class="logo-preview">${db.settings.logo?`<img src="${db.settings.logo}" alt="Logo saat ini">`:`<span>Belum ada logo</span>`}</div><button type="button" class="btn light" onclick="removeLogo()">Hapus logo</button></div><div class="field full"><hr style="width:100%;border:0;border-top:1px solid #e3eae5"><h2>Pengurus dan Tanda Tangan</h2><p class="muted small">Isi nama dan unggah gambar tanda tangan setiap pejabat. Nama dan tanda tangan akan digunakan otomatis pada dokumen yang sesuai.</p></div>${officers}</form><button class="btn" style="margin-top:14px" onclick="saveSettings()">Simpan pengaturan</button><hr style="border:0;border-top:1px solid #e3eae5;margin:22px 0"><h2>Cadangan data</h2><p class="muted small">Data tersimpan pada database online dan browser. Ekspor JSON secara berkala sebagai cadangan.</p><button class="btn light" onclick="exportData()">Unduh cadangan JSON</button></div><div class="card"><div class="section-head"><div><h2>Kelompok Pemain</h2><span class="muted small">Tambah dan kelola kelompok usia</span></div><button class="btn" onclick="groupForm()">+ Tambah</button></div><div class="table-wrap"><table><thead><tr><th>Kelompok</th><th>Jumlah pemain</th><th>Aksi</th></tr></thead><tbody>${db.groups.map(g=>{let count=db.players.filter(p=>p.group===g).length;return `<tr><td><span class="pill">${esc(g)}</span></td><td>${count}</td><td><button class="btn danger" onclick="removeGroup('${esc(g).replace(/'/g,"\'")}')">Hapus</button></td></tr>`}).join("")||`<tr><td colspan="3" class="empty">Belum ada kelompok.</td></tr>`}</tbody></table></div><div class="notice" style="margin-top:14px">Kelompok yang masih digunakan pemain atau sesi latihan harus dikosongkan terlebih dahulu sebelum dihapus.</div></div></div>`}
function groupForm(){modal("Tambah kelompok pemain",`<form id="groupForm" class="form-grid"><div class="field full"><label>Nama kelompok *</label><input class="input" name="name" required maxlength="30" placeholder="Contoh: U12"></div></form>`,()=>{let name=new FormData($("#groupForm")).get("name").trim().toUpperCase();if(!name)return alert("Nama kelompok wajib diisi.");if(db.groups.some(g=>g.toLowerCase()===name.toLowerCase()))return alert("Kelompok tersebut sudah ada.");db.groups.push(name);closeModal();render();});}
function removeGroup(name){const usedPlayers=db.players.filter(p=>p.group===name).length,usedSessions=db.sessions.filter(s=>s.group===name).length;if(usedPlayers||usedSessions)return alert(`Kelompok ${name} belum bisa dihapus karena masih digunakan oleh ${usedPlayers} pemain dan ${usedSessions} sesi latihan. Pindahkan data terlebih dahulu.`);if(!confirm(`Hapus kelompok ${name}?`))return;db.groups=db.groups.filter(g=>g!==name);render();}
function removeLogo(){if(!confirm("Hapus logo SSB?"))return;db.settings.logo="";render();}
function removeOfficerSignature(role){const o=officerFields[role];if(!o||!confirm(`Hapus tanda tangan ${o.label}?`))return;db.settings[o.signature]="";save();render();}
function removeSignature(){removeOfficerSignature("chair");}
function saveSettings(){let f=$("#settingsForm");let d=Object.fromEntries(new FormData(f));if(!d.club.trim())return alert("Nama SSB wajib diisi.");db.settings={...db.settings,...d,club:d.club.trim(),subtitle:(d.subtitle||"").trim(),fee:+d.fee};Object.values(officerFields).forEach(o=>db.settings[o.name]=(d[o.name]||"").trim());save();render();alert("Identitas pengurus dan pengaturan berhasil disimpan.");}
document.addEventListener("change",e=>{const target=e.target.id;if(target!=="clubLogo"&&!Object.values(officerFields).some(o=>o.signature===target))return;const file=e.target.files?.[0];if(!file)return;if(!file.type.startsWith("image/"))return alert("Pilih file gambar PNG, JPG, atau WEBP.");if(file.size>2*1024*1024){alert("Ukuran file maksimal 2 MB.");e.target.value="";return;}const form=document.querySelector("#settingsForm");if(form){const d=Object.fromEntries(new FormData(form));if(d.club?.trim())db.settings={...db.settings,...d,club:d.club.trim(),subtitle:(d.subtitle||"").trim(),fee:+d.fee};}const reader=new FileReader();reader.onload=()=>{const key=target==="clubLogo"?"logo":target;db.settings[key]=reader.result;save();render();};reader.onerror=()=>alert("File gambar gagal dibaca.");reader.readAsDataURL(file);});
function exportData(){let blob=new Blob([JSON.stringify(db,null,2)],{type:"application/json"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="backup-sim-ssb-"+today()+".json";a.click();URL.revokeObjectURL(a.href)}
$("#year").textContent=new Date().getFullYear();
startCloudApp().catch(err=>loginScreen('Kesalahan koneksi: '+err.message));
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));
