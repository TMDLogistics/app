const $ = (s,el=document)=> el.querySelector(s);
const $$ = (s,el=document)=> Array.from(el.querySelectorAll(s));
const APP={state:{view:'customer',jobs:load('jobs',[]),drivers:load('drivers',[{id:'d1',name:'Test Driver 1',vehicle:'Van L2H2',size:3,online:true},{id:'d2',name:'Test Driver 2',vehicle:'Car',size:1,online:false}]),areas:['Benidorm','Albir','La Nucía','Altea','Villajoyosa','Alicante']}};
function save(k,v){localStorage.setItem(k,JSON.stringify(v))}function load(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}}function uid(){return'j'+Math.random().toString(36).slice(2,8)}
function setView(v){APP.state.view=v;render()}function setJobs(j){APP.state.jobs=j;save('jobs',j);render()}function setDrivers(d){APP.state.drivers=d;save('drivers',d);render()}
function humanStatus(s){return{draft:'Draft',quoted:'Quoted',assigned:'Assigned',enroute:'En route',arrived:'Arrived',completed:'Completed',cancelled:'Cancelled'}[s]||s}
function priceEstimate(km,items){const base=25,perKm=0.9;const itemsFee=(items||[]).reduce((a,x)=>a+(x.qty||1)*3,0);return Math.round((base+km*perKm+itemsFee)*100)/100}
function kmEstimate(p,t){if(!p||!t)return 4;p=p.toLowerCase();t=t.toLowerCase();if(p.includes('benidorm')&&t.includes('benidorm'))return 3;if(p.includes('altea')&&t.includes('benidorm'))return 12;if(p.includes('alicante')||t.includes('alicante'))return 45;return 8+Math.floor(Math.random()*10)}
function toDataUrl(f){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(f)})}
function navBar(){$$('.nav button').forEach(b=>b.classList.toggle('primary',b.dataset.nav===APP.state.view))}
function render(){navBar();const root=$('#app');if(APP.state.view==='customer')return renderCustomer(root);if(APP.state.view==='driver')return renderDriver(root);if(APP.state.view==='admin')return renderAdmin(root)}
function renderCustomer(root){root.innerHTML=`
<section class="card">
  <div class="pill">Customer</div>
  <h1>Get a quote</h1>
  <p class="muted">Costa Blanca soft launch. Send photos of goods and access for accuracy.</p>
  <div class="row cols-2">
    <div><label>Name</label><input id="c_name" placeholder="Your name"/></div>
    <div><label>Email</label><input id="c_email" placeholder="you@example.com"/></div>
  </div>
  <div class="row cols-2">
    <div><label>Pickup</label><input id="c_from" placeholder="Street, town"/></div>
    <div><label>Dropoff</label><input id="c_to" placeholder="Street, town"/></div>
  </div>
  <div><label>Details</label><textarea id="c_details" rows="4" placeholder="What are we moving? Stairs? Tight access?"></textarea></div>
  <div class="row cols-2">
    <div><label>Photos (Goods)</label><input id="c_goods" type="file" multiple accept="image/*"/></div>
    <div><label>Photos (Access)</label><input id="c_access" type="file" multiple accept="image/*"/></div>
  </div>
  <div class="row cols-2">
    <div><label>Date</label><input id="c_date" type="date"/></div>
    <div><label>Time window</label><select id="c_window"><option>Anytime</option><option>Morning</option><option>Afternoon</option><option>Evening</option></select></div>
  </div>
  <div style="display:flex;gap:8px;margin-top:10px">
    <button id="c_submit" class="primary">Request Quote</button>
    <button id="c_reset">Reset</button>
  </div>
</section>
<section class="card">
  <h3>Recent requests</h3>
  <table class="table"><thead><tr><th>ID</th><th>From</th><th>To</th><th>Status</th><th>Price</th></tr></thead><tbody id="c_list"></tbody></table>
</section>`;
  $('#c_submit').onclick=async()=>{const name=$('#c_name').value.trim(),email=$('#c_email').value.trim(),from=$('#c_from').value.trim(),to=$('#c_to').value.trim(),details=$('#c_details').value.trim(),date=$('#c_date').value,window=$('#c_window').value,goodsFiles=Array.from($('#c_goods').files||[]),accessFiles=Array.from($('#c_access').files||[]),goods=await Promise.all(goodsFiles.map(toDataUrl)),access=await Promise.all(accessFiles.map(toDataUrl)),km=kmEstimate(from,to),quote=priceEstimate(km,[]);const job={id:uid(),name,email,from,to,details,date,window,km,quote,status:'quoted',photos:{goods,access},created:Date.now(),assignedTo:null,track:[]};setJobs([job,...APP.state.jobs]);alert(`Quote requested. Estimated €${job.quote} (${job.km} km). Admin will confirm.`)};
  $('#c_reset').onclick=()=>render();
  const body=$('#c_list');body.innerHTML=APP.state.jobs.slice(0,8).map(j=>`<tr><td>${j.id}</td><td>${j.from||'-'}</td><td>${j.to||'-'}</td><td class="status">${humanStatus(j.status)}</td><td>${j.quote?'€'+j.quote:'-'}</td></tr>`).join('')}
function renderDriver(root){root.innerHTML=`
<section class="kpi">
  <div class="card"><div class="muted">Today</div><div class="num">${APP.state.jobs.filter(j=>['assigned','enroute','arrived'].includes(j.status)).length}</div></div>
  <div class="card"><div class="muted">Completed</div><div class="num">${APP.state.jobs.filter(j=> j.status==='completed').length}</div></div>
  <div class="card"><div class="muted">Earnings (test)</div><div class="num">€${APP.state.jobs.filter(j=> j.status==='completed').reduce((a,j)=>a+(j.quote||0)*0.75,0).toFixed(2)}</div></div>
  <div class="card"><div class="muted">Online</div><div class="num">Yes</div></div>
</section>
<section class="card">
  <div class="pill">Driver</div>
  <h1>My jobs</h1>
  <table class="table"><thead><tr><th>ID</th><th>From</th><th>To</th><th>Status</th><th>Action</th></tr></thead><tbody id="d_list"></tbody></table>
</section>`;
  const me=APP.state.drivers[0];const list=$('#d_list');const myJobs=APP.state.jobs.filter(j=> j.assignedTo===me.id || j.status==='assigned');list.innerHTML=myJobs.map(j=>`
    <tr><td>${j.id}</td><td>${j.from||'-'}</td><td>${j.to||'-'}</td><td>${humanStatus(j.status)}</td>
    <td>
      ${j.status==='assigned'?`<button data-act="start" data-id="${j.id}">Start</button>`:''}
      ${j.status==='enroute'?`<button data-act="arrive" data-id="${j.id}">Arrived</button>`:''}
      ${j.status==='arrived'?`<button data-act="pod" data-id="${j.id}">POD</button>`:''}
    </td></tr>`).join('');
  list.onclick=async(e)=>{const id=e.target.dataset.id;if(!id)return;const act=e.target.dataset.act;const jobs=[...APP.state.jobs];const j=jobs.find(x=>x.id===id);if(act==='start'){j.status='enroute'}if(act==='arrive'){j.status='arrived'}if(act==='pod'){const input=document.createElement('input');input.type='file';input.accept='image/*';input.onchange=async()=>{const file=input.files[0];if(!file)return;const rdr=new FileReader();rdr.onload=()=>{j.pod={ts:Date.now(),photo:rdr.result};j.status='completed';setJobs(jobs);alert('POD saved and job completed.')};rdr.readAsDataURL(file)};input.click();return}setJobs(jobs)}}
function renderAdmin(root){root.innerHTML=`
<section class="kpi">
  <div class="card"><div class="muted">New / Quoted</div><div class="num">${APP.state.jobs.filter(j=> j.status==='quoted').length}</div></div>
  <div class="card"><div class="muted">Assigned</div><div class="num">${APP.state.jobs.filter(j=> ['assigned','enroute','arrived'].includes(j.status)).length}</div></div>
  <div class="card"><div class="muted">Completed</div><div class="num">${APP.state.jobs.filter(j=> j.status==='completed').length}</div></div>
  <div class="card"><div class="muted">Drivers Online</div><div class="num">${APP.state.drivers.filter(d=> d.online).length}</div></div>
</section>
<section class="card">
  <div class="pill">Admin</div>
  <h1>Jobs Queue</h1>
  <table class="table"><thead><tr><th>ID</th><th>From</th><th>To</th><th>Quote</th><th>Status</th><th>Assign</th></tr></thead>
  <tbody id="a_list"></tbody></table>
</section>
<section class="card">
  <h3>Drivers</h3>
  <table class="table"><thead><tr><th>Name</th><th>Vehicle</th><th>Online</th><th>Actions</th></tr></thead><tbody id="a_drv"></tbody></table>
</section>`;
  const list=$('#a_list');list.innerHTML=APP.state.jobs.map(j=>`
    <tr><td>${j.id}</td><td>${j.from||'-'}</td><td>${j.to||'-'}</td><td>${j.quote?'€'+j.quote:'-'}</td>
    <td class="status">${humanStatus(j.status)}</td>
    <td>
      <select data-id="${j.id}" class="assignSel">
        <option value="">— choose driver —</option>
        ${APP.state.drivers.map(d=> `<option value="${d.id}">${d.name} (${d.vehicle})</option>`).join('')}
      </select>
      <button data-assign="${j.id}">Assign</button>
    </td></tr>`).join('');
  list.onclick=(e)=>{const jid=e.target.dataset.assign;if(!jid)return;const sel=root.querySelector(`select[data-id="${jid}"]`);const did=sel.value;if(!did){alert('Choose a driver');return}const jobs=[...APP.state.jobs];const j=jobs.find(x=>x.id===jid);j.assignedTo=did;j.status='assigned';setJobs(jobs)};
  const drv=$('#a_drv');drv.innerHTML=APP.state.drivers.map(d=>`
    <tr><td>${d.name}</td><td>${d.vehicle}</td><td>${d.online?'Yes':'No'}</td>
    <td><button data-d="${d.id}" data-act="toggle">${d.online?'Go Offline':'Go Online'}</button></td></tr>`).join('');
  drv.onclick=(e)=>{const id=e.target.dataset.d,act=e.target.dataset.act;if(!id||act!=='toggle')return;const ds=[...APP.state.drivers];const d=ds.find(x=>x.id===id);d.online=!d.online;setDrivers(ds)}}
// Navigation
$$('[data-nav]').forEach(b=> b.addEventListener('click', ()=> setView(b.dataset.nav)));
// PWA
let deferredPrompt;window.addEventListener('beforeinstallprompt',(e)=>{e.preventDefault();deferredPrompt=e;$('#installBtn').style.display='inline-block'});
$('#installBtn').addEventListener('click',async()=>{if(!deferredPrompt)return alert('Install not available yet. Use browser menu → Add to Home Screen.');deferredPrompt.prompt();await deferredPrompt.userChoice;deferredPrompt=null});
if('serviceWorker'in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js'))}
render();
