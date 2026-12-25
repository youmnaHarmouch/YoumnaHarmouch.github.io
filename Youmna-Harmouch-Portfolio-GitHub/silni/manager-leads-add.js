/* ============================================================
   ADD LEAD DRAWER — chat / voice / form / photo capture
   Exposes window.LA (Lead Adder). Hooks into MGR_LEADS state.
   ============================================================ */
(function(){
  'use strict';
  const $  = (s,r)=>(r||document).querySelector(s);
  const $$ = (s,r)=>Array.from((r||document).querySelectorAll(s));
  const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));

  /* ---------- STATE ---------- */
  const S = {
    open:false,
    mode:'chat',                 // 'chat' | 'form'
    capturedLeads:[],            // [{ source, company, business, location, deal, source_type, urgency, contacts }]
    chatMessages:[],             // [{ role, text, voice?, dur?, kind?, photo?, batch? }]
    chatDraft:'',
    activeParsedCard:null,       // { fields:{}, confidences:{}, contacts:[], _updatedFields:[] }
    recognition:null,
    isRecording:false,
    recStartTs:0,
    recTimerInt:null,
    editingField:null,           // { kind:'card'|'batch', key, value }
    formFields:{
      company:'', business:'', country:'', city:'', deal:'',
      source:'', website:'', notes:'',
    },
    formContacts:[ blankContact() ],
    photoPickerOpen:false,
    lightboxSample:null,         // 'expo'|'lobby'|'park'|null
    batchSelections:{},          // per current batch: { idx:true/false }
    batchNames:{},               // per current batch: { idx:editedName }
    batchEditingIdx:null,
    currentPhotoSample:null,     // 'expo'|'lobby'|'park'
  };
  function blankContact(){
    return { first:'', last:'', role:'', email:'', phone:'', linkedin:'' };
  }
  window.LA = window.LA || {};

  /* ---------- SAMPLE PHOTOS ---------- */
  const SAMPLES = {
    expo: { label:'Medical expo wall', icon:'🏛', count:12, names:[
      ['Hale Medical Group','high'],
      ['Ridgeview Surgical Hospital','high'],
      ['Summit Heart Hospital','high'],
      ['MediCore North America','high'],
      ['Kingsley Family Specialist','med'],
      ['Meadow Healthcare','high'],
      ['Dr. Simon Hale','med'],
      ['Oasis Healthcare','high'],
      ['Astral Healthcare','high'],
      ['Bayview Holdings','med'],
      ['Lakeview Clinic Manchester','high'],
      ['Sterling Pharma Distrib.','low'],
    ]},
    lobby:{ label:'Lobby directory', icon:'🏢', count:8, names:[
      ['Mosaic Holdings','high'],
      ['Silverline Tech Solutions','high'],
      ['Vantage Consulting','high'],
      ['Midwest Logistics Hub','med'],
      ['Westbrook Capital Partners','high'],
      ['Golden Catering Co','med'],
      ['NextGen FinTech','high'],
      ['Apex Talent Agency','low'],
    ]},
    park: { label:'Office park sign', icon:'🏗', count:5, names:[
      ['Cedar Diagnostics','high'],
      ['Redwood Energy','high'],
      ['Boston Med Center','med'],
      ['Hudson Industries','high'],
      ['Coastal Real Estate','med'],
    ]},
  };

  const DEMO_TRANSCRIPTS = [
    "Met Dr. Nathan Price at Med Congress, he's the CMO of Hale Medical in Chicago, around $200K budget.",
    "Referral from Summit Heart Hospital Boston, looking at CT scanners, deal could be $250K.",
    "MediCore Chicago wants ultrasound, urgent for JCI deadline October."
  ];

  /* ============================================================
     LEAD PARSER
     ============================================================ */
  function parseLead(text){
    const out = {
      company:'', business:'', location:'', deal:'',
      source:'', urgency:'', contacts:[],
      confidences:{},
    };
    if(!text || !text.trim()) return out;

    /* Contacts */
    const contacts = [];
    const seen = new Set();
    const titleRe = /(Dr\.?|Mr\.?|Ms\.?|Mrs\.?|Eng\.?)\s+([A-Z][a-zA-Z\-']+(?:\s+[A-Z][a-zA-Z\-']+)+)/g;
    const arRe    = /\b([A-Z][a-z]+\s+Al-[A-Z][a-z]+)\b/g;
    let m;
    function addContact(name, ctx){
      if(seen.has(name)) return;
      seen.add(name);
      const role = detectRole(ctx);
      contacts.push({ name, role });
    }
    function detectRole(ctx){
      const c = ctx.toLowerCase();
      if(/\bcmo\b/.test(c)) return 'CMO';
      if(/\bcfo\b/.test(c)) return 'CFO';
      if(/\bcto\b/.test(c)) return 'CTO';
      if(/\bceo\b/.test(c)) return 'CEO';
      if(/\bcoo\b/.test(c)) return 'COO';
      if(/procurement/.test(c)) return 'Procurement Director';
      if(/medical director/.test(c)) return 'Medical Director';
      if(/\bdirector\b/.test(c)) return 'Director';
      if(/\bmanager\b/.test(c)) return 'Manager';
      return '';
    }
    while((m = titleRe.exec(text))){
      const name = m[1].replace(/\.?$/,'.')+' '+m[2];
      const i = m.index;
      const ctx = text.slice(Math.max(0,i-50), i+m[0].length+50);
      addContact(name, ctx);
    }
    while((m = arRe.exec(text))){
      const name = m[1];
      const i = m.index;
      const ctx = text.slice(Math.max(0,i-50), i+m[0].length+50);
      if(!Array.from(seen).some(n=>n.includes(name))) addContact(name, ctx);
    }
    out.contacts = contacts;

    /* Company */
    let companyMatch = null;
    const atOf = /\b(?:at|of|with|from)\s+([A-Z][\w&\-]*(?:\s+(?:Al-)?[A-Z][\w&\-]*){0,4})/;
    const compSuffix = /\b([A-Z][\w\-]+(?:\s+[A-Z][\w\-]+){0,3}\s+(?:Medical|Hospital|Healthcare|Clinic|Group|Holdings|Technologies|Solutions|Bank|Pharma|Industries|Holding|Capital|Partners))\b/;
    const saudiAl = /\b((?:National|Al-?[A-Z][\w\-]*|Pioneer|Summit|MediCore)\s+[A-Z][\w\-]+(?:\s+[A-Z][\w\-]+)?)\b/;
    if((m = text.match(compSuffix))) companyMatch = m[1];
    else if((m = text.match(atOf))) companyMatch = m[1].replace(/[,.]$/,'');
    else if((m = text.match(saudiAl))) companyMatch = m[1];
    if(companyMatch){
      // Strip trailing context words
      companyMatch = companyMatch.replace(/\s+(in|at|of|the)\s*$/,'').trim();
      out.company = companyMatch;
      out.confidences.company = 85;
    }

    /* Business */
    const t = text.toLowerCase();
    if(/hospital|medical|clinic|healthcare|pharma|jci|sfda/.test(t)){ out.business='Healthcare'; out.confidences.business=95; }
    else if(/saas|software|platform|app\b/.test(t)){ out.business='SaaS'; out.confidences.business=88; }
    else if(/energy|oil|solar|petro|gas\b/.test(t)){ out.business='Energy'; out.confidences.business=90; }
    else if(/hotel|hospitality|resort|f&b/.test(t)){ out.business='Hospitality'; out.confidences.business=90; }
    else if(/logistics|freight|shipping|supply chain/.test(t)){ out.business='Logistics'; out.confidences.business=90; }
    else if(/bank|financial|fintech|capital/.test(t)){ out.business='Financial Services'; out.confidences.business=88; }
    else if(/retail|consumer|fashion/.test(t)){ out.business='Retail'; out.confidences.business=85; }

    /* Location */
    const cityMap = {
      'riyadh':'US · Chicago','jeddah':'US · Boston','dammam':'US · Denver',
      'mecca':'US · Phoenix','medina':'US · Seattle','dhahran':'US · Houston',
      'dubai':'UK · London','abu dhabi':'UK · Manchester','sharjah':'UK · Bristol',
      'beirut':'France · Paris','cairo':'Germany · Berlin','alexandria':'Germany · Munich',
      'doha':'Canada · Toronto','manama':'Australia · Sydney','kuwait':'Netherlands · Amsterdam',
      'muscat':'Ireland · Dublin',
    };
    let foundLoc = '';
    for(const k of Object.keys(cityMap)){
      if(t.includes(k)){ foundLoc = cityMap[k]; break; }
    }
    if(!foundLoc){
      const countries = ['US','United States','UK','France','Germany','Canada','Australia','Netherlands','Ireland'];
      for(const c of countries){ if(text.includes(c)){ foundLoc = c==='United States'?'US':c; break; } }
    }
    if(foundLoc){ out.location = foundLoc; out.confidences.location = foundLoc.includes('·')?90:70; }

    /* Deal */
    let dealMatch = text.match(/\$?\s?(\d{1,4})\s?(?:[kK]|thousand)\b/);
    if(dealMatch){ out.deal = '$'+dealMatch[1]+'K'; out.confidences.deal = 90; }
    else {
      dealMatch = text.match(/\$?\s?(\d{1,4})\s?[mM]\b/);
      if(dealMatch){ out.deal = '$'+dealMatch[1]+'M'; out.confidences.deal = 90; }
    }

    /* Source */
    if(/conference|congress|expo|trade ?show|summit/.test(t)){ out.source='Conference / event'; out.confidences.source=85; }
    else if(/referral|referred/.test(t)){ out.source='Referral'; out.confidences.source=85; }
    else if(/linkedin/.test(t)){ out.source='LinkedIn'; out.confidences.source=85; }
    else if(/inbound|website|web form|contacted us/.test(t)){ out.source='Inbound'; out.confidences.source=80; }
    else if(/cold|outreach/.test(t)){ out.source='Cold outreach'; out.confidences.source=80; }

    /* Urgency */
    if(/urgent|asap|deadline|critical|by q[1-4]|by (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i.test(text)){
      out.urgency = '🔥 Hot — urgency detected';
      out.confidences.urgency = 80;
    }

    return out;
  }

  function fieldCount(p){
    return ['company','business','location','deal','source','urgency'].filter(k=>p[k]).length
         + (p.contacts.length ? 1 : 0);
  }

  /* ============================================================
     DRAWER OPEN/CLOSE
     ============================================================ */
  function mount(){
    if($('#la-drawer')) return;
    const backdrop = document.createElement('div');
    backdrop.id = 'la-backdrop'; backdrop.className = 'la-backdrop';
    backdrop.addEventListener('click', close);

    const drawer = document.createElement('div');
    drawer.id = 'la-drawer'; drawer.className = 'la-drawer';

    document.body.appendChild(backdrop);
    document.body.appendChild(drawer);
  }
  function open(){
    mount();
    S.open = true;
    render();
    requestAnimationFrame(()=>{
      $('#la-backdrop').classList.add('open');
      $('#la-drawer').classList.add('open');
    });
  }
  function close(){
    if(S.isRecording) stopRecording(false);
    S.open = false;
    closePicker();
    closeLightbox();
    const bd = $('#la-backdrop'), dr = $('#la-drawer');
    if(bd) bd.classList.remove('open');
    if(dr) dr.classList.remove('open');
  }

  /* ============================================================
     RENDER — full drawer markup
     ============================================================ */
  function render(){
    const dr = $('#la-drawer');
    if(!dr) return;
    dr.innerHTML = `
      <div class="la-head">
        <div class="la-head-top">
          <div>
            <h2 class="la-head-title">Add lead</h2>
            <div class="la-head-sub">Speak, type, or fill in fields. Silni will enrich everything from the web after you add the lead.</div>
          </div>
          <button class="la-close" onclick="LA.close()" aria-label="Close">✕</button>
        </div>
      </div>

      <div class="la-tabs" role="tablist">
        <button class="la-tab ${S.mode==='chat'?'active':''}" onclick="LA.setMode('chat')" role="tab">
          <span class="la-tab-ic">💬</span>Speak or type
        </button>
        <button class="la-tab ${S.mode==='form'?'active':''}" onclick="LA.setMode('form')" role="tab">
          <span class="la-tab-ic">📝</span>Fill in fields
        </button>
      </div>

      ${renderReady()}

      ${S.mode==='chat' ? renderChat() : renderForm()}

      <div class="la-foot">
        <div class="la-foot-info">${footInfo()}</div>
        <div class="la-foot-actions">
          <button class="la-btn-cancel" onclick="LA.close()">Cancel</button>
          <button class="la-btn-submit" ${S.capturedLeads.length?'':'disabled'} onclick="LA.submitAll()">
            Add ${S.capturedLeads.length||''} lead${S.capturedLeads.length===1?'':'s'}
          </button>
        </div>
      </div>

      <!-- Photo picker modal -->
      <div class="la-modal-back ${S.photoPickerOpen?'open':''}" id="la-modal-back" onclick="if(event.target===this)LA.closePicker()">
        ${S.photoPickerOpen ? renderPicker() : ''}
      </div>

      <!-- Lightbox -->
      <div class="la-lightbox ${S.lightboxSample?'open':''}" id="la-lightbox" onclick="LA.closeLightbox()">
        ${S.lightboxSample ? `
          <div class="la-lightbox-img ${S.lightboxSample}">
            <div class="la-sample-ic">${SAMPLES[S.lightboxSample].icon}</div>
            <div class="la-photo-thumb-cap">${SAMPLES[S.lightboxSample].label}</div>
          </div>
          <button class="la-lightbox-close" onclick="LA.closeLightbox()">✕</button>
        ` : ''}
      </div>
    `;
    afterRender();
  }

  function footInfo(){
    const n = S.capturedLeads.length;
    if(n===0) return 'Add leads — Silni will enrich them all after you submit.';
    return `<strong style="color:var(--navy);font-style:normal">${n} lead${n===1?'':'s'} ready</strong> — add more or submit below.`;
  }

  function renderReady(){
    if(S.capturedLeads.length===0) return '';
    return `
      <div class="la-ready">
        <div class="la-ready-head">
          <span><strong>${S.capturedLeads.length}</strong> READY TO ADD</span>
          <span class="la-ready-help">Silni will enrich together</span>
        </div>
        <div class="la-ready-list">
          ${S.capturedLeads.map((l,i)=>{
            const metaBits = [l.business, l.location, l.deal].filter(Boolean);
            const contactN = (l.contacts||[]).length;
            return `
              <div class="la-pill">
                <div class="la-pill-num">${i+1}</div>
                <div class="la-pill-body">
                  <div class="la-pill-co">${esc(l.company||'—')}</div>
                  <div class="la-pill-meta">
                    ${metaBits.length ? esc(metaBits.join(' · ')) : '<em style="color:var(--la-slate-400)">No details yet · Silni will enrich</em>'}
                    ${contactN ? ` · ${contactN}👤` : ''}
                    <span class="la-src ${l.source}">${sourceIcon(l.source)} ${sourceLabel(l.source)}</span>
                  </div>
                </div>
                <button class="la-pill-x" onclick="LA.removeReady(${i})" aria-label="Remove">✕</button>
              </div>`;
          }).join('')}
        </div>
      </div>`;
  }
  function sourceIcon(s){ return {voice:'🎙',text:'💬',form:'📝',photo:'📷'}[s]||''; }
  function sourceLabel(s){ return {voice:'Voice',text:'Text',form:'Form',photo:'Photo'}[s]||s; }

  /* ============================================================
     CHAT MODE RENDER
     ============================================================ */
  function renderChat(){
    return `
      <div class="la-body chat-mode">
        <div class="la-chat-area" id="la-chat-area">
          ${S.chatMessages.length === 0 ? renderEmpty() : S.chatMessages.map(renderMsg).join('')}
          ${S._typing ? `
            <div class="la-msg silni">
              <div>
                <div class="la-typing">
                  <span class="la-typing-dot"></span>
                  <span class="la-typing-dot"></span>
                  <span class="la-typing-dot"></span>
                </div>
                ${S._typingLabel ? `<div class="la-typing-label">${esc(S._typingLabel)}</div>` : ''}
              </div>
            </div>` : ''}
        </div>
        <div class="la-input-bar">
          ${S.isRecording ? `
            <div class="la-rec-banner">
              <span class="la-rec-dot"></span>
              <span>Listening… speak now</span>
              <span class="la-rec-timer" id="la-rec-timer">0:00</span>
              <button class="la-rec-stop" onclick="LA.stopRecording(true)">STOP</button>
            </div>` : ''}
          <div class="la-input-wrap">
            <button class="la-attach" onclick="LA.openPicker()" title="Attach a photo">📎</button>
            <textarea class="la-textarea" id="la-textarea"
              placeholder="Type, tap 🎙 to speak, or 📎 to attach a photo…"
              oninput="LA.onDraftInput(this)" onkeydown="LA.onKeyDown(event)">${esc(S.chatDraft)}</textarea>
            <button class="la-mic ${S.isRecording?'recording':''}" onclick="LA.toggleMic()" title="${S.isRecording?'Stop':'Speak'}">🎙</button>
            <button class="la-send" id="la-send" ${S.chatDraft.trim()?'':'disabled'} onclick="LA.sendDraft()" title="Send">▷</button>
          </div>
        </div>
      </div>`;
  }
  function renderEmpty(){
    return `
      <div class="la-chat-empty">
        <div class="la-empty-circle">🎙</div>
        <h3 class="la-empty-title">Tell Silni about the lead</h3>
        <p class="la-empty-body">Type below, or tap the blue mic to speak. Silni will pull out the structured info as you go.</p>
        <div class="la-empty-examples">
          <div class="la-empty-ex-label">Try saying or typing</div>
          ${DEMO_TRANSCRIPTS.map(t=>`<div class="la-empty-ex">${esc(t)}</div>`).join('')}
        </div>
      </div>`;
  }
  function renderMsg(m, i){
    if(m.kind === 'photo'){
      const samp = SAMPLES[m.photo];
      return `
        <div class="la-msg user">
          <div class="la-photo-msg">
            <div class="la-photo-msg-h">📷 PHOTO</div>
            <div class="la-photo-thumb ${m.photo}" onclick="LA.openLightbox('${m.photo}')">
              <div class="la-sample-ic">${samp.icon}</div>
              <div class="la-photo-thumb-cap">${samp.label}</div>
              <div class="la-photo-thumb-over">🔍 View</div>
            </div>
          </div>
        </div>`;
    }
    if(m.kind === 'card'){
      return renderParsedCard(m.card, i);
    }
    if(m.kind === 'batch'){
      return renderBatchCard(m.batch, i);
    }
    if(m.role === 'user'){
      const isVoice = !!m.voice;
      return `
        <div class="la-msg user ${isVoice?'voice':''}">
          <div class="la-bubble">
            ${isVoice ? `
              <div class="la-voice-head">🎙 Voice · ${fmtDur(m.dur||0)} ${wavSvg()}</div>
            ` : ''}
            ${esc(m.text)}
          </div>
        </div>`;
    }
    return `
      <div class="la-msg silni">
        <div class="la-bubble">${esc(m.text)}</div>
      </div>`;
  }
  function wavSvg(){
    // 8 random heights 4-12px
    const bars = [9,5,11,7,12,4,8,6];
    return `<svg class="la-wave" viewBox="0 0 28 14" width="28" height="14">
      ${bars.map((h,i)=>`<rect x="${i*3.5}" y="${(14-h)/2}" width="2" height="${h}" rx="1"/>`).join('')}
    </svg>`;
  }
  function fmtDur(s){
    const m=Math.floor(s/60), ss=String(s%60).padStart(2,'0');
    return `${m}:${ss}`;
  }

  /* ============================================================
     PARSED CARD
     ============================================================ */
  function renderParsedCard(card, msgIdx){
    const fieldDefs = [
      ['company','Company'], ['business','Business'], ['location','Location'],
      ['deal','Deal size'], ['source','Source'], ['urgency','Signals'],
    ];
    const updated = card._updatedFields || [];
    return `
      <div class="la-msg silni">
        <div style="width:100%">
          <div class="la-card" id="la-card-${msgIdx}">
            <div class="la-card-head">
              <div class="la-card-head-t">✨ Silni extracted this</div>
              <div class="la-card-head-s">Refine, edit, or add</div>
            </div>
            ${fieldDefs.map(([k,l])=>renderCardRow(k,l,card,msgIdx,updated.includes(k))).join('')}
            ${card.contacts.length ? renderCardContacts(card.contacts) : ''}
            <div class="la-card-foot">
              <button class="btn-start" onclick="LA.clearChat()">Start over</button>
              <button class="btn-confirm" onclick="LA.confirmCard(${msgIdx})">✓ Looks right — add to list</button>
            </div>
          </div>
        </div>
      </div>`;
  }
  function renderCardRow(key, label, card, msgIdx, flash){
    const editing = S.editingField && S.editingField.kind==='card' && S.editingField.msgIdx===msgIdx && S.editingField.key===key;
    const val = card[key];
    const conf = card.confidences[key];
    const confLabel = conf>=85 ? 'High confidence' : conf>=70 ? 'Medium' : conf>=60 ? 'Low — please check' : (val?'Confirmed by you':'');
    const confKind  = conf>=85 ? 'high' : conf>=70 ? 'med' : conf>=60 ? 'low' : 'user';
    return `
      <div class="la-card-row ${flash?'flash':''}">
        <div class="la-card-row-l">${label}</div>
        <div class="la-card-row-body">
          ${editing ? `
            <div class="la-row-edit-wrap">
              <input class="la-row-edit-input" type="text" value="${esc(S.editingField.value)}"
                oninput="LA._setEditVal(this.value)"
                onkeydown="LA.onEditKey(event,'card',${msgIdx},'${key}')"/>
              <button class="la-row-btn save" onclick="LA.saveEdit('card',${msgIdx},'${key}')">Save</button>
              <button class="la-row-btn cancel" onclick="LA.cancelEdit()">Cancel</button>
            </div>
          ` : `
            <div class="la-card-row-v ${val?'':'empty'}">${val ? esc(val) : 'Silni hasn’t found this yet'}</div>
            ${val ? `<div class="la-card-row-conf"><span class="la-conf-dot ${confKind}"></span>${confLabel}${conf?' · '+conf+'%':''}</div>` : ''}
          `}
        </div>
        ${editing ? '' : `<button class="la-card-row-edit" onclick="LA.startEdit('card',${msgIdx},'${key}')">Edit</button>`}
      </div>`;
  }
  function renderCardContacts(contacts){
    return `
      <div class="la-card-contacts">
        <div class="la-card-contacts-h">Contacts identified · ${contacts.length}</div>
        ${contacts.map((c,i)=>{
          const initials = (c.name||'').split(/\s+/).filter(Boolean).slice(0,2).map(s=>s[0]||'').join('').toUpperCase()||'?';
          return `
            <div class="la-contact-card">
              <div class="la-contact-av">${esc(initials)}</div>
              <div class="la-contact-body">
                <div class="la-contact-name-row">
                  <div class="la-contact-name">${esc(c.name)}</div>
                  ${i===0?'<span class="la-primary-pill">Primary</span>':''}
                </div>
                <div class="la-contact-role">${esc(c.role||'Role unknown')}</div>
              </div>
            </div>`;
        }).join('')}
      </div>`;
  }

  /* ============================================================
     BATCH CARD (photo extraction result)
     ============================================================ */
  function renderBatchCard(batch, msgIdx){
    const total = batch.names.length;
    const selected = batch.names.filter((_,i)=>S.batchSelections[i]).length;
    const allChecked = selected === total;
    return `
      <div class="la-msg silni">
        <div style="width:100%">
          <div class="la-batch">
            <div class="la-batch-head">
              <div class="la-batch-head-t">✨ Silni found ${total} companies in this photo</div>
              <div class="la-batch-head-s">Review the list, uncheck irrelevant ones, fix typos, then add</div>
            </div>
            <div class="la-batch-demo">ⓘ Demo: simulated OCR extraction. Production uses real image-to-text via Google Vision.</div>
            <div class="la-batch-bar">
              <span><strong>${selected}</strong> of ${total} selected</span>
              <button onclick="LA.toggleAllBatch(${msgIdx})">${allChecked?'Uncheck all':'Check all'}</button>
            </div>
            <div class="la-batch-rows">
              ${batch.names.map((row,i)=>renderBatchRow(row,i,msgIdx)).join('')}
            </div>
            <div class="la-batch-foot">
              <button class="btn-discard" onclick="LA.discardBatch()">Discard</button>
              <button class="btn-confirm" ${selected?'':'disabled'} onclick="LA.confirmBatch(${msgIdx})">✓ Add ${selected} compan${selected===1?'y':'ies'} to list</button>
            </div>
          </div>
        </div>
      </div>`;
  }
  function renderBatchRow(row, i, msgIdx){
    const [origName, conf] = row;
    const name = S.batchNames[i] != null ? S.batchNames[i] : origName;
    const on = !!S.batchSelections[i];
    const editing = S.batchEditingIdx === i;
    const confLabel = conf==='high'?'High':conf==='med'?'Medium':'Low — please check';
    return `
      <div class="la-batch-row ${on?'':'unchecked'}">
        <div class="la-check ${on?'on':''}" onclick="LA.toggleBatch(${i})">${on?'✓':''}</div>
        ${editing ? `
          <div class="la-batch-edit-wrap">
            <input type="text" value="${esc(S.editingField?S.editingField.value:name)}"
              oninput="LA._setEditVal(this.value)"
              onkeydown="LA.onEditKey(event,'batch',${msgIdx},${i})"/>
            <button class="la-row-btn save" onclick="LA.saveEdit('batch',${msgIdx},${i})">Save</button>
            <button class="la-row-btn cancel" onclick="LA.cancelEdit()">Cancel</button>
          </div>
        ` : `
          <div class="la-batch-name">${esc(name)}</div>
          <span class="la-batch-conf"><span class="la-conf-dot ${conf==='high'?'high':conf==='med'?'med':'low'}"></span>${confLabel}</span>
          <button class="la-batch-row-edit" onclick="LA.startEdit('batch',${msgIdx},${i})">Edit</button>
          <button class="la-batch-row-x" onclick="LA.removeBatchRow(${i})">✕</button>
        `}
      </div>`;
  }

  /* ============================================================
     FORM MODE
     ============================================================ */
  function renderForm(){
    const F = S.formFields;
    const businesses = ['','Healthcare','SaaS','Energy','Hospitality','Logistics','Financial Services','Retail','Manufacturing','Other'];
    const countries  = ['','US','UK','France','Germany','Canada','Australia','Netherlands','Ireland'];
    const sources    = ['','Conference / event','Referral','LinkedIn','Inbound','Cold outreach','Other'];
    const sel = (arr,val)=>arr.map(o=>`<option value="${esc(o)}" ${o===val?'selected':''}>${o||'—'}</option>`).join('');
    return `
      <div class="la-body form-mode">
        <div class="la-promise">Only the company name is required. Fill in whatever else you know — Silni will research the rest from the web.</div>

        <div class="la-form-sec">Company</div>
        <div class="la-field">
          <label class="la-field-label">Company name <span class="req">*</span></label>
          <input class="la-input" id="la-f-company" type="text" value="${esc(F.company)}"
            placeholder="e.g. Hale Medical Group"
            oninput="LA.onForm('company', this.value)"/>
        </div>
        <div class="la-row2">
          <div class="la-field">
            <label class="la-field-label">Business type</label>
            <select class="la-select" onchange="LA.onForm('business', this.value)">${sel(businesses,F.business)}</select>
          </div>
          <div class="la-field">
            <label class="la-field-label">Country</label>
            <select class="la-select" onchange="LA.onForm('country', this.value)">${sel(countries,F.country)}</select>
          </div>
        </div>
        <div class="la-row2">
          <div class="la-field">
            <label class="la-field-label">City</label>
            <input class="la-input" type="text" value="${esc(F.city)}" placeholder="e.g. Chicago" oninput="LA.onForm('city', this.value)"/>
          </div>
          <div class="la-field">
            <label class="la-field-label">Est. deal size <span class="la-field-help">(optional)</span></label>
            <input class="la-input" type="text" value="${esc(F.deal)}" placeholder="$200K" oninput="LA.onForm('deal', this.value)"/>
          </div>
        </div>
        <div class="la-row2">
          <div class="la-field">
            <label class="la-field-label">Source</label>
            <select class="la-select" onchange="LA.onForm('source', this.value)">${sel(sources,F.source)}</select>
          </div>
          <div class="la-field">
            <label class="la-field-label">Website <span class="la-field-help">(optional)</span></label>
            <input class="la-input" type="text" value="${esc(F.website)}" placeholder="https://…" oninput="LA.onForm('website', this.value)"/>
          </div>
        </div>

        <div class="la-form-sec">Contacts <span style="text-transform:none;font-weight:500;font-style:italic;letter-spacing:0;color:var(--la-slate-400)">— optional</span></div>
        ${S.formContacts.map((c,i)=>renderContactForm(c,i)).join('')}
        <button class="la-add-contact" onclick="LA.addContact()">+ Add contact</button>

        <div class="la-form-sec">Notes <span style="text-transform:none;font-weight:500;font-style:italic;letter-spacing:0;color:var(--la-slate-400)">— optional</span></div>
        <div class="la-field">
          <textarea class="la-textarea-f" placeholder="Anything else: urgency, context, recent interactions…"
            oninput="LA.onForm('notes', this.value)">${esc(F.notes)}</textarea>
        </div>

        <div class="la-form-submit-row">
          <button class="la-form-submit" ${F.company.trim()?'':'disabled'} onclick="LA.submitForm()">Add to list</button>
        </div>
      </div>`;
  }
  function renderContactForm(c, i){
    return `
      <div class="la-contact-form">
        <div class="la-contact-form-h">
          <div class="la-contact-form-t">Contact ${i+1} ${i===0?'<span class="la-primary-pill">Primary</span>':''}</div>
          ${i>0 ? `<button class="la-contact-form-x" onclick="LA.removeContact(${i})">✕</button>` : ''}
        </div>
        <div class="la-row2">
          <div class="la-field"><label class="la-field-label">First name</label>
            <input class="la-input" type="text" value="${esc(c.first)}" oninput="LA.onContact(${i},'first',this.value)"/></div>
          <div class="la-field"><label class="la-field-label">Last name</label>
            <input class="la-input" type="text" value="${esc(c.last)}" oninput="LA.onContact(${i},'last',this.value)"/></div>
        </div>
        <div class="la-row2">
          <div class="la-field"><label class="la-field-label">Role</label>
            <input class="la-input" type="text" value="${esc(c.role)}" placeholder="e.g. CMO" oninput="LA.onContact(${i},'role',this.value)"/></div>
          <div class="la-field"><label class="la-field-label">Email</label>
            <input class="la-input" type="email" value="${esc(c.email)}" oninput="LA.onContact(${i},'email',this.value)"/></div>
        </div>
        <div class="la-row2">
          <div class="la-field"><label class="la-field-label">Phone</label>
            <input class="la-input" type="tel" value="${esc(c.phone)}" oninput="LA.onContact(${i},'phone',this.value)"/></div>
          <div class="la-field"><label class="la-field-label">LinkedIn</label>
            <input class="la-input" type="text" value="${esc(c.linkedin)}" placeholder="linkedin.com/in/…" oninput="LA.onContact(${i},'linkedin',this.value)"/></div>
        </div>
      </div>`;
  }

  /* ============================================================
     PHOTO PICKER
     ============================================================ */
  function renderPicker(){
    return `
      <div class="la-modal">
        <div class="la-modal-head">
          <h3 class="la-modal-h">Attach a photo</h3>
          <p class="la-modal-s">Silni will scan the image and extract company names. Great for expo signs, lobby directories, or office park boards.</p>
        </div>
        <div class="la-modal-body">
          <div class="la-modal-section-l">Try a sample photo</div>
          <div class="la-sample-grid">
            ${['expo','lobby','park'].map(k=>{
              const s = SAMPLES[k];
              return `
                <button class="la-sample ${k}" onclick="LA.pickSample('${k}')">
                  <div class="la-sample-ic">${s.icon}</div>
                  <span class="la-sample-count">${s.count} names</span>
                  <div class="la-sample-cap">${esc(s.label)}</div>
                </button>`;
            }).join('')}
          </div>
          <div class="la-upload-zone">
            <div class="la-upload-zone-t">Or upload your own image</div>
            <div class="la-upload-zone-s">Demo: uploading a real image won’t actually run OCR. Use a sample above.</div>
          </div>
        </div>
        <div class="la-modal-foot">
          <button class="la-btn-cancel" onclick="LA.closePicker()">Cancel</button>
        </div>
      </div>`;
  }

  /* ============================================================
     AFTER RENDER — focus, scroll, timer
     ============================================================ */
  function afterRender(){
    // Auto-scroll chat
    const area = $('#la-chat-area');
    if(area) area.scrollTop = area.scrollHeight;
    // Auto-grow textarea
    const ta = $('#la-textarea');
    if(ta){ growTextarea(ta); if(S._autofocus){ ta.focus(); S._autofocus=false; } }
    // Edit input focus
    const editInput = $('.la-row-edit-input') || $('.la-batch-edit-wrap input');
    if(editInput && S.editingField){
      editInput.focus();
      const v = editInput.value; editInput.value=''; editInput.value=v;
    }
  }

  /* ============================================================
     INPUT / DRAFT
     ============================================================ */
  function onDraftInput(el){
    S.chatDraft = el.value;
    growTextarea(el);
    const send = $('#la-send'); if(send) send.disabled = !S.chatDraft.trim();
  }
  function growTextarea(el){
    el.style.height = 'auto';
    el.style.height = Math.min(100, el.scrollHeight) + 'px';
  }
  function onKeyDown(e){
    if(e.key==='Enter' && !e.shiftKey){
      e.preventDefault();
      sendDraft();
    }
  }
  function sendDraft(){
    const text = S.chatDraft.trim();
    if(!text) return;
    const wasVoice = $('#la-textarea') && $('#la-textarea').dataset.fromVoice === 'true';
    const msg = { role:'user', text };
    if(wasVoice){ msg.voice = true; msg.dur = S._lastRecDur || 4; }
    S.chatMessages.push(msg);
    S.chatDraft = '';
    S._autofocus = false;
    render();
    // Typing → reply
    S._typing = true; S._typingLabel = '';
    setTimeout(()=>{
      S._typing = false;
      respond();
      render();
    }, 1400 + Math.random()*400);
  }
  function respond(){
    // Concatenate all user messages (text) for cumulative parsing
    const allText = S.chatMessages.filter(m=>m.role==='user' && m.text).map(m=>m.text).join(' ');
    const parsed = parseLead(allText);
    const fc = fieldCount(parsed);

    // If we already have an active card, refine it
    const lastCard = S.chatMessages.slice().reverse().find(m=>m.kind==='card');
    if(lastCard){
      const oldF = lastCard.card;
      const updated = [];
      ['company','business','location','deal','source','urgency'].forEach(k=>{
        if(parsed[k] && parsed[k] !== oldF[k]) updated.push(k);
      });
      // Push a new card replacing the old one
      const idx = S.chatMessages.indexOf(lastCard);
      const newCard = Object.assign({}, parsed, { _updatedFields:updated });
      S.chatMessages[idx] = { kind:'card', card:newCard };
      // Clear flash after 1.5s
      setTimeout(()=>{
        const ix = S.chatMessages.indexOf(S.chatMessages[idx]);
        if(ix>-1 && S.chatMessages[ix].card) S.chatMessages[ix].card._updatedFields=[];
        if(S.open) render();
      }, 1600);
      return;
    }

    if(fc >= 2){
      S.chatMessages.push({ kind:'card', card: Object.assign({}, parsed, { _updatedFields:[] }) });
    } else if(parsed.company){
      S.chatMessages.push({ role:'silni', text:'Got the company name. What else — a contact, deal size, or location?' });
    } else {
      S.chatMessages.push({ role:'silni', text:"Not quite enough yet. What's the company name?" });
    }
  }

  /* ============================================================
     CARD / BATCH EDIT
     ============================================================ */
  function startEdit(kind, msgIdx, key){
    let val = '';
    if(kind==='card'){
      const card = S.chatMessages[msgIdx].card; val = card[key]||'';
    } else if(kind==='batch'){
      const batch = S.chatMessages[msgIdx].batch;
      val = S.batchNames[key] != null ? S.batchNames[key] : batch.names[key][0];
      S.batchEditingIdx = key;
    }
    S.editingField = { kind, msgIdx, key, value: val };
    render();
  }
  function _setEditVal(v){ if(S.editingField) S.editingField.value = v; }
  function cancelEdit(){
    S.editingField = null; S.batchEditingIdx = null; render();
  }
  function saveEdit(kind, msgIdx, key){
    if(!S.editingField) return;
    const newVal = (S.editingField.value||'').trim();
    if(kind==='card'){
      const card = S.chatMessages[msgIdx].card;
      card[key] = newVal;
      card.confidences[key] = 100;
      card._updatedFields = [key];
      setTimeout(()=>{ card._updatedFields=[]; if(S.open) render(); }, 1600);
    } else if(kind==='batch'){
      S.batchNames[key] = newVal;
      S.batchEditingIdx = null;
    }
    S.editingField = null;
    render();
  }
  function onEditKey(e, kind, msgIdx, key){
    if(e.key==='Enter'){ e.preventDefault(); saveEdit(kind,msgIdx,key); }
    else if(e.key==='Escape'){ e.preventDefault(); cancelEdit(); }
  }

  /* ============================================================
     CARD CONFIRM, CLEAR CHAT
     ============================================================ */
  function confirmCard(msgIdx){
    const card = S.chatMessages[msgIdx].card;
    const anyVoice = S.chatMessages.some(m=>m.role==='user' && m.voice);
    const lead = {
      source: anyVoice ? 'voice' : 'text',
      company: card.company || '',
      business: card.business || '',
      location: card.location || '',
      deal: card.deal || '',
      source_type: card.source || '',
      urgency: card.urgency || '',
      contacts: (card.contacts||[]).slice(),
    };
    S.capturedLeads.push(lead);
    clearChat(true);
    toast(`${lead.company||'Lead'} added · capture more or submit below`);
  }
  function clearChat(silent){
    S.chatMessages = []; S.chatDraft = ''; S.editingField = null;
    S.batchSelections = {}; S.batchNames = {}; S.batchEditingIdx = null;
    S.currentPhotoSample = null;
    render();
    if(!silent) toast('Chat cleared');
  }

  /* ============================================================
     READY-TO-ADD pill
     ============================================================ */
  function removeReady(i){
    S.capturedLeads.splice(i,1);
    render();
  }

  /* ============================================================
     MODE / FORM
     ============================================================ */
  function setMode(m){ S.mode = m; render(); }
  function onForm(k,v){
    S.formFields[k]=v;
    // Update only the submit button enabled state for company, no full re-render
    if(k==='company'){
      const btn = $('.la-form-submit');
      if(btn){ btn.disabled = !v.trim(); }
    }
    // Keep footer/info in sync — light update
  }
  function onContact(i,k,v){ S.formContacts[i][k]=v; }
  function addContact(){ S.formContacts.push(blankContact()); render(); }
  function removeContact(i){ S.formContacts.splice(i,1); render(); }
  function submitForm(){
    const F = S.formFields;
    if(!F.company.trim()) return;
    const contacts = S.formContacts
      .filter(c=>c.first||c.last||c.email||c.role)
      .map(c=>({ name: ((c.first||'')+' '+(c.last||'')).trim() || (c.email||''), role:c.role||'', email:c.email||'', phone:c.phone||'', linkedin:c.linkedin||'' }));
    const loc = F.country && F.city ? F.country+' · '+F.city : (F.country || F.city || '');
    S.capturedLeads.push({
      source:'form',
      company:F.company.trim(),
      business:F.business||'',
      location:loc,
      deal:F.deal||'',
      source_type:F.source||'',
      urgency:'',
      contacts,
      notes:F.notes||'',
      website:F.website||'',
    });
    // Reset form
    S.formFields = { company:'', business:'', country:'', city:'', deal:'', source:'', website:'', notes:'' };
    S.formContacts = [ blankContact() ];
    render();
    const inp = $('#la-f-company'); if(inp) inp.focus();
    toast(`${F.company.trim()} added · capture more or submit below`);
  }

  /* ============================================================
     VOICE RECORDING
     ============================================================ */
  function toggleMic(){
    if(S.isRecording) stopRecording(true);
    else startRecording();
  }
  function startRecording(){
    S.isRecording = true; S.recStartTs = Date.now();
    S._recFallbackTimeout = setTimeout(()=>{
      // Fallback if no recognition available
      if(S.isRecording && !S.recognition){
        const t = DEMO_TRANSCRIPTS[Math.floor(Math.random()*DEMO_TRANSCRIPTS.length)];
        const ta = $('#la-textarea');
        if(ta){ ta.value = t; ta.dataset.fromVoice='true'; S.chatDraft = t; }
        stopRecording(true);
      }
    }, 3000);
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if(SR){
      try{
        const r = new SR();
        r.lang='en-US'; r.interimResults=true; r.continuous=true;
        let finalText = '';
        r.onresult = e => {
          let interim = '';
          for(let i=e.resultIndex;i<e.results.length;i++){
            if(e.results[i].isFinal) finalText += e.results[i][0].transcript;
            else interim += e.results[i][0].transcript;
          }
          const ta = $('#la-textarea');
          if(ta){ ta.value = (finalText+interim).trim(); ta.dataset.fromVoice='true'; S.chatDraft = ta.value; growTextarea(ta); }
        };
        r.onerror = ()=>{};
        r.start();
        S.recognition = r;
        if(S._recFallbackTimeout){ clearTimeout(S._recFallbackTimeout); S._recFallbackTimeout=null; }
      }catch(_){}
    }
    // Render banner + timer
    render();
    S.recTimerInt = setInterval(updateRecTimer, 250);
  }
  function updateRecTimer(){
    const el = $('#la-rec-timer');
    if(!el) return;
    const s = Math.floor((Date.now()-S.recStartTs)/1000);
    el.textContent = fmtDur(s);
  }
  function stopRecording(keepDraft){
    if(!S.isRecording) return;
    S.isRecording = false;
    S._lastRecDur = Math.floor((Date.now()-S.recStartTs)/1000)||1;
    if(S._recFallbackTimeout){ clearTimeout(S._recFallbackTimeout); S._recFallbackTimeout=null; }
    if(S.recTimerInt){ clearInterval(S.recTimerInt); S.recTimerInt=null; }
    try{ if(S.recognition){ S.recognition.stop(); S.recognition=null; } }catch(_){}
    render();
    if(keepDraft){
      const ta = $('#la-textarea');
      if(ta){ ta.focus(); growTextarea(ta); }
    }
  }

  /* ============================================================
     PHOTO PICKER / LIGHTBOX / BATCH
     ============================================================ */
  function openPicker(){ S.photoPickerOpen = true; render(); }
  function closePicker(){ S.photoPickerOpen = false; render(); }
  function openLightbox(k){ S.lightboxSample = k; render(); }
  function closeLightbox(){ if(S.lightboxSample){ S.lightboxSample = null; render(); } }

  function pickSample(k){
    S.photoPickerOpen = false;
    S.currentPhotoSample = k;
    // Reset batch state for this new photo
    S.batchSelections = {}; S.batchNames = {}; S.batchEditingIdx = null;
    SAMPLES[k].names.forEach((row,i)=>{
      S.batchSelections[i] = row[1] !== 'low'; // high/med checked by default; low unchecked
    });
    // Push photo message
    S.chatMessages.push({ role:'user', kind:'photo', photo:k });
    S._typing = true; S._typingLabel = 'Scanning image for company names…';
    render();
    setTimeout(()=>{
      S._typing = false; S._typingLabel = '';
      S.chatMessages.push({ kind:'batch', batch:{ photo:k, names: SAMPLES[k].names.slice() } });
      render();
    }, 2200);
  }
  function toggleBatch(i){
    S.batchSelections[i] = !S.batchSelections[i];
    render();
  }
  function toggleAllBatch(msgIdx){
    const batch = S.chatMessages[msgIdx].batch;
    const total = batch.names.length;
    const allChecked = batch.names.every((_,i)=>S.batchSelections[i]);
    batch.names.forEach((_,i)=>{ S.batchSelections[i] = !allChecked; });
    render();
  }
  function removeBatchRow(i){
    // We'll mark it as "removed" by splicing the source batch
    const idx = S.chatMessages.findIndex(m=>m.kind==='batch');
    if(idx<0) return;
    const batch = S.chatMessages[idx].batch;
    batch.names.splice(i,1);
    // Re-shift selections / names maps
    const newSel = {}, newNames = {};
    batch.names.forEach((_,j)=>{
      const oldIdx = j >= i ? j+1 : j;
      newSel[j] = S.batchSelections[oldIdx];
      if(S.batchNames[oldIdx]!=null) newNames[j] = S.batchNames[oldIdx];
    });
    S.batchSelections = newSel; S.batchNames = newNames; S.batchEditingIdx=null;
    render();
  }
  function discardBatch(){
    if(!confirm('Discard this batch and clear the chat?')) return;
    clearChat(true);
    toast('Batch discarded');
  }
  function confirmBatch(msgIdx){
    const batch = S.chatMessages[msgIdx].batch;
    let added = 0;
    batch.names.forEach((row,i)=>{
      if(!S.batchSelections[i]) return;
      const name = S.batchNames[i] != null ? S.batchNames[i] : row[0];
      if(!name.trim()) return;
      S.capturedLeads.push({
        source:'photo',
        company:name.trim(),
        business:'', location:'', deal:'',
        source_type:'Photo capture',
        urgency:'',
        contacts:[],
      });
      added++;
    });
    clearChat(true);
    toast(`${added} compan${added===1?'y':'ies'} added · capture more or submit below`);
  }

  /* ============================================================
     SUBMIT ALL → enrichment in pending list
     ============================================================ */
  function submitAll(){
    if(S.capturedLeads.length===0) return;
    const leads = S.capturedLeads.slice();
    S.capturedLeads = [];
    close();
    // Stagger 200ms prepend to pending list
    leads.forEach((lead, i)=>{
      setTimeout(()=>injectEnriching(lead), i*200);
    });
  }
  function injectEnriching(lead){
    // Bump pending count
    const countEl = $('.lds-count-pill');
    if(countEl){ countEl.classList.add('bumping'); setTimeout(()=>countEl.classList.remove('bumping'),400); }
    const rows = $('#lds-rows') || $('.lds-rows');
    if(!rows) return;
    // Remove empty state if present
    const empty = rows.querySelector('.lds-empty');
    if(empty) empty.remove();

    const lid = 'la-'+Date.now()+'-'+Math.floor(Math.random()*1000);
    const sectorIcon = sectorIconFor(lead.business);
    const subBits = [lead.business||'—', lead.location||'—', lead.deal||'—'].filter(Boolean).join(' · ');
    const row = document.createElement('div');
    row.className = 'lds-row enriching';
    row.dataset.lid = lid;
    row.innerHTML = `
      <div class="lds-row-info">
        <div class="lds-enrich-name">
          <span class="lds-row-name">${esc(lead.company||'New lead')}</span>
          <span class="lds-enrich-tag">${sourceLabel(lead.source)===''?'Manually added':'Manually added · '+sourceLabel(lead.source)}</span>
        </div>
        <div class="lds-row-sub">${sectorIcon} ${esc(subBits)}</div>
        <div class="lds-enrich-status">✨ Searching company website…</div>
        <div class="lds-enrich-progress"><div class="lds-enrich-progress-fill" style="width:5%"></div></div>
      </div>
      <div class="lds-fit fit-pending"><span class="lds-fit-dot"></span>—</div>
      <div class="lds-assign">
        <button class="lds-assign-main" disabled>Enriching…</button>
      </div>
    `;
    rows.insertBefore(row, rows.firstChild);

    // Update mode-aware summary text
    bumpPendingSummary();

    runEnrichment(row, lead);
  }
  function sectorIconFor(b){
    if(!b) return '🏷';
    if(b==='Healthcare')return '🏥';
    if(b==='Energy')return '⚡';
    if(b==='Hospitality')return '🏨';
    if(b==='Logistics')return '🚚';
    if(b==='SaaS')return '🏢';
    if(b==='Financial Services')return '🏦';
    if(b==='Retail')return '🛍';
    if(b==='Manufacturing')return '🏭';
    return '🏢';
  }
  function bumpPendingSummary(){
    const sub = $('.lds-sub');
    const pendCount = $('#lds-rows .lds-row').length;
    if(sub){
      // Replace the leading "<strong>N pending</strong>" segment
      sub.innerHTML = sub.innerHTML.replace(/<strong>\d+ pending<\/strong>/, `<strong>${pendCount} pending</strong>`);
    }
  }

  const STEPS = [
    { at:0,  pct:5,  text:'Searching company website…' },
    { at:1,  pct:25, text:'Found LinkedIn profile…' },
    { at:2,  pct:50, text:'Detecting industry & decision-makers…' },
    { at:3,  pct:75, text:'Estimating deal size & timing…' },
    { at:4,  pct:92, text:'Cross-referencing past Silni data…' },
    { at:5,  pct:100,text:'Ready to review' },
  ];
  function runEnrichment(row, lead){
    const total = 8000 + Math.random()*4000; // 8-12s
    const start = Date.now();
    const statusEl = row.querySelector('.lds-enrich-status');
    const fillEl   = row.querySelector('.lds-enrich-progress-fill');
    const tick = ()=>{
      if(!document.body.contains(row)) return;
      const t = (Date.now()-start)/total;
      if(t >= 1){ finishEnrichment(row, lead); return; }
      // Pick the step matching current progress
      const step = STEPS.filter(s => t*100 >= s.pct - 8).pop() || STEPS[0];
      if(statusEl) statusEl.innerHTML = '✨ '+esc(step.text);
      if(fillEl)   fillEl.style.width = Math.min(99, Math.max(5, t*100))+'%';
      setTimeout(tick, 200);
    };
    tick();
  }
  function finishEnrichment(row, lead){
    const fit = lead.urgency ? 'hot' : 'warm';
    const fitLabel = fit.toUpperCase();
    const sectorIcon = sectorIconFor(lead.business);
    const subBits = [lead.business||'New business', lead.location||'Location TBD', lead.deal||'Deal size TBD'].join(' · ');
    const lid = row.dataset.lid;

    // Register the manually-added lead into MGR_LEADS pending state so the
    // shared click-delegation on .lds-row-name and the assign onclick handler
    // can resolve it the same way they resolve the seeded leads.
    const sectorIconChar = (sectorIcon.match(/[\p{Emoji}]/u) || [sectorIcon])[0];
    if(window.MGR_LEADS && window.MGR_LEADS._state){
      const state = window.MGR_LEADS._state;
      const valueRaw = parseInt(String(lead.deal||'').replace(/[^\d]/g,''),10)||0;
      const exists = state.pending && state.pending.some(p=>p.id===lid);
      if(!exists){
        (state.pending = state.pending || []).unshift({
          id: lid,
          source: 'manual',
          name: lead.company || 'New lead',
          sector: lead.business || '—',
          sectorIcon: sectorIconChar,
          loc: lead.location || '—',
          value: lead.deal || 'TBD',
          valueRaw,
          fit,
          rep: 'oliver',
        });
      }
    }

    row.classList.remove('enriching');
    row.classList.add('silni-row');
    row.innerHTML = `
      <div class="lds-row-stripe manual"></div>
      <div class="lds-row-info">
        <div class="lds-row-name">${esc(lead.company||'New lead')} <span class="lds-enrich-tag done">Enriched</span></div>
        <div class="lds-row-sub">${sectorIcon} ${esc(lead.business||'—')} · 🌍 ${esc(lead.location||'—')} · <strong>${esc(lead.deal||'TBD')}</strong></div>
      </div>
      <div class="lds-fit fit-${fit}"><span class="lds-fit-dot"></span>${fitLabel}</div>
      <div class="lds-assign">
        <button class="lds-assign-main" onclick="event.stopPropagation();MGR_LEADS.assign('${lid}')">Assign to <span class="lds-assign-av green">OK</span><span class="lds-assign-name">Oliver</span></button>
        <button class="lds-assign-more" onclick="event.stopPropagation();MGR_LEADS.openDrawer('${lid}')" title="More options">⋯</button>
      </div>`;
    toast(`${lead.company||'Lead'} enriched & ready`);
  }

  /* ============================================================
     KEYBOARD: escape cascade
     ============================================================ */
  document.addEventListener('keydown', e=>{
    if(e.key!=='Escape') return;
    if(!S.open) return;
    if(S.editingField){ cancelEdit(); return; }
    if(S.lightboxSample){ closeLightbox(); return; }
    if(S.photoPickerOpen){ closePicker(); return; }
    close();
  });

  /* ============================================================
     TOAST
     ============================================================ */
  function toast(msg){
    if(window.MGR && window.MGR.toast) return window.MGR.toast(msg);
    if(window.MGR_LEADS && window.MGR_LEADS.toast) return window.MGR_LEADS.toast(msg);
    console.log('[toast]', msg);
  }

  /* ============================================================
     EXPORT
     ============================================================ */
  Object.assign(window.LA, {
    open, close, setMode,
    onDraftInput, onKeyDown, sendDraft,
    toggleMic, startRecording, stopRecording,
    startEdit, cancelEdit, saveEdit, onEditKey, _setEditVal,
    confirmCard, clearChat,
    removeReady,
    onForm, onContact, addContact, removeContact, submitForm,
    openPicker, closePicker, pickSample, openLightbox, closeLightbox,
    toggleBatch, toggleAllBatch, removeBatchRow, discardBatch, confirmBatch,
    submitAll,
    _state: S, _parseLead: parseLead,
  });
})();
