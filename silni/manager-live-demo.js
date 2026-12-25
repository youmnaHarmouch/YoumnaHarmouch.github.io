/* =====================================================================
   Manager Dashboard · Live Accumulation Demo
   ---------------------------------------------------------------------
   Exposed as window.MGR_LIVE_DEMO. Mounts whenever the Dashboard tab
   renders. Plays automatically once per session (4 ticks, ~20s), then
   preserves its final state. A Replay button restarts it cleanly.
   ===================================================================== */
(function(){
  'use strict';

  /* ---------- Constants -------------------------------------------- */
  const TICK_MS  = 5000;
  const TOTAL_MS = 20000;
  const PILL_FADE_MS = 3800;

  const REPS = {
    oliver:   { init:'OK', dot:'green', first:'Oliver'   },
    sara:   { init:'SM', dot:'amber', first:'Sara'   },
    kevin: { init:'KH', dot:'blue',  first:'Kevin' },
  };

  /* ---------- Tick definitions ------------------------------------- */
  const TICKS = [
    /* ===== Tick 0 — initial 8:14am ============================= */
    {
      time:'8:14am',
      label:'8:14am · Silni is watching the pipeline…',
      voice:'"Quiet start to the morning. 1 deal flagged so far — Alderwood Medical has been silent for 5 days."',
      stats:{
        pipeline:{ v:'$4.07M', d:'<span class="m-skpi-d up">↑ +12% vs last week</span>',
                   foot:'<strong>$4.07M</strong> of $4.50M target',
                   pill:{tone:'ahead', text:'Ahead ↑'}, bar:{tone:'ahead', pct:90},
                   spark:[2850,3050,3260,3480,3700,3920,4070], trend:'up' },
        deals:{    v:'20', d:'<span>3 reps</span>',
                   foot:'<strong>20</strong> of 25 target',
                   pill:{tone:'ahead', text:'Ahead ↑'}, bar:{tone:'ahead', pct:80},
                   spark:[14,15,17,18,18,19,20], trend:'flat' },
        risk:{     v:'1', risk:true,
                   d:'<span style="color:var(--red-dark);font-weight:600">flagged this morning</span>',
                   foot:'<strong>1</strong> of max 4 target',
                   pill:{tone:'ceiling', text:'Within ceiling'}, bar:{tone:'ceiling', pct:25},
                   spark:[0,1,1,1,1,1,1], trend:'flat', sparkColor:'red' },
        followup:{ v:'92%', d:'<span class="m-skpi-d up">↑ Across team</span>',
                   foot:'<strong>92%</strong> of 90% target',
                   pill:{tone:'onpace', text:'On pace'}, bar:{tone:'onpace', pct:100},
                   spark:[88,89,90,91,91,92,92], trend:'up' },
      },
      banner:{
        count:1,
        rows:[
          { id:'arm', name:'Alderwood Medical', val:'$120K',
            ago:'5 days no activity', owner:'Sara',
            meta:'No activity in 5 days · CMO went quiet after proposal' },
        ],
      },
      brief:{
        header:'3 reps · 2 movements this morning',
        events:[
          { id:'ev-sara-arm',  who:'sara',
            line:"hasn't logged activity on Alderwood Medical for 5 days — Silni queued a coaching prompt for 9am.",
            pill:'AT RISK', tone:'amber', ctx:'Alderwood Medical · $120K' },
          { id:'ev-oliver-2', who:'oliver',
            line:'advanced 2 deals this week — Kingsley Family entered procurement, Ridgeview Surgical completed discovery.',
            pill:'STAGE MOVED', tone:'blue', ctx:'Kingsley Family · Ridgeview Surgical' },
        ],
      },
      changedStats:[],
    },

    /* ===== Tick 1 — 9:02am ===================================== */
    {
      time:'9:02am',
      label:'9:02am · Capacity flag',
      voice:'"2 things need your eye now. Kevin just crossed 110% capacity — Silni surfaced redistribution candidates. Sara still silent on Alderwood."',
      stats:{
        pipeline:null, deals:null,
        risk:{     v:'2', risk:true,
                   d:'<span style="color:var(--red-dark);font-weight:600">+1 this morning</span>',
                   foot:'<strong>2</strong> of max 4 target',
                   pill:{tone:'ceiling', text:'Within ceiling'}, bar:{tone:'ceiling', pct:50},
                   spark:[0,1,1,1,1,1,2], trend:'up', sparkColor:'red' },
        followup:null,
      },
      banner:{
        count:2,
        rows:[
          { id:'arm', name:'Alderwood Medical', val:'$120K',
            ago:'5 days no activity', owner:'Sara',
            meta:'No activity in 5 days · CMO went quiet after proposal' },
          { id:'cap-kevin', name:'Kevin · over capacity', val:'4 deals',
            ago:'today', owner:'Kevin',
            meta:'Pipeline 110% of target — Silni surfaced 2 candidates for redistribution' },
        ],
      },
      brief:{
        header:'3 reps · 3 movements this morning',
        events:[
          { id:'ev-kevin-cap', who:'kevin',
            line:'is over capacity (110%) — Silni surfaced Helix and Marlow as redistribution candidates.',
            pill:'CAPACITY FLAG', tone:'amber', ctx:'Redistribute: Helix, Marlow' },
          { id:'ev-sara-arm',  who:'sara',
            line:"hasn't logged activity on Alderwood Medical for 5 days — Silni queued a coaching prompt for 9am.",
            pill:'AT RISK', tone:'amber', ctx:'Alderwood Medical · $120K' },
          { id:'ev-oliver-2', who:'oliver',
            line:'advanced 2 deals this week — Kingsley Family entered procurement, Ridgeview Surgical completed discovery.',
            pill:'STAGE MOVED', tone:'blue', ctx:'Kingsley Family · Ridgeview Surgical' },
        ],
      },
      changedStats:['risk'],
    },

    /* ===== Tick 2 — 10:15am ==================================== */
    {
      time:'10:15am',
      label:'10:15am · Helix timeline slipping',
      voice:'"3 attention items now. Helix Health timeline is slipping — last contact was 3 days ago. Worth a check-in with Kevin."',
      stats:{
        pipeline:null, deals:null,
        risk:{     v:'3', risk:true,
                   d:'<span style="color:var(--red-dark);font-weight:600">+2 this morning</span>',
                   foot:'<strong>3</strong> of max 4 target',
                   pill:{tone:'ceiling', text:'Within ceiling'}, bar:{tone:'ceiling', pct:75},
                   spark:[0,1,1,1,1,2,3], trend:'up', sparkColor:'red' },
        followup:{ v:'93%', d:'<span class="m-skpi-d up">↑ up 1pt today</span>',
                   foot:'<strong>93%</strong> of 90% target',
                   pill:{tone:'onpace', text:'On pace'}, bar:{tone:'onpace', pct:100},
                   spark:[88,89,90,91,91,92,93], trend:'up' },
      },
      banner:{
        count:3,
        rows:[
          { id:'arm', name:'Alderwood Medical', val:'$120K',
            ago:'5 days no activity', owner:'Sara',
            meta:'No activity in 5 days · CMO went quiet after proposal' },
          { id:'helix', name:'Helix Health', val:'$95K',
            ago:'3 days no activity', owner:'Kevin',
            meta:'Timeline slipping · last contact 3 days ago' },
          { id:'cap-kevin', name:'Kevin · over capacity', val:'4 deals',
            ago:'today', owner:'Kevin',
            meta:'Pipeline 110% of target — Silni surfaced 2 candidates for redistribution' },
        ],
      },
      brief:{
        header:'3 reps · 4 movements this morning',
        events:[
          { id:'ev-kevin-helix', who:'kevin',
            line:'Helix Health timeline slipping — Silni drafted a re-engagement message ready for Kevin\'s approval.',
            pill:'TIMELINE RISK', tone:'amber', ctx:'Helix Health · $95K' },
          { id:'ev-kevin-cap', who:'kevin',
            line:'is over capacity (110%) — Silni surfaced Helix and Marlow as redistribution candidates.',
            pill:'CAPACITY FLAG', tone:'amber', ctx:'Redistribute: Helix, Marlow' },
          { id:'ev-sara-arm',  who:'sara',
            line:"hasn't logged activity on Alderwood Medical for 5 days — Silni queued a coaching prompt for 9am.",
            pill:'AT RISK', tone:'amber', ctx:'Alderwood Medical · $120K' },
          { id:'ev-oliver-2', who:'oliver',
            line:'advanced 2 deals this week — Kingsley Family entered procurement, Ridgeview Surgical completed discovery.',
            pill:'STAGE MOVED', tone:'blue', ctx:'Kingsley Family · Ridgeview Surgical' },
        ],
      },
      changedStats:['risk','followup'],
    },

    /* ===== Tick 3 — 11:34am ==================================== */
    {
      time:'2:47pm',
      label:'2:47pm · Anderson closed · Marlow flagged',
      voice:'"4 attention items. But also: Oliver just closed Anderson Clinic — $45K. Pipeline holding strong, but Sara needs a real conversation today."',
      stats:{
        pipeline:{ v:'$4.025M', d:'<span style="color:var(--green-dark);font-weight:600">−$45K · Anderson won</span>',
                   foot:'<strong>$4.025M</strong> of $4.50M target',
                   pill:{tone:'ahead', text:'Ahead ↑'}, bar:{tone:'ahead', pct:89},
                   spark:[2850,3050,3260,3480,3700,3920,4025], trend:'up' },
        deals:{    v:'19', d:'<span style="color:var(--green-dark);font-weight:600">−1 won today</span>',
                   foot:'<strong>19</strong> of 25 target',
                   pill:{tone:'ahead', text:'Ahead ↑'}, bar:{tone:'ahead', pct:76},
                   spark:[14,15,17,18,18,19,19], trend:'flat' },
        risk:{     v:'4', risk:true,
                   d:'<span style="color:var(--red-dark);font-weight:600">+3 this morning</span>',
                   foot:'<strong>4</strong> of max 4 target',
                   pill:{tone:'ceiling', text:'At ceiling'}, bar:{tone:'ceiling', pct:100},
                   spark:[0,1,1,1,1,2,4], trend:'up', sparkColor:'red' },
        followup:{ v:'94%', d:'<span class="m-skpi-d up">↑ up 2pts today</span>',
                   foot:'<strong>94%</strong> of 90% target',
                   pill:{tone:'onpace', text:'On pace'}, bar:{tone:'onpace', pct:100},
                   spark:[88,89,90,91,92,93,94], trend:'up' },
      },
      banner:{
        count:4,
        rows:[
          { id:'arm', name:'Alderwood Medical', val:'$120K',
            ago:'5 days no activity', owner:'Sara',
            meta:'No activity in 5 days · CMO went quiet after proposal' },
          { id:'meraas', name:'Marlow Health', val:'$310K',
            ago:'4 days no activity', owner:'Kevin',
            meta:'Stakeholder mapping incomplete · 2 net-new contacts not yet engaged' },
          { id:'helix', name:'Helix Health', val:'$95K',
            ago:'3 days no activity', owner:'Kevin',
            meta:'Timeline slipping · last contact 3 days ago' },
          { id:'cap-kevin', name:'Kevin · over capacity', val:'4 deals',
            ago:'today', owner:'Kevin',
            meta:'Pipeline 110% of target — Silni surfaced 2 candidates for redistribution' },
        ],
      },
      brief:{
        header:'3 reps · 6 movements today',
        events:[
          { id:'ev-kevin-alnoor', who:'oliver',
            line:'closed Anderson Clinic — $45K, third win this month. Pre-call briefs used in all 3.',
            pill:'WON', tone:'green', ctx:'Anderson Clinic · contract signed' },
          { id:'ev-kevin-meraas', who:'kevin',
            line:'Marlow Health stakeholder mapping incomplete — 2 net-new contacts haven\'t been engaged. Silni flagged.',
            pill:'STAKEHOLDER GAP', tone:'amber', ctx:'Marlow Health · $310K' },
          { id:'ev-kevin-helix', who:'kevin',
            line:'Helix Health timeline slipping — Silni drafted a re-engagement message ready for Kevin\'s approval.',
            pill:'TIMELINE RISK', tone:'amber', ctx:'Helix Health · $95K' },
          { id:'ev-kevin-cap', who:'kevin',
            line:'is over capacity (110%) — Silni surfaced Helix and Marlow as redistribution candidates.',
            pill:'CAPACITY FLAG', tone:'amber', ctx:'Redistribute: Helix, Marlow' },
          { id:'ev-sara-arm',  who:'sara',
            line:"hasn't logged activity on Alderwood Medical for 5 days — Silni queued a coaching prompt for 9am.",
            pill:'AT RISK', tone:'amber', ctx:'Alderwood Medical · $120K' },
          { id:'ev-oliver-2', who:'oliver',
            line:'advanced 2 deals this week — Kingsley Family entered procurement, Ridgeview Surgical completed discovery.',
            pill:'STAGE MOVED', tone:'blue', ctx:'Kingsley Family · Ridgeview Surgical' },
        ],
      },
      changedStats:['pipeline','deals','risk','followup'],
    },
  ];

  /* ---------- Module state ----------------------------------------- */
  const state = {
    hasPlayed: false,
    complete:  false,
    tickIdx:   0,
    timers:    [],
    rafId:     null,
    progressStart: 0,
    prevBannerIds: [],
    prevBriefIds:  [],
  };

  function clearAll(){
    state.timers.forEach(t => clearTimeout(t));
    state.timers = [];
    if(state.rafId){ cancelAnimationFrame(state.rafId); state.rafId = null; }
  }

  /* ---------- Helpers ---------------------------------------------- */
  function $(sel, root){ return (root||document).querySelector(sel); }
  function $$(sel, root){ return Array.from((root||document).querySelectorAll(sel)); }

  function findSkpiCard(label){
    return $$('#m-body .m-skpi').find(el => {
      const l = el.querySelector('.m-skpi-l');
      return l && l.textContent.trim() === label;
    }) || null;
  }

  function sparkSvg(arr, opts){
    if(window.MGR_VIZ && window.MGR_VIZ.sparkline){
      return window.MGR_VIZ.sparkline(arr, Object.assign({ width:200, height:32 }, opts||{}));
    }
    return '';
  }

  /* ---------- Control bar ------------------------------------------ */
  function ensureControlBar(){
    const body = $('#m-body');
    if(!body) return null;
    let bar = $('#m-live-demo-bar', body);
    if(bar) return bar;

    bar = document.createElement('div');
    bar.id = 'm-live-demo-bar';
    bar.className = 'm-live-demo-bar';
    bar.innerHTML = `
      <span class="m-live-demo-pulse running" data-pulse></span>
      <div class="m-live-demo-text" data-status>8:14am · Silni is watching the pipeline…</div>
      <div class="m-live-demo-progress"><div class="m-live-demo-progress-fill" data-progress></div></div>
      <button type="button" class="m-live-demo-replay" data-replay aria-label="Replay demo">
        <span class="ldr-ic">↻</span> Replay
      </button>
    `;
    body.insertBefore(bar, body.firstChild);
    bar.querySelector('[data-replay]').addEventListener('click', () => {
      restart();
    });
    return bar;
  }

  function setStatus(text, mode){
    const bar = $('#m-live-demo-bar');
    if(!bar) return;
    const t = bar.querySelector('[data-status]');
    const p = bar.querySelector('[data-pulse]');
    if(t) t.textContent = text;
    if(p){
      p.classList.remove('running','done');
      if(mode === 'running') p.classList.add('running');
      if(mode === 'done')    p.classList.add('done');
    }
  }

  function setProgress(pct){
    const fill = $('#m-live-demo-bar [data-progress]');
    if(fill) fill.style.width = Math.max(0, Math.min(100, pct)) + '%';
  }

  function startProgressBar(){
    state.progressStart = Date.now();
    if(state.rafId) cancelAnimationFrame(state.rafId);
    const fill = $('#m-live-demo-bar [data-progress]');
    if(!fill) return;
    // Use transition for smoothness; just set width to 100 over TOTAL_MS
    fill.style.transition = 'none';
    fill.style.width = '0%';
    // force reflow
    void fill.offsetWidth;
    fill.style.transition = `width ${TOTAL_MS}ms linear`;
    fill.style.width = '100%';
  }

  function showReplay(){
    const btn = $('#m-live-demo-bar [data-replay]');
    if(btn) btn.classList.add('visible');
  }
  function hideReplay(){
    const btn = $('#m-live-demo-bar [data-replay]');
    if(btn) btn.classList.remove('visible');
  }

  /* ---------- Voice line ------------------------------------------- */
  function updateVoice(text, animate){
    const el = $('#m-body .silni-voice .voice-line');
    if(!el) return;
    if(!animate){
      el.textContent = text;
      el.classList.remove('ld-fading');
      return;
    }
    el.classList.add('ld-fading');
    const t = setTimeout(() => {
      el.textContent = text;
      el.classList.remove('ld-fading');
    }, 300);
    state.timers.push(t);
  }

  /* ---------- Stat cards ------------------------------------------- */
  function updateStatCard(label, conf, animate){
    if(!conf) return;
    const card = findSkpiCard(label);
    if(!card) return;

    const vEl  = card.querySelector('.m-skpi-v');
    const dEl  = card.querySelector('.m-skpi-d');
    const sp   = card.querySelector('.m-skpi-spark');
    const foot = card.querySelector('.m-skpi-foot-l');
    const pill = card.querySelector('.m-skpi-pill');
    const bar  = card.querySelector('.m-skpi-bar-fill');

    if(vEl){
      vEl.textContent = conf.v;
      vEl.classList.toggle('risk', !!conf.risk);
    }
    if(dEl){
      dEl.innerHTML = conf.d || '';
    }
    if(sp){
      sp.innerHTML = sparkSvg(conf.spark, {
        trend: conf.trend || 'flat',
        color: conf.sparkColor === 'red' ? '#EF4444' : undefined,
      });
    }
    if(foot){
      foot.innerHTML = conf.foot || '';
    }
    if(pill && conf.pill){
      pill.className = 'm-skpi-pill ' + conf.pill.tone;
      pill.textContent = conf.pill.text;
    }
    if(bar && conf.bar){
      bar.className = 'm-skpi-bar-fill ' + conf.bar.tone;
      bar.style.width = conf.bar.pct + '%';
    }

    if(animate){
      // Bump value
      if(vEl){
        vEl.classList.remove('ld-bump');
        void vEl.offsetWidth;
        vEl.classList.add('ld-bump');
      }
      // Ripple dot
      const oldRipple = card.querySelector('.ld-ripple');
      if(oldRipple) oldRipple.remove();
      const ripple = document.createElement('span');
      ripple.className = 'ld-ripple';
      card.appendChild(ripple);
      const tRip = setTimeout(() => { if(ripple && ripple.parentNode) ripple.remove(); }, 1700);
      state.timers.push(tRip);
    }
  }

  /* ---------- Risk banner ------------------------------------------ */
  function ensureRiskBanner(){
    const body = $('#m-body');
    if(!body) return null;
    let banner = $('#m-body .m-risk-banner');
    if(!banner){
      banner = document.createElement('div');
      banner.className = 'm-risk-banner';
      banner.innerHTML = `<div class="m-risk-head"></div>`;
      // Insert after .m-skpis if present, else after live bar
      const skpis = $('#m-body .m-skpis');
      if(skpis && skpis.parentNode === body) skpis.insertAdjacentElement('afterend', banner);
      else body.appendChild(banner);
    }
    return banner;
  }

  function bannerRowHTML(row, isNew){
    const newPill = isNew ? `<span class="ld-new-pill">NEW</span>` : '';
    return `
      <div class="m-risk-row${isNew ? ' ld-new' : ''}" data-row-id="${row.id}">
        <div class="m-risk-text">
          <div>${newPill}<strong>${row.name}</strong> — ${row.val} · ${row.ago} · Owner: ${row.owner}</div>
          <div class="m-risk-meta">${row.meta}</div>
        </div>
        <button class="m-chip" type="button">Open deal →</button>
      </div>`;
  }

  function renderBanner(tick, animate){
    const banner = ensureRiskBanner();
    if(!banner) return;
    const newIds = tick.banner.rows.map(r => r.id);
    const prevIds = state.prevBannerIds.slice();
    const head = banner.querySelector('.m-risk-head') || (() => {
      const h = document.createElement('div'); h.className = 'm-risk-head'; banner.insertBefore(h, banner.firstChild); return h;
    })();

    const n = tick.banner.count;
    const word = n === 1 ? 'deal' : 'deals';
    const verb = n === 1 ? 'needs' : 'need';
    const showSort = n >= 2;
    head.innerHTML = `
      <span class="ld-rh-l">⚠ <span class="ld-count">${n}</span> ${word} ${verb} attention</span>
      ${showSort ? `<span class="m-risk-sort-label"><span class="lbl">Sort:</span><span class="val">Highest risk ↓</span></span>` : ''}
    `;

    // Animate count bump if changed
    if(animate){
      const prevCount = state.prevBannerIds.length;
      if(prevCount !== n){
        const c = head.querySelector('.ld-count');
        if(c){
          c.classList.remove('ld-count-bump');
          void c.offsetWidth;
          c.classList.add('ld-count-bump');
        }
      }
    }

    // Remove old rows (everything but head)
    Array.from(banner.children).forEach(ch => {
      if(!ch.classList.contains('m-risk-head')) ch.remove();
    });

    // Append rows in order; mark ld-new for any id not in prev
    const html = tick.banner.rows.map(r => bannerRowHTML(r, animate && !prevIds.includes(r.id))).join('');
    head.insertAdjacentHTML('afterend', html);

    state.prevBannerIds = newIds;
  }

  /* ---------- Daily Team Brief ------------------------------------- */
  function ensureBriefDom(){
    return $('#m-body .m-team-digest');
  }

  function briefRowHTML(ev, isNew){
    const r = REPS[ev.who] || { init:'?', dot:'green', first:ev.who };
    const newPill = isNew ? `<span class="ld-new-pill">NEW</span>` : '';
    return `
      <div class="tdig-row${isNew ? ' ld-new' : ''}" data-ev-id="${ev.id}">
        <div class="m-mini-av ${r.dot}">${r.init}</div>
        <div class="tdig-content">
          <div class="tdig-line">${newPill}<strong>${r.first}</strong> ${ev.line}</div>
          <div class="tdig-meta">
            <span class="tdig-pill ${ev.tone}">${ev.pill}</span>
            <span class="tdig-ctx">${ev.ctx}</span>
          </div>
        </div>
      </div>`;
  }

  function renderBrief(tick, animate){
    const wrap = ensureBriefDom();
    if(!wrap) return;
    const head = wrap.querySelector('.tdig-h');
    const rows = wrap.querySelector('.tdig-rows');
    const foot = wrap.querySelector('.tdig-foot');
    const prevIds = state.prevBriefIds.slice();
    const newIds  = tick.brief.events.map(e => e.id);

    if(head){
      const prevTxt = head.textContent.trim();
      head.textContent = tick.brief.header;
      if(animate && prevTxt !== tick.brief.header){
        head.classList.remove('ld-header-bump');
        void head.offsetWidth;
        head.classList.add('ld-header-bump');
      }
    }
    if(rows){
      rows.innerHTML = tick.brief.events
        .map(e => briefRowHTML(e, animate && !prevIds.includes(e.id)))
        .join('');
    }
    // Soft-update the "Showing X of Y" footer
    if(foot){
      const span = foot.querySelector('span');
      if(span){
        const total = Math.max(18, tick.brief.events.length);
        span.textContent = `Showing ${tick.brief.events.length} of ${total} events today`;
      }
    }
    state.prevBriefIds = newIds;
  }

  /* ---------- Apply a tick ----------------------------------------- */
  function applyTick(idx, isInitial){
    const t = TICKS[idx];
    if(!t) return;
    state.tickIdx = idx;
    const animate = !isInitial;

    // Voice line
    updateVoice(t.voice, animate);

    // Stats — for non-initial ticks only animate the listed changed stats.
    // For initial render of a tick, write all four with values from this tick
    // (falling back to tick 0 for any null entries).
    const baseStats = TICKS[0].stats;
    const merged = {
      pipeline: t.stats.pipeline || baseStats.pipeline,
      deals:    t.stats.deals    || baseStats.deals,
      risk:     t.stats.risk     || baseStats.risk,
      followup: t.stats.followup || baseStats.followup,
    };
    // If we're applying without animation (initial / silent jump), update everything quietly.
    // Otherwise animate only the keys present in t.stats (i.e. changed).
    if(!animate){
      updateStatCard('Active pipeline', merged.pipeline, false);
      updateStatCard('Active deals',    merged.deals,    false);
      updateStatCard('At risk',         merged.risk,     false);
      updateStatCard('Follow-up rate',  merged.followup, false);
    } else {
      if(t.stats.pipeline) updateStatCard('Active pipeline', t.stats.pipeline, true);
      if(t.stats.deals)    updateStatCard('Active deals',    t.stats.deals,    true);
      if(t.stats.risk)     updateStatCard('At risk',         t.stats.risk,     true);
      if(t.stats.followup) updateStatCard('Follow-up rate',  t.stats.followup, true);
    }

    // Banner + brief
    renderBanner(t, animate);
    renderBrief(t, animate);

    // Control bar status
    setStatus(t.label, 'running');
  }

  /* ---------- Demo lifecycle --------------------------------------- */
  function startDemo(){
    clearAll();
    state.complete = false;
    state.prevBannerIds = [];
    state.prevBriefIds  = [];
    hideReplay();

    // Tick 0 (initial state) — no animation
    applyTick(0, true);
    setStatus(TICKS[0].label, 'running');

    // Start progress bar
    startProgressBar();

    // Schedule ticks 1..3
    for(let i = 1; i <= 3; i++){
      const tm = setTimeout(() => {
        applyTick(i, false);
      }, i * TICK_MS);
      state.timers.push(tm);
    }
    // Complete handler at TOTAL_MS
    const done = setTimeout(() => markComplete(), TOTAL_MS);
    state.timers.push(done);
  }

  function markComplete(){
    clearAll();
    state.complete = true;
    setStatus("Demo complete · Rachel's morning is ready for action", 'done');
    setProgress(100);
    showReplay();
  }

  function showFinalSilently(){
    // Apply each tick state in order without animations, ending on tick 3.
    state.prevBannerIds = [];
    state.prevBriefIds  = [];
    applyTick(3, true);
    state.prevBannerIds = TICKS[3].banner.rows.map(r => r.id);
    state.prevBriefIds  = TICKS[3].brief.events.map(e => e.id);
  }

  function restart(){
    clearAll();
    state.complete = false;
    startDemo();
  }

  /* ---------- Mount / unmount -------------------------------------- */
  function mount(){
    const body = $('#m-body');
    if(!body) return;
    // Only run when persona == manager (manager root is visible)
    const mgrRoot = document.getElementById('manager-root');
    if(!mgrRoot) return;

    ensureControlBar();

    if(!state.hasPlayed){
      state.hasPlayed = true;
      startDemo();
    } else if(state.complete){
      // Re-arriving after demo finished: paint final state, show replay.
      showFinalSilently();
      setStatus("Demo complete · Rachel's morning is ready for action", 'done');
      setProgress(100);
      showReplay();
    } else {
      // Mid-demo when user left; freeze at final state on return.
      showFinalSilently();
      markComplete();
    }
  }

  function unmount(){
    // Stop any running timers; freeze visual state to final.
    clearAll();
    if(state.hasPlayed && !state.complete){
      // We were mid-demo — snap to final so when user returns it's stable.
      state.complete = true;
    }
  }

  /* ---------- Hook into MGR_EXT.afterRender ------------------------ */
  function init(){
    if(!window.MGR_EXT){
      // Try again shortly if extension module not yet defined.
      setTimeout(init, 60);
      return;
    }
    const orig = window.MGR_EXT.afterRender;
    if(window.MGR_EXT.__ldWrapped) return;
    window.MGR_EXT.__ldWrapped = true;
    window.MGR_EXT.afterRender = function(tab){
      if(typeof orig === 'function'){
        try{ orig(tab); } catch(e){ console.warn('[LIVE_DEMO] orig afterRender threw', e); }
      }
      if(tab === 'dashboard'){
        // Defer until DOM committed
        setTimeout(mount, 0);
      } else {
        unmount();
      }
    };
    // If we're already on the dashboard at script load, kick off.
    if(window.MGR && document.getElementById('m-body') && $('#m-body .m-skpis')){
      setTimeout(mount, 0);
    }
  }

  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  /* ---------- Public API ------------------------------------------- */
  window.MGR_LIVE_DEMO = {
    mount, unmount, restart, startDemo, markComplete,
    _state: state,
    _hasPlayed: () => state.hasPlayed,
  };
})();
