/* ============================================================
   MANAGER EXTENSIONS — Campaigns, Forecast, Insights, Rules,
   Team workload + reassignment, Reports detail panels
   Loaded after manager-view.js. Reads MGR._internal.
   ============================================================ */
(function(){
  const MX = {};
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  /* ------------------------------------------------------------
     STATE — kept in JS, no storage
     ------------------------------------------------------------ */
  const X = {
    // Campaigns
    campaigns: [
      { id:'c1', name:'Q2 Healthcare Outreach',        owner:'oliver',   status:'active',   sent:47, opens:28, openPct:60, replies:9,  replyPct:19, deals:3, last:'2h ago',     tpl:'Hi {name},\n\nNoticed {company} is expanding into Vision 2030 healthcare partnerships. We helped Anderson and Kingsley Family stand up procurement-ready CRM in under 6 weeks.\n\nWorth a 20-min look next week?\n\n— {rep}' },
      { id:'c2', name:'Manufacturing Re-engagement',   owner:'kevin', status:'active',   sent:32, opens:19, openPct:59, replies:6,  replyPct:19, deals:2, last:'Yesterday',  tpl:'Hi {name},\n\nWe spoke last quarter about the Northwind line refresh. Things may have shifted — want to share two case studies from similar manufacturing accounts that closed Q1.\n\nOpen to reconnect?\n\n— {rep}' },
      { id:'c3', name:'HR Tech Inbound Nurture',       owner:'sara',   status:'paused',   sent:15, opens:8,  openPct:53, replies:1,  replyPct:7,  deals:0, last:'3 days ago', tpl:'Hi {name},\n\nThanks for the demo request. Quick read on what most HR-tech buyers ask in their first call: integration depth, rollout time, and exec reporting. Happy to walk through.\n\n— {rep}' },
      { id:'c4', name:'Q1 Win-back Sequence',          owner:'oliver',   status:'complete', sent:89, opens:51, openPct:57, replies:14, replyPct:16, deals:5, last:'Apr 10',    tpl:'Hi {name},\n\nIt\'s been a quarter since we spoke. A lot has changed on our end — most relevant: faster procurement cycle and arabic-first reporting.\n\nWorth a fresh look?\n\n— {rep}' },
      { id:'c5', name:'Healthcare Modernization Targeted',    owner:'kevin', status:'active',   sent:22, opens:14, openPct:64, replies:5,  replyPct:23, deals:1, last:'4h ago',    tpl:'Hi {name},\n\nVision 2030 procurement deadlines hit Q3 for most healthcare and logistics groups. We\'re seeing a clear pattern in what gets approved vs. delayed.\n\n15 minutes to walk through?\n\n— {rep}' },
      { id:'c6', name:'Helix Inbound Follow-up',       owner:'oliver',   status:'active',   sent:4,  opens:4,  openPct:100,replies:2,  replyPct:50, deals:1, last:'17m ago',   tpl:'Hi {name},\n\nGreat to see your team on the demo. Sending the procurement-ready summary you asked about + the Kingsley Family case study.\n\nLet me know what surfaces.\n\n— {rep}' },
    ],
    // Forecast period
    forecastPeriod: 'this-month',
    // Rules
    rules: [
      { id:'r1', name:'Lead silence threshold',           desc:'If a lead has no contact for 5 days, automatically remind the rep and queue a re-engagement message.', active:true,  affects:'All reps', stat:'4 reminders sent this week' },
      { id:'r2', name:'Discovery → Qualification gate',   desc:'Deals cannot move to Qualification stage without an identified economic buyer.',                       active:true,  affects:'All reps', stat:'Blocked 2 stage advances last week' /* count-driven copy below preserved */ },
      { id:'r3', name:'Maximum proposal turnaround',      desc:'Proposals must be sent within 48 hours of a confirmed request. Silni will draft and queue.',           active:true,  affects:'All reps', stat:'100% compliance last 30 days' },
      { id:'r4', name:'Pre-call brief mandatory ≥ $50K',  desc:'Deals valued $50K+ require a pre-call brief before any meeting. Silni auto-generates.',                active:true,  affects:'All reps', stat:'95% compliance last 30 days' },
      { id:'r5', name:'Dormant lead cleanup',             desc:'Leads with no activity for 60 days move to Cold Storage and stop appearing in active pipeline.',       active:false, affects:'All reps', stat:'Paused since Mar 12' },
      { id:'r6', name:'Manager comment SLA',              desc:'Manager comments on deals are surfaced to reps within 1 hour during business hours.',                  active:true,  affects:'All reps', stat:'Avg surface time: 8 minutes' },
    ],
    // Workload (live — reassignment mutates this)
    workload: { oliver:585, sara:120, kevin:890 },
    capacity: { oliver:975, sara:400, kevin:810 },
    // Reassignment candidates
    reassignDeals: [
      { id:'rc1', name:'Lakeshore Cargo Solutions',    val:'$180K', stage:'Qualification', reason:'Kevin\'s bandwidth is 110%. Sara has capacity and matches the industry.' },
      { id:'rc2', name:'Pioneer Energy Subcontractor',      val:'$310K', stage:'Discovery',     reason:'Sara has experience with energy-sector deals.' },
      { id:'rc3', name:'Tahoe Logistics',           val:'$95K',  stage:'Discovery',     reason:'Smaller deal that could fit Sara\'s current load.' },
    ],
    reassigned: new Set(),
    // Editing UI state
    openCampaign: null,
    editingTpl: false,
    openRule: null,
    openReport: null,
    reassignTo: null,
  };

  /* ------------------------------------------------------------
     1. CAMPAIGNS
     ------------------------------------------------------------ */
  function renderCampaigns(){
    const I = window.MGR._internal;
    const totalActive = X.campaigns.filter(c=>c.status==='active').length;
    const avgOpen = Math.round(X.campaigns.reduce((a,c)=>a+c.openPct,0)/X.campaigns.length);
    const avgReply = Math.round(X.campaigns.reduce((a,c)=>a+c.replyPct,0)/X.campaigns.length);
    const dealsM = X.campaigns.reduce((a,c)=>a+c.deals,0);
    const statusPill = s => `<span class="m-status-pill ${s==='active'?'green':s==='paused'?'amber':'gray'}">${s[0].toUpperCase()+s.slice(1)}</span>`;
    return `
      <div class="m-row-spread">
        <div class="m-section-h" style="margin-top:0">Active campaigns</div>
        <button class="btn-primary mx-soon" title="Custom campaign creation coming soon" onclick="MGR_EXT.toast('Custom creation is coming in v3. For this demo, edit existing campaigns.')">+ New campaign <span class="mx-soon-pill">SOON</span></button>
      </div>
      <div class="m-stats">
        ${stat(totalActive,'Active campaigns','—')}
        ${stat(avgOpen+'%','Open rate avg','+3% vs last month','up')}
        ${stat(avgReply+'%','Response rate avg','+2% vs last month','up')}
        ${stat(dealsM,'Deals generated','this month')}
      </div>
      <div class="m-card m-table-wrap">
        <table class="m-table">
          <thead><tr>
            <th>Campaign</th><th>Owner</th><th>Status</th><th>Sent</th><th>Opens</th><th>Replies</th><th>Deals</th><th>Last update</th><th></th>
          </tr></thead>
          <tbody>
            ${X.campaigns.map(c=>{
              const r = I.REPS[c.owner];
              const action = c.status==='active' ? `<button class="m-chip" onclick="event.stopPropagation();MGR_EXT.toggleCampaign('${c.id}')">Pause</button>`
                           : c.status==='paused' ? `<button class="m-chip" onclick="event.stopPropagation();MGR_EXT.toggleCampaign('${c.id}')">Resume</button>`
                           : `<button class="m-chip" onclick="event.stopPropagation();MGR_EXT.openCamp('${c.id}')">View results</button>`;
              return `<tr class="m-row clickable" onclick="MGR_EXT.openCamp('${c.id}')">
                <td><strong>${esc(c.name)}</strong></td>
                <td>${r.name.split(' ')[0]}</td>
                <td>${statusPill(c.status)}</td>
                <td>${c.sent}</td>
                <td>${c.opens} <span class="m-sub2">(${c.openPct}%)</span></td>
                <td>${c.replies} <span class="m-sub2">(${c.replyPct}%)</span></td>
                <td>${c.deals}</td>
                <td class="m-sub2">${c.last}</td>
                <td><button class="m-chip" onclick="event.stopPropagation();MGR_EXT.openCamp('${c.id}')">Edit</button> ${action}</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function campaignDrawerHTML(c){
    const I = window.MGR._internal;
    const r = I.REPS[c.owner];
    const steps = [
      { n:1, name:'Initial outreach',                 timing:'Day 0',  sent:c.sent,           opens:c.opens, replies:c.replies },
      { n:2, name:'Follow-up if no reply',            timing:'+ 3 days', sent:Math.round(c.sent*0.81), opens:Math.round(c.opens*0.79), replies:Math.round(c.replies*0.56) },
      { n:3, name:'Value content',                    timing:'+ 7 days', sent:Math.round(c.sent*0.7), opens:Math.round(c.opens*0.68), replies:Math.round(c.replies*0.33) },
      { n:4, name:'Final check-in',                   timing:'+ 14 days', sent:0, opens:0, replies:0, pending:true },
    ];
    const sparkVals = [10,18,28,32,38,c.openPct,c.openPct-4,c.replyPct+10,c.replyPct];
    const stPill = s => `<span class="m-status-pill ${s==='active'?'green':s==='paused'?'amber':'gray'}">${s[0].toUpperCase()+s.slice(1)}</span>`;
    const recent = [
      ['📤', `Step 2 sent to David Chen`, '17m ago'],
      ['📩', `Reply received from Laura Reed`, '1h ago'],
      ['✓',  `Step 1 opened by Marcus Reid`, '3h ago'],
      ['📤', `Step 1 sent to 4 new leads`, 'Yesterday'],
      ['✓',  `Step 1 opened by Dr. Morgan`, 'Yesterday'],
    ];
    return `
      <div class="m-drawer-h">
        <div>
          <h2>${esc(c.name)}</h2>
          <div class="m-sub">${stPill(c.status)} · Owner: ${r.name} · Last update ${c.last}</div>
        </div>
        <button class="m-close-x" onclick="MGR_EXT.closeCamp()">✕</button>
      </div>
      <div class="m-drawer-body">
        <div class="m-stat-grid">
          <div class="m-cell"><div class="l">Sent</div><div class="v">${c.sent}</div></div>
          <div class="m-cell"><div class="l">Opened</div><div class="v">${c.opens} <span class="m-sub2">(${c.openPct}%)</span></div></div>
          <div class="m-cell"><div class="l">Replied</div><div class="v">${c.replies} <span class="m-sub2">(${c.replyPct}%)</span></div></div>
          <div class="m-cell"><div class="l">Deals generated</div><div class="v">${c.deals}</div></div>
        </div>

        <div class="m-section-h-sm">Engagement over time</div>
        <div class="mx-engagement">
          ${window.MGR_VIZ && window.MGR_VIZ.engagementChart ? window.MGR_VIZ.engagementChart() : ''}
        </div>

        <div class="m-section-h-sm">Sequence steps</div>
        <div class="mx-steps">
          ${steps.map(s=>`
            <div class="mx-step ${s.pending?'pending':''}">
              <div class="mx-step-n">${s.n}</div>
              <div class="mx-step-body">
                <div class="mx-step-name">${s.name}</div>
                <div class="m-sub2">${s.timing} · ${s.pending?'Pending — not yet triggered':`Sent to ${s.sent} · Opened by ${s.opens} · Replied ${s.replies}`}</div>
              </div>
              ${s.n===1?`<button class="m-chip" onclick="MGR_EXT.toggleTpl()">${X.editingTpl?'Close':'Edit'}</button>`:''}
            </div>
          `).join('')}
        </div>

        <div class="mx-tpl ${X.editingTpl?'open':''}">
          <div class="m-section-h-sm">Step 1 message template</div>
          ${X.editingTpl
            ? `<textarea id="mx-tpl-${c.id}" class="mx-tpl-area" rows="9">${esc(c.tpl)}</textarea>
               <div class="mx-tpl-foot">
                 <button class="m-chip" onclick="MGR_EXT.toggleTpl()">Cancel</button>
                 <button class="btn-primary" onclick="MGR_EXT.saveTpl('${c.id}')">Save changes — applies to all reps</button>
               </div>`
            : `<div class="mx-tpl-ro">${esc(c.tpl)}</div>`}
        </div>

        <div class="m-section-h-sm">Recent activity</div>
        <div class="m-card m-feed">
          ${recent.map(([i,t,w])=>`<div class="m-feed-row"><div class="m-feed-i">${i}</div><div class="m-feed-t">${t}</div><div class="m-feed-w">${w}</div></div>`).join('')}
        </div>
      </div>
      <div class="m-drawer-foot">
        ${c.status==='active'
          ? `<button class="btn-primary" onclick="MGR_EXT.toggleCampaign('${c.id}')">Pause campaign</button>`
          : c.status==='paused'
          ? `<button class="btn-primary" onclick="MGR_EXT.toggleCampaign('${c.id}')">Resume campaign</button>`
          : `<button class="btn-primary" onclick="MGR_EXT.toast('Campaign complete.')">View full results</button>`}
        <button class="m-chip" onclick="MGR_EXT.toast('Sequence editor opens here.')">Edit sequence</button>
      </div>
    `;
  }

  MX.openCamp = id => {
    X.openCampaign = id;
    X.editingTpl = false;
    showDrawer(campaignDrawerHTML(X.campaigns.find(c=>c.id===id)));
  };
  MX.closeCamp = () => { X.openCampaign = null; X.editingTpl = false; hideDrawer(); };
  MX.toggleTpl = () => {
    X.editingTpl = !X.editingTpl;
    const c = X.campaigns.find(c=>c.id===X.openCampaign);
    showDrawer(campaignDrawerHTML(c));
  };
  MX.saveTpl = id => {
    const ta = $('mx-tpl-'+id);
    const c = X.campaigns.find(c=>c.id===id);
    if(ta) c.tpl = ta.value;
    X.editingTpl = false;
    showDrawer(campaignDrawerHTML(c));
    toast('Template updated. New sends will use this version.');
  };
  MX.toggleCampaign = id => {
    const c = X.campaigns.find(c=>c.id===id);
    if(c.status==='active') { c.status='paused'; toast('Campaign paused.'); }
    else if(c.status==='paused') { c.status='active'; toast('Campaign resumed.'); }
    if(X.openCampaign===id) showDrawer(campaignDrawerHTML(c));
    rerender();
  };

  /* ------------------------------------------------------------
     2. FORECAST
     ------------------------------------------------------------ */
  const FORECAST_DEALS = [
    { name:'Helix Robotics',           owner:'oliver',   stage:'Closing',       val:78,  prob:90, close:'May 12',      conf:'green' },
    { name:'Anderson Clinic',           owner:'oliver',   stage:'Won',           val:45,  prob:100, close:'Apr 23',     conf:'green' },
    { name:'Kingsley Family Hospital',     owner:'oliver',   stage:'Proposal',      val:280, prob:55, close:'Late May',    conf:'amber' },
    { name:'Ridgeview Surgical',        owner:'oliver',   stage:'Qualification', val:180, prob:45, close:'May 28',      conf:'amber' },
    { name:'Northwind Manufacturing',  owner:'kevin', stage:'Proposal',      val:95,  prob:50, close:'May 22',      conf:'amber' },
    { name:'Pioneer Energy Subcontractor',     owner:'kevin', stage:'Discovery',     val:310, prob:25, close:'Early June',  conf:'red'   },
    { name:'Brightline Studio',        owner:'sara',   stage:'Closing',       val:42,  prob:88, close:'May 18',      conf:'green' },
    { name:'Cedar Logistics',          owner:'sara',   stage:'Qualification', val:120, prob:40, close:'May 30',      conf:'amber' },
    { name:'Tahoe Logistics',          owner:'kevin', stage:'Discovery',     val:95,  prob:30, close:'Late May',    conf:'red'   },
  ];

  function renderForecast(){
    const total = FORECAST_DEALS.reduce((a,d)=>a+d.val*d.prob/100,0);
    // Buckets
    const committed = FORECAST_DEALS.filter(d=>d.prob>=80).reduce((a,d)=>a+d.val,0);
    const likely    = FORECAST_DEALS.filter(d=>d.prob>=50 && d.prob<80).reduce((a,d)=>a+d.val,0);
    const bestCase  = FORECAST_DEALS.filter(d=>d.prob>=20 && d.prob<50).reduce((a,d)=>a+d.val,0);
    const periods = [['this-month','This month'],['next-month','Next month'],['this-quarter','This quarter'],['custom','Custom range']];
    const accuracy = [
      ['Nov', 380, 362, 95],
      ['Dec', 410, 425, 96],
      ['Jan', 290, 245, 84],
      ['Feb', 355, 370, 96],
      ['Mar', 445, 410, 92],
      ['Apr', 510, null, null],
    ];
    const accColor = p => p===null?'gray':p>=95?'green':p>=90?'blue':p>=85?'amber':'red';
    return `
      <div class="mx-period">
        ${periods.map(([k,l])=>`<button class="m-fchip ${X.forecastPeriod===k?'on':''}" onclick="MGR_EXT.setPeriod('${k}')">${l}</button>`).join('')}
      </div>

      <div class="m-card mx-headline">
        <div class="mx-headline-l">
          <div class="m-sub">Forecast for May 2025</div>
          <div class="mx-headline-v">$${Math.round(total)}K</div>
          <div class="m-sub">Confidence: 78%</div>
          <div class="mx-conf-bar">
            <div class="mx-conf-seg green" style="width:34%"></div>
            <div class="mx-conf-seg blue"  style="width:51%"></div>
            <div class="mx-conf-seg gray"  style="width:15%"></div>
          </div>
          <div class="mx-conf-legend">
            <span><i class="dot green"></i>Committed</span>
            <span><i class="dot blue"></i>Pipeline</span>
            <span><i class="dot gray"></i>Best case</span>
          </div>
        </div>
        <div class="mx-headline-r">
          <div class="mx-bk-row"><div class="mx-bk-l">Committed</div><div class="mx-bk-v">$${committed}K</div><div class="m-sub2">Deals at 80%+ probability</div></div>
          <div class="mx-bk-row"><div class="mx-bk-l">Likely</div><div class="mx-bk-v">$${likely}K</div><div class="m-sub2">Deals at 50–80%</div></div>
          <div class="mx-bk-row"><div class="mx-bk-l">Best case</div><div class="mx-bk-v">$${bestCase}K</div><div class="m-sub2">Deals at 20–50%</div></div>
        </div>
      </div>

      <div class="m-section-h">Deals in this forecast</div>
      <div class="m-card m-table-wrap">
        <table class="m-table">
          <thead><tr>
            <th>Deal</th><th>Owner</th><th>Stage</th><th>Value</th><th>Win probability</th><th>Expected close</th><th>Confidence</th>
          </tr></thead>
          <tbody>
            ${FORECAST_DEALS.map(d=>{
              const r = window.MGR._internal.REPS[d.owner];
              const probColor = d.prob>=80?'green':d.prob>=50?'blue':d.prob>=30?'amber':'red';
              return `<tr title="Confidence based on stage progression speed, stakeholder engagement, and similar historical deals.">
                <td><strong>${esc(d.name)}</strong></td>
                <td>${r.name.split(' ')[0]}</td>
                <td>${d.stage}</td>
                <td>$${d.val}K</td>
                <td><div class="mx-prob"><div class="mx-prob-bg"><div class="mx-prob-fg ${probColor}" style="width:${d.prob}%"></div></div><span>${d.prob}%</span></div></td>
                <td>${d.close}</td>
                <td><span class="m-status-dot ${d.conf}"></span> ${d.conf==='green'?'High':d.conf==='amber'?'Medium':'Low'}</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>

      <div class="m-section-h">Forecast accuracy · last 6 months</div>
      ${window.MGR_VIZ && window.MGR_VIZ.accuracyTwoCol ? window.MGR_VIZ.accuracyTwoCol([
        {m:'Nov', f:380, a:362},
        {m:'Dec', f:410, a:425},
        {m:'Jan', f:290, a:245},
        {m:'Feb', f:355, a:370},
        {m:'Mar', f:445, a:410},
        {m:'Apr', f:510, a:null},
      ]) : ''}
      <div class="m-section-h">Forecast risks</div>
      <div class="m-card mx-risks">
        <div class="mx-risk-row" onclick="MGR.openDeal('kf')">
          <div><strong>Kingsley Family Hospital</strong> ($280K) — slipping risk: <span class="risk-hi">HIGH</span>. Procurement timeline uncertain. May push to Q3.</div>
          <button class="m-chip">Open deal →</button>
        </div>
        <div class="mx-risk-row" onclick="MGR_EXT.toast('Northwind drawer would open here.')">
          <div><strong>Northwind Manufacturing</strong> ($95K) — slipping risk: <span class="risk-md">MEDIUM</span>. Decision committee growing.</div>
          <button class="m-chip">Open deal →</button>
        </div>
      </div>
    `;
  }
  MX.setPeriod = p => { X.forecastPeriod=p; rerender(); };

  /* ------------------------------------------------------------
     3. INSIGHTS
     ------------------------------------------------------------ */
  const PATTERNS_WIN = [
    ['Champion + economic buyer engaged before proposal',     'Won deals where both stakeholders were activated before sending a proposal closed 2.3x faster.', '9 of 12', 'Anderson Clinic'],
    ['Pre-call brief used in qualification call',             'Reps who reviewed the pre-call brief had 47% better qualification scores.',                       '11 of 12','Brightline Studio'],
    ['Objection handled within 24 hours',                     'Deals with same-day objection responses converted 3.1x more often than those with 3+ day delays.','10 of 12','Cedar Logistics'],
    ['Re-engagement after silence under 10 days',             'Re-engaging silent leads within 10 days recovered 60% of opportunities.',                         '8 of 12', 'Helix Robotics'],
    ['Follow-up cadence: 3+ touches per week in negotiation', 'Deals with high cadence in negotiation closed 78% of the time.',                                  '9 of 12', 'Anderson Clinic'],
  ];
  const PATTERNS_LOSS = [
    ['Skipped qualification, jumped to proposal',                       'Lost deals where qualification was skipped lost 4x more often.',                                                   '5 of 7', 'Alderwood Medical'],
    ['No economic buyer engagement before pricing',                     'Lost deals introduced pricing without engaging the economic buyer.',                                               '6 of 7', 'Tahoe Distribution'],
    ['5+ day silence without proactive re-engagement',                  'Deals that went silent for 5+ days without follow-up had a 78% loss rate.',                                        '4 of 7', 'Bayside Trading'],
    ['Single-stakeholder deal turned multi-stakeholder mid-cycle',      'Deals where new stakeholders surfaced late lost 70% of the time.',                                                 '4 of 7', 'NorthGate Industries'],
    ['Price discussion before value confirmation',                      'Lost deals introduced price before pain was confirmed.',                                                            '5 of 7', 'Meridian Holdings'],
  ];
  const CLOSED_DEALS = [
    { id:'cd1', name:'Anderson Clinic',        owner:'oliver',   outcome:'won',  val:'$45K',  cycle:'34 days', line:'Strong stakeholder map; champion + EB engaged in week 2.' },
    { id:'cd2', name:'Brightline Studio',     owner:'sara',   outcome:'won',  val:'$42K',  cycle:'21 days', line:'Pre-call brief tightened qualification; closed in one cycle.' },
    { id:'cd3', name:'Cedar Logistics',       owner:'sara',   outcome:'won',  val:'$28K',  cycle:'18 days', line:'Same-day objection handling preserved momentum.' },
    { id:'cd4', name:'Helix Robotics',        owner:'oliver',   outcome:'won',  val:'$78K',  cycle:'29 days', line:'Re-engaged after 8 days silence — recovered.' },
    { id:'cd5', name:'Alderwood Medical',     owner:'sara',   outcome:'lost', val:'$120K', cycle:'47 days', line:'Skipped qualification; pricing surfaced before value anchor.' },
    { id:'cd6', name:'Tahoe Distribution',    owner:'kevin', outcome:'lost', val:'$45K',  cycle:'52 days', line:'Economic buyer never engaged; deal stalled at proposal.' },
    { id:'cd7', name:'NorthGate Industries',  owner:'kevin', outcome:'lost', val:'$15K',  cycle:'38 days', line:'New stakeholders surfaced in week 5; lost momentum.' },
    { id:'cd8', name:'Meridian Holdings',      owner:'oliver',   outcome:'lost', val:'$32K',  cycle:'29 days', line:'Price introduced before pain confirmed.' },
  ];

  function renderInsights(){
    const won = CLOSED_DEALS.filter(d=>d.outcome==='won').length;
    const lost = CLOSED_DEALS.filter(d=>d.outcome==='lost').length;
    const wonVal = '$310K', lostVal = '$180K';
    const wonTotal = 12, lostTotal = 7;
    const winRate = Math.round(wonTotal/(wonTotal+lostTotal)*100); // 63%
    const wonW = wonTotal/(wonTotal+lostTotal)*100;
    return `
      <div class="m-row-spread">
        <div>
          <div class="m-section-h" style="margin-top:0">Win/Loss insights</div>
          <div class="m-sub">AI analysis of all closed deals · last 90 days</div>
        </div>
      </div>

      <div class="m-card mx-winratio">
        <div class="mx-winratio-bar">
          <div class="mx-wr-seg won"  style="width:${wonW}%">Won · ${wonTotal} deals · ${wonVal}</div>
          <div class="mx-wr-seg lost" style="width:${100-wonW}%">Lost · ${lostTotal} deals · ${lostVal}</div>
        </div>
        <div class="mx-winratio-foot">
          <div><strong>Win rate: ${winRate}%</strong> <span class="m-stat-d up">↑ 5% vs last quarter</span></div>
          <div class="m-sub2">19 closed deals · last 90 days</div>
        </div>
      </div>

      <div class="headline-insight">
        <div class="icon">S</div>
        <div class="text">
          <div class="label">MOST PREDICTIVE PATTERN</div>
          <h4>Champion + economic buyer engaged before proposal — present in 9 of 12 won deals.</h4>
        </div>
      </div>

      <div class="m-section-h">What's working</div>
      <div class="pattern-grid">
        ${(()=>{
          const byName = {}; CLOSED_DEALS.forEach(d=> byName[d.name]=d.id);
          const wonCounts = [9,11,10,8,9];
          return PATTERNS_WIN.map((p,i)=>{
            const on = wonCounts[i], total = 12;
            const exId = byName[p[3]];
            const click = exId ? `onclick="event.stopPropagation();MGR_EXT.openClosedDeal('${exId}')"` : '';
            const dots = Array.from({length:total},(_,k)=>`<span class="d ${k<on?'on':''}"></span>`).join('');
            return `
              <div class="pattern-card won">
                <div class="pc-title">${esc(p[0])}</div>
                <div class="pc-desc">${esc(p[1])}</div>
                <div class="pc-foot">
                  <div class="dot-viz won">${dots}<span class="count">${on} of ${total} won deals</span></div>
                  <button class="pc-pill" ${click}>${esc(p[3])}</button>
                </div>
              </div>`;
          }).join('');
        })()}
      </div>

      <div class="m-section-h">What's not working</div>
      <div class="pattern-grid">
        ${(()=>{
          const byName = {}; CLOSED_DEALS.forEach(d=> byName[d.name]=d.id);
          const lostCounts = [5,6,4,4,5];
          return PATTERNS_LOSS.map((p,i)=>{
            const on = lostCounts[i], total = 7;
            const exId = byName[p[3]];
            const click = exId ? `onclick="event.stopPropagation();MGR_EXT.openClosedDeal('${exId}')"` : '';
            const dots = Array.from({length:total},(_,k)=>`<span class="d ${k<on?'on':''}"></span>`).join('');
            return `
              <div class="pattern-card lost">
                <div class="pc-title">${esc(p[0])}</div>
                <div class="pc-desc">${esc(p[1])}</div>
                <div class="pc-foot">
                  <div class="dot-viz lost">${dots}<span class="count">${on} of ${total} lost deals</span></div>
                  <button class="pc-pill" ${click}>${esc(p[3])}</button>
                </div>
              </div>`;
          }).join('');
        })()}
      </div>

      <div class="m-section-h">Closed deals · 19 in last 90 days</div>
      <div class="m-card m-table-wrap">
        <table class="m-table">
          <thead><tr><th>Deal</th><th>Owner</th><th>Outcome</th><th>Value</th><th>Cycle</th><th>Silni's analysis</th><th></th></tr></thead>
          <tbody>
            ${CLOSED_DEALS.map(d=>{
              const r = window.MGR._internal.REPS[d.owner];
              return `<tr>
                <td><strong>${esc(d.name)}</strong></td>
                <td>${r.name.split(' ')[0]}</td>
                <td><span class="m-status-pill ${d.outcome==='won'?'green':'red'}">${d.outcome[0].toUpperCase()+d.outcome.slice(1)}</span></td>
                <td>${d.val}</td>
                <td>${d.cycle}</td>
                <td class="m-sub2">${esc(d.line)}</td>
                <td><button class="m-chip" onclick="MGR_EXT.openClosedDeal('${d.id}')">View →</button></td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function closedDealHTML(d){
    const r = window.MGR._internal.REPS[d.owner];
    const isLost = d.outcome==='lost';
    return `
      <div class="m-drawer-h">
        <div>
          <h2>${esc(d.name)}</h2>
          <div class="m-sub"><span class="m-status-pill ${isLost?'red':'green'}">${d.outcome.toUpperCase()}</span> · ${d.val} · ${d.cycle} · ${r.name}</div>
        </div>
        <button class="m-close-x" onclick="MGR_EXT.closeClosedDeal()">✕</button>
      </div>
      <div class="m-drawer-body">
        ${isLost ? `
          <div class="m-section-h-sm">Why we lost it</div>
          <div class="m-card mx-loss-body">
            <p>${r.name.split(' ')[0]} identified the right pain point in week 1 (CRM visibility gap). Quick first call. But:</p>
            <ul>
              <li>Skipped formal qualification — moved straight to proposal</li>
              <li>Procurement team wasn't engaged until week 5 (too late)</li>
              <li>When pricing was raised in week 6, no value anchor was established</li>
              <li>Lost to a competitor offering 12% lower pricing</li>
            </ul>
          </div>
          <div class="m-section-h-sm">What would have helped</div>
          <div class="m-card">
            <ul>
              <li>Run discovery for one more cycle to identify the procurement contact</li>
              <li>Send TCO comparison before pricing came up</li>
              <li>Engage IT director earlier (he influenced the final decision)</li>
            </ul>
          </div>
          <div class="m-section-h-sm">Coaching opportunity</div>
          <div class="m-card mx-coach">
            <em>${r.name.split(' ')[0]}'s pattern of skipping qualification is consistent across 3 lost deals. Recommended focus.</em>
          </div>
        ` : `
          <div class="m-section-h-sm">Why we won it</div>
          <div class="m-card mx-win-body">
            <ul>
              <li>Champion identified in week 1 — engagement maintained throughout</li>
              <li>Economic buyer activated before proposal stage</li>
              <li>Pre-call brief used; qualification was tight</li>
              <li>Same-day objection handling preserved momentum</li>
            </ul>
          </div>
          <div class="m-section-h-sm">What to repeat</div>
          <div class="m-card">
            <ul>
              <li>Stakeholder map exercise in week 1 — reusable template</li>
              <li>Pre-call brief discipline with quick reviews</li>
              <li>Cadence in negotiation: 3+ touches/week</li>
            </ul>
          </div>
        `}
      </div>
    `;
  }
  MX.openClosedDeal = id => { const d=CLOSED_DEALS.find(x=>x.id===id); showDrawer(closedDealHTML(d)); };
  MX.closeClosedDeal = () => hideDrawer();

  /* ------------------------------------------------------------
     4. RULES
     ------------------------------------------------------------ */
  const VIOLATIONS = [
    ['⚠','Sara skipped pre-call brief on Alderwood deal — flagged','2 days ago','warn'],
    ['✓','Oliver advanced to Qualification — economic buyer confirmed (FD Chen)','Yesterday','ok'],
    ['⚠','1 stage advance blocked: Kevin · Northwind · economic buyer not identified','3 days ago','warn'],
    ['✓','4 silence reminders auto-sent','This week','ok'],
    ['✓','Pre-call brief auto-generated for Helix Robotics','4 days ago','ok'],
  ];

  function renderRules(){
    return `
      <div class="m-row-spread">
        <div>
          <div class="m-section-h" style="margin-top:0">Team rules &amp; governance</div>
          <div class="m-sub">Define rules. Silni enforces them automatically.</div>
        </div>
        <button class="btn-primary mx-soon" title="Custom rule creation coming soon" onclick="MGR_EXT.toast('Custom creation is coming in v3. For this demo, edit existing rules.')">+ New rule <span class="mx-soon-pill">SOON</span></button>
      </div>

      <div class="mx-rules">
        ${X.rules.map(r=>`
          <div class="m-card mx-rule">
            <div class="mx-rule-h">
              <div>
                <div class="mx-rule-t">${esc(r.name)}</div>
                <div class="m-sub2">${esc(r.desc)}</div>
              </div>
              <span class="m-status-pill ${r.active?'green':'amber'}">${r.active?'Active':'Paused'}</span>
            </div>
            <div class="mx-rule-foot">
              <div class="m-sub2"><strong>Affects:</strong> ${esc(r.affects)} · ${esc(r.stat)}</div>
              <div class="mx-rule-actions">
                <button class="m-chip" onclick="MGR_EXT.editRule('${r.id}')">Edit</button>
                <button class="m-chip" onclick="MGR_EXT.toggleRule('${r.id}')">${r.active?'Pause':'Resume'}</button>
              </div>
            </div>
          </div>
        `).join('')}
      </div>

      <div class="m-section-h">Recent rule activity · last 7 days</div>
      <div class="m-card m-feed">
        ${VIOLATIONS.map(([i,t,w,k])=>`<div class="m-feed-row"><div class="m-feed-i ${k==='warn'?'warn':'ok'}">${i}</div><div class="m-feed-t">${t}</div><div class="m-feed-w">${w}</div></div>`).join('')}
      </div>
    `;
  }

  function ruleEditorHTML(r){
    return `
      <div class="m-drawer-h">
        <div>
          <h2>Edit rule</h2>
          <div class="m-sub">${esc(r.name)} · <span class="m-status-pill ${r.active?'green':'amber'}">${r.active?'Active':'Paused'}</span></div>
        </div>
        <button class="m-close-x" onclick="MGR_EXT.closeRule()">✕</button>
      </div>
      <div class="m-drawer-body">
        <div class="mx-form">
          <label>Rule name<input type="text" id="mx-rl-name" value="${esc(r.name)}" /></label>
          <label>Description<textarea id="mx-rl-desc" rows="3">${esc(r.desc)}</textarea></label>
          <label>Trigger condition
            <select>
              <option>Lead silence &gt; X days</option>
              <option>Stage transition</option>
              <option>Deal value threshold</option>
              <option>Proposal turnaround</option>
              <option>Activity rate</option>
            </select>
          </label>
          <label>Threshold value<input type="number" value="5" /></label>
          <label>Action
            <select>
              <option>Remind rep</option>
              <option>Block transition</option>
              <option>Queue message</option>
              <option>Notify manager</option>
            </select>
          </label>
          <label>Apply to
            <div class="mx-chips">
              <span class="m-fchip on">All reps</span>
              <span class="m-fchip">Specific reps</span>
              <span class="m-fchip">Specific deal types</span>
            </div>
          </label>
        </div>
      </div>
      <div class="m-drawer-foot">
        <button class="btn-primary" onclick="MGR_EXT.saveRule('${r.id}')">Save changes</button>
        <button class="m-chip" onclick="MGR_EXT.closeRule()">Cancel</button>
      </div>
    `;
  }
  MX.editRule = id => { X.openRule=id; showDrawer(ruleEditorHTML(X.rules.find(r=>r.id===id))); };
  MX.closeRule = () => { X.openRule=null; hideDrawer(); };
  MX.saveRule = id => {
    const r = X.rules.find(r=>r.id===id);
    const nm = $('mx-rl-name'); const ds = $('mx-rl-desc');
    if(nm) r.name = nm.value; if(ds) r.desc = ds.value;
    hideDrawer(); rerender(); toast('Rule updated.');
  };
  MX.toggleRule = id => {
    const r = X.rules.find(r=>r.id===id); r.active = !r.active;
    rerender(); toast(`Rule ${r.active?'resumed':'paused'}.`);
  };

  /* ------------------------------------------------------------
     5. TEAM WORKLOAD + REASSIGNMENT
     ------------------------------------------------------------ */
  function teamWorkload(){
    const I = window.MGR._internal;
    const reps = ['oliver','sara','kevin'];
    const repData = reps.map(k=>{
      const r = I.REPS[k];
      const pct = Math.round(X.workload[k]/X.capacity[k]*100);
      return { id:k, init:(r.init||r.initials||r.name[0]), dot:(r.dot||''), name:r.name.split(' ')[0], pct, valueK:X.workload[k] };
    });
    // Find the max pct so the 100% line is positioned correctly (scale so max = 100% bar width)
    const maxPct = Math.max(110, ...repData.map(r=>r.pct));
    const pctOf100 = (100 / maxPct) * 100;  // % position of the 100%-capacity line
    const overflowing = X.workload.kevin/X.capacity.kevin*100 >= 100;
    const labelFor = pct => {
      if(pct >= 100) return { text:'Over capacity',   cls:'over' };
      if(pct <= 35)  return { text:'Under-utilized', cls:'under' };
      return { text:'Healthy load', cls:'ok' };
    };

    const rowHTML = (r,idx) => {
      const l = labelFor(r.pct);
      const fillW = Math.min(r.pct, maxPct) / maxPct * 100;
      // For over-capacity bars, build a hard-stop gradient at the 100% mark
      let fillStyle;
      if(r.pct >= 100){
        const stopAt = (pctOf100 / fillW) * 100;  // position of 100% line WITHIN the fill bar
        fillStyle = `width:${fillW}%;background:linear-gradient(to right, #22C55E 0%, #22C55E ${stopAt-1}%, #EF4444 ${stopAt}%, #DC2626 100%);`;
      } else if(r.pct < 35){
        fillStyle = `width:${fillW}%;background:linear-gradient(to right, #FDE68A, #F5C345);`;
      } else {
        fillStyle = `width:${fillW}%;background:linear-gradient(to right, #7DD3FC, #0EA5E9);`;
      }
      return `
        <div class="cap-row">
          <div class="cap-who">
            <span class="m-mini-av ${r.dot}">${r.init}</span>
            <span class="cap-name">${r.name}</span>
          </div>
          <div class="cap-track">
            ${idx===0 ? `<div class="cap-100-label" style="left:${pctOf100}%">100% CAPACITY</div>` : ''}
            <div class="cap-bar">
              <div class="cap-fill" style="${fillStyle}">
                <span class="cap-pct">${r.pct}%</span>
              </div>
              <div class="cap-100-line" style="left:${pctOf100}%"></div>
            </div>
          </div>
          <div class="cap-val">$${r.valueK}K pipeline</div>
          <div class="cap-status ${l.cls}">${l.text}</div>
        </div>
      `;
    };

    return `
      <div class="m-section-h" style="margin-top:0">Workload distribution</div>
      <div class="m-card mx-workload-v2">
        <div class="cap-rows">
          ${repData.map(rowHTML).join('')}
        </div>
        ${overflowing ? `
          <div class="mx-wl-warn">⚠ Kevin is over capacity. Consider redistributing 1–2 deals.
            <button class="m-chip" onclick="MGR_EXT.openReassign('sara')">View redistribution suggestions →</button>
          </div>` : `<div class="m-sub2 italic" style="margin-top:12px">Workload balanced.</div>`}
      </div>
    `;
  }

  function reassignModalHTML(toRep){
    const I = window.MGR._internal;
    const r = I.REPS[toRep];
    const remaining = X.reassignDeals.filter(d=>!X.reassigned.has(d.id));
    return `
      <div class="mx-modal-card">
        <div class="m-drawer-h">
          <div>
            <h2>Reassign deal to ${r.name.split(' ')[0]}</h2>
            <div class="m-sub">Kevin currently has 4 deals. Silni recommends reassigning these based on workload + fit:</div>
          </div>
          <button class="m-close-x" onclick="MGR_EXT.closeReassign()">✕</button>
        </div>
        <div class="mx-modal-body">
          ${remaining.length===0 ? `<div class="m-empty">No more deals to suggest.</div>` :
            remaining.map(d=>`
              <label class="mx-reassign-row">
                <input type="checkbox" data-rid="${d.id}" />
                <div>
                  <div class="mx-rs-h"><strong>${esc(d.name)}</strong> — ${d.val} — ${d.stage}</div>
                  <div class="m-sub2">Reason: ${esc(d.reason)}</div>
                </div>
              </label>
            `).join('')
          }
        </div>
        <div class="mx-modal-foot">
          <button class="m-chip" onclick="MGR_EXT.closeReassign()">Cancel</button>
          <button class="btn-primary" onclick="MGR_EXT.confirmReassign('${toRep}')">Reassign selected</button>
        </div>
      </div>
    `;
  }

  MX.openReassign = (toRep) => { X.reassignTo = toRep; const m=$('mx-modal'); m.innerHTML = reassignModalHTML(toRep); m.classList.add('open'); };
  MX.closeReassign = () => { const m=$('mx-modal'); m.classList.remove('open'); m.innerHTML=''; X.reassignTo=null; };
  MX.confirmReassign = (toRep) => {
    const checked = [...document.querySelectorAll('#mx-modal input[type=checkbox]:checked')];
    if(!checked.length) { toast('Select at least one deal.'); return; }
    let movedK = 0;
    checked.forEach(cb=>{
      const id = cb.dataset.rid;
      const d = X.reassignDeals.find(x=>x.id===id);
      if(!d) return;
      const k = parseInt(d.val.replace(/[^\d]/g,''),10) || 0;
      movedK += k;
      X.reassigned.add(id);
    });
    X.workload.kevin = Math.max(0, X.workload.kevin - movedK);
    X.workload[toRep] = (X.workload[toRep]||0) + movedK;
    MX.closeReassign();
    rerender();
    const I = window.MGR._internal;
    toast(`${checked.length} ${checked.length===1?'deal':'deals'} reassigned to ${I.REPS[toRep].name.split(' ')[0]}. Silni notified both reps.`);
  };

  // Inject [...] menu on each rep card after Team renders
  function teamAfterRender(){
    document.querySelectorAll('.m-rep-card').forEach((card,idx)=>{
      const reps = ['oliver','sara','kevin'];
      const repId = reps[idx]; if(!repId) return;
      const head = card.querySelector('.m-rep-head'); if(!head) return;
      if(head.querySelector('.mx-rep-menu-btn')) return;
      const btn = document.createElement('button');
      btn.className = 'mx-rep-menu-btn';
      btn.innerHTML = '⋯';
      btn.onclick = (e)=>{
        e.stopPropagation();
        document.querySelectorAll('.mx-rep-menu').forEach(m=>m.remove());
        const menu = document.createElement('div');
        menu.className = 'mx-rep-menu';
        menu.innerHTML = `
          <button>Reassign a deal from Kevin to ${window.MGR._internal.REPS[repId].name.split(' ')[0]}</button>
          <button>View all deals</button>
          <button>Send a coaching note</button>
          <button>Schedule 1:1</button>`;
        menu.children[0].onclick = ()=>{ menu.remove(); MX.openReassign(repId); };
        menu.children[1].onclick = ()=>{ menu.remove(); MGR.viewRepDeals(repId); };
        menu.children[2].onclick = ()=>{ menu.remove(); toast('Coaching note composer opens here.'); };
        menu.children[3].onclick = ()=>{ menu.remove(); toast('1:1 scheduler opens here.'); };
        card.appendChild(menu);
        const close = (ev)=>{ if(!menu.contains(ev.target) && ev.target!==btn) { menu.remove(); document.removeEventListener('click', close); } };
        setTimeout(()=>document.addEventListener('click', close), 0);
      };
      head.appendChild(btn);
    });
  }

  /* ------------------------------------------------------------
     6. REPORT DETAIL PANELS
     ------------------------------------------------------------ */
  const REPORTS = {
    thisweek: {
      title: 'Weekly Summary · Apr 21–25',
      headlines: [['2 deals won','$63K closed'],['1 deal at risk','Pending re-engagement'],['Team compliance','85%']],
      advanced: [
        ['Kingsley Family Hospital','Discovery → Proposal','Oliver'],
        ['Ridgeview Surgical','Discovery → Qualification','Oliver'],
        ['Archer Logistics','Cold → Discovery','Oliver'],
        ['Anderson Clinic','Closing → Won','Oliver'],
        ['Summit Heart Group','Proposal → Closing','Kevin'],
        ['Marlow Health','Discovery → Proposal','Kevin'],
        ['Helix Health','Cold → Discovery','Kevin'],
        ['Boston Health Network','Cold → Discovery','Sara'],
      ],
      won: [
        ['Anderson Clinic','$45K','Oliver'],
        ['Helix Robotics','$18K','Oliver'],
      ],
      risk: [
        ['Alderwood Medical · Sara','5 days no contact since proposal sent.'],
      ],
      newLeads: [
        ['Helix Health','Inbound demo'],
        ['2 inbound leads','Web form'],
      ],
      compliance: [['Oliver',88],['Sara',72],['Kevin',95]],
      narrative: 'Strong week led by Oliver — closed Anderson and unblocked the Kingsley Family FDA gate. Kevin stayed on track at 95% compliance but bandwidth is at 110%; redistribution recommended. Sara needs coaching focus on Alderwood; Silni queued a Monday morning prompt.',
    },
    apr14: {
      title: 'Weekly Summary · Apr 14–18',
      headlines: [['3 deals won','$87K closed'],['2 deals at risk','Pending re-engagement'],['Team compliance','82%']],
      advanced: [
        ['Helix Robotics','Discovery → Qualification','Oliver'],
        ['Anderson Clinic','Qualification → Proposal','Oliver'],
        ['Cedar Logistics','Discovery → Qualification','Sara'],
        ['Brightline Studio','Qualification → Closing','Sara'],
        ['Northwind Manufacturing','Qualification → Proposal','Kevin'],
        ['Lakeshore Cargo','Discovery → Qualification','Kevin'],
        ['Tahoe Logistics','Cold → Discovery','Kevin'],
        ['Meridian Holdings','Discovery → Qualification','Oliver'],
      ],
      won: [
        ['Brightline Studio','$42K','Sara'],
        ['Cedar Logistics','$28K','Sara'],
        ['Meridian Sub-LLC','$17K','Oliver'],
      ],
      risk: [
        ['Alderwood Medical · Sara','5 days no contact. Pricing surfaced before value anchor.'],
        ['NorthGate Industries · Kevin','New stakeholder added late. Deal stalled.'],
      ],
      newLeads: [
        ['David Chen — Helix','Inbound demo'],
        ['Laura Reed — Mansfield','Referral'],
        ['Marcus Reid — Brightline','Inbound demo'],
        ['Dr. Laura Shaw — Anderson','Outbound (Q2 Healthcare)'],
        ['Frank Owens — Lakeshore Cargo','Outbound (Healthcare Modernization)'],
      ],
      compliance: [['Oliver',88],['Sara',72],['Kevin',86]],
      narrative: 'Strong pipeline movement this week, led by Oliver. Sara closed two smaller deals but compliance dipped on Alderwood Medical — Silni queued a coaching prompt for Monday. Kevin remains over capacity; redistribution recommended.',
    },
    apr07: {
      title: 'Weekly Summary · Apr 7–11',
      headlines: [['2 deals won','$59K closed'],['1 deal at risk','Re-engagement queued'],['Team compliance','79%']],
      advanced: [
        ['Helix Robotics','Cold → Discovery','Oliver'],
        ['Anderson Clinic','Discovery → Qualification','Oliver'],
        ['Brightline Studio','Discovery → Qualification','Sara'],
        ['Cedar Logistics','Cold → Discovery','Sara'],
        ['Northwind Manufacturing','Discovery → Qualification','Kevin'],
        ['Pioneer Energy Subcontractor','Cold → Discovery','Kevin'],
      ],
      won: [['Summit Trade','$24K','Oliver'],['Crescent Health','$35K','Sara']],
      risk: [['Tahoe Distribution · Kevin','EB never engaged.']],
      newLeads: [['Adam Scott — Crescent','Inbound'],['Rebecca King — Austin','Outbound'],['Tyler Hammond — NorthGate','Referral']],
      compliance: [['Oliver',86],['Sara',68],['Kevin',83]],
      narrative: 'A foundational week — most movement was in Discovery. Sara closed Crescent unexpectedly fast (21 days). Kevin added two heavy deals; capacity warning surfaced.',
    },
    apr01: {
      title: 'Weekly Summary · Mar 31–Apr 4',
      headlines: [['1 deal won','$28K closed'],['3 deals at risk','Multiple silence flags'],['Team compliance','75%']],
      advanced: [
        ['Meridian Holdings','Cold → Discovery','Oliver'],
        ['Lakeshore Cargo','Cold → Discovery','Kevin'],
        ['Cedar Logistics','Cold → Discovery','Sara'],
      ],
      won: [['Eastside Imports','$28K','Oliver']],
      risk: [
        ['Bayside Trading · Sara','7-day silence; auto re-engagement sent.'],
        ['Mansfield Tech · Oliver','Stakeholder lost; new map needed.'],
        ['Alderwood Medical · Sara','Skipped qualification.'],
      ],
      newLeads: [['Oliver Frank — Eastside','Outbound'],['Hannah Baker — Meridian','Referral']],
      compliance: [['Oliver',82],['Sara',64],['Kevin',81]],
      narrative: 'Quiet close-of-quarter week. Risk surfaced on three deals — Silni triggered re-engagement on all three. Sara\'s compliance drop is the leading signal for coaching this month.',
    },
    mar24: {
      title: 'Weekly Summary · Mar 24–28',
      headlines: [['4 deals won','$104K closed'],['1 deal at risk','—'],['Team compliance','85%']],
      advanced: [['Multiple','Discovery → Qualification','All reps']],
      won: [['Atlas Health','$31K','Oliver'],['Halcyon Foods','$22K','Sara'],['Vega Logistics','$28K','Kevin'],['Riverside Group','$23K','Oliver']],
      risk: [['Meridian Holdings · Oliver','Pricing introduced too early.']],
      newLeads: [['—','—']],
      compliance: [['Oliver',91],['Sara',78],['Kevin',88]],
      narrative: 'Strong close-out week — best of the quarter. Whole team at or above 78% compliance.',
    },
  };

  function reportPanelHTML(id){
    const R = REPORTS[id]; if(!R) return '';
    return `
      <div class="m-drawer-h">
        <div>
          <h2>${esc(R.title)}</h2>
          <div class="m-sub">Auto-generated by Silni</div>
        </div>
        <button class="m-close-x" onclick="MGR_EXT.closeReport()">✕</button>
      </div>
      <div class="m-drawer-body">
        <div class="m-stat-grid">
          ${R.headlines.map(([v,l])=>`<div class="m-cell"><div class="l">${esc(l)}</div><div class="v">${esc(v)}</div></div>`).join('')}
        </div>

        <div class="m-section-h-sm">Deals advanced</div>
        <div class="m-card"><ul class="mx-list">${R.advanced.map(([n,t,r])=>`<li><strong>${esc(n)}</strong> — ${esc(t)} <span class="m-sub2">· ${esc(r)}</span></li>`).join('')}</ul></div>

        <div class="m-section-h-sm">Deals won</div>
        <div class="m-card"><ul class="mx-list">${R.won.map(([n,v,r])=>`<li><strong>${esc(n)}</strong> — ${esc(v)} <span class="m-sub2">· ${esc(r)}</span></li>`).join('')}</ul></div>

        <div class="m-section-h-sm">Deals at risk</div>
        <div class="m-card"><ul class="mx-list">${R.risk.map(([n,why])=>`<li><strong>${esc(n)}</strong> — <span class="m-sub2">${esc(why)}</span></li>`).join('')}</ul></div>

        <div class="m-section-h-sm">New leads added</div>
        <div class="m-card"><ul class="mx-list">${R.newLeads.map(([n,s])=>`<li>${esc(n)} <span class="m-sub2">· ${esc(s)}</span></li>`).join('')}</ul></div>

        <div class="m-section-h-sm">Compliance breakdown</div>
        <div class="m-card">
          ${R.compliance.map(([n,v])=>`<div class="m-bar-row"><div class="m-bar-l">${esc(n)}</div><div class="m-bar-bg"><div class="m-bar-fg" style="width:${v}%"></div></div><div class="m-bar-v">${v}%</div></div>`).join('')}
        </div>

        <div class="m-section-h-sm">Notable highlights</div>
        <div class="m-card mx-narrative"><p>${esc(R.narrative)}</p></div>
      </div>
      <div class="m-drawer-foot">
        <button class="btn-primary" onclick="MGR_EXT.toast('Shared with leadership.')">Share with leadership →</button>
        <button class="m-chip" onclick="MGR_EXT.toast('PDF download starting.')">Download PDF →</button>
      </div>
    `;
  }
  MX.openReport = id => showDrawer(reportPanelHTML(id));
  MX.closeReport = () => hideDrawer();

  /* ------------------------------------------------------------
     SHARED HELPERS
     ------------------------------------------------------------ */
  function stat(v,l,delta,dir){
    return `<div class="m-stat"><div class="m-stat-v">${v}</div><div class="m-stat-l">${l}</div><div class="m-stat-d ${dir==='up'?'up':''}">${dir==='up'?'↑ ':''}${delta||''}</div></div>`;
  }
  function showDrawer(html){
    let d = $('m-drawer'); if(!d) return;
    d.innerHTML = html; d.classList.add('open');
    let bd = $('m-drawer-bd'); if(bd) bd.classList.add('open');
  }
  function hideDrawer(){
    const d = $('m-drawer'); if(d){ d.classList.remove('open'); }
    const bd = $('m-drawer-bd'); if(bd) bd.classList.remove('open');
  }
  function rerender(){ if(window.MGR && window.MGR.switchTab && window.MGR._internal){ window.MGR.switchTab(window.MGR._internal.M.tab); } }
  function toast(msg){ window.MGR && window.MGR.toast && window.MGR.toast(msg); }

  /* ------------------------------------------------------------
     EXPORT
     ------------------------------------------------------------ */
  MX.toast = toast;
  window.MGR_EXT = Object.assign(MX, {
    renderers: {
      forecast:  renderForecast,
      insights:  renderInsights,
      rules:     renderRules,
    },
    teamWorkload,
    afterRender: (tab) => {
      if(tab==='team') teamAfterRender();
      if(tab==='insights' && window.MGR_VIZ && window.MGR_VIZ.bindConnectionMap){
        document.querySelectorAll('.mv-conn-wrap').forEach(el => window.MGR_VIZ.bindConnectionMap(el));
      }
    },
  });

  // Inject the modal mount point lazily on DOM ready
  function ensureModalMount(){
    if(document.getElementById('mx-modal')) return;
    const m = document.createElement('div');
    m.id = 'mx-modal'; m.className = 'mx-modal';
    document.body.appendChild(m);
  }
  if(document.readyState!=='loading') ensureModalMount();
  else document.addEventListener('DOMContentLoaded', ensureModalMount);
})();
