/* ============================================================
   MANAGER VIZ — Hand-rolled SVG visualizations
   Loaded after manager-extensions.js. Exposes window.MGR_VIZ
   ============================================================ */
(function(){
  const V = {};

  const COLORS = {
    blue:'#1E9EDA', blueDark:'#1580B8', blueLight:'#EBF7FE',
    green:'#22C55E', greenDark:'#15803D',
    amber:'#F5C345',
    red:'#EF4444', redDark:'#B91C1C',
    purple:'#7C3AED', purpleLight:'#EDE9FE',
    navy:'#1C2B3A', muted:'#64748B',
    border:'#E2E8F0',
    terra:'#DC6A4D',
  };

  /* ---------- shared helpers ---------- */
  function uid(p){ return p+'-'+Math.random().toString(36).slice(2,9); }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g, c=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c])); }

  /* ============================================================
     VIZ 1 — Pipeline Funnel
     ============================================================ */
  V.funnel = function(rows, opts){
    opts = opts || {};
    const sortBy = opts.sortBy || 'value';
    const W = 600, H = 320;
    const segH = 56, gap = 4;
    const gid = uid('fn');
    // narrowing factors per row
    const factors = rows.map((_,i)=> 1 - i*0.12);
    return `
      <div class="mv-funnel-wrap">
        <svg class="mv-funnel" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Pipeline funnel">
          <defs>
            <linearGradient id="${gid}-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="${COLORS.blueLight}"/>
              <stop offset="1" stop-color="${COLORS.blue}"/>
            </linearGradient>
            <linearGradient id="${gid}-fill-h" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="#D5EDFA"/>
              <stop offset="1" stop-color="${COLORS.blueDark}"/>
            </linearGradient>
          </defs>
          ${rows.map((r,i)=>{
            const yTop = i * (segH + gap) + 6;
            const yBot = yTop + segH;
            const wTop = W * factors[i];
            const wBot = W * (factors[i+1] !== undefined ? factors[i+1] : factors[i]*0.92);
            const xTop = (W - wTop) / 2;
            const xBot = (W - wBot) / 2;
            const empty = (sortBy==='value' ? r.sum : r.count) === 0;
            const points = `${xTop},${yTop} ${xTop+wTop},${yTop} ${xBot+wBot},${yBot} ${xBot},${yBot}`;
            const cy = (yTop + yBot)/2;
            const cx = W/2;
            // drop-off connector to next
            let drop = '';
            if(i < rows.length-1){
              const dropPrev = r.count;
              const dropNext = rows[i+1].count;
              const fall = Math.max(0, dropPrev - dropNext);
              const tk = Math.min(8, 1 + fall*1.2);
              const yA = yBot;
              const yB = yBot + gap;
              drop = `<line x1="${cx}" y1="${yA}" x2="${cx}" y2="${yB}" stroke="${COLORS.border}" stroke-width="${tk}" stroke-linecap="round" opacity="0.7"/>`;
            }
            return `
              <g class="mv-fn-row ${empty?'empty':''}" data-stage="${esc(r.s)}" tabindex="0" role="button" aria-label="${esc(r.label)} — ${r.count} deals, $${r.sum}K">
                <polygon class="mv-fn-seg" points="${points}"
                  fill="${empty?'transparent':`url(#${gid}-fill)`}"
                  stroke="${empty?COLORS.border:'transparent'}"
                  stroke-dasharray="${empty?'4 3':'0'}"
                  stroke-width="1.5"/>
                <text x="${xTop-12}" y="${cy+4}" text-anchor="end" font-size="12" font-weight="600" fill="${COLORS.navy}">${esc(r.label)}</text>
                ${empty
                  ? `<text x="${cx}" y="${cy+5}" text-anchor="middle" font-size="13" fill="${COLORS.muted}">— 0 deals</text>`
                  : `<text x="${cx}" y="${cy-2}" text-anchor="middle" font-size="17" font-weight="700" fill="#fff">${r.count}</text>
                     <text x="${cx}" y="${cy+15}" text-anchor="middle" font-size="11" fill="rgba(255,255,255,0.92)">${r.count===1?'deal':'deals'} · $${r.sum}K</text>`}
                ${drop}
                <title>${esc(r.label)} · ${r.count} ${r.count===1?'deal':'deals'} · $${r.sum}K · ${esc(r.tip||'')}</title>
              </g>`;
          }).join('')}
        </svg>
        <div class="mv-funnel-axis">Bar width = ${sortBy==='value'?'pipeline value (narrower = later stage)':'deal count (narrower = later stage)'}</div>
      </div>
    `;
  };

  /* ============================================================
     VIZ 1b — Vertical funnel (Cold → Closing, narrowing)
     ============================================================ */
  V.vfunnel = function(rows){
    // rows: ordered [{stage, label, count, sum, colorKey}], top→bottom
    // We render the spec'd 5-stage funnel: 250px tall, narrowing.
    // Y bands for each stage (top, bot, leftTop, rightTop, leftBot, rightBot)
    const bands = [
      { yT:6,   yB:50,  lT:10,  rT:970, lB:65,  rB:915, lx:100, rx:880 },
      { yT:54,  yB:98,  lT:67,  rT:913, lB:122, rB:858, lx:160, rx:820 },
      { yT:102, yB:146, lT:124, rT:856, lB:179, rB:801, lx:215, rx:765 },
      { yT:150, yB:194, lT:181, rT:799, lB:236, rB:744, lx:275, rx:705 },
      { yT:198, yB:242, lT:238, rT:742, lB:293, rB:687, lx:335, rx:645 },
    ];
    const fmtMoney = n => {
      if(n >= 1000) return '$' + (n/1000).toFixed(n%1000===0?0:2).replace(/\.?0+$/,'') + 'M';
      return '$' + n + 'K';
    };
    const grads = [
      { id:'lfCold',  c1:'#94A3B8', c2:'#64748B', dotHex:'#64748B' },
      { id:'lfDisc',  c1:'#60A5FA', c2:'#2563EB', dotHex:'#2563EB' },
      { id:'lfQual',  c1:'#818CF8', c2:'#4F46E5', dotHex:'#4F46E5' },
      { id:'lfProp',  c1:'#FBBF24', c2:'#D97706', dotHex:'#D97706' },
      { id:'lfClose', c1:'#34D399', c2:'#059669', dotHex:'#059669' },
    ];
    const totalDeals = rows.reduce((a,r)=>a+r.count,0);
    const totalSum   = rows.reduce((a,r)=>a+r.sum,0);
    return `
      <div class="vfunnel-wrap">
        <svg viewBox="0 0 980 250" width="100%" height="250" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Pipeline by stage">
          <defs>
            ${grads.map(g=>`
              <linearGradient id="${g.id}" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="${g.c1}"/><stop offset="1" stop-color="${g.c2}"/>
              </linearGradient>`).join('')}
            <filter id="lfShadow" x="-5%" y="-5%" width="110%" height="110%">
              <feDropShadow dx="0" dy="1.5" stdDeviation="1.5" flood-opacity="0.08"/>
            </filter>
          </defs>
          ${rows.map((r,i)=>{
            const b = bands[i]; const g = grads[i];
            const midY = (b.yT + b.yB)/2 + 4;
            const leftX = b.lx;
            const rightX = b.rx;
            const points = `${b.lT},${b.yT} ${b.rT},${b.yT} ${b.rB},${b.yB} ${b.lB},${b.yB}`;
            return `
              <g class="vfunnel-seg" data-stage="${r.stage}" style="cursor:pointer">
                <polygon points="${points}" fill="url(#${g.id})" filter="url(#lfShadow)"/>
                <text x="490" y="${midY-3}" text-anchor="middle" fill="white" font-family="DM Sans, system-ui" font-size="13" font-weight="700" letter-spacing="0.05em" pointer-events="none">${r.label.toUpperCase()}</text>
                <text x="${leftX}" y="${midY-3}" text-anchor="middle" fill="white" font-family="DM Sans, system-ui" font-size="12" font-weight="600" opacity="0.95" pointer-events="none">${r.count} ${r.count===1?'deal':'deals'}</text>
                <text x="${rightX}" y="${midY-3}" text-anchor="middle" fill="white" font-family="DM Sans, system-ui" font-size="12" font-weight="600" opacity="0.95" pointer-events="none">${fmtMoney(r.sum)}</text>
                <title>${r.label}: ${r.count} ${r.count===1?'deal':'deals'} · ${fmtMoney(r.sum)}</title>
              </g>`;
          }).join('')}
        </svg>
        <div class="vfunnel-legend">
          ${rows.map((r,i)=>`
            <div class="leg" data-stage="${r.stage}" style="cursor:pointer">
              <span class="dot" style="background:${grads[i].dotHex}"></span>${r.label}
              <span class="count">${r.count}</span>
            </div>`).join('')}
          <div class="totals">${totalDeals} deals across ${rows.length} stages · <b>${fmtMoney(totalSum)}</b> total pipeline</div>
        </div>
      </div>
    `;
  };

  /* ============================================================
     VIZ 2b — Campaign engagement line chart (with axes + peak)
     ============================================================ */
  V.engagementChart = function(opts){
    // opts: { peakDay, peakOpens, opens: [{day, val}] }
    opts = opts || {};
    const W = 500, H = 200;
    const padL = 38, padR = 16, padT = 22, padB = 30;
    const innerW = W - padL - padR;
    const innerH = H - padT - padB;
    const yMax = 28;
    const yTicks = [0, 7, 14, 21, 28];
    const xLabels = [['Day 1',1], ['Day 7',7], ['Day 14',14], ['Day 21',21], ['Day 28',28]];
    const data = opts.opens || [
      {day:1,val:3},{day:3,val:8},{day:5,val:14},{day:8,val:19},
      {day:12,val:15},{day:16,val:11},{day:20,val:9},{day:24,val:6},{day:28,val:5}
    ];
    const xMin = 1, xMax = 28;
    const xPos = d => padL + ((d-xMin)/(xMax-xMin))*innerW;
    const yPos = v => padT + (1 - v/yMax)*innerH;
    const peakDay = opts.peakDay || 8;
    const peakVal = opts.peakOpens || 19;
    const peakPt = data.find(d=>d.day===peakDay) || {day:peakDay,val:peakVal};

    const linePath = data.map((d,i)=> (i===0?'M':'L') + xPos(d.day).toFixed(1) + ',' + yPos(d.val).toFixed(1)).join(' ');
    const areaPath = linePath + ` L${xPos(data[data.length-1].day).toFixed(1)},${padT+innerH} L${xPos(data[0].day).toFixed(1)},${padT+innerH} Z`;

    return `
      <div class="eng-chart">
        <div class="eng-head">
          <div class="eng-title">Engagement over time</div>
          <div class="eng-peak">Peak: Day ${peakDay} · ${peakVal} opens</div>
        </div>
        <div class="eng-body">
          <svg viewBox="0 0 ${W} ${H}" width="100%" height="200" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Engagement over time">
            <text x="10" y="${padT + innerH/2}" font-family="DM Sans, system-ui" font-size="10" font-weight="600" fill="#64748B" text-anchor="middle" transform="rotate(-90, 10, ${padT + innerH/2})">Opens</text>
            ${yTicks.map(t=>{
              const y = yPos(t);
              return `
                <line x1="${padL}" y1="${y}" x2="${W-padR}" y2="${y}" stroke="#E2E8F0" stroke-width="1" stroke-dasharray="3,3"/>
                <text x="${padL-6}" y="${y+3}" text-anchor="end" font-family="DM Sans, system-ui" font-size="10" fill="#64748B">${t}</text>
              `;
            }).join('')}
            <line x1="${padL}" y1="${padT+innerH}" x2="${W-padR}" y2="${padT+innerH}" stroke="#CBD5E1" stroke-width="1"/>
            <path d="${areaPath}" fill="#22C55E" fill-opacity="0.1"/>
            <path d="${linePath}" fill="none" stroke="#22C55E" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
            ${data.map(d=> d.day===peakDay ? '' : `<circle cx="${xPos(d.day)}" cy="${yPos(d.val)}" r="3.5" fill="#22C55E"/>`).join('')}
            <text x="${xPos(peakPt.day)}" y="${yPos(peakPt.val)-10}" text-anchor="middle" font-family="DM Sans, system-ui" font-size="10" font-weight="700" fill="#15803D">${peakVal} opens</text>
            <circle cx="${xPos(peakPt.day)}" cy="${yPos(peakPt.val)}" r="4.5" fill="#22C55E" stroke="white" stroke-width="2"/>
            ${xLabels.map(([l,d])=>`<text x="${xPos(d)}" y="${H-10}" text-anchor="middle" font-family="DM Sans, system-ui" font-size="10" fill="#64748B">${l}</text>`).join('')}
          </svg>
        </div>
        <div class="eng-caption"><strong>Currently declining.</strong> Engagement peaked at Day 8 and has trailed off. Consider refreshing the sequence's value content.</div>
      </div>
    `;
  };

  /* ============================================================
     VIZ 2c — Forecast accuracy two-column (chart + stat block)
     ============================================================ */
  V.accuracyTwoCol = function(rows){
    // rows: [{m, f, a}] — a may be null for ongoing
    const W = 500, H = 220;
    const padL = 50, padR = 16, padT = 28, padB = 32;
    const innerW = W - padL - padR;
    const innerH = H - padT - padB;
    const yTicks = [200, 300, 400, 500];
    const yMin = 200, yMax = 500;
    const xPos = i => padL + (i/(rows.length-1))*innerW;
    const yPos = v => padT + (1 - (v-yMin)/(yMax-yMin))*innerH;
    const fPath = rows.map((r,i)=> (i===0?'M':'L') + xPos(i).toFixed(1) + ',' + yPos(r.f).toFixed(1)).join(' ');
    const aRows = rows.filter(r=>r.a!=null);
    const aPath = aRows.map((r,i)=> (i===0?'M':'L') + xPos(rows.indexOf(r)).toFixed(1) + ',' + yPos(r.a).toFixed(1)).join(' ');

    return `
      <div class="acc-grid">
        <div class="acc-chart-wrap">
          <div class="acc-legend">
            <span><i style="background:#1E9EDA"></i>Forecast</span>
            <span><i style="background:#22C55E"></i>Actual</span>
          </div>
          <svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Forecast accuracy">
            ${yTicks.map(t=>{
              const y = yPos(t);
              return `
                <line x1="${padL}" y1="${y}" x2="${W-padR}" y2="${y}" stroke="#E2E8F0" stroke-width="1" stroke-dasharray="3,3"/>
                <text x="${padL-8}" y="${y+3}" text-anchor="end" font-family="DM Sans, system-ui" font-size="10" fill="#64748B">$${t}K</text>
              `;
            }).join('')}
            <line x1="${padL}" y1="${padT+innerH}" x2="${W-padR}" y2="${padT+innerH}" stroke="#CBD5E1" stroke-width="1"/>
            <path d="${fPath}" fill="none" stroke="#1E9EDA" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="${aPath}" fill="none" stroke="#22C55E" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
            ${rows.map((r,i)=>{
              const fx = xPos(i), fy = yPos(r.f);
              const isLastF = i === rows.length-1;
              const fDot = isLastF
                ? `<circle cx="${fx}" cy="${fy}" r="4" fill="white" stroke="#1E9EDA" stroke-width="2"/>`
                : `<circle cx="${fx}" cy="${fy}" r="3.5" fill="#1E9EDA"/>`;
              const aDot = r.a!=null ? `<circle cx="${fx}" cy="${yPos(r.a)}" r="3.5" fill="#22C55E"/>` : '';
              return fDot + aDot;
            }).join('')}
            ${rows.map((r,i)=>`<text x="${xPos(i)}" y="${H-10}" text-anchor="middle" font-family="DM Sans, system-ui" font-size="10" fill="#64748B">${r.m}</text>`).join('')}
          </svg>
        </div>
        <div class="acc-stat">
          <div class="acc-stat-l">AVERAGE ACCURACY</div>
          <div class="acc-stat-v">93%</div>
          <div class="acc-stat-vs">vs. Industry CRM avg <span>70–75%</span></div>
          <div class="acc-stat-pill">↑ 23% more accurate</div>
        </div>
      </div>
    `;
  };

  /* ============================================================
     VIZ 2 — Forecast accuracy line chart (forecast vs actual)
     ============================================================ */
  V.forecastChart = function(data){
    // data: [{m, f, a}] where a may be null for ongoing
    const W = 700, H = 240;
    const padL = 50, padR = 18, padT = 18, padB = 30;
    const xs = (i)=> padL + (i/(data.length-1)) * (W - padL - padR);
    const yMin = 200, yMax = 500;
    const ys = (v)=> padT + (1 - (v - yMin)/(yMax - yMin)) * (H - padT - padB);
    const gid = uid('fc');
    const gridY = [200,300,400,500];
    const fpts = data.map((d,i)=>`${xs(i)},${ys(d.f)}`).join(' ');
    const apts = data.filter(d=>d.a!=null).map((d,i)=>`${xs(i)},${ys(d.a)}`).join(' ');
    const fAreaPath = `M ${xs(0)},${ys(yMin)} L ${data.map((d,i)=>`${xs(i)},${ys(d.f)}`).join(' L ')} L ${xs(data.length-1)},${ys(yMin)} Z`;
    const aLast = data.findIndex(d=>d.a==null);
    const aIdxLast = aLast === -1 ? data.length-1 : aLast - 1;
    const aAreaPath = aIdxLast >= 0
      ? `M ${xs(0)},${ys(yMin)} L ${data.slice(0,aIdxLast+1).map((d,i)=>`${xs(i)},${ys(d.a)}`).join(' L ')} L ${xs(aIdxLast)},${ys(yMin)} Z`
      : '';
    return `
      <svg class="mv-fc" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Forecast vs actual over 6 months">
        <defs>
          <linearGradient id="${gid}-f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${COLORS.blue}" stop-opacity="0.20"/><stop offset="1" stop-color="${COLORS.blue}" stop-opacity="0"/></linearGradient>
          <linearGradient id="${gid}-a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${COLORS.green}" stop-opacity="0.22"/><stop offset="1" stop-color="${COLORS.green}" stop-opacity="0"/></linearGradient>
        </defs>
        <!-- gridlines -->
        ${gridY.map(g=>`
          <line x1="${padL}" y1="${ys(g)}" x2="${W-padR}" y2="${ys(g)}" stroke="${COLORS.border}" stroke-width="1" stroke-dasharray="2 3"/>
          <text x="${padL-8}" y="${ys(g)+4}" text-anchor="end" font-size="10.5" fill="${COLORS.muted}">$${g}K</text>
        `).join('')}
        <!-- x labels -->
        ${data.map((d,i)=>`<text x="${xs(i)}" y="${H-padB+18}" text-anchor="middle" font-size="11" fill="${COLORS.muted}">${esc(d.m)}</text>`).join('')}
        <!-- area fills -->
        <path d="${fAreaPath}" fill="url(#${gid}-f)"/>
        ${aAreaPath ? `<path d="${aAreaPath}" fill="url(#${gid}-a)"/>` : ''}
        <!-- forecast line -->
        <polyline points="${fpts}" fill="none" stroke="${COLORS.blue}" stroke-width="2" stroke-linejoin="round"/>
        ${data.map((d,i)=>{
          const ongoing = d.a==null && i===data.length-1;
          return `<circle cx="${xs(i)}" cy="${ys(d.f)}" r="4" fill="${ongoing?'#fff':COLORS.blue}" stroke="${COLORS.blue}" stroke-width="${ongoing?2:1.5}"><title>${esc(d.m)}: $${d.f}K forecast${d.a!=null?` / $${d.a}K actual / ${Math.round((1 - Math.abs(d.f-d.a)/d.f)*100)}% accuracy`:' (ongoing)'}</title></circle>`;
        }).join('')}
        <!-- actual line -->
        ${apts.split(' ').length>=2 ? `<polyline points="${apts}" fill="none" stroke="${COLORS.green}" stroke-width="2.5" stroke-linejoin="round"/>` : ''}
        ${data.map((d,i)=> d.a!=null ? `<circle cx="${xs(i)}" cy="${ys(d.a)}" r="4" fill="${COLORS.green}"><title>${esc(d.m)}: $${d.a}K actual</title></circle>` : '').join('')}
        <!-- legend -->
        <g transform="translate(${W-padR-130},${padT-2})">
          <circle cx="6" cy="6" r="4" fill="${COLORS.blue}"/><text x="16" y="10" font-size="11" fill="${COLORS.navy}">Forecast</text>
          <circle cx="68" cy="6" r="4" fill="${COLORS.green}"/><text x="78" y="10" font-size="11" fill="${COLORS.navy}">Actual</text>
        </g>
      </svg>`;
  };

  /* ============================================================
     VIZ 3 — Team workload capacity buckets
     ============================================================ */
  V.workloadBuckets = function(reps){
    // reps: [{init, dot, name, pct, value}]
    const bucketH = 200, bucketW = 120;
    return `
      <div class="mv-buckets">
        ${reps.map(r=>{
          const fillH = Math.min(r.pct, 110)/110 * (bucketH-6);
          const tone = r.pct>=110?'over':r.pct>=100?'overTop':r.pct>=80?'optimal':'under';
          const valColor = tone==='over'?COLORS.red:tone==='overTop'?COLORS.amber:tone==='optimal'?COLORS.green:COLORS.blue;
          const gid = uid('bk');
          const innerH = bucketH - 6;
          const fillTop = innerH - fillH + 3; // y inside svg
          const capLineY = innerH - (100/110)*(innerH) + 3;
          // build clip rectangles for split fills
          let segs = '';
          if(r.pct >= 110){
            // green 0-80, amber 80-100, red 100-110
            const seg1 = (80/110)*innerH;
            const seg2 = ((100-80)/110)*innerH;
            const seg3 = ((Math.min(r.pct,110)-100)/110)*innerH;
            // bottom up
            segs = `
              <rect x="3" y="${innerH+3-seg1}" width="${bucketW-6}" height="${seg1}" fill="url(#${gid}-g)"/>
              <rect x="3" y="${innerH+3-seg1-seg2}" width="${bucketW-6}" height="${seg2}" fill="url(#${gid}-a)"/>
              <rect x="3" y="${innerH+3-seg1-seg2-seg3}" width="${bucketW-6}" height="${seg3}" fill="url(#${gid}-r)"/>
            `;
          } else if(r.pct >= 100){
            const seg1 = (80/110)*innerH;
            const seg2 = ((100-80)/110)*innerH;
            const seg3 = ((r.pct-100)/110)*innerH;
            segs = `
              <rect x="3" y="${innerH+3-seg1}" width="${bucketW-6}" height="${seg1}" fill="url(#${gid}-g)"/>
              <rect x="3" y="${innerH+3-seg1-seg2}" width="${bucketW-6}" height="${seg2}" fill="url(#${gid}-a)"/>
              <rect x="3" y="${innerH+3-seg1-seg2-seg3}" width="${bucketW-6}" height="${seg3}" fill="url(#${gid}-a)"/>
            `;
          } else if(r.pct >= 80){
            const seg1 = (80/110)*innerH;
            const seg2 = ((r.pct-80)/110)*innerH;
            segs = `
              <rect x="3" y="${innerH+3-seg1}" width="${bucketW-6}" height="${seg1}" fill="url(#${gid}-g)"/>
              <rect x="3" y="${innerH+3-seg1-seg2}" width="${bucketW-6}" height="${seg2}" fill="url(#${gid}-g)"/>
            `;
          } else {
            segs = `<rect x="3" y="${innerH+3-fillH}" width="${bucketW-6}" height="${fillH}" fill="url(#${gid}-b)"/>`;
          }
          const drips = r.pct>=110 ? `
            <g class="mv-bk-drips">
              <circle class="d1" cx="${bucketW*0.30}" cy="-2" r="3" fill="${COLORS.red}"/>
              <circle class="d2" cx="${bucketW*0.55}" cy="-2" r="2.5" fill="${COLORS.red}"/>
              <circle class="d3" cx="${bucketW*0.75}" cy="-2" r="3" fill="${COLORS.red}"/>
            </g>` : '';
          return `
            <div class="mv-bk">
              <div class="mv-bk-head">
                <div class="m-mini-av big ${r.dot}">${r.init}</div>
                <div class="mv-bk-name">${esc(r.name)}</div>
                <div class="mv-bk-pct" style="color:${valColor}">${r.pct}%</div>
                <div class="mv-bk-val">${esc(r.value)}</div>
              </div>
              <svg class="mv-bk-svg" viewBox="0 0 ${bucketW} ${bucketH+8}" width="${bucketW}" height="${bucketH+8}" overflow="visible">
                <defs>
                  <linearGradient id="${gid}-b" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${COLORS.blue}"/><stop offset="1" stop-color="${COLORS.blueLight}"/></linearGradient>
                  <linearGradient id="${gid}-g" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${COLORS.greenDark}"/><stop offset="1" stop-color="${COLORS.green}"/></linearGradient>
                  <linearGradient id="${gid}-a" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#E0A813"/><stop offset="1" stop-color="${COLORS.amber}"/></linearGradient>
                  <linearGradient id="${gid}-r" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${COLORS.redDark}"/><stop offset="1" stop-color="${COLORS.red}"/></linearGradient>
                  <clipPath id="${gid}-clip"><rect x="3" y="3" width="${bucketW-6}" height="${innerH}" rx="9"/></clipPath>
                </defs>
                <rect x="1.5" y="1.5" width="${bucketW-3}" height="${bucketH+3}" rx="11" fill="#fff" stroke="${COLORS.border}" stroke-width="1.5"/>
                <g clip-path="url(#${gid}-clip)">${segs}${drips}</g>
                <line x1="3" y1="${capLineY}" x2="${bucketW-3}" y2="${capLineY}" stroke="${COLORS.navy}" stroke-width="1.5" stroke-dasharray="3 3" opacity="0.55"/>
              </svg>
              <div class="mv-bk-cap">100% capacity</div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  };

  /* ============================================================
     VIZ 4 — Win/Loss connection map
     ============================================================ */
  V.connectionMap = function(behaviors, deals, links){
    // behaviors: [{id, label, side: 'win'|'loss'}]
    // deals: [{id, name, val, outcome}]
    // links: [{b: behaviorId, d: dealId, side}]
    const W = 1200, H = Math.max(580, Math.max(behaviors.length, deals.length)*48 + 40);
    const leftX = 280;
    const rightX = 880;
    const colW = 300;
    const padTop = 28;
    const rowH = 48;
    const bMap = {};
    behaviors.forEach((b,i)=>{ bMap[b.id] = { x: leftX, y: padTop + i*rowH + rowH/2, side: b.side, label: b.label }; });
    const dMap = {};
    deals.forEach((d,i)=>{ dMap[d.id] = { x: rightX, y: padTop + i*(rowH-6) + rowH/2, outcome: d.outcome, name: d.name, val: d.val }; });
    return `
      <div class="mv-conn-wrap">
        <div class="mv-conn-cap">Hover any behavior or deal to see how patterns connect.</div>
        <svg class="mv-conn" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">
          <!-- behaviors left column -->
          ${behaviors.map((b,i)=>{
            const y = padTop + i*rowH;
            return `
              <g class="mv-conn-b mv-side-${b.side}" data-bid="${esc(b.id)}" tabindex="0">
                <rect x="${leftX-colW}" y="${y}" width="${colW-12}" height="${rowH-8}" rx="8"
                  fill="${b.side==='win'?'rgba(34,197,94,0.05)':'rgba(220,106,77,0.06)'}"
                  stroke="${b.side==='win'?'rgba(34,197,94,0.35)':'rgba(220,106,77,0.40)'}" stroke-width="1"/>
                <text x="${leftX-colW+12}" y="${y+rowH/2+1}" font-size="11.5" font-weight="600"
                  fill="${b.side==='win'?COLORS.greenDark:'#A4422A'}">${esc(b.label)}</text>
                <circle cx="${leftX-2}" cy="${y+rowH/2-4}" r="4" fill="${b.side==='win'?COLORS.green:COLORS.terra}"/>
              </g>`;
          }).join('')}
          <!-- deals right column -->
          ${deals.map((d,i)=>{
            const y = padTop + i*(rowH-6);
            return `
              <g class="mv-conn-d mv-side-${d.outcome}" data-did="${esc(d.id)}" tabindex="0">
                <rect x="${rightX+2}" y="${y}" width="${colW-12}" height="${rowH-14}" rx="6"
                  fill="#fff" stroke="${COLORS.border}" stroke-width="1"/>
                <rect x="${rightX+2}" y="${y}" width="3" height="${rowH-14}" fill="${d.outcome==='won'?COLORS.green:COLORS.terra}"/>
                <text x="${rightX+14}" y="${y+(rowH-14)/2-1}" font-size="11.5" font-weight="600" fill="${COLORS.navy}">${esc(d.name)}</text>
                <text x="${rightX+14}" y="${y+(rowH-14)/2+13}" font-size="10.5" fill="${COLORS.muted}">${esc(d.val)} · ${d.outcome}</text>
                <circle cx="${rightX+1}" cy="${y+(rowH-14)/2}" r="4" fill="${d.outcome==='won'?COLORS.green:COLORS.terra}"/>
              </g>`;
          }).join('')}
          <!-- links -->
          <g class="mv-conn-links">
          ${links.map(L=>{
            const a = bMap[L.b]; const b = dMap[L.d];
            if(!a || !b) return '';
            const c1x = a.x + (b.x - a.x)*0.45;
            const c2x = a.x + (b.x - a.x)*0.55;
            const stroke = L.side==='win'?COLORS.green:COLORS.terra;
            return `<path class="mv-link" data-b="${esc(L.b)}" data-d="${esc(L.d)}"
              d="M${a.x} ${a.y} C ${c1x} ${a.y}, ${c2x} ${b.y}, ${b.x} ${b.y}"
              fill="none" stroke="${stroke}" stroke-width="1.4" opacity="0.45"/>`;
          }).join('')}
          </g>
        </svg>
      </div>`;
  };
  V.bindConnectionMap = function(root){
    if(!root) return;
    const links = root.querySelectorAll('.mv-link');
    function clear(){
      links.forEach(l=>{ l.style.opacity='0.45'; l.style.strokeWidth='1.4'; });
      root.querySelectorAll('.mv-conn-b, .mv-conn-d').forEach(g=>g.classList.remove('mv-on','mv-dim'));
    }
    function highlight(predicate){
      const matched = [];
      links.forEach(l=>{
        const m = predicate(l);
        l.style.opacity = m ? '1' : '0.08';
        l.style.strokeWidth = m ? '2' : '1.2';
        if(m) matched.push(l);
      });
      const bIds = new Set(matched.map(l=>l.dataset.b));
      const dIds = new Set(matched.map(l=>l.dataset.d));
      root.querySelectorAll('.mv-conn-b').forEach(g=> g.classList.toggle('mv-on', bIds.has(g.dataset.bid)));
      root.querySelectorAll('.mv-conn-d').forEach(g=> g.classList.toggle('mv-on', dIds.has(g.dataset.did)));
      root.querySelectorAll('.mv-conn-b').forEach(g=>{ if(!bIds.has(g.dataset.bid)) g.classList.add('mv-dim'); });
      root.querySelectorAll('.mv-conn-d').forEach(g=>{ if(!dIds.has(g.dataset.did)) g.classList.add('mv-dim'); });
    }
    root.querySelectorAll('.mv-conn-b').forEach(g=>{
      g.addEventListener('mouseenter', ()=> highlight(l=>l.dataset.b===g.dataset.bid));
      g.addEventListener('mouseleave', clear);
      g.addEventListener('focus', ()=> highlight(l=>l.dataset.b===g.dataset.bid));
      g.addEventListener('blur', clear);
    });
    root.querySelectorAll('.mv-conn-d').forEach(g=>{
      g.addEventListener('mouseenter', ()=> highlight(l=>l.dataset.d===g.dataset.did));
      g.addEventListener('mouseleave', clear);
    });
  };

  /* ============================================================
     VIZ 5 — Deal timeline stream
     ============================================================ */
  // events: [{kind, title, desc, ts, important?}]
  // kind: 'call','stage','won','risk','silni','user','email','doc','contact'
  V.dealTimeline = function(events, ageInfo){
    const cats = {
      call:    { c:'#22C55E', tint:'#DCFCE7', ic:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.93.37 1.85.72 2.73a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.35-1.35a2 2 0 0 1 2.11-.45c.88.35 1.8.59 2.73.72A2 2 0 0 1 22 16.92z"/></svg>', major:true },
      stage:   { c:'#7C3AED', tint:'#EDE9FE', ic:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>', major:true },
      won:     { c:'#22C55E', tint:'#DCFCE7', ic:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>', major:true },
      risk:    { c:'#EF4444', tint:'#FEE2E2', ic:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><circle cx="12" cy="17" r=".8" fill="currentColor"/></svg>', major:true },
      silni:   { c:'#1E9EDA', tint:'#DBEAFE', ic:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>', major:true },
      user:    { c:'#DC6A4D', tint:'#FFE4D6', ic:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>', major:false },
      email:   { c:'#1E9EDA', tint:'#DBEAFE', ic:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2" fill="none"/></svg>', major:false },
      doc:     { c:'#EF4444', tint:'#FEE2E2', ic:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>', major:false },
      contact: { c:'#1E9EDA', tint:'#DBEAFE', ic:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>', major:false },
    };
    return `
      ${ageInfo?`
        <div class="mv-tl-age">
          <div class="mv-tl-age-bar">
            <div class="mv-tl-age-fill" style="width:${Math.min(100,ageInfo.pct)}%"></div>
            <div class="mv-tl-age-dot" style="left:${Math.min(100,ageInfo.pct)}%"></div>
          </div>
          <div class="mv-tl-age-cap"><strong>Day ${ageInfo.day} of ${ageInfo.total}</strong> ${ageInfo.note?'· '+esc(ageInfo.note):''}</div>
        </div>`:''}
      <div class="mv-tl">
        ${events.map((e,i)=>{
          const cat = cats[e.kind] || cats.user;
          const recent = !!e.recent;
          return `
            <div class="mv-tl-row">
              <div class="mv-tl-rail">
                <div class="mv-tl-node ${recent?'recent':''}" style="background:${cat.tint};color:${cat.c}">
                  ${cat.ic}
                </div>
                ${i<events.length-1?`<div class="mv-tl-line"></div>`:''}
              </div>
              <div class="mv-tl-card">
                <div class="mv-tl-h">
                  <div class="mv-tl-t">${esc(e.title)}</div>
                  <div class="mv-tl-ts">${esc(e.ts)}</div>
                </div>
                ${e.desc?`<div class="mv-tl-d">${esc(e.desc)}</div>`:''}
              </div>
            </div>`;
        }).join('')}
      </div>
    `;
  };

  /* ============================================================
     VIZ 6 — Stakeholder relationship map
     ============================================================ */
  // nodes: [{id, name, role, layer:'exec'|'mid'|'ops', kind:'tech'|'fin'|'exec'|'champ', engagement:'full'|'partial'|'none', last}]
  // edges: [{a, b, weak?}]
  V.stakeholderMap = function(nodes, edges){
    const W = 600, H = 240;
    const layers = { exec:60, mid:120, ops:190 };
    // place nodes evenly within each layer
    const byLayer = { exec:[], mid:[], ops:[] };
    nodes.forEach(n=> byLayer[n.layer].push(n));
    const pos = {};
    Object.keys(byLayer).forEach(L=>{
      const list = byLayer[L];
      list.forEach((n,i)=>{
        pos[n.id] = { x: ((i+1)/(list.length+1))*W, y: layers[L] };
      });
    });
    const sizeOf = e=> e==='full'?24:e==='partial'?18:12;
    const fillOf = (n)=>{
      const grads = {
        tech:`url(#sm-tech)`,
        fin:`url(#sm-fin)`,
        exec:`url(#sm-exec)`,
        champ:`url(#sm-champ)`,
      };
      return n.engagement==='none' ? 'transparent' : grads[n.kind] || grads.tech;
    };
    const strokeOf = (n)=>{
      const map = { tech:COLORS.blue, fin:COLORS.purple, exec:COLORS.navy, champ:COLORS.green };
      return map[n.kind] || COLORS.muted;
    };
    return `
      <svg class="mv-sm" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id="sm-tech" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7CC9EE"/><stop offset="1" stop-color="${COLORS.blue}"/></linearGradient>
          <linearGradient id="sm-fin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B59CFA"/><stop offset="1" stop-color="${COLORS.purple}"/></linearGradient>
          <linearGradient id="sm-exec" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5C7588"/><stop offset="1" stop-color="${COLORS.navy}"/></linearGradient>
          <linearGradient id="sm-champ" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#71E0A1"/><stop offset="1" stop-color="${COLORS.green}"/></linearGradient>
        </defs>
        ${edges.map(e=>{
          const a = pos[e.a], b = pos[e.b];
          if(!a || !b) return '';
          return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${COLORS.border}" stroke-width="${e.weak?1:1.5}" stroke-dasharray="${e.weak?'4 3':'0'}"/>`;
        }).join('')}
        ${nodes.map(n=>{
          const p = pos[n.id]; if(!p) return '';
          const r = sizeOf(n.engagement);
          const fill = fillOf(n);
          const sw = n.engagement==='none' ? 1.5 : 0;
          const sk = strokeOf(n);
          return `<g class="mv-sm-node" tabindex="0">
            <circle cx="${p.x}" cy="${p.y}" r="${r}" fill="${fill}" stroke="${sk}" stroke-width="${sw}" stroke-dasharray="${n.engagement==='none'?'3 3':'0'}"/>
            ${n.engagement!=='none' ? `<text x="${p.x}" y="${p.y+4}" text-anchor="middle" font-size="${r>20?12:10}" font-weight="700" fill="#fff">${esc(n.init||n.name.split(' ').map(s=>s[0]).join('').slice(0,2))}</text>` : ''}
            <text x="${p.x}" y="${p.y+r+13}" text-anchor="middle" font-size="11" fill="${COLORS.navy}" font-weight="600">${esc(n.name)}</text>
            <text x="${p.x}" y="${p.y+r+25}" text-anchor="middle" font-size="10" fill="${COLORS.muted}">${esc(n.role)}</text>
            <title>${esc(n.name)} — ${esc(n.role)} · ${esc(n.engagementLabel||n.engagement)} · ${esc(n.last||'')}</title>
          </g>`;
        }).join('')}
      </svg>
    `;
  };

  /* ============================================================
     VIZ 7 — Compliance radial / spider chart per rep
     ============================================================ */
  // axes: [{label, value 0-100}], 5 axes
  V.radial = function(axes, opts){
    const S = 180, cx = S/2, cy = S/2;
    const R = 64;
    const tone = opts && opts.tone || 'green';
    const colorMap = { green:COLORS.green, amber:COLORS.amber, blue:COLORS.blue, red:COLORS.red };
    const color = colorMap[tone] || COLORS.green;
    const score = opts && opts.score;
    const N = axes.length;
    const angles = axes.map((_,i)=> -Math.PI/2 + i * (2*Math.PI/N));
    const points = axes.map((a,i)=>{
      const r = (a.value/100) * R;
      return [cx + Math.cos(angles[i])*r, cy + Math.sin(angles[i])*r];
    });
    const polygon = points.map(p=>p.join(',')).join(' ');
    return `
      <svg class="mv-radial" viewBox="0 0 ${S} ${S}" preserveAspectRatio="xMidYMid meet">
        <!-- reference rings -->
        ${[0.33,0.66,1].map(f=>`<circle cx="${cx}" cy="${cy}" r="${R*f}" fill="${f===1?'rgba(248,250,252,0.6)':'none'}" stroke="${COLORS.border}" stroke-width="1" stroke-dasharray="${f===1?'0':'2 3'}"/>`).join('')}
        <!-- axes -->
        ${angles.map(a=>`<line x1="${cx}" y1="${cy}" x2="${cx+Math.cos(a)*R}" y2="${cy+Math.sin(a)*R}" stroke="${COLORS.border}" stroke-width="1"/>`).join('')}
        <!-- polygon -->
        <polygon points="${polygon}" fill="${color}" fill-opacity="0.20" stroke="${color}" stroke-width="2" stroke-linejoin="round"/>
        ${points.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="${color}"/>`).join('')}
        <!-- labels -->
        ${axes.map((a,i)=>{
          const lr = R + 16;
          const lx = cx + Math.cos(angles[i])*lr;
          const ly = cy + Math.sin(angles[i])*lr;
          const anchor = Math.abs(Math.cos(angles[i])) < 0.3 ? 'middle' : (Math.cos(angles[i])>0 ? 'start' : 'end');
          return `<text x="${lx}" y="${ly+3}" text-anchor="${anchor}" font-size="9.5" fill="${COLORS.muted}">${esc(a.label)}</text>`;
        }).join('')}
        ${score!=null?`<text x="${cx}" y="${cy+5}" text-anchor="middle" font-size="16" font-weight="700" fill="${COLORS.navy}">${score}%</text>`:''}
      </svg>
    `;
  };

  /* ============================================================
     VIZ 8 — Time ribbon (rep agenda)
     ============================================================ */
  // events: [{startMin (8am=0), durMin, title, status:'done'|'now'|'upcoming'}]
  V.timeRibbon = function(events, nowMin, opts){
    opts = opts || {};
    const W = 360, H = 80;
    const padL = 10, padR = 10, padT = 12, padB = 22;
    const totalMin = 10*60; // 8am - 6pm
    const xs = (m)=> padL + (m/totalMin)*(W-padL-padR);
    const hours = [8,9,10,11,12,1,2,3,4,5,6];
    return `
      <svg class="mv-ribbon" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" width="100%" height="${H}">
        <defs>
          <linearGradient id="rb-bg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#F1F5F9"/><stop offset="1" stop-color="#fff"/></linearGradient>
        </defs>
        <rect x="${padL}" y="${padT}" width="${W-padL-padR}" height="${H-padT-padB}" rx="8" fill="url(#rb-bg)" stroke="${COLORS.border}" stroke-width="1"/>
        <rect x="${padL}" y="${padT}" width="${xs(nowMin)-padL}" height="${H-padT-padB}" rx="8" fill="rgba(100,116,139,0.08)"/>
        ${hours.map((h,i)=>{
          const m = i*60;
          return `<text x="${xs(m)}" y="${H-6}" text-anchor="middle" font-size="9" fill="${COLORS.muted}">${h}</text>
                  <line x1="${xs(m)}" y1="${H-padB}" x2="${xs(m)}" y2="${H-padB+3}" stroke="${COLORS.muted}" stroke-width="0.8"/>`;
        }).join('')}
        ${events.map(e=>{
          const x = xs(e.startMin);
          const w = Math.max(8, xs(e.startMin+e.durMin) - x);
          const status = e.status;
          let fill = 'rgba(255,255,255,0.7)', stroke = COLORS.muted, txt = COLORS.muted;
          if(status==='done'){ fill = COLORS.green; stroke = COLORS.greenDark; txt = '#fff'; }
          else if(status==='now'){ fill = COLORS.blue; stroke = COLORS.blueDark; txt = '#fff'; }
          return `<g class="mv-rb-ev mv-rb-${status}" tabindex="0">
            <rect x="${x}" y="${padT+4}" width="${w}" height="${H-padT-padB-8}" rx="3" fill="${fill}" stroke="${stroke}" stroke-width="1"/>
            ${status==='done'?`<path d="M${x+w/2-3} ${padT+(H-padT-padB)/2} l2.5 2.5 l4-4" stroke="#fff" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`:''}
            <title>${esc(e.title)} · ${esc(e.timeLabel||'')}</title>
          </g>`;
        }).join('')}
        <line class="mv-rb-now" x1="${xs(nowMin)}" y1="${padT-4}" x2="${xs(nowMin)}" y2="${H-padB+2}" stroke="${COLORS.blue}" stroke-width="2"/>
        <circle class="mv-rb-now-pulse" cx="${xs(nowMin)}" cy="${padT-4}" r="3" fill="${COLORS.blue}"/>
        <text x="${xs(nowMin)}" y="${padT-8}" text-anchor="middle" font-size="9" font-weight="700" fill="${COLORS.blue}">NOW</text>
      </svg>
    `;
  };

  /* ============================================================
     VIZ 9 — Stage progression dots
     ============================================================ */
  // total: # stages, current: 0-based, outcome: 'active'|'won'|'lost'
  V.stageDots = function(current, total, outcome){
    total = total || 5;
    outcome = outcome || 'active';
    const W = 50, H = 10;
    const r = 3, R = 4;
    const step = (W - 4)/(total-1);
    return `<svg class="mv-stage" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-label="Stage ${current+1} of ${total}">
      <line x1="2" y1="${H/2}" x2="${W-2}" y2="${H/2}" stroke="${COLORS.border}" stroke-width="1"/>
      ${Array.from({length:total},(_,i)=>{
        const cx = 2 + i*step;
        let fill = '#fff', stroke = COLORS.border, rad = r, cls = '';
        if(outcome==='won'){ fill = COLORS.purple; stroke = COLORS.purple; }
        else if(outcome==='lost'){
          if(i<=current){ fill = COLORS.muted; stroke = COLORS.muted; }
        } else {
          if(i<current){ fill = COLORS.blue; stroke = COLORS.blue; }
          else if(i===current){ fill = COLORS.blue; stroke = COLORS.blue; rad = R; cls='mv-stage-cur'; }
        }
        return `<circle class="${cls}" cx="${cx}" cy="${H/2}" r="${rad}" fill="${fill}" stroke="${stroke}" stroke-width="1"/>`;
      }).join('')}
    </svg>`;
  };

  /* ============================================================
     VIZ 10 / 11 — Sparkline
     ============================================================ */
  V.sparkline = function(values, opts){
    opts = opts || {};
    const W = opts.width || 60, H = opts.height || 20;
    const pad = 1.5;
    const min = Math.min(...values), max = Math.max(...values);
    const range = max - min || 1;
    const xs = (i)=> pad + (i/(values.length-1))*(W-pad*2);
    const ys = (v)=> pad + (1 - (v-min)/range)*(H-pad*2);
    const pts = values.map((v,i)=>`${xs(i)},${ys(v)}`).join(' ');
    const area = `M ${xs(0)},${H} L ${pts.split(' ').join(' L ')} L ${xs(values.length-1)},${H} Z`;
    let color = COLORS.muted;
    if(opts.trend==='up') color = COLORS.green;
    else if(opts.trend==='down') color = COLORS.red;
    else if(opts.trend==='flat') color = COLORS.muted;
    else if(opts.trend==='blue') color = COLORS.blue;
    else if(opts.trend==='amber') color = COLORS.amber;
    if(opts.color) color = opts.color;
    const last = values[values.length-1];
    return `<svg class="mv-spark" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
      <path d="${area}" fill="${color}" fill-opacity="0.10"/>
      <polyline points="${pts}" fill="none" stroke="${color}" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>
      <circle cx="${xs(values.length-1)}" cy="${ys(last)}" r="2.2" fill="${color}"/>
    </svg>`;
  };

  /* ============================================================
     VIZ 12 — Risk distribution dots
     ============================================================ */
  V.riskDots = function(total, atRiskNames){
    const dots = total;
    const atRisk = atRiskNames.length;
    return `<div class="mv-riskdots">
      ${Array.from({length:dots},(_,i)=>{
        if(i < atRisk){
          return `<span class="mv-riskdot risk" title="${esc(atRiskNames[i])}"></span>`;
        }
        return `<span class="mv-riskdot ok"></span>`;
      }).join('')}
    </div>
    <div class="mv-riskdots-cap">${dots-atRisk} on track · ${atRisk} ${atRisk===1?'needs':'need'} attention</div>`;
  };

  window.MGR_VIZ = V;
})();
