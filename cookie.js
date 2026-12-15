/* Cookie Clicker (web) — by naxune002
   Runs inside play.svg's frame, or paste/load it from any page's console. */
(function () {
  'use strict';
  if (document.getElementById('cookie-host')) { document.getElementById('cookie-host').remove(); }

  var INLINE = !!window.COOKIE_INLINE;
  var SAVE_KEY = 'cookie-web-save-v1';

  // ---------- numbers ----------
  var SUF = ['', ' thousand', ' million', ' billion', ' trillion', ' quadrillion', ' quintillion', ' sextillion',
    ' septillion', ' octillion', ' nonillion', ' decillion', ' undecillion', ' duodecillion', ' tredecillion'];
  var SHORT = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'Ud', 'Dd', 'Td'];
  function fmt(n, dec, short) {
    if (!isFinite(n)) return '∞';
    if (n < 1000) return dec ? (Math.round(n * 10) / 10).toLocaleString() : Math.floor(n).toLocaleString();
    if (n < 1e6) return Math.floor(n).toLocaleString();
    var i = Math.floor(Math.log10(n) / 3);
    if (i >= SUF.length) return n.toExponential(3);
    var v = n / Math.pow(1000, i);
    return v.toFixed(3).replace(/\.?0+$/, '') + (short ? SHORT[i] : SUF[i]);
  }
  function fmtTime(s) {
    s = Math.max(0, Math.ceil(s));
    if (s < 60) return s + 's';
    if (s < 3600) return Math.floor(s / 60) + 'm ' + (s % 60) + 's';
    if (s < 86400) return Math.floor(s / 3600) + 'h ' + Math.floor(s % 3600 / 60) + 'm';
    return Math.floor(s / 86400) + 'd ' + Math.floor(s % 86400 / 3600) + 'h';
  }

  // ---------- data ----------
  var BUILDINGS = [
    ['Cursor', '👆', 15, 0.1, 'Clicks the cookie for you.'],
    ['Grandma', '👵', 100, 1, 'A nice grandma who bakes more cookies.'],
    ['Farm', '🌾', 1100, 8, 'Grows cookie plants from cookie seeds.'],
    ['Mine', '⛏️', 12000, 47, 'Mines out cookie dough and chocolate chips.'],
    ['Factory', '🏭', 130000, 260, 'Produces large quantities of cookies.'],
    ['Bank', '🏦', 1.4e6, 1400, 'Generates cookies from interest.'],
    ['Temple', '🛕', 2e7, 7800, 'Full of precious, ancient chocolate.'],
    ['Wizard Tower', '🧙', 3.3e8, 44000, 'Summons cookies with magic spells.'],
    ['Shipment', '🚀', 5.1e9, 260000, 'Brings in fresh cookies from the cookie planet.'],
    ['Alchemy Lab', '⚗️', 7.5e10, 1.6e6, 'Turns gold into cookies!'],
    ['Portal', '🌀', 1e12, 1e7, 'Opens a door to the Cookieverse.'],
    ['Time Machine', '⏳', 1.4e13, 6.5e7, 'Brings cookies from the past, before they were eaten.'],
    ['Antimatter Condenser', '⚛️', 1.7e14, 4.3e8, 'Condenses the antimatter in the universe into cookies.'],
    ['Prism', '🔺', 2.1e15, 2.9e9, 'Converts light itself into cookies.']
  ].map(function (b, i) { return { id: i, name: b[0], icon: b[1], base: b[2], cps: b[3], desc: b[4] }; });

  // Upgrades: { id, name, icon, desc, cost, unlock(), apply-type }
  var UPGRADES = [];
  var TIER_AT = [1, 5, 25, 50, 100, 150, 200, 250];
  var TIER_MULT = [10, 50, 500, 5e4, 5e6, 5e8, 5e10, 5e12];
  var TIER_NAMES = ['Reinforced', 'Polished', 'Ambidextrous', 'Supercharged', 'Golden', 'Quantum', 'Cosmic', 'Infinite'];
  BUILDINGS.forEach(function (b) {
    TIER_AT.forEach(function (at, t) {
      UPGRADES.push({
        id: 'b' + b.id + '_' + t, icon: b.icon,
        name: TIER_NAMES[t] + ' ' + b.name.toLowerCase() + (b.id === 0 ? 's' : 's'),
        desc: b.name + (b.id === 0 ? 's and clicking are' : 's are') + ' <b>twice</b> as efficient.',
        cost: b.base * TIER_MULT[t],
        unlock: function () { return S.owned[b.id] >= at; },
        kind: 'bld', bld: b.id
      });
    });
  });
  // grandma synergy: grandmas boost every other building
  [5, 50, 150].forEach(function (at, t) {
    UPGRADES.push({
      id: 'gsyn' + t, icon: '🍪', name: ['Grandma\'s secret recipe', 'Grandma union', 'Grandmatriarchs'][t],
      desc: 'Every building gains <b>+1%</b> CpS per grandma owned.',
      cost: [5e5, 5e8, 5e11][t], unlock: function () { return S.owned[1] >= at && S.allBaked > 1e5 * Math.pow(1000, t); },
      kind: 'gsyn'
    });
  });
  // click upgrades: clicks gain 1% of CpS each
  var MICE = ['Plastic mouse', 'Iron mouse', 'Titanium mouse', 'Adamantium mouse', 'Unobtainium mouse', 'Eludium mouse', 'Wishalloy mouse', 'Fantasteel mouse'];
  MICE.forEach(function (n, i) {
    UPGRADES.push({
      id: 'm' + i, icon: '🖱️', name: n, desc: 'Clicking gains <b>+1% of your CpS</b>.',
      cost: 5e4 * Math.pow(100, i), unlock: function () { return S.handBaked >= 1000 * Math.pow(100, i); },
      kind: 'mouse'
    });
  });
  // flavored cookies: +% total CpS
  var FLAVORS = [['Plain cookies', 5, 1e6], ['Sugar cookies', 5, 5e6], ['Oatmeal raisin cookies', 5, 1e7],
    ['Peanut butter cookies', 10, 5e7], ['Coconut cookies', 10, 1e8], ['White chocolate cookies', 10, 5e8],
    ['Macadamia nut cookies', 15, 1e9], ['Double-chip cookies', 15, 5e9], ['White chocolate macadamia cookies', 20, 1e10],
    ['All-chocolate cookies', 20, 5e10], ['Dark chocolate-coated cookies', 25, 1e11], ['Caramel stroopwafels', 25, 5e11],
    ['Gingerbread scarecrows', 30, 5e12], ['Snickerdoodles', 30, 5e13], ['Lemon meringue clouds', 35, 5e14],
    ['Cosmic crumbles', 40, 5e15]];
  FLAVORS.forEach(function (f, i) {
    UPGRADES.push({
      id: 'f' + i, icon: '🍪', name: f[0], desc: 'Cookie production multiplier <b>+' + f[1] + '%</b>.',
      cost: f[2] * 10, unlock: function () { return S.allBaked >= f[2] / 2; }, kind: 'flavor', pct: f[1]
    });
  });
  // golden cookie upgrades
  [['Lucky day', 777777], ['Serendipity', 77777777], ['Get lucky', 7777777777]].forEach(function (g, i) {
    UPGRADES.push({
      id: 'g' + i, icon: '✨', name: g[0],
      desc: i < 2 ? 'Golden cookies appear <b>twice as often</b> and stay <b>twice as long</b>.' : 'Golden cookie effects last <b>twice as long</b>.',
      cost: g[1], unlock: function () { return S.goldClicks >= [7, 27, 77][i]; }, kind: 'gold', tier: i
    });
  });
  var UPG_BY_ID = {}; UPGRADES.forEach(function (u) { UPG_BY_ID[u.id] = u; });

  // Achievements
  var ACH = [];
  [1, 1e3, 1e5, 1e6, 1e8, 1e9, 1e11, 1e12, 1e14, 1e15, 1e17, 1e18, 1e20, 1e21, 1e24].forEach(function (n, i) {
    ACH.push({ id: 'bake' + i, name: ['Wake and bake', 'Making some dough', 'So baked right now', 'Fledgling bakery', 'Affluent bakery',
      'World-famous bakery', 'Cosmic bakery', 'Galactic bakery', 'Universal bakery', 'Timeless bakery', 'Infinite bakery',
      'Immortal bakery', 'Don\'t stop me now', 'You can stop now', 'Cookies all the way down'][i],
      desc: 'Bake ' + fmt(n) + ' cookie' + (n === 1 ? '' : 's') + ' in one ascension.', test: function () { return S.baked >= n; } });
  });
  [1, 10, 100, 1000, 1e4, 1e5].forEach(function (n, i) {
    ACH.push({ id: 'cps' + i, name: ['Casual baking', 'Hardcore baking', 'Steady tasty stream', 'Cookie monster', 'Mass producer', 'Cookie vortex'][i],
      desc: 'Bake ' + fmt(n) + ' cookie' + (n === 1 ? '' : 's') + ' per second.', test: function () { return cps() >= n; } });
  });
  [1e3, 1e5, 1e7, 1e9, 1e11].forEach(function (n, i) {
    ACH.push({ id: 'hand' + i, name: ['Clicktastic', 'Clickathlon', 'Clickolympics', 'Clickorama', 'Clickasmic'][i],
      desc: 'Make ' + fmt(n) + ' cookies from clicking.', test: function () { return S.handBaked >= n; } });
  });
  BUILDINGS.forEach(function (b) {
    [1, 50, 100, 200].forEach(function (n, i) {
      ACH.push({ id: 'own' + b.id + '_' + i, name: (['First ', 'A fleet of ', 'A hundred ', 'Two hundred '][i]) + b.name.toLowerCase() + (i ? 's' : ''),
        desc: 'Have ' + n + ' ' + b.name.toLowerCase() + (n > 1 ? 's' : '') + '.', test: function () { return S.owned[b.id] >= n; } });
    });
  });
  [1, 7, 27, 77, 777].forEach(function (n, i) {
    ACH.push({ id: 'gold' + i, name: ['Golden cookie', 'Lucky cookie', 'A stroke of luck', 'Fortune', 'Leprechaun'][i],
      desc: 'Click ' + n + ' golden cookie' + (n > 1 ? 's' : '') + '.', test: function () { return S.goldClicks >= n; } });
  });
  ACH.push({ id: 'asc1', name: 'Rebirth', desc: 'Ascend at least once.', test: function () { return S.ascensions >= 1; } });
  ACH.push({ id: 'asc10', name: 'Resurrection', desc: 'Ascend 10 times.', test: function () { return S.ascensions >= 10; } });
  ACH.push({ id: 'upg50', name: 'Enhancer', desc: 'Purchase 50 upgrades.', test: function () { return Object.keys(S.upg).length >= 50; } });

  // ---------- state ----------
  function fresh() {
    return {
      cookies: 0, baked: 0, allBaked: 0, handBaked: 0, clicks: 0,
      owned: BUILDINGS.map(function () { return 0; }), upg: {}, ach: {},
      goldClicks: 0, chips: 0, ascensions: 0, started: Date.now(), saved: Date.now(), name: ''
    };
  }
  var S = fresh();
  var buffs = { frenzy: 0, clickFrenzy: 0 }; // end timestamps
  var buyAmount = 1;

  function load() {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (raw) applySave(JSON.parse(raw), true);
    } catch (e) {}
  }
  function applySave(d, offline) {
    var f = fresh();
    for (var k in f) if (d[k] !== undefined) f[k] = d[k];
    while (f.owned.length < BUILDINGS.length) f.owned.push(0);
    S = f;
    if (offline && S.saved) {
      var away = Math.min((Date.now() - S.saved) / 1000, 7 * 86400);
      if (away > 60) {
        var gain = cps() * away * 0.5;
        if (gain > 0) { earn(gain); setTimeout(function () { toast('🌙 Welcome back!', 'While you were away (' + fmtTime(away) + ') your bakery made <b>' + fmt(gain) + '</b> cookies.'); }, 400); }
      }
    }
  }
  function save(silent) {
    S.saved = Date.now();
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); if (!silent) toast('💾 Game saved', ''); } catch (e) { if (!silent) toast('Could not save', 'This browser blocked storage. Use Export to keep your progress.'); }
  }

  // ---------- math ----------
  function price(b, owned) { return Math.ceil(b.base * Math.pow(1.15, owned)); }
  function bulkPrice(b, n) { var t = 0; for (var i = 0; i < n; i++) t += price(b, S.owned[b.id] + i); return t; }
  function bldMult(id) {
    var m = 1;
    for (var t = 0; t < TIER_AT.length; t++) if (S.upg['b' + id + '_' + t]) m *= 2;
    if (id !== 1) { var g = 0; for (var i = 0; i < 3; i++) if (S.upg['gsyn' + i]) g++; m *= 1 + 0.01 * g * S.owned[1]; }
    return m;
  }
  function globalMult() {
    var pct = 0;
    FLAVORS.forEach(function (f, i) { if (S.upg['f' + i]) pct += f[1]; });
    var m = (1 + pct / 100) * (1 + S.chips * 0.01);
    m *= 1 + Object.keys(S.ach).length * 0.01; // each achievement: +1%
    return m;
  }
  function bldCps(id) { return BUILDINGS[id].cps * S.owned[id] * bldMult(id) * globalMult(); }
  function baseCps() { var t = 0; for (var i = 0; i < BUILDINGS.length; i++) t += bldCps(i); return t; }
  function cps() { return baseCps() * (Date.now() < buffs.frenzy ? 7 : 1); }
  function clickValue() {
    var v = 1; // cursor tiers double clicks too
    for (var t = 0; t < TIER_AT.length; t++) if (S.upg['b0_' + t]) v *= 2;
    var mice = 0; for (var i = 0; i < MICE.length; i++) if (S.upg['m' + i]) mice++;
    v += baseCps() * 0.01 * mice;
    v *= 1 + S.chips * 0.01;
    if (Date.now() < buffs.frenzy) v *= 7;
    if (Date.now() < buffs.clickFrenzy) v *= 777;
    return v;
  }
  function earn(n) { S.cookies += n; S.baked += n; S.allBaked += n; }
  function chipsFor(all) { return Math.floor(Math.cbrt(all / 1e12)); }

  // ---------- DOM ----------
  var host = document.createElement('div');
  host.id = 'cookie-host';
  host.style.cssText = 'position:fixed;inset:0;z-index:2147483646;';
  (document.body || document.documentElement).appendChild(host);
  var root = host.attachShadow({ mode: 'open' });

  var COOKIE_SVG =
    '<svg viewBox="0 0 200 200" class="ck" aria-hidden="true">' +
    '<defs><radialGradient id="cg" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#e8b273"/><stop offset=".7" stop-color="#c98a45"/><stop offset="1" stop-color="#9b6129"/></radialGradient></defs>' +
    '<path d="M100 8c14 0 22 9 34 12s26 2 34 14 2 24 8 36 16 20 14 34-14 18-18 30-2 26-14 34-24 2-36 8-20 16-34 14-18-14-30-18-26-2-34-14-2-24-8-36S-4 108 10 94s14-18 18-30 2-26 14-34 24-2 36-8 8-14 22-14z" fill="url(#cg)" stroke="#7a4a1d" stroke-width="3"/>' +
    '<g fill="#4a2a12">' +
    '<path d="M62 52l14 3 2 12-11 6-10-8z"/><path d="M118 40l12 5-1 11-12 2-5-10z"/><path d="M146 84l12 4 1 12-11 5-8-9z"/>' +
    '<path d="M86 92l13 2 3 12-10 7-10-7z"/><path d="M48 110l12 3 1 12-12 4-6-10z"/><path d="M124 128l13 4-1 12-12 3-6-11z"/>' +
    '<path d="M80 146l11 4 0 11-11 4-7-10z"/><path d="M150 140l9 4-1 9-9 2-4-8z"/><path d="M104 64l7 3-1 7-7 1-3-6z"/>' +
    '</g><g fill="#fff" opacity=".18"><ellipse cx="72" cy="60" rx="34" ry="16" transform="rotate(-30 72 60)"/></g></svg>';

  var css = `
  :host{all:initial}
  *{box-sizing:border-box}
  .app{position:absolute;inset:0;display:grid;grid-template-columns:minmax(300px,1fr) minmax(320px,420px);font-family:ui-rounded,"SF Pro Rounded","Nunito","Segoe UI",system-ui,sans-serif;color:#fbecd8;background:#2a1609;overflow:hidden;user-select:none;-webkit-user-select:none}
  .left{position:relative;display:flex;flex-direction:column;align-items:center;overflow:hidden;
    background:radial-gradient(ellipse at 50% 45%,#5b3416 0%,#3a200d 45%,#1e0f05 100%)}
  canvas.rain{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:.55}
  .bank{position:relative;z-index:2;margin-top:4vh;text-align:center;padding:10px 26px;background:rgba(0,0,0,.35);border-radius:16px;border:1px solid rgba(255,220,170,.12);backdrop-filter:blur(3px)}
  .bank .n{font-size:clamp(26px,4.2vw,42px);font-weight:800;letter-spacing:-.5px;text-shadow:0 2px 0 #000,0 0 18px rgba(255,190,100,.35)}
  .bank .s{font-size:15px;opacity:.85;margin-top:2px}
  .bakery{position:relative;z-index:2;font-size:14px;opacity:.7;margin-top:10px;cursor:pointer}
  .bakery:hover{opacity:1;text-decoration:underline dotted}
  .cookieWrap{position:relative;z-index:2;flex:1;display:flex;align-items:center;justify-content:center;width:100%}
  .shine{position:absolute;width:min(62vh,46vw);height:min(62vh,46vw);border-radius:50%;
    background:repeating-conic-gradient(rgba(255,230,180,.13) 0 10deg,transparent 10deg 20deg);animation:spin 40s linear infinite;pointer-events:none;mask:radial-gradient(circle,#000 30%,transparent 70%);-webkit-mask:radial-gradient(circle,#000 30%,transparent 70%)}
  @keyframes spin{to{transform:rotate(360deg)}}
  .cookie{position:relative;width:min(40vh,30vw);height:min(40vh,30vw);min-width:180px;min-height:180px;border:0;padding:0;background:none;cursor:pointer;transition:transform .08s;filter:drop-shadow(0 14px 22px rgba(0,0,0,.6));-webkit-tap-highlight-color:transparent;outline:none}
  .cookie:hover{transform:scale(1.05)}
  .cookie:active,.cookie.pop{transform:scale(.95)}
  .cookie .ck{width:100%;height:100%;display:block}
  .float{position:absolute;z-index:5;pointer-events:none;font-weight:800;font-size:20px;color:#fff;text-shadow:0 2px 0 #000,0 0 6px #000;animation:up 1s ease-out forwards}
  @keyframes up{from{opacity:1;transform:translate(-50%,0)}to{opacity:0;transform:translate(-50%,-90px)}}
  .crumb{position:absolute;z-index:4;width:8px;height:8px;border-radius:2px;background:#b77736;pointer-events:none;animation:crumb .7s ease-in forwards}
  @keyframes crumb{to{opacity:0;transform:translate(var(--dx),var(--dy)) rotate(200deg)}}
  .buffs{position:absolute;z-index:3;bottom:14px;left:14px;display:flex;gap:8px;flex-wrap:wrap}
  .buff{background:rgba(0,0,0,.55);border:1px solid #f5c84c;color:#ffe9a8;border-radius:10px;padding:6px 10px;font-size:13px;font-weight:700}
  .toolbar{position:absolute;z-index:3;top:10px;left:10px;display:flex;gap:6px}
  .toolbar button,.btn{font:inherit;font-size:13px;font-weight:700;color:#fbecd8;background:rgba(0,0,0,.4);border:1px solid rgba(255,220,170,.2);border-radius:9px;padding:6px 11px;cursor:pointer}
  .toolbar button:hover,.btn:hover{background:rgba(255,200,120,.18)}
  .close{position:absolute;z-index:3;top:10px;right:10px}
  .golden{position:absolute;z-index:6;width:86px;height:86px;cursor:pointer;animation:gpulse 1.2s ease-in-out infinite;filter:drop-shadow(0 0 14px #ffd54a)}
  .golden svg{width:100%;height:100%}
  @keyframes gpulse{50%{transform:scale(1.12) rotate(8deg)}}
  .golden.fade{transition:opacity 1s;opacity:0}
  .flash{position:absolute;inset:0;z-index:7;pointer-events:none;background:radial-gradient(circle,rgba(255,220,90,.45),transparent 70%);animation:flash .6s forwards}
  @keyframes flash{to{opacity:0}}

  .right{display:flex;flex-direction:column;background:#1d0f05;border-left:3px solid #6b3f17;min-height:0}
  .tabs{display:flex;border-bottom:2px solid #4a2a10}
  .tabs button{flex:1;font:inherit;font-weight:800;font-size:14px;color:#d9b994;background:none;border:0;padding:11px 4px;cursor:pointer;border-bottom:3px solid transparent}
  .tabs button.on{color:#fff;border-bottom-color:#f0a24a;background:rgba(240,162,74,.08)}
  .pane{flex:1;overflow-y:auto;min-height:0}
  .pane::-webkit-scrollbar{width:10px}.pane::-webkit-scrollbar-thumb{background:#5a3414;border-radius:5px}
  h3{margin:12px 14px 6px;font-size:13px;letter-spacing:1.5px;text-transform:uppercase;color:#e7b06a}
  .upgs{display:flex;flex-wrap:wrap;gap:6px;padding:4px 14px 10px}
  .upg{width:52px;height:52px;border-radius:10px;border:2px solid #6b3f17;background:#3a210c;font-size:26px;display:flex;align-items:center;justify-content:center;cursor:pointer;position:relative}
  .upg.can{border-color:#f0a24a;box-shadow:0 0 10px rgba(240,162,74,.5)}
  .upg.no{opacity:.45}
  .upg:hover{transform:translateY(-2px)}
  .empty{padding:2px 14px 10px;font-size:13px;opacity:.55}
  .amt{display:flex;gap:6px;padding:0 14px 8px;align-items:center;font-size:13px}
  .amt button{font:inherit;font-weight:800;font-size:12px;color:#d9b994;background:#2f1a09;border:1px solid #5a3414;border-radius:7px;padding:4px 10px;cursor:pointer}
  .amt button.on{color:#1d0f05;background:#f0a24a;border-color:#f0a24a}
  .bld{display:grid;grid-template-columns:52px 1fr auto;gap:10px;align-items:center;padding:8px 14px;border-top:1px solid #3a210c;cursor:pointer;position:relative;background:linear-gradient(90deg,#2c1708,#1d0f05)}
  .bld:hover{background:linear-gradient(90deg,#4a2a10,#24130a)}
  .bld.no{opacity:.5}
  .bld.hidden{filter:brightness(.25) grayscale(1);cursor:default}
  .bld .ic{font-size:34px;text-align:center}
  .bld .nm{font-weight:800;font-size:17px}
  .bld .pr{font-size:13px;color:#8fe08a;font-weight:700}
  .bld.no .pr{color:#ff8a7a}
  .bld .ct{font-size:34px;font-weight:800;opacity:.35}
  .tip{position:fixed;z-index:20;max-width:300px;background:#120902;border:2px solid #a66a2c;border-radius:12px;padding:10px 12px;font-size:13px;line-height:1.4;pointer-events:none;box-shadow:0 10px 30px rgba(0,0,0,.6)}
  .tip .t{font-weight:800;font-size:15px;display:flex;justify-content:space-between;gap:12px}
  .tip .c{color:#8fe08a}
  .tip .q{opacity:.7;font-style:italic;margin-top:4px}
  .tip b{color:#ffd78a}
  .stats{padding:6px 16px 20px;font-size:14px;line-height:1.9}
  .stats .row{display:flex;justify-content:space-between;border-bottom:1px dashed #3a210c}
  .stats .row span:last-child{font-weight:800;color:#ffd78a}
  .achs{display:flex;flex-wrap:wrap;gap:6px;padding:4px 14px 20px}
  .ach{width:44px;height:44px;border-radius:9px;background:#3a210c;border:2px solid #6b3f17;display:flex;align-items:center;justify-content:center;font-size:20px}
  .ach.lock{filter:grayscale(1) brightness(.35)}
  .asc{margin:10px 14px;padding:14px;border-radius:12px;background:linear-gradient(135deg,#2a1d4a,#140b25);border:1px solid #7a5ad0;font-size:14px;line-height:1.5}
  .asc .big{font-size:22px;font-weight:800;color:#d8c8ff}
  .asc button{margin-top:10px;font:inherit;font-weight:800;color:#fff;background:#6b4bd1;border:0;border-radius:9px;padding:9px 14px;cursor:pointer}
  .asc button:disabled{opacity:.4;cursor:default}
  .opt{padding:8px 14px;display:flex;flex-direction:column;gap:8px}
  .opt textarea{width:100%;height:90px;font:12px ui-monospace,monospace;color:#fbecd8;background:#120902;border:1px solid #5a3414;border-radius:8px;padding:8px;resize:vertical}
  .opt .rowb{display:flex;gap:8px;flex-wrap:wrap}
  .opt .danger{border-color:#b33;color:#ff9b8f}
  .toasts{position:absolute;z-index:30;bottom:14px;right:14px;display:flex;flex-direction:column;gap:8px;max-width:320px}
  .toast{background:#120902;border:2px solid #a66a2c;border-radius:12px;padding:10px 14px;font-size:13px;box-shadow:0 8px 24px rgba(0,0,0,.5);animation:tin .3s ease-out}
  .toast .t{font-weight:800;font-size:14px;margin-bottom:2px}
  .toast b{color:#ffd78a}
  @keyframes tin{from{opacity:0;transform:translateY(10px)}}
  .modal{position:absolute;inset:0;z-index:40;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center}
  .modal .box{background:#1d0f05;border:2px solid #a66a2c;border-radius:14px;padding:18px;width:min(360px,90vw);font-size:14px}
  .modal input{width:100%;margin:10px 0;font:inherit;font-size:16px;color:#fbecd8;background:#120902;border:1px solid #5a3414;border-radius:8px;padding:8px}
  @media (max-width:760px){
    .app{grid-template-columns:1fr;grid-template-rows:46vh 1fr}
    .right{border-left:0;border-top:3px solid #6b3f17}
    .cookie{width:28vh;height:28vh;min-width:0;min-height:0}
    .shine{width:44vh;height:44vh}
    .bank{margin-top:42px;padding:6px 16px}
  }`;

  root.innerHTML = '<style>' + css + '</style>' +
    '<div class="app">' +
    '<div class="left"><canvas class="rain"></canvas>' +
    '<div class="toolbar"><button data-a="save">Save</button></div>' +
    (INLINE ? '' : '<button class="btn close" data-a="close">✕</button>') +
    '<div class="bank"><div class="n" id="cnt">0 cookies</div><div class="s" id="rate">per second: 0</div></div>' +
    '<div class="bakery" id="bakery"></div>' +
    '<div class="cookieWrap"><div class="shine"></div><button class="cookie" id="cookie" aria-label="Big cookie">' + COOKIE_SVG + '</button></div>' +
    '<div class="buffs" id="buffs"></div></div>' +
    '<div class="right"><div class="tabs"><button class="on" data-tab="store">Store</button><button data-tab="stats">Stats</button><button data-tab="ach">Achievements</button><button data-tab="opt">Options</button></div>' +
    '<div class="pane" id="pane-store"><h3>Upgrades</h3><div class="upgs" id="upgs"></div>' +
    '<h3>Buildings</h3><div class="amt">Buy <button data-n="1" class="on">1</button><button data-n="10">10</button><button data-n="100">100</button></div><div id="blds"></div></div>' +
    '<div class="pane" id="pane-stats" hidden></div>' +
    '<div class="pane" id="pane-ach" hidden></div>' +
    '<div class="pane" id="pane-opt" hidden></div>' +
    '</div><div class="toasts" id="toasts"></div></div>';

  function $(s) { return root.querySelector(s); }
  var app = $('.app'), left = $('.left'), cookieBtn = $('#cookie');
  var tipEl = null;

  // ---------- toasts / tooltips ----------
  function toast(t, body) {
    var d = document.createElement('div'); d.className = 'toast';
    d.innerHTML = '<div class="t">' + t + '</div>' + (body ? '<div>' + body + '</div>' : '');
    $('#toasts').appendChild(d);
    setTimeout(function () { d.style.transition = 'opacity .5s'; d.style.opacity = 0; setTimeout(function () { d.remove(); }, 500); }, body ? 5000 : 1800);
    while ($('#toasts').children.length > 4) $('#toasts').firstChild.remove();
  }
  function showTip(html, x, y) {
    if (!tipEl) { tipEl = document.createElement('div'); tipEl.className = 'tip'; app.appendChild(tipEl); }
    tipEl.innerHTML = html; tipEl.style.display = 'block';
    var r = tipEl.getBoundingClientRect();
    var nx = Math.min(x + 16, innerWidth - r.width - 8), ny = Math.min(Math.max(8, y - 10), innerHeight - r.height - 8);
    if (x + 16 + r.width > innerWidth) nx = x - r.width - 16;
    tipEl.style.left = Math.max(8, nx) + 'px'; tipEl.style.top = ny + 'px';
  }
  function hideTip() { if (tipEl) tipEl.style.display = 'none'; tipHover = null; }
  var tipHover = null; // function returning html
  root.addEventListener('mousemove', function (e) { if (tipHover) showTip(tipHover(), e.clientX, e.clientY); });

  // ---------- clicking ----------
  function clickCookie(x, y) {
    var v = clickValue();
    earn(v); S.handBaked += v; S.clicks++;
    var lr = left.getBoundingClientRect();
    var f = document.createElement('div'); f.className = 'float'; f.textContent = '+' + fmt(v, true, true);
    f.style.left = (x - lr.left + (Math.random() * 30 - 15)) + 'px'; f.style.top = (y - lr.top - 10) + 'px';
    left.appendChild(f); setTimeout(function () { f.remove(); }, 1000);
    for (var i = 0; i < 4; i++) {
      var c = document.createElement('div'); c.className = 'crumb';
      c.style.left = (x - lr.left) + 'px'; c.style.top = (y - lr.top) + 'px';
      c.style.setProperty('--dx', (Math.random() * 120 - 60) + 'px'); c.style.setProperty('--dy', (Math.random() * 80 + 30) + 'px');
      c.style.background = Math.random() < .3 ? '#4a2a12' : '#c98a45';
      left.appendChild(c); setTimeout(function (c) { c.remove(); }.bind(null, c), 700);
    }
    cookieBtn.classList.add('pop'); setTimeout(function () { cookieBtn.classList.remove('pop'); }, 70);
    render(true);
  }
  cookieBtn.addEventListener('click', function (e) {
    var x = e.clientX, y = e.clientY;
    if (!x && !y) { var r = cookieBtn.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; }
    clickCookie(x, y);
  });

  // ---------- store ----------
  function buyBuilding(id) {
    var b = BUILDINGS[id]; if (!visibleBld(id)) return;
    var n = buyAmount, cost = bulkPrice(b, n);
    if (S.cookies < cost) return;
    S.cookies -= cost; S.owned[id] += n; render(); renderStore();
  }
  function buyUpgrade(id) {
    var u = UPG_BY_ID[id]; if (S.upg[id] || S.cookies < u.cost) return;
    S.cookies -= u.cost; S.upg[id] = 1; hideTip(); renderStore(); render();
    toast(u.icon + ' ' + u.name, u.desc);
  }
  function visibleBld(id) { return id === 0 || S.owned[id - 1] > 0 || S.owned[id] > 0 || S.allBaked >= BUILDINGS[id].base * 0.6; }
  function availUpgrades() {
    return UPGRADES.filter(function (u) { return !S.upg[u.id] && u.unlock(); }).sort(function (a, b) { return a.cost - b.cost; });
  }

  var bldEls = [];
  function buildStore() {
    var wrap = $('#blds'); wrap.innerHTML = '';
    bldEls = BUILDINGS.map(function (b) {
      var d = document.createElement('div'); d.className = 'bld';
      d.innerHTML = '<div class="ic">' + b.icon + '</div><div><div class="nm"></div><div class="pr"></div></div><div class="ct"></div>';
      d.addEventListener('click', function () { buyBuilding(b.id); });
      d.addEventListener('mouseenter', function () { tipHover = function () { return bldTip(b.id); }; });
      d.addEventListener('mouseleave', hideTip);
      wrap.appendChild(d); return d;
    });
  }
  function bldTip(id) {
    var b = BUILDINGS[id];
    if (!visibleBld(id)) return '<div class="t">???</div><div class="q">Keep baking to discover this building.</div>';
    var each = b.cps * bldMult(id) * globalMult();
    var total = bldCps(id), all = baseCps() || 1;
    var cost = bulkPrice(b, buyAmount);
    var eta = S.cookies >= cost ? '' : (cps() > 0 ? '<div>Ready in <b>' + fmtTime((cost - S.cookies) / cps()) + '</b></div>' : '');
    return '<div class="t"><span>' + b.icon + ' ' + b.name + '</span><span class="c">🍪 ' + fmt(cost) + '</span></div>' +
      '<div class="q">' + b.desc + '</div><div style="margin-top:6px">Each makes <b>' + fmt(each, true) + '</b> per second</div>' +
      (S.owned[id] ? '<div>' + S.owned[id] + ' making <b>' + fmt(total, true) + '</b> per second (' + (total / all * 100).toFixed(1) + '% of total)</div>' : '') + eta;
  }
  var lastUpgKey = '';
  function renderStore() {
    BUILDINGS.forEach(function (b, i) {
      var d = bldEls[i], vis = visibleBld(i);
      var prevVis = i === 0 || visibleBld(i - 1);
      d.style.display = vis || prevVis ? '' : 'none';
      d.classList.toggle('hidden', !vis);
      var cost = bulkPrice(b, buyAmount);
      d.classList.toggle('no', vis && S.cookies < cost);
      d.querySelector('.nm').textContent = vis ? b.name : '???';
      d.querySelector('.pr').textContent = '🍪 ' + fmt(cost, false, true);
      d.querySelector('.ct').textContent = S.owned[i] || '';
    });
    var av = availUpgrades();
    var key = av.map(function (u) { return u.id; }).join(',');
    var box = $('#upgs');
    if (key !== lastUpgKey) {
      lastUpgKey = key; box.innerHTML = '';
      if (!av.length) box.innerHTML = '<div class="empty">Nothing to buy yet. Keep baking!</div>';
      av.forEach(function (u) {
        var d = document.createElement('div'); d.className = 'upg'; d.dataset.id = u.id; d.textContent = u.icon;
        d.addEventListener('click', function () { buyUpgrade(u.id); });
        d.addEventListener('mouseenter', function () {
          tipHover = function () {
            return '<div class="t"><span>' + u.name + '</span><span class="c">🍪 ' + fmt(u.cost) + '</span></div><div>' + u.desc + '</div>' +
              (S.cookies < u.cost && cps() > 0 ? '<div class="q">Ready in ' + fmtTime((u.cost - S.cookies) / cps()) + '</div>' : '');
          };
        });
        d.addEventListener('mouseleave', hideTip);
        box.appendChild(d);
      });
    }
    Array.prototype.forEach.call(box.querySelectorAll('.upg'), function (d) {
      var u = UPG_BY_ID[d.dataset.id]; var can = S.cookies >= u.cost;
      d.classList.toggle('can', can); d.classList.toggle('no', !can);
    });
  }
  root.querySelectorAll('.amt button').forEach(function (bt) {
    bt.addEventListener('click', function () {
      buyAmount = +bt.dataset.n;
      root.querySelectorAll('.amt button').forEach(function (x) { x.classList.toggle('on', x === bt); });
      renderStore();
    });
  });

  // ---------- tabs ----------
  var tab = 'store';
  root.querySelectorAll('.tabs button').forEach(function (bt) {
    bt.addEventListener('click', function () {
      tab = bt.dataset.tab;
      root.querySelectorAll('.tabs button').forEach(function (x) { x.classList.toggle('on', x === bt); });
      ['store', 'stats', 'ach', 'opt'].forEach(function (t) { $('#pane-' + t).hidden = t !== tab; });
      hideTip(); renderTab();
    });
  });
  function renderTab() {
    if (tab === 'stats') renderStats();
    else if (tab === 'ach') renderAch();
    else if (tab === 'opt') renderOpt();
  }
  function renderStats() {
    var owned = S.owned.reduce(function (a, b) { return a + b; }, 0);
    var rows = [
      ['Cookies in bank', fmt(S.cookies)], ['Cookies baked (this ascension)', fmt(S.baked)], ['Cookies baked (all time)', fmt(S.allBaked)],
      ['Cookies per second', fmt(cps(), true)], ['Cookies per click', fmt(clickValue(), true)], ['Cookie clicks', S.clicks.toLocaleString()],
      ['Hand-made cookies', fmt(S.handBaked)], ['Buildings owned', owned.toLocaleString()],
      ['Upgrades bought', Object.keys(S.upg).length + ' / ' + UPGRADES.length], ['Achievements', Object.keys(S.ach).length + ' / ' + ACH.length + ' (+' + Object.keys(S.ach).length + '% CpS)'],
      ['Golden cookie clicks', S.goldClicks], ['Heavenly chips', S.chips + ' (+' + S.chips + '% CpS)'], ['Ascensions', S.ascensions],
      ['Run started', fmtTime((Date.now() - S.started) / 1000) + ' ago']
    ];
    var next = chipsFor(S.allBaked), gain = Math.max(0, next - S.chips);
    var need = Math.pow(next + 1, 3) * 1e12 - S.allBaked;
    $('#pane-stats').innerHTML = '<h3>Statistics</h3><div class="stats">' + rows.map(function (r) { return '<div class="row"><span>' + r[0] + '</span><span>' + r[1] + '</span></div>'; }).join('') + '</div>' +
      '<div class="asc"><div class="big">✨ Ascend</div>Start over with all your cookies and buildings reset, but keep your achievements and earn <b>heavenly chips</b>. Each chip gives <b>+1% CpS and click power</b> forever.<br><br>' +
      'Ascending now gives <b>' + gain + '</b> new chip' + (gain === 1 ? '' : 's') + '.<br><span style="opacity:.7">Next chip in ' + fmt(need) + ' more cookies.</span><br>' +
      '<button id="ascBtn"' + (gain < 1 ? ' disabled' : '') + '>Ascend for ' + gain + ' chip' + (gain === 1 ? '' : 's') + '</button></div>';
    var ab = $('#ascBtn'); if (ab) ab.addEventListener('click', function () { confirmBox('Ascend?', 'Your cookies, buildings and upgrades reset. You keep achievements and gain ' + gain + ' heavenly chips.', ascend); });
  }
  function ascend() {
    var chips = chipsFor(S.allBaked);
    var keep = { allBaked: S.allBaked, ach: S.ach, goldClicks: S.goldClicks, chips: chips, ascensions: S.ascensions + 1, handBaked: 0, clicks: S.clicks, name: S.name };
    S = fresh(); for (var k in keep) S[k] = keep[k];
    buffs.frenzy = buffs.clickFrenzy = 0; lastUpgKey = '';
    save(true); renderStore(); renderTab(); render();
    toast('✨ Reborn', 'You now have <b>' + chips + '</b> heavenly chips.');
  }
  function renderAch() {
    var have = Object.keys(S.ach).length;
    $('#pane-ach').innerHTML = '<h3>Achievements · ' + have + ' / ' + ACH.length + '</h3><div class="empty">Each achievement gives +1% cookies per second.</div><div class="achs">' +
      ACH.map(function (a, i) { return '<div class="ach' + (S.ach[a.id] ? '' : ' lock') + '" data-i="' + i + '">' + achIcon(a) + '</div>'; }).join('') + '</div>';
    root.querySelectorAll('#pane-ach .ach').forEach(function (d) {
      var a = ACH[+d.dataset.i];
      d.addEventListener('mouseenter', function () { tipHover = function () { return S.ach[a.id] ? '<div class="t">' + a.name + '</div><div>' + a.desc + '</div>' : '<div class="t">???</div><div class="q">' + a.desc + '</div>'; }; });
      d.addEventListener('mouseleave', hideTip);
    });
  }
  function achIcon(a) {
    if (/^own(\d+)/.test(a.id)) return BUILDINGS[+RegExp.$1].icon;
    if (/^gold/.test(a.id)) return '🌟'; if (/^hand/.test(a.id)) return '🖱️'; if (/^cps/.test(a.id)) return '⚡';
    if (/^asc/.test(a.id)) return '✨'; if (/^upg/.test(a.id)) return '🛠️'; return '🍪';
  }
  function renderOpt() {
    $('#pane-opt').innerHTML = '<h3>Options</h3><div class="opt">' +
      '<div class="rowb"><button class="btn" id="oSave">Save now</button><button class="btn" id="oName">Rename bakery</button></div>' +
      '<div><b>Export save</b><br><span style="opacity:.7;font-size:13px">Copy this code to back up your game or move it to another browser.</span></div>' +
      '<textarea id="oExp" readonly></textarea><div class="rowb"><button class="btn" id="oCopy">Copy code</button></div>' +
      '<div><b>Import save</b></div><textarea id="oImp" placeholder="Paste a save code here"></textarea><div class="rowb"><button class="btn" id="oLoad">Load code</button></div>' +
      '<div style="margin-top:10px"><button class="btn danger" id="oWipe">Wipe save</button></div>' +
      '<div style="opacity:.5;font-size:12px;margin-top:8px">Autosaves every 10 seconds. Offline, your bakery keeps baking at 50% speed (up to 7 days).</div></div>';
    S.saved = Date.now();
    $('#oExp').value = btoa(unescape(encodeURIComponent(JSON.stringify(S))));
    $('#oSave').onclick = function () { save(); };
    $('#oName').onclick = askName;
    $('#oCopy').onclick = function () {
      var t = $('#oExp'); t.select();
      (navigator.clipboard ? navigator.clipboard.writeText(t.value) : Promise.reject()).then(function () { toast('📋 Copied', ''); }, function () { try { document.execCommand('copy'); toast('📋 Copied', ''); } catch (e) {} });
    };
    $('#oLoad').onclick = function () {
      try { var d = JSON.parse(decodeURIComponent(escape(atob($('#oImp').value.trim())))); if (!d || !d.owned) throw 0;
        applySave(d, false); lastUpgKey = ''; save(true); renderStore(); render(); renderOpt(); toast('📥 Save loaded', '');
      } catch (e) { toast('That code didn\'t work', 'Make sure you pasted the whole thing.'); }
    };
    $('#oWipe').onclick = function () { confirmBox('Wipe everything?', 'This deletes all progress, including achievements and heavenly chips. It can\'t be undone.', function () { S = fresh(); lastUpgKey = ''; save(true); renderStore(); render(); renderOpt(); }); };
  }
  function confirmBox(title, msg, yes) {
    var m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = '<div class="box"><div style="font-weight:800;font-size:17px;margin-bottom:6px">' + title + '</div><div>' + msg + '</div><div class="rowb" style="display:flex;gap:8px;margin-top:14px;justify-content:flex-end"><button class="btn" data-x="n">Cancel</button><button class="btn" data-x="y" style="background:#a0521c">Yes</button></div></div>';
    m.addEventListener('click', function (e) { var x = e.target.dataset && e.target.dataset.x; if (e.target === m || x === 'n') m.remove(); if (x === 'y') { m.remove(); yes(); } });
    app.appendChild(m);
  }
  function askName() {
    var m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = '<div class="box"><div style="font-weight:800;font-size:17px">Name your bakery</div><input maxlength="28" placeholder="Charles"><div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn" data-x="n">Cancel</button><button class="btn" data-x="y" style="background:#a0521c">Save</button></div></div>';
    var inp = m.querySelector('input'); inp.value = S.name || '';
    function done() { S.name = inp.value.trim().slice(0, 28); m.remove(); renderBakery(); save(true); }
    m.addEventListener('click', function (e) { var x = e.target.dataset && e.target.dataset.x; if (e.target === m || x === 'n') m.remove(); if (x === 'y') done(); });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') done(); e.stopPropagation(); });
    app.appendChild(m); setTimeout(function () { inp.focus(); }, 30);
  }
  function renderBakery() { $('#bakery').textContent = (S.name ? S.name + '\'s' : 'Your') + ' bakery ✎'; }
  $('#bakery').addEventListener('click', askName);

  root.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-a]'); if (!a) return;
    if (a.dataset.a === 'save') save();
    if (a.dataset.a === 'close') { save(true); stop(); host.remove(); }
  });

  // ---------- golden cookies ----------
  var GOLD_SVG = '<svg viewBox="0 0 100 100"><defs><radialGradient id="gg" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#fff6b0"/><stop offset=".6" stop-color="#ffcf33"/><stop offset="1" stop-color="#c98a00"/></radialGradient></defs>' +
    '<circle cx="50" cy="50" r="44" fill="url(#gg)" stroke="#a06c00" stroke-width="3"/><g fill="#a06c00" opacity=".7"><circle cx="35" cy="32" r="6"/><circle cx="62" cy="28" r="5"/><circle cx="68" cy="56" r="6"/><circle cx="42" cy="60" r="7"/><circle cx="56" cy="76" r="5"/></g></svg>';
  var goldLevel = function () { var n = 0; for (var i = 0; i < 3; i++) if (S.upg['g' + i]) n++; return n; };
  var nextGold = Date.now() + rand(60, 150) * 1000;
  function rand(a, b) { return a + Math.random() * (b - a); }
  function spawnGold() {
    var gl = goldLevel(), freq = gl >= 1 ? 2 : 1, life = 13000 * (gl >= 1 ? 2 : 1) * (gl >= 2 ? 1.2 : 1);
    var g = document.createElement('div'); g.className = 'golden'; g.innerHTML = GOLD_SVG;
    var lr = left.getBoundingClientRect();
    g.style.left = rand(20, Math.max(40, lr.width - 110)) + 'px'; g.style.top = rand(70, Math.max(90, lr.height - 110)) + 'px';
    g.addEventListener('click', function (e) { e.stopPropagation(); g.remove(); clickGold(); });
    left.appendChild(g);
    setTimeout(function () { g.classList.add('fade'); setTimeout(function () { g.remove(); }, 1000); }, life);
    nextGold = Date.now() + rand(60, 180) / freq * 1000;
  }
  function clickGold() {
    S.goldClicks++;
    var dur = goldLevel() >= 3 ? 2 : 1, r = Math.random(), fl = document.createElement('div');
    fl.className = 'flash'; left.appendChild(fl); setTimeout(function () { fl.remove(); }, 600);
    if (r < 0.5) {
      var gain = Math.min(S.cookies * 0.15, baseCps() * 900) + 13;
      earn(gain); toast('🌟 Lucky!', '+<b>' + fmt(gain) + '</b> cookies!');
    } else if (r < 0.9) {
      buffs.frenzy = Date.now() + 77000 * dur; toast('🌟 Frenzy!', 'Cookie production <b>×7</b> for ' + 77 * dur + ' seconds!');
    } else {
      buffs.clickFrenzy = Date.now() + 13000 * dur; toast('🌟 Click frenzy!', 'Clicking power <b>×777</b> for ' + 13 * dur + ' seconds!');
    }
    render();
  }

  // ---------- falling cookie rain ----------
  var cv = $('canvas.rain'), cx = cv.getContext('2d'), drops = [];
  function sizeCanvas() { var r = left.getBoundingClientRect(), d = window.devicePixelRatio || 1; cv.width = r.width * d; cv.height = r.height * d; cx.setTransform(d, 0, 0, d, 0, 0); }
  function drawCookieDot(x, y, s, rot) {
    cx.save(); cx.translate(x, y); cx.rotate(rot);
    cx.fillStyle = '#c98a45'; cx.beginPath(); cx.arc(0, 0, s, 0, 6.283); cx.fill();
    cx.fillStyle = '#4a2a12';
    [[-.35, -.3], [.3, -.15], [-.05, .35], [.35, .35]].forEach(function (p) { cx.beginPath(); cx.arc(p[0] * s, p[1] * s, s * .15, 0, 6.283); cx.fill(); });
    cx.restore();
  }
  var rainAcc = 0;
  function rain(dt) {
    var w = cv.width / (window.devicePixelRatio || 1), h = cv.height / (window.devicePixelRatio || 1);
    var rate = Math.min(12, Math.log10(cps() + 1) * 1.6); // drops per second
    rainAcc += rate * dt;
    while (rainAcc >= 1 && drops.length < 80) { rainAcc--; drops.push({ x: Math.random() * w, y: -20, v: rand(60, 140), s: rand(6, 13), r: Math.random() * 6, vr: rand(-2, 2) }); }
    if (rainAcc > 1) rainAcc = 1;
    cx.clearRect(0, 0, w, h);
    for (var i = drops.length - 1; i >= 0; i--) {
      var d = drops[i]; d.y += d.v * dt; d.r += d.vr * dt;
      if (d.y > h + 20) { drops.splice(i, 1); continue; }
      drawCookieDot(d.x, d.y, d.s, d.r);
    }
  }

  // ---------- main loop ----------
  var cntEl = $('#cnt'), rateEl = $('#rate'), buffsEl = $('#buffs');
  function render(quick) {
    var c = S.cookies;
    cntEl.textContent = fmt(c) + (Math.floor(c) === 1 ? ' cookie' : ' cookies');
    rateEl.textContent = 'per second: ' + fmt(cps(), true);
    if (quick) return;
    var now = Date.now(), b = '';
    if (now < buffs.frenzy) b += '<div class="buff">🔥 Frenzy ×7 · ' + Math.ceil((buffs.frenzy - now) / 1000) + 's</div>';
    if (now < buffs.clickFrenzy) b += '<div class="buff">🖱️ Click frenzy ×777 · ' + Math.ceil((buffs.clickFrenzy - now) / 1000) + 's</div>';
    buffsEl.innerHTML = b;
    document.title = fmt(c, false, true) + ' cookies · Cookie Clicker';
  }
  function checkAch() {
    ACH.forEach(function (a) {
      if (!S.ach[a.id] && a.test()) { S.ach[a.id] = 1; toast('🏆 Achievement unlocked', '<b>' + a.name + '</b><br>' + a.desc); if (tab === 'ach') renderAch(); }
    });
  }
  var last = performance.now(), slowT = 0, saveT = 0, raf = 0, running = true;
  function loop(t) {
    if (!running) return;
    var dt = Math.min(1, (t - last) / 1000); last = t;
    earn(cps() * dt);
    rain(dt);
    slowT += dt; saveT += dt;
    if (slowT > 0.15) {
      slowT = 0; render(); renderStore(); checkAch();
      if (Date.now() > nextGold) spawnGold();
      if (tab === 'stats' && Math.random() < .15) renderStats();
      if (tipEl && tipEl.style.display === 'block' && tipHover) tipEl.innerHTML = tipHover();
    }
    if (saveT > 10) { saveT = 0; save(true); }
    raf = requestAnimationFrame(loop);
  }
  // keep baking when the tab is hidden (rAF pauses)
  var bgTimer = setInterval(function () {
    var now = performance.now();
    if (now - last > 1500) { earn(cps() * (now - last) / 1000); last = now; }
  }, 1000);
  function stop() { running = false; cancelAnimationFrame(raf); clearInterval(bgTimer); }
  window.addEventListener('beforeunload', function () { save(true); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) save(true); });
  window.addEventListener('resize', sizeCanvas);
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); save(); }
  });

  load();
  buildStore(); renderStore(); renderBakery(); render();
  requestAnimationFrame(function () { sizeCanvas(); last = performance.now(); raf = requestAnimationFrame(loop); });
  try { cookieBtn.focus(); } catch (e) {}
})();
