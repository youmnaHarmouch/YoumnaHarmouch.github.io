/* ============================================================
   MANAGER LEADS — Lead Intake & Distribution System
   Loaded after manager-view.js + manager-extensions.js.
   Exposes window.MGR_LEADS
   ============================================================ */
(function(){
  const L = {};
  const $ = id => document.getElementById(id);
  const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));

  /* ---------- STATE ---------- */
  const S = {
    mode: 'hybrid',  // manual | hybrid | auto
    filter: 'all',   // all | healthcare | saas | over100k
    historyExpanded: false,
    approvalShown: true,
    onboardingDone: true, // set false to see day-1
    pending: [
      { id:'p1', source:'silni', name:'Summit Heart Hospital Group', sector:'Healthcare', sectorIcon:'🏥', loc:'US · Boston', value:'$250K', valueRaw:250, fit:'hot', rep:'oliver' },
      { id:'p2', source:'csv',   name:'Mosaic Holdings',          sector:'SaaS',      sectorIcon:'🏢', loc:'UK · London',  value:'$180K', valueRaw:180, fit:'warm', rep:'sara' },
      { id:'p3', source:'silni', name:'Pioneer Digital Subsidiary',    sector:'Energy',    sectorIcon:'⚡', loc:'US · Houston',value:'$500K+',valueRaw:500, fit:'hot', rep:'kevin' },
      { id:'p4', source:'crm',   name:'Lakeshore Medical Center',        sector:'Healthcare',sectorIcon:'🏥', loc:'US · Chicago', value:'$120K', valueRaw:120, fit:'warm', rep:'oliver' },
      { id:'p5', source:'manual',name:'Cedar Hospitality Group',      sector:'Hospitality',sectorIcon:'🏨',loc:'France · Paris',value:'$85K',valueRaw:85,  fit:'cool', rep:'sara' },
    ],
    autoHistory: [
      { name:'Northgate Medical City', rep:'oliver',   rule:'Healthcare + US',     ago:'3 min ago' },
      { name:'Pioneer Energy Logistics',      rep:'kevin', rule:'Energy + Logistics',   ago:'8 min ago' },
      { name:'Granite Forge Steel',              rep:'kevin', rule:'Energy + Logistics',   ago:'14 min ago' },
      { name:'NewGen Pharma',               rep:'oliver',   rule:'Healthcare + US',     ago:'22 min ago' },
      { name:'TechVista UK',               rep:'sara',   rule:'SaaS + UK',           ago:'31 min ago' },
      { name:'MediCore Chicago',           rep:'oliver',   rule:'Healthcare + US',     ago:'42 min ago' },
      { name:'PetroNova Drilling',          rep:'kevin', rule:'Energy + Logistics',   ago:'1h ago' },
      { name:'Harbor Group',            rep:'sara',   rule:'Fallback queue',       ago:'1h ago' },
      { name:'State Health Council',        rep:'oliver',   rule:'Healthcare + US',     ago:'2h ago' },
      { name:'Greenfield Pharma Holdings',        rep:'oliver',   rule:'Healthcare + US',     ago:'2h ago' },
      { name:'Ridgeline Industries',           rep:'kevin', rule:'Energy + Logistics',   ago:'3h ago' },
      { name:'Brookline Wellness Clinic',       rep:'sara',   rule:'Healthcare fallback',  ago:'4h ago' },
    ],
    pendingApprovals: [
      { name:'North Valley Healthcare',     sector:'Healthcare', loc:'US · Austin',    value:'$320K', fit:'hot'  },
      { name:'Breeze District Cooling',     sector:'Energy',     loc:'UK · London',   value:'$200K', fit:'warm' },
      { name:'Spark Telecom Group', sector:'SaaS',       loc:'US · Chicago',  value:'$150K', fit:'warm' },
    ],
    leadDrawerId: null,
  };

  const REP_INIT = { oliver:'OK', sara:'SM', kevin:'KH' };
  const REP_NAME = { oliver:'Oliver', sara:'Sara', kevin:'Kevin' };
  const REP_FULL = { oliver:'Oliver Kent', sara:'Sara Mitchell', kevin:'Kevin Hayes' };
  const REP_DOT  = { oliver:'green', sara:'amber', kevin:'purple' };

  /* ---------- COUNTS (mode-aware) ---------- */
  function counts(){
    if(S.mode==='manual')  return { pending: S.pending.length, auto: 0 };
    if(S.mode==='auto')    return { pending: 0, auto: S.autoHistory.length + S.pending.length };
    /* hybrid */            return { pending: S.pending.length, auto: S.autoHistory.length };
  }

  /* ============================================================
     MAIN RENDER
     ============================================================ */
  function renderLeads(){
    if(!S.onboardingDone) return renderOnboarding();
    const c = counts();
    const filtered = filterPending();
    return `
      <div class="lds-header">
        <div>
          <h3 class="lds-title">Leads</h3>
          <div class="lds-sub"><strong>${c.pending} pending</strong> · ${c.auto} auto-distributed today · ${S.mode[0].toUpperCase()+S.mode.slice(1)} mode</div>
        </div>
        <div class="lds-mode" role="tablist">
          ${['manual','hybrid','auto'].map(m=>`
            <button class="lds-mode-btn ${S.mode===m?'active':''}" onclick="MGR_LEADS.setMode('${m}')">
              <span class="lds-mode-dot ${S.mode===m?'on':''}"></span>${m[0].toUpperCase()+m.slice(1)}
            </button>`).join('')}
        </div>
      </div>

      <div class="lds-import">
        <div class="lds-import-l">
          <span class="lds-import-label">ADD LEADS:</span>
          <button class="lds-import-item" onclick="window.LA && window.LA.open()">
            <span class="lds-imp-ic blue">+</span>Add manually
          </button>
          <button class="lds-import-item" onclick="MGR_LEADS.toast('CSV import opens here.')">
            <span class="lds-imp-ic purple">⬆</span>Upload CSV
          </button>
          <button class="lds-import-item" onclick="MGR_LEADS.toast('Syncing CRM…')">
            <span class="lds-imp-ic green">↻</span>Sync CRM
          </button>
          <button class="lds-import-item" onclick="MGR_LEADS.toast('Silni is sourcing matching leads.')">
            <span class="lds-imp-ic silni">★</span>Silni sourcing
          </button>
        </div>
        <div class="lds-import-r">Salesforce synced <strong>12 min ago</strong></div>
      </div>

      ${S.approvalShown && S.pendingApprovals.length ? `
        <div class="lds-approve">
          <div class="lds-s-icon">S</div>
          <div class="lds-approve-text">Silni surfaced <strong>${S.pendingApprovals.length} new leads matching your ICP</strong> — approve them into the queue or dismiss.</div>
          <div class="lds-approve-actions">
            <button class="lds-btn-primary" onclick="MGR_LEADS.approveAll()">Review ${S.pendingApprovals.length} →</button>
            <button class="lds-btn-text" onclick="MGR_LEADS.dismissApproval()">Dismiss</button>
          </div>
        </div>` : ''}

      <div class="lds-queue-head">
        <div class="lds-queue-h-l">
          <span class="lds-queue-title">Pending assignment</span>
          <span class="lds-count-pill">${filtered.length}</span>
        </div>
        <div class="lds-queue-h-r">
          ${[['all','All'],['healthcare','Healthcare'],['saas','SaaS'],['over100k','> $100K']].map(([k,l])=>`
            <button class="lds-filter-chip ${S.filter===k?'on':''}" onclick="MGR_LEADS.setFilter('${k}')">${l}</button>
          `).join('')}
        </div>
      </div>

      <div class="lds-rows" id="lds-rows">
        ${filtered.length === 0 ? renderEmptyState() : filtered.map(renderLeadRow).join('')}
      </div>

      <div class="lds-history ${S.historyExpanded?'expanded':''}" onclick="MGR_LEADS.toggleHistory()">
        <div class="lds-history-l">
          <div class="lds-s-icon">S</div>
          <div class="lds-history-text">
            <div><strong>${c.auto} leads</strong> auto-distributed today</div>
            <div class="lds-history-latest">Latest: Northgate Medical City → Oliver · 3 min ago</div>
          </div>
        </div>
        <div class="lds-history-r">${S.historyExpanded?'Collapse ↑':'View all →'}</div>
      </div>
      ${S.historyExpanded ? `<div class="lds-history-list">${S.autoHistory.map(renderHistoryRow).join('')}</div>` : ''}
    `;
  }

  function renderLeadRow(l){
    const repName = REP_NAME[l.rep];
    const repInit = REP_INIT[l.rep];
    const repDot  = REP_DOT[l.rep];
    const fitLabel = l.fit.toUpperCase();
    return `
      <div class="lds-row ${l.source==='silni'?'silni-row':''}" data-lid="${l.id}">
        <div class="lds-row-stripe ${l.source}"></div>
        <div class="lds-row-info">
          <div class="lds-row-name">${esc(l.name)}</div>
          <div class="lds-row-sub">${l.sectorIcon} ${esc(l.sector)} · 🌍 ${esc(l.loc)} · <strong>${esc(l.value)}</strong></div>
        </div>
        <div class="lds-fit fit-${l.fit}"><span class="lds-fit-dot"></span>${fitLabel}</div>
        <div class="lds-assign">
          <button class="lds-assign-main" onclick="event.stopPropagation();MGR_LEADS.assign('${l.id}')">
            Assign to <span class="lds-assign-av ${repDot}">${repInit}</span><span class="lds-assign-name">${repName}</span>
          </button>
          <button class="lds-assign-more" onclick="event.stopPropagation();MGR_LEADS.openDrawer('${l.id}')" title="More options">⋯</button>
        </div>
      </div>
    `;
  }

  function renderHistoryRow(h){
    return `
      <div class="lds-hist-row">
        <div class="lds-s-icon small">S</div>
        <div class="lds-hist-text">
          <strong>${esc(h.name)}</strong> → assigned via rule: <em>${esc(h.rule)}</em>
        </div>
        <div class="lds-hist-rep">
          <span class="m-mini-av ${REP_DOT[h.rep]}">${REP_INIT[h.rep]}</span>
          <span>${REP_NAME[h.rep]}</span>
        </div>
        <div class="lds-hist-ago">${esc(h.ago)}</div>
      </div>`;
  }

  function renderEmptyState(){
    return `
      <div class="lds-empty">
        <div class="lds-empty-badge">✓</div>
        <h3 class="lds-empty-h">All caught up</h3>
        <p class="lds-empty-p">No pending leads to review. Silni is <strong>monitoring 12 sources</strong> for new matches to your ICP. Last check 4 minutes ago.</p>
        <div class="lds-empty-strip">
          <span class="lds-empty-ind">● CRM sync active</span>
          <span class="lds-empty-ind">● ICP monitoring on</span>
          <span class="lds-empty-ind">● 3 rules running</span>
        </div>
      </div>
    `;
  }

  function renderOnboarding(){
    return `
      <div class="lds-onb">
        <div class="lds-onb-badge">S</div>
        <h3 class="lds-onb-h">Let's set up your lead pipeline</h3>
        <p class="lds-onb-p">Silni works best when she knows your ICP and how you want leads distributed. Three quick steps and she'll start sourcing leads for your team.</p>
        <div class="lds-onb-steps">
          <div class="lds-onb-step done">
            <div class="lds-onb-step-h"><div class="lds-onb-num green">1</div><div class="lds-onb-check">✓</div></div>
            <div class="lds-onb-step-t">Connect your CRM</div>
            <div class="lds-onb-step-d">Sync your existing leads from Salesforce, HubSpot, or Pipedrive.</div>
            <button class="lds-onb-btn done">Connected · Salesforce</button>
          </div>
          <div class="lds-onb-step">
            <div class="lds-onb-step-h"><div class="lds-onb-num gray">2</div></div>
            <div class="lds-onb-step-t">Define your ICP</div>
            <div class="lds-onb-step-d">Tell Silni what a good lead looks like — sector, size, location, budget. She'll source matching leads.</div>
            <button class="lds-onb-btn primary" onclick="MGR_LEADS.completeOnboarding()">Set up ICP →</button>
          </div>
          <div class="lds-onb-step locked">
            <div class="lds-onb-step-h"><div class="lds-onb-num gray">3</div></div>
            <div class="lds-onb-step-t">Create distribution rules</div>
            <div class="lds-onb-step-d">Optional. Set rules so Silni auto-assigns new leads to the right rep. Skip if you prefer manual review.</div>
            <button class="lds-onb-btn disabled">Complete step 2 first</button>
          </div>
        </div>
        <a class="lds-onb-skip" onclick="MGR_LEADS.completeOnboarding()">Skip setup — review leads manually for now</a>
      </div>`;
  }

  /* ============================================================
     LEAD DRAWER
     ============================================================ */
  const LEAD_DETAILS = {
    p1: { /* Summit Heart Hospital Group — full spec example */
      sector:'Healthcare', subkind:'Hospital Group', loc:'US · Boston', value:'$250K est.',
      fitLabel:'HOT · Top 5%',
      verdict:'Prioritize this week. Assign to Oliver.',
      reasoning:'The funding signal + active RFP suggests budget is allocated and procurement is in motion. FDA Class II maps directly to your Q4 portfolio. <strong>Estimated cycle: 8-12 weeks.</strong>',
      similar:'<strong>Similar past deal:</strong> Anderson Clinic (won, 6 weeks, $45K) — also healthcare US, also Class II compliance. Oliver handled it with MEDDIC.',
      repFull:'Oliver Kent — Senior AE',
      repWhy:'Healthcare expert · 60% capacity · won Anderson with same compliance pattern',
      signals:[
        { color:'green',  ic:'$', title:'$80M growth round raised', desc:'Series C from a regional growth fund for capacity expansion', when:'12 days ago · Regional tech news' },
        { color:'amber',  ic:'⊕', title:'Hiring procurement director', desc:'Indicates vendor consolidation initiative ahead', when:'6 days ago · LinkedIn' },
        { color:'purple', ic:'⚙', title:'RFP issued — cardiac monitoring', desc:'Class II equipment · closes May 28', when:'3 days ago · Tender portal' },
      ],
      details:[
        ['Sector','Healthcare'],['Location','US · Boston'],['Employees','1,200+'],['Revenue','~$380M'],
        ['Deal size','$250K est.'],['Decision-maker','Dr. Sam Keller'],['Tech stack','Epic EHR, Salesforce'],['Compliance','FDA Class II'],
      ],
    },
  };

  function openDrawer(id){
    const lead = S.pending.find(l=>l.id===id);
    if(!lead) return;
    const det = LEAD_DETAILS[id] || defaultDetails(lead);
    S.leadDrawerId = id;
    const drawer = document.getElementById('m-drawer');
    if(!drawer) return;
    drawer.innerHTML = leadDrawerHTML(lead, det);
    document.getElementById('m-drawer-overlay').classList.add('open');
    drawer.classList.add('open');
  }
  function closeDrawer(){
    document.getElementById('m-drawer-overlay').classList.remove('open');
    document.getElementById('m-drawer').classList.remove('open');
    S.leadDrawerId = null;
  }
  function defaultDetails(l){
    return {
      sector:l.sector, subkind:'', loc:l.loc, value:l.value+' est.',
      fitLabel:l.fit.toUpperCase()+' · Top match',
      verdict:'Review and assign this week.',
      reasoning:'Match against your ICP and rep capacity. <strong>Estimated cycle: 8-12 weeks.</strong>',
      similar:'<strong>Pattern match:</strong> Similar to past deals in your won pile — sector and region align.',
      repFull:REP_FULL[l.rep]+' — Senior AE',
      repWhy:'Best fit by sector and capacity',
      signals:[
        { color:'green',  ic:'$', title:'Recent funding round',     desc:'Capital allocated for expansion',       when:'2 weeks ago' },
        { color:'amber',  ic:'⊕', title:'Procurement role hired',   desc:'Vendor decisions imminent',             when:'1 week ago' },
        { color:'purple', ic:'⚙', title:'RFP in market',            desc:'Solicitation aligned with your offer',  when:'5 days ago' },
      ],
      details:[
        ['Sector',l.sector],['Location',l.loc],['Employees','—'],['Revenue','—'],
        ['Deal size',l.value],['Decision-maker','—'],['Tech stack','—'],['Compliance','—'],
      ],
    };
  }

  function leadDrawerHTML(l, det){
    const rep = l.rep;
    const repDot = REP_DOT[rep];
    return `
      <div class="ld-drawer">
        <div class="ld-close-row">
          <button class="m-close-x" onclick="MGR_LEADS.closeDrawer()">✕</button>
        </div>
        <div class="ld-top">
          <div class="ld-meta">
            <div>
              <h4 class="ld-name">${esc(l.name)}</h4>
              <div class="ld-sub">${l.sectorIcon} ${esc(det.sector)}${det.subkind?' · '+esc(det.subkind):''} · 🌍 ${esc(det.loc)} · <strong>${esc(det.value)}</strong></div>
            </div>
            <div class="ld-fit-large fit-${l.fit}"><span class="lds-fit-dot"></span>${esc(det.fitLabel)}</div>
          </div>
          <div class="ld-rec">
            <div class="ld-rec-icon">S</div>
            <div class="ld-rec-body">
              <div class="ld-rec-label">SILNI'S RECOMMENDATION</div>
              <div class="ld-rec-verdict">${esc(det.verdict)}</div>
              <div class="ld-rec-reason">${det.reasoning}</div>
              <div class="ld-rec-divider"></div>
              <div class="ld-rec-similar">${det.similar}</div>
            </div>
          </div>
          <div class="ld-assign-bar">
            <div class="ld-assign-l">
              <div class="ld-assign-av ${repDot}">${REP_INIT[rep]}</div>
              <div class="ld-assign-info">
                <div class="ld-assign-label">SUGGESTED REP</div>
                <div class="ld-assign-name">${esc(det.repFull)}</div>
                <div class="ld-assign-why">${esc(det.repWhy)}</div>
              </div>
            </div>
            <div class="ld-assign-actions">
              <button class="lds-btn-secondary" onclick="MGR_LEADS.toast('Rep picker opens here.')">Change rep</button>
              <button class="lds-btn-primary" onclick="MGR_LEADS.assignFromDrawer('${l.id}')">Assign to ${REP_NAME[rep]} →</button>
            </div>
          </div>
        </div>

        <div class="ld-signals">
          <div class="ld-sec-h">RECENT SIGNALS — PROOF POINTS</div>
          <div class="ld-signal-grid">
            ${det.signals.map(s=>`
              <div class="ld-signal">
                <div class="ld-signal-head">
                  <div class="ld-signal-ic ${s.color}">${s.ic}</div>
                  <div class="ld-signal-title">${esc(s.title)}</div>
                </div>
                <div class="ld-signal-desc">${esc(s.desc)}</div>
                <div class="ld-signal-when">${esc(s.when)}</div>
              </div>`).join('')}
          </div>
        </div>

        <div class="ld-details">
          <div class="ld-details-head">
            <div class="ld-sec-h">COMPANY DETAILS — FOR REFERENCE</div>
            <div class="ld-details-toggle">▼ Expanded</div>
          </div>
          <div class="ld-details-grid">
            ${det.details.map(([k,v])=>`
              <div class="ld-detail">
                <div class="k">${esc(k)}</div>
                <div class="v">${esc(v)}</div>
              </div>`).join('')}
          </div>
        </div>
      </div>
    `;
  }

  /* ============================================================
     ACTIONS
     ============================================================ */
  function setMode(m){ S.mode=m; rerender(); toast('Mode: '+m); }
  function setFilter(f){ S.filter=f; rerender(); }
  function toggleHistory(){ S.historyExpanded = !S.historyExpanded; rerender(); }
  function dismissApproval(){ S.approvalShown=false; rerender(); }
  function approveAll(){
    S.pendingApprovals.forEach((a,i)=>{
      S.pending.unshift({
        id:'sa'+i, source:'silni',
        name:a.name, sector:a.sector, sectorIcon: a.sector==='Healthcare'?'🏥':a.sector==='Energy'?'⚡':'🏢',
        loc:a.loc, value:a.value, valueRaw:parseInt(String(a.value).replace(/[^\d]/g,''),10)||0,
        fit:a.fit, rep:'oliver'
      });
    });
    const n = S.pendingApprovals.length;
    S.pendingApprovals = [];
    S.approvalShown = false;
    rerender();
    toast(`${n} leads added to queue.`);
  }
  function completeOnboarding(){ S.onboardingDone=true; rerender(); toast('Setup complete. Welcome aboard.'); }
  function assign(id){
    const l = S.pending.find(x=>x.id===id);
    if(!l) return;
    const row = document.querySelector(`.lds-row[data-lid="${id}"]`);
    if(row){
      row.style.transition = 'opacity .3s, transform .3s';
      row.style.opacity = '0';
      row.style.transform = 'translateX(20px)';
    }
    setTimeout(()=>{
      S.pending = S.pending.filter(x=>x.id!==id);
      rerender();
      pushLeadToRep(l);
      toast(`Lead assigned to ${REP_NAME[l.rep]}.`);
    }, 280);
  }
  function assignFromDrawer(id){
    closeDrawer();
    setTimeout(()=>assign(id), 250);
  }

  /* Filter pending */
  function filterPending(){
    const f = S.filter;
    if(f==='all') return S.pending;
    if(f==='healthcare') return S.pending.filter(l=>l.sector==='Healthcare');
    if(f==='saas')       return S.pending.filter(l=>l.sector==='SaaS');
    if(f==='over100k')   return S.pending.filter(l=>l.valueRaw>=100);
    return S.pending;
  }

  function rerender(){
    if(window.MGR && window.MGR._internal && window.MGR._internal.M.tab === 'leads'){
      const body = document.getElementById('m-body');
      if(body) body.innerHTML = renderLeads();
    }
  }
  function toast(msg){ window.MGR && window.MGR.toast && window.MGR.toast(msg); }

  /* ============================================================
     REP-SIDE LEAD CARD (lands in rep's chat)
     ============================================================ */
  function pushLeadToRep(l){
    // Stash in a window-level queue so the rep view can pick it up.
    window.__leadAssignments = window.__leadAssignments || [];
    window.__leadAssignments.push({
      to:    l.rep,
      lead:  l,
      ts:    Date.now(),
    });
    window.dispatchEvent(new CustomEvent('silni:lead-assigned', { detail: l }));
  }
  function renderRepLeadCard(l){
    const fitColor = l.fit==='hot' ? '#DC2626' : l.fit==='warm' ? '#92400E' : '#475569';
    const fitText  = l.fit==='hot' ? 'Hot · Top 5%' : l.fit==='warm' ? 'Warm match' : 'Cool match';
    return `
      <div class="rep-lead-card">
        <div class="rlc-tag"><span class="rlc-tag-s">S</span>Matched to your profile</div>
        <div class="rlc-name">${esc(l.name)}</div>
        <div class="rlc-sub">${esc(l.sector)} · ${esc(l.loc)} · ${esc(l.value)} est.</div>
        <div class="rlc-meta">
          <div class="rlc-meta-it">
            <div class="rlc-meta-l">FIT</div>
            <div class="rlc-meta-v" style="color:${fitColor}">${fitText}</div>
          </div>
          <div class="rlc-meta-it">
            <div class="rlc-meta-l">DECISION-MAKER</div>
            <div class="rlc-meta-v">Dr. Sam Keller</div>
          </div>
        </div>
        <div class="rlc-why"><strong>Why this is yours:</strong> Similar to Anderson Clinic (won, 6 weeks). They raised $80M and issued a Class II RFP closing May 28.</div>
        <div class="rlc-actions">
          <button class="rlc-btn primary">Start discovery →</button>
          <button class="rlc-btn">View details</button>
        </div>
      </div>`;
  }

  /* ============================================================
     RULES (renders into existing Rules tab)
     ============================================================ */
  function renderLeadRules(){
    const repChip = (rep)=> `<span class="lr-chip rep"><span class="m-mini-av small ${REP_DOT[rep]}">${REP_INIT[rep]}</span>${REP_FULL[rep]}</span>`;
    const cond    = (txt)=> `<span class="lr-chip cond">${esc(txt)}</span>`;
    const kw      = (txt)=> `<span class="lr-kw">${esc(txt)}</span>`;
    const amber   = (txt)=> `<span class="lr-chip amber">${esc(txt)}</span>`;
    const arrow   = `<span class="lr-arrow">→</span>`;

    const rules = [
      {
        idx:'1', tone:'blue', stats:'<strong>47</strong> leads matched this month', active:true,
        body: `${kw('IF')} ${cond('Sector = Healthcare')} ${kw('AND')} ${cond('Location = US')} ${arrow} ${kw('ASSIGN TO')} ${repChip('oliver')}`
      },
      {
        idx:'2', tone:'gray', stats:'<strong>8</strong> leads matched this month', active:true,
        body: `${kw('IF')} ${cond('Deal size > $200K')} ${arrow} ${kw('ESCALATE TO MANAGER')} ${amber('Manual review')}`
      },
      {
        idx:'3', tone:'gray', stats:'<strong>31</strong> leads matched this month', active:true,
        body: `${kw('IF')} ${cond('Sector = Logistics')} ${kw('OR')} ${cond('Sector = Energy')} ${arrow} ${kw('ASSIGN TO')} ${repChip('kevin')}`
      },
      {
        idx:'4', tone:'gray', stats:'<strong>12</strong> times triggered this month', active:false,
        body: `${kw('IF')} ${cond('Rep capacity > 90%')} ${arrow} ${kw('SKIP + TRY NEXT RULE')}`
      },
    ];

    return `
      <div class="lr-section">
        <div class="lr-head">
          <div>
            <h3 class="lr-h">Lead distribution rules</h3>
            <div class="lr-sub">4 active rules · Silni evaluates top-to-bottom · First match assigns the lead</div>
          </div>
          <button class="lds-btn-primary" onclick="MGR_LEADS.toast('Rule builder opens here.')">+ New rule</button>
        </div>
        <div class="lr-list">
          ${rules.map(r=>`
            <div class="lr-row ${r.active?'':'off'}">
              <div class="lr-num ${r.tone}">${r.idx}</div>
              <div class="lr-body">${r.body}</div>
              <div class="lr-stats">${r.stats}</div>
              <div class="lr-controls">
                <button class="lr-toggle ${r.active?'on':''}" onclick="MGR_LEADS.toast('${r.active?'Rule paused':'Rule resumed'}.')"><span></span></button>
                <button class="lr-menu" onclick="MGR_LEADS.toast('Rule actions.')">⋯</button>
              </div>
            </div>`).join('')}
          <div class="lr-row fallback">
            <div class="lr-num gray">↓</div>
            <div class="lr-body">
              <span class="lr-kw">FALLBACK · IF NOTHING MATCHES</span>
              <span class="lr-arrow">→</span>
              <span class="lr-kw">ADD TO MANUAL QUEUE</span>
              <span class="lr-chip cond">manager assigns</span>
            </div>
            <div class="lr-stats"><strong>5</strong> leads this month</div>
            <div class="lr-controls"><span class="lr-default">DEFAULT</span></div>
          </div>
        </div>
      </div>
    `;
  }

  /* ============================================================
     DASHBOARD ALERT (injected after dashboard render)
     ============================================================ */
  function dashboardAlertHTML(){
    const c = counts();
    if(!c.pending) return '';
    const hot = S.pending.filter(l=>l.fit==='hot').length;
    return `
      <div class="lds-dash-alert" onclick="MGR.switchTab('leads')">
        <div class="lds-dash-alert-bolt">⚡</div>
        <div class="lds-dash-alert-text"><strong>${c.pending} new leads pending review</strong> · ${hot} of them are HOT</div>
        <div class="lds-dash-alert-arrow">→</div>
      </div>
    `;
  }

  /* ============================================================
     EXPORT
     ============================================================ */
  L.renderLeads     = renderLeads;
  L.renderLeadRules = renderLeadRules;
  L.renderRepLeadCard = renderRepLeadCard;
  L.dashboardAlertHTML = dashboardAlertHTML;
  L.openDrawer = openDrawer;
  L.closeDrawer = closeDrawer;
  L.assign = assign;
  L.assignFromDrawer = assignFromDrawer;
  L.setMode = setMode;
  L.setFilter = setFilter;
  L.toggleHistory = toggleHistory;
  L.dismissApproval = dismissApproval;
  L.approveAll = approveAll;
  L.completeOnboarding = completeOnboarding;
  L.toast = toast;
  L._state = S;
  window.MGR_LEADS = L;
})();
