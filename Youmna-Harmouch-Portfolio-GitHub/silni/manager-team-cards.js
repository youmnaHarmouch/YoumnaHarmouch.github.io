/* ============================================================
   MANAGER · TEAM RICH CARDS  (tm-* prefix)
   Loaded after manager-view.js. Provides window.TM with:
     - render(): HTML for the period bar + 2-col grid of rep cards
     - setPeriod(p): switch period & re-render team tab
     - toggleQuality(id): expand/collapse call-quality panel
     - drill(repId), cardAction(...)
   ============================================================ */
(function(){
  'use strict';

  const TM_STATE = { period: 'quarter' };

  const PERIOD_LABELS = {
    week:    { name:'Week',    label:'Apr 21–27',       progress:70 },
    month:   { name:'Month',   label:'April 2025',      progress:70 },
    quarter: { name:'Quarter', label:'Q2 2025',         progress:24 },
    year:    { name:'Year',    label:'2025',            progress:38 }
  };

  /* Per-rep, per-period dataset. Percentages stay consistent across periods;
     absolute numbers scale realistically. */
  const TM_REPS = {
    oliver: {
      id:'oliver', name:'Oliver Kent', role:'Senior AE', init:'OK',
      avatarTone:'green', status:'on-track', statusLabel:'On track', statusTone:'green',
      periods: {
        week: {
          pipe:{ actual:135, target:175, pct:77, healthLabel:'Healthy · 77%', healthTone:'green' },
          activity:[
            {n:'Leads generated',     a:18, t:20},
            {n:'Calls & convos',      a:42, t:48, calls:true},
            {n:'Appointments booked', a:9,  t:10},
            {n:'Presentations',       a:5,  t:6}
          ],
          outcome:[
            {n:'Commitments received',a:7,  t:8,  tone:'green'},
            {n:'Contracts accepted',  a:3,  t:3,  tone:'green'},
            {n:'Deals closed',        a:1,  t:2,  tone:'red'},
            {n:'Revenue closed',      a:45, t:60, tone:'red',  fmt:'k'}
          ],
          q:{ score:[76,'▲','3'], next:[70,'▲','3%'], meddic:[4.5,'—',''], drill:34 }
        },
        month: {
          pipe:{ actual:585, target:750, pct:78, healthLabel:'Healthy · 78%', healthTone:'green' },
          activity:[
            {n:'Leads generated',     a:78, t:86},
            {n:'Calls & convos',      a:142,t:165, calls:true},
            {n:'Appointments booked', a:32, t:38},
            {n:'Presentations',       a:18, t:22}
          ],
          outcome:[
            {n:'Commitments received',a:24, t:30, tone:'green'},
            {n:'Contracts accepted',  a:11, t:12, tone:'green'},
            {n:'Deals closed',        a:4,  t:6,  tone:'red'},
            {n:'Revenue closed',      a:185,t:240,tone:'red',  fmt:'k'}
          ],
          q:{ score:[78,'▲','5'], next:[72,'▲','4%'], meddic:[4.6,'—',''], drill:142 }
        },
        quarter: {
          pipe:{ actual:1820, target:2300, pct:79, healthLabel:'Healthy · 79%', healthTone:'green' },
          activity:[
            {n:'Leads generated',     a:234, t:260},
            {n:'Calls & convos',      a:412, t:495, calls:true},
            {n:'Appointments booked', a:96,  t:115},
            {n:'Presentations',       a:54,  t:66}
          ],
          outcome:[
            {n:'Commitments received',a:71,  t:90, tone:'green'},
            {n:'Contracts accepted',  a:33,  t:36, tone:'green'},
            {n:'Deals closed',        a:12,  t:18, tone:'red'},
            {n:'Revenue closed',      a:560, t:720,tone:'red',  fmt:'k'}
          ],
          q:{ score:[78,'▲','5'], next:[72,'▲','4%'], meddic:[4.6,'—',''], drill:412 }
        },
        year: {
          pipe:{ actual:6200, target:7800, pct:79, healthLabel:'Healthy · 79%', healthTone:'green' },
          activity:[
            {n:'Leads generated',     a:940, t:1040},
            {n:'Calls & convos',      a:1620,t:1980, calls:true},
            {n:'Appointments booked', a:382, t:460},
            {n:'Presentations',       a:218, t:264}
          ],
          outcome:[
            {n:'Commitments received',a:284, t:360, tone:'green'},
            {n:'Contracts accepted',  a:132, t:144, tone:'green'},
            {n:'Deals closed',        a:48,  t:72,  tone:'red'},
            {n:'Revenue closed',      a:2240,t:2880,tone:'red',  fmt:'k'}
          ],
          q:{ score:[78,'▲','6'], next:[73,'▲','5%'], meddic:[4.7,'▲','0.1'], drill:1620 }
        }
      },
      read: 'Activity is strong and the calls score well. Oliver hits 85–95% of his {periodLabel} activity targets, and his recorded calls average {scoreHL} with next steps locked in. The conversations aren\'t the problem — conversion is the bottleneck downstream.',
      drillFmt:(n,kind)=>`View the ${n} ${kind} behind these numbers →`
    },

    sara: {
      id:'sara', name:'Sara Mitchell', role:'Account Executive', init:'SM',
      avatarTone:'amber', status:'at-risk', statusLabel:'At risk', statusTone:'amber',
      periods: {
        week: {
          pipe:{ actual:55, target:120, pct:46, healthLabel:'Below target · 46%', healthTone:'red' },
          activity:[
            {n:'Leads generated',     a:5,  t:14},
            {n:'Calls & convos',      a:13, t:38, calls:true},
            {n:'Appointments booked', a:3,  t:9},
            {n:'Presentations',       a:1,  t:5}
          ],
          outcome:[
            {n:'Commitments received',a:2,  t:7,  tone:'red'},
            {n:'Contracts accepted',  a:1,  t:3,  tone:'red'},
            {n:'Deals closed',        a:0,  t:2,  tone:'red'},
            {n:'Revenue closed',      a:0,  t:50, tone:'red',  fmt:'k'}
          ],
          q:{ score:[63,'▼','5'], next:[40,'▼','7%'], meddic:[3.2,'▼','0.3'], drill:13 }
        },
        month: {
          pipe:{ actual:240, target:540, pct:44, healthLabel:'Below target · 44%', healthTone:'red' },
          activity:[
            {n:'Leads generated',     a:24, t:65},
            {n:'Calls & convos',      a:54, t:140, calls:true},
            {n:'Appointments booked', a:11, t:32},
            {n:'Presentations',       a:5,  t:18}
          ],
          outcome:[
            {n:'Commitments received',a:7,  t:24, tone:'red'},
            {n:'Contracts accepted',  a:3,  t:10, tone:'red'},
            {n:'Deals closed',        a:0,  t:5,  tone:'red'},
            {n:'Revenue closed',      a:0,  t:200,tone:'red',  fmt:'k'}
          ],
          q:{ score:[61,'▼','7'], next:[38,'▼','9%'], meddic:[3.1,'▼','0.4'], drill:54 }
        },
        quarter: {
          pipe:{ actual:710, target:1620, pct:44, healthLabel:'Below target · 44%', healthTone:'red' },
          activity:[
            {n:'Leads generated',     a:72, t:195},
            {n:'Calls & convos',      a:158,t:420, calls:true},
            {n:'Appointments booked', a:34, t:96},
            {n:'Presentations',       a:14, t:54}
          ],
          outcome:[
            {n:'Commitments received',a:21, t:72, tone:'red'},
            {n:'Contracts accepted',  a:8,  t:30, tone:'red'},
            {n:'Deals closed',        a:2,  t:15, tone:'red'},
            {n:'Revenue closed',      a:85, t:600,tone:'red',  fmt:'k'}
          ],
          q:{ score:[61,'▼','7'], next:[38,'▼','9%'], meddic:[3.1,'▼','0.4'], drill:158 }
        },
        year: {
          pipe:{ actual:2480, target:5600, pct:44, healthLabel:'Below target · 44%', healthTone:'red' },
          activity:[
            {n:'Leads generated',     a:290, t:780},
            {n:'Calls & convos',      a:632, t:1680, calls:true},
            {n:'Appointments booked', a:138, t:384},
            {n:'Presentations',       a:58,  t:216}
          ],
          outcome:[
            {n:'Commitments received',a:84,  t:288, tone:'red'},
            {n:'Contracts accepted',  a:32,  t:120, tone:'red'},
            {n:'Deals closed',        a:9,   t:60,  tone:'red'},
            {n:'Revenue closed',      a:340, t:2400,tone:'red',  fmt:'k'}
          ],
          q:{ score:[62,'▼','9'], next:[39,'▼','12%'], meddic:[3.1,'▼','0.5'], drill:632 }
        }
      },
      read: 'Low activity, and the calls that happen are leaking the next step. Sara is at 30–40% of every activity metric — and only {nextHL} of her calls end with a booked next step. This is effort and call execution. Start with the next-step habit. Coaching call queued.',
      drillFmt:(n,kind)=>`View the ${n} calls with no next step secured →`,
      drillFromQ: q => q.next[0]                  // not used directly, but kept for clarity
    },

    kevin: {
      id:'kevin', name:'Kevin Hayes', role:'Senior AE', init:'KH',
      avatarTone:'purple', status:'exceeding', statusLabel:'Exceeding', statusTone:'purple',
      periods: {
        week: {
          pipe:{ actual:210, target:185, pct:114, healthLabel:'Strong · 114%', healthTone:'purple' },
          activity:[
            {n:'Leads generated',     a:24, t:20},
            {n:'Calls & convos',      a:58, t:50, calls:true},
            {n:'Appointments booked', a:13, t:11},
            {n:'Presentations',       a:8,  t:6}
          ],
          outcome:[
            {n:'Commitments received',a:11, t:9,  tone:'green'},
            {n:'Contracts accepted',  a:5,  t:4,  tone:'green'},
            {n:'Deals closed',        a:3,  t:2,  tone:'green'},
            {n:'Revenue closed',      a:120,t:90, tone:'green', fmt:'k'}
          ],
          q:{ score:[83,'▲','2'], next:[78,'▲','2%'], meddic:[5.0,'▲','0.1'], drill:50 }
        },
        month: {
          pipe:{ actual:890, target:790, pct:113, healthLabel:'Strong · 113%', healthTone:'purple' },
          activity:[
            {n:'Leads generated',     a:96, t:84},
            {n:'Calls & convos',      a:212,t:185, calls:true},
            {n:'Appointments booked', a:48, t:40},
            {n:'Presentations',       a:30, t:25}
          ],
          outcome:[
            {n:'Commitments received',a:38, t:33, tone:'green'},
            {n:'Contracts accepted',  a:18, t:15, tone:'green'},
            {n:'Deals closed',        a:9,  t:7,  tone:'green'},
            {n:'Revenue closed',      a:340,t:280,tone:'green', fmt:'k'}
          ],
          q:{ score:[84,'▲','3'], next:[80,'▲','2%'], meddic:[5.1,'▲','0.2'], drill:212 }
        },
        quarter: {
          pipe:{ actual:2680, target:2370, pct:113, healthLabel:'Strong · 113%', healthTone:'purple' },
          activity:[
            {n:'Leads generated',     a:286, t:255},
            {n:'Calls & convos',      a:622, t:555, calls:true},
            {n:'Appointments booked', a:142, t:120},
            {n:'Presentations',       a:88,  t:75}
          ],
          outcome:[
            {n:'Commitments received',a:114, t:99,  tone:'green'},
            {n:'Contracts accepted',  a:54,  t:45,  tone:'green'},
            {n:'Deals closed',        a:26,  t:21,  tone:'green'},
            {n:'Revenue closed',      a:1020,t:840, tone:'green', fmt:'k'}
          ],
          q:{ score:[84,'▲','3'], next:[80,'▲','2%'], meddic:[5.1,'▲','0.2'], drill:622 }
        },
        year: {
          pipe:{ actual:9100, target:8050, pct:113, healthLabel:'Strong · 113%', healthTone:'purple' },
          activity:[
            {n:'Leads generated',     a:1156, t:1020},
            {n:'Calls & convos',      a:2480, t:2220, calls:true},
            {n:'Appointments booked', a:568,  t:480},
            {n:'Presentations',       a:352,  t:300}
          ],
          outcome:[
            {n:'Commitments received',a:454,  t:396, tone:'green'},
            {n:'Contracts accepted',  a:214,  t:180, tone:'green'},
            {n:'Deals closed',        a:102,  t:84,  tone:'green'},
            {n:'Revenue closed',      a:4080, t:3360,tone:'green', fmt:'k'}
          ],
          q:{ score:[85,'▲','4'], next:[81,'▲','3%'], meddic:[5.2,'▲','0.3'], drill:2480 }
        }
      },
      read: 'Exceeding on every front. Kevin is over target on pipeline and his calls score {scoreHL} — the highest on the team. Consider having him run a call-review session for the others.',
      drillFmt:(n)=>`View the ${n} recorded calls behind these numbers →`
    }
  };

  /* ---------- helpers ---------- */
  const escq = s => String(s).replace(/'/g,"\\'");

  function pctOf(a, t){ return t === 0 ? 0 : Math.round((a / t) * 100); }
  function fmtVal(a, fmt){ return fmt === 'k' ? '$' + a + 'K' : String(a); }

  function toneClassForQ(metric, v){
    // tone heuristic per metric type
    if(metric === 'score'){ if(v>=75) return 'good'; if(v>=65) return 'warn'; return 'bad'; }
    if(metric === 'next'){  if(v>=65) return 'good'; if(v>=50) return 'warn'; return 'bad'; }
    if(metric === 'meddic'){ if(v>=4.5) return 'good'; if(v>=3.8) return 'warn'; return 'bad'; }
    return 'good';
  }
  function trendCls(arrow){ return arrow === '▲' ? 'up' : arrow === '▼' ? 'down' : 'flat'; }

  /* ---------- period bar ---------- */
  function periodBar(){
    const cur = TM_STATE.period;
    const p = PERIOD_LABELS[cur];
    return `
      <div class="tm-period-bar">
        <div class="tm-period-bar-l">Viewing all metrics at <strong>${p.name}</strong> · ${p.label} · ${p.progress}% through</div>
        <div class="tm-period-toggle" role="tablist">
          ${['week','month','quarter','year'].map(k => `
            <button class="tm-period-btn ${k===cur?'active':''}" onclick="TM.setPeriod('${k}')">${PERIOD_LABELS[k].name}</button>
          `).join('')}
        </div>
      </div>`;
  }

  /* ---------- rep card ---------- */
  function repCard(rep){
    const d = rep.periods[TM_STATE.period];
    const p = PERIOD_LABELS[TM_STATE.period];

    // Activity rows
    const activityHTML = d.activity.map(row => {
      const pct = pctOf(row.a, row.t);
      const w   = Math.min(100, pct);
      if(row.calls){
        return `
          <div class="tm-calls-row" id="tm-calls-${rep.id}" onclick="TM.toggleQuality('${rep.id}')">
            <div class="tm-row" style="border-top:none;padding:0">
              <span class="tm-row-name"><span class="tm-chev">▶</span>${row.n}<span class="tm-quality-hint">+ quality</span></span>
              <span class="tm-row-num">${row.a} of ${row.t}</span>
              <span class="tm-row-pct">${pct}%</span>
              <span class="tm-row-bar"><span class="tm-row-bar-fill" style="width:${w}%"></span></span>
            </div>
          </div>
          ${qualityPanel(rep, d)}`;
      }
      return `
        <div class="tm-row">
          <span class="tm-row-name">${row.n}</span>
          <span class="tm-row-num">${row.a} of ${row.t}</span>
          <span class="tm-row-pct">${pct}%</span>
          <span class="tm-row-bar"><span class="tm-row-bar-fill" style="width:${w}%"></span></span>
        </div>`;
    }).join('');

    // Outcome rows
    const outcomeRows = d.outcome.map((row, i, arr) => {
      const pct = pctOf(row.a, row.t);
      const w = Math.min(100, pct);
      const aTxt = fmtVal(row.a, row.fmt);
      const tTxt = fmtVal(row.t, row.fmt);
      // Bar color: green for the strongest row (highest pct), red for the weakest
      const maxPct = Math.max(...arr.map(r=>pctOf(r.a, r.t)));
      const minPct = Math.min(...arr.map(r=>pctOf(r.a, r.t)));
      const barCls = pct===maxPct && pct>0 ? 'green' : (pct===minPct ? 'red' : '');
      // Pct chip tone
      const chipCls = row.tone === 'green' ? 'green' : row.tone === 'red' ? 'red' : '';
      return `
        <div class="tm-row">
          <span class="tm-row-name">${row.n}</span>
          <span class="tm-row-num">${aTxt} of ${tTxt}</span>
          <span class="tm-row-pct ${chipCls}">${pct}%</span>
          <span class="tm-row-bar"><span class="tm-row-bar-fill ${barCls}" style="width:${w}%"></span></span>
        </div>`;
    }).join('');

    // Pipe values render with $ + K. When BOTH actual and target are >= $1000K
    // we drop the trailing zero on each (e.g. 1820 → "$182K", 2300 → "$230K")
    // so the numbers read cleanly. Applied to both or neither so the displayed
    // ratio always matches the underlying pct.
    const dropZero = d.pipe.actual >= 1000 && d.pipe.target >= 1000;
    const fmtPipeK = (k) => (dropZero ? `$${String(k).slice(0,-1)}K` : `$${k}K`);
    const pipeActual = fmtPipeK(d.pipe.actual);
    const pipeTarget = fmtPipeK(d.pipe.target);
    const pipeFill = Math.min(120, d.pipe.pct);

    // Silni's read — inject the call-score figure highlighted
    const q = d.q;
    const scoreHL = `<span class="tm-inline-hl">${q.score[0]}/100</span>`;
    const nextHL  = `<span class="tm-inline-hl">${q.next[0]}%</span>`;
    const readText = rep.read
      .replace('{periodLabel}', p.name.toLowerCase() + 'ly'.replace(/yly$/,'ly'))
      .replace('{scoreHL}', scoreHL)
      .replace('{nextHL}', nextHL);

    // Coaching toast hint (Sara gets the pre-filled mention)
    const coachToast = rep.id === 'sara'
      ? 'Coaching note opened — pre-filled with the call-quality insight (next step not secured in 62% of calls).'
      : `Coaching note composer opened for ${rep.name.split(' ')[0]}.`;

    return `
      <div class="tm-card" id="tm-card-${rep.id}">

        <!-- HEADER -->
        <div class="tm-head">
          <div class="tm-av ${rep.avatarTone}">${rep.init}</div>
          <div class="tm-head-info">
            <div class="tm-name">${rep.name}</div>
            <div class="tm-role">${rep.role}</div>
            <span class="tm-status ${rep.statusTone}">${rep.statusLabel}</span>
          </div>
          <button class="tm-menu" onclick="TM.cardMenu('${rep.id}')" aria-label="Menu">⋯</button>
        </div>

        <!-- PIPELINE COVERAGE -->
        <div class="tm-pipe">
          <div class="tm-pipe-top">
            <span class="tm-pipe-label">Pipeline coverage</span>
            <span class="tm-snap-tag">Snapshot</span>
          </div>
          <div class="tm-pipe-mid">
            <div class="tm-pipe-val numpair">
              <span class="np-cur">${pipeActual}</span>
              <span class="np-div">/</span>
              <span class="np-tgt">${pipeTarget}</span>
            </div>
            <span class="tm-pipe-health ${d.pipe.healthTone}">${d.pipe.healthLabel}</span>
          </div>
          <div class="tm-pipe-bar"><div class="tm-pipe-bar-fill ${d.pipe.healthTone}" style="width:${pipeFill}%"></div></div>
        </div>

        <!-- ACTIVITY -->
        <div class="tm-sec">
          <div class="tm-sec-head">
            <span class="tm-sec-label"><span class="tm-sec-dot blue"></span>Activity · under rep's control</span>
            <span class="tm-sec-tag">All at ${p.name.toLowerCase()}</span>
          </div>
          ${activityHTML}
        </div>

        <!-- OUTCOME -->
        <div class="tm-sec">
          <div class="tm-sec-head">
            <span class="tm-sec-label"><span class="tm-sec-dot amber"></span>Outcome · not under rep's control</span>
          </div>
          ${outcomeRows}
        </div>

        <!-- SILNI READ -->
        <div class="tm-read">
          <div class="tm-read-av"></div>
          <div class="tm-read-body">${readText}</div>
        </div>

        <!-- ACTIONS -->
        <div class="tm-actions">
          <button class="tm-btn primary" onclick="TM.cardAction('view-deals','${rep.id}')">View deals</button>
          <button class="tm-btn" onclick="TM.cardAction('coach','${rep.id}')">Send coaching note</button>
          <button class="tm-btn" onclick="TM.cardAction('schedule','${rep.id}')">Schedule 1:1</button>
        </div>
      </div>`;
  }

  /* ---------- call quality panel ---------- */
  function qualityPanel(rep, d){
    const q = d.q;
    const scoreToneCls  = toneClassForQ('score',  q.score[0]);
    const nextToneCls   = toneClassForQ('next',   q.next[0]);
    const meddicToneCls = toneClassForQ('meddic', q.meddic[0]);

    const meddicFlat = q.meddic[1] === '—' || q.meddic[1] === '';
    const meddicTxt  = meddicFlat ? '— flat' : `${q.meddic[1]} ${q.meddic[2]}`;

    // Footer per rep
    const footers = {
      oliver:   'Strong discovery, and next steps are consistently locked in.',
      sara:   'Calls end without a booked next step 6 times out of 10, and the trend is sliding.',
      kevin: 'Consistently high-quality calls — a model for the rest of the team.'
    };
    const footer = footers[rep.id] || '';

    // Drill-down button text — Sara is a special case (calls with no next step)
    let drillText;
    if(rep.id === 'sara'){
      const noNext = Math.round(d.q.drill * (100 - q.next[0]) / 100);
      drillText = `View the ${noNext} calls with no next step secured →`;
    } else {
      drillText = `View the ${q.drill} recorded calls behind these numbers →`;
    }

    return `
      <div class="tm-quality" id="tm-quality-${rep.id}">
        <div class="tm-q-head">
          <span class="tm-q-title">Call quality — how the conversations are going</span>
          <span class="tm-q-demo">Demo: simulated</span>
        </div>

        <div class="tm-q-row">
          <span class="tm-q-name">Avg call score</span>
          <span class="tm-q-val ${scoreToneCls}">${q.score[0]}<span class="unit">/100</span></span>
          <span class="tm-q-trend ${trendCls(q.score[1])}">${q.score[1]==='—'?'— flat':q.score[1]+' '+q.score[2]} <small>vs last month</small></span>
          <span class="tm-q-bar"><span class="tm-q-bar-fill ${scoreToneCls}" style="width:${q.score[0]}%"></span></span>
        </div>

        <div class="tm-q-row">
          <span class="tm-q-name">Next step secured</span>
          <span class="tm-q-val ${nextToneCls}">${q.next[0]}<span class="unit">%</span></span>
          <span class="tm-q-trend ${trendCls(q.next[1])}">${q.next[1]==='—'?'— flat':q.next[1]+' '+q.next[2]} <small>vs last month</small></span>
          <span class="tm-q-bar"><span class="tm-q-bar-fill ${nextToneCls}" style="width:${q.next[0]}%"></span></span>
        </div>

        <div class="tm-q-row">
          <span class="tm-q-name">MEDDIC coverage</span>
          <span class="tm-q-val ${meddicToneCls}">${q.meddic[0]}<span class="unit">/6</span></span>
          <span class="tm-q-trend ${trendCls(q.meddic[1])}">${meddicTxt} <small>vs last month</small></span>
          <span class="tm-q-bar"><span class="tm-q-bar-fill ${meddicToneCls}" style="width:${(q.meddic[0]/6)*100}%"></span></span>
        </div>

        <div class="tm-q-foot">${footer}</div>
        <button class="tm-q-drill" onclick="event.stopPropagation(); TM.drill('${rep.id}')">${drillText}</button>
      </div>`;
  }

  /* ---------- public API ---------- */
  function render(){
    return `${periodBar()}<div class="tm-grid">${cardsGrid()}</div>`;
  }
  function periodBarHTML(){ return periodBar(); }
  function cardsGridHTML(){ return `<div class="tm-grid">${cardsGrid()}</div>`; }
  function cardsGrid(){
    return Object.values(TM_REPS).map(repCard).join('');
  }

  function setPeriod(p){
    if(!PERIOD_LABELS[p]) return;
    TM_STATE.period = p;
    const body = document.querySelector('.m-body');
    if(body && window.MGR && window.MGR._internal && window.MGR._internal.M.tab === 'team'){
      const tw = (window.MGR_EXT && window.MGR_EXT.teamWorkload) ? window.MGR_EXT.teamWorkload() : '';
      body.innerHTML = periodBarHTML() + tw + cardsGridHTML();
      if(window.MGR_EXT && window.MGR_EXT.afterRender) window.MGR_EXT.afterRender('team');
    }
  }

  function toggleQuality(repId){
    const row   = document.getElementById('tm-calls-'+repId);
    const panel = document.getElementById('tm-quality-'+repId);
    if(!row || !panel) return;
    const opening = !panel.classList.contains('open');
    panel.classList.toggle('open', opening);
    row.classList.toggle('open', opening);
  }

  function drill(repId){
    const rep = TM_REPS[repId];
    const d   = rep.periods[TM_STATE.period];
    if(repId === 'sara'){
      const noNext = Math.round(d.q.drill * (100 - d.q.next[0]) / 100);
      toast(`Opening filtered call list — ${noNext} of Sara's recorded calls with no next step secured.`);
    } else {
      toast(`Opening filtered call list — ${d.q.drill} recorded calls behind ${rep.name.split(' ')[0]}'s numbers.`);
    }
  }

  function cardAction(kind, repId){
    const rep = TM_REPS[repId];
    const first = rep.name.split(' ')[0];
    if(kind === 'view-deals'){
      if(window.MGR && window.MGR.viewRepDeals) window.MGR.viewRepDeals(repId);
      else toast(`Opening ${first}'s deals.`);
    } else if(kind === 'coach'){
      if(repId === 'sara'){
        toast('Coaching note opened — pre-filled with the call-quality insight (next step not secured in 62% of calls).');
      } else {
        toast(`Coaching note composer opened for ${first}.`);
      }
    } else if(kind === 'schedule'){
      toast(`1:1 scheduled with ${first} for next available slot.`);
    }
  }

  function cardMenu(repId){
    toast(`Menu for ${TM_REPS[repId].name.split(' ')[0]}: Reassign deals, View profile, Adjust targets.`);
  }

  function toast(msg){
    if(window.MGR && typeof window.MGR.toast === 'function'){ window.MGR.toast(msg); return; }
    // fallback
    let el = document.querySelector('.m-toast');
    if(!el){ el = document.createElement('div'); el.className='m-toast'; document.body.appendChild(el); }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(()=>el.classList.remove('show'), 2200);
  }

  window.TM = { render, periodBarHTML, cardsGridHTML, setPeriod, toggleQuality, drill, cardAction, cardMenu, _state: TM_STATE, _reps: TM_REPS };
})();
