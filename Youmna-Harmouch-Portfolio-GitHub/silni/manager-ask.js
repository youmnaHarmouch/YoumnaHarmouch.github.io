/* ============================================================
   MGR_ASK — Floating "Ask Silni" assistant
   Self-mounting. Parallel to MGR_EXT / MGR_LEADS.
   Does NOT modify MGR, MGR_EXT, or MGR_LEADS internals.
   Exposes window.MGR_ASK.

   Reuses existing rep-chat classes (.msg/.bubble/.av-s/
   .silni-card/.action-panel-row/.action-panel/.btn-primary/
   .chip-btn/.chip-row/.typing/.chat-head/.chat-foot/
   .suggestions/.sugg/.input-row/.ic-btn).
   ============================================================ */
(function(){
  const A = {};
  const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));

  /* ---------- TAB CONTEXT LABELS ---------- */
  const TAB_LABEL = {
    dashboard:'Dashboard', pipeline:'Pipeline', leads:'Leads', team:'Team',
    forecast:'Forecast', insights:'Insights',
    rules:'Rules', reports:'Reports', asksilni:'Silni',
  };
  const GENERIC_CHIPS = [
    'Show me the riskiest deal',
    'Which rep needs my time today?',
    'Summarize this week',
  ];
  const RULES_CHIPS = [
    'Add a new lead distribution rule',
    'Pause the rep capacity rule',
    'Which rule fires the most?',
  ];
  const SCRIPTED_TRANSCRIPT =
    'When a new lead comes in from the United States with deal size above 200K, assign it to Kevin.';

  /* ---------- STATE ---------- */
  const S = {
    open:false,
    tab:'dashboard',
    persona:'rep',
    messages: [],          // [{type:'msg', who, kind, text, voiceTag}, {type:'card', ...}, {type:'actions', ...}, {type:'typing'}]
    voiceActive:false,
    voiceTimers:[],
    seedSuggestionsId:null,
  };

  /* ---------- ICONS ---------- */
  const IC = {
    mic:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
    send:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12l16-8-6 18-3-7-7-3z"/></svg>',
  };

  /* ============================================================
     MOUNT
     ============================================================ */
  function mount(){
    if(document.getElementById('ask-fab-root')) return;

    // FAB
    const fab = document.createElement('button');
    fab.id = 'ask-fab-root';
    fab.className = 'ask-fab';
    fab.setAttribute('aria-label','Ask Silni');
    fab.innerHTML = `
      <span class="ask-fab-av" aria-hidden="true"></span>
      <span class="ask-fab-label">Ask Silni</span>
    `;
    fab.addEventListener('click', openDrawer);
    document.body.appendChild(fab);

    // Drawer
    const drawer = document.createElement('div');
    drawer.id = 'ask-drawer-root';
    drawer.className = 'ask-drawer';
    drawer.setAttribute('role','dialog');
    drawer.setAttribute('aria-label','Ask Silni assistant');
    drawer.innerHTML = drawerSkeleton();
    document.body.appendChild(drawer);

    bindDrawer(drawer);

    // ESC to close
    document.addEventListener('keydown', e=>{
      if(e.key==='Escape' && S.open) closeDrawer();
    });

    // Hook into persona changes — watch #manager-root visibility
    const root = document.getElementById('manager-root');
    if(root){
      const obs = new MutationObserver(()=>{
        const visible = root.classList.contains('visible');
        const newPersona = visible ? 'manager' : 'rep';
        if(newPersona !== S.persona){
          S.persona = newPersona;
          applyPersona();
          if(visible) detectTab();
        }
      });
      obs.observe(root, {attributes:true, attributeFilter:['class','style']});
      S.persona = root.classList.contains('visible') ? 'manager' : 'rep';
      applyPersona();
    }

    // Hook tab changes — wrap MGR.switchTab
    if(window.MGR && typeof window.MGR.switchTab === 'function'){
      const origSwitch = window.MGR.switchTab;
      window.MGR.switchTab = function(t){
        const result = origSwitch.apply(this, arguments);
        if(t && t !== S.tab){
          S.tab = t;
          updateContextHeader();
          refreshChipsForTab();
        }
        return result;
      };
    }
    if(window.MGR && typeof window.MGR.mount === 'function'){
      const origMount = window.MGR.mount;
      window.MGR.mount = function(){
        const r = origMount.apply(this, arguments);
        detectTab();
        return r;
      };
    }
  }

  function detectTab(){
    const active = document.querySelector('.m-tab.active');
    if(active && active.dataset.mtab){
      S.tab = active.dataset.mtab;
      updateContextHeader();
      refreshChipsForTab();
    }
  }

  function applyPersona(){
    const fab = document.getElementById('ask-fab-root');
    if(!fab) return;
    if(S.persona === 'manager'){
      fab.classList.add('visible');
    } else {
      fab.classList.remove('visible');
      if(S.open) closeDrawer(true);
    }
  }

  /* ============================================================
     DRAWER SKELETON / BINDING
     ============================================================ */
  function drawerSkeleton(){
    return `
      <div class="ask-drawer-head">
        <div class="chat-head">
          <div class="av av-s" aria-hidden="true"></div>
          <div>
            <div class="name">Silni</div>
            <div class="stat" id="ask-ctx">
              <span class="live-dot"></span>
              Asking about <strong>Dashboard</strong>
            </div>
          </div>
        </div>
        <button class="ask-close" id="ask-close" aria-label="Close">✕</button>
      </div>
      <div class="ask-drawer-body" id="ask-body"></div>
      <div class="chat-foot">
        <div class="suggestions" id="ask-suggestions"></div>
        <div class="input-row">
          <input type="text" id="ask-input" placeholder="Ask Silni anything…" />
          <button class="ic-btn ask-mic" id="ask-mic" aria-label="Voice input">${IC.mic}</button>
          <button class="ic-btn send" id="ask-send" aria-label="Send" disabled>${IC.send}</button>
        </div>
      </div>
    `;
  }

  function bindDrawer(drawer){
    drawer.querySelector('#ask-close').addEventListener('click', ()=>closeDrawer());
    drawer.querySelector('#ask-mic').addEventListener('click', startVoice);

    const input = drawer.querySelector('#ask-input');
    const send  = drawer.querySelector('#ask-send');
    input.addEventListener('input', ()=>{
      send.disabled = input.value.trim().length === 0;
    });
    send.addEventListener('click', ()=>{
      const v = input.value.trim();
      if(!v) return;
      input.value=''; send.disabled = true;
      sendUserText(v);
    });
    input.addEventListener('keydown', e=>{
      if(e.key==='Enter'){
        const v = e.target.value.trim();
        if(!v) return;
        e.target.value=''; send.disabled = true;
        sendUserText(v);
      }
    });
  }

  /* ============================================================
     OPEN / CLOSE
     ============================================================ */
  function openDrawer(){
    const fab = document.getElementById('ask-fab-root');
    const drawer = document.getElementById('ask-drawer-root');
    if(!drawer) return;
    S.open = true;
    fab.classList.add('is-open');
    drawer.classList.remove('closing');
    drawer.classList.add('open');
    if(S.messages.length === 0){
      seedInitialConversation();
    }
    updateContextHeader();
    renderSuggestions();
    setTimeout(()=>{
      const inp = drawer.querySelector('#ask-input');
      if(inp) inp.focus();
    }, 60);
  }

  function closeDrawer(immediate){
    const fab = document.getElementById('ask-fab-root');
    const drawer = document.getElementById('ask-drawer-root');
    if(!drawer) return;
    S.open = false;
    if(fab) fab.classList.remove('is-open');
    cancelVoice();
    if(immediate){
      drawer.classList.remove('open');
      return;
    }
    drawer.classList.add('closing');
    setTimeout(()=>{
      drawer.classList.remove('open','closing');
    }, 220);
  }

  /* ============================================================
     HEADER / SUGGESTIONS
     ============================================================ */
  function updateContextHeader(){
    const el = document.getElementById('ask-ctx');
    if(!el) return;
    const label = TAB_LABEL[S.tab] || 'Dashboard';
    el.innerHTML = `<span class="live-dot"></span>Asking about <strong>${esc(label)}</strong>`;
  }

  function refreshChipsForTab(){
    renderSuggestions();
  }

  function currentChips(){
    return S.tab === 'rules' ? RULES_CHIPS.slice() : GENERIC_CHIPS.slice();
  }

  function renderSuggestions(){
    const wrap = document.getElementById('ask-suggestions');
    if(!wrap) return;
    const chips = currentChips();
    wrap.innerHTML = chips.map(c=>`<div class="sugg" data-sugg="${esc(c)}">${esc(c)}</div>`).join('');
    wrap.querySelectorAll('.sugg').forEach(el=>{
      el.addEventListener('click', ()=> sendUserText(el.dataset.sugg));
    });
  }

  /* ============================================================
     MESSAGES
     ============================================================ */
  function nowTs(){
    const d = new Date();
    let h = d.getHours(), m = d.getMinutes();
    const ap = h>=12 ? 'pm' : 'am';
    h = h%12 || 12;
    return `${h}:${String(m).padStart(2,'0')}${ap}`;
  }

  function seedInitialConversation(){
    const label = TAB_LABEL[S.tab] || 'Dashboard';
    pushMessage({ who:'silni', kind:'text',
      text:`Hi Rachel — I'm here for ${label}. Ask me anything below, or pick a quick prompt.` });
    renderMessages();
  }

  function sendUserText(text, opts){
    opts = opts || {};
    pushMessage({ who:'user', kind:'text', text, voiceTag: opts.voice });
    renderMessages();

    // Scripted voice flow only on Rules tab + scripted flag
    if(opts.scripted && S.tab === 'rules'){
      showTyping();
      setTimeout(()=>{
        hideTyping();
        pushMessage({ who:'silni', kind:'text',
          text:"Got it. Here's the rule I drafted — review and apply:" });
        pushMessage({ who:'silni', kind:'card', card: rulePreviewData() });
        pushMessage({ kind:'actions', id:'rule-apply-actions',
          actions:[
            { type:'primary', label:'Apply rule →', op:'apply-rule' },
            { type:'chip',    label:'Edit details', op:'edit-rule' },
          ]
        });
        renderMessages();
      }, 1000);
      return;
    }

    // Generic non-scripted echo
    showTyping();
    setTimeout(()=>{
      hideTyping();
      pushMessage({ who:'silni', kind:'text',
        text:"I'll dig into that. (Demo: only the Rules-tab voice flow is fully scripted.)" });
      renderMessages();
    }, 800);
  }

  function pushMessage(m){
    if(m.who && m.kind==='text' && !m.ts) m.ts = nowTs();
    S.messages.push(m);
  }
  function showTyping(){
    if(S.messages.some(m=>m.kind==='typing')) return;
    S.messages.push({ kind:'typing' });
    renderMessages();
  }
  function hideTyping(){
    S.messages = S.messages.filter(m=>m.kind!=='typing');
    renderMessages();
  }

  function renderMessages(){
    const body = document.getElementById('ask-body');
    if(!body) return;
    body.innerHTML = S.messages.map((m,i)=>renderMessage(m,i)).join('');

    // Bind action buttons
    body.querySelectorAll('[data-op]').forEach(b=>{
      b.addEventListener('click', e=> handleOp(b.dataset.op, b));
    });

    body.scrollTop = body.scrollHeight;
  }

  function renderMessage(m){
    if(m.kind==='typing'){
      return `<div class="msg from-silni">
        <div class="av av-s"></div>
        <div><div class="typing"><div class="d"></div><div class="d"></div><div class="d"></div></div></div>
      </div>`;
    }
    if(m.kind==='card'){
      const c = m.card;
      const cls = c.variant ? `silni-card ${c.variant}` : 'silni-card';
      return `<div class="msg from-silni">
        <div class="av av-s"></div>
        <div>
          <div class="${cls}">
            ${c.tag ? `<div class="tag">${c.tag}</div>` : ''}
            ${c.h   ? `<div class="h">${esc(c.h)}</div>` : ''}
            ${c.sub ? `<div class="sub">${c.sub}</div>` : ''}
            ${c.rows ? `<ul>${c.rows.map(r=>`<li><strong>${esc(r[0])}:</strong> ${esc(r[1])}</li>`).join('')}</ul>` : ''}
            ${c.bodyHtml || ''}
          </div>
        </div>
      </div>`;
    }
    if(m.kind==='actions'){
      const collapsed = m.collapsed ? ' collapsed' : '';
      return `<div class="action-panel-row${collapsed}" data-actions-id="${esc(m.id||'')}">
        <div class="av av-s"></div>
        <div class="action-panel">
          ${m.actions.filter(a=>a.type==='primary').map(a=>
            `<button class="btn-primary${a.appliedClass?' '+a.appliedClass:''}" data-op="${esc(a.op)}" ${a.disabled?'disabled':''}>${esc(a.label)}</button>`).join('')}
          ${m.actions.some(a=>a.type==='chip') ? `<div class="chip-row">${
            m.actions.filter(a=>a.type==='chip').map(a=>
              `<button class="chip-btn" data-op="${esc(a.op)}">${esc(a.label)}</button>`).join('')
          }</div>` : ''}
        </div>
      </div>`;
    }
    // text message
    if(m.who === 'user'){
      const tag = m.voiceTag ? `<div class="ask-voice-tag">🎤 Voice</div>` : '';
      return `<div class="msg from-user">
        <div>
          <div class="bubble">${tag}${esc(m.text).replace(/\n/g,'<br>')}</div>
        </div>
      </div>`;
    }
    return `<div class="msg from-silni">
      <div class="av av-s"></div>
      <div>
        <div class="bubble">${esc(m.text).replace(/\n/g,'<br>')}</div>
        ${m.ts ? `<div class="ts">${esc(m.ts)}</div>` : ''}
      </div>
    </div>`;
  }

  /* ============================================================
     OP DISPATCH (button clicks inside the thread)
     ============================================================ */
  function handleOp(op, btn){
    if(op === 'apply-rule')   return applyRule();
    if(op === 'edit-rule')    return editRule();
    if(op === 'retro-yes')    return handleRetro(true);
    if(op === 'retro-no')     return handleRetro(false);
  }

  function collapseActionsById(id){
    const m = S.messages.find(x=>x.kind==='actions' && x.id===id);
    if(m) m.collapsed = true;
  }

  /* ============================================================
     VOICE FLOW
     ============================================================ */
  function startVoice(){
    if(S.voiceActive) return;
    S.voiceActive = true;
    const drawer = document.getElementById('ask-drawer-root');
    if(!drawer) return;

    const mic = drawer.querySelector('#ask-mic');
    if(mic) mic.classList.add('recording');

    const overlay = document.createElement('div');
    overlay.className = 'ask-voice-overlay';
    overlay.id = 'ask-voice-overlay';
    overlay.innerHTML = `
      <div class="ask-voice-orb-wrap"><div class="ask-voice-orb"></div></div>
      <div class="ask-voice-status">Listening…</div>
      <div class="ask-voice-bars">
        ${Array.from({length:10}).map(()=>'<span></span>').join('')}
      </div>
      <div class="ask-voice-transcript" id="ask-voice-tx"></div>
      <div class="ask-voice-actions">
        <button class="ask-voice-cancel" id="ask-voice-cancel">Cancel</button>
        <button class="ask-voice-done" id="ask-voice-done">Done</button>
      </div>
    `;
    drawer.appendChild(overlay);

    overlay.querySelector('#ask-voice-cancel').addEventListener('click', cancelVoice);
    overlay.querySelector('#ask-voice-done').addEventListener('click', finishVoice);

    // type out the transcript
    const tx = overlay.querySelector('#ask-voice-tx');
    const target = S.tab === 'rules'
      ? SCRIPTED_TRANSCRIPT
      : "I'd like to know more about this view.";
    let i = 0;
    const step = ()=>{
      if(!S.voiceActive) return;
      tx.textContent = target.slice(0, i);
      i++;
      if(i <= target.length){
        const t = setTimeout(step, 35 + Math.random()*30);
        S.voiceTimers.push(t);
      } else {
        tx.classList.add('done');
        const t = setTimeout(finishVoice, 1200);
        S.voiceTimers.push(t);
      }
    };
    step();
  }

  function cancelVoice(){
    if(!S.voiceActive) return;
    S.voiceActive = false;
    S.voiceTimers.forEach(clearTimeout); S.voiceTimers = [];
    const ov = document.getElementById('ask-voice-overlay');
    if(ov) ov.remove();
    const mic = document.querySelector('.ask-drawer .ic-btn.ask-mic');
    if(mic) mic.classList.remove('recording');
  }

  function finishVoice(){
    if(!S.voiceActive) return;
    const tx = document.getElementById('ask-voice-tx');
    const transcript = tx ? tx.textContent : '';
    S.voiceActive = false;
    S.voiceTimers.forEach(clearTimeout); S.voiceTimers = [];
    const ov = document.getElementById('ask-voice-overlay');
    if(ov) ov.remove();
    const mic = document.querySelector('.ask-drawer .ic-btn.ask-mic');
    if(mic) mic.classList.remove('recording');
    if(transcript){
      sendUserText(transcript, { voice:true, scripted: S.tab === 'rules' });
    }
  }

  /* ============================================================
     RULE PREVIEW + APPLY
     ============================================================ */
  function rulePreviewData(){
    return {
      tag:'📋 New rule · preview',
      h:'High-value US leads → Kevin',
      rows: [
        ['Trigger',  'New lead from the United States'],
        ['Condition','Deal size ≥ $200K'],
        ['Action',   'Auto-assign to Kevin Hayes'],
        ['Section',  'Lead distribution'],
      ],
    };
  }

  function editRule(){
    collapseActionsById('rule-apply-actions');
    pushMessage({ who:'silni', kind:'text',
      text:'Sure — what would you like to change?' });
    renderMessages();
  }

  function applyRule(){
    const m = S.messages.find(x=>x.kind==='actions' && x.id==='rule-apply-actions');
    if(!m) return;
    // Replace primary button label with "Applying…" via re-render
    m.actions = [{ type:'primary', label:'Applying…', op:'noop', disabled:true }];
    renderMessages();

    setTimeout(()=>{
      // Final state: "Applied ✓" disabled, no chip
      m.actions = [{ type:'primary', label:'Applied ✓', op:'noop', disabled:true, appliedClass:'green' }];
      renderMessages();

      // Insert new rule row into the Rules tab table
      insertNewRuleRow();

      // Push the confirmation card (green) + Yes/No actions
      pushMessage({ who:'silni', kind:'card', card: {
        variant:'confirm',
        tag:'✓ Rule applied · effective now',
        h:'Added to Lead distribution',
        bodyHtml:`<div style="font-size:12.5px;line-height:1.5;color:var(--navy)">I checked your Leads inbox — <strong>3 pending leads</strong> match this rule. Want me to apply it retroactively?</div>`,
      }});
      pushMessage({ kind:'actions', id:'retro-actions', actions:[
        { type:'primary', label:'Yes, apply to 3 leads', op:'retro-yes' },
        { type:'chip',    label:'No, only new ones',     op:'retro-no'  },
      ]});
      renderMessages();
    }, 600);
  }

  function insertNewRuleRow(){
    const list = document.querySelector('.lr-list');
    if(!list) return;
    const fallback = list.querySelector('.lr-row.fallback');
    if(!fallback) return;

    const existing = list.querySelectorAll('.lr-row:not(.fallback)').length;
    const num = existing + 1;

    const row = document.createElement('div');
    row.className = 'lr-row ask-new-rule highlight';
    row.dataset.askNewRule = 'true';
    row.innerHTML = `
      <div class="lr-num blue">${num}</div>
      <div class="lr-body">
        <span class="lr-kw">IF</span>
        <span class="lr-chip cond">New lead from the United States</span>
        <span class="lr-kw">AND</span>
        <span class="lr-chip cond">Deal size ≥ $200K</span>
        <span class="lr-arrow">→</span>
        <span class="lr-kw">ASSIGN TO</span>
        <span class="lr-chip rep"><span class="m-mini-av small purple">KH</span>Kevin Hayes</span>
        <span class="ask-new-pill">NEW</span>
      </div>
      <div class="lr-stats" data-stat="ask-new"><strong>0</strong> leads</div>
      <div class="lr-controls">
        <button class="lr-toggle on" onclick="window.MGR_LEADS && MGR_LEADS.toast && MGR_LEADS.toast('Rule paused.')"><span></span></button>
        <button class="lr-menu" onclick="window.MGR_LEADS && MGR_LEADS.toast && MGR_LEADS.toast('Rule actions.')">⋯</button>
      </div>
    `;
    list.insertBefore(row, fallback);

    setTimeout(()=>{ row.classList.remove('highlight'); }, 2400);
    setTimeout(()=>{
      const pill = row.querySelector('.ask-new-pill');
      if(pill){ pill.classList.add('fade'); setTimeout(()=>pill.remove(), 600); }
    }, 4000);

    const sub = document.querySelector('.lr-section .lr-sub');
    if(sub){
      sub.innerHTML = sub.innerHTML.replace(/\b(\d+)\s+active rules\b/i, (_, n)=>`${parseInt(n,10)+1} active rules`);
    }

    setTimeout(()=>{
      try{ row.scrollIntoView({behavior:'smooth', block:'center'}); }catch(_){}
    }, 200);
  }

  function handleRetro(yes){
    collapseActionsById('retro-actions');

    if(yes){
      showTyping();
      setTimeout(()=>{
        hideTyping();
        const cell = document.querySelector('.lr-row.ask-new-rule [data-stat="ask-new"]');
        if(cell){
          cell.innerHTML = '<strong>3</strong> leads matched this month';
          try{
            cell.animate(
              [{background:'rgba(34,197,94,0.25)'},{background:'transparent'}],
              {duration:1400, easing:'ease-out'}
            );
          }catch(_){}
        }
        pushMessage({ who:'silni', kind:'text',
          text:"Done. 3 leads reassigned to Kevin. He'll see them in his next morning brief." });
        renderMessages();
      }, 900);
    } else {
      pushMessage({ who:'silni', kind:'text',
        text:'Understood. The rule only applies to new leads from now on.' });
      renderMessages();
    }
  }

  /* ============================================================
     EXPORT
     ============================================================ */
  A.openDrawer  = openDrawer;
  A.closeDrawer = closeDrawer;
  A.mount       = mount;
  window.MGR_ASK = A;

  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();
