/* ========== SILNI MANAGER VIEW ========== */
(function(){
  // Pluralization helpers
  function pluralize(count, singular, plural){
    return count === 1 ? `${count} ${singular}` : `${count} ${plural || singular + 's'}`;
  }
  function pluralizeVerb(count, singular, plural){
    return count === 1 ? singular : plural;
  }
  // Inline SVG icons (16x16) for activity feed
  const FEED_ICONS = {
    outbound:  '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13L13 3"/><path d="M5 3h8v8"/></svg>',
    check:     '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5l3.5 3.5L13 5"/></svg>',
    doc:       '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 2h6l3 3v9H4z"/><path d="M10 2v3h3M6 8h5M6 11h4"/></svg>',
    warn:      '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2L14 13H2z"/><path d="M8 6.5v3M8 11.5v.5"/></svg>',
    phone:     '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4c0 5 4 9 9 9l1.5-2-3-1.2L9 11C7 10 6 9 5 7l1.2-1.5L5 2.5z"/></svg>',
    chat:      '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 4.5h11v6.5h-7L4 13.5v-2.5H2.5z"/></svg>',
    radar:     '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="6"/><circle cx="8" cy="8" r="3"/><circle cx="8" cy="8" r="1" fill="currentColor"/></svg>',
    chart:     '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13V7M7 13V4M11 13V9"/></svg>',
    handshake: '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 7l3-3 3 1 2-1 2 1 2 3-2 2-2-2M5 9l2 2 2-1"/></svg>',
    star:      '<svg viewBox="0 0 16 16" width="12" height="12" fill="currentColor"><path d="M8 1.5l2 4.3 4.7.5-3.5 3.2 1 4.6L8 11.7 3.8 14.1l1-4.6L1.3 6.3l4.7-.5z"/></svg>',
  };
  const M = {
    tab: 'dashboard',
    notes: [], // {to, body, ts, dealId, fromDeal}
    chatLog: [],
    dealFilter: { stage: 'all', rep: 'all', risk: 'all' },
    currentDeal: null,
  };

  const REPS = {
    oliver:  { id:'oliver',  init:'OK', name:'Oliver Kent',      role:'Senior AE',         status:'on-track',  pip:'$585K', deals:4, won:'$45K',  comp:88, fr:100, brief:95, dot:'green' },
    sara:  { id:'sara',  init:'SM', name:'Sara Mitchell', role:'Account Executive', status:'at-risk',   pip:'$240K', deals:3, won:'$0',    comp:72, fr:78,  brief:65, dot:'amber' },
    kevin:{ id:'kevin',init:'KH', name:'Kevin Hayes',   role:'Senior AE',         status:'exceeding', pip:'$890K', deals:4, won:'$120K', comp:95, fr:98,  brief:100,dot:'blue'  },
  };
  const STATUS_LABEL = { 'on-track':'On track', 'at-risk':'At risk', 'exceeding':'Exceeding', 'urgent':'Urgent' };

  const DEALS = [
    { id:'kf',  name:'Kingsley Family Hospital',     owner:'oliver',   stage:'proposal',     val:'$280K', risk:'medium',  approach:'Multi-stakeholder',  last:'Today 3:10pm',  lastDays:0, next:'Wait for formal RFP', timeStage:'9d' },
    { id:'rs',  name:'Ridgeview Surgical',        owner:'oliver',   stage:'qualification',val:'$180K', risk:'medium',  approach:'Insight-led',        last:'Mon 11:32am',   lastDays:2, next:'Follow up with FD', timeStage:'12d' },
    { id:'an',  name:'Anderson Clinic',           owner:'oliver',   stage:'won',          val:'$45K',  risk:'won',     approach:'Quick close',        last:'Today 2:47pm',  lastDays:0, next:'Onboarding kickoff', timeStage:'closed' },
    { id:'ar',  name:'Archer Logistics',      owner:'oliver',   stage:'discovery',    val:'$80K',  risk:'hot',     approach:'Insight-led',        last:'Tue 9:08am',    lastDays:1, next:'Wait for reply', timeStage:'1d' },
    { id:'arm', name:'Alderwood Medical',        owner:'sara',   stage:'proposal',     val:'$120K', risk:'at-risk', approach:'Relationship-first', last:'5 days ago',    lastDays:5, next:'Re-engage CMO', timeStage:'21d' },
    { id:'jhc', name:'Boston Health Network',    owner:'sara',   stage:'discovery',    val:'$60K',  risk:'medium',  approach:'Multi-stakeholder',  last:'2 days ago',    lastDays:2, next:'Schedule discovery', timeStage:'8d' },
    { id:'sgg', name:'Summit Heart Group',       owner:'kevin', stage:'closing',      val:'$420K', risk:'closing', approach:'Multi-stakeholder',  last:'Today 8:15am',  lastDays:0, next:'Final pricing review', timeStage:'4d' },
    { id:'mer', name:'Marlow Health',            owner:'kevin', stage:'proposal',     val:'$310K', risk:'low',     approach:'Insight-led',        last:'Yesterday',     lastDays:1, next:'Stakeholder mapping', timeStage:'7d' },
    { id:'hxh', name:'Helix Health',             owner:'kevin', stage:'discovery',    val:'$95K',  risk:'medium',  approach:'Insight-led',        last:'3 days ago',    lastDays:3, next:'Re-confirm timeline', timeStage:'5d' },
    { id:'dah', name:'Dr. Simon Hale Group', owner:'kevin', stage:'cold',         val:'$65K',  risk:'low',     approach:'Quick close',        last:'Yesterday',     lastDays:1, next:'Initial outreach', timeStage:'1d' },

    /* --- Cold (additions) --- */
    { id:'tbl', name:'Tahoe Logistics',           owner:'kevin', stage:'cold',         val:'$95K',  risk:'low',     approach:'Insight-led',        last:'2 days ago',    lastDays:2, next:'Send intro deck',         timeStage:'3d' },
    { id:'cwc', name:'Brookline Wellness Clinic',     owner:'sara',   stage:'cold',         val:'$55K',  risk:'low',     approach:'Quick close',        last:'4 days ago',    lastDays:4, next:'Trigger outbound sequence',timeStage:'4d' },

    /* --- Discovery (additions) --- */
    { id:'neo', name:'North Valley Healthcare',           owner:'oliver',   stage:'discovery',    val:'$320K', risk:'hot',     approach:'Multi-stakeholder',  last:'Today 9:02am',  lastDays:0, next:'Deep-discovery call Thu', timeStage:'3d' },
    { id:'tbr', name:'Breeze District Cooling',           owner:'kevin', stage:'discovery',    val:'$200K', risk:'medium',  approach:'Insight-led',        last:'Yesterday',     lastDays:1, next:'Map procurement chain',    timeStage:'6d' },

    /* --- Qualification (additions) --- */
    { id:'stc', name:'Spark Telecom Group',       owner:'sara',   stage:'qualification',val:'$150K', risk:'medium',  approach:'Insight-led',        last:'3 days ago',    lastDays:3, next:'Confirm budget owner',     timeStage:'9d' },
    { id:'adg', name:'Pioneer Digital Subsidiary', owner:'kevin', stage:'qualification',val:'$500K', risk:'hot',     approach:'Multi-stakeholder',  last:'Today 11:02am', lastDays:0, next:'Stakeholder workshop',     timeStage:'7d' },
    { id:'gph', name:'Greenfield Pharma Holdings',      owner:'oliver',   stage:'qualification',val:'$140K', risk:'low',     approach:'Relationship-first', last:'Yesterday',     lastDays:1, next:'Send compliance briefing', timeStage:'5d' },

    /* --- Proposal (additions) --- */
    { id:'mrh', name:'MediCore Chicago',         owner:'oliver',   stage:'proposal',     val:'$210K', risk:'low',     approach:'Insight-led',        last:'2 days ago',    lastDays:2, next:'Revise pricing tier',      timeStage:'11d' },
    { id:'ems', name:'Granite Forge Steel',            owner:'kevin', stage:'proposal',     val:'$260K', risk:'medium',  approach:'Multi-stakeholder',  last:'4 days ago',    lastDays:4, next:'Re-engage procurement',    timeStage:'15d' },

    /* --- Closing (additions) --- */
    { id:'shc', name:'State Health Council',      owner:'oliver',   stage:'closing',      val:'$190K', risk:'closing', approach:'Multi-stakeholder',  last:'Today 7:48am',  lastDays:0, next:'Counter-sign tomorrow',    timeStage:'2d' },
    { id:'tas', name:'Ridgeline Industries',         owner:'kevin', stage:'closing',      val:'$340K', risk:'closing', approach:'Insight-led',        last:'Yesterday',     lastDays:1, next:'Legal redline review',     timeStage:'5d' },

    /* --- Won (additions) --- */
    { id:'kamc',name:'Northgate Medical City',owner:'oliver',  stage:'won',          val:'$135K', risk:'won',     approach:'Multi-stakeholder',  last:'Mon 4:12pm',    lastDays:1, next:'Onboarding kickoff',       timeStage:'closed' },
    { id:'pnd', name:'PetroNova Drilling',        owner:'kevin', stage:'won',          val:'$220K', risk:'won',     approach:'Insight-led',        last:'Fri 11:30am',   lastDays:4, next:'Implementation kickoff',   timeStage:'closed' },
  ];

  const STAGES = ['cold','discovery','qualification','proposal','closing','won','lost'];
  const STAGE_LABEL = { cold:'Cold Outreach', discovery:'Discovery', qualification:'Qualification', proposal:'Proposal', closing:'Closing', won:'Won', lost:'Lost' };

  /* ========== ROOT MOUNT ========== */
  function mount(){
    const root = document.getElementById('manager-root');
    if(!root || root.dataset.mounted) return;
    root.dataset.mounted = '1';
    root.innerHTML = `
      <div class="m-shell">
        <div class="m-topbar">
          <div>
            <div class="m-h1">Manager Dashboard</div>
            <div class="m-sub">Wednesday · Apr 23</div>
          </div>
          <div class="m-rachel"><div class="m-av rachel">RS</div><div><div class="m-rn">Rachel Stone</div><div class="m-rs">Sales Manager</div></div></div>
        </div>
        <div class="m-tabs">
          ${(()=>{
            // Everyday views stay visible; deeper analysis sits under "More" so a first visit isn't overwhelming
            const main = ['dashboard','pipeline','leads','team','asksilni'];
            const more = ['forecast','insights','reports','rules'];
            const labels = {dashboard:'Dashboard',pipeline:'Pipeline',leads:'Leads',team:'Team',forecast:'Forecast',insights:'Insights',rules:'Rules',reports:'Reports',asksilni:'Ask Silni'};
            const tab = t => `<button class="m-tab ${t===M.tab?'active':''}" data-mtab="${t}" onclick="MGR.switchTab('${t}');this.closest('.m-more')&&this.closest('.m-more').classList.remove('open')">${labels[t]}</button>`;
            const inMore = more.includes(M.tab);
            return main.map(tab).join('') + `<span class="m-tab-sep"></span><div class="m-more"><button type="button" class="m-tab m-more-btn ${inMore?'active':''}" aria-haspopup="true" onclick="event.stopPropagation();this.parentNode.classList.toggle('open')">${inMore?labels[M.tab]:'More'} <span aria-hidden="true">▾</span></button><div class="m-more-menu" role="menu">${more.map(tab).join('')}</div></div>`;
          })()}
        </div>
        <div class="m-body" id="m-body"></div>
      </div>
      <div class="m-drawer-overlay" id="m-drawer-overlay" onclick="MGR.closeAnyDrawer && MGR.closeAnyDrawer()"></div>
      <div class="m-drawer" id="m-drawer"></div>
      <div class="m-toast" id="m-toast"></div>
    `;
    renderTab();
  }

  function switchTab(t){
    M.tab = t;
    document.querySelectorAll('.m-tab').forEach(b=>b.classList.toggle('active', b.dataset.mtab===t));
    const mb = document.querySelector('.m-more-btn');
    if (mb) { const inMenu = !!document.querySelector('.m-more-menu [data-mtab="'+t+'"]'); mb.classList.toggle('active', inMenu); mb.firstChild.textContent = (inMenu ? document.querySelector('.m-more-menu [data-mtab="'+t+'"]').textContent : 'More') + ' '; }
    renderTab();
  }

  function renderTab(){
    const body = document.getElementById('m-body');
    if(!body) return;
    const ext = (window.MGR_EXT && window.MGR_EXT.renderers) || {};
    body.innerHTML = ({
      dashboard: renderDashboard,
      pipeline:  renderPipeline,
      leads:     (window.MGR_LEADS && window.MGR_LEADS.renderLeads) || (()=>'<div class="m-empty">Leads loading…</div>'),
      team:      renderTeam,
      reports:   renderReports,
      asksilni:  renderAskSilni,
      forecast:  ext.forecast  || (()=>'<div class="m-empty">Forecast loading…</div>'),
      insights:  ext.insights  || (()=>'<div class="m-empty">Insights loading…</div>'),
      rules:     ()=>{
        const leadRules = window.MGR_LEADS && window.MGR_LEADS.renderLeadRules ? window.MGR_LEADS.renderLeadRules() : '';
        const existing  = ext.rules ? ext.rules() : '';
        return leadRules + existing;
      },
    }[M.tab] || (()=>''))();
    if(M.tab==='asksilni') hydrateAskSilni();
    if(M.tab==='dashboard'){
      // bind funnel segment clicks
      document.querySelectorAll('.vfunnel-seg, .vfunnel-legend .leg').forEach(g=>{
        g.addEventListener('click', ()=> filterStage(g.dataset.stage));
      });
    }
    if(window.MGR_EXT && window.MGR_EXT.afterRender) window.MGR_EXT.afterRender(M.tab);
  }

  /* ========== DASHBOARD ========== */
  function renderDashboard(){
    const atRisk = DEALS.filter(d=>d.risk==='at-risk' || (d.lastDays>=5 && d.stage!=='won' && d.stage!=='lost'));
    return `
      <div class="m-greeting">
        <div>
          <div class="m-greet-h1">Good morning, Rachel</div>
          <div class="m-sub">Wednesday · Apr 23</div>
        </div>
      </div>

      <div class="silni-voice">
        <div class="silni-mark">S</div>
        <p class="voice-line">"3 deals need your attention this morning. Kevin is over capacity — consider redistributing. Sara hasn't logged activity on Alderwood in 5 days."</p>
      </div>

      ${(()=>{
        const activeList   = DEALS.filter(d=>d.stage!=='won' && d.stage!=='lost');
        const activeDeals  = activeList.length;
        const activePipK   = activeList.reduce((a,d)=> a + parseFloat(d.val.replace(/[^0-9.]/g,'')), 0);
        const fmtK = (k)=> k >= 1000 ? `$${(k/1000).toFixed(2)}M` : `$${Math.round(k)}K`;
        const activePipStr = fmtK(activePipK);
        const TARGET_PIPE_K  = 4500;
        const TARGET_DEALS   = 25;
        const TARGET_RISK_MAX= 4;
        const pipPct   = Math.min(100, Math.round(activePipK / TARGET_PIPE_K * 100));
        const dealsPct = Math.min(100, Math.round(activeDeals / TARGET_DEALS * 100));
        const atRiskCount  = atRisk.length;
        const onTrack      = Math.max(0, activeDeals - atRiskCount);
        const needsAtt     = atRiskCount;
        const riskPct  = Math.min(100, Math.round(atRiskCount / TARGET_RISK_MAX * 100));
        return `
        <div class="m-period">
          <div class="m-period-l">Q2 2025 · 23 of 91 days</div>
          <div class="m-period-bar"><div class="m-period-bar-fill" style="width:25%"></div></div>
          <div class="m-period-pct"><strong>25%</strong> through period</div>
          <button class="m-period-edit" onclick="MGR.switchTab('insights')">Edit targets</button>
        </div>

        <div class="m-skpis">
          ${skpiCard({
            v: activePipStr, l:'Active pipeline',
            current: activePipStr, target: fmtK(TARGET_PIPE_K), pct: pipPct,
            d:'<span class="m-skpi-d up">↑ +12% vs last week</span>',
            spark:[2850,3050,3260,3480,3700,3920,activePipK], trend:'up',
            pill:{ tone:'ahead', text:'Ahead ↑' },
            bar:{ tone:'ahead', pct: pipPct },
          })}
          ${skpiCard({
            v: String(activeDeals), l:'Active deals',
            current: String(activeDeals), target: String(TARGET_DEALS), pct: dealsPct,
            d:'3 reps',
            spark:[14,15,17,18,18,19,activeDeals], trend:'flat',
            pill:{ tone:'ahead', text:'Ahead ↑' },
            bar:{ tone:'ahead', pct: dealsPct },
          })}
          ${skpiCard({
            v: String(atRiskCount), l:'At risk', risk:true,
            current: String(atRiskCount), target: String(TARGET_RISK_MAX), pct: riskPct,
            d: atRiskCount===0
                 ? `<span>${activeDeals} on track</span>`
                 : `<span><strong style="color:var(--navy)">${onTrack}</strong> on track · <strong style="color:var(--red-dark)">${needsAtt}</strong> needs attention</span>`,
            spark:[0,1,1,1,1,2,Math.max(1,atRiskCount)], trend:'down', sparkColor:'red',
            pill:{ tone:'ceiling', text:'Within ceiling' },
            bar:{ tone:'ceiling', pct: riskPct },
            clickable:true,
            click:`MGR.switchTab('pipeline');MGR.setRiskFilter('at-risk')`,
          })}
          ${skpiCard({
            v:'94%', l:'Follow-up rate',
            current:'94%', target:'90%', pct: Math.round(94/90*100),
            d:'<span class="m-skpi-d up">↑ Across team</span>',
            spark:[91,92,92,93,94,94,94], trend:'up',
            pill:{ tone:'onpace', text:'On pace' },
            bar:{ tone:'onpace', pct: 100 },
          })}
        </div>`;
      })()}

      ${window.MGR_LEADS && window.MGR_LEADS.dashboardAlertHTML ? window.MGR_LEADS.dashboardAlertHTML() : ''}

      ${atRisk.length ? `
      <div class="m-risk-banner">
        <div class="m-risk-head">⚠ ${pluralize(atRisk.length,'deal')} ${pluralizeVerb(atRisk.length,'needs','need')} attention</div>
        ${atRisk.map(d=>`
          <div class="m-risk-row" onclick="MGR.openDeal('${d.id}')">
            <div class="m-risk-text"><strong>${d.name}</strong> — ${d.val} · ${pluralize(d.lastDays,'day')} no activity · Owner: ${REPS[d.owner].name.split(' ')[0]}</div>
            <button class="m-chip">Open deal →</button>
          </div>`).join('')}
      </div>` : ''}

      <div class="m-section-h">Pipeline by stage</div>
      <div class="m-card m-funnel-card">
        ${(()=>{
          const stageColorKey = { cold:'cold', discovery:'disc', qualification:'qual', proposal:'prop', closing:'close' };
          const rows = ['cold','discovery','qualification','proposal','closing'].map(s=>{
            const ds = DEALS.filter(d=>d.stage===s);
            const sum = Math.round(ds.reduce((a,d)=>a+parseFloat(d.val.replace(/[^0-9.]/g,'')),0));
            return { stage:s, label:STAGE_LABEL[s], count: ds.length, sum, colorKey: stageColorKey[s] };
          });
          return window.MGR_VIZ ? window.MGR_VIZ.vfunnel(rows) : '';
        })()}
      </div>

      <div class="m-section-h">Team this week</div>
      <div class="m-team-strip">
        ${Object.values(REPS).map(r=>`
          <div class="m-rep-mini" onclick="MGR.switchTab('team')">
            <div class="m-av ${r.dot}">${r.init}</div>
            <div class="m-rep-mini-info">
              <div class="m-rep-mini-name">${r.name} ${r.comp>=90?`<span class="m-rec-chip" title="High compliance">${FEED_ICONS.star} ${r.comp}% compliance</span>`:''}</div>
              <div class="m-rep-mini-stats">${pluralize(r.deals,'deal')} · ${r.pip} · ${r.comp}% compliance</div>
              <div class="m-rep-mini-status ${r.dot}">
                <span class="m-status-dot ${r.dot}"></span>
                ${STATUS_LABEL[r.status]}
                ${r.status==='at-risk'?' · Silni queued coaching':''}
              </div>
            </div>
          </div>`).join('')}
      </div>

      <div class="m-card m-team-digest">
        ${renderTeamDigest()}
      </div>
    `;
  }

  function renderTeamDigest(){
    const digest = [
      { who:'oliver',   sentence:'advanced 2 deals this week — Kingsley Family entered procurement, Ridgeview Surgical completed discovery.', pill:'STAGE MOVED', tone:'blue',  ctx:'Kingsley Family Hospital · Ridgeview Surgical' },
      { who:'sara',   sentence:"hasn't logged activity on Alderwood Medical for 5 days — Silni queued a coaching prompt.",        pill:'AT RISK',     tone:'amber', ctx:'Alderwood Medical · $120K' },
      { who:'oliver', sentence:'closed Anderson Clinic ($45K) — third win this month. Pre-call briefs were used in all 3.',         pill:'WON',         tone:'green', ctx:'Anderson Clinic · contract signed' },
      { who:'oliver',   sentence:'received FDA Class II certification for Kingsley Family — resolved the regulatory blocker that paused the deal last week.', pill:'BLOCKER CLEARED', tone:'blue', ctx:'Kingsley Family Hospital · $280K' },
      { who:'kevin', sentence:'is over capacity (110%) — Silni surfaced 2 candidate deals for redistribution to Sara.',           pill:'CAPACITY FLAG', tone:'amber', ctx:'Redistribute: Helix Health, Marlow' },
    ];
    const rows = digest.map(e => {
      const r = REPS[e.who];
      const firstName = r.name.split(' ')[0];
      return `
        <div class="tdig-row">
          <div class="m-mini-av ${r.dot}">${r.init}</div>
          <div class="tdig-content">
            <div class="tdig-line"><strong>${firstName}</strong> ${e.sentence}</div>
            <div class="tdig-meta">
              <span class="tdig-pill ${e.tone}">${e.pill}</span>
              <span class="tdig-ctx">${e.ctx}</span>
            </div>
          </div>
        </div>`;
    }).join('');
    return `
      <div class="tdig-head">
        <div class="tdig-av-silni">S</div>
        <div class="tdig-head-meta">
          <div class="tdig-label">SILNI'S DAILY TEAM BRIEF</div>
          <div class="tdig-h">3 reps · 5 notable movements today</div>
        </div>
        <div class="tdig-updated">Updated 4 min ago</div>
      </div>
      <div class="tdig-divider"></div>
      <div class="tdig-rows">${rows}</div>
      <div class="tdig-foot">
        <span>Showing 5 of 18 events today</span>
        <a class="tdig-link" href="#" onclick="event.preventDefault()">View full activity log →</a>
      </div>`;
  }

  function _legacyActivityFeed(){
    const events = [
      ['outbound','Re-engagement sent to Dr. Morgan','oliver','Today','8:47am'],
      ['check','Ridgeview Surgical deal stage updated','oliver','Today','9:15am'],
      ['doc','Pre-call brief generated for Archer','oliver','Today','9:30am'],
      ['warn','Risk flagged: Alderwood Medical (5 days silent)','sara','Today','9:32am'],
      ['phone','Call logged · Archer discovery','oliver','Today','10:30am'],
      ['handshake','Referral intelligence: warm connection found (Morgan ↔ Archer COO)','oliver','Today','10:45am'],
      ['radar','Market signal: DOH update relevant to Archer','oliver','Today','11:02am'],
      ['outbound','FDA cert sent to Kingsley Family procurement','oliver','Today','11:10am'],
      ['chart','Weekly summary auto-drafted',null,'Today','11:30am'],
      ['phone','Closing call confirmed: Summit Heart Group Fri','kevin','Today','11:42am'],
    ];
    let html = '';
    let prevDate = null;
    let prevOwner = null;
    events.forEach((e, i)=>{
      const [icon, text, owner, dateLabel, ts] = e;
      if(prevDate !== dateLabel){
        html += `<div class="m-feed-divider"><span>${dateLabel}</span></div>`;
        prevDate = dateLabel;
        prevOwner = null;
      }
      const isFirstInCluster = owner !== prevOwner;
      const r = owner ? REPS[owner] : null;
      const next = events[i+1];
      const isLastInCluster = !next || next[2] !== owner || next[3] !== dateLabel;
      html += `<div class="m-feed-row v2 ${isFirstInCluster?'':'cont'} ${isLastInCluster?'last':''}">
        <div class="m-feed-av-col">
          ${isFirstInCluster
            ? (r ? `<div class="m-mini-av ${r.dot}">${r.init}</div>` : `<div class="m-mini-av silni">S</div>`)
            : `<div class="m-feed-av-line"></div>`}
        </div>
        <div class="m-feed-icx">${FEED_ICONS[icon]||''}</div>
        <div class="m-feed-t">${text}</div>
        <div class="m-feed-ts">${ts}</div>
      </div>`;
      prevOwner = owner;
    });
    return html;
  }
  function statCard(v,l,delta,dir,spark){
    const trend = dir==='up'?'up':dir==='down'?'down':'flat';
    const sp = spark && window.MGR_VIZ ? `<div class="m-stat-spark">${window.MGR_VIZ.sparkline(spark,{trend,width:80,height:22})}</div>` : '';
    return `<div class="m-stat"><div class="m-stat-v">${v}</div><div class="m-stat-l">${l}</div><div class="m-stat-d ${dir==='up'?'up':''}">${dir==='up'?'↑ ':''}${delta}</div>${sp}</div>`;
  }
  function statCardRisk(v,l,sub,spark,atRiskList){
    const sp = spark && window.MGR_VIZ ? `<div class="m-stat-spark">${window.MGR_VIZ.sparkline(spark,{trend:'down',width:80,height:22})}</div>` : '';
    const totalActive = DEALS.filter(d=>d.stage!=='won' && d.stage!=='lost').length;
    const dots = window.MGR_VIZ ? window.MGR_VIZ.riskDots(totalActive, (atRiskList||[]).map(d=>d.name)) : '';
    return `<div class="m-stat clickable" onclick="MGR.switchTab('pipeline');MGR.setRiskFilter('at-risk')"><div class="m-stat-v risk">${v}</div><div class="m-stat-l">${l}</div><div class="m-stat-d">${sub}</div>${dots}${sp}</div>`;
  }

  /* Dashboard rich KPI card */
  function skpiCard(o){
    const sparkSvg = (o.spark && window.MGR_VIZ)
      ? window.MGR_VIZ.sparkline(o.spark, { trend:o.trend||'flat', width:200, height:32, color: o.sparkColor==='red' ? '#EF4444' : undefined })
      : '';
    const cls  = ['m-skpi'];
    if(o.clickable) cls.push('clickable');
    const click = o.clickable && o.click ? ` onclick="${o.click}"` : '';
    const dHtml = (o.d || '').startsWith('<') ? o.d : `<span>${o.d||''}</span>`;

    // Headline: paired current / target when both present, otherwise plain.
    const hasTarget = o.current != null && o.target != null;
    const headline = hasTarget
      ? `<div class="m-skpi-v numpair ${o.risk?'risk':''}">`
        + `<span class="np-cur">${o.current}</span>`
        + `<span class="np-div">/</span>`
        + `<span class="np-tgt">${o.target}</span>`
      + `</div>`
      : `<div class="m-skpi-v ${o.risk?'risk':''}">${o.v != null ? o.v : (o.current != null ? o.current : '')}</div>`;

    // Caption beneath headline: "LABEL · N% OF TARGET".
    const captionText = (hasTarget && o.pct != null)
      ? `${o.l} · ${o.pct}% of target`
      : (o.l || '');

    return `<div class="${cls.join(' ')}"${click}>
      ${headline}
      <div class="m-skpi-l">${captionText}</div>
      <div class="m-skpi-d">${dHtml}</div>
      <div class="m-skpi-spark">${sparkSvg}</div>
      ${o.pill ? `<div class="m-skpi-foot"><span class="m-skpi-pill ${o.pill.tone}">${o.pill.text}</span></div>` : ''}
      ${o.bar ? `<div class="m-skpi-bar"><div class="m-skpi-bar-fill ${o.bar.tone}" style="width:${o.bar.pct}%"></div></div>` : ''}
    </div>`;
  }

  /* ========== PIPELINE ========== */
  function renderPipeline(){
    const f = M.dealFilter;
    const filtered = DEALS.filter(d=>
      (f.stage==='all' || d.stage===f.stage) &&
      (f.rep==='all' || d.owner===f.rep) &&
      (f.risk==='all' || d.risk===f.risk)
    );
    const stageChips = ['all',...STAGES];
    const INTERACTIONS = {
      kf:  ['FDA certification sent',          '17 min ago'],
      rs:  ['Qualification call · FD intro requested', 'Yesterday'],
      an:  ['Deal closed · contract signed',    'Wed 2:47pm'],
      ar:  ['Discovery call · 30 min',          'Today 10:30am'],
      arm: ['Proposal sent · no response',      '5 days ago'],
      jhc: ['Discovery scheduled',              '2 days ago'],
      sgg: ['Final pricing review · in progress','Today 8:15am'],
      mer: ['Stakeholder map shared',           'Yesterday'],
      hxh: ['Pre-call brief delivered',         '3 days ago'],
      dah: ['Cold outreach · intro email sent', 'Yesterday'],
    };
    return `
      <div class="m-filters">
        <div class="m-filter-grp"><span class="m-filter-l">Stage</span>${stageChips.map(s=>`<button class="m-fchip ${f.stage===s?'on':''}" onclick="MGR.setStageFilter('${s}')">${s==='all'?'All':STAGE_LABEL[s]}</button>`).join('')}</div>
        <div class="m-filter-grp"><span class="m-filter-l">Rep</span>${['all','oliver','sara','kevin'].map(r=>`<button class="m-fchip ${f.rep===r?'on':''}" onclick="MGR.setRepFilter('${r}')">${r==='all'?'All reps':REPS[r].name.split(' ')[0]}</button>`).join('')}</div>
        <div class="m-filter-grp"><span class="m-filter-l">Risk</span>${['all','hot','at-risk','medium','low'].map(r=>`<button class="m-fchip ${f.risk===r?'on':''}" onclick="MGR.setRiskFilter('${r}')">${r==='all'?'All':r.charAt(0).toUpperCase()+r.slice(1)}</button>`).join('')}</div>
      </div>
      <div class="m-card m-table-wrap">
        <table class="m-table">
          <thead><tr>
            <th>Deal</th><th>Owner</th><th>Stage</th><th>Value</th><th>Risk</th><th>Approach</th><th>Last interaction</th><th>Next action</th><th></th>
          </tr></thead>
          <tbody>
            ${filtered.map(d=>{
              const intr = INTERACTIONS[d.id] || [d.last, ''];
              return `
              <tr onclick="MGR.openDeal('${d.id}')">
                <td><strong>${d.name}</strong></td>
                <td class="m-owner-cell"><span class="m-mini-av ${REPS[d.owner].dot}" title="${REPS[d.owner].name}">${REPS[d.owner].init}</span></td>
                <td class="m-stage-cell"><span class="stage-tag ${d.stage}">${d.stage==='cold'?'Cold':STAGE_LABEL[d.stage]}</span></td>
                <td class="m-val">${d.val}</td>
                <td><span class="m-risk-pill ${d.risk}">${d.risk==='at-risk'?'At risk':d.risk.charAt(0).toUpperCase()+d.risk.slice(1)}</span></td>
                <td title="${d.approach} · Currently using ${d.approach.toLowerCase()} reframes. Adjusts automatically." class="m-approach"><span class="m-app-ic">${approachIcon(d.approach)}</span><span class="m-app-l">${d.approach}</span></td>
                <td class="m-last-cell"><div class="m-last-int">${intr[0]}</div><div class="m-last-ago">${intr[1]}</div></td>
                <td class="m-next">${d.next}</td>
                <td class="m-note-cell" onclick="event.stopPropagation();MGR.openNoteComposer('${d.id}',this)"><button class="m-note-btn">💬 Note</button></td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function setFunnelSort(s){ M.funnelSort = s; renderTab(); }
  function approachIcon(name){
    const map = {
      'Multi-stakeholder':'<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="5" cy="6" r="2"/><circle cx="11" cy="6" r="2"/><path d="M2 13c0-1.7 1.3-3 3-3s3 1.3 3 3M8 13c0-1.7 1.3-3 3-3s3 1.3 3 3"/></svg>',
      'Insight-led':'<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2a4 4 0 014 4c0 1.5-.7 2.5-1.5 3.2-.5.4-.8.9-.8 1.5V11H6.3v-.3c0-.6-.3-1.1-.8-1.5C4.7 8.5 4 7.5 4 6a4 4 0 014-4z"/><path d="M6.5 13h3M7 14.5h2"/></svg>',
      'Relationship-first':'<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 7l3-3 3 1 2-1 2 1 2 3-2 2-2-2M5 9l2 2 2-1"/></svg>',
      'Quick close':'<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 2L4 9h3l-1 5 5-7H8z"/></svg>',
    };
    return map[name] || '';
  }
  function setStageFilter(s){ M.dealFilter.stage=s; renderTab(); }
  function setRepFilter(r){ M.dealFilter.rep=r; renderTab(); }
  function setRiskFilter(r){ M.dealFilter.risk=r; renderTab(); }
  function filterStage(s){ M.dealFilter.stage=s; M.tab='pipeline'; document.querySelectorAll('.m-tab').forEach(b=>b.classList.toggle('active', b.dataset.mtab==='pipeline')); renderTab(); }

  function openNoteComposer(dealId, cell){
    // Insert composer row above the clicked row
    const row = cell.parentElement;
    if(row.previousElementSibling && row.previousElementSibling.classList.contains('m-note-composer-row')){
      row.previousElementSibling.remove();
      return;
    }
    const d = DEALS.find(x=>x.id===dealId);
    const rep = REPS[d.owner];
    const tr = document.createElement('tr');
    tr.className = 'm-note-composer-row';
    tr.innerHTML = `<td colspan="9" class="m-note-composer">
      <div class="m-nc-inner">
        <div class="m-nc-h">Send a note to ${rep.name.split(' ')[0]} about ${d.name}</div>
        <textarea id="m-nc-${dealId}" placeholder="Type your note..." rows="2"></textarea>
        <div class="note-actions">
          <button class="note-btn-cancel" onclick="this.closest('tr').remove()">Cancel</button>
          <button class="note-btn-send" onclick="MGR.sendNoteFromTable('${dealId}',this)">Send note <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
        </div>
      </div>
    </td>`;
    row.parentNode.insertBefore(tr, row);
    setTimeout(()=>document.getElementById('m-nc-'+dealId)?.focus(), 50);
  }

  function sendNoteFromTable(dealId, btn){
    const ta = document.getElementById('m-nc-'+dealId);
    const body = ta?.value.trim();
    if(!body){ ta?.focus(); return; }
    const d = DEALS.find(x=>x.id===dealId);
    M.notes.push({ to: d.owner, body, ts: Date.now(), dealId, dealName: d.name });
    btn.outerHTML = '<span class="m-nc-sent">✓ Sent · just now</span>';
    showToast(`Note sent to ${REPS[d.owner].name.split(' ')[0]}. They'll see it in their chat.`);
    setTimeout(()=>{ const row = btn?.closest && btn.closest('tr'); row?.remove(); }, 2200);
    syncNotesToRep();
  }

  /* ========== DEAL DRAWER ========== */
  const STAGE_ORDER = ['cold','discovery','qualification','proposal','closing'];
  function stageDotsForDeal(d){
    if(!window.MGR_VIZ) return '';
    if(d.stage==='won') return window.MGR_VIZ.stageDots(4,5,'won');
    if(d.stage==='lost') return window.MGR_VIZ.stageDots(STAGE_ORDER.indexOf(d.lostAt||'proposal'),5,'lost');
    const idx = Math.max(0, STAGE_ORDER.indexOf(d.stage));
    return window.MGR_VIZ.stageDots(idx,5,'active');
  }
  const DRAWER_TIMELINE = {
    kf: [
      {kind:'doc',     title:'FDA Class II cert sent to procurement', desc:'Resolved the regulatory blocker', ts:'Wed 3:10pm', recent:true, important:true},
      {kind:'call',    title:'Discovery call · Dr. Morgan',          desc:'30 min, surfaced a 5-step procurement process', ts:'Tue 10:00am'},
      {kind:'silni',   title:'Pre-call brief delivered to Oliver',        desc:'Focused on stakeholders and procurement', ts:'Tue 9:15am'},
      {kind:'email',   title:'Re-engagement message sent',              desc:'Shared a cardiac outcome study', ts:'Mon 8:47am', closeToPrev:true},
      {kind:'user',    title:'Oliver: “Need to push for FD intro”',        ts:'Mon 8:30am'},
      {kind:'contact', title:'Dr. Morgan identified as clinical champion', ts:'Last week'},
      {kind:'email',   title:'Inbound demo request received',           ts:'Apr 14'},
    ],
    rs: [
      {kind:'email',   title:'FD intro request sent via Dr. Adler',    ts:'Mon 11:32am', recent:true},
      {kind:'call',    title:'Discovery call logged · 30 min',           ts:'Mon 11:30am', important:true, closeToPrev:true},
      {kind:'silni',   title:'Pre-call brief delivered',                ts:'Mon 9:15am'},
      {kind:'user',    title:'Oliver: “Ready”',                            ts:'Mon 10:30am'},
      {kind:'contact', title:'Dr. Frank Adler primary contact',     ts:'Apr 18'},
    ],
    arm: [
      {kind:'risk',    title:'Risk flagged: 5 days silent',             desc:'No buyer response since proposal sent', ts:'Today 9:32am', recent:true, important:true},
      {kind:'doc',     title:'Proposal sent',                           ts:'Apr 17'},
      {kind:'call',    title:'Initial meeting',                         ts:'Apr 10'},
      {kind:'contact', title:'CMO identified',                          ts:'Apr 8'},
    ],
  };

  function openDeal(id){
    M.currentDeal = id;
    const d = DEALS.find(x=>x.id===id);
    if(!d) return;
    const r = REPS[d.owner];
    const timeline = DRAWER_TIMELINE[id] || [
      {kind:'call',    title:`${d.name} update`,                        ts:'Today', recent:true},
      {kind:'silni',   title:'Brief delivered to '+r.name.split(' ')[0], ts:'Yesterday'},
      {kind:'contact', title:'Primary contact identified',              ts:'Last week'},
    ];
    const drawer = document.getElementById('m-drawer');
    drawer.innerHTML = `
      <div class="m-drawer-head">
        <div>
          <h2>${d.name}</h2>
          <div class="m-sub">${d.val} · ${STAGE_LABEL[d.stage]} · ${r.name}</div>
          <div class="m-drawer-stage">${stageDotsForDeal(d)} <span class="m-drawer-stage-l">${STAGE_LABEL[d.stage]}</span></div>
        </div>
        <button class="m-close-x" onclick="MGR.closeDeal()">✕</button>
      </div>
      <div class="m-drawer-body">
        <div class="m-stat-grid">
          <div class="m-cell"><div class="l">Stage</div><div class="v">${STAGE_LABEL[d.stage]}</div></div>
          <div class="m-cell"><div class="l">Value</div><div class="v">${d.val}</div></div>
          <div class="m-cell"><div class="l">Owner</div><div class="v">${r.name}</div></div>
          <div class="m-cell"><div class="l">Time in stage</div><div class="v">${d.timeStage}</div></div>
        </div>

        <div class="m-take">${takeFor(id)}</div>

        <div class="m-ai">
          <div class="m-ai-h">AI insight</div>
          <div class="m-ai-b">${insightFor(id)}</div>
          <div class="m-ai-src">Silni · last updated 17 min ago</div>
        </div>

        <div class="m-sec-h">Timeline · ${timeline.length} events</div>
        <div class="m-tl-deal-info">
          <div class="m-tl-deal-name">${escapeHtml(d.name)} · ${escapeHtml(d.val)}</div>
          <div class="m-tl-deal-owner">Owner: ${escapeHtml(r.name)}</div>
        </div>
        <div class="m-tl-wrap">
          ${window.MGR_VIZ ? window.MGR_VIZ.dealTimeline(timeline, dealAgeFor(id)) : ''}
        </div>

        <div class="m-sec-h">Stakeholders</div>
        <div class="m-stake-wrap">
          ${renderStakeholderSection(id)}
        </div>

        <div class="m-sec-h">Manager comments</div>
        <div id="m-comments-${id}">${notesForDeal(id)}</div>
        <div class="m-comp-box">
          <textarea id="m-dnote" placeholder="Add a comment for ${r.name.split(' ')[0]}..." rows="2"></textarea>
          <div class="note-actions">
            <button class="note-btn-cancel" onclick="document.getElementById('m-dnote').value=''">Cancel</button>
            <button class="note-btn-send" onclick="MGR.sendDealNote('${id}')">Send note <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
          </div>
        </div>
      </div>
      <div class="m-drawer-foot">
        <button class="m-chip" onclick="MGR.openInAskSilni('${id}')">Ask Silni about this deal →</button>
      </div>
    `;
    document.getElementById('m-drawer-overlay').classList.add('open');
    drawer.classList.add('open');
  }

  function takeFor(id){
    return ({
      kf:'This deal just got more complex with the FD involvement. Oliver\'s immediate priority is mapping the full approval chain — not the price. Most deals at this stage take 4-6 more weeks to close.',
      rs:'FD intro is the unblocker here. Oliver\'s qualification questions surfaced the right gap — now we need the right person in the room.',
      an:'Closed Wed after Oliver handled the price objection with TCO framing. Strong execution. Onboarding handoff in motion.',
      ar:'New deal moving fast. health department regulation is a strong urgency anchor. Friday call qualified $80K with Mon proposal commitment.',
      arm:'Sara has been silent for 5 days on a $120K deal at proposal. Pattern: she tends to let proposals sit when the buyer doesn\'t respond first. Coaching prompt queued.',
    }[id] || 'Active deal. Monitoring engagement signals.');
  }
  function insightFor(id){
    return ({
      kf:'Risk reduced 3 days ago after re-engagement. Procurement engagement signals strong qualification. Recommend Oliver push for FD intro this week.',
      rs:'Stakeholder map gap identified. FD intro request is in flight. Watch for response in next 48h.',
      an:'Won. TCO objection handler matched against past objection patterns and adapted on the fly.',
      ar:'High-velocity deal. Warm connection to Dr. Morgan boosts conversion probability ~15%.',
      arm:'No engagement for 5 days. Recommend manager intervention or Sara coaching session.',
    }[id] || 'Tracking standard signals.');
  }
  function stakeholdersFor(id){
    const map = {
      kf:[{init:'DM',name:'Dr. Morgan',role:'Head of Cardiology',last:'Today',eng:'green',engL:'Engaged'},{init:'FD',name:'Finance Director',role:'Approval chain',last:'Not contacted',eng:'amber',engL:'New'}],
      rs:[{init:'FA',name:'Dr. Frank Adler',role:'Procurement liaison',last:'Mon',eng:'green',engL:'Engaged'},{init:'FD',name:'FD',role:'Surfacing',last:'New stakeholder',eng:'amber',engL:'New'}],
      arm:[{init:'CM',name:'CMO',role:'Decision maker',last:'5 days ago',eng:'red',engL:'Cold'}],
    };
    return map[id] || [{init:'?',name:'Primary contact',role:'TBD',last:'—',eng:'amber',engL:'New'}];
  }

  function dealAgeFor(id){
    const map = {
      kf:  { day:9,  total:42, pct:21, note:'~33d remaining (typical proposal cycle)' },
      rs:  { day:12, total:38, pct:32, note:'qualification stage' },
      arm: { day:21, total:32, pct:66, note:'5 days silent' },
      ar:  { day:2,  total:30, pct:7,  note:'fresh discovery' },
      an:  { day:34, total:34, pct:100, note:'closed won' },
    };
    return map[id] || { day:5, total:30, pct:17, note:'' };
  }
  function stakeholderNodesFor(id){
    const map = {
      kf:[
        {id:'ceo',  name:'CEO',              role:'Not yet contacted', layer:'exec', kind:'exec',  engagement:'none',    init:'CE', last:'—'},
        {id:'mans', name:'Dr. Morgan',       role:'Champion · Engaged',  layer:'mid',  kind:'champ', engagement:'full',    init:'DM', last:'Today'},
        {id:'fd',   name:'Finance Director',  role:'Newly surfaced',     layer:'mid',  kind:'fin',   engagement:'none',    init:'FD', last:'Surfacing'},
        {id:'it',   name:'IT Director',       role:'Background contact', layer:'ops',  kind:'tech',  engagement:'partial', init:'IT', last:'Apr 18'},
      ],
      rs:[
        {id:'fa',   name:'Dr. Adler',        role:'Procurement liaison',layer:'mid',  kind:'champ', engagement:'full',    init:'FA', last:'Mon'},
        {id:'fd2',  name:'FD',                role:'Surfacing',          layer:'exec', kind:'fin',   engagement:'none',    init:'FD', last:'New'},
      ],
      arm:[
        {id:'cmo',  name:'CMO',               role:'Decision maker',     layer:'exec', kind:'exec',  engagement:'partial', init:'CM', last:'5 days ago', engagementLabel:'Cold'},
      ],
    };
    return map[id] || [{id:'p1', name:'Primary contact', role:'TBD', layer:'mid', kind:'tech', engagement:'partial', init:'?', last:'—'}];
  }
  function stakeholderEdgesFor(id){
    const map = {
      kf:  [{a:'mans',b:'ceo',weak:true},{a:'mans',b:'fd'},{a:'mans',b:'it'}],
      rs:  [{a:'fa',b:'fd2',weak:true}],
      arm: [],
    };
    return map[id] || [];
  }
  function renderStakeholderSection(id){
    const nodes = stakeholderNodesFor(id);
    if(nodes.length >= 3 && window.MGR_VIZ){
      return window.MGR_VIZ.stakeholderMap(nodes, stakeholderEdgesFor(id));
    }
    // 1–2 stakeholders: clean card list
    const cards = nodes.map(n => stakeholderCard(n)).join('');
    // Silni nudge — only when a single stakeholder is mapped
    const nudges = {
      arm: { strong:'Surface the economic buyer.', rest:'Proposal stage with only one stakeholder mapped — lost deals at this stage typically skipped EB engagement.' },
    };
    const nudge = nodes.length === 1
      ? `<div class="stake-nudge">
          <svg class="sn-icon" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 13V3"/><path d="M3.5 7.5L8 3l4.5 4.5"/></svg>
          <div class="sn-text"><strong>Silni suggests:</strong> ${(nudges[id]||{strong:'',rest:'Surface additional decision-makers before advancing this deal.'}).strong} ${(nudges[id]||{}).rest||'Surface additional decision-makers before advancing this deal.'}</div>
        </div>`
      : '';
    return `<div class="stake-list">${cards}${nudge}</div>`;
  }
  function stakeholderCard(n){
    const isPending = n.engagement === 'none';
    const meta = stakeholderEngagementMeta(n);
    const metaLine = isPending
      ? `<div class="sc-meta">Identified by Silni from DOH approval pattern</div>`
      : `<div class="sc-meta">Last contact: <b>${n.last}</b> · 3 touches this week</div>`;
    return `
      <div class="stake-card${isPending ? ' pending':''}">
        <div class="sc-av ${meta.avClass}${isPending ? ' dashed':''}">${n.init}</div>
        <div class="sc-info">
          <div class="sc-name-row"><span class="sc-name">${n.name}</span><span class="sc-role">· ${n.role}</span></div>
          <div class="sc-pill ${meta.pillClass}"><span class="sc-dot"></span>${meta.label}</div>
          ${metaLine}
        </div>
      </div>`;
  }
  function stakeholderEngagementMeta(n){
    if(n.engagement === 'full')    return { avClass:'green',  pillClass:'green',  label:'ENGAGED · CHAMPION' };
    if(n.engagement === 'partial') return { avClass:'amber',  pillClass:'amber',  label:'PARTIAL · WARMING' };
    if(n.engagement === 'none')    return { avClass:'purple', pillClass:'purple', label:'SURFACING · NOT YET CONTACTED' };
    return { avClass:'gray', pillClass:'gray', label:'COLD' };
  }
  function notesForDeal(id){
    const ns = M.notes.filter(n=>n.dealId===id);
    if(!ns.length) return '<div class="m-empty">No comments yet.</div>';
    return ns.map(n=>{
      const t = new Date(n.ts);
      return `<div class="m-comment"><div class="m-comment-h">Rachel · ${t.toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})}</div><div>${escapeHtml(n.body)}</div></div>`;
    }).join('');
  }
  function escapeHtml(s){ return s.replace(/[&<>"']/g, c=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c])); }

  function sendDealNote(id){
    const ta = document.getElementById('m-dnote');
    const body = ta?.value.trim();
    if(!body){ ta?.focus(); return; }
    const d = DEALS.find(x=>x.id===id);
    M.notes.push({ to:d.owner, body, ts:Date.now(), dealId:id, dealName:d.name });
    ta.value='';
    document.getElementById('m-comments-'+id).innerHTML = notesForDeal(id);
    showToast(`Note sent to ${REPS[d.owner].name.split(' ')[0]}. They'll see it in their chat.`);
    syncNotesToRep();
  }
  function closeDeal(){
    document.getElementById('m-drawer-overlay').classList.remove('open');
    document.getElementById('m-drawer').classList.remove('open');
  }

  /* ========== TEAM ========== */
  function renderTeam(){
    const ext = window.MGR_EXT && window.MGR_EXT.teamWorkload ? window.MGR_EXT.teamWorkload() : '';
    // Period bar sits ABOVE the existing workload/reassign tools, which sit above the new rep-card grid.
    if (window.TM && typeof window.TM.periodBarHTML === 'function'){
      return `${window.TM.periodBarHTML()}${ext}${window.TM.cardsGridHTML()}`;
    }
    // Fallback to legacy rep grid if TM module hasn't loaded
    const summaryFor = {
      oliver:   `Strong across all areas — Oliver's <strong>follow-up rate is exceptional</strong>.`,
      sara:   `Weak on <strong>methodology and pre-call briefs</strong>.`,
      kevin: `Maxed out across the board.`,
    };
    return `${ext}<div class="m-team-grid">
      ${Object.values(REPS).map(r=>`
        <div class="m-card m-rep-card">
          <div class="m-rep-head">
            <div class="m-av big ${r.dot}">${r.init}</div>
            <div class="m-rep-h-info">
              <div class="m-rep-name">${r.name}</div>
              <div class="m-sub">${r.role}</div>
              <span class="m-status-pill ${r.dot}">${STATUS_LABEL[r.status] || 'On track'}</span>
            </div>
          </div>
          <div class="rep-silni-callout">
            <div class="rsc-av">S</div>
            <div class="rsc-text"><em>${summaryFor[r.id] || ''}</em></div>
          </div>
          <div class="m-rep-actions">
            <button class="m-chip primary" onclick="MGR.viewRepDeals('${r.id}')">View deals</button>
            <button class="m-chip">Send coaching note</button>
            <button class="m-chip">Schedule 1:1</button>
          </div>
        </div>`).join('')}
    </div>`;
  }
  function bar(l,v){ return `<div class="m-bar-row"><div class="m-bar-l">${l}</div><div class="m-bar-bg"><div class="m-bar-fg" style="width:${v}%"></div></div><div class="m-bar-v">${v}%</div></div>`; }
  function viewRepDeals(rep){ M.dealFilter.rep=rep; switchTab('pipeline'); }

  /* ========== REPORTS ========== */
  function renderReports(){
    return `
      <div class="m-stats">
        ${kpi('38%','Win rate','↑ 2%')}
        ${kpi('94%','Follow-up rate','↑ 4%')}
        ${kpi('47d','Avg cycle','↓ 3d')}
        ${kpi('85%','Methodology compliance','↑ 3%')}
      </div>
      <div class="m-section-h">This week · auto-generated</div>
      <div class="m-card m-summary">
        <div class="m-sum-h">Apr 21 – Apr 25</div>
        <ul class="m-sum-list">
          <li>14 deals advanced</li>
          <li>2 deals won — $63K total</li>
          <li>1 deal at risk (Alderwood Medical, Sara)</li>
          <li>18 follow-ups sent on time</li>
          <li>3 new leads added (Helix Health, 2 inbound)</li>
          <li>Team methodology compliance: 85% (up 3% from last week)</li>
        </ul>
        <div class="m-sum-note"><strong>Notable:</strong> Oliver closed Anderson Clinic on Wednesday after handling a price objection. Strong execution.</div>
        <button class="btn-primary" onclick="MGR_EXT.openReport('thisweek')">View full summary →</button>
      </div>
      <div class="m-section-h">Past reports</div>
      <div class="m-card m-past">
        ${[
          ['apr14','Apr 14-18','Generated Apr 18'],
          ['apr07','Apr 7-11','Generated Apr 11'],
          ['apr01','Mar 31–Apr 4','Generated Apr 4'],
          ['mar24','Mar 24-28','Generated Mar 28'],
        ].map(([id,d,g])=>`<div class="m-past-row"><div><strong>${d}</strong> · Weekly summary</div><div class="m-sub">${g}</div><button class="m-chip" onclick="MGR_EXT.openReport('${id}')">View →</button></div>`).join('')}
      </div>
    `;
  }
  function kpi(v,l,d){ return `<div class="m-stat"><div class="m-stat-v">${v}</div><div class="m-stat-l">${l}</div><div class="m-stat-d up">${d}</div></div>`; }

  /* ========== ASK SILNI ========== */
  const SCRIPTED = {
    'sara-alriyadh': { q:"Why did Sara lose the Alderwood Medical deal last quarter?", a:`Looking at the deal timeline, three things stand out:

1. Initial meeting was strong — pain confirmed in week 1.
2. Sara skipped the qualification call and jumped to proposal — economic buyer was never identified.
3. Proposal went to a procurement team that hadn't been engaged.

Pattern: Sara closes well when champions are activated, but skips the buyer-mapping step under time pressure.

Recommendation: Coaching focus on early qualification. I've queued a coaching prompt for Sara's Monday morning brief.` },
    'oliver-pipeline': { q:"How is Oliver's pipeline tracking?", a:`Oliver is having a strong week:

• 4 active deals, $585K total pipeline.
• Won Anderson ($45K) Wed after handling a price objection cleanly.
• Ridgeview Surgical progressed Discovery → Qualification after FD surfaced.
• Kingsley Family FDA blocker resolved same-day.
• Archer qualified Friday with Mon proposal commitment.

Compliance 88%, follow-up rate 100% this week. He's on track for a 110% quarter if Ridgeview and Kingsley Family close in Q2.` },
    'at-risk': { q:"Which deals are at risk this week?", a:`2 deals flagged:

1. Alderwood Medical · $120K · Sara — 5 days no buyer response since proposal sent. Pattern matches her historical drop-off behavior. Coaching prompt queued for Monday.

2. Kingsley Family Hospital · $280K · Oliver — was at risk before Mon, now stable. FDA cert sent today resolved the procurement blocker. Watching for FD response in next 48h.` },
    'compliance': { q:"Show me team compliance trends", a:`Team avg compliance: 85% (↑ 3% week-over-week)

• Kevin: 95% — top performer, every brief used, every follow-up on time.
• Oliver: 88% — consistent, slight drop on pre-call brief usage.
• Sara: 72% — pre-call brief usage at 65% is the gap. This correlates with deals stalling at proposal stage.

Trend: team compliance up since Silni rolled out across all reps. Sara is the outlier — coaching plan in motion.` },
    'compare': { q:"Compare Kevin and Oliver's win rates", a:`Last 90 days:

• Kevin: 47% win rate · avg cycle 41d · avg deal $215K
• Oliver: 38% win rate · avg cycle 49d · avg deal $145K

Kevin runs larger, longer-tail enterprise deals with stronger close discipline. Oliver has higher deal velocity but smaller average size.

They're complementary — different ICPs. Don't normalize them.` },
  };

  function renderAskSilni(){
    if(!M.chatLog.length){
      M.chatLog.push({who:'rachel', text:SCRIPTED['sara-alriyadh'].q});
      M.chatLog.push({who:'silni', text:SCRIPTED['sara-alriyadh'].a});
    }
    return `
      <div class="m-asksilni">
        <div class="m-as-thread" id="m-as-thread"></div>
        <div class="m-as-suggestions">
          <button class="m-sugg" onclick="MGR.askSilni('oliver-pipeline')">How is Oliver's pipeline tracking?</button>
          <button class="m-sugg" onclick="MGR.askSilni('at-risk')">Which deals are at risk this week?</button>
          <button class="m-sugg" onclick="MGR.askSilni('compliance')">Show me team compliance trends</button>
          <button class="m-sugg" onclick="MGR.askSilni('compare')">Compare Kevin and Oliver's win rates</button>
        </div>
        <div class="ask-input-wrap">
          <input id="m-as-i" placeholder="Ask anything about your team..." />
          <button class="ask-send-btn" aria-label="Send" onclick="MGR.toast('Pre-scripted demo — try the suggestion chips above')">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12L20 5l-4.5 14.5L11.5 14 5 12z"/><path d="M11.5 14L20 5"/></svg>
          </button>
        </div>
      </div>
    `;
  }
  function hydrateAskSilni(){
    const t = document.getElementById('m-as-thread');
    if(!t) return;
    t.innerHTML = M.chatLog.map(m=>`
      <div class="m-as-msg ${m.who}">
        <div class="m-as-av ${m.who}" aria-label="${m.who==='rachel'?'Rachel':'Silni'}">${m.who==='rachel'?'RS':'S'}</div>
        <div class="m-as-bubble">${escapeHtml(m.text).replace(/\n/g,'<br>')}</div>
      </div>`).join('');
    t.scrollTop = t.scrollHeight;
  }
  function askSilni(key){
    const s = SCRIPTED[key];
    if(!s) return;
    M.chatLog.push({who:'rachel', text:s.q});
    hydrateAskSilni();
    setTimeout(()=>{
      M.chatLog.push({who:'silni', text:s.a});
      hydrateAskSilni();
    }, 600);
  }
  function openInAskSilni(id){
    const d = DEALS.find(x=>x.id===id);
    closeDeal();
    switchTab('asksilni');
    setTimeout(()=>{
      const inp = document.getElementById('m-as-i');
      if(inp){ inp.value = `Tell me about ${d.name}`; inp.focus(); }
      // Auto-trigger Silni response
      M.chatLog.push({who:'rachel', text:`Tell me about ${d.name}`});
      hydrateAskSilni();
      setTimeout(()=>{
        M.chatLog.push({who:'silni', text:takeFor(id) + '\n\n' + insightFor(id)});
        hydrateAskSilni();
        const inp2 = document.getElementById('m-as-i'); if(inp2) inp2.value = '';
      }, 600);
    }, 60);
  }

  /* ========== TOAST ========== */
  function showToast(msg){
    const t = document.getElementById('m-toast');
    if(!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(()=>t.classList.remove('show'), 3200);
  }

  /* ========== REP-SIDE NOTE SYNC ========== */
  function syncNotesToRep(){
    // Stash on window so the rep view can read on next render
    window.__managerNotes = M.notes.slice();
    // Dispatch a custom event the rep view listens for
    window.dispatchEvent(new CustomEvent('silni:manager-notes-updated', { detail: M.notes.slice() }));
  }

  function closeAnyDrawer(){
    if(window.MGR_LEADS && window.MGR_LEADS._state && window.MGR_LEADS._state.leadDrawerId){
      window.MGR_LEADS.closeDrawer();
    } else {
      closeDeal();
    }
  }

  /* ========== EXPORT ========== */
  window.MGR = {
    mount,
    switchTab,
    openDeal,
    closeDeal,
    closeAnyDrawer,
    setStageFilter, setRepFilter, setRiskFilter, filterStage, setFunnelSort,
    openNoteComposer, sendNoteFromTable, sendDealNote,
    viewRepDeals,
    askSilni, openInAskSilni,
    toast: showToast,
    _internal: { M, DEALS, REPS, STAGES, STAGE_LABEL, escapeHtml, syncNotesToRep },
  };
})();
