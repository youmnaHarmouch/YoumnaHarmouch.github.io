/* ============================================================
   LEAD DETAIL DRAWER — Feature 2
   Opens when clicking a lead name. Coexists with the existing
   "⋯" Silni recommendation drawer.
   Exposes window.LD.
   ============================================================ */
(function(){
  'use strict';
  const $  = (s,r)=>(r||document).querySelector(s);
  const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));

  /* ---------- SEED DATA (3 demo leads) ---------- */
  const LEADS = {
    p1: { // Summit Heart — Hot, voice-added, fully enriched
      id:'p1',
      company:'Summit Heart Hospital Group',
      business:'Healthcare', country:'US', city:'Boston',
      employees:'~2,400', deal:'$250K', dealStrong:'$250K',
      source:'voice', sourceLabel:'Voice', sourceTypeLabel:'Conference / event',
      website:'summitheart.example', enriched:true, partial:false,
      temp:'hot',
      silniConf:'high',
      silniLabel:'HIGH CONFIDENCE',
      silniRead:`<strong>Hot lead</strong> — JCI accreditation deadline detected in October. Matches your US Healthcare ICP. Suggested rep: <strong>Oliver</strong> (closed 2 similar deals in last 90 days).`,
      recommendation:{
        title:'Prioritize this week. Assign to Oliver.',
        reasoning:'The funding signal + active RFP suggests budget is allocated and procurement is in motion. FDA Class II maps directly to your Q4 portfolio.',
        cycle:'Estimated cycle: <strong>8–12 weeks</strong>',
        precedent:{ label:'Similar past deal', text:'<strong>Anderson Clinic</strong> (won, 6 weeks, $45K) — also healthcare US, also Class II compliance. Oliver handled it with MEDDIC.' },
      },
      suggestedRep:{ name:'Oliver Kent', title:'Senior AE', avatarKey:'oliver', initials:'OK', reason:'Healthcare expert · 60% capacity · won Anderson with same compliance pattern' },
      signals:[
        { icon:'$',  iconClass:'money',  title:'$80M growth round raised',          detail:'Series C from a regional growth fund for capacity expansion',          source:'Regional tech news',     age:'12 days ago', url:'https://example.com/news/summit-heart-funding' },
        { icon:'👤', iconClass:'hiring', title:'Hiring procurement director',     detail:'Indicates vendor consolidation initiative ahead',         source:'LinkedIn',          age:'6 days ago',  url:'https://example.com/jobs/summit-heart-procurement' },
        { icon:'📋', iconClass:'rfp',    title:'RFP issued — cardiac monitoring', detail:'Class II equipment · closes May 28',                    source:'Tender portal',     age:'3 days ago',  url:'https://example.com/tenders/summit-heart-cardiac' },
      ],
      contacts:[
        { first:'Frances', last:'Marshall', title:'Dr.', role:'Chief Medical Officer', email:'f.marshall@summitheart.example', phone:'+966 10 000 0102', linkedin:'linkedin.com/in/example-f-marshall' },
        { first:'Karen', last:'Morris', title:'', role:'Procurement Director', email:'k.morris@summitheart.example', phone:'+966 10 000 0188', linkedin:'' },
        { first:'Sara', last:'Hughes', title:'', role:'Finance Director', email:'', phone:'', linkedin:'linkedin.com/in/example-sara-hughes' },
      ],
      notes:[
        { author:'Rachel', when:'Apr 21 · 4:12pm', text:'Met the CMO at MedExpo Chicago last week — very interested in CT scanner upgrade, mentioned JCI deadline pressure.' },
      ],
      activity:[
        { kind:'silni', text:'Lead <strong>added via voice</strong> by Rachel at MedExpo', when:'Apr 14 · 5:02pm' },
        { kind:'silni', text:'Silni <strong>enriched</strong> the lead from 3 web sources', when:'Apr 14 · 5:04pm' },
        { kind:'silni', text:'Marked <strong>Hot</strong> — JCI deadline signal detected', when:'Apr 14 · 5:04pm' },
        { kind:'silni', text:'ICP match: <strong>US Healthcare</strong> · Class II equipment', when:'Apr 14 · 5:05pm' },
        { kind:'silni', text:'Found RFP signal — <strong>CT scanner tender</strong> closing May 28', when:'Apr 15 · 9:12am' },
        { kind:'silni', text:'Cross-referenced with <strong>Anderson Clinic</strong> (won, similar pattern)', when:'Apr 15 · 9:14am' },
        { kind:'user',  text:'<strong>Rachel</strong> added a note', when:'Apr 21 · 4:12pm' },
        { kind:'silni', text:'Suggested rep: <strong>Oliver</strong> (closed 2 similar deals in last 90 days)', when:'Apr 21 · 4:15pm' },
      ],
    },
    p2: { // Mosaic — Warm, CSV-uploaded, enriched
      id:'p2',
      company:'Mosaic Holdings',
      business:'SaaS', country:'UK', city:'London',
      employees:'~350', deal:'$180K', dealStrong:'$180K',
      source:'csv', sourceLabel:'CSV', sourceTypeLabel:'CSV upload',
      website:'mosaic.example', enriched:true, partial:false,
      temp:'warm',
      silniConf:'med', silniLabel:'MEDIUM CONFIDENCE',
      silniRead:`<strong>Warm lead</strong> — interest signals from website visits but no urgency detected. Solid ICP match. Suggested: nurture with case study, follow up in 2 weeks.`,
      recommendation:{
        title:`Nurture this lead. Don't push yet.`,
        reasoning:`Strong ICP match but no urgency triggers. Pricing page visits suggest exploration, not active buying. Reaching out now risks a polite 'not ready' and burns the warm intro.`,
        cycle:'Estimated cycle: <strong>3–4 months</strong>',
        precedent:{ label:'Similar past deal', text:'<strong>Dunes Holdings</strong> (won, 14 weeks, $120K) — Sara nurtured for 8 weeks before first call, used case study + ROI calculator. Patient close.' },
      },
      suggestedRep:{ name:'Sara Mitchell', title:'AE — Patient closer', avatarKey:'sara', initials:'SM', reason:'Best win rate on nurture-style deals (4-month avg cycle) · 75% capacity' },
      signals:[
        { icon:'👁', iconClass:'tech', title:'Visited pricing page 4x',         detail:'Same user, 2 sessions, no demo request',           source:'Website analytics', age:'8 days ago',  url:'#' },
        { icon:'📝', iconClass:'news', title:'Posted “scaling ops” blog',      detail:'CTO published on bottleneck patterns Silni solves', source:'Company blog',      age:'15 days ago', url:'#' },
      ],
      contacts:[
        { first:'Lucas', last:'Hale', title:'', role:'CTO', email:'lucas.h@mosaic.example', phone:'+971 4 000 7733', linkedin:'linkedin.com/in/example-lucas-hale' },
        { first:'Laura', last:'Kerr', title:'', role:'Head of Operations', email:'l.khoury@mosaic.example', phone:'', linkedin:'' },
      ],
      notes:[],
      activity:[
        { kind:'system', text:'Lead <strong>imported from CSV</strong> by Rachel', when:'Apr 16 · 9:30am' },
        { kind:'silni',  text:'Silni <strong>enriched</strong> the lead from 2 web sources', when:'Apr 16 · 9:32am' },
        { kind:'silni',  text:'ICP match: <strong>UK SaaS</strong> · mid-market', when:'Apr 16 · 9:33am' },
      ],
    },
    p5: { // Cedar — Cool, form-added, partial enrichment
      id:'p5',
      company:'Cedar Hospitality Group',
      business:'Hospitality', country:'France', city:'Paris',
      employees:'', deal:'$85K', dealStrong:'$85K',
      source:'form', sourceLabel:'Form', sourceTypeLabel:'Manually added',
      website:'', enriched:false, partial:true,
      temp:'cool',
      silniConf:'low', silniLabel:'LOW CONFIDENCE',
      silniRead:`<strong>Cool lead</strong> — limited public info available. No urgency signals. May be too small for your current ICP — consider a quick discovery call before investing.`,
      recommendation:{
        title:'Qualify before assigning a rep.',
        reasoning:'Not enough signals to recommend a rep yet. Small operation, no urgency triggers, Paris market has 30% lower close rates in your data. A 15-min discovery call costs less than a full assignment that goes cold.',
        cycle:'Cycle unclear — qualify first',
        precedent:null,
      },
      suggestedRep:null,
      signals:[
        { icon:'💬', iconClass:'news', title:'Cold LinkedIn outreach', detail:"Owner replied to your message — interested but didn't qualify", source:'LinkedIn', age:'5 days ago', url:'#' },
      ],
      contacts:[
        { first:'Tony', last:'Brooks', title:'', role:'Owner', email:'tony@cedarhospitality.example', phone:'', linkedin:'' },
      ],
      notes:[
        { author:'Rachel', when:'Apr 18 · 11:05am', text:'Manually added after a friend introduced. Small group, 2 boutique hotels. Worth a 15-min discovery.' },
      ],
      activity:[
        { kind:'user',   text:'<strong>Rachel</strong> added the lead via form', when:'Apr 18 · 10:58am' },
        { kind:'silni',  text:'Silni attempted enrichment — <strong>partial data</strong> only', when:'Apr 18 · 11:00am' },
        { kind:'user',   text:'<strong>Rachel</strong> added a note', when:'Apr 18 · 11:05am' },
        { kind:'silni',  text:'Flagged for review — below typical deal threshold', when:'Apr 18 · 11:06am' },
      ],
    },
  };

  /* Build default lead detail from existing pending row if no seed */
  function fallback(id){
    const row = (window.MGR_LEADS && window.MGR_LEADS._state && window.MGR_LEADS._state.pending || []).find(l=>l.id===id);
    if(!row) return null;
    const [country, city] = (row.loc||'').split(' · ');
    return {
      id, company:row.name,
      business:row.sector, country:country||'', city:city||'',
      employees:'', deal:row.value, dealStrong:row.value,
      source:row.source==='manual'?'form':row.source, sourceLabel:row.source||'—', sourceTypeLabel:row.source||'—',
      website:'', enriched: row.source!=='manual', partial: row.source==='manual',
      temp: row.fit,
      silniConf:'med', silniLabel:'MEDIUM CONFIDENCE',
      silniRead:`<strong>${row.fit[0].toUpperCase()+row.fit.slice(1)} match</strong> — pattern aligns with your ICP. Suggested rep: <strong>${({oliver:'Oliver',sara:'Sara',kevin:'Kevin'})[row.rep]||'—'}</strong>.`,
      recommendation:{
        title: row.fit==='hot'?'Prioritize this week.':row.fit==='warm'?'Worth a discovery call.':'Qualify before pushing.',
        reasoning:'Pattern aligns with your past wins. Review the signals and decide whether to engage now or nurture.',
        cycle: row.fit==='hot'?'Estimated cycle: <strong>8–12 weeks</strong>':row.fit==='warm'?'Estimated cycle: <strong>3–4 months</strong>':'Cycle unclear — qualify first',
        precedent:null,
      },
      suggestedRep: row.rep ? {
        name: ({oliver:'Oliver Kent',sara:'Sara Mitchell',kevin:'Kevin Hayes'})[row.rep],
        title:'Account Executive', avatarKey:row.rep,
        initials:({oliver:'OK',sara:'SM',kevin:'KH'})[row.rep],
        reason:'Best fit by sector and capacity',
      } : null,
      signals:[],
      contacts:[], notes:[],
      activity:[ { kind:'silni', text:`Lead <strong>added via ${row.source}</strong>`, when:'Recently' } ],
    };
  }

  /* ---------- STATE ---------- */
  const S = {
    open:false,
    leadId:null,
    activityCollapsed:false,
    signalsCollapsed:true,
  };
  // Cache active lead data so temp/notes mutations persist within session
  const cache = {};
  function getLead(id){
    if(cache[id]) return cache[id];
    const seed = LEADS[id] || fallback(id);
    if(!seed) return null;
    cache[id] = JSON.parse(JSON.stringify(seed));
    return cache[id];
  }

  /* ---------- MOUNT / OPEN / CLOSE ---------- */
  function mount(){
    if($('#ldd-drawer')) return;
    const bd = document.createElement('div'); bd.id='ldd-backdrop'; bd.className='ldd-backdrop';
    bd.addEventListener('click', close);
    const dr = document.createElement('div'); dr.id='ldd-drawer'; dr.className='ldd-drawer';
    document.body.appendChild(bd);
    document.body.appendChild(dr);
  }
  function open(id){
    mount();
    if(!getLead(id)) return;
    S.open=true; S.leadId=id;
    render();
    requestAnimationFrame(()=>{
      $('#ldd-backdrop').classList.add('open');
      $('#ldd-drawer').classList.add('open');
    });
  }
  function close(){
    S.open=false;
    const bd = $('#ldd-backdrop'), dr = $('#ldd-drawer');
    if(bd) bd.classList.remove('open');
    if(dr) dr.classList.remove('open');
  }

  /* ---------- RENDER ---------- */
  function tempColors(t){
    return ({
      hot:  { bg:'#FEE2E2', fg:'#B91C1C', dot:'#DC2626', label:'HOT' },
      warm: { bg:'#FEF3C7', fg:'#B45309', dot:'#F59E0B', label:'WARM' },
      cool: { bg:'#DBEAFE', fg:'#1E40AF', dot:'#3B82F6', label:'COOL' },
    })[t] || { bg:'#F1F5F9', fg:'#475569', dot:'#94A3B8', label:String(t||'').toUpperCase() };
  }
  function sourceColors(s){
    return ({
      voice:{ bg:'#EDE9FE', fg:'#6D28D9' },
      text: { bg:'#EBF7FE', fg:'#1580B8' },
      form: { bg:'#DCFCE7', fg:'#15803D' },
      photo:{ bg:'#FFE4D6', fg:'#C2410C' },
      csv:  { bg:'#F1F5F9', fg:'#475569' },
      silni:{ bg:'#EBF7FE', fg:'#1580B8' },
      crm:  { bg:'#F1F5F9', fg:'#475569' },
      manual:{bg:'#DCFCE7', fg:'#15803D' },
    })[s] || { bg:'#F1F5F9', fg:'#475569' };
  }

  function render(){
    const dr = $('#ldd-drawer');
    const L = getLead(S.leadId);
    if(!dr || !L) return;
    const t = tempColors(L.temp);
    const sc = sourceColors(L.source);
    dr.innerHTML = `
      <div class="ldd-head">
        <div class="ldd-head-l">
          <div class="ldd-tags">
            <span class="ldd-temp" style="background:${t.bg};color:${t.fg}"><span class="ldd-temp-dot" style="background:${t.dot}"></span>${t.label}</span>
            <span class="ldd-tag-src" style="background:${sc.bg};color:${sc.fg}">${esc(L.sourceLabel)}</span>
            <span class="ldd-tag-enriched">${L.partial?'Partial enrichment':'Enriched'}</span>
          </div>
          <h2 class="ldd-company">${esc(L.company)}</h2>
          <div class="ldd-subline">${esc(L.business||'—')} · ${esc(L.city?L.country+' · '+L.city:L.country||'—')} · <strong>${esc(L.dealStrong||L.deal||'—')}</strong> est. deal</div>
        </div>
        <div class="ldd-head-r">
          <button class="ldd-edit-btn" onclick="LD.edit()">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>
            Edit lead
          </button>
          <button class="ldd-close" onclick="LD.close()" aria-label="Close">✕</button>
        </div>
      </div>

      <div class="ldd-actions-bar">
        <button class="ldd-action-primary" onclick="LD.assignToRep()">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
          Assign to rep
        </button>
        <div class="ldd-temp-toggle">
          ${['hot','warm','cool'].map(t=>{
            const c = tempColors(t);
            return `<button class="ldd-temp-opt ${L.temp===t?'active':''}" style="${L.temp===t?`color:${c.fg}`:''}" onclick="LD.setTemp('${t}')">
              <span class="ldd-temp-dot" style="background:${c.dot}"></span>${t[0].toUpperCase()+t.slice(1)}
            </button>`;
          }).join('')}
        </div>
        <button class="ldd-action-more" onclick="LD.more()">⋯</button>
      </div>

      <div class="ldd-body">
        ${renderRecommendation(L)}
        ${renderSignalsCard(L)}
        ${renderCompanyCard(L)}
        ${renderContactsCard(L)}
        ${renderNotesCard(L)}
        ${renderActivityCard(L)}
      </div>
    `;
  }

  /* ---------- SILNI'S RECOMMENDATION CARD ---------- */
  function renderRecommendation(L){
    const rec = L.recommendation;
    if(!rec) return '';
    const sigCount = (L.signals||[]).length;
    const r = L.suggestedRep;
    return `
      <div class="ldd-recommendation">
        <div class="ldd-rec-body">
          <div class="ldd-rec-header">
            <div class="ldd-rec-avatar">S</div>
            <div>
              <div class="ldd-rec-eyebrow">Silni's recommendation</div>
              <div class="ldd-rec-title">${esc(rec.title)}</div>
            </div>
          </div>
          <div class="ldd-rec-reasoning">${rec.reasoning||''}</div>
          ${rec.cycle?`<div class="ldd-rec-meta">${rec.cycle}</div>`:''}
          ${rec.precedent?`
            <div class="ldd-rec-precedent">
              <div class="ldd-rec-precedent-label">${esc(rec.precedent.label)}</div>
              <em>${rec.precedent.text}</em>
            </div>`:''}
          ${sigCount>0?`
            <div class="ldd-rec-signals-link" onclick="LD.expandSignals()">
              Based on <span>${sigCount}</span> recent signal${sigCount===1?'':'s'} · view
            </div>`:''}
        </div>
        ${r?`
          <div class="ldd-rep-section">
            <div class="ldd-rep-label">Suggested rep</div>
            <div class="ldd-rep-row">
              <div class="ldd-rep-avatar ${esc(r.avatarKey)}">${esc(r.initials)}</div>
              <div class="ldd-rep-info">
                <div class="ldd-rep-name">${esc(r.name)} — ${esc(r.title)}</div>
                <div class="ldd-rep-meta">${esc(r.reason)}</div>
              </div>
              <div class="ldd-rep-actions">
                <button class="ldd-rep-change-btn" onclick="LD.changeRep()">Change rep</button>
                <button class="ldd-rep-assign-btn" onclick="LD.assignRep()">Assign to ${esc(r.name.split(' ')[0])} →</button>
              </div>
            </div>
          </div>`:''}
      </div>`;
  }

  /* ---------- RECENT SIGNALS (collapsible) ---------- */
  function renderSignalsCard(L){
    const sigs = L.signals || [];
    const collapsed = S.signalsCollapsed;
    return `
      <div class="ldd-card" id="ldd-signals-card">
        <div class="ldd-card-head collapsible ${collapsed?'collapsed':''}" onclick="LD.toggleSignals()">
          <div class="ldd-card-h-title">Recent signals — proof points</div>
          <span class="ldd-count">${sigs.length}</span>
          <span class="ldd-chev">▼</span>
        </div>
        ${collapsed?'':`
          <div class="ldd-card-body">
            ${sigs.length===0
              ? `<div style="grid-column:1/-1;text-align:center;padding:14px;color:var(--muted);font-size:12px;font-style:italic">No signals detected yet for this lead.</div>`
              : `<div class="ldd-signals-grid">
                  ${sigs.map(s=>`
                    <div class="ldd-signal-card" onclick="LD.openSignal('${esc(s.url||'#')}','${esc(s.source)}')">
                      <div class="ldd-signal-external">↗</div>
                      <div class="ldd-signal-icon ${esc(s.iconClass)}">${s.icon}</div>
                      <div class="ldd-signal-title">${esc(s.title)}</div>
                      <div class="ldd-signal-detail">${esc(s.detail)}</div>
                      <div class="ldd-signal-source">${esc(s.age)}<span class="sep">·</span>${esc(s.source)}</div>
                    </div>`).join('')}
                </div>`}
          </div>`}
      </div>`;
  }

  function renderCompanyCard(L){
    const rows = [
      ['Business type', L.business],
      ['Country', L.country],
      ['City', L.city],
      ['Employees', L.employees],
      ['Website', L.website ? `<a href="https://${L.website}" target="_blank" rel="noopener">${L.website}</a>` : ''],
      ['Est. deal size', L.deal],
      ['Source', L.sourceTypeLabel],
    ];
    return `
      <div class="ldd-card">
        <div class="ldd-card-head"><div class="ldd-card-h-title">Company info</div></div>
        <div class="ldd-card-body">
          ${rows.map(([k,v])=>{
            const empty = !v;
            const enrichedTag = !empty && L.enriched && (k==='Employees'||k==='Website'||k==='Business type') ? '<span class="ldd-enriched-tag">Enriched</span>' : '';
            const placeholder = (k==='Employees'||k==='Website')?"Silni hasn’t found this yet":"Not specified";
            return `
              <div class="ldd-info-row">
                <div class="ldd-info-k">${esc(k)}</div>
                <div class="ldd-info-v ${empty?'empty':''}">${empty?placeholder:v}${enrichedTag}</div>
              </div>`;
          }).join('')}
        </div>
      </div>`;
  }

  function renderContactsCard(L){
    const cs = L.contacts || [];
    return `
      <div class="ldd-card">
        <div class="ldd-card-head">
          <div class="ldd-card-h-title">Decision-makers</div>
          <span class="ldd-count">${cs.length}</span>
        </div>
        <div class="ldd-card-body">
          ${cs.length===0 ? `<div class="ldd-empty-row">No contacts yet — Silni is still searching.</div>` : cs.map((c,i)=>{
            const name = ((c.title?c.title+' ':'')+(c.first||'')+' '+(c.last||'')).trim();
            const ini = ((c.first||'')[0]||'')+((c.last||'')[0]||'');
            return `
              <div class="ldd-contact">
                <div class="ldd-contact-av">${esc(ini.toUpperCase()||'?')}</div>
                <div class="ldd-contact-body">
                  <div class="ldd-contact-name-row">
                    <div class="ldd-contact-name">${esc(name||'—')}</div>
                    ${i===0?'<span class="ldd-primary-pill">Primary</span>':''}
                  </div>
                  <div class="ldd-contact-role">${esc(c.role||'—')}</div>
                  <div class="ldd-channels">
                    ${channelRow('✉', 'mailto:'+c.email, c.email, 'email')}
                    ${channelRow('☎', 'tel:'+c.phone, c.phone, 'phone')}
                    ${channelRow('in', c.linkedin?('https://'+c.linkedin):'', c.linkedin, 'LinkedIn')}
                  </div>
                </div>
              </div>`;
          }).join('')}
        </div>
      </div>`;
  }
  function channelRow(icon, href, val, kind){
    if(val){
      return `<div class="ldd-ch"><span class="ldd-ch-ic">${icon}</span><a href="${esc(href)}">${esc(val)}</a></div>`;
    }
    return `<div class="ldd-ch empty"><span class="ldd-ch-ic">${icon}</span><em>No ${kind} on file</em></div>`;
  }

  function renderNotesCard(L){
    const ns = L.notes || [];
    return `
      <div class="ldd-card">
        <div class="ldd-card-head">
          <div class="ldd-card-h-title">Notes</div>
          ${ns.length?`<span class="ldd-count">${ns.length}</span>`:''}
        </div>
        <div class="ldd-card-body">
          ${ns.map(n=>`
            <div class="ldd-note">
              <div class="ldd-note-h">${esc(n.author)} · ${esc(n.when)}</div>
              <div class="ldd-note-t">${esc(n.text)}</div>
            </div>`).join('')}
          <button class="ldd-add-note" onclick="LD.addNote()">+ Add a note</button>
        </div>
      </div>`;
  }

  function renderActivityCard(L){
    const evs = L.activity || [];
    const collapsed = S.activityCollapsed;
    return `
      <div class="ldd-card">
        <div class="ldd-card-head collapsible ${collapsed?'collapsed':''}" onclick="LD.toggleActivity()">
          <div class="ldd-card-h-title">Activity timeline</div>
          <span class="ldd-count">${evs.length}</span>
          <span class="ldd-chev">▼</span>
        </div>
        ${collapsed?'':`
          <div class="ldd-card-body">
            <div class="ldd-timeline">
              ${[...evs].reverse().map(e=>`
                <div class="ldd-event">
                  <div class="ldd-event-dot ${e.kind}"></div>
                  <div class="ldd-event-body">
                    <div class="ldd-event-t">${e.text}</div>
                    <div class="ldd-event-w">${esc(e.when)}</div>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        `}
      </div>`;
  }

  /* ---------- ACTIONS ---------- */
  function setTemp(t){
    const L = getLead(S.leadId); if(!L) return;
    L.temp = t;
    // also reflect in MGR_LEADS state if matching
    const row = (window.MGR_LEADS && window.MGR_LEADS._state && window.MGR_LEADS._state.pending || []).find(l=>l.id===S.leadId);
    if(row){ row.fit = t; }
    render();
    toast(`Marked ${L.company} as ${t}.`);
  }
  function toggleActivity(){ S.activityCollapsed = !S.activityCollapsed; render(); }
  function toggleSignals(){ S.signalsCollapsed = !S.signalsCollapsed; render(); }
  function expandSignals(){
    if(S.signalsCollapsed){
      S.signalsCollapsed = false;
      render();
    }
    // scroll to the signals card
    setTimeout(()=>{
      const body = $('.ldd-body');
      const target = $('#ldd-signals-card');
      if(body && target){
        body.scrollTo({ top: target.offsetTop - 12, behavior: 'smooth' });
      }
    }, 60);
  }
  function openSignal(url, source){
    toast(`Opening signal source: <strong>${esc(source)}</strong>`);
    // Production: if(url && url !== '#') window.open(url,'_blank');
  }
  function assignRep(){
    const L = getLead(S.leadId);
    const r = L && L.suggestedRep;
    if(r) toast(`Assigned to <strong>${esc(r.name)}</strong>`);
  }
  function changeRep(){ toast('Change rep — opens rep picker'); }
  function edit(){ toast('Edit lead — would unlock fields for inline editing'); }
  function assignToRep(){ toast('Assign flow — opens rep picker'); }
  function more(){ toast('More: Archive, Reject, Duplicate, Export'); }
  function addNote(){ toast('Add note — opens text field'); }

  function toast(msg){
    if(window.MGR && window.MGR.toast) return window.MGR.toast(msg);
    if(window.MGR_LEADS && window.MGR_LEADS.toast) return window.MGR_LEADS.toast(msg);
  }

  /* ---------- DELEGATED CLICK on lead names ---------- */
  /* Works regardless of when MGR_LEADS re-renders the pending list. */
  document.addEventListener('click', e=>{
    const name = e.target.closest && e.target.closest('.lds-row-name');
    if(!name) return;
    const row = name.closest('.lds-row[data-lid]');
    if(!row) return;
    const lid = row.dataset.lid;
    if(!lid) return;
    e.stopPropagation();
    open(lid);
  });

  /* Escape key */
  document.addEventListener('keydown', e=>{
    if(e.key==='Escape' && S.open){ close(); }
  });

  window.LD = { open, close, setTemp, toggleActivity, toggleSignals, expandSignals, openSignal, assignRep, changeRep, edit, assignToRep, more, addNote, _state:S, _leads:LEADS };
})();
