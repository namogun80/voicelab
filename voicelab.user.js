// ==UserScript==
// @name         보이스랩 - LiveRC 음성 랩타임
// @namespace    voicelab
// @version      3.2.88
// @description  LiveRC 라이브 스코어링에서 선택한 선수의 랩타임을 음성으로 안내 (모든 LiveRC 트랙)
// @match        https://*.liverc.com/*
// @match        http://*.liverc.com/*
// @match        https://liverc.com/*
// @updateURL    https://raw.githubusercontent.com/namogun80/voicelab/main/voicelab.user.js
// @downloadURL  https://raw.githubusercontent.com/namogun80/voicelab/main/voicelab.user.js
// @homepageURL  https://github.com/namogun80/voicelab
// @noframes
// @grant        unsafeWindow
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM.getValue
// @grant        GM.setValue
// @inject-into  page
// @run-at       document-idle
// ==/UserScript==
window.__vlAuto = true;
(function () {
  var VER0 = 172;   /* = VER below */
  /* var VER = 172; — VoiceLab Windows app 2.27–2.29 reads the core version from this line: keep it equal to VER0 */
  if (window.__voiceLap && !((+window.__voiceLap.ver || 0) < VER0)) { window.__voiceLap.toggle(); return; }   /* same or newer copy running: a bookmark click toggles it */
  /* Tampermonkey on Chrome MV3 may run us in an isolated world: read LiveRC data through the real page window */
  var W = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;
  var DESK = W.voicelabDesktop || window.voicelabDesktop || null;   /* VoiceLab Windows app bridge (preload) */
  /* iOS app bridge: when running inside the VoiceLab app, speech and screen-awake go to native code */
  var NB = null;
  try { NB = (W.webkit && W.webkit.messageHandlers && W.webkit.messageHandlers.voicelab) || (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.voicelab) || null; } catch (e) {}
  function native(o) { try { NB.postMessage(o); } catch (e) {} }
  var hasSpeech = typeof speechSynthesis !== 'undefined';
  /* iPhone / iPad (iPadOS reports itself as a Mac with touch) — every iOS browser is Safari's WebKit underneath */
  var IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function SCW() {
    try { if (W.scoring && W.scoring.driverData) return W; } catch (e) {}
    for (var i = 0; i < W.frames.length; i++) {
      try { var f = W.frames[i]; if (f.scoring && f.scoring.driverData) return f;
        for (var j = 0; j < f.frames.length; j++) { try { var g = f.frames[j]; if (g.scoring && g.scoring.driverData) return g; } catch (e) {} } } catch (e) {}
    }
    return null;
  }
  function SC() { var w = SCW(); return w ? w.scoring : null; }
  var auto = !!window.__vlAuto;
  var onPractice = /^\/practice/.test(location.pathname);
  var onTracks = /^live\.liverc\.com$/i.test(location.hostname);   /* LiveRC's track list: VoiceLab opens as the track picker */
  if (auto && !SC() && !onPractice && !onTracks) {
    var tries = 0;
    var w = setInterval(function () { if (SC() || ++tries > 1800) { clearInterval(w); if (SC() && !(window.__voiceLap && !((+window.__voiceLap.ver || 0) < VER0))) main(); } }, 1000);
    return;
  }
  main();
  function main() {
  if (!document.body) return;
  var tMed = { el: null, url: {}, busy: {}, last: 0, err: '' };
  var VER = VER0;   /* bump when the panel changes */
  var VERSION = '3.2.88';
  /* the ten alert tones (names here, sounds in TONES below) */
  var TONE_NAMES = ['부드러운 띵', '낮은 퐁', '짧은 톡', '나무 똑', '맑은 핑', '띵동', '마림바', '물방울', '낮은 종'];
  function toneOpts() { return TONE_NAMES.map(function (n, i) { return '<option value="' + i + '">' + n + '</option>'; }).join(''); }
  var warnOld = false;
  var others = document.querySelectorAll('#vl_root');
  for (var oi = 0; oi < others.length; oi++) {
    var ov = +others[oi].getAttribute('data-vl-ver') || 0;
    if (ov >= VER) { var fb = others[oi].querySelector('#vl_fab'); if (fb && !auto) fb.click(); return; }   /* same or newer copy already running: a bookmark click toggles it, an auto start just leaves it */
    others[oi].remove();
    if (!ov) warnOld = true;   /* copies before v1.9 keep running in the background and can't be stopped from here */
  }
  var LS = 'voiceLapCfg';
  var cfg = { sel: {}, targets: '', all: false, sayName: true, sayLap: true, dec: 2, unit: false, pad: 2, sayTime: true, sayPos: false, sayBest: true, gapLead: true, gapLeadLaps: 0, gapAhead: true, gapAheadLaps: 0, rate: 1.1, wake: true, open: true, tab: 'set', colEl: true, colPace: true, colTop3: true, sortK: 'p', sortD: 1, pracFrom: '', pracTo: '', pracSel: [], closeOn: true, closeSec: 1, closeColor: '#ff2bd6', closeV2: 1, dingAhead: false, dingTone: 0, colOrder: null, colHide: null, trendSrc: 'best', graphSel: [], gShow: { pos: true, lap: true, avg: true, list: true }, gBackfill: true, paceColor: true, bhdColor: true, avgMode: 'top10', avgOut: 15, lastDiff: false, psK: 'd', psD: -1, pcUp: '#3ddc84', pcDown: '#ff7a7a', pcTop: '#d27cff', consOn: true, consPct: 90, consCol: '#4fc3f7', pgShow: { best: true, t3: true }, pdrvHide: false, full: null, pcolOrder: null, pcolHide: {}, projMin: 5, projOut: 0, lapDev: 0.5, lapNear: '#3ddc84', lapFar: '#ffa94d', lapBest: '#d27cff', trkRecent: [], trkHide: false, voice: 'def', runOn: false, runMin: 5, runSec: 0, fuelOn: false, fuelMin: 7, fuelSec: 0, pitWord: '피트 인', pitTarget: 10, pitFast: '#3ddc84', pitSlow: '#ff5252', favs: [], lineAfterPit: false, voiceOn: true, raceOn: true, runWord: '주행 완료', gOpen: {}, syncUrl: '', syncKey: '', _ts: 0, closeAfter: 3, lapLive: true, liveSec: 2, liveOk: '#3ddc84', liveNear: '#ffa94d', liveOver: '#ff5252', lapPass: true, qualOn: true, qualMode: 'auto', qualOpen: true, zoom: 100,
    teamOn: false, teams: [], teamOf: {}, ptsMode: 'fixed', ptsFixed: [10, 8, 6, 5, 4, 3, 2, 1], ptsCustom: [10, 8, 6, 5, 4, 3, 2, 1], bonusBest: false, bonusFin: false, teamAuto: true, teamSay: true, teamSayLive: false,
    gAllPrac: true, gVoice: true, gVoiceBold: true, mainSay: true,
    nameMulti: true, selKeep: true, toneAuto: true, toneVol: 70, voiceMerge: true, voiceLatest: true, sayDelta: false, runSum: true, finOn: true, ovtOn: true, mapOn: true, mapBlue: true, mapDir: {}, lxG2: 'map', fxMove: true, fxPod: true, fxFast: true, fxFastSec: 5, fxFire: true, fxGauge: true, fxFlow: true, fxFinal: true, finSay: true, finWord: '레이스 종료', finPos: true,
    remOn: true, remAt: { 180: false, 120: true, 60: true, 30: true, 10: false }, posChg: true, gapBehind: true, behindSec: 1, autoFit: true, bigView: false, v227: 1,
    gcShow: true, gcSay: true, gcMin: 0.05, tqSay: true, tqFirst: true, ovWhen: 'end', tqWord: 'TQ 예상', v2294: 1, v300: 1, v320: 1, closePct: 21, closeMin: 1, car: '', carD: '', resPer: 'year', resMin: 5, pitPv: 'tbl', selQ: '', resMode: 'ev', srM: 'pt', srN: 5, srMin: 2, srCls: '', srSel: { b: 1, x: {} }, srSets: [], tpY: 0, tpMin: 25, tpN: 0, tpAtt: true, tpTq: true, tpTie: true, tpCls: '', tpEv: {}, pitTp: false, srMerge: {}, carAll: false, carTb: 'car' };
  var koVoice = null, koVoices = [], femVoices = [];
  var VPRESET = { def: { i: -1, pitch: 1, rate: 1 }, f1: { i: 0, pitch: 1.05, rate: 1 }, f2: { i: 1, pitch: 1.22, rate: 1.03 }, f3: { i: 2, pitch: 0.9, rate: 0.95 } };
  var CFG_KEYS = Object.keys(cfg), CFG_DEF = JSON.parse(JSON.stringify(cfg));
  cfg.closeV2 = 0;   /* stays 0 only for settings saved before v2.24 (see below) */
  cfg.v227 = 0;
  cfg.v2294 = 0;
  cfg.v300 = 0;
  cfg.v320 = 0;
  try { Object.assign(cfg, JSON.parse(localStorage.getItem(LS) || '{}')); } catch (e) {}
  try { if (DESK && DESK.cfgGet) { var dc = DESK.cfgGet(); if (dc) Object.assign(cfg, JSON.parse(dc)); } } catch (e) {}
  /* Google Drive sync address travels to another track's site in the address (#…&vl-sync=url%0Akey) */
  try { var hsy = location.hash.match(/vl-sync=([^&]*)/); if (hsy) { var spy = decodeURIComponent(hsy[1]).split('\n'); if (/^https:\/\/script\.google(usercontent)?\.com\//.test(spy[0])) { cfg.syncUrl = spy[0]; cfg.syncKey = spy[1] || ''; } } } catch (e) {}
  /* v2.24: close battles are a neon arrow, not a row colour → the old default red becomes neon pink */
  /* v2.27: the name / position / “초” boxes are gone — names follow the 2-or-more rule, position only when it changes, lap times without “초” */
  if (!cfg.v227) { cfg.sayName = true; cfg.sayPos = false; cfg.unit = false; cfg.v227 = 1; }
  if (!cfg.closeV2) { if (!cfg.closeColor || String(cfg.closeColor).toLowerCase() === '#ff5252') cfg.closeColor = '#ff2bd6'; cfg.closeV2 = 1; }
  /* v2.28: a device that has synced with this Drive address before (devices set up before v2.28 count as synced) */
  if (cfg.syncUrl && cfg.syncOk === undefined && !cfg.v228s) cfg.syncOk = cfg.syncUrl;
  cfg.v228s = 1;
  /* v2.29.4: gap calls default to “same lap only” — devices still on the old default (1 lap) move once */
  if (!cfg.v2294) { if (+cfg.gapLeadLaps === 1) cfg.gapLeadLaps = 0; if (+cfg.gapAheadLaps === 1) cfg.gapAheadLaps = 0; cfg.v2294 = 1; }
  /* v3.0.0 LAP X: one driver at a time — a device with several voice drivers keeps the first one */
  /* v3.2.0: one driver, voice = lap time only — the one-driver options are fixed; gaps only on the same lap */
  cfg.voiceMerge = false; cfg.voiceLatest = true; cfg.selKeep = true; cfg.toneAuto = false; cfg.all = false; cfg.targets = ''; cfg.gapLeadLaps = 0; cfg.gapAheadLaps = 0;
  if (!(+cfg.closePct > 0)) cfg.closePct = 21;
  if (!cfg.v3214) { cfg.v3214 = 1; cfg.qualMode = 'auto'; }
  if (!cfg.v3280) {   /* v3.2.80: the start gun (tone 10) is gone — anything set to it goes back to the default sound */
    cfg.v3280 = 1; delete cfg.startGun;
    [['passLead', 5], ['passOther', 2], ['passMe', 6]].forEach(function (x) { if (+cfg[x[0]] === 9) cfg[x[0]] = x[1]; });
    Object.keys(cfg.sel || {}).forEach(function (k) { var o = cfg.sel[k]; if (o && +o.ti === 9) o.ti = 0; });
  }   /* qualifier standings follow the event's own rule (LiveRC "Qual Points" → points) */
  if (cfg.pracCar && !cfg.car) cfg.car = cfg.pracCar; delete cfg.pracCar;
  /* v3.2.0: the voice driver is kept by the person's name (LiveRC "name car" → name) */
  if (!cfg.v320) {
    Object.keys(cfg.sel || {}).forEach(function (k) {
      var m = String(k).match(/^(.*\S)\s+(\S*\d\S*)$/); if (!m) return;
      var o = cfg.sel[k]; delete cfg.sel[k];
      if (!cfg.sel[m[1]] || (o && o.on)) cfg.sel[m[1]] = o;
    });
    cfg.pracSel = (cfg.pracSel || []).map(function (n) { var m = String(n).match(/^(.*\S)\s+(\S*\d\S*)$/); return m ? m[1] : n; }).filter(function (n, i, a) { return a.indexOf(n) === i; });
    cfg.v320 = 1;
  }
  if (!cfg.v300) { var on300 = Object.keys(cfg.sel || {}).filter(function (k) { return cfg.sel[k] && cfg.sel[k].on; }); on300.slice(1).forEach(function (k) { cfg.sel[k].on = false; }); cfg.v300 = 1; }
  var syncTs0 = +cfg._ts || 0, syncReady = false, syncSig = null;
  var running = false;
  if (!cfg.colHide || typeof cfg.colHide !== 'object') cfg.colHide = { el: cfg.colEl === false, pace: cfg.colPace === false, t3: cfg.colTop3 === false };
  var save = function () {
    /* a real settings change (not just which tab is open) gets a new time stamp and goes to Google Drive a little later */
    if (syncReady && cfg.syncUrl && cfg.syncOk === cfg.syncUrl) { var sg = syncSigOf(); if (sg !== syncSig) { syncSig = sg; cfg._ts = Date.now(); syncPushSoon(); } }
    try { localStorage.setItem(LS, JSON.stringify(cfg)); } catch (e) {}
    try { if (DESK && DESK.cfgSet) DESK.cfgSet(JSON.stringify(cfg)); } catch (e) {}
    try { autoRun(); } catch (e) {}   /* a driver picked or unpicked: start / stop the voice right away (not up to 250 ms later, so no lap slips through) */
  };

  /* ---------- styles ---------- */
  var css = document.createElement('style');
  css.textContent =
    '#vl_root{position:fixed;right:14px;bottom:14px;z-index:2147483647;font:15px/1.45 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif;color:#eee}' +
    '#vl_fab{width:58px;height:58px;border-radius:50%;border:0;background:#ff7a1a;color:#000;font-size:26px;box-shadow:0 4px 16px rgba(0,0,0,.5);cursor:pointer;float:right;position:relative}' +
    '#vl_fab.on{background:#2ecc71}#vl_fab .dot{position:absolute;top:6px;right:6px;width:12px;height:12px;border-radius:50%;background:#c0392b;border:2px solid #111}#vl_fab.on .dot{background:#fff}' +
    '#vl_panel{width:min(96vw,780px);height:min(82vh,760px);height:min(82svh,760px);display:flex;flex-direction:column;background:#141417;border:2px solid #ff7a1a;border-radius:14px;margin-bottom:10px;box-shadow:0 6px 28px rgba(0,0,0,.6);overflow:hidden}' +
    '#vl_panel.pmode #vl_go{display:none}' +
    '.vl-ls{margin:2px 0 8px}.vl-ls .lsc{display:flex;flex-wrap:wrap;gap:5px}.vl-ls .lsc span{display:inline-flex;align-items:center;gap:4px;background:#22222a;border-radius:12px;padding:2px 9px;font-size:12px;color:#ccc;white-space:nowrap}' +
    '.vl-ls .lsc i{width:9px;height:9px;border-radius:2px;display:inline-block}.vl-ls .lsc b{color:#fff}.vl-ls .lsc small{color:#999;font-size:11px}.vl-ls .lsc .lx{color:#888}' +
    '.vl-ls .lsb{display:flex;height:5px;border-radius:3px;overflow:hidden;margin-top:5px;background:#2a2a30}.vl-ls .lsb i{display:block;height:100%}' +
    '#vl_tab_set .grp{padding:0;overflow:hidden}#vl_tab_set .gh{display:flex;align-items:center;gap:8px;padding:10px 12px;background:#1a1a20;cursor:pointer;user-select:none;-webkit-user-select:none}' +
    '#vl_tab_set .gh .sech{margin:0;white-space:nowrap}#vl_tab_set .gh .ar{color:#888;width:12px;flex:none}#vl_tab_set .gh .ar:before{content:"▸"}#vl_tab_set .grp.open .gh .ar:before{content:"▾"}' +
    '#vl_tab_set .gs{flex:1;min-width:0;color:#888;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#vl_tab_set .grp.open .gs{visibility:hidden}' +
    '#vl_tab_set .gb{display:none;padding:8px 12px 10px}#vl_tab_set .grp.open .gb{display:block}#vl_tab_set .grp.dim .gb{opacity:.45}' +
    '#vl_tab_set .gsw{position:relative;flex:none;width:40px;height:22px;cursor:pointer}#vl_tab_set .gsw input{position:absolute;opacity:0;width:0;height:0}' +
    '#vl_tab_set .gsw i{position:absolute;inset:0;border-radius:11px;background:#3a3a42;transition:background .15s}#vl_tab_set .gsw i:after{content:"";position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#bbb;transition:left .15s}' +
    '#vl_tab_set .gsw input:checked+i{background:#ff7a1a}#vl_tab_set .gsw input:checked+i:after{left:21px;background:#000}' +
    '#vl_tab_set .gtools{display:flex;gap:6px;margin:0 0 8px}#vl_tab_set .gb>.sub:first-child{margin-top:0}' +
    '#vl_tab_set details.inf{margin-top:4px}#vl_tab_set details.inf summary{color:#8aa;font-size:12px;cursor:pointer;list-style:none}#vl_tab_set details.inf summary::-webkit-details-marker{display:none}#vl_tab_set details.inf>div{color:#999;font-size:12px;margin-top:3px;line-height:1.5}' +
    '#vl_tab_set .sec{border:1px solid #2a2a30;border-radius:10px;padding:10px 10px 6px;margin-bottom:12px}#vl_tab_set .sech{font-size:15px;font-weight:800;color:#ff7a1a;margin:0 0 8px}' +
    '#vl_head{display:flex;align-items:center;gap:2px;padding:0 8px 0 4px;border-bottom:1px solid #2a2a30;flex:none}' +
    '#vl_head .tab{position:relative;background:none;border:0;border-bottom:3px solid transparent;color:#999;padding:11px 10px 8px;font:600 15px/1 inherit;font-family:inherit;cursor:pointer;white-space:nowrap}' +
    '#vl_head .tab.on{color:#fff;border-bottom-color:#ff7a1a}' +
    '#vl_head .vl-tsep{flex:none;width:1px;height:24px;background:#444;margin:0 6px 0 8px}' +
    '#vl_head .tab.vl-tkb{flex:none;border:1px solid #3a3a42 !important;border-radius:8px;padding:6px 8px !important;margin:0 2px}#vl_head .tab.vl-tkb.on{background:#ff7a1a;color:#000;border-color:#ff7a1a !important}' +
    '#vl_th{padding:4px 2px;font-size:16px;color:#eee}#vl_th .thc{background:#1b1b20;border:1px solid #2a2a30;border-radius:12px;padding:12px;margin-bottom:10px}' +
    '#vl_th .ths{color:#999;font-size:14px}#vl_th .thn{font-size:21px;font-weight:800;color:#fff;margin:2px 0}' +
    '#vl_th .thchips{display:flex;flex-wrap:wrap;gap:7px;margin-top:8px}#vl_th .thchips button{border:1px solid #3a3a42;border-radius:16px;padding:7px 13px;font-size:15px;color:#ddd;background:#232329;cursor:pointer}#vl_th .thchips button.cur{border-color:#ff7a1a;color:#ff7a1a;cursor:default}' +
    '#vl_th .thpg{margin-top:10px;color:#aaa;font-size:15px;display:flex;gap:6px;align-items:center;flex-wrap:wrap}#vl_th .thpg button{background:#232329;color:#bbb;border:1px solid #3a3a42;border-radius:8px;padding:5px 10px;font-size:14px;cursor:pointer}#vl_th .thpg button.on{background:#3a3220;color:#ffd75e;border-color:#ff7a1a;font-weight:700}' +
    '#vl_th #vl_thall{display:block;width:100%;background:#ff7a1a;color:#000;font-weight:800;border:0;border-radius:10px;padding:13px;font-size:17px;cursor:pointer}#vl_th .thnote{text-align:center;color:#999;font-size:14px;margin-top:8px}' +
    '#vl_panel.tmode #vl_head .vl-tsep{display:none}' +
    '@media (max-width:430px){#vl_head .vl-tsep{margin:0 4px}#vl_head .tab.vl-tkb{padding:6px 6px !important;margin:0}}' +
    '@media (max-width:350px){#vl_head .vl-tsep{display:none}#vl_head .tab.vl-tkb{padding:5px 4px !important;margin-left:4px}}' +
    '@media (max-width:430px){#vl_head .tab:not(.on) .vl-tn{display:none}#vl_head .tab{padding-left:6px !important;padding-right:6px !important}}' +
    '#vl_zm{margin-left:auto;margin-right:6px;display:inline-flex;align-items:center;gap:2px;background:#1e1e24;border:1px solid #3a3a42;border-radius:16px;padding:2px 4px;font-size:13px;color:#ddd;position:relative;flex:none}' +
    '#vl_zm i{font-style:normal;opacity:.7;margin:0 2px}#vl_zm button{background:#2a2a32;color:#eee;border:0;border-radius:50%;width:22px;height:22px;font-weight:800;cursor:pointer;padding:0;line-height:22px}' +
    '#vl_zm #vl_zv{width:auto;min-width:44px;border-radius:10px;background:none;font-weight:700;font-size:13px}' +
    '#vl_zl{display:none;position:absolute;top:30px;left:14px;z-index:5;flex-direction:column;background:#1e1e24;border:1px solid #3a3a42;border-radius:8px;padding:4px;box-shadow:0 6px 18px rgba(0,0,0,.5)}#vl_zl.on{display:flex}' +
    '#vl_zl button{width:auto;height:auto;border-radius:5px;background:none;padding:4px 16px;font-weight:600;line-height:1.3;white-space:nowrap}#vl_zl button.sel{background:#ff7a1a;color:#000;font-weight:800}' +
    '@media (max-width:350px){#vl_head .tab{padding:11px 3px 8px !important;font-size:13px !important;letter-spacing:-.5px !important}#vl_go{padding:7px 6px !important;font-size:13px !important}#vl_zm #vl_zv{min-width:34px;font-size:12px}}@media (max-width:430px){#vl_zm i{display:none}#vl_zm #vl_zv{min-width:38px}#vl_zm button[data-zs]{display:none}#vl_zm{margin-right:4px;padding:2px}#vl_head .vl-tl{display:none}}' +
    '#vl_rb .hdr .vl-hl{font-size:14px;font-weight:800;opacity:1;background:rgba(0,0,0,.5);border-radius:6px;padding:2px 9px;display:inline-block;margin-right:6px;vertical-align:4px;color:#ffd54a}#vl_rb .hdr .vl-hl-ela{color:#9fe8ff;margin:0 0 3px;vertical-align:0}' +
    '#vl_go{margin-left:0;padding:7px 12px;border:0;border-radius:8px;font-size:14px;font-weight:700;cursor:pointer;white-space:nowrap}' +
    '#vl_min{cursor:pointer;color:#aaa;padding:6px 4px 6px 10px;font-size:16px}' +
    '#vl_body{flex:1;min-height:0;overflow:auto;padding:12px 14px 14px}' +
    '#vl_rb .hdr{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 10px;border-radius:8px 8px 0 0}' +
    '#vl_rb .cls{font-weight:800;font-size:16px;letter-spacing:.3px;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '#vl_rb .sub2{font-size:11px;opacity:.8;white-space:nowrap}' +
    '#vl_fuel{display:flex;align-items:center;gap:8px;white-space:nowrap;align-self:center}#vl_freset{background:rgba(0,0,0,.35);color:#fff;border:1px solid rgba(255,255,255,.4);border-radius:6px;font-size:16px;font-weight:700;padding:0 7px;cursor:pointer}#vl_fbtn{background:rgba(0,0,0,.25);border:1px solid rgba(255,255,255,.35);border-radius:6px;font-size:15px;padding:1px 6px;cursor:pointer;opacity:.6}#vl_fbtn.on{opacity:1;background:rgba(0,0,0,.45)}' +
    '#vl_fbox{display:inline-flex;align-items:center;gap:8px}#vl_fbox .fl{display:flex;flex-direction:column;font-size:12px;opacity:.9;line-height:1.15}#vl_fbox .fl small{font-size:11px;opacity:.95;max-width:90px;overflow:hidden;text-overflow:ellipsis}' +
    '#vl_fbox .fc{font:700 30px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}#vl_fbox .fc.neg{color:#ffd0d0;background:#c62828;border-radius:6px;padding:1px 6px}#vl_fbox .fc.warn,#vl_root.vl-lx #vl_hdr #vl_fbox .fc.warn{color:#ff5252}#vl_root.vl-lx #vl_hdr #vl_fbox .fc.neg{color:#ffd0d0}' +
    '#vl_fbox .ftag{font-size:12px;font-weight:800;background:#ffd54a;color:#000;border-radius:5px;padding:2px 6px}#vl_fbox .fs{font-size:12px;opacity:.9}' +
    '#vl_fbox .fp{display:flex;flex-direction:column;background:rgba(0,0,0,.55);border-radius:6px;padding:3px 8px;line-height:1.05}#vl_fbox .fp small{font-size:10px;opacity:.8}#vl_fbox .fp b{font:700 20px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}' +
    '#vl_fuel.on{background:rgba(0,0,0,.18);border-radius:8px;padding:4px 8px}#vl_fbox .fw{display:inline-flex;align-items:center;gap:8px}#vl_fbox .fsub{display:contents}#vl_fbox .fsub:empty{display:none}' +
    '#vl_root.vl-lx #vl_hdr #vl_fuel{margin-left:auto;background:none;padding:0;gap:8px;align-self:center}#vl_root.vl-lx #vl_hdr #vl_fuel~#vl_elab{margin-left:22px}' +
    '#vl_root.vl-lx #vl_hdr #vl_fbtn{opacity:.75;background:#141a2a;border:1px solid #2b3550;border-radius:8px;font-size:16px;padding:3px 7px}#vl_root.vl-lx #vl_hdr #vl_fbtn.on{opacity:1;border-color:#3a4a6a}' +
    '#vl_root.vl-lx #vl_hdr #vl_fbox .fw{flex-direction:column;align-items:flex-end;gap:2px;line-height:1.05;position:relative}#vl_root.vl-lx #vl_hdr #vl_fbox .fsub{display:flex;position:absolute;top:100%;right:0;margin-top:4px;gap:6px;align-items:center;white-space:nowrap}#vl_root.vl-lx #vl_hdr #vl_fbox .fsub .fp{flex-direction:row;gap:4px;align-items:baseline;padding:1px 6px}#vl_root.vl-lx #vl_hdr #vl_fbox .fsub .fp b{font-size:14px}#vl_root.vl-lx #vl_hdr #vl_fbox .fl{flex-direction:row;align-items:baseline;gap:5px;font-size:12px;color:#b8c0d0;opacity:1}#vl_root.vl-lx #vl_hdr #vl_fbox .fl small{font-size:12px;color:#ffb070;max-width:110px}' +
    '#vl_root.vl-lx #vl_hdr #vl_fbox .fc{font-size:30px;font-weight:800;color:#7fd4ff}#vl_root.vl-lx #vl_hdr #vl_fbox .fp{background:#141a2a;border:1px solid #2b3550}#vl_root.vl-lx #vl_hdr #vl_freset{background:#141a2a;border:1px solid #2b3550;border-radius:8px;font-size:15px;padding:3px 7px;align-self:center}' +
    '#vl_rb .clk{font:700 30px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}' +
    '#vl_rb .tw{overflow-x:auto;border-radius:0 0 8px 8px;-webkit-overflow-scrolling:touch;-webkit-transform:translateZ(0);transform:translateZ(0)}' +
    '#vl_rb .tw{width:fit-content;max-width:100%}#vl_rb table{width:auto;border-collapse:collapse;font-variant-numeric:tabular-nums;background:#0b0b0d}' +
    '#vl_rb th{background:#202026;color:#aaa;font-size:11px;font-weight:700;letter-spacing:.4px;text-transform:uppercase;padding:6px;text-align:right;white-space:nowrap;cursor:pointer;user-select:none;-webkit-user-select:none}' +
    '#vl_rb th:hover{color:#fff}#vl_rb th.sorted{color:#ff7a1a}#vl_rb th .ar{font-size:9px;margin-left:2px}' +
    '#vl_rb td{padding:8px 6px;text-align:right;white-space:nowrap;border-bottom:1px solid #1c1c21;font-size:15px;color:#e6e6ea}' +
    '#vl_rb tbody tr:nth-child(even) td{background:#121216}' +
    '#vl_cols{display:flex;flex-direction:column;gap:3px}' +
    '#vl_rb th.c-sel,#vl_rb td.c-sel{width:30px;text-align:center;padding-left:4px;padding-right:2px;cursor:default}' +
    '#vl_rb td.c-sel input{width:16px;height:16px;accent-color:#ff7a1a;cursor:pointer;vertical-align:middle}' +
    '#vl_rb td.c-sel i{display:inline-block;width:4px;height:16px;border-radius:2px;margin-left:3px;vertical-align:middle}' +
    '#vl_gbar{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:10px 0 6px;font-size:12px;color:#aaa;max-width:100%}' +
    '#vl_gsel{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 6px}#vl_gsel .gch{background:#202026;color:#ccc;border:1px solid #33333b;border-radius:14px;padding:4px 11px;font-size:12px;cursor:pointer}' +
    '#vl_rb,#vl_tab_board,#vl_tab_prac,#vl_tab_set{min-width:0;max-width:100%}' +
    '#vl_gbar .gch{background:#202026;color:#888;border:1px solid #33333b;border-radius:14px;padding:4px 11px;font-size:12px;cursor:pointer}' +
    '#vl_gbar .gch.on{background:#ff7a1a;color:#000;border-color:#ff7a1a;font-weight:700}' +
    '#vl_glg{display:flex;flex-wrap:wrap;gap:3px 12px;font-size:12px;margin-bottom:4px}#vl_glg span[data-gf]{cursor:pointer;border-radius:10px;padding:1px 6px}#vl_glg span.on{background:#2a2a32;font-weight:700;color:#fff}#vl_glg span.off{opacity:.45}#vl_glg .gfh{color:#777;font-size:11px}#vl_glg i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:4px;vertical-align:-1px}' +
    '#vl_graphs{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px}' +
    '#vl_graphs .gc{flex:0 1 320px;min-width:220px;max-width:320px;background:#0f0f12;border:1px solid #24242b;border-radius:8px;padding:6px 6px 2px}' +
    '#vl_glaps .glrow{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px}#vl_glaps .glc{flex:0 0 auto;min-width:0;max-width:none;background:#0f0f12;border:1px solid #24242b;border-radius:8px;padding:6px}' +
    '#vl_glaps .glc h5{margin:0 0 4px 2px;font-size:12px;color:#ddd;display:flex;align-items:center;gap:6px}#vl_glaps .glc h5 i{width:10px;height:10px;border-radius:2px;display:inline-block}#vl_glaps .glc h5 small{margin-left:auto;color:#777;font-weight:400}' +
    '#vl_glaps .ll{max-height:none;overflow:visible}#vl_glaps .ll td{height:22px !important;box-sizing:border-box}#vl_glaps .glc h5{cursor:pointer}#vl_glaps table{width:auto;font-size:12px}#vl_glaps td,#vl_glaps th{padding:2px 6px !important;font-size:13px !important;height:auto !important;text-align:right;border-bottom:1px solid #1d1d22}#vl_glaps th{color:#888;font-size:11px;position:sticky;top:0;background:#0f0f12}' +
    '#vl_glaps .glk{margin:2px 0 8px}#vl_glaps .glc{width:fit-content}#vl_glaps .vl-ls{width:0;min-width:100%}#vl_glaps .lk,#vl_graphs .lk{font-size:11px;color:#888}' +
    '#vl_graphs .gc h5{margin:0 0 2px 2px;font-size:12px;color:#ff7a1a;font-weight:700;display:flex;justify-content:space-between}#vl_graphs .gc h5 small{color:#777;font-weight:400}' +
    '#vl_graphs svg{width:100%;height:auto;display:block}' +
    '#vl_cols .cr{display:flex;align-items:center;gap:8px;background:#1f1f24;border-radius:7px;padding:5px 8px;font-size:14px}' +
    '#vl_cols .cr .cl{flex:1}#vl_cols .cr.off .cl{color:#777}' +
    '#vl_cols button,#vl_panel .pb2{background:#2c2c33;color:#ddd;border:1px solid #3a3a42;border-radius:6px;padding:3px 9px;font-size:13px;cursor:pointer}' +
    '#vl_cols button:disabled{opacity:.3;cursor:default}' +
    '#vl_pcols{display:flex;flex-direction:column;gap:3px}#vl_pcols .cr{display:flex;align-items:center;gap:8px;background:#1f1f24;border-radius:7px;padding:5px 8px;font-size:14px}' +
    '#vl_pcols .cr .cl{flex:1}#vl_pcols .cr.off .cl{color:#777}#vl_pcols button{background:#2c2c33;color:#ddd;border:1px solid #3a3a42;border-radius:6px;padding:3px 9px;font-size:13px;cursor:pointer}#vl_pcols button:disabled{opacity:.3;cursor:default}' +
    '.vl-ld{display:flex;gap:12px;flex-wrap:wrap;align-items:flex-start;padding:6px 2px 4px;text-align:left}' +
    '.vl-ld .ll{flex:0 0 auto;border:1px solid #26262c;border-radius:8px}.vl-ld .ll table{width:auto;font-size:13px}' +
    '.vl-ld .ll td,.vl-ld .ll th{padding:3px 8px !important;text-align:right;border-bottom:1px solid #202026}.vl-ld .ll th{color:#888;font-size:11px;position:sticky;top:0;background:#141417}' +
    '.vl-ld .lc{flex:1 1 280px;min-width:260px}.vl-ld .lc svg{width:100%;height:auto;display:block;background:#0f0f12;border:1px solid #24242b;border-radius:8px}' +
    '.vl-ld .lk{font-size:12px;color:#888;margin-top:4px}.vl-ld .lk a{color:#8ab4ff}' +
    '#vl_pres tr.psr{cursor:pointer}#vl_pres tr.psr.on td{background:#2a2614}#vl_pres tr.psr:hover td{background:#1d1d22}' +
    '#vl_pres tr.dgh td{background:#1b1b21;color:#ddd;font-weight:700;text-align:left;cursor:pointer;padding:6px 8px;border-top:1px solid #2c2c33}#vl_pres tr.dgh small{color:#999;font-weight:400;margin-left:8px}' +
    '#vl_pres tr.dgh .dgb{float:right;background:#2c2c33;color:#ddd;border:1px solid #3a3a42;border-radius:6px;padding:1px 8px;font-size:12px;font-weight:400}' +
    '#vl_rb .c-p{text-align:center;font-weight:800;color:#fff;width:26px}#vl_rb td.lapgap{color:#ffb74d;font-weight:700}' +
    '#vl_rb td.pu,#vl_panel b.pu{color:#3ddc84;font-weight:700}#vl_rb td.pd,#vl_panel b.pd{color:#ff6b6b;font-weight:700}' +
    '#vl_rb td.c-bhd small,#vl_rb td.c-last small{font-size:.78em;font-weight:600;margin-left:3px}#vl_rb small.pu{color:#3ddc84}#vl_rb small.pd{color:#ff6b6b}' +
    '#vl_qual .vl-qbox{margin-top:10px;border:1px solid #2a2a30;border-radius:10px;overflow:hidden;background:#0f0f12;width:fit-content;max-width:100%}' +
    '#vl_qual .vl-qh{display:flex;align-items:center;gap:8px;padding:7px 12px;background:#1a1a20;cursor:pointer;flex-wrap:wrap;user-select:none;-webkit-user-select:none}#vl_qual .vl-qar{color:#888}#vl_qual .vl-qtt{color:#ff7a1a;font-size:14px}' +
    '#vl_qual .vl-qm{font-size:11px;font-weight:800;border-radius:10px;padding:1px 8px;color:#fff;background:#3d7bff}#vl_qual .vl-qm-points{background:#b04ad8}#vl_qual .vl-qi{color:#999;font-size:12px}' +
    '#vl_qual .vl-qb{margin-left:auto;font-size:12px;color:#ccc;border:1px solid #3a3a42;border-radius:12px;padding:1px 10px}' +
    '#vl_qual .vl-qpair{display:flex;flex-wrap:wrap;align-items:flex-start}#vl_qual .vl-qs+.vl-qs{border-left:1px solid #26262c}' +
    '#vl_qual .vl-qsh{font-size:12px;font-weight:800;color:#fff;padding:6px 10px;background:#16161b;border-top:1px solid #26262c}#vl_qual .vl-qsh small{color:#888;font-weight:400}' +
    '#vl_qual .vl-qt{display:table;border-collapse:collapse;width:auto;font-variant-numeric:tabular-nums}#vl_qual .vl-qt tr{display:table-row;float:none;opacity:1}#vl_qual .vl-qt th,#vl_qual .vl-qt td{display:table-cell;padding:5px 10px;text-align:right;white-space:nowrap;border-bottom:1px solid #1c1c21;font-size:14px;color:#e6e6ea;float:none}' +
    '#vl_qual .vl-qt th{background:#202026;color:#aaa;font-size:11px;font-weight:700}#vl_qual .vl-qt tr:nth-child(odd) td{background:#121216}#vl_qual .vl-qt .vl-qn{text-align:left}#vl_qual .vl-qt .vl-qp{text-align:center;font-weight:800}#vl_qual .vl-qt .vl-qc{text-align:center;color:#666}' +
    '#vl_qual .vl-qup{color:#3ddc84 !important;font-weight:700}#vl_qual .vl-qdn{color:#ff6b6b !important;font-weight:700}#vl_qual .vl-qw{color:#777 !important}#vl_qual td.vl-qe,#vl_qual td.vl-qe b{color:#3ddc84}#vl_qual td.vl-qe2,#vl_qual td.vl-qe2 b{color:#7fc8ff}#vl_qual td small{font-size:10px;margin-left:4px;color:#3ddc84}' +
    '#vl_qual tr.vl-ql td{background:#12301f !important}#vl_qual tr.vl-ql .vl-qn{color:#3ddc84;font-weight:700}#vl_qual tr.vl-qv td{background:#2a1838 !important}#vl_qual tr.vl-qv .vl-qn{color:#d27cff;font-weight:800}' +
    '#vl_qual .vl-qd{display:inline-block;width:8px;height:8px;border-radius:50%;background:#3ddc84;margin-right:6px;box-shadow:0 0 6px #3ddc84}#vl_qual .vl-qtq{color:#ff7a1a !important;margin-left:2px !important;font-size:11px !important}#vl_qual .vl-qtie{color:#ffb74d !important}' +
    '#vl_bigb{background:rgba(0,0,0,.25);border:1px solid rgba(255,255,255,.35);border-radius:6px;color:inherit;font-size:13px;font-weight:700;padding:2px 7px;cursor:pointer;opacity:.75;align-self:center;white-space:nowrap}#vl_bigb.on{opacity:1;background:rgba(0,0,0,.5)}' +
    '#vl_big{display:none}#vl_rb.vl-bigon #vl_big{display:grid;grid-template-columns:repeat(var(--n,1),minmax(0,600px));gap:12px;padding:10px 0;align-items:start}#vl_big .bcol{display:flex;flex-direction:column;gap:8px;min-width:0}#vl_big .bcol>.vl-bc{flex:none;max-width:none;width:100%;box-sizing:border-box}#vl_rb.vl-bigon .tw,#vl_rb.vl-bigon .lgd,#vl_rb.vl-bigon #vl_gbar,#vl_rb.vl-bigon #vl_gsel,#vl_rb.vl-bigon #vl_glg,#vl_rb.vl-bigon #vl_glaps,#vl_rb.vl-bigon #vl_graphs,#vl_rb.vl-bigon #vl_ghint{display:none!important}' +
    '#vl_big .vl-bc{flex:1 1 320px;max-width:560px;background:#141418;border:1px solid #2c2c34;border-radius:14px;padding:12px 14px;box-sizing:border-box}#vl_big .vl-bc.mine{border-color:#6a5a1a}' +
    '#vl_big .bc-top{display:flex;align-items:baseline;gap:10px;min-width:0}#vl_big .bc-p{font-size:44px;font-weight:900;color:#ffd54a;line-height:1}#vl_big .bc-p small{font-size:20px;color:#bbb;margin-right:2px}' +
    '#vl_big .bc-nm{font-size:22px;font-weight:800;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#vl_big .bc-l{font-size:22px;font-weight:800;color:#ddd;white-space:nowrap}' +
    '#vl_big .bc-k{font-size:12px;color:#999;font-weight:700;letter-spacing:.5px}#vl_big .bc-main{margin:8px 0 6px}#vl_big .bc-last{font-size:64px;font-weight:900;line-height:1.05;font-variant-numeric:tabular-nums}#vl_big .bc-d{font-size:22px;font-weight:800}' +
    '#vl_big .bc-row{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;border-top:1px solid #2a2a30;padding-top:8px}#vl_big .bc-v{font-size:24px;font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap}#vl_big .bc-v.cl{color:var(--cc)}' +
    '#vl_big .bc-none{color:#999;font-size:14px;padding:6px 2px}@media (max-width:430px){#vl_big .bc-last{font-size:56px}#vl_big .bc-v{font-size:20px}#vl_big .bc-p{font-size:38px}}' +
    '#vl_big .vl-bc.rv{border:1px solid #3a3a42;padding:8px 12px;background:#1b1b20}#vl_big .vl-bc.rv.cl{border:2px solid var(--cc);box-shadow:0 0 10px var(--cc);background:#18121a}#vl_big .rv:not(.cl) .rv-g{color:#ddd !important}#vl_big .rv.lead{padding:6px 12px}#vl_big .rv.lead .rv-h{color:#bbb}#vl_big .rv:not(.cl) .rv-h>span:first-child{text-shadow:none;color:#ccc}' +
    '#vl_big .rv .rv-m{flex-wrap:wrap;row-gap:2px}#vl_big .rv-x{margin:0 0 0 auto;padding-left:14px;font-size:24px;font-weight:800;display:flex;flex-direction:column;align-items:flex-end;line-height:1.15}#vl_big .rv-x small{font-size:14px;color:#aaa;font-weight:700}#vl_big .rv-x.wr{flex-direction:row;align-items:baseline;gap:10px;margin-left:0;padding-left:0;font-size:17px}#vl_big .rv-x.good{color:#3ddc84}#vl_big .rv-x.bad{color:#ffa94d}#vl_big .rv-x.warn{color:#ff6b6b}' +
    '#vl_big .bc-q .ok{color:#3ddc84 !important}#vl_big .bc-q .no{color:#ff8a8a !important}#vl_big .bc-q .pk{color:#ff2bd6;font-size:20px}' +
    '#vl_panel .sub2{font-size:14px;font-weight:800;color:#ff7a1a;margin:8px 0 4px}#vl_panel details.vl-cfold{background:#1b1b20;border:1px solid #2a2a30;border-radius:10px;padding:8px 10px;margin:4px 0 10px}#vl_panel .vl-cfold>summary{cursor:pointer;list-style:none;display:flex;gap:8px;align-items:baseline;flex-wrap:wrap;font-size:15px;font-weight:700;color:#eee}#vl_panel .vl-cfold>summary::-webkit-details-marker{display:none}#vl_panel .vl-cfold .cf-a::before{content:"▸";color:#ff7a1a}#vl_panel .vl-cfold[open] .cf-a::before{content:"▾"}#vl_panel .vl-cfold .cf-s{color:#9a9aa3;font-size:13px;font-weight:600}#vl_panel .vl-cfold .cf-o{margin-left:auto;color:#9a9aa3;font-size:13px}#vl_panel .vl-cfold .cf-o::before{content:"펼치기"}#vl_panel .vl-cfold[open] .cf-o::before{content:"접기"}#vl_panel .vl-cfold #vl_cols{margin-top:4px}' +
    '#vl_big .nb-t{margin-left:auto;flex:none;font-size:13px;font-weight:700;color:#dfe4ee;background:#1f273d;border:1px solid #33406a;border-radius:999px;padding:3px 10px;white-space:nowrap;cursor:pointer}' +
    '#vl_big.nbb .rv .rv-t{display:none}#vl_big.nbb .rv .rv-m{flex-wrap:nowrap !important;white-space:nowrap;overflow:hidden;gap:8px}#vl_big.nbb .rv .rv-g{flex:none}' +
    '#vl_big.nbb .rv .rv-x{margin:0 !important;padding:0 !important;flex:1 1 auto;min-width:0;flex-direction:row !important;align-items:baseline !important;gap:6px;overflow:hidden;font-size:17px !important}#vl_big.nbb .rv .rv-x span{flex:0 .01 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#vl_big.nbb .rv .rv-x small{flex:0 1000 auto}#vl_big.nbb .rv .rv-x small{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '#vl_big .rv .rv-h{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:800;color:#fff;min-width:0}#vl_big .rv .rv-h>span:first-child{text-shadow:0 0 6px var(--cc);white-space:nowrap}' +
    '#vl_big .rv .rv-m{display:flex;align-items:baseline;gap:10px;margin-top:4px}#vl_big .rv .rv-p{font-size:20px;font-weight:900;color:#ddd}#vl_big .rv .rv-n{font-size:16px;color:#eee;font-weight:800;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '#vl_big .rv .rv-t{font-size:28px;font-weight:900;font-variant-numeric:tabular-nums}#vl_big .rv .rv-g{font-size:20px;font-weight:900;color:var(--cc)}' +
    '#vl_big .bc-q{margin:6px 0 2px;display:flex;flex-wrap:wrap;gap:4px 12px;align-items:baseline;background:#221d0c;border:1px solid #5a4a12;border-radius:10px;padding:6px 10px}#vl_big .bc-q b{font-size:26px;color:#ffd54a}#vl_big .bc-q span{font-size:15px;color:#ddd;font-weight:700}#vl_big .bc-q .up{color:#3ddc84}#vl_big .bc-q .dn{color:#ff7a7a}' +
    '@media (max-width:700px){#vl_big.two .bc-last{font-size:40px}#vl_big.two .bc-p{font-size:30px}#vl_big.two .bc-nm,#vl_big.two .bc-l{font-size:16px}#vl_big.two .bc-row{grid-template-columns:1fr 1fr}#vl_big.two .bc-v{font-size:18px}#vl_big.two .rv .rv-t{font-size:22px}#vl_big.two .rv .rv-g{font-size:15px}#vl_big.two .bc-q b{font-size:20px}#vl_big.two .bc-q span{font-size:12px}#vl_big.two .bc-d{font-size:16px}}' +
    '@media (max-width:430px){#vl_big.two .bc-last{font-size:30px}#vl_big.two .vl-bc{padding:8px}#vl_big.two .bc-v{font-size:15px}#vl_big.two .rv .rv-h{flex-wrap:wrap;gap:2px 6px}#vl_big.two .rv .rv-t{font-size:18px}}' +
    '#vl_upddot{display:none;position:absolute;top:6px;right:2px;width:9px;height:9px;border-radius:50%;background:#ff5252;box-shadow:0 0 0 2px #111}#vl_upddot.on{display:block}' +
    '#vl_unl{display:none;background:#3a2a06;border-bottom:1px solid #6a5212;color:#ffd54a;font-weight:800;font-size:14px;padding:8px 12px;text-align:center;cursor:pointer}#vl_unl.on{display:block}' +
    '#vl_go .vl-ps{display:none}@media (max-width:430px){#vl_go .vl-pl{display:none}#vl_go .vl-ps{display:inline}#vl_go.vl-st{padding:5px 8px !important}}@media (max-width:350px){#vl_go.vl-st{padding:4px 5px !important;font-size:12px !important}}#vl_go.vl-st{border-radius:999px;padding:5px 10px;font-size:13px;font-weight:800;border:1px solid transparent}#vl_go.vl-st.on{background:#123a22 !important;color:#3ddc84 !important;border-color:#2f6b3d}#vl_go.vl-st.mu{background:#3a1a1a !important;color:#ff9a9a !important;border-color:#6b2f2f}#vl_go.vl-st.no{background:#2a2a30 !important;color:#999 !important;border-color:#444}' +
    '.vl-trmx{display:inline-flex;align-items:center;border:1px solid #33406a;border-radius:999px;overflow:hidden}.vl-trmx button{background:#182036;color:#fff;border:0;padding:4px 12px;font-size:16px;cursor:pointer}.vl-trmx b{padding:0 12px}' +
    '#vl_upd .ub{padding:6px 12px;border-radius:8px;border:1px solid #555;background:#2a2a32;color:#fff;font-size:14px;font-weight:700;cursor:pointer}#vl_upd .ub.go{background:#3ddc84;color:#06240f;border:0;font-weight:800}#vl_updi .nw{margin-top:8px;background:#16261a;border:1px solid #2f6b3d;border-radius:10px;padding:8px 10px;line-height:1.6}#vl_updi ul{margin:4px 0 6px 18px;padding:0;color:#ddd;font-size:13px}' +
    '#vl_qual .vl-qmore{display:none}#vl_panel.wide #vl_qual .vl-qbox.vl-qo{max-width:none}#vl_panel.wide #vl_qual .vl-qo .vl-qt{width:100%}' +
    '#vl_panel.wide #vl_qual .vl-qsc{max-height:var(--qh,none);overflow:auto;overscroll-behavior:contain}#vl_panel.wide #vl_qual .vl-qsc .vl-qt tr:first-child th{position:sticky;top:0;z-index:2}' +
    '#vl_panel.wide #vl_qual .vl-qsc tr.vl-qv td{position:sticky;bottom:0;z-index:1;box-shadow:inset 0 -2px 0 #b04ad8}' +
    '#vl_panel.wide #vl_qual .vl-qmore{display:block;font-size:12px;color:#9aa;padding:5px 12px;text-align:center;background:#16161b;border-top:1px solid #26262c}' +
    '#vl_panel.wide #vl_qual .vl-qo .vl-qpair{gap:12px;padding:12px}#vl_panel.wide #vl_qual .vl-qo .vl-qs{flex:1 1 auto;border:1px solid #3a3a44;border-radius:10px;overflow:hidden;background:#111115}' +
    '#vl_panel.wide #vl_qual .vl-qo .vl-qs+.vl-qs{border-left:1px solid #3a3a44}#vl_panel.wide #vl_qual .vl-qo .vl-qs .vl-qt th,#vl_panel.wide #vl_qual .vl-qo .vl-qs .vl-qt td{padding:5px 7px}' +
    '#vl_panel.wide #vl_qual .vl-qo .vl-qsh{border-top:0;font-size:13px;padding:8px 12px;border-left:4px solid #3d7bff;background:#18182a}#vl_panel.wide #vl_qual .vl-qo .vl-qs+.vl-qs .vl-qsh{border-left-color:#b04ad8;background:#22182a}#vl_panel.wide #vl_qual .vl-qo .vl-qsrc{max-width:none}' +
    '#vl_qual .vl-qfold td{border-top:1px solid #1c1c21;border-bottom:0;text-align:left}#vl_qual .vl-qfold .vl-qn{text-align:left}#vl_qual .vl-qbig{font-size:15px;color:#fff}#vl_qual .vl-qg{color:#3ddc84}' +
    '#vl_qual tr.vl-qtqr td{background:#2a250f !important}#vl_qual tr.vl-qtqr .vl-qn{color:#ffd54a;font-weight:800}#vl_qual .vl-qtqb{display:inline-block;font-size:11px;font-weight:800;color:#000;background:#ff7a1a;border-radius:4px;padding:0 5px;margin-right:6px}' +
    '#vl_qual td.vl-qx{color:#666 !important;text-decoration:line-through}#vl_qual .vl-qsrc{line-height:1.6;font-size:11px;color:#888;padding:6px 12px;border-top:1px solid #222;max-width:760px}' +
    '#vl_rb th.c-l,#vl_rb td.c-l{text-align:left}#vl_rb td.c-l .ln{display:inline-block;min-width:3.2em;font-weight:600;color:#e6e6ea}#vl_rb td.c-l .ps{display:inline-block;min-width:5.6em;color:#b8b8be}' +
    '#vl_rb td.c-l .lt{font:700 15px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;display:inline-block;min-width:4.2em}#vl_rb tr.vl-mine td.c-l .ln{color:#ffd54a}#vl_panel:not(.wide) #vl_rb td.c-l .ps{display:none}#vl_panel:not(.wide) #vl_rb td.c-l .ln{min-width:2.4em}#vl_panel:not(.wide) #vl_rb td.c-l .lt{min-width:0;font-size:14px}' +
    '#vl_rb .c-nm{text-align:left;max-width:170px;overflow:hidden;text-overflow:ellipsis;font-weight:600}' +
    '#vl_rb .c-nm small{color:#888;font-weight:400;margin-left:5px}' +
    '#vl_rb td.c-nm{cursor:pointer}#vl_rb td.c-nm .vo{font-size:.8em;margin-right:4px}' +
    '#vl_rb tbody tr.vl-mine td{background:#2b250f}#vl_rb tr.vl-mine .c-nm{color:#ffd54a}' +
    /* LiveRC's own page styles (Bootstrap: .close floats and fades, etc.) must never reach our table */
    '#vl_rb table{display:table;table-layout:auto}#vl_rb thead{display:table-header-group}#vl_rb tbody{display:table-row-group}#vl_rb tr{display:table-row;float:none;opacity:1;position:static;text-shadow:none}#vl_rb th,#vl_rb td{display:table-cell;float:none;opacity:1;text-shadow:none}' +
    '#vl_rb tbody tr.vl-new td{background:#1d4a2a}#vl_rb tbody tr.vl-new td:first-child{background-image:linear-gradient(to right,#3ddc84 0,#3ddc84 3px,transparent 3px)}' +
    '#vl_rb .pb{color:#4fc3f7;font-weight:700}#vl_rb .rf{color:#d27cff;font-weight:700}' +
    '#vl_rb .empty{padding:22px 10px;text-align:center;color:#888;font-size:13px;background:#0b0b0d}' +
    '#vl_rb td.empty{white-space:normal !important;max-width:0;line-height:1.6}' +
    '#vl_rb.vl-cbon td.c-nm,#vl_panel #vl_rb.vl-cbon td.c-nm{padding-left:20px}#vl_rb td.c-p{position:relative;overflow:visible}' +
    '#vl_rb .vl-cbl{position:absolute;right:-13px;bottom:calc(50% + 4px);width:3px;height:calc(100% - 16px);border-radius:2px;background:#fff;box-shadow:0 0 3px var(--cc),0 0 7px var(--cc),0 0 12px var(--cc);pointer-events:none;animation:vlcbp 1.2s ease-in-out infinite alternate}' +
    '#vl_rb .vl-cbl:before{content:"";position:absolute;left:50%;top:-8px;transform:translateX(-50%);border:6px solid transparent;border-top:0;border-bottom:8px solid #fff;filter:drop-shadow(0 0 3px var(--cc)) drop-shadow(0 0 6px var(--cc))}' +
    '#vl_rb .vl-cbl:after{content:"";position:absolute;left:50%;bottom:-4px;transform:translateX(-50%);width:7px;height:7px;border-radius:50%;background:#fff;box-shadow:0 0 6px var(--cc),0 0 10px var(--cc)}' +
    '@keyframes vlcbp{from{opacity:.8}to{opacity:1}}#vl_rb .lgd i.vl-cbk{width:auto;height:auto;background:none;font-style:normal;font-weight:900;color:#fff;text-shadow:0 0 3px var(--cc),0 0 7px var(--cc);margin-right:4px}' +
    '#vl_rb .lgd{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:11px;color:#888;margin-top:7px}' +
    '#vl_rb .lgd i{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:4px;vertical-align:-1px}' +
    '#vl_panel:not(.wide) #vl_rb td{font-size:14px;padding:8px 5px}#vl_panel:not(.wide) #vl_rb .c-nm{max-width:118px}' +
    '#vl_tab_prac .pr-row{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:8px;font-size:14px}' +
    '#vl_tab_prac input[type=date],#vl_pq{background:#111;color:#fff;border:1px solid #444;border-radius:6px;padding:6px 8px;font-size:15px;color-scheme:dark}' +
    '#vl_pq{width:100%;box-sizing:border-box;margin-bottom:6px}' +
    '#vl_dq{width:100%;box-sizing:border-box;margin:0 0 6px;background:#111;color:#fff;border:1px solid #444;border-radius:6px;padding:6px 8px;font-size:15px}' +
    '#vl_tab_prac td.dtop{color:var(--vlTop,#d27cff);font-weight:700}#vl_tab_prac td.csok{color:var(--vlCons,#4fc3f7);font-weight:700}' +
    '#vl_pgbar{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:4px 0 6px;font-size:12px;color:#aaa}' +
    '#vl_pgbar .gch{background:#202026;color:#888;border:1px solid #33333b;border-radius:14px;padding:4px 11px;font-size:12px;cursor:pointer}#vl_pgbar .gch.on{background:#ff7a1a;color:#000;border-color:#ff7a1a;font-weight:700}' +
    '#vl_pgraphs{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px}#vl_pgraphs .card{flex:1 0 300px;min-width:300px;margin-bottom:0}' +
    '#vl_tab_prac .pb{background:#2a2a30;color:#ddd;border:1px solid #3a3a42;border-radius:7px;padding:6px 10px;font-size:13px;cursor:pointer}' +
    '#vl_tab_prac .pb.pri{background:#ff7a1a;color:#000;border-color:#ff7a1a;font-weight:700}' +
    '#vl_tab_prac .pb:disabled{opacity:.5;cursor:default}' +
    '#vl_pstat{font-size:12px;color:#aaa;min-height:16px;margin-bottom:6px}#vl_pstat .bar{height:4px;background:#2a2a30;border-radius:2px;margin-top:4px;overflow:hidden}#vl_pstat .bar i{display:block;height:100%;background:#ff7a1a}' +
    '#vl_pdrv{display:flex;flex-direction:column;gap:5px;max-height:34vh;overflow:auto;margin-bottom:10px}' +
    '#vl_pdrv button.dch{display:grid;grid-template-columns:12px minmax(0,1fr) 150px 58px 22px;gap:8px;align-items:center;width:100%;box-sizing:border-box;text-align:left;background:#202026;color:#ccc;border:1px solid #33333b;border-radius:8px;padding:8px 12px;font-size:14px;cursor:pointer}' +
    '#vl_pdrv button.dch .tp{color:#9ab;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}#vl_pdrv button.dch small{text-align:right}' +
    '#vl_pdrv button.dch.on .tp{color:#e8d48a}' +
    '#vl_pdrv button.dch.on{background:#2a2614;color:#fff;border-color:#ff7a1a;font-weight:700}' +
    '#vl_pdrv .nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#vl_pdrv small{color:#888;font-weight:400;white-space:nowrap}' +
    '#vl_pdrv .sw{width:10px;height:10px;border-radius:2px;flex:none}' +
    '#vl_pres .card{background:#0f0f12;border:1px solid #24242b;border-radius:10px;padding:10px;margin-bottom:10px}' +
    '#vl_pres h4{margin:0 0 8px;font-size:14px;color:#ff7a1a;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}#vl_pres h4 small{color:#888;font-weight:400}' +
    '#vl_pres .tw{overflow-x:auto}' +
    '#vl_pres table{width:auto;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:13px}' +
    '#vl_pres th{color:#999;font-size:11px;font-weight:700;text-align:right;padding:5px 6px;white-space:nowrap;border-bottom:1px solid #2a2a30}' +
    '#vl_pres td{text-align:right;padding:6px;white-space:nowrap;border-bottom:1px solid #1c1c21;color:#e6e6ea}' +
    '#vl_pres th:first-child,#vl_pres td:first-child{text-align:left}' +
    '#vl_pres tr.tot td{color:#fff;font-weight:700;border-top:1px solid #444}' +
    '#vl_pres .l2{white-space:nowrap;line-height:1.5}#vl_pres .l2 small{color:#888}#vl_pres .l2 .lb{font-size:10px;color:#888;margin-right:5px;border:1px solid #33333b;border-radius:4px;padding:0 4px}#vl_pres .l2.pk{color:var(--vlTop,#d27cff);font-weight:700}' +
    '#vl_pres .up{color:var(--vlUp,#3ddc84)}#vl_pres .down{color:var(--vlDown,#ff7a7a)}' +
    '#vl_pres .lg2{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px;margin-bottom:4px}#vl_pres .lg2 i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:4px;vertical-align:-1px}' +
    '#vl_pres svg{width:100%;height:auto;display:block}' +
    '#vl_pres details{margin-top:6px}#vl_pres summary{cursor:pointer;color:#bbb;font-size:13px}' +
    '#vl_pres a{color:#7fc8ff;text-decoration:none}' +
    '#vl_panel .sm{display:none}#vl_panel:not(.wide) .lg{display:none}#vl_panel:not(.wide) .sm{display:inline}' +
    '#vl_panel textarea{width:100%;box-sizing:border-box;background:#222;color:#fff;border:1px solid #444;border-radius:8px;padding:8px;font-size:16px}' +
    '#vl_panel .grid{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:10px 0}' +
    '#vl_panel label.ck{background:#1f1f24;border-radius:8px;padding:8px;display:flex;gap:6px;align-items:center;font-size:14px}' +
    '#vl_panel input[type=checkbox]{width:18px;height:18px;accent-color:#ff7a1a}' +
    '#vl_test{width:100%;padding:10px;border:0;border-radius:8px;background:#333;color:#fff;margin-top:10px;cursor:pointer;font-size:14px}' +
    '#vl_hint{font-size:12px;color:#999;margin-top:8px}' +
    '#vl_panel input.vlcol{width:40px;height:26px;padding:0;border:1px solid #444;border-radius:6px;background:#111;cursor:pointer;vertical-align:middle}' +
    '#vl_drv{display:flex;flex-direction:column;gap:5px;max-height:38vh;overflow:auto}' +
    '#vl_drv .d{background:#1f1f24;border-radius:8px;padding:7px 8px}' +
    '.vl-fv{background:none;border:0;color:#666;font-size:17px;line-height:1;cursor:pointer;padding:0 2px}.vl-fv.on{color:#ff7a1a}' +
    '.vl-favs{display:flex;gap:5px;flex-wrap:wrap;align-items:center;margin:0 0 8px;font-size:12px;color:#aaa}.vl-favs button{background:#26220f;color:#e8d48a;border:1px solid #5c4d12;border-radius:14px;padding:3px 10px;font-size:13px;cursor:pointer}' +
    '.vl-favs button.on{background:#ff7a1a;color:#000;border-color:#ff7a1a;font-weight:700}.vl-favs button.na{opacity:.55}' +
    '#vl_tab_set .vlver{display:flex;justify-content:space-between;align-items:center;margin:0 0 10px;padding:8px 10px;background:#1b1b20;border:1px solid #2a2a30;border-radius:10px;font-size:13px;color:#bbb}#vl_tab_set .vlver b{color:#ff7a1a;font-size:15px}' +
    '#vl_drv .r1{display:flex;align-items:center;gap:8px}' +
    '#vl_drv .r2{display:none;align-items:center;gap:10px;flex-wrap:wrap;margin:6px 0 0 26px;font-size:13px;color:#ccc}' +
    '#vl_drv .d.on .r2{display:flex}' +
    '#vl_drv .r2 label{display:flex;align-items:center;gap:4px;cursor:pointer}' +
    '#vl_drv .r2 input[type=checkbox]{width:16px;height:16px}' +
    '#vl_drv .r2 select{background:#111;color:#fff;border:1px solid #444;border-radius:6px;padding:3px 4px;font-size:14px}' +
    '#vl_drv .r2 select:disabled{opacity:.4}' +
    '#vl_team{display:none;background:#17171b;border:1px solid #333;border-radius:10px;padding:10px 12px;margin:12px 0;font-size:16px;color:#eee}' +
    '#vl_team .tmh .now{color:#3ddc84}#vl_team .tmh{font-size:18px;color:#ffc72c;font-weight:700;margin-bottom:6px}#vl_team .tmh small{color:#bbb;font-size:15px;font-weight:400;margin-left:6px}' +
    '#vl_team .tmw{display:flex;flex-wrap:wrap;gap:6px 28px;align-items:flex-start}#vl_team details{margin:0}#vl_team summary{cursor:pointer;color:#ccc;margin:4px 0;font-size:15px}' +
    '#vl_team table.tmt{border-collapse:collapse;width:auto;background:none}#vl_team .tmt th,#vl_team .tmt td{padding:6px 10px;text-align:right;white-space:nowrap;color:#eee;background:none;font-size:16px;border:0;border-top:1px solid #2a2a30}' +
    '#vl_team .tmt th{color:#aaa;font-weight:400;font-size:14px;border-top:0}#vl_team .tmt .l{text-align:left}#vl_team .tmt .now{color:#3ddc84}#vl_team .tmt .pos{color:#ffc72c;font-weight:800;font-size:18px}' +
    '#vl_team .tmt .tot{font-weight:800;font-size:20px}#vl_team .tmt .tot2{font-weight:800;font-size:17px}#vl_team .tmb{height:8px;border-radius:4px;margin-top:3px}' +
    '#vl_team .rs{display:none;color:#aaa;font-size:14px;margin-top:2px}#vl_team .tmn{color:#aaa;font-size:14px;margin-top:6px;line-height:1.6}' +
    '#vl_team .tme{width:52px;background:#111;color:#fff;border:1px solid #555;border-radius:6px;padding:2px 4px;font-size:15px;text-align:right}' +
    '#vl_team .tmt .tw{color:#ffc72c;font-weight:800}#vl_team .tmt tr.tsr{cursor:pointer}#vl_team .tmt tr.tsr.on td:first-child{color:#ffb070;font-weight:700}#vl_team .tmt .tsd{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:5px;vertical-align:-1px}#vl_team .tmw{overflow-x:auto}' +
    '#vl_team .tmx{background:#3a1d1d;color:#ff8a8a;border:0;border-radius:6px;padding:0 6px;font-size:13px;cursor:pointer}#vl_team .tmlink{background:none;border:0;color:#ddd;text-decoration:underline;font-size:14px;cursor:pointer;padding:0}' +
    '@media(max-width:500px){#vl_team .rc{display:none}#vl_team .tmwc{display:none}#vl_team .tmt tr.tsr td:first-child{white-space:normal;word-break:keep-all}#vl_team .rs{display:block}#vl_team .tmt th,#vl_team .tmt td{padding:6px 7px}}' +
    '.tmd{display:inline-block;width:11px;height:11px;border-radius:50%;margin-right:6px;vertical-align:1px;flex:none}' +
    '#vl_rb td.c-nm .tmdb{width:13px;height:13px;box-shadow:0 0 0 2px #0008;cursor:pointer}' +
    '#vl_teamset .tmrow{display:flex;align-items:center;gap:8px;margin:6px 0}#vl_teamset .tmrow input[type=text]{background:#111;color:#fff;border:1px solid #444;border-radius:6px;padding:5px 8px;font-size:16px;width:130px}' +
    '#vl_teamset input[type=color]{width:34px;height:30px;border:0;background:none;padding:0;cursor:pointer}' +
    '#vl_teamset .tmdr{display:flex;align-items:center;justify-content:space-between;gap:8px;background:#1f1f24;border-radius:8px;padding:6px 8px;margin:5px 0;flex-wrap:wrap}' +
    '#vl_teamset #vl_tmq{flex:1;min-width:180px;background:#111;color:#fff;border:1px solid #444;border-radius:8px;padding:7px 10px;font-size:16px}' +
    '#vl_teamset .tmst{color:#aaa;font-size:14px;margin-bottom:4px}#vl_teamset .tmun{font-size:15px;white-space:nowrap}#vl_teamset .tmgh{color:#ffc72c;font-size:15px;margin:10px 0 2px}#vl_teamset .tmgh small{color:#999;font-size:13px}' +
    '#vl_teamset .tmcls{color:#999;margin-left:6px;font-size:13px}#vl_teamset .tmnow{color:#3ddc84;margin-left:6px;font-size:13px;white-space:nowrap}' +
    '#vl_teamset .tmdn{display:flex;align-items:center;flex-wrap:wrap;font-size:15px}#vl_teamset .tmchips{display:flex;gap:5px;flex-wrap:wrap}' +
    '#vl_teamset .tmchip{border:1px solid #555;background:#222;color:#ddd;border-radius:14px;padding:3px 10px;font-size:15px;white-space:nowrap;cursor:pointer}#vl_teamset .tmchip.on{color:#111;font-weight:700}#vl_teamset .tmchip.on.none{background:#888}' +
    '#vl_teamset .tmpts{display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin:6px 0}#vl_teamset .pt{display:inline-flex;align-items:center;gap:4px;background:#111;border:1px solid #444;border-radius:6px;padding:2px 7px;font-size:15px}' +
    '#vl_teamset .tmpt{width:44px;background:#000;color:#fff;border:1px solid #555;border-radius:4px;padding:1px 3px;font-size:15px}#vl_teamset select{max-width:100%;background:#111;color:#fff;border:1px solid #444;border-radius:6px;padding:4px;font-size:15px}' +
    '#vl_upd .vl-dlb{display:inline-block;text-decoration:none;background:#ffc72c;color:#111;font-weight:800;border-radius:10px;padding:10px 14px;font-size:16px;margin:6px 0}' +
    '#vl_upd .vl-dlb2{display:inline-block;text-decoration:none;background:#333;color:#ffc72c;border:0;border-radius:8px;padding:8px 12px;font-size:15px;margin-top:8px;cursor:pointer}' +
    '#vl_upd .vl-dlg{background:#1d1d24;border:1px solid #444;border-radius:10px;padding:9px 11px;margin-top:8px;font-size:15px;line-height:1.6;color:#eee}#vl_upd .vl-dls{margin:6px 0 4px;padding-left:22px}' +
    '#vl_mstrip{display:none;background:#17171b;border:1px solid #333;border-radius:10px;padding:7px 10px;margin:6px 0;font-size:15px;color:#eee;cursor:pointer}#vl_mstrip .mlink{color:#aaa;font-size:14px;white-space:nowrap}' +
    '#vl_rb tr.vl-bline td{border-bottom:2px solid #3ddc84 !important}#vl_rb .vl-bmp{color:#3ddc84;font-weight:800;margin-right:4px}' +
    '#vl_main{padding:4px 2px;font-size:16px;color:#eee}#vl_main .mchips{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}#vl_main .mchip{border:1px solid #555;background:#1b1b20;border-radius:14px;padding:4px 11px;font-size:14px;color:#ddd;cursor:pointer}#vl_main .mchip.on{background:#4dabf7;color:#111;border-color:#4dabf7;font-weight:700}' +
    '#vl_main .mnote{color:#aaa;font-size:14px;line-height:1.55;margin:4px 0}#vl_main .mnote b{color:#ddd}#vl_main .mnote a{color:#8ec5ff}' +
    '#vl_main .mcard{background:#17171b;border:1px solid #333;border-radius:10px;padding:8px 10px;margin:8px 0}#vl_main .mcard.live{border-color:#3ddc84}' +
    '#vl_main .mt{display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap;font-weight:800;font-size:17px}#vl_main .mt small{color:#aaa;font-weight:400;font-size:14px}' +
    '#vl_main table.mt2{border-collapse:collapse;width:100%;background:none}#vl_main .mt2 td,#vl_main .mt2 th{padding:5px 6px;border:0;border-top:1px solid #26262c;font-size:15px;white-space:nowrap;color:#eee;background:none;text-align:left}' +
    '#vl_main .mt2 th{color:#aaa;font-weight:400;font-size:14px;border-top:0}#vl_main .mt2 .r{text-align:right}#vl_main .mt2 .g{color:#888;width:24px}#vl_main .mt2 tr.me td{background:#2a2033}' +
    '#vl_main .mt2 tr.emp td{color:#ff8de8;font-style:italic}#vl_main .mt2 tr.bl td{border-top:2px solid #3ddc84}#vl_main .bu{color:#3ddc84;font-weight:700}#vl_main .og{color:#ffa94d}#vl_main .ok{color:#3ddc84}#vl_main .pk{color:#ff8de8}' +
    '#vl_main .mt2 td.x{text-decoration:line-through;color:#777}#vl_main .mt2 td.big{font-size:19px;font-weight:800}' +
    '#vl_main .mgoal{background:#16261a;border:1px solid #2f6b3d;border-radius:10px;padding:8px 10px;margin-top:8px;font-size:15px;line-height:1.6}#vl_main .mgoal small{color:#aaa}' +
    '#vl_tk{padding:4px 2px;font-size:16px;color:#eee}#vl_tk .tktop{background:#141418;border:1px solid #2a2a30;border-radius:10px;padding:8px 10px;margin-bottom:8px;display:flex;flex-wrap:wrap;gap:6px 8px;align-items:center}' +
    '#vl_tk .tktop .pb2{margin-left:auto}#vl_tk .tkfrom{width:100%;color:#999;font-size:14px}' +
    '#vl_tk #vl_tkq{width:100%;box-sizing:border-box;background:#111;border:1px solid #555;border-radius:10px;padding:9px 12px;font-size:17px;color:#fff}' +
    '#vl_tk .tkf{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}#vl_tk .tkc{border:1px solid #555;background:#1b1b20;border-radius:14px;padding:4px 11px;font-size:14px;color:#ddd;cursor:pointer}#vl_tk .tkc.on{background:#4dabf7;color:#111;border-color:#4dabf7;font-weight:700}' +
    '#vl_tk .tkgh{color:#ffc72c;font-size:15px;margin:10px 0 4px}#vl_tk .tkgh small{color:#999;font-size:13px}' +
    '#vl_tk .tkr{display:flex;gap:10px;align-items:center;padding:8px 6px;border-top:1px solid #26262c;cursor:pointer}#vl_tk .tkr:hover{background:#1b1b22}#vl_tk .tkr.cur{background:#1d2a1f}' +
    '#vl_tk .tki{width:30px;text-align:center;font-size:18px;flex:none}#vl_tk .tki small{display:block;font-size:11px}#vl_tk .tkn{flex:1;min-width:0}#vl_tk .tks{color:#888;font-size:13px}' +
    '#vl_tk .tke{color:#bbb;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#vl_tk .tkt{color:#999;font-size:13px;text-align:right;white-space:nowrap}' +
    '#vl_tk .tkst{background:none;border:0;color:#666;font-size:22px;line-height:1;cursor:pointer;padding:0}#vl_tk .tkst.on{color:#ffc72c}#vl_tk .tkhl{background:#5a4a00;color:#fff;border-radius:3px}' +
    '#vl_tk .tknote{color:#999;font-size:14px;margin-top:10px;line-height:1.6}#vl_tk .tkman{white-space:nowrap}#vl_tk #vl_tkman{width:130px;background:#111;color:#fff;border:1px solid #444;border-radius:6px;padding:4px 8px;font-size:15px}' +
    '#vl_panel.tmode #vl_head .tab:not([data-tab=trk]),#vl_panel.tmode #vl_go,#vl_panel.tmode #vl_zm{display:none!important}' +
    '#vl_vlog{display:none;background:#16161a;border:1px solid #333;border-radius:8px;padding:8px 10px;font-size:15px;line-height:1.6;margin-top:8px;color:#ddd}' +
    '#vl_drv .vl-auto{color:#ff8de8;font-size:13px;white-space:nowrap}' +
    '#vl_drv .vl-rm{margin:6px 0 0 26px;font-size:14px;color:#aaa;display:flex;flex-wrap:wrap;gap:6px;align-items:center}' +
    '#vl_drv .vl-rm>*{white-space:nowrap}#vl_drv .d.on .vl-rm{display:none!important}' +
    '#vl_drv .vl-rmt{background:#2a2033;border:1px solid #6a4a80;color:#e6c8ff;border-radius:10px;padding:0 9px}' +
    '#vl_drv .d.on{background:#2a2614;outline:1px solid #ff7a1a}' +
    '#vl_drv .d.off .nm{color:#777}' +
    '#vl_drv .nm{flex:1;min-width:0;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '#vl_drv .nm small{color:#999;margin-right:4px}' +
    '#vl_drv input.al{width:96px;flex:none;background:#111;color:#fff;border:1px solid #444;border-radius:6px;padding:6px;font-size:16px}' +
    '#vl_drv .empty{color:#999;font-size:13px;padding:6px 2px}' +
    '#vl_panel .sub{font-size:13px;color:#bbb;margin:2px 0 6px;display:flex;justify-content:space-between}' +
    '#vl_panel .gap{background:#1f1f24;border-radius:8px;padding:8px;margin-bottom:6px;font-size:14px}' +
    '#vl_panel .gap label{display:block;line-height:1.7}#vl_panel .gap label>input[type=checkbox]{vertical-align:-3px;margin:0 7px 0 0}#vl_panel .gap label input:not([type=checkbox]),#vl_panel .gap label select{vertical-align:middle;margin:0 3px}' +
    '#vl_panel .gap .lim{margin:6px 0 0 24px;font-size:13px;color:#bbb;display:flex;align-items:center;gap:4px 6px;flex-wrap:wrap}#vl_panel .gap .lim label{line-height:1.5}' +
    '#vl_panel .gap select{background:#111;color:#fff;border:1px solid #444;border-radius:6px;padding:4px;font-size:15px}' +
    '#vl_panel details{margin-top:8px;font-size:13px;color:#bbb}#vl_panel summary{cursor:pointer}' +
    '@media (max-width:600px){#vl_root{left:8px;right:auto;width:calc(100vw - 16px)}#vl_panel{width:auto;height:min(78vh,760px);height:min(78svh,760px)}}' +
    /* full-screen mode: the panel fills exactly the visible area (sized from visualViewport in JS) */
    '#vl_root.full{right:auto;bottom:auto}' +
    '#vl_root.full #vl_panel{width:100%;height:100%;margin:0;border-radius:0;border:0;box-shadow:none}' +
    '#vl_root.full #vl_fab{display:none}#vl_root.full #vl_body{overscroll-behavior:contain;-webkit-overflow-scrolling:touch}' +
    '#vl_root.full #vl_head{padding-top:max(6px,env(safe-area-inset-top))}#vl_root.full #vl_body{padding-bottom:max(14px,env(safe-area-inset-bottom))}' +
    'html.vl-lock,html.vl-lock body{overflow:hidden!important;overscroll-behavior:none!important}' +
    '@media (max-width:430px){#vl_head .tab{padding:11px 6px 8px;font-size:14px;letter-spacing:-.3px}#vl_go{padding:7px 9px}#vl_fs{padding:0 3px}#vl_min{padding:6px 2px 6px 6px}}' +
    '#vl_net{display:inline-flex;align-items:center;padding:0 4px 0 8px}#vl_net svg{width:22px;height:22px}' +
    '#vl_fs{background:none;border:0;color:#bbb;font-size:18px;cursor:pointer;padding:0 6px;line-height:1}';

  /* ---------- LAP X (v3.0.0): wide screens (PC, iPad landscape) = side menu + Live Race in two columns ---------- */
  css.textContent +=
    '#vl_brand,#vl_lxsp,#vl_lxft,#vl_head .vl-lxn{display:none}#vl_lxR,#vl_lxL{display:contents}#vl_lxl,#vl_lxg,#vl_lxm{display:none}' +
    '#vl_tms{display:none;flex-wrap:wrap;align-items:center;gap:4px 16px;padding:7px 12px;background:#10162a;border:1px solid #232b40;border-radius:8px;margin:8px 0 2px;font-size:14px;color:#dfe4ee}' +
    '#vl_tms .tsh{color:#fff;font-size:14px}#vl_tms .tsi{white-space:nowrap}#vl_tms .tsi i{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:6px;vertical-align:-1px}' +
    '#vl_tms .tsi b{font-size:16px;color:#fff;margin-left:3px}#vl_tms .tsi em{font-style:normal;color:#7dffa8;margin-left:4px;font-size:13px}#vl_tms .tsi.mine{color:#ffb070;font-weight:700}#vl_tms small{margin-left:auto;color:#b8c0d0;font-size:12px}#vl_tms .tsl{color:#b8c0d0;font-size:13px;white-space:nowrap}#vl_tms small.tlv{color:#3ddc84;font-size:13px}#vl_tms small.tfn{color:#ffc72c;font-size:13px}' +
    '#vl_big .bc-tq{background:#ffd400;color:#111;font-weight:900;border-radius:6px;padding:1px 7px;font-size:14px;flex:none;align-self:center}' +
    'table.vl-lt{border-collapse:collapse;font-variant-numeric:tabular-nums}table.vl-lt th{color:#999;font-size:12px;font-weight:600;text-align:right;white-space:nowrap}table.vl-lt td{text-align:right;white-space:nowrap}table.vl-lt td.lt-d{font-weight:600}table.vl-lt td.lt-p{color:#ffd27a;font-weight:700}' +
    '#vl_root.vl-lx #vl_panel{display:grid;grid-template-columns:212px minmax(0,1fr);grid-template-rows:auto auto minmax(0,1fr);background:#0b0f1a}' +
    '#vl_root.vl-lx #vl_head{grid-row:1/-1;grid-column:1;flex-direction:column;align-items:stretch;gap:4px;padding:14px 12px;border-bottom:0;border-right:1px solid #232b40;background:#0f1424;overflow-y:auto;overflow-x:hidden;min-height:0}' +
    '#vl_root.vl-lx #vl_unl{grid-column:2;grid-row:1}#vl_root.vl-lx #vl_warn{grid-column:2;grid-row:2}#vl_root.vl-lx #vl_body{grid-column:2;grid-row:3;padding:14px 18px 18px}' +
    '#vl_root.vl-lx #vl_brand{display:flex;align-items:center;gap:10px;padding:0 4px 14px;order:0}#vl_brand img{width:44px;height:44px;border-radius:11px;flex:none}' +
    '#vl_brand b{display:block;font-size:24px;font-weight:900;font-style:italic;letter-spacing:1px;color:#fff;line-height:1}#vl_brand b i{color:#ff7a1a}#vl_brand small{display:block;font-size:11px;color:#b8c0d0;font-weight:500;margin-top:4px;white-space:nowrap}' +
    '#vl_root.vl-lx #vl_head .tab{display:flex;align-items:center;gap:10px;text-align:left;padding:12px !important;border:0 !important;border-radius:10px;font-size:16px !important;color:#d8deea;order:1;margin:0 !important;letter-spacing:0 !important}' +
    '#vl_root.vl-lx #vl_head .tab.on{background:linear-gradient(90deg,rgba(255,122,26,.25),rgba(255,122,26,.05));color:#fff;box-shadow:inset 3px 0 0 #ff7a1a}' +
    '#vl_root.vl-lx #vl_head .tab .vl-tn,#vl_root.vl-lx #vl_head .tab .vl-tl{display:none !important}#vl_root.vl-lx #vl_head .tab .vl-lxn{display:inline}' +
    '#vl_root.vl-lx #vl_lxsp{display:block;flex:1;min-height:10px;order:2}#vl_root.vl-lx #vl_head .tab.vl-tkb{order:3}#vl_root.vl-lx #vl_head .tab[data-tab=set]{order:4}' +
    '#vl_root.vl-lx #vl_go{order:5;margin:8px 0 0;align-self:stretch}#vl_root.vl-lx #vl_zm{order:6;align-self:flex-start;margin-top:6px}#vl_root.vl-lx #vl_net{order:7}#vl_root.vl-lx #vl_fs{order:7;align-self:flex-start;margin-top:4px}' +
    '#vl_root.vl-lx #vl_head .vl-tsep,#vl_root.vl-lx #vl_min,#vl_root.vl-lx #vl_bigb{display:none !important}' +
    '#vl_root.vl-lx #vl_lxft{display:block;order:8;border-top:1px solid #232b40;padding:10px 4px 0;margin-top:8px;font-size:13px;color:#c9d0dd;line-height:1.7;white-space:normal}#vl_lxft b{color:#fff}#vl_lxft .v{font-size:11px;color:#9aa4b8;margin-top:4px}' +
    '#vl_root.vl-lx #vl_rb{display:grid;grid-template-columns:minmax(0,1fr) 440px;column-gap:16px;align-items:start;grid-auto-flow:row dense}' +
    '#vl_root.vl-lx #vl_rb>*{grid-column:1/-1;min-width:0}' +
    '#vl_root.vl-lx #vl_lxL{display:flex;flex-direction:column;gap:14px;grid-column:1;margin-top:10px}#vl_root.vl-lx #vl_lxR{display:flex;flex-direction:column;gap:12px;grid-column:2;margin-top:10px}' +
    '#vl_root.vl-lx #vl_rb.vl-nosel #vl_lxR{display:none}#vl_root.vl-lx #vl_rb.vl-nosel #vl_lxL{grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:14px;align-items:start}' +
    '#vl_root.vl-lx #vl_rb.vl-nosel #vl_lxL>*{grid-column:1/-1;min-width:0}#vl_root.vl-lx #vl_rb.vl-nosel #vl_lxL>#vl_lxg{grid-column:1}#vl_root.vl-lx #vl_rb.vl-nosel #vl_lxL>#vl_qual,#vl_root.vl-lx #vl_rb.vl-nosel #vl_lxL>#vl_lxm{grid-column:2}#vl_root.vl-lx #vl_rb.vl-nosel:not(.vl-hasq) #vl_lxL>#vl_lxg{grid-column:1/-1}#vl_root.vl-lx #vl_rb.vl-nosel #vl_lxm{display:block}#vl_root.vl-lx #vl_qual:empty,#vl_root.vl-lx #vl_rb.vl-nosel #vl_lxm:empty{display:none}' +
    '#vl_root.vl-lx #vl_rb.vl-lxsel #vl_qual,#vl_root.vl-lx #vl_rb.vl-lxsel #vl_lxm{display:none}#vl_root.vl-lx #vl_qual .vl-qbox{margin:0 !important;max-width:none !important;width:auto !important}' +
    '#vl_root.vl-lx #vl_lxg{display:flex;gap:14px;align-items:stretch}#vl_root.vl-lx #vl_lxl{display:block}' +
    '#vl_root.vl-lx #vl_rb .lgd,#vl_root.vl-lx #vl_gbar,#vl_root.vl-lx #vl_gsel,#vl_root.vl-lx #vl_glg,#vl_root.vl-lx #vl_glaps,#vl_root.vl-lx #vl_graphs{display:none !important}' +
    '#vl_root.vl-lx #vl_rb .c-sel,#vl_root.vl-lx #vl_rb .c-el,#vl_root.vl-lx #vl_rb .c-l .ps{display:none !important}#vl_root.vl-lx #vl_rb .tw{width:auto;max-width:none}#vl_root.vl-lx #vl_rb .tw table{width:100%}#vl_root.vl-lx #vl_rbb td.c-nm{cursor:pointer}#vl_root.vl-lx #vl_rbb tr:hover td.c-nm{text-decoration:underline}' +
    '#vl_root.vl-lx #vl_rb.vl-lxsel #vl_big{display:grid;grid-template-columns:minmax(0,1fr);padding:0;gap:10px}#vl_root.vl-lx #vl_big .vl-bc{max-width:none}' +
    '#vl_root.vl-lx #vl_rb.vl-lxsel.vl-lxst #vl_lxL{display:contents}#vl_root.vl-lx #vl_rb.vl-lxsel.vl-lxst #vl_lxL>.tw{grid-column:1/-1;order:1;margin-top:10px}#vl_root.vl-lx #vl_rb.vl-lxsel.vl-lxst #vl_lxR{order:2;margin-top:12px}#vl_root.vl-lx #vl_rb.vl-lxsel.vl-lxst #vl_lxL>#vl_lxg{grid-column:1;order:3;flex-direction:column;margin-top:12px}' +
    '.vl-lxc{background:#141a2a;border:1px solid #232b40;border-radius:12px;padding:10px 12px;min-width:0;flex:1 1 0;box-sizing:border-box}' +
    '.vl-lxc h5{margin:0 0 6px;font-size:15px;color:#fff;display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline}.vl-lxc h5 small{margin-left:auto;font-size:12px;color:#b8c0d0;font-weight:500}' +
    '.vl-lxc svg{width:100%;height:auto;display:block}.vl-lxlg{display:flex;flex-wrap:wrap;gap:2px 12px;font-size:12px;color:#dfe4ee;margin:0 0 4px}.vl-lxlg i{display:inline-block;width:14px;height:3px;vertical-align:middle;margin-right:4px}' +
    '#vl_root .vl-lxc table.vl-lt{width:100% !important;background:none}#vl_root .vl-lxc table.vl-lt td{height:auto !important}.vl-lxc table.vl-lt th{padding:4px 8px;border-bottom:1px solid #2a3248}.vl-lxc table.vl-lt td{padding:5px 8px;border-bottom:1px solid #1c2336;font-size:15px}.vl-lxc table.vl-lt th:first-child,.vl-lxc table.vl-lt td:first-child{text-align:left}' +
    '.vl-lxc .vl-ls{margin:0 0 8px}';

  css.textContent +=
    '#vl_big .bc-pj{margin-top:8px;padding-top:6px;border-top:1px solid #2a2a30;font-size:15px;color:#ccc}#vl_big .bc-pj b{color:#ffd27a;font-size:22px;margin:0 6px;font-variant-numeric:tabular-nums}#vl_big .bc-pj small{color:#999;font-size:12px}' +
    '#vl_root.vl-lx #vl_rb{grid-template-columns:minmax(0,2fr) minmax(0,1fr)}' +
    '#vl_root.vl-lx #vl_hdr{background:#0d1222 !important;color:#fff !important;border:1px solid #232b40;border-radius:10px;padding:10px 16px;align-items:center}' +
    '#vl_root.vl-lx #vl_cls{font-size:22px;text-transform:none;letter-spacing:0;display:flex;align-items:center;gap:10px}#vl_root.vl-lx #vl_cls:before{content:"";width:12px;height:12px;border-radius:50%;background:var(--cc,#01B2F0);flex:none}' +
    '#vl_root.vl-lx #vl_rnd{font-size:14px;opacity:1;color:#dfe4ee;margin-top:2px}' +
    '#vl_root.vl-lx #vl_hdr{justify-content:flex-start !important}#vl_root.vl-lx #vl_hdr .vl-hrem{margin-left:22px;text-align:right;line-height:1.05}#vl_root.vl-lx #vl_elab{margin-left:auto;line-height:1.05}' +
    '#vl_root.vl-lx #vl_hdr .vl-hl{background:none !important;color:#b8c0d0 !important;font-size:12px !important;display:block !important;padding:0 !important;margin:0 0 2px !important;vertical-align:0 !important}' +
    '#vl_root.vl-lx #vl_hdr .clk{font-size:30px !important;font-weight:800;color:#fff}#vl_root.vl-lx #vl_hdr .vl-hrem .clk{color:#ffb070}' +
    '#vl_root.vl-lx #vl_rbb td{font-size:19px !important;padding-top:9px !important;padding-bottom:9px !important}#vl_root.vl-lx #vl_rbh th{font-size:13px !important}' +
    '#vl_root.vl-lx #vl_rbb td small{font-size:.72em !important}#vl_root.vl-lx #vl_rbb td .lt{font-size:.75em}' +
    '#vl_root.vl-lx.vl-lxmd #vl_rbb td{font-size:17px !important;padding-top:7px !important;padding-bottom:7px !important}#vl_root.vl-lx.vl-lxmd #vl_rbb td small{display:none !important}' +
    '#vl_root.vl-lx:not(.vl-lxall) #vl_rb .c-avg,#vl_root.vl-lx:not(.vl-lxall) #vl_rb .c-t3{display:none !important}#vl_root.vl-lx.vl-lxall #vl_rb .c-l .ps{display:table-cell !important}#vl_root.vl-lx.vl-lxall #vl_rb .c-l .ps{display:inline !important}' +
    '#vl_root.vl-lx #vl_lxg .vl-lxc{flex:1 1 0}#vl_root.vl-lx #vl_lxg{gap:12px}' +
    '#vl_root.vl-lx #vl_big .bcol{display:grid;grid-template-columns:minmax(0,1fr);gap:8px}#vl_root.vl-lx #vl_big .bcol>.rv.ah{grid-column:1;grid-row:1}#vl_root.vl-lx #vl_big .bcol>.mine{grid-column:1;grid-row:2}#vl_root.vl-lx #vl_big .bcol>.rv.bh{grid-column:1;grid-row:3}' +
    '#vl_root.vl-lx #vl_big .rv{padding:6px 10px}#vl_root.vl-lx #vl_big .rv .rv-h{flex-wrap:wrap;gap:2px 6px}#vl_root.vl-lx #vl_big .rv .rv-t{font-size:18px}#vl_root.vl-lx #vl_big .rv .rv-g{font-size:20px}#vl_root.vl-lx #vl_big .rv-x{font-size:16px;padding-left:0;margin-left:0;align-items:flex-start}#vl_root.vl-lx #vl_big .rv-x small{font-size:12px}' +
    '#vl_root.vl-lx #vl_big .bc-row{grid-template-columns:1fr 1fr}#vl_root.vl-lx #vl_big .bc-row>div:nth-child(n+3){display:none}#vl_root.vl-lx #vl_big .bc-row.pr{grid-template-columns:1fr 1fr 1fr}#vl_root.vl-lx #vl_big .bc-row.pr>div:nth-child(3){display:block}#vl_big .bc-row.pr{grid-template-columns:1fr 1fr 1fr!important}' +
    '#vl_root.vl-lx.vl-lxmd #vl_big .bc-last{font-size:52px}#vl_root.vl-lx.vl-lxmd .vl-lxc table.vl-lt td{font-size:14px;padding:4px 5px}';

  css.textContent +=
    '#vl_pchip{display:none}#vl_root.vl-lx #vl_pchip{display:inline-block;border-color:#ff7a1a;color:#fff;font-weight:800;font-size:15px;padding:6px 14px;border-radius:999px}' +
    '#vl_root.vl-lx #vl_tab_prac .pr-row{display:inline-flex;margin:0 14px 10px 0;vertical-align:middle}#vl_root.vl-lx #vl_tab_prac .pb{font-size:14px;padding:7px 12px}' +
    '#vl_root.vl-lx #vl_pselbox{display:none !important}#vl_root.vl-lx #vl_tab_prac.vl-popen #vl_pselbox{display:block !important;background:#141a2a;border:1px solid #ff7a1a;border-radius:12px;padding:10px;margin-bottom:12px;max-height:60vh;overflow:auto}' +
    '#vl_root.vl-lx #vl_pclr{display:none}' +
    '#vl_pchipx{display:none}#vl_root.vl-lx #vl_pchipx.on{display:inline-block;border:1px solid #ff7a1a;color:#ffb070;font-weight:800;font-size:15px;border-radius:999px;padding:6px 12px;margin-left:-2px}#vl_root.vl-pit #vl_pchipx{display:none!important}#vl_pdrv .vl-pdx{color:#ffb070;font-weight:700;border-color:#ff7a1a}' +
    '.vl-pall-c{background:#141a2a;border:1px solid #232b40;border-radius:12px;padding:10px 12px;box-sizing:border-box}.vl-pall-c h5{margin:0 0 8px;font-size:16px;color:#fff;display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center}.vl-pall-c h5 small{color:#9aa4b8;font-weight:400;font-size:13px}' +
    '.vl-pall-c .vl-pady{display:inline-flex;flex-wrap:wrap;gap:4px}.vl-pall-c .vl-pady button,.vl-pall-c .vl-pady select{background:#1a2135;border:1px solid #2b3550;color:#cfd6e4;border-radius:8px;padding:3px 8px;font-size:13px;font-family:inherit}.vl-pall-c .vl-pady button.on{background:#ff7a1a;border-color:#ff7a1a;color:#111;font-weight:700}' +
    '.vl-pall-pg{height:4px;background:#1d2540;border-radius:3px;margin:0 0 8px;overflow:hidden}.vl-pall-pg i{display:block;height:100%;background:#7fd4ff}' +
    '#vl_root table.vl-pall{border-collapse:collapse;width:100%}#vl_root table.vl-pall th{color:#aab3c5;font-size:13px;font-weight:600;text-align:right;white-space:nowrap;padding:6px 8px;border-bottom:1px solid #2a3248;cursor:pointer;user-select:none;-webkit-user-select:none}#vl_root table.vl-pall th.vl-pl,#vl_root table.vl-pall td.vl-pl{text-align:left}#vl_root table.vl-pall th.on{color:#ff9a4a}' +
    '#vl_root table.vl-pall td{text-align:right;white-space:nowrap;padding:7px 8px;border-bottom:1px solid #1c2336;font-size:15px;color:#e8ecf4;font-variant-numeric:tabular-nums;height:auto}#vl_root table.vl-pall td.vl-prk{color:#9aa4b8;width:1%;text-align:center}#vl_root table.vl-pall td.vl-pnm b{color:#fff}#vl_root table.vl-pall .vl-pcr{color:#9aa4b8;font-size:13px}#vl_root table.vl-pall td.vl-psc{color:#ffb070}' +
    '#vl_root table.vl-pall .vl-p1{color:#d27cff;font-weight:800}#vl_root table.vl-pall td.vl-ppj{color:#7fd4ff}#vl_root table.vl-pall td.vl-ppj.vl-p1{color:#d27cff}#vl_root table.vl-pall .vl-pw{color:#6c7690}#vl_root table.vl-pall tr[data-pan]{cursor:pointer}#vl_root table.vl-pall tr[data-pan]:hover td{background:#1a2135}#vl_root table.vl-pall .vl-pst{color:#ffd166}.vl-pall-c .vl-pnote{color:#9aa4b8;font-size:12px;margin-top:8px}' +
    '#vl_root.vl-pit .vl-pall-c{padding:8px 6px}#vl_root.vl-pit table.vl-pall th:first-child,#vl_root.vl-pit table.vl-pall td:first-child{padding-left:2px}#vl_root.vl-pit table.vl-pall th:last-child,#vl_root.vl-pit table.vl-pall td:last-child{padding-right:2px}#vl_root.vl-pit table.vl-pall th{padding:6px 4px;font-size:12px}#vl_root.vl-pit table.vl-pall td{padding:7px 4px;font-size:14px}#vl_root.vl-pit table.vl-pall td.vl-pnm{white-space:normal;word-break:keep-all;overflow-wrap:normal}#vl_root.vl-pit table.vl-pall td.vl-pnm b{display:block}#vl_root.vl-pit table.vl-pall td.vl-pl{text-align:left}#vl_root.vl-pit table.vl-pall td.vl-prk{padding:7px 2px}#vl_root.vl-pit table.vl-pall .vl-pcr{display:block;font-size:12px}' +
    '.vl-plx{display:grid;grid-template-columns:240px minmax(0,1fr) 320px;gap:14px;align-items:start}#vl_root.vl-lxmd .vl-plx{grid-template-columns:190px minmax(0,1fr) 250px}.px-sw{overflow-x:auto}#vl_root.vl-lxmd .px-kp{grid-template-columns:repeat(2,minmax(0,1fr))}' +
    '.vl-plx .px-mid,.vl-plx .px-right{display:flex;flex-direction:column;gap:12px;min-width:0}.vl-pnone{color:#bbb;font-size:15px;padding:16px 4px}' +
    '.px-day{display:flex;justify-content:space-between;gap:6px;padding:9px 10px;border-radius:10px;font-size:15px;border:1px solid transparent;cursor:pointer;margin-bottom:2px}.px-day:hover{background:#1a2135}.px-day.on{border-color:#ff7a1a;background:#1d1a17}' +
    '.px-day b{display:block;color:#fff;font-size:15px}.px-day small{color:#b8c0d0;font-size:13px}.px-day .r{text-align:right;color:#dfe4ee;font-size:14px}.px-day .r b{font-variant-numeric:tabular-nums}' +
    '.px-kp{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.px-kp>div{background:#141a2a;border:1px solid #232b40;border-radius:12px;padding:10px 14px;min-width:0}' +
    '.px-kp small{display:block;font-size:13px;color:#b8c0d0}.px-kp b{display:block;font-size:28px;font-variant-numeric:tabular-nums;color:#fff;line-height:1.25}.px-kp em{display:block;font-style:normal;font-size:13px;color:#b8c0d0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.px-kp em.up{color:#3ddc84}.px-kp em.dn{color:#ff8a8a}' +
    '#vl_root.vl-lxmd .px-kp b{font-size:22px}' +
    '.px-st tr[data-psid]{cursor:pointer}.px-st tr[data-psid]:hover td{background:#1a2135}.px-st tr.on td{background:#1d1a17}.px-st tr.on td:first-child{box-shadow:inset 3px 0 0 #ff7a1a}#vl_root .vl-lxc table.px-st td{font-size:16px}#vl_root.vl-lxmd .vl-lxc table.px-st td{font-size:14px;padding:5px 4px}';

  css.textContent +=
    '#vl_brand b em{display:none}#vl_pittk,#vl_pitbar{display:none}' +
    '.vl-res{display:grid;grid-template-columns:280px minmax(0,1fr);gap:14px;align-items:start}#vl_root.vl-lxmd .vl-res{grid-template-columns:230px minmax(0,1fr)}' +
    '.rs-l input{width:100%;box-sizing:border-box;background:#0f1424;border:1px solid #2b3550;border-radius:8px;color:#fff;padding:8px 10px;font-size:15px;margin:2px 0 8px}' +
    '.rs-e{padding:9px 10px;border-radius:10px;border:1px solid transparent;cursor:pointer;margin-bottom:2px;line-height:1.45}.rs-e:hover{background:#1a2135}.rs-e.on{border-color:#ff7a1a;background:#1d1a17}' +
    '.rs-e b{display:block;color:#fff;font-size:15px}.rs-e span{display:block;color:#b8c0d0;font-size:13px}.rs-e em{display:block;font-style:normal;color:#ffb070;font-size:13px}.rs-e em.no{color:#8a93a6}' +
    '.rs-r{display:flex;flex-direction:column;gap:12px;min-width:0}.rs-h{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap}.rs-h b{font-size:22px;color:#fff}.rs-h span{color:#b8c0d0}.rs-h a{margin-left:auto;color:#8ab4ff;font-size:13px}' +
    '.rs-chips{display:flex;gap:6px;flex-wrap:wrap}.rs-c{background:#1a2135;border:1px solid #2b3550;color:#dfe4ee;border-radius:999px;padding:5px 12px;font-size:14px;cursor:pointer}.rs-c.on{background:#ff7a1a;border-color:#ff7a1a;color:#111;font-weight:800}' +
    '.rs-me{background:linear-gradient(135deg,#1f1710,#141a2a 60%);border:1px solid #ff7a1a;border-radius:12px;padding:12px 14px;font-size:15px}.rs-me.no{border-color:#2b3550;background:#141a2a;color:#cfd5e0}.rs-me>b{font-size:18px}' +
    '.rs-flow{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}.rs-flow span{background:#0f1424;border:1px solid #2b3550;border-radius:10px;padding:5px 12px;text-align:center;font-size:20px;font-weight:800}.rs-flow span small{display:block;font-size:12px;color:#b8c0d0;font-weight:500}.rs-flow span.fin{color:#ffb070}' +
    '.rs-tabs{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:12px;align-items:start}#vl_root.vl-lxmd .rs-tabs,#vl_root:not(.vl-lx) .rs-tabs{grid-template-columns:minmax(0,1fr)}' +
    '#vl_root .vl-lxc table.rs-t td{font-size:15px}#vl_root .vl-lxc table.rs-t td:nth-child(2),#vl_root .vl-lxc table.rs-t th:nth-child(2){text-align:left}table.rs-t tr.me td{color:#ffb070;font-weight:800}table.rs-t tr.me td:first-child{box-shadow:inset 3px 0 0 #ff7a1a}table.rs-t td.x{color:#8a93a6;text-decoration:line-through}' +
    '.vl-un .vl-unh{display:flex;flex-wrap:wrap;gap:8px 22px;align-items:center;margin-bottom:8px}.vl-unp{font-size:15px;color:#fff;line-height:1.75}.vl-unp span{color:#c8cfdc}.vl-unt{font-size:15px;color:#c8cfdc}.vl-unt b{color:#fff}' +
    '.vl-ung{display:inline-block;min-width:30px;text-align:center;font-size:12px;border:1px solid;border-radius:4px;padding:0 3px;line-height:18px;font-weight:400;box-sizing:border-box}.vl-ung.p{border-color:#7cc8ff;color:#7cc8ff}.vl-ung.e{border-color:#c8cfdc;color:#c8cfdc}' +
    '.vl-uns{background:#10162a;border:1px solid #232b40;border-radius:8px;padding:8px 12px;font-size:15px;line-height:1.6;margin-bottom:8px;color:#dfe4ee}.vl-uns b{color:#ffb070}' +
    'table.vl-unt2{border-collapse:collapse}table.vl-unt2 th,table.vl-unt2 td{padding:6px 12px;text-align:right;white-space:nowrap;font-size:16px;border-top:1px solid #232b40;color:#eef1f6;font-variant-numeric:tabular-nums}table.vl-unt2 th{color:#b8c0d0;font-weight:400;font-size:14px;border-top:0}' +
    'table.vl-unt2 .l{text-align:left}table.vl-unt2 .c{text-align:center}table.vl-unt2 td.o{color:#c8cfdc;font-size:15px}table.vl-unt2 tr.me td{color:#ffb070;font-weight:800}table.vl-unt2 tr.me td:first-child{box-shadow:inset 3px 0 0 #ff7a1a}.vl-unb{color:#d27cff;font-weight:800}.vl-une{color:#ffd54a;font-size:12px}' +
    '.vl-un.pit table.vl-unt2{width:100%}.vl-un.pit table.vl-unt2 th,.vl-un.pit table.vl-unt2 td{padding:5px 4px;font-size:15px}.vl-un.pit table.vl-unt2 th{font-size:13px;text-align:right}.vl-un.pit table.vl-unt2 th:nth-child(2),.vl-un.pit table.vl-unt2 td:nth-child(2){text-align:left;white-space:normal}.vl-uno{font-size:13px;color:#c8cfdc;font-weight:400}table.vl-unt2 tr.me .vl-uno{color:#ffb070}.vl-un.pit .vl-unp,.vl-un.pit .vl-uns,.vl-un.pit .vl-unt{font-size:14px}' +
    '.vl-unn{word-break:keep-all}table.vl-unt2.wide{width:100%}.vl-uns .nw{white-space:nowrap}.vl-unf{font-size:13.5px;color:#c8cfdc;margin-top:8px;line-height:1.5}' +
    '#vl_root:not(.vl-lx) .vl-res{grid-template-columns:minmax(0,1fr)}' +
    '.my-who{display:inline-block;border:1px solid #ff7a1a;border-radius:999px;padding:5px 14px;font-weight:800;font-size:16px;margin:2px 0 10px}.my-sec{font-size:14px;color:#b8c0d0;font-weight:700;margin:12px 0 6px}' +
    '.my-now{margin-bottom:8px;font-size:16px;line-height:1.6}.my-now h5 .lv{margin-left:auto;background:#e5243b;color:#fff;font-size:12px;border-radius:6px;padding:0 6px}.my-now b{color:#7dffa8;font-size:20px}.my-now .up{color:#3ddc84}.my-now .dn{color:#ff8a8a}.my-now .tqm{color:#ffd400;font-weight:800}' +
    '.my-q{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline;margin-top:6px}.my-q b{font-size:18px}.my-q .ok{color:#3ddc84}.my-q .no{color:#ff8a8a}.my-q .pk{color:#ff2bd6}' +
    '.rs-e em b{display:inline;font-size:inherit;color:#fff}.rs-e em.cl{color:#ffd8b8}.rs-n{background:#ff7a1a;color:#111;border-radius:6px;padding:1px 7px;font-size:13px;font-weight:800;margin-left:6px}.rs-mc{margin-top:10px;padding:8px 10px;border-radius:10px;border:1px solid #2b3550;background:#0f1424;cursor:pointer}.rs-mc.on{border-color:#ff7a1a;background:#1d1a17;cursor:default}.rs-mn{font-weight:800;color:#fff}.rs-mn small{color:#b8c0d0;font-weight:500;margin-left:6px}.rs-mc .rs-flow{margin-top:6px}.my-el+.my-ec{margin-top:6px;border-top:1px solid #232b40;padding-top:6px}' +
    '.ev-q,.rs-e em .ev-q{color:#7fd4ff}.ev-m,.rs-e em .ev-m{color:#ffb070}.ev-f,.rs-e em .ev-f{color:#ffd54a}.ev-f b,.rs-e em .ev-f b{color:#ffd54a}.rs-e em span{display:inline;font-size:inherit}.rs-e em{color:#dfe4ee}' +
    '.my-live{border-color:#ff7a1a;margin-bottom:8px}.my-lh{display:flex;align-items:flex-start;gap:8px}.my-lh b{font-size:17px;color:#fff;flex:1;min-width:0}.my-lh .lv{flex:none;white-space:nowrap;background:#e5243b;color:#fff;font-size:12px;font-weight:800;border-radius:6px;padding:1px 7px}.my-lsub{color:#b8c0d0;font-size:13px}' +
    '.my-3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:6px}.my-3>div{border-radius:10px;padding:6px 8px;min-width:0;background:#0f1424;border:1px solid #2b3550}.my-3 small{display:block;font-size:12px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.my-3 b{display:block;font-size:20px;color:#fff}.my-3 em{display:block;font-style:normal;font-size:12px;color:#b8c0d0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.my-3 .q{border-color:#24506a}.my-3 .q small{color:#7fd4ff}.my-3 .m{border-color:#6a4424}.my-3 .m small{color:#ffb070}.my-3 .f{border-color:#6a5a24}.my-3 .f small{color:#ffd54a}' +
    '.my-btns{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:10px}.my-btns button{background:#1f273d;border:1px solid #2b3550;color:#eef1f6;border-radius:10px;padding:8px 4px;font-size:14px;font-weight:700;font-family:inherit;cursor:pointer}.my-btns button small{display:block;font-weight:500;color:#b8c0d0;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.my-btns button.hot{border-color:#3ddc84;color:#3ddc84}' +
    '.my-ev{cursor:pointer}.my-back{background:none;border:0;color:#b8c0d0;font-size:15px;padding:4px 0;font-family:inherit;cursor:pointer}.my-dh{display:flex;align-items:flex-start;gap:8px;margin:4px 0 8px}.my-dh b{font-size:18px;color:#fff;flex:1}.my-dh .lv{flex:none;white-space:nowrap;background:#e5243b;color:#fff;font-size:12px;font-weight:800;border-radius:6px;padding:1px 7px}' +
    '.my-cc{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}.my-cc button{background:#141a2a;border:1px solid #2b3550;color:#dfe4ee;border-radius:999px;padding:5px 11px;font-size:14px;font-family:inherit;cursor:pointer}.my-cc button.on{background:#ff7a1a;border-color:#ff7a1a;color:#0b0f1a;font-weight:800}' +
    '.my-tb{margin-bottom:8px}.my-tb .th{display:flex;align-items:center;gap:6px;font-weight:800;font-size:15px;margin-bottom:4px;color:#fff}.my-tg{font-size:11px;font-weight:800;border-radius:5px;padding:1px 6px}.my-tg.q{background:#123447;color:#7fd4ff}.my-tg.m{background:#47301a;color:#ffb070}.my-tg.f{background:#47401a;color:#ffd54a}' +
    '.my-tb table{width:100%;border-collapse:collapse;font-size:14px}.my-tb th{color:#b8c0d0;font-size:12px;text-align:left;font-weight:600;padding:3px 4px}.my-tb td{padding:5px 4px;border-top:1px solid #1f273d;color:#eef1f6}.my-tb tr.me td{color:#ff7a1a;font-weight:800}.my-tb .r{text-align:right;white-space:nowrap}' +
    '#vl_root.vl-pit #vl_hold{margin:0 0 10px;font-size:14px}#vl_root.vl-pit #vl_hold button{margin-left:0}#vl_hold{grid-column:1/-1;display:none;align-items:center;gap:10px;flex-wrap:wrap;background:#1d1a17;border:1px solid #ff7a1a;border-radius:10px;padding:8px 12px;margin-bottom:8px;font-weight:800;color:#ffb070;font-size:15px}#vl_hold small{color:#dfe4ee;font-weight:600;font-size:14px}#vl_hold button{margin-left:auto;background:#1f273d;border:1px solid #2b3550;color:#eef1f6;border-radius:8px;padding:5px 10px;font-size:14px;font-family:inherit;cursor:pointer}' +
    '.bc-held{display:block;font-size:13px;font-weight:700;color:#ffb070;margin-bottom:2px}' +
    '.my-ev{margin-bottom:8px;font-size:15px;line-height:1.55}.my-eh{display:flex;justify-content:space-between;gap:8px}.my-eh b{color:#fff;font-size:16px}.my-eh span{color:#b8c0d0;font-size:13px}.my-ec{color:#b8c0d0;font-size:13px}.my-ev small{color:#b8c0d0}.my-more{width:100%;margin-top:6px}' +
    /* ---- phone: LAP X Pit ---- */
    '#vl_root.vl-pit #vl_brand{display:flex;align-items:center;gap:6px;flex:none;padding:0 2px}#vl_root.vl-pit #vl_brand img{width:28px;height:28px;border-radius:7px}#vl_root.vl-pit #vl_brand small{display:none}' +
    '#vl_root.vl-pit #vl_brand b{font-size:17px;font-weight:900;font-style:italic;color:#fff;white-space:nowrap}#vl_root.vl-pit #vl_brand b i{color:#ff7a1a}#vl_root.vl-pit #vl_brand b em{display:inline-block;font-style:normal;font-size:11px;background:#ff7a1a;color:#111;border-radius:4px;padding:0 4px;margin-left:4px;vertical-align:2px;letter-spacing:0}' +
    '#vl_root.vl-pit #vl_pittk{display:block;flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;background:none;border:1px solid #2b3550;color:#dfe4ee;border-radius:999px;padding:3px 9px;font-size:13px;margin:0 4px;cursor:pointer}' +
    '#vl_root.vl-pit #vl_head .tab,#vl_root.vl-pit #vl_zm,#vl_root.vl-pit #vl_head .vl-tsep,#vl_root.vl-pit #vl_bigb{display:none !important}#vl_root.vl-pit #vl_go{margin-left:auto}' +
    '#vl_root.vl-pit #vl_pitbar{display:flex;flex:none;border-top:1px solid #232b40;background:#0f1424;padding-bottom:env(safe-area-inset-bottom)}' +
    '#vl_pitbar button{flex:1;min-width:0;background:none;border:0;color:#c9d0dd;font:700 13px/1 inherit;font-family:inherit;height:40px;padding:0 2px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:4px;white-space:nowrap}#vl_pitbar button i{display:inline;font-style:normal;font-size:15px;margin:0}#vl_pitbar button.on{color:#ff7a1a;box-shadow:inset 0 2px 0 #ff7a1a}' +
    '#vl_root.vl-pit #vl_rb.vl-lxsel #vl_lxl{display:block;margin-top:10px}#vl_root.vl-pit #vl_rb.vl-lxsel #vl_qual,#vl_root.vl-pit #vl_rb .lgd,#vl_root.vl-pit #vl_gbar,#vl_root.vl-pit #vl_gsel,#vl_root.vl-pit #vl_glg,#vl_root.vl-pit #vl_graphs,#vl_root.vl-pit #vl_glaps{display:none !important}' +
    '#vl_root.vl-pit .vl-lxc table.vl-lt th,#vl_root.vl-pit .vl-lxc table.vl-lt td{padding:5px 4px}#vl_root.vl-pit .vl-lxc table.vl-lt td{font-size:15px}' +
    '#vl_root.vl-pit #vl_rb.vl-nosel .tw:before{content:"👆 이름을 누르면 그 선수를 크게 보고 음성으로 안내해요";display:block;padding:8px 10px;color:#ffb070;font-size:14px;background:#1d1a17;border-radius:8px;margin-bottom:6px}';

  css.textContent +=
    '.vl-lxc svg{max-height:260px}#vl_drvpit,#vl_pitin{display:none}' +
    '#vl_root.vl-pit #vl_drvsec{display:none}#vl_root.vl-pit #vl_drvpit{display:block;background:#1d1a17;border:1px solid #ff7a1a;border-radius:10px;padding:10px 12px;font-size:14px;color:#eee;margin:4px 0 10px}' +
    '#vl_root.vl-pit #vl_pitin{display:block}#vl_root.vl-pit #vl_hdr,#vl_root.vl-pit #vl_rb .tw{display:none !important}' +
    '#vl_pitin .pi-cls{display:flex;align-items:center;gap:8px;font-size:14px;color:#dfe4ee;margin:2px 0 10px}#vl_pitin .pi-cls i{width:10px;height:10px;border-radius:50%;flex:none}#vl_pitin .pi-cls .tm{margin-left:auto;font-size:13px;color:#b8c0d0;white-space:nowrap}#vl_pitin .pi-cls .tm b{font-size:20px;color:#ffb070;font-variant-numeric:tabular-nums}' +
    '#vl_pitin .pi-row{display:flex;gap:8px}#vl_piq{flex:1;min-width:0;background:#141a2a;border:1px solid #2b3550;border-radius:12px;padding:12px;font-size:16px;color:#fff;font-family:inherit}#vl_piq:focus{border-color:#ff7a1a;outline:none}' +
    '#vl_piadd{background:#ff7a1a;color:#111;border:0;border-radius:12px;font-weight:800;font-size:16px;padding:0 16px;font-family:inherit;cursor:pointer;flex:none}' +
    '#vl_pisug{display:none;margin-top:8px;background:#141a2a;border:1px solid #2b3550;border-radius:12px;overflow:hidden}#vl_pisug .pi-s{display:flex;justify-content:space-between;gap:8px;padding:11px 12px;font-size:16px;border-bottom:1px solid #1c2336;cursor:pointer}#vl_pisug .pi-s:last-child{border-bottom:0}' +
    '#vl_pisug{max-height:55vh;overflow:auto;padding:6px;border-color:#ff7a1a}#vl_pisug .dp-sec{color:#ffb070;font-size:12px;font-weight:700;margin:8px 6px 2px}#vl_pisug .dp-r{padding:10px;border-radius:8px;cursor:pointer;font-size:16px;display:flex;gap:6px;align-items:baseline;color:#e8ecf3}#vl_pisug .dp-r.on{background:#1a2135}#vl_pisug .dp-r.me{background:#1d1a17;box-shadow:inset 3px 0 0 #ff7a1a}#vl_pisug .dp-r em{margin-left:auto;font-style:normal;font-size:12px;color:#3ddc84;border:1px solid #2b5a3c;border-radius:6px;padding:0 6px}#vl_pisug .dp-x{color:#ffb0b0}' +
    '#vl_pisug .pi-s b{color:#ffd54a}#vl_pisug .pi-s small{color:#b8c0d0}#vl_pisug .pi-s.on{background:#1d1a17}#vl_pisug .pi-s.no{color:#b8c0d0;font-size:14px;cursor:default}' +
    '#vl_pichip{margin-top:10px}#vl_pichip .pc{display:inline-flex;align-items:center;gap:8px;border:1px solid #ff7a1a;border-radius:999px;padding:5px 6px 5px 14px;font-weight:800;font-size:16px}#vl_pichip .pc small{color:#b8c0d0;font-weight:500;font-size:13px}#vl_pichip.off .pc{opacity:.55}' +
    '#vl_pix{background:#2b3550;border:0;color:#fff;border-radius:50%;width:24px;height:24px;font-size:12px;cursor:pointer}' +
    '#vl_pistrip{display:none;gap:8px;margin:6px 0 4px}#vl_pitin.vl-pihas #vl_pistrip{display:flex}#vl_pistrip button{flex:0 1 auto;min-width:0;display:flex;align-items:center;gap:6px;height:42px;padding:0 12px;border-radius:21px;border:1px solid #2c3a62;background:#141b2e;color:#eef1f7;font-size:15px;font-weight:700;white-space:nowrap;overflow:hidden;cursor:pointer}' +
    '#vl_pistrip button.me{flex:1 1 auto;border-color:#ff7a1a}#vl_pistrip button.on{background:#2a2014;border-color:#ff7a1a}#vl_pistrip .v{overflow:hidden;text-overflow:ellipsis;min-width:0}#vl_pistrip small{color:#9aa4b8;font-weight:500}#vl_pistrip .fu b{color:#7fd4ff;font-variant-numeric:tabular-nums}#vl_pistrip .fu.warn b{color:#ff5252}#vl_pistrip .fu.neg{background:#5a1010;border-color:#ff5252}#vl_pistrip .fu.neg b{color:#ffd0d0}#vl_pistrip .off{color:#9aa4b8;font-weight:600}' +
    '#vl_pitin.vl-pihas .pi-row,#vl_pitin.vl-pihas #vl_pisug,#vl_pitin.vl-pihas #vl_pichip,#vl_pitin.vl-pihas #vl_pifuel,#vl_pitin.vl-pihas #vl_pitire{display:none}' +
    '#vl_pitin.vl-pihas.ps-me .pi-row{display:flex}#vl_pitin.vl-pihas.ps-me #vl_pisug,#vl_pitin.vl-pihas.ps-me #vl_pichip,#vl_pitin.vl-pihas.ps-fuel #vl_pifuel,#vl_pitin.vl-pihas.ps-tire #vl_pitire{display:block}' +
    '#vl_pifuel{margin-top:10px}#vl_pifuel #vl_fuel{display:flex !important;align-items:center;gap:10px;border-radius:12px;white-space:normal;flex-wrap:wrap}' +
    '#vl_pifuel #vl_fuel.on{background:#141a2a;border:1px solid #ffb070;padding:8px 10px}#vl_pifuel #vl_fbtn{opacity:1;font-size:15px;font-weight:700;color:#dfe4ee;background:#1f273d;border:1px solid #2b3550;border-radius:9px;padding:6px 10px}#vl_pifuel #vl_fbtn::after{content:" 주유 타이머 켜기";font-size:14px}#vl_pifuel #vl_fbtn.on::after{content:" 끄기";font-size:13px;color:#b8c0d0}' +
    '#vl_pifuel #vl_fbox{display:flex;align-items:center;gap:10px;flex:1;min-width:0;flex-wrap:wrap}#vl_pifuel #vl_fbox:empty{display:none}#vl_pifuel #vl_fbox .fc{font-size:28px}#vl_pifuel #vl_fuel.on{padding-bottom:30px}#vl_pifuel #vl_fbox .fw{position:relative}#vl_pifuel #vl_fbox .fsub{display:flex;position:absolute;top:100%;left:0;margin-top:3px;gap:6px;align-items:center;white-space:nowrap}#vl_pifuel #vl_fbox .fsub .fp{flex-direction:row;gap:4px;align-items:baseline;padding:1px 6px}#vl_pifuel #vl_fbox .fsub .fp b{font-size:14px}#vl_pifuel #vl_freset{margin-left:auto;padding:4px 10px}' +
    '#vl_pitin .pi-e{margin-top:10px;border:1px dashed #6a5a1a;border-radius:14px;padding:22px 14px;text-align:center;color:#dfe4ee;font-size:15px;line-height:1.6}#vl_pitin .pi-e small{display:block;color:#b8c0d0;font-size:13px}';

  css.textContent +=
    '.vl-car{color:#9aa4b8;font-weight:500}#vl_rb tr.vl-mine .c-nm .vl-car{color:#c9a85a}#vl_big .bc-nm .vl-car{font-size:.75em}' +
    '.vl-mk{display:inline-flex;width:1.25em;height:1.25em;border-radius:5px;background:#ff7a1a;align-items:center;justify-content:center;font-size:.8em;margin-right:5px;vertical-align:-.15em}' +
    /* PC / iPad: no voice controls */
    '#vl_root:not(.vl-pit) .grp[data-g=voice],#vl_root:not(.vl-pit) #vl_go,#vl_root:not(.vl-pit) #vl_unl{display:none !important}' +
    '#vl_root:not(.vl-pit) label:has(#vl_finsay),#vl_root:not(.vl-pit) .lim:has(#vl_finw),#vl_root:not(.vl-pit) .lim:has(#vl_finpos),#vl_root:not(.vl-pit) label:has(#vl_finpos),' +
    '#vl_root:not(.vl-pit) .sub:has(+ .gap #vl_msay),#vl_root:not(.vl-pit) .gap:has(#vl_msay),' +
    '#vl_root:not(.vl-pit) .sub:has(+ .gap #vl_remon),#vl_root:not(.vl-pit) .gap:has(#vl_remon),#vl_root:not(.vl-pit) .gap:has(#vl_tqsay),#vl_root:not(.vl-pit) .gap:has(#vl_ovwhen),' +
    '#vl_root:not(.vl-pit) .sub2:has(+ .gap #vl_gl),#vl_root:not(.vl-pit) .gap:has(#vl_gl),#vl_root:not(.vl-pit) .gap:has(#vl_ga),#vl_root:not(.vl-pit) .gap:has(#vl_gbh),#vl_root:not(.vl-pit) .gap:has(#vl_posc),' +
    '#vl_root:not(.vl-pit) label:has(#vl_gcsay),#vl_root:not(.vl-pit) .sub:has(+ .gap #vl_ding),#vl_root:not(.vl-pit) .gap:has(#vl_ding),#vl_root:not(.vl-pit) label:has(#vl_tsay),#vl_root:not(.vl-pit) label:has(#vl_tsayl){display:none !important}' +
    /* one-driver app: options for several drivers are gone; gaps only on the same lap; 접전 seconds automatic */
    '#vl_root label:has(#vl_all),#vl_root .gap:has(#vl_nmulti),#vl_root .gap:has(#vl_selkeep),#vl_root .sub:has(+ .gap #vl_vmerge),#vl_root .gap:has(#vl_vmerge),#vl_root details:has(#vl_t),' +
    '#vl_root .lim:has(#vl_gln),#vl_root .lim:has(#vl_gan),#vl_root .lim:has(#vl_gcmin),#vl_root label:has(#vl_gcmin){display:none !important}' +
    '#vl_clchip{display:none;background:rgba(255,43,214,.08);border:1px solid #ff2bd6;color:#ff7ae6;border-radius:999px;padding:4px 12px;font:800 15px/1.2 inherit;font-family:inherit;cursor:pointer;margin:6px 0 0;white-space:nowrap}#vl_clchip small{color:#d9a6d2;font-weight:500}' +
    '#vl_root.vl-lx #vl_clchip{margin:6px 0 0}#vl_root:not(.vl-lx) #vl_clchip{display:none !important}' +
    '#vl_pitin .pi-cl{border:1px solid #ff2bd6;color:#ff7ae6;border-radius:999px;padding:1px 8px;font-size:13px;font-weight:800;margin-left:auto;cursor:pointer;white-space:nowrap}#vl_pitin .pi-cl+.tm{margin-left:6px}' +
    '#vl_clpop{display:none;position:absolute;z-index:30;width:300px;background:#141a2a;border:1px solid #ff2bd6;border-radius:12px;padding:12px 14px;box-shadow:0 8px 24px #000a;font-size:14px;color:#eee;line-height:1.5}' +
    '#vl_clpop .cp-s{color:#b8c0d0;font-size:13px}#vl_clpop .cp-st{display:flex;align-items:center;gap:10px;margin:8px 0}#vl_clpop .cp-st button{width:40px;height:40px;border-radius:10px;border:1px solid #2b3550;background:#1a2135;color:#fff;font-size:20px;cursor:pointer}' +
    '#vl_clpop .cp-st b{font-size:26px;min-width:64px;text-align:center}#vl_clpop .cp-v{color:#ff7ae6;font-weight:800;font-size:16px}#vl_clpop .cp-b{display:flex;gap:8px;margin-top:8px}#vl_clpop .cp-b button{border:1px solid #2b3550;background:#1a2135;color:#ddd;border-radius:8px;padding:6px 10px;font-size:13px;cursor:pointer;font-family:inherit}' +
    '.px-cars{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 10px}.px-cars>span{color:#b8c0d0;font-size:13px;margin-right:2px}.px-car{background:#1a2135;border:1px solid #2b3550;color:#dfe4ee;border-radius:999px;padding:5px 12px;font-size:14px;cursor:pointer;font-family:inherit}.px-car small{opacity:.75;margin-left:3px}.px-car.on{background:#ff7a1a;border-color:#ff7a1a;color:#111;font-weight:800}' +
    '.px-gwrap{display:flex;flex-direction:column;gap:8px}.px-pgm{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.px-pgm button{background:#141a2a;border:1px solid #2b3550;color:#dfe4ee;border-radius:999px;padding:5px 14px;font-size:14px;font-weight:700;cursor:pointer;font-family:inherit}' +
    '.px-pgc{display:flex;flex-direction:column;gap:10px}.vl-pit .px-pgm{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}.vl-pit .px-pgm button{padding:7px 2px;font-size:14px;white-space:nowrap}.vl-pit .px-pgm small{grid-column:1/-1;text-align:right;margin:0}' +
    '.px-pgm button.on{border-color:var(--c);color:#0b0f1a;background:var(--c)}.px-pgm small{margin-left:auto;color:#b8c0d0;font-size:13px}' +
    '.px-gr2{display:grid;grid-template-columns:1fr 1fr;gap:12px}.px-gr2>.vl-lxc{min-width:0}.px-gr2 h5 small{display:block;margin:2px 0 0}' +
    '.px-g{margin-bottom:8px}.px-g svg{width:100%;height:auto;max-height:260px}' +
    /* Pit 연습 기록: one column, days as chips, laps under the picked session */
    '#vl_root.vl-pit #vl_tab_prac .pr-row{display:flex;flex-wrap:wrap;gap:6px}#vl_root.vl-pit #vl_pchip{display:inline-block;border-color:#ff7a1a;color:#fff;font-weight:800;border-radius:999px}#vl_root.vl-pit #vl_pselbox{display:none !important}#vl_root.vl-pit #vl_tab_prac.vl-popen #vl_pselbox{display:block !important;max-height:55vh;overflow:auto;border:1px solid #ff7a1a;border-radius:12px;padding:8px;margin:6px 0}' +
    '#vl_root table.vl-one tr.px-t2,#vl_root table.vl-one tr.l2{display:none}#vl_root table.vl-one.vl-two tr.px-t2,#vl_root table.vl-one.vl-two tr.l2{display:table-row}#vl_root table.vl-one.vl-two .tz,#vl_root table.vl-one.vl-two .tzh{display:none}#vl_root table.vl-ttb:not(.vl-one) .tz1,#vl_root table.vl-ttb.vl-two .tz1{display:none}#vl_root table.vl-ttb.vl-two td.tz:not(.tz1){display:table-cell}' +
    '#vl_root table.vl-one td.tz{background:#10162a;width:1%;white-space:nowrap}#vl_root table.vl-one td.tz+td.tz{padding-left:3px !important}#vl_root table.vl-one .tzl{border-right:2px solid #2b3550 !important;padding-right:10px !important}#vl_root table.vl-one th.tzh,#vl_root table.vl-one th.tzh0{background:#10162a;color:#ffb070}#vl_root table.vl-one th.tzh{border-right:2px solid #2b3550}#vl_root table.vl-ttb.vl-one th.tz1{border-right:0}#vl_root table.vl-ttb.vl-one tr:first-child th:nth-child(3){border-right:2px solid #2b3550}#vl_root table.vl-one td.nb{white-space:nowrap;text-align:left !important;width:1%}#vl_root table.vl-one th.tz1:last-child{text-align:left !important}#vl_root table.vl-one tr.on td.tz{background:rgba(255,122,26,.10)}' +
    '#vl_navdrv,#vl_navzm,#vl_navt,#vl_navf,#vl_nave{display:none}#vl_root.vl-lx:not(.vl-pit) #vl_navt{display:flex;order:9;align-self:flex-end;align-items:center;justify-content:center;width:36px;height:32px;margin-top:6px;background:#141a2a;border:1px solid #2b3550;border-radius:9px;color:#dfe4ee;font-size:18px;cursor:pointer}' +
    '#vl_root.vl-nav1 #vl_panel{grid-template-columns:64px minmax(0,1fr)}#vl_root.vl-nav1 #vl_head{padding:10px 6px;align-items:center}#vl_root.vl-nav1 #vl_brand{padding:0 0 10px}#vl_root.vl-nav1 #vl_brand>div{display:none}#vl_root.vl-nav1 #vl_brand img{width:40px;height:40px}' +
    '#vl_root.vl-nav1 #vl_head .tab{justify-content:center;width:46px;padding:10px 0 !important;font-size:20px !important}#vl_root.vl-nav1 #vl_head .tab .vl-lxn{display:none !important}#vl_root.vl-nav1 #vl_sdrv,#vl_root.vl-nav1 #vl_lxft,#vl_root.vl-nav1 #vl_go{display:none !important}' +
    '#vl_root.vl-nav1 #vl_tools{flex-direction:column;order:8}#vl_root.vl-nav1 #vl_tools #vl_zm{display:none !important}#vl_root.vl-nav1.vl-zpop #vl_tools #vl_zm{display:inline-flex !important;position:fixed;left:70px;bottom:90px;z-index:40;width:180px;flex:none;box-shadow:0 8px 24px #000a;border:1px solid #ff7a1a}' +
    '#vl_root.vl-nav1 #vl_navdrv,#vl_root.vl-nav1 #vl_navzm{display:flex;order:7;align-items:center;justify-content:center;width:46px;height:40px;background:#141a2a;border:1px solid #2b3550;border-radius:10px;font-size:18px;cursor:pointer;color:#fff;margin:2px 0}#vl_root.vl-nav1 #vl_navdrv{border-color:#ff7a1a;margin-top:10px}#vl_root.vl-nav1 #vl_navt{align-self:center;width:46px}' +
    '#vl_root.vl-nav0 #vl_panel{grid-template-columns:0 minmax(0,1fr);position:relative}#vl_root.vl-nav0 #vl_head{visibility:hidden;padding:0;border:0;overflow:hidden}#vl_root.vl-nav0 #vl_body{padding-left:52px}' +
    '@media (hover:hover) and (pointer:fine){#vl_root.vl-nav0 #vl_navf{display:none!important}#vl_root.vl-nav0 #vl_nave{width:5px!important;background:linear-gradient(rgba(255,122,26,.55),rgba(255,122,26,.2))}}#vl_navtip{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#1f273d;border:1px solid #ff7a1a;color:#fff;padding:10px 18px;border-radius:10px;font-size:15px;z-index:2147483600;pointer-events:none;white-space:nowrap}' +
    '#vl_root.vl-nav0 #vl_navf{display:flex;position:absolute;left:10px;top:12px;z-index:35;width:34px;height:34px;align-items:center;justify-content:center;background:#1f273d;border:1px solid #2b3550;border-radius:9px;color:#fff;font-size:18px;cursor:pointer}#vl_root.vl-nav0 #vl_nave{display:block;position:absolute;left:0;top:0;bottom:0;width:6px;z-index:34}' +
    '#vl_root.vl-nav0.vl-navpk #vl_head{visibility:visible;position:absolute;left:0;top:0;bottom:0;width:212px;box-sizing:border-box;z-index:36;padding:14px 12px;border-right:1px solid #ff7a1a;box-shadow:8px 0 24px #000a;overflow-y:auto}' +
    '#vl_root .vl-keyt{border-collapse:collapse;margin:8px 0}#vl_root .vl-keyt td{padding:5px 10px 5px 0;font-size:15px;color:#dfe4ee;border-bottom:1px solid #232b40}#vl_root .vl-keyt kbd{display:inline-block;min-width:40px;text-align:center;background:#1f273d;border:1px solid #3a4560;border-bottom-width:3px;border-radius:7px;padding:2px 8px;font:800 14px inherit;font-family:inherit;color:#fff}#vl_root .vl-navrow{display:flex;gap:10px;align-items:center;margin:6px 0;font-size:15px}' +
    '#vl_root .vl-tc.nmo{border:1.5px dotted #8a93a8;color:#dfe4ee;background:repeating-linear-gradient(135deg,#1a2135 0 6px,#141a2a 6px 12px)}#vl_root .vl-tblk .tpk button.nmo{border-style:dashed;border-color:#8a93a8}#vl_root .vl-tnm{display:flex;flex-direction:column;gap:6px}#vl_root .vl-tnm .tch{display:flex;gap:6px;flex-wrap:wrap;align-items:center}#vl_root .vl-tnm .tch button{background:#1a2135;border:1px solid #2b3550;border-radius:999px;color:#dfe4ee;padding:3px 10px;font-size:14px;cursor:pointer}#vl_root .vl-tnm .tch button.on{border-color:#ff7a1a;color:#ffb070}' +
    '#vl_root .vl-tpat .vl-sg{margin-bottom:8px}#vl_root .vl-tpt td,#vl_root .vl-tpt th{text-align:left}#vl_root .vl-tpt td.r,#vl_root .vl-tpt th.r{text-align:right}#vl_root .vl-tpt tr[data-tpk]{cursor:pointer}#vl_root .vl-tpt tr.best td.r b{color:#3ddc84}#vl_root .vl-tpt tr.few td{color:#9aa4b8}#vl_root .vl-tpt small{color:#b8c0d0}#vl_root .vl-tpn{border:1px dotted #8a93a8;border-radius:6px;padding:0 5px}#vl_root .vl-tpt tr.tpx td{white-space:normal;background:#10162a;line-height:2}' +
    '#vl_root [class^=vl-vd]{white-space:nowrap}#vl_root .vl-tfar{white-space:nowrap}#vl_root .vl-ttb td.vl-tl2{text-align:left;padding-left:8px}#vl_root .vl-vd0{color:#c9d1e0}#vl_root .vl-vd1s{color:#ff9a9a}#vl_root .vl-vd1f{color:#8fe6b4}#vl_root .vl-vd2s{color:#ff5252}#vl_root .vl-vd2f{color:#3ddc84}#vl_root .vl-tfar{color:#ffb347}#vl_root .vl-twl{color:#ffb347;font-weight:800}#vl_root tr[data-tnx]{cursor:pointer}#vl_root .vl-tnx{background:#1a2135;border:1px solid #ff7a1a;border-radius:10px;padding:8px 12px;margin:6px 0;line-height:1.8;white-space:normal;word-break:keep-all;max-width:900px;text-align:left}#vl_root .vl-tng{display:inline-block;min-width:84px;text-align:center;border-radius:6px;padding:0 8px;margin-right:8px;font-size:14px;font-weight:700;line-height:1.6}#vl_root .vl-tng.s{background:#1f3b2b;color:#7ff0b0}#vl_root .vl-tng.o{background:#26324d;color:#8fc4ff}#vl_root .vl-tnc{border:1px solid #ff7a1a;border-radius:6px;padding:0 6px;font-size:14px;color:#ffb37a;white-space:nowrap}#vl_root tr.vl-tnxo>td{background:rgba(255,122,26,.06)}' +
    '#vl_root .vl-cn{display:inline-block;min-width:1.6em;text-align:center;background:#f1f3f8;color:#111;border-radius:5px;font-weight:900;padding:0 .3em;margin-left:.35em;font-size:.85em;line-height:1.35;vertical-align:middle;font-variant-numeric:tabular-nums}#vl_root .vl-cn.g{background:#c9ced9}#vl_big .bc-top .vl-cn{font-size:26px;align-self:center}#vl_rb td.c-p{white-space:nowrap}' +
    '#vl_root .vl-cpsc{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 6px}#vl_root .vl-cpsc button{background:#141a2a;color:#c9d1e0;border:1px solid #3a4766;border-radius:16px;padding:4px 12px;font-size:14px;cursor:pointer}#vl_root .vl-cpsc button small{color:#8a93a8;font-size:13px}#vl_root .vl-cpsc button.on{border-color:#4fc3f7;color:#7fd4ff;background:rgba(79,195,247,.12)}' +
    '#vl_root .vl-cp{display:flex;flex-wrap:wrap;gap:12px 16px;align-items:flex-start;background:#121829;border:1px solid #263049;border-radius:12px;padding:10px 14px}#vl_root .vl-cppie{flex:0 1 520px;min-width:0;display:flex;justify-content:center}#vl_root .vl-cp.rk .vl-cpr{flex:1 1 480px}#vl_root .vl-cpsvg{display:block;max-width:100%;height:auto}#vl_root .vl-cpsvg [data-carp]{cursor:pointer}#vl_root .vl-cpr{flex:1 1 320px;min-width:0;container-type:inline-size}#vl_root .vl-cp.pit .vl-cppie{flex:1 1 100%;display:flex;justify-content:center}#vl_root .vl-cp.pit .vl-cpr{flex:1 1 100%}' +
    '#vl_root .vl-cph{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 10px}#vl_root .vl-cph b{font-size:18px}#vl_root .vl-cph small{color:#9aa4b8;font-size:14px}#vl_root .vl-cptg{display:inline-flex;border:1px solid #3a4766;border-radius:10px;overflow:hidden;margin:6px 0 8px}#vl_root .vl-cptg button{background:transparent;color:#c9d1e0;border:0;padding:6px 14px;font-size:15px;cursor:pointer}#vl_root .vl-cptg button.on{background:rgba(255,122,26,.16);color:#ff9a4a;box-shadow:inset 0 -2px #ff7a1a}#vl_root .vl-cptg button:disabled{color:#556;cursor:default}' +
    '#vl_root .vl-cpt{display:flex;flex-direction:column;gap:2px}#vl_root .vl-cpl{display:grid;grid-template-columns:14px minmax(0,1fr) max-content max-content;align-items:center;gap:10px;padding:7px 10px;border-radius:8px;font-size:17px;cursor:pointer}#vl_root .vl-cpl.on{background:#1b2440;box-shadow:inset 3px 0 #ff7a1a}#vl_root .vl-cpl i,#vl_root .vl-cpn i{width:14px;height:14px;border-radius:4px;display:inline-block;flex:none}#vl_root .vl-cpl b small{display:block;font-weight:500;font-size:13px;color:#9aa4b8}#vl_root .vl-cpl span,#vl_root .vl-cpl em{text-align:right;font-style:normal;color:#e8ecf4}#vl_root .vl-cpl em{color:#c9d1e0;min-width:42px}' +
    '#vl_root .vl-cpk{display:grid;grid-template-columns:repeat(4,max-content);column-gap:6px;align-items:center;justify-content:start}#vl_root .vl-cpg{display:contents}#vl_root .vl-cpn{display:flex;align-items:center;gap:8px;padding:8px 14px 8px 4px;border-top:1px solid #26304a;cursor:pointer;font-size:17px;flex-wrap:wrap}#vl_root .vl-cpg:first-child>*{border-top:0}#vl_root .vl-cpleg{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 14px;margin-top:2px;font-size:15px;font-weight:800;color:#e8ecf4}#vl_root .vl-cpleg span{display:inline-flex;align-items:center;gap:5px;cursor:pointer}#vl_root .vl-cpleg i{width:12px;height:12px;border-radius:3px}#vl_root .vl-cpleg em{font-style:normal;font-weight:600;color:#9aa4b8}#vl_root .vl-cp.pit .vl-cppie{flex-direction:column;align-items:center}#vl_root .vl-cpw{margin-top:8px;font-size:15px;color:#c9d1e0;line-height:1.6}#vl_root .vl-cpw i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:6px;vertical-align:-1px}#vl_root .vl-cpw b{color:#e8ecf4}#vl_root .vl-cpw .me{color:#ff9a4a;font-weight:800}#vl_root .vl-cpg.on .vl-cpn small{color:#ff9a4a}#vl_root .vl-cpn small{color:#9aa4b8;font-size:14px}#vl_root .vl-cpg.on .vl-cpn b{color:#ff9a4a}' +
    '#vl_root .vl-cpc{display:flex;align-items:center;gap:6px;background:#1a2236;border-radius:8px;padding:4px 10px 4px 4px;font-size:16px;white-space:nowrap;margin:4px 0}#vl_root .vl-cpc.em{background:none}#vl_root .vl-cpc.me{color:#ff9a4a;font-weight:800;box-shadow:inset 0 0 0 1px #ff7a1a}#vl_root .vl-cprb{border-radius:5px;padding:1px 6px;font-size:14px;background:#26304a;color:#e8ecf4}#vl_root .vl-cprb.m1{background:#ffd54a;color:#2a1f00}#vl_root .vl-cprb.m2{background:#c0c7d6;color:#1a1f2e}#vl_root .vl-cprb.m3{background:#e0975a;color:#2a1400}' +
    '#vl_root .vl-cpb{color:#9aa4b8;font-size:13px;margin-top:6px}#vl_root .vl-cpme{margin-top:8px;font-size:15px;color:#ff9a4a}' +
    '@container (max-width:440px){#vl_root .vl-cpk{grid-template-columns:repeat(3,minmax(0,1fr))}#vl_root .vl-cpn{grid-column:1/-1;padding:8px 4px 2px}#vl_root .vl-cpc{flex-direction:column;gap:2px;padding:4px;white-space:normal;text-align:center;word-break:break-all}#vl_root .vl-cpc:not(.em){border-top:0}}' +
    '#vl_root .vl-stg{display:grid;grid-template-columns:repeat(4,1fr);border:1px solid #2b3550;border-radius:12px;overflow:hidden;margin:12px 0 4px;max-width:720px}#vl_root .vl-stg.s3{grid-template-columns:repeat(3,1fr);max-width:540px}#vl_root .vl-stg button{background:#141a2a;color:#e8ecf4;border:0;border-right:1px solid #2b3550;padding:8px 4px;font-weight:800;font-size:15px;cursor:pointer;line-height:1.3}#vl_root .vl-stg button:last-child{border-right:0}#vl_root .vl-stg button small{display:block;font-weight:600;font-size:12px;color:#9aa4b8}#vl_root .vl-stg button.on{background:#ff7a1a;color:#111}#vl_root .vl-stg button.on small{color:#3a1d00}#vl_root .vl-stg button.dim{color:#556;cursor:default}' +
    '#vl_root .vl-stgn{color:#9aa4b8;font-size:13px;margin:0 0 8px}#vl_root .vl-stgs{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 10px}#vl_root .vl-stgs button{background:#141a2a;border:1px solid #2b3550;border-radius:8px;color:#e8ecf4;padding:4px 12px;font-weight:700;font-size:14px;cursor:pointer}#vl_root .vl-stgs button.on{border-color:#ff7a1a;color:#ffb070}#vl_root .rs-flow .sd b{color:#8fe6b4}' +
    '#vl_root:not(.vl-lx) #vl_ttire,#vl_root.vl-pit #vl_ttire{display:none!important}#vl_tire .vl-ttop2{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 10px}#vl_tire .vl-ttop2 .h{font-size:20px;margin-right:6px}#vl_tire .vl-ttop2 .k{color:#9aa4b8;font-size:14px;margin-left:8px}#vl_tire .vl-ttop2 .pc{background:#141a2a;border:1.5px solid #ff7a1a;border-radius:999px;color:#fff;padding:4px 14px;font-weight:700;cursor:pointer}' +
    '#vl_tire .vl-tsave{display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:#111a2c;border:1px solid #2b3550;border-radius:10px;padding:8px 14px;margin-bottom:12px;font-size:15px;color:#c9d1e0}#vl_tire .vl-tsave b{color:#fff}#vl_tire .vl-tsave .tbtn{margin-left:auto}' +
    '#vl_root .vl-tdel{color:#ff6b6b!important}#vl_root .tbtn.vl-tdel{border-color:#ff6b6b}#vl_root .vl-tdelask{background:#1a2135;border:1.5px solid #ff5252;border-radius:12px;padding:14px 16px;line-height:1.7;font-size:15px;margin:10px 0;max-width:760px}#vl_root .vl-tdelask h4{margin:0 0 6px;font-size:18px;color:#ff9a9a}#vl_root .vl-tdelask .bt{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}#vl_root .vl-tdelask .tbtn.r{background:#ff5252;color:#fff;border-color:#ff5252}' +
    '#vl_root .vl-stgsep{color:#8a93a8;font-size:13px;margin:0 2px 0 8px;align-self:center}#vl_root .vl-stgsep:first-child{margin-left:0}#vl_root .vl-stgs button.sum{background:#1b2338}#vl_root tr.rs-gh td{background:#0f1524;color:#c9d1e0;font-size:13px;padding:7px 8px;text-align:left!important;border-top:2px solid #2b3550}#vl_root tr.rs-gh small{color:#8a93a8;margin-left:6px}#vl_root .rs-mb{display:inline-block;border-radius:6px;padding:1px 9px;font-weight:700;font-size:14px;margin-right:8px;background:#22293d;color:#c9d1e0}#vl_root .rs-mb.mA{background:#3a2412;color:#ffb36b}#vl_root .rs-mb.mB{background:#13263f;color:#7fbfff}#vl_root .rs-mb.mC{background:#1f2a1a;color:#9fdc7f}' +
    '#vl_big .bc-rm{border:1.5px solid #7fd4ff;color:#7fd4ff;border-radius:999px;padding:1px 10px;font-weight:800;font-size:17px;white-space:nowrap;font-variant-numeric:tabular-nums;margin-left:6px}#vl_big .bc-rm.lo{border-color:#ff9a4a;color:#ff9a4a}#vl_big .vl-bc.mine .bc-top{flex-wrap:wrap}#vl_big .bc-rm{order:9;flex-basis:100%;text-align:center;margin:6px 0 0;box-sizing:border-box}' +
    '#vl_root:not(.vl-lx) #vl_passgrp,#vl_root.vl-pit #vl_passgrp,#vl_root:not(.vl-lx) #vl_passb,#vl_root.vl-pit #vl_passb{display:none!important}#vl_root .vl-psr{display:flex;align-items:center;gap:10px;margin:8px 0;font-size:15px;flex-wrap:wrap}#vl_root .vl-psr>span{width:150px;color:#c9d1e0}#vl_root .vl-psr select{background:#111;color:#fff;border:1px solid #444;border-radius:6px;padding:4px 8px;font-size:15px;min-width:150px}#vl_passb{background:transparent;border:1px solid #2b3550;border-radius:8px;color:#9aa4b8;font-size:17px;padding:2px 8px;cursor:pointer;margin-right:6px}#vl_passb.on{border-color:#ff7a1a;color:#fff}#vl_passb.lock{background:#3a2412;color:#ffb36b;font-size:14px;font-weight:700;animation:vlpl 1.4s ease-in-out infinite}@keyframes vlpl{50%{opacity:.6}}' +
    '#vl_ppk{display:none}#vl_root.vl-pit #vl_ppk{display:block;margin:4px 0 8px}#vl_root.vl-pit #vl_pchip,#vl_root.vl-pit #vl_pselbox,#vl_root.vl-pit #vl_tab_prac.vl-popen #vl_pselbox{display:none!important}#vl_ppk .pp-l{font-weight:700;font-size:15px;margin:2px 0 6px}#vl_ppk .pi-row{display:flex;gap:8px}#vl_ppq{flex:1;min-width:0;background:#141a2a;border:1px solid #2b3550;border-radius:12px;padding:12px;font-size:16px;color:#fff;font-family:inherit}#vl_ppq:focus{border-color:#ff7a1a;outline:none}#vl_ppadd{background:#ff7a1a;border:0;border-radius:12px;color:#fff;font-weight:800;font-size:15px;padding:0 16px;font-family:inherit}' +
    '#vl_ppsug{display:none;margin-top:8px;background:#141a2a;border:1px solid #ff7a1a;border-radius:12px;max-height:55vh;overflow:auto;padding:6px}#vl_ppsug .dp-sec,.pp-list .pi-lh{color:#ffb070;font-size:12px;font-weight:700;margin:8px 6px 2px}#vl_ppsug .dp-r,.pp-list .dp-r{display:flex;align-items:center;gap:6px;padding:10px;border-radius:10px;font-size:15px;color:#e8ecf4;cursor:pointer}#vl_ppsug .dp-r em,.pp-list .dp-r em{margin-left:auto;font-style:normal;color:#9aa4b8;font-size:13px}#vl_ppsug .dp-r.on{background:#2a1a0e}#vl_ppsug .dp-r.me,.pp-list .dp-r.me{color:#ff9a4a}#vl_ppsug .dp-r.no{color:#9aa4b8;cursor:default}.pp-list{background:#141a2a;border:1px solid #2b3550;border-radius:12px;padding:6px}.pp-list .dp-r{border-bottom:1px solid #1d2540}' +
    '#vl_ppchip .pc{display:inline-flex;align-items:center;gap:6px;margin-top:8px;border:1.5px solid #ff7a1a;border-radius:999px;padding:6px 8px 6px 14px;font-weight:800;font-size:16px}#vl_ppchip .pc small{color:#9aa4b8;font-weight:400}#vl_ppchip button{background:transparent;border:0;color:#9aa4b8;font-size:16px;padding:0 6px;cursor:pointer}' +
    '#vl_root .vl-ls .pjk{padding:1px 8px;border:1.5px solid #7fd4ff;color:#7fd4ff;background:#0f2230;border-radius:999px}#vl_root .vl-ls .pjk b{color:#7fd4ff}#vl_root .vl-ls .pjk small{color:#9fd8f5}#vl_root .vl-ls .pjk.bw{border-color:#ffd54a;background:#2a2410}#vl_root .vl-ls .pjk.bw b{color:#ffd54a}#vl_root .vl-ls .pjk.bw small{color:#e8d48a}' +
    '#vl_root.vl-lx .vl-plx.lxa:not(.pit){grid-template-columns:max-content minmax(0,1fr)}#vl_root.vl-lx .vl-plx.lxa .px-days{grid-column:1/-1;position:static;max-height:none;display:flex;flex-wrap:wrap;gap:8px;overflow:visible;padding:8px 10px}#vl_root.vl-lx .vl-plx.lxa .px-days h5{display:none}#vl_root.vl-lx .vl-plx.lxa .px-day{flex:none;min-width:150px;margin:0;background:#141a2a;border:1.5px solid #2b3550}#vl_root.vl-lx .vl-plx.lxa .px-day b{white-space:nowrap}#vl_root.vl-lx .vl-plx.lxa .px-day.on{border-color:#ff7a1a;background:#2a1a0e}.vl-plx.lxa .px-mid .vl-tnow{width:0;min-width:100%;box-sizing:border-box}#vl_root.vl-lx.vl-lxmd .vl-plx.lxa:not(.pit){grid-template-columns:max-content minmax(0,1fr)}#vl_root.vl-lx.vl-lxmd .vl-plx.lxa .px-days{grid-column:1/-1;position:static;max-height:none;display:flex;gap:8px;overflow-x:auto;padding:8px 10px}#vl_root.vl-lx.vl-lxmd .vl-plx.lxa .px-days h5{display:none}#vl_root.vl-lx.vl-lxmd .vl-plx.lxa .px-day{flex:none;min-width:150px}.px-kpt{margin:0 0 10px}.px-kpt .px-kp{grid-template-columns:repeat(4,minmax(0,1fr)) !important;gap:10px}.px-kpt .px-kp>div{display:flex;flex-wrap:wrap;align-items:baseline;column-gap:12px;row-gap:0;padding:8px 14px}.px-kpt .px-kp>div>small{flex-basis:100%}' +
    '.px-trf{margin:0 0 12px}.px-trh{display:flex;align-items:center;gap:10px;width:100%;background:#141a2a;border:1px solid #2b3550;border-radius:10px;color:#e8ecf4;font:700 15px/1.3 inherit;font-family:inherit;padding:8px 14px;cursor:pointer;text-align:left}.px-trh b{color:#ff9a4a}.px-trh small{color:#9aa4b8;font-weight:400;font-size:13px}.px-trf.open .px-trh{margin-bottom:10px}' +
    '.px-sta td,.px-sta th{white-space:nowrap;padding:5px 5px !important}.px-sta .px-car2{display:block;color:#9aa4b8;font-size:12px}.px-sta .vl-tc{max-width:150px;overflow:hidden;text-overflow:ellipsis;vertical-align:middle}#vl_root.vl-lxmd .px-sta .vl-tc{max-width:112px}.px-sta tr.on td{background:#1d1a17}.px-sta tr.on td:first-child{box-shadow:inset 3px 0 #ff7a1a}' +
    '.px-sel{container-type:inline-size}.px-sel .px-split{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;align-items:start}@container (min-width:620px){.px-sel .px-split{grid-template-columns:minmax(0,1fr) 320px}}#vl_root .px-sel .vl-tblk{flex-direction:row;flex-wrap:wrap;align-items:center;gap:8px 12px}#vl_root .px-sel .vl-tblk>.tb1 .tbtn{margin-left:8px}#vl_root .px-sel .vl-tblk>.tb2:last-of-type{flex:1 1 220px}#vl_root .px-sel .vl-tblk>.tb3{display:none}#vl_root .px-sel .vl-tblk>.tpk,#vl_root .px-sel .vl-tblk>.vl-tnm{flex-basis:100%}.px-gbig h6{margin:0 0 6px;font-size:13px;color:#9aa4b8;font-weight:400}.px-gbig svg{width:100%;height:auto;max-height:none !important;display:block}.px-sel h5 small{white-space:normal}' +
    '.vl-tc{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:middle}' +
    '#vl_root .vl-ls .lsc{gap:7px}#vl_root .vl-ls .lsc span{font-size:15px;padding:4px 11px;border-radius:999px;color:#dfe4ee}#vl_root .vl-ls .lsc small{font-size:13px;color:#b8c0d0}#vl_root .vl-ls .lsc i{width:11px;height:11px}#vl_root .vl-ls .lsc b{font-weight:800}#vl_root .vl-ls .lsc .t3c i{width:12px;height:12px}#vl_root .vl-ls .lsb{height:7px}' +
    '#vl_root .px-tline{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;background:#10162a;border:1px solid #2b3550;border-radius:10px;padding:8px 10px;margin:6px 0 10px}#vl_root .px-tline .tbtn{margin-left:auto}#vl_root .px-tfold{display:block;margin:-4px 0 10px auto;background:none;border:1px solid #2b3550;border-radius:8px;color:#c9d0dd;padding:3px 10px;font:600 13px inherit;font-family:inherit;cursor:pointer}' +
    '#vl_root .px-sel svg [data-lapn]{cursor:pointer}#vl_root .px-sel tr.px-flash td{animation:pxfl 1.6s ease-out}@keyframes pxfl{0%{background:#3a2a10}100%{background:transparent}}' +
    '#vl_root .vl-fi{display:inline-flex;align-items:center;gap:6px;background:#0b0f1a;border:1px solid #2b3550;border-radius:8px;padding:3px 8px;min-width:0}#vl_root .vl-fi i{font-style:normal;color:#b8c0d0;font-size:14px;white-space:nowrap}#vl_root .vl-fi input{background:transparent;border:0;outline:0;color:#fff;font-size:15px;font-weight:700;padding:3px 0;min-width:0}#vl_root .vl-fi:focus-within{border-color:#ff7a1a}' +
    '#vl_root .vl-trg{margin:0}#vl_root .vl-ttb td,#vl_root .vl-ttb th{padding-left:5px !important;padding-right:5px !important}#vl_root .vl-tbar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px;font-size:14px}#vl_root .vl-race{color:#ffb070;font-size:14px;white-space:normal}#vl_root .vl-mr h5{flex-wrap:wrap}#vl_root .vl-mrt{margin:0 0 8px}#vl_root .vl-rd{display:inline-block;border-radius:6px;padding:0 6px;font-size:13px;font-weight:800}#vl_root .vl-rd.q{background:#4fc3f722;color:#4fc3f7}#vl_root .vl-rd.mn{background:#ff7a1a22;color:#ffb070}' +
    '#vl_root .vl-mrt2 tr.mr1 td{border-top:1px solid #232b40;cursor:pointer;white-space:nowrap}#vl_root .vl-mrt2 tr.mr2 td{padding-top:0;border-bottom:0;cursor:pointer}#vl_root .vl-mrt2 tr.on td{background:rgba(255,122,26,.07)}#vl_root .vl-mrt2 tr.mr1.on td:first-child{box-shadow:inset 3px 0 #ff7a1a}#vl_root .vl-mrt2 tr.mrx td{padding:2px 0 10px;white-space:normal;text-align:left}#vl_root .vl-mrt2 td.r,#vl_root .vl-mrt2 th.r{text-align:right}' +
    '#vl_root .vl-mrd{background:#10162a;border:1px solid #2b3550;border-radius:10px;padding:10px}#vl_root .vl-mrd .dh{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap;margin-bottom:8px;color:#dfe4ee;font-size:14px}#vl_root .vl-mrd .dh a{color:#8ab4ff;margin-left:auto}#vl_root .vl-mrd h6{margin:6px 0 2px;font-size:14px;color:#fff}#vl_root .vl-mrd h6 small{color:#b8c0d0;font-weight:400;font-size:13px}' +
    '#vl_root .vl-mrg{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:12px;align-items:start}#vl_root.vl-pit .vl-mrg{display:block}' +
    '#vl_root .vl-tc{display:inline-flex;align-items:center;gap:6px;border:1.5px solid var(--c);color:#fff;background:#141a2a;border-radius:999px;padding:3px 10px;font-size:14px;font-weight:700;white-space:nowrap;cursor:pointer}#vl_root .vl-tc i{width:10px;height:10px;border-radius:50%;background:var(--c);display:inline-block}#vl_root .vl-tc.inh{border-style:dashed;color:#dfe4ee;font-weight:600;background:transparent}#vl_root .vl-tc.add{border-color:#3a4560;color:#b8c0d0;border-style:dashed;font-weight:600}' +
    '#vl_root .vl-pp{display:inline-block;border:1px solid #2b3550;border-radius:8px;padding:2px 7px;margin-right:4px;font-size:14px;color:#dfe4ee;white-space:nowrap}#vl_root tr.px-t2 .vl-pp[data-tgt]{cursor:pointer}#vl_root .vl-pp.on{border-color:#4fc3f7;color:#4fc3f7}#vl_root .vl-pp.off{color:#b8c0d0}#vl_root .vl-pp.ch{border-color:#ffd54a;color:#ffd54a}#vl_root .vl-tag{color:#ffb070;font-size:13px;font-weight:700}#vl_root .mut{color:#b8c0d0}' +
    '#vl_root .vl-ptab{margin:0 0 10px;display:inline-flex !important;width:auto !important}#vl_root .vl-ptab button{font-size:15px !important;font-weight:800;padding:8px 18px !important;flex:0 0 auto !important}#vl_root .vl-tnow{display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:#141a2a;border:1px solid #2b3550;border-radius:12px;padding:8px 12px}#vl_root .vl-tnow .tnl{font-weight:800;color:#fff;font-size:15px}#vl_root .vl-tnow .tnb{margin-left:auto;display:flex;gap:6px;flex-wrap:wrap}' +
    '#vl_root .tbtn{background:#1f273d;color:#dfe4ee;border:1px solid #2b3550;border-radius:9px;padding:6px 10px;font-size:14px;font-weight:700;cursor:pointer;white-space:nowrap}#vl_root .tbtn.o{background:#ff7a1a;border-color:#ff7a1a;color:#0b0f1a}#vl_root button.tl{background:none;border:0;color:#8ab4ff;font-size:14px;cursor:pointer;padding:0}' +
    '#vl_root .vl-tblk{display:flex;flex-direction:column;gap:8px;background:#10162a;border:1px solid #2b3550;border-radius:10px;padding:10px;margin:6px 0 10px}#vl_root .vl-tblk .tb1{display:flex;align-items:center;gap:8px;flex-wrap:wrap}#vl_root .vl-tblk .tb1 .tbtn{margin-left:auto}#vl_root .vl-tblk .tb2{display:flex;align-items:center;gap:6px;flex-wrap:wrap}#vl_root .vl-tblk .tb3,#vl_root .vl-trec .tw,#vl_root .vl-tform .tw{color:#b8c0d0;font-size:13px}' +
    '#vl_root .vl-tblk .tpk{display:flex;flex-wrap:wrap;gap:6px}#vl_root .vl-tblk .tpk button{background:#1a2135;border:1px solid #2b3550;border-radius:10px;padding:5px 8px;color:#dfe4ee;font-size:14px;cursor:pointer;display:flex;align-items:center;gap:6px}#vl_root .vl-tblk .tpk button.on{border-color:#ff7a1a}#vl_root .vl-tblk .tpk button.o{color:#ffb070;font-weight:700}#vl_root .vl-tblk .tpk small{font-size:13px;color:#b8c0d0}#vl_root .vl-tnow + .vl-tblk.tnx{margin-top:-4px}' +
    '#vl_root .vl-sg{display:inline-flex;border:1px solid #2b3550;border-radius:9px;overflow:hidden}#vl_root .vl-sg button{background:#1a2135;color:#dfe4ee;border:0;border-right:1px solid #2b3550;padding:6px 10px;font-size:14px;cursor:pointer}#vl_root .vl-sg button:last-child{border-right:0}#vl_root .vl-sg button.on{background:#ff7a1a;color:#0b0f1a;font-weight:800}' +
    '#vl_root .ti{background:#0b0f1a;color:#fff;border:1px solid #2b3550;border-radius:8px;padding:6px 8px;font-size:15px;min-width:0}' +
    '#vl_root .vl-trec{background:#151b2e;border:1px solid #ffd54a55;border-radius:12px;padding:10px 12px;margin-bottom:12px}#vl_root .vl-trec h5{margin:0 0 8px;font-size:16px;color:#fff;display:flex;gap:10px;align-items:baseline;flex-wrap:wrap}#vl_root .vl-trec h5 small{font-size:13px;color:#b8c0d0;font-weight:400}#vl_root .vl-trec .tg{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}#vl_root .vl-trec .tg>div{background:#0f1424;border-radius:9px;padding:8px 10px;display:flex;flex-direction:column;gap:2px}#vl_root .vl-trec .tg small{color:#b8c0d0;font-size:13px}#vl_root .vl-trec .tg b{color:#fff;font-size:16px}#vl_root .vl-trec .tg em{font-style:normal;color:#3ddc84;font-size:13px}#vl_root .vl-trec .tg .al em{color:#ff6b6b}#vl_root .px-kp .vl-twear{border-color:#ff6b6b88 !important}#vl_root .vl-ttb tr.vl-ttop1 td{background:rgba(255,213,74,.06)}' +
    '#vl_root .vl-ttop{display:flex;gap:8px;justify-content:flex-end;margin-bottom:10px}#vl_root .vl-trow{display:grid;grid-template-columns:300px minmax(0,1fr);gap:14px;align-items:start}#vl_root .vl-td{display:flex;flex-direction:column;gap:12px;min-width:0}#vl_root.vl-lxmd .vl-trow{grid-template-columns:250px minmax(0,1fr)}' +
    '#vl_root .vl-tlist{display:flex;flex-direction:column;gap:8px}#vl_root .vl-tlist .tlh{display:flex;gap:6px;align-items:center}#vl_root .vl-tlist .tgrp{color:#b8c0d0;font-size:13px;font-weight:700;margin-top:6px}#vl_root .vl-tcard{background:#141a2a;border:1px solid #2b3550;border-left:5px solid var(--c);border-radius:10px;padding:8px 10px;cursor:pointer}#vl_root .vl-tcard.on{border-color:var(--c);box-shadow:0 0 0 1px var(--c)}#vl_root .vl-tcard.ret{opacity:.75}' +
    '#vl_root .vl-tcard .t1{display:flex;justify-content:space-between;gap:6px}#vl_root .vl-tcard .t1 b{color:#fff;font-size:15px}#vl_root .vl-tcard .t1 span,#vl_root .vl-tcard .t3{color:#b8c0d0;font-size:13px}#vl_root .vl-tcard .t3{display:flex;gap:10px;flex-wrap:wrap;margin-top:3px}#vl_root .vl-tcard .bb{height:4px;background:#232b40;border-radius:3px;margin-top:6px}#vl_root .vl-tcard .bb i{display:block;height:100%;background:var(--c);border-radius:3px}' +
    '#vl_root .vl-tinfo,#vl_root .tinfo{color:#dfe4ee;font-size:14px;margin-top:8px}#vl_root .tcmp{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:6px 0;color:#b8c0d0;font-size:14px}#vl_root .tcmp button{background:none;border:0;padding:0;cursor:pointer}' +
    '#vl_root .vl-pjc{display:inline-flex;align-items:center;border:1px solid #2b3550;border-radius:999px;overflow:hidden}#vl_root .vl-pjc button{background:none;border:0;color:#dfe4ee;padding:4px 9px;font-size:14px;cursor:pointer}#vl_root .vl-pjc b{color:#7fd4ff;font-size:14px;padding:0 4px}#vl_root .vl-pjc.on{border-color:#7fd4ff}#vl_root .vl-pjc.on button[data-tgmm]{background:#7fd4ff;color:#0b0f1a;font-weight:800}' +
    '#vl_root .vl-ttb td,#vl_root .vl-ttb th{white-space:nowrap}#vl_root .vl-ttb tr.l2 td,#vl_root .vl-ttb tr.l0 td{white-space:normal;text-align:left !important}#vl_root .vl-ttb tr.l0 td{color:#b8c0d0;font-size:14px}#vl_root .vl-ttb th.r{text-align:right !important}#vl_root .vl-lxc .px-pgm{flex-wrap:wrap}#vl_root .vl-ttb td.r,#vl_root .vl-ttb th.r{text-align:right}#vl_root .vl-ttb tr.l1 td{border-bottom:0}#vl_root .vl-ttb tr.l2 td{padding-top:0}' +
    '#vl_root .vl-tform .tfg{display:grid;grid-template-columns:110px minmax(0,1fr);gap:10px 12px;align-items:start}#vl_root .vl-tform .tfg>span{color:#dfe4ee;font-size:14px;padding-top:7px}#vl_root .vl-tform .tch{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}#vl_root .vl-tform .tch button{background:#1a2135;border:1px solid #2b3550;border-radius:999px;color:#dfe4ee;padding:4px 10px;font-size:14px;cursor:pointer}#vl_root .vl-tform .tch button.on{border-color:#ff7a1a;color:#ffb070}' +
    '#vl_root .vl-tform .twarn{color:#ffd54a;font-size:14px;margin-top:6px}#vl_root .vl-tform .tcols{display:flex;gap:8px;flex-wrap:wrap}#vl_root .vl-tform .tcols button{width:30px;height:30px;border-radius:50%;border:2px solid transparent;cursor:pointer}#vl_root .vl-tform .tcols button.used{opacity:.45}#vl_root .vl-tform .tcols button.on{border-color:#fff;opacity:1}#vl_root .vl-tform .tfb{display:flex;gap:8px;margin-top:12px}' +
    '#vl_root .vl-tundo{white-space:nowrap;position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:2147483000;background:#1f273d;border:1px solid #ff7a1a;border-radius:12px;padding:8px 12px;display:flex;gap:12px;align-items:center;color:#fff;font-size:15px}#vl_root .vl-tundo button{background:#ff7a1a;border:0;border-radius:8px;color:#0b0f1a;font-weight:800;padding:6px 10px;font-size:14px;cursor:pointer}' +
    '#vl_root tr.px-t2{cursor:pointer}#vl_root tr.px-t2.on td{background:rgba(255,122,26,.06)}#vl_root tr.px-t2 td{padding-top:0 !important;border-top:0 !important;white-space:normal !important;overflow:visible !important;text-overflow:clip !important}#vl_root tr.px-t2 .vl-tc{font-size:13px;padding:2px 8px}#vl_root #vl_pitire{margin-top:10px}#vl_root #vl_pitire:empty{display:none}#vl_root.vl-pit .vl-tform .tfg{grid-template-columns:minmax(0,1fr)}#vl_root.vl-pit .vl-tform .tfg>span{padding-top:0;font-weight:700}' +
    '.vl-plx.pit{grid-template-columns:minmax(0,1fr) !important;gap:10px}.vl-plx.pit .px-days{display:flex;gap:6px;overflow-x:auto;padding:8px}.vl-plx.pit .px-days h5{display:none}.vl-plx.pit .px-day{flex:none;padding:6px 10px;display:block;border-color:#2b3550}.vl-plx.pit .px-day .r{display:none}.vl-plx.pit .px-day small{display:none}' +
    '.vl-plx.pit .px-kp{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.vl-plx.pit .px-kp b{font-size:21px}.vl-plx.pit .px-kp>div{padding:6px 10px}' +
    '.vl-plx.pit .px-st td{font-size:14px !important;padding:6px 4px !important}.vl-plx.pit tr.px-det>td{padding:8px 0 !important;background:none !important}.px-seg{display:flex;border:1px solid #2b3550;border-radius:10px;overflow:hidden;margin-bottom:8px}.px-seg button{flex:1;background:none;border:0;color:#c9d0dd;padding:9px;font:700 15px/1.2 inherit;font-family:inherit;cursor:pointer}.px-seg button.on{background:#ff7a1a;color:#111}' +
    '.vl-plx.pit tr.px-det svg{width:100%;height:auto}.vl-plx.pit .px-x{display:none !important}.vl-plx.pit .px-sw{overflow:visible}.vl-plx.pit .px-st{width:100%;table-layout:fixed}.vl-plx.pit tr.px-det table{table-layout:auto}.vl-plx.pit tr.px-det>td>div{white-space:normal}.vl-plx.pit .px-st td,.vl-plx.pit .px-st th{overflow:hidden;text-overflow:ellipsis}.vl-plx.pit .px-st th:first-child{width:24%}.vl-plx.pit .px-st th.px-n{width:12%}.vl-plx.pit .px-st td{padding:6px 3px !important}.px-wait{color:#999;padding:8px 2px}';

  css.textContent +=
    /* sidebar: one driver chip · tools in one row */
    '#vl_sdrv,#vl_tools{display:none}#vl_root.vl-lx #vl_sdrv{display:block;order:7;margin:10px 0 8px;border:1px solid #ff7a1a;border-radius:12px;padding:8px 10px;background:#1d1a17;cursor:pointer;line-height:1.35}' +
    '#vl_sdrv small{display:block;color:#b8c0d0;font-size:12px}#vl_sdrv b{font-size:15px;color:#fff;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#vl_sdrv:hover{background:#2a2014}' +
    '#vl_root.vl-lx #vl_tools{display:flex;order:8;gap:6px;align-items:center;margin:0 0 4px}' +
    '#vl_tools #vl_zm{flex:1;margin:0 !important;height:36px;box-sizing:border-box;justify-content:space-between;border-radius:10px;background:#141a2a;border-color:#2b3550;padding:0 4px}#vl_tools #vl_zm button{width:28px;height:28px;line-height:28px;border-radius:8px;background:#1f273d}#vl_tools #vl_zm #vl_zv{min-width:0;width:auto;background:none;font-size:14px}' +
    '#vl_tools #vl_net,#vl_tools #vl_fs{width:36px;height:36px;box-sizing:border-box;flex:none;display:inline-flex !important;align-items:center;justify-content:center;border:1px solid #2b3550;background:#141a2a;border-radius:10px;padding:0;margin:0 !important}#vl_tools #vl_net svg{width:20px;height:20px}#vl_tools #vl_fs{font-size:17px;color:#dfe4ee}' +
    '#vl_root.vl-lx #vl_lxft{order:9}' +
    '#vl_dpk{display:none;position:absolute;z-index:31;width:330px;max-height:380px;overflow:auto;background:#141a2a;border:1px solid #ff7a1a;border-radius:12px;padding:8px;box-shadow:0 8px 24px #000a}' +
    '#vl_dpk input{width:100%;box-sizing:border-box;background:#0b0f1a;color:#fff;border:1px solid #2b3550;border-radius:8px;padding:9px 10px;font-size:16px;margin-bottom:6px;font-family:inherit}' +
    '#vl_dpk .dp-r{padding:9px 10px;border-radius:8px;cursor:pointer;font-size:15px;display:flex;gap:6px;align-items:baseline;color:#e8ecf3}#vl_dpk .dp-r:hover{background:#1a2135}#vl_dpk .dp-r.on{background:#1d1a17;box-shadow:inset 3px 0 0 #ff7a1a}#vl_dpk .dp-r em{margin-left:auto;font-style:normal;font-size:12px;color:#3ddc84;border:1px solid #2b5a3c;border-radius:6px;padding:0 6px}#vl_dpk .dp-x{color:#ffb0b0}' +
    /* 대회 결과: period · driver · car */
    '.rs-top{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 12px}.rs-top .lab{color:#b8c0d0;font-size:14px;margin-right:2px}.rs-top .lab.sp{margin-left:12px}' +
    '.rs-p,.rs-car{background:#1a2135;border:1px solid #2b3550;color:#dfe4ee;border-radius:9px;padding:6px 12px;font-size:14px;cursor:pointer;font-family:inherit}.rs-car{border-radius:999px}.rs-car small{opacity:.75;margin-left:3px}.rs-p.on,.rs-car.on{background:#ff7a1a;border-color:#ff7a1a;color:#111;font-weight:800}' +
    '.rs-who{background:#1d1a17;border:1.5px solid #ff7a1a;color:#fff;border-radius:999px;padding:6px 14px;font:800 15px/1.2 inherit;font-family:inherit;cursor:pointer}' +
    /* lists scroll on their own (PC · iPad) */
    '#vl_root.vl-lx .vl-res .rs-l{position:sticky;top:0;align-self:start;max-height:calc(var(--vlbh,800px) - 34px);overflow:auto;overscroll-behavior:contain}' +
    '#vl_root.vl-lx .vl-plx:not(.pit) .px-days{position:sticky;top:0;align-self:start;max-height:calc(var(--vlbh,800px) - 34px);overflow:auto;overscroll-behavior:contain}' +
    /* practice lap table */
    '.px-pj{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:6px 0 8px;color:#b8c0d0;font-size:14px}.px-pj small{font-size:13px}.pjc{display:inline-flex;align-items:center;gap:4px;border:1px solid #ff7a1a;border-radius:999px;padding:2px 4px;color:#fff;font-weight:800}' +
    '.pjc button{width:28px;height:28px;border-radius:50%;border:0;background:#2a2f44;color:#fff;font-size:17px;cursor:pointer;font-family:inherit}.pjc .pjin{width:38px;background:none;border:0;color:#fff;font:800 15px/1 inherit;font-family:inherit;text-align:right;-moz-appearance:textfield}.pjc .pjin::-webkit-inner-spin-button{display:none}' +
    '.px-lt tr.px-fin td{background:#1d1a17 !important;border-top:1px solid #ff7a1a;border-bottom:1px solid #ff7a1a}.px-lt .lt-p small{color:#9aa4b8;font-size:12px}.px-no{color:#7d8698}' +
    '#vl_root .gap:has(#vl_pjm){display:none !important}#vl_tools #vl_zm>i{display:none}#vl_tools #vl_net:empty{display:none !important}#vl_tools #vl_zm{min-width:0}' +
    '#vl_root.vl-lx .vl-plx:not(.pit){grid-template-columns:230px minmax(0,1fr) 340px}.vl-plx:not(.pit) .px-kp em{white-space:normal !important;overflow:visible !important}#vl_root.vl-lx.vl-lxmd .vl-plx:not(.pit){grid-template-columns:190px minmax(0,1fr) 300px}' +
    '.px-right .px-lt th,.px-right .px-lt td{padding:5px 6px !important}.px-lt .lt-p{white-space:nowrap}.px-right .px-lt .lt-p small,.vl-plx.pit .px-lt .lt-p small{display:block;line-height:1.1}#vl_root.vl-lxmd .px-right .px-lt td{font-size:14px !important}';

  css.textContent +=
    '.rs-lh{position:sticky;top:-12px;z-index:2;background:#111729;margin:-12px -12px 6px;padding:12px 12px 4px}.rs-lh input{margin-bottom:4px !important}' +
    '.rs-wait{color:#9aa4b8;font-size:13px;padding:9px 10px;border:1px dashed #2b3550;border-radius:10px;margin-top:6px}' +
    '.rs-t td.u b{color:#3ddc84;font-weight:800}.rs-t td.x b{color:#7d8698;text-decoration:line-through;font-weight:600}.rs-t td small{display:block;color:#9aa4b8;font-size:12px;font-weight:500;line-height:1.15;white-space:nowrap}.rs-t td.x small{color:#6b7488}' +
    '#vl_root .rs-m th,#vl_root .rs-m td{text-align:center !important}#vl_root .rs-m td:nth-child(2),#vl_root .rs-m th:nth-child(2){text-align:left !important}' +
    '.rs-flow{display:flex;flex-wrap:wrap;gap:6px;align-items:stretch}.rs-flow>i.ar{align-self:center;color:#ff7a1a;font-weight:800;font-style:normal}.rs-flow span i{display:block;font-style:normal;font-size:12px;color:#9aa4b8;font-weight:500;margin-top:2px;white-space:nowrap}.rs-flow span i.g{color:#3ddc84;font-weight:800;font-size:13px}' +
    '.rs-flow span.dr{opacity:.55;text-decoration:line-through}.rs-flow span.tot{border-color:#ff7a1a !important}' +
    '.rs-mn2 tr.bu td:first-child{box-shadow:inset 3px 0 0 #3ddc84}.rs-bu{display:inline-block;background:#3ddc84;color:#0b0f1a;font-size:12px;font-weight:800;border-radius:6px;padding:1px 6px;margin-left:4px;vertical-align:1px}' +
    '#vl_root .rs-tabs{display:flex !important;flex-direction:column !important;align-items:stretch !important;gap:12px}#vl_root .rs-tabs>*{min-width:0}';

  css.textContent +=
    '#vl_dpk .dp-sec{color:#ffb070;font-size:12px;font-weight:700;margin:8px 6px 2px}' +
    '.rs-min{display:flex;align-items:center;gap:6px;color:#b8c0d0;font-size:13px;margin:6px 0}.rs-min .pjc .rminin{width:30px;background:none;border:0;color:#fff;font:800 14px/1 inherit;font-family:inherit;text-align:right;-moz-appearance:textfield}.rs-min .rminin::-webkit-inner-spin-button{display:none}' +
    '.rs-live i{color:#ff5252;font-style:normal}.rs-lv{color:#ff5252;font-size:12px;font-weight:800;margin-left:4px;white-space:nowrap}.rs-live{border:1px solid #ff5252;color:#ffb0b0;border-radius:999px;padding:2px 10px;font-size:13px;margin-left:10px;white-space:nowrap}#vl_root .rs-rf,#vl_root .my-rf{background:none;border:1px solid #3a4766;border-radius:8px;color:#c9d1e0;font-size:13px;padding:2px 10px;margin-left:8px;cursor:pointer;white-space:nowrap}' +
    '.rs-strip{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}.rs-strip span{border:1px solid #2b3550;border-radius:8px;padding:5px 10px;font-size:13px;color:#b8c0d0}.rs-strip span.ok{border-color:#3ddc84;color:#3ddc84}.rs-strip span.now{border-color:#ff5252;color:#fff;background:#2a1418}' +
    '.rs-t td.mn{color:#ffd8b8;font-weight:700;white-space:nowrap}' +
    /* summary: one line, sizes follow the card width */
    '.rs-mc{container-type:inline-size}#vl_root .rs-flow{flex-wrap:nowrap;gap:.6cqw}#vl_root .rs-flow>span{flex:1 1 auto;min-width:0;padding:.5cqw .8cqw;font-size:clamp(15px,2.1cqw,26px);overflow:hidden}' +
    '#vl_root .rs-flow>span small{font-size:clamp(11px,1.05cqw,13px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#vl_root .rs-flow>span b{display:block;white-space:nowrap;font-weight:800}' +
    '#vl_root .rs-flow>span i{font-size:clamp(11px,.95cqw,12px);overflow:hidden;text-overflow:ellipsis}.rs-flow span.bl{border-color:#3a2f55 !important}.rs-flow span.gb i{color:#3ddc84;font-weight:800}';

  css.textContent +=
    '.vl-vstat{font-size:14px;color:#dfe4ee;margin:8px 0;padding:8px 10px;border:1px solid #2b3550;border-radius:8px;background:#141a2a}.vl-vstat b{color:#3ddc84}.vl-vstat small{color:#b8c0d0}' +
    '#vl_pitin .pc.pq{border-style:dashed;color:#ffd8b8}#vl_pitin .pc.pq small{color:#b8c0d0;font-weight:500}' +
    '#vl_pitin .pi-lh{color:#ffb070;font-size:13px;font-weight:700;margin:10px 2px 6px}#vl_pitin .pi-lv{display:flex;align-items:baseline;gap:8px;background:#141a2a;border:1px solid #2b3550;border-radius:10px;padding:11px 12px;margin-bottom:6px;font-size:17px;cursor:pointer}' +
    '#vl_pitin .pi-lv .p{color:#b8c0d0;font-weight:800;min-width:30px}#vl_pitin .pi-lv b{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#vl_pitin .pi-lv .r{margin-left:auto;color:#b8c0d0;font-size:14px;white-space:nowrap}#vl_pitin .pi-lv .r i{font-style:normal;color:#3ddc84}';

  css.textContent +=
    /* LiveRC's Bootstrap input styles were hiding the number */
    '#vl_root input.rminin,#vl_root input.pjin{padding:0 !important;height:auto !important;min-height:0 !important;width:2.6ch !important;box-shadow:none !important;border:0 !important;background:none !important;color:#fff !important;font:800 15px/1.2 inherit !important;font-family:inherit !important;text-align:right !important;margin:0 !important;display:inline-block !important}' +
    '.pjc.auto{border-color:#3ddc84;padding:4px 10px}' +
    '.rg-h{font-size:22px;font-weight:800;margin:0 0 10px}.rg-h small{font-size:13px;color:#b8c0d0;font-weight:500}.rg-k{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-bottom:12px}.rg-k div{background:#111729;border:1px solid #1f2740;border-radius:12px;padding:10px}.rg-k small{display:block;color:#b8c0d0;font-size:13px}.rg-k b{font-size:22px}' +
    '.rg-lg{display:flex;flex-wrap:wrap;gap:14px;font-size:14px;margin:4px 0 6px}.rg-lg i{display:inline-block;width:18px;height:4px;border-radius:2px;margin-right:6px;vertical-align:3px}.rg-svg g:hover circle{stroke:#fff}' +
    '.vl-gap{max-height:none !important}';

  css.textContent +=
    '.sr-tg{display:inline-flex;border:1px solid #ff7a1a;border-radius:999px;overflow:hidden;margin-right:10px}.sr-tg button{background:none;border:0;color:#b8c0d0;padding:6px 14px;font-size:14px;font-weight:700;cursor:pointer;font-family:inherit}.sr-tg button.on{background:#ff7a1a;color:#111}' +
    '.sr-bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:4px 0 10px}.sr-bar .lab{color:#b8c0d0;font-size:14px;margin-left:8px}.pjc .sr-v{min-width:1.6ch;text-align:center;font-size:15px}' +
    '.sr-mg{background:#1a2135 !important;border:1px solid #2b3550 !important;color:#dfe4ee !important;border-radius:9px !important;padding:5px 8px !important;font-size:14px !important;height:auto !important;width:auto !important;margin:0 0 0 8px !important;font-family:inherit !important}' +
    '#vl_root.vl-pit #vl_dpk{left:6px !important;right:6px;width:auto;max-width:none;box-sizing:border-box}.pit-tg{margin:0 0 10px}.pit-tg .sr-tg{display:flex;margin:0}.pit-tg button{flex:1}.sr-pc{width:100%;box-sizing:border-box;background:#1a2135;border:1px solid #ff7a1a;border-radius:9px;color:#fff;padding:9px 10px;font-size:16px;font-weight:700;font-family:inherit}' +
    '.pjc button[disabled],.sr-pkh button[disabled]{opacity:.45;cursor:default}.sr-pk{padding:10px 12px}.sr-pkh{display:flex;flex-wrap:wrap;gap:6px 8px;align-items:center}.sr-pkh h5{margin:0 6px 0 0}.sr-pkh h5 b{color:#ff9e5e}.sr-pkh .fo{border-color:#ff7a1a;color:#fff;font-weight:700}.sr-pkh .nm{color:#dfe4ee;font-size:14px;min-width:0}.sr-pkb{display:flex;flex-wrap:wrap;gap:6px 8px;margin:10px 0 8px}.sr-pkl{display:flex;flex-direction:column;gap:5px;max-width:620px}.sr-pkf{max-width:620px;margin-top:10px}.sr-pkf .rs-p{width:100%;padding:10px 12px;font-size:15px}.sr-pkf .rs-p[disabled]{opacity:.45;cursor:default}' +
    '.sr-pi{display:flex;align-items:center;gap:10px;width:100%;background:#141a2c;border:1px solid #3a4460;color:#b8c0d0;border-radius:9px;padding:8px 12px;font-size:15px;cursor:pointer;font-family:inherit;text-align:left}.sr-pi em{flex:none;font-style:normal;font-variant-numeric:tabular-nums}.sr-pi small{margin-left:auto}.sr-pi u{flex:none;text-decoration:none;color:#ffb070;font-weight:700;font-size:14px}.sr-pi u.no{color:#b8c0d0;font-weight:400}.sr-pks{display:flex;flex-wrap:wrap;gap:6px 8px;align-items:center;margin:0 0 10px}.sr-pks .st{display:inline-flex;max-width:100%}.sr-pks .st button:first-child{border-radius:9px 0 0 9px;min-width:0;overflow-wrap:anywhere;text-align:left}.sr-pks .st button+button{border-radius:0 9px 9px 0;border-left:0}.sr-pks input{background:#0b0f1a;border:1px solid #ff7a1a;border-radius:9px;color:#fff;padding:7px 10px;font-size:16px;font-family:inherit;width:200px;max-width:100%;box-sizing:border-box}.sr-pi i{flex:none;width:18px;height:18px;border-radius:5px;border:2px solid #6b7690;font-style:normal;font-size:13px;line-height:18px;text-align:center;box-sizing:content-box;color:transparent}.sr-pi.on{border-color:#ff7a1a;color:#fff}.sr-pi.on i{background:#ff7a1a;border-color:#ff7a1a;color:#111;font-weight:800}.sr-pi span{min-width:0;overflow-wrap:anywhere}.sr-pi small{font-size:13px;color:#b8c0d0;white-space:nowrap}' +
    '.rs-from{color:#a8f0b8;font-size:14px;margin:6px 0;line-height:1.5}.rs-from small{display:block;color:#b8c0d0;font-size:13px}.rs-from button{background:none;border:0;padding:0;color:#ff9e5e;font:inherit;text-decoration:underline;cursor:pointer}.rs-xn{margin:6px 0 0;font-size:13px}' +
    '.sr-xev{background:#141a2c;border:1px dashed #3a4460;border-radius:10px;padding:7px 10px;margin:0 0 10px;color:#b8c0d0;font-size:14px}.sr-xev b{color:#ff9e5e}' +
    '#vl_root table.sr-t th,#vl_root table.sr-t td{white-space:nowrap;vertical-align:middle}#vl_root table.sr-t th.sr-ev{white-space:normal;min-width:64px;max-width:96px;line-height:1.25;cursor:pointer}#vl_root table.sr-t th.sr-ev:hover{color:#ff7a1a}' +
    'table.sr-t th.sr-ev b{display:block;color:#fff;font-size:14px}table.sr-t th.sr-ev small{display:block;color:#9aa4b8;font-size:12px;font-weight:500}table.sr-t th.sr-ev i{display:block;font-style:normal;color:#7d8698;font-size:12px}' +
    'table.sr-t td.sr-sc b{color:#3ddc84;font-size:17px}table.sr-t td.sr-sc small{display:block;color:#9aa4b8;font-size:12px}table.sr-t th.sr-sc .sr-n{margin-top:4px}table.sr-t th.sr-sc .sr-n small{color:#b8c0d0;font-weight:600;padding-left:4px}.sr-hs{display:block;color:#9aa4b8;font-size:12px;font-weight:500}' +
    '#vl_root table.sr-t td.u b{color:#fff}#vl_root table.sr-t td.u small{color:#3ddc84;font-weight:800;font-size:13px}#vl_root table.sr-t td.sr-w b{color:#ffd54a}#vl_root table.sr-t td.x.sr-w b{color:#7d8698}table.sr-t td.na{color:#4a5266}.sr-wn{color:#ffd54a}table.sr-t tr.sr-o td{color:#8b93a6}table.sr-t tr.sr-sep td{color:#9aa4b8;font-size:13px;text-align:left !important;background:#0e1322}' +
    '.tp-mg{display:flex;flex-wrap:wrap;gap:6px 8px;align-items:center}.tp-mg .sr-mg{margin:0 !important;max-width:100%}#vl_root.vl-pit .tp-mg{margin:8px 0}#vl_root.vl-pit .tp-mg .sr-mg{width:100% !important;padding:8px !important}.tp-mg .rs-car{white-space:normal;text-align:left;overflow-wrap:anywhere}.tp-o{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center}.tp-o>span{display:inline-flex;align-items:center;gap:6px;color:#b8c0d0;font-size:14px}.tp-y{font-size:16px}.tp-r{display:flex;gap:6px;align-items:stretch;max-width:760px}.tp-r .sr-pi{min-width:0;flex:1}.tp-sg{display:inline-flex;flex:none}.tp-sg .rs-p:first-child{border-radius:9px 0 0 9px}.tp-sg .rs-p+.rs-p{border-radius:0 9px 9px 0;border-left:0}#vl_root.vl-pit .tp-r u.no{display:none}#vl_root.vl-pit .tp-r{flex-wrap:wrap;margin-bottom:5px}#vl_root.vl-pit .tp-r .sr-pi{flex:1 1 100%}#vl_root.vl-pit .tp-r .tp-sg,#vl_root.vl-pit .tp-r select{flex:1 1 100%;width:100% !important}#vl_root.vl-pit .tp-r .tp-sg .rs-p{flex:1;padding:8px}.pit-tg .sr-tg button{flex:1 1 auto;padding:7px 4px;white-space:nowrap}.tp-o.cl{gap:8px}.tp-o.cl .tx{color:#dfe4ee;font-size:14px}table.tp-t th:nth-child(2),table.tp-t td:nth-child(2){position:sticky;left:0;background:#141a2b;z-index:1}.tp-r select{flex:none;width:200px !important;height:auto !important;margin:0 !important;background:#1a2135 !important;border:1px solid #3a4460 !important;border-radius:9px !important;color:#dfe4ee !important;font-size:14px !important;padding:5px 6px !important;font-family:inherit !important}.tp-l .sr-pkl,.tp-l .sr-pkf{max-width:760px}' +
    'table.tp-t .tp-tot b{color:#3ddc84;font-size:19px}table.tp-t .tp-tot small{display:block;color:#ffd54a;font-size:12px;font-weight:700}table.tp-t .tp-up{color:#ff6b6b;font-weight:800}table.tp-t .tp-dn{color:#6aa9ff;font-weight:800}table.tp-t .tp-new{color:#ffd54a;font-weight:800;font-size:13px}#vl_root table.tp-t td.tp-tq small i{font-style:normal;color:#7fd4ff}#vl_root table.tp-t td.x b{color:#8b93a6}#vl_root table.tp-t td.x small{color:#8b93a6;text-decoration:line-through}table.tp-t td.po{color:#b8c0d0;font-size:13px}table.tp-t th.sr-ev em{display:block;font-style:normal;color:#7fd4ff;font-size:12px}table.tp-t tr.tp-g td{border-top:2px solid #3a4460}.tp-ru{margin:0;padding:0 0 0 20px}' +
    '.rs-min{white-space:nowrap}.sr-lg{color:#b8c0d0;font-size:13px;margin-top:8px;line-height:1.6}.rs-e em b.sr-me{display:inline;color:#ff7a1a}';

  css.textContent +=
    '.t3n{display:inline-block;min-width:26px;height:26px;line-height:26px;padding:0 3px;box-sizing:border-box;border-radius:13px;background:#d27cff;color:#111;font-weight:800;text-align:center}' +
    '#vl_root table.lt-left td.lt-d,#vl_root table.lt-left th:nth-child(2){text-align:left !important}' +
    '.vl-ls .t3c{border:1px solid #d27cff;border-radius:999px;padding:1px 8px}.vl-ls .t3c b{color:#d27cff}.vl-ls .t3c i{display:inline-block;width:10px;height:10px;border-radius:50%;background:#d27cff;margin-right:4px}';

  css.textContent +=
    '#vl_clpop .cp-m{background:#1d1430;border:1px solid #ff2bd6;border-radius:10px;padding:8px 10px;margin:8px 0;font-size:14px}#vl_clpop .cp-m small{color:#b8c0d0}#vl_clpop .cp-mc{display:inline-flex;align-items:center;gap:5px;border:1px solid #ff7a1a;border-radius:999px;padding:2px 4px;margin:0 4px}#vl_clpop .cp-mc button{width:28px;height:28px;border-radius:50%;border:0;background:#2a2f44;color:#fff;font-size:16px;cursor:pointer}#vl_clpop .cp-mc b{font-size:16px}' +
    /* qualifier standings: left and bigger than the graph (no driver), under the board above the graphs (driver picked); the picked driver orange */
    '#vl_root.vl-lx #vl_rb.vl-nosel #vl_lxL>#vl_qual,#vl_root.vl-lx #vl_rb.vl-nosel #vl_lxL>#vl_lxm{grid-column:1/-1;order:2}#vl_root.vl-lx #vl_rb.vl-nosel #vl_lxL>#vl_lxg{grid-column:1/-1;order:3}' +
    '#vl_root.vl-lx #vl_rb.vl-nosel #vl_qual .vl-qpair{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);gap:12px;align-items:start}#vl_root.vl-lx #vl_rb.vl-nosel #vl_qual .vl-qs{margin:0 !important;min-width:0}' +
    '#vl_root.vl-lx #vl_rb.vl-nosel #vl_qual .vl-qsc{--qh:none !important;max-height:none !important}#vl_root.vl-lx #vl_rb.vl-nosel #vl_qual .vl-qmore{display:none}' +
    '#vl_root.vl-lx #vl_qual table td{font-size:18px !important;padding-top:8px !important;padding-bottom:8px !important}#vl_root.vl-lx #vl_qual table th{font-size:14px !important}#vl_root.vl-lx #vl_rb.vl-lxsel #vl_qual table td{font-size:16px !important;padding-top:6px !important;padding-bottom:6px !important}' +
    '#vl_root.vl-lx #vl_rb.vl-lxsel:not(.vl-lxst) #vl_lxL>.tw{order:1}#vl_root.vl-lx #vl_rb.vl-lxsel.vl-hasq #vl_qual{display:block !important;order:2}#vl_root.vl-lx #vl_rb.vl-lxsel:not(.vl-lxst) #vl_lxL>#vl_lxg{order:3}' +
    '#vl_root.vl-lx #vl_qual tr.vl-qv td,#vl_root.vl-lx #vl_qual tr.vl-qv .vl-qn{color:#ff7a1a !important;font-weight:800}#vl_root.vl-lx #vl_qual tr.vl-qv td:first-child{box-shadow:inset 4px 0 0 #ff7a1a}';

  css.textContent +=
    '#vl_root.vl-lx #vl_rb th.c-lps,#vl_root.vl-lx #vl_rb th.c-llv{text-align:right;white-space:nowrap;line-height:1.2}#vl_root.vl-lx #vl_rb th.c-lps small,#vl_root.vl-lx #vl_rb th.c-llv small{display:block;color:#7d8698;font-weight:500;font-size:11px;text-transform:none;letter-spacing:0}' +
    '#vl_root.vl-lx #vl_rb td.c-lps{text-align:right;color:#b8c0d0;font-weight:500;font-variant-numeric:tabular-nums;white-space:nowrap}#vl_root.vl-lx #vl_rb td.c-llv{text-align:right;white-space:nowrap}#vl_root.vl-lx #vl_rb td.c-llv .lt{min-width:0;font-size:inherit !important;font-weight:700}#vl_root.vl-lx #vl_rb td.c-llv .lt:empty::before{content:"-";color:#8b93a6;font-family:inherit}' +
    '#vl_root.vl-lx:not(.vl-lxall) #vl_rb .c-lps{display:none}#vl_root.vl-lx #vl_rb .c-el{display:none !important}#vl_root.vl-lx #vl_rb td.c-l .ln{min-width:0}';

  css.textContent +=
    '#vl_root.vl-pit #vl_lxl .px-seg{margin:6px 0 8px}.pi-new{background:#12301f;border:1px solid #3ddc84;border-radius:10px;padding:7px 9px;font-size:14px;color:#c8f5d8;margin:4px 0 6px;cursor:pointer}';

  css.textContent +=
    '#vl_ovt{display:none;flex:1 1 0;min-width:0;align-self:stretch;flex-direction:column;justify-content:center;gap:3px;margin:0 14px;padding:2px 12px;border-left:1px solid #2a3350;border-right:1px solid #2a3350;font-size:15px;color:#dfe4ee;white-space:nowrap;overflow:hidden;box-sizing:border-box;position:relative;min-height:148px}#vl_ovt .ov-in{position:absolute;left:12px;right:12px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;gap:3px;min-width:0;overflow:hidden}' +
    '#vl_ovt .ov-h{font-size:13px;color:#9aa4b8}#vl_ovt .ov-g{display:grid;grid-template-columns:auto auto minmax(0,max-content) auto auto minmax(0,1fr);column-gap:8px;row-gap:3px;align-items:center;min-width:0}#vl_ovt .ov-r{display:contents}#vl_ovt .ov-g>.ov-r>*{height:22px;display:flex;align-items:center;min-width:0}#vl_ovt .ov-c,#vl_ovt .ov-b{gap:3px}#vl_ovt .ov-a{color:#9aa4b8}#vl_ovt .ov-l{color:#9aa4b8;min-width:34px}#vl_ovt .ov-n{color:#fff;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:block!important;line-height:22px}#vl_ovt .ov-r .vl-cn{margin:0}' +
    '#vl_ovt .ov-p{white-space:nowrap}#vl_ovt .ov-p em{font-style:normal;color:#3ddc84;font-weight:800}#vl_ovt .ov-b{color:#9aa4b8;display:flex;align-items:center;gap:3px;white-space:nowrap;overflow:hidden;min-width:0}#vl_ovt .ov-bn{color:#b8c0d0;font-size:14px;margin:0 3px 0 1px}' +
    '#vl_ovt .ov-r.mine .ov-n{color:#ffb070}#vl_ovt .ov-r.new .ov-l{box-shadow:inset 3px 0 #3ddc84;padding-left:6px}#vl_ovt .ov-e{color:#9aa4b8;line-height:22px}' +
    '#vl_root.vl-lx #vl_hdr.vl-hov>div:first-child{flex:0 1 auto;max-width:min(36%,560px);min-width:0}#vl_root.vl-lx #vl_hdr.vl-hov #vl_rnd{white-space:normal}' +
    '#vl_rb td.c-rem{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}.vl-rmc{color:#7fd4ff;font-weight:700}.vl-rmc.lo{color:#ff7a7a}.vl-rmc.wait,.vl-rmc.na{color:#9aa4b8;font-weight:500}' +
    '.rs-off{background:#2a2410;border:1px solid #ffd54a;color:#ffe9a3;border-radius:8px;padding:6px 8px;font-size:13px;margin-bottom:6px}' +
    /* 순위 그래프 (no driver picked): a third of the width, on the left */
    '#vl_root.vl-lx #vl_rb.vl-nosel #vl_lxL>#vl_lxg{justify-self:start;width:calc((100% - 28px) / 3)}' +
    /* v3.2.63 visual extras */
    '#vl_mapb,#vl_podb{display:none}#vl_root.vl-lx #vl_mapb,#vl_root.vl-lx #vl_podb{display:inline-flex;align-items:center;gap:5px;background:transparent;border:1px solid #2b3550;border-radius:8px;color:#c9d1e0;font-size:14px;font-weight:700;padding:3px 9px;cursor:pointer;margin-right:6px;white-space:nowrap}#vl_root.vl-pit #vl_mapb,#vl_root.vl-pit #vl_podb{display:none!important}#vl_mapb kbd{border:1px solid #3a4766;border-radius:4px;padding:0 5px;font-size:11px;color:#9aa4b8;background:none;box-shadow:none;font-family:inherit}#vl_mapb.on{border-color:#ff7a1a;color:#ff9a4a;background:rgba(255,122,26,.14)}' +
    '#vl_root.vl-lx #vl_rb.vl-nosel #vl_lxL>#vl_lxg.vl-g3{width:100%;justify-self:stretch;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;align-items:start}#vl_lxg.vl-g3>.vl-lxc{margin:0}' +
    '#vl_root [data-map]{min-height:60px}#vl_root .vl-mrow{display:flex;flex-direction:column;gap:6px}#vl_root .vl-mrow>[data-map]{width:100%;min-width:0}#vl_mside{min-width:0;font-size:14px;line-height:1.8;display:flex;flex-wrap:wrap;column-gap:14px}#vl_mside>div{white-space:nowrap}' +
    '#vl_root .vl-g2c{display:flex;gap:5px;margin:0 0 6px;flex-wrap:wrap}#vl_root .vl-g2c button{background:none;border:1px solid #3a4766;border-radius:14px;color:#c9d1e0;font-size:13px;padding:2px 10px;cursor:pointer}#vl_root .vl-g2c button.on{border-color:#ff7a1a;color:#ff9a4a;background:rgba(255,122,26,.12)}' +
    '#vl_mbig{display:none}#vl_root.vl-lx #vl_rb.vl-mapbig #vl_lxL>*:not(#vl_mbig){display:none!important}#vl_root.vl-lx #vl_rb.vl-mapbig #vl_mbig{display:block;grid-column:1/-1;min-width:0}#vl_mbig .vl-mbc{height:100%;box-sizing:border-box;display:flex;flex-direction:column;margin:0}#vl_mbig .vl-mbw{flex:1;min-height:0;overflow:hidden;display:flex;justify-content:center}#vl_root #vl_mbig svg{max-height:none!important;flex:none}#vl_mbig .vl-mbg{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:14px;height:100%}#vl_mbig .vl-mbr{margin:0;overflow:auto}' +
    '#vl_mbig h5{display:flex;align-items:baseline;gap:10px}#vl_root .vl-mdir{margin-left:auto;font-size:13px;color:#9aa4b8;cursor:pointer;white-space:nowrap}#vl_root .vl-mdir b{color:#ff9a4a}#vl_root table.vl-mrk{width:100%;border-collapse:collapse;font-size:17px}#vl_root table.vl-mrk td{padding:7px 6px;border-bottom:1px solid #1c2338;text-align:left;white-space:nowrap;cursor:pointer}' +
    '#vl_rb .vl-fire{font-size:15px;white-space:nowrap}#vl_rb .vl-fire small{font-size:12px;color:#9aa4b8;margin-left:1px}#vl_rb .vl-mv{font-weight:800;white-space:nowrap}#vl_rb .vl-mv.up{color:#3ddc84}#vl_rb .vl-mv.dn{color:#ff5a5a}' +
    '#vl_root.vl-lx #vl_hdr{position:relative}#vl_fl,#vl_finl{display:none}#vl_root.vl-lx #vl_fl{position:absolute;left:0;top:0;bottom:0;right:240px;z-index:6;align-items:center;justify-content:center;gap:10px;font-size:24px;font-weight:900;color:#fff;border-radius:10px 0 0 10px;background:linear-gradient(90deg,#4a1a72,#7a2fb0 30%,#7a2fb0 85%,rgba(122,47,176,0));white-space:nowrap;overflow:hidden}#vl_fl small{font-size:14px;font-weight:600;opacity:.85}#vl_root.vl-lx #vl_fl{cursor:pointer}' +
    '#vl_root.vl-lx #vl_finl{position:absolute;top:8px;bottom:8px;z-index:5;align-items:center;justify-content:center;background:#0d1222;border-radius:8px}#vl_finl span{font-size:24px;font-weight:900;letter-spacing:3px;padding:2px 16px;border:2px solid #fff;border-radius:8px;background:repeating-linear-gradient(45deg,#fff 0 10px,#111 10px 20px);color:#ff7a1a;text-shadow:0 0 6px #000,0 0 3px #000;white-space:nowrap;animation:vlfin 1s ease-in-out infinite}@keyframes vlfin{50%{opacity:.75}}' +
    '#vl_pod{display:none;position:fixed;inset:0;z-index:2147483600;background:rgba(0,0,0,.55);align-items:center;justify-content:center}#vl_pod .vl-pdb{width:min(780px,92vw);background:rgba(14,19,33,.98);border:2px solid #ff7a1a;border-radius:16px;padding:16px 22px;box-shadow:0 0 40px rgba(255,122,26,.3);color:#e8ecf4;cursor:pointer}' +
    '#vl_pod .vl-pdt{display:flex;align-items:baseline}#vl_pod .vl-pdt b{font-size:20px}#vl_pod .vl-pdt span{margin-left:auto;color:#9aa4b8;font-size:13px}#vl_pod .vl-pds{display:flex;align-items:flex-end;justify-content:center;gap:10px;margin:14px 0 10px}#vl_pod .vl-pdc{width:190px;text-align:center}#vl_pod .vl-pdc .nm{font-size:18px;font-weight:800}#vl_pod .vl-pdc .lt{font-size:14px;color:#c9d1e0}' +
    '#vl_pod .st{margin-top:6px;border-radius:8px 8px 0 0;display:flex;align-items:center;justify-content:center;font-weight:900}#vl_pod .vl-pd1{height:120px;font-size:46px;background:linear-gradient(#ffd54a,#c99a10);color:#2a1f00}#vl_pod .vl-pd2{height:86px;font-size:38px;background:linear-gradient(#c0c7d6,#7d869a);color:#1a1f2e}#vl_pod .vl-pd3{height:62px;font-size:32px;background:linear-gradient(#e0975a,#9a5a26);color:#2a1400}' +
    '#vl_pod .vl-pdg{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}#vl_pod .vl-pdk{background:#121829;border:1px solid #263049;border-radius:10px;padding:8px 10px;font-size:13px;color:#9aa4b8}#vl_pod .vl-pdk b{display:block;font-size:18px;color:#fff;margin-top:2px}#vl_pod .vl-pdk small{display:block;font-size:13px;color:#c9d1e0}#vl_pod .vl-pdk.me{border-color:#ff7a1a}' +
    '#vl_big .vl-gau{position:relative;height:10px;background:#1c2338;border-radius:5px;margin-top:7px;overflow:hidden}#vl_big .vl-gau i{position:absolute;left:0;top:0;bottom:0;border-radius:5px;transition:width .4s}#vl_big .vl-gau.hot i{animation:vlfin .7s ease-in-out infinite}';
  document.head.appendChild(css);

  /* ---------- UI ---------- */
  var root = document.createElement('div');
  root.id = 'vl_root';
  root.setAttribute('data-vl-ver', String(VER));
  root.innerHTML =
    '<div id="vl_panel">' +
    '<div id="vl_head"><div id="vl_brand"><img alt="" src="data:image/webp;base64,UklGRgwMAABXRUJQVlA4IAAMAADQMACdASpgAGAAPmEmj0UkIiEXi06EQAYEtgBdmdWFc+c83esP2/ftzbds85r9E/8D3Bf1M85D1nftn6if2b/Zb3sfSX/hvUG/s3+96xT0AP2x9NX2Nv3D/cr2lf/thUeivhf4o/WvtjyvIkHcP+s/Lf8qvkr/d+GPwr8lfgI/H/5n/hPyl/p37c8xDzX+p/7X8vvg4moZAHA0UAPzl6HP/T/qPQf9Nf973DP5j/Zv+P1/f2+9mn9jU3WdqvyicN6tl2+z/qYHuWG6QpwWx0VQ34RcKz8F6+hC8PX8/UOZny9Ppwa5/zBef5hB83Q0mCG70td2b6KkRR8YDGG1Nq6YaomTyIfln5BHvzuOEVRzjXQ/0UZXHKbZWv/suyhK+CNr9p7OKcUc0e5YqxCr2810GXaff+CmE1BoE9XmbAJisMtc3vA4+2vRVvZlMY+0i7uFkccrJbjR1viIAE4OQ1iGnhgfuj3WQt3t6wxA8+iFHNM0DW4rCdlEftR7w7pgU0afsQWVAIrbi9G+w2UtNAAA/v9WUpdrl4emCakQ1Ssw2Kat2utTZyqQuJ6fC1rGxA/ngyZRIGsf7+tz3R1JT6/878Hc/70g/wQZoJoJcN7qLa3RP2ecajGoUxev6oh6nSkWzKTS/cZsVi03y3H0xbAfrsbAjeDBwuISKvdqlpoWl65OJGlKUCbBoD6rNxvhBkSHyi4vpo4pd0alQ9N5e/KQmIE9SJqVJaMDiTSMYQMM1h03XlyNtXCnOUUIb9vfTF1mkJz9gzoh0bbGFMn7/GTwCPESf0yAzwsi+WN0fxeMlQ9IkVxmkEJYnBlm0mrt2VEozEqb+pl7EPT/v5v6em15CcsGyo7C6yMC4sBZUlCCVyLcGDeXkQGiR1Mz3vKRPgAylf92zRycE2gg9fasZba0un2vLXonPzPPHUpkyjaLw7ICqK1F7knIttpfRDrP6mNhGckUf3fqY2uvPLGKUrUDGX4iYxaDcck/8uoSuG15Ho3+sLkNsNjN2T9MHb2XDqzTDpuIaCOGshYXoaexL4KFI6E8gsZ6aetvyQLUPeAtkt3mP5//3pB/biv1/q3vz8NF/km8+qUFAXCjGIiM70R80mbqB6OsBtoX9JDSylXvlLCWYZ+yB2vXg//jQwuRSLkzGi5iVzBOATCL5bgNLh+lRIe/6M3TGNrjXIJ/wGvhtmSKMKqcarGowOf8ebAL/kT8+RwO4lv9zWmajh7/5/msf4JfNNCx1KnhzF7vbqNP85SOK1SmoEpnbiuzSv9n5VoYKF9qq17Ee9CUOJVyQTBkTL9C4z1XR3Tft4f769ACT84JXEbOZ+ublpIqSmoJtGqhD93fQxXXEMnHG6IaIHSeJdnZSpoXtVDbxrTuVee948TRCfUSld0GFmPY7V3dN+P+4f5WbdB+bdXtu3LLVWKp9SCdl+xrZRH72ic9gXt2a/ZiZMCFUOgF4kHqrFhToA/PRqKI/gjY+wyD8/TilM2bVtOgi3p/6hB2D8Zjv+JE4Yyb08YrQ6PsmAKAD5U+RFHCTMEuzMTN+tFgddCvisIjz6u8OF1DtaLn1GnzD26A0sltYuoL3bsXJnu0CudnoizAgsrTVqFxC+FQMWHOMEtsTygHiUCSTNstiSC2uTcKLjyW7EmA2G5juhza5IpXkndxvbKjmN8IOA0pwm9oYIBx4Bl0g5MkSaai9YDPjvh+PAcQg89z0QtBTvb3YkiEMbD0+hshCmItgub2BqHD7Jcl/F3qvD5RqfSpDF2U0Yzc1uyy/oyyIKmARaDbnAQRjGXzyynQWJdMaNq4lWh7xED7xSRaDC0LGK5TG0ChjKejpBUzK8JeGA9wMZ6a/1lVFtQHyWSzdOxxyn1GFP/4W5m2xopYLo+sqdM2ZqXN0VkMTnJ5qXvN7Hk5kv5jxnb4uamiIzbn1gPRGHx6Oozu22nhFle7JkV9YHdessQ2THYxaGFwqeqM1kWI/7NMnuvnecb+vOGS3pr3RocyFBKOM1EIArPlwVtZZK5g95uAwp6aVKqpapURqP8HpjE3bwX5qqJkyQ0z9RNJiiESsZY0Jf8bG9C72+RjkTShaQCYnPBp+c+BhwjQbcmCg2xUPkC9HdX/ie4R4OPt6iz5qsvLQVh7wnT/Ka5f5yvxOmEzo6fZzWENndSIuSFXmHrUzESQqN+IqvGjgDaoHxVfnwY1kLd7yiFmvkDOR0N/7yIygdZLdLOdlvPnIEmsavpsNtCrI4o4Mmk/seACzp6F0zpq2+y6YYNxsi8VMrNXbkFlcZjgHsdHIqmlPZyaQR/wa/ZQ9gdsbVF1m7MMVADbZOQijYFaUxw1pBQrGKUaQz/xNxXb5JEXQ7VdWw4J6AFq7R7JOwP+EWClU65q/pfZWKC59gMcCW/uCH5TkO1iS+ri/02iP+qpajn/f6nLt4Z1dmuU0A9OOAV58KZAXEbN/ElM7mzQlInMskjVEv++IzrAeRFXSyE21mzc7dtlvwdqP92dgd1Yu5nh4WYM7qc0ROUfD7IfInWbi91zOn6p/UfNZ/3hSv91dsaf+9ZtDfbN+yVbosFG5RsH1fjiGiUPfVtfdGgiojwu591a+wH5rmzDfvoIXOUv/1XbFKxWAAAivf59B+OzOioHV/+Ts+yGQoPBHkn6XHpr4uqiYOI95fwuuW2Y4ti8FSWxk1XQn6G3YLcPsRX5kdu4kzybyvWI8WdTVqU9GI3kOX+Cd0xtttJ7PH6/rRfj7lcG3U/ix1HHRXJkV1kwu7fJQfEgIgEuqLqYmIDpXfeNyqffsNhQiGlFPg9j/22lqPmRUKayhlfUcpmwqb8goKqHEdXiIMJZFlqLaKps7+WvP9rKHZHq63dWagEBLsON6Z4YPsLjFfrZkC4MZgnsPcEfqTc8PT3u1YN4oJVJPYHQv+l2Qsp+ALFLX1yTRkL/5q7osgk6iFkUp0/yLdFDVjcvwnZGmu4e40Z9bAKYvQ8YVl8KvYCsIxoHGYa35opzeYxAbh1PNGuj4TB9Wo/erXl+4qu9b8d/FwYZboq/pHavnUj6JhReEHPtYGDKsg0LBkozrBSE8g4J0dsZco50vCrcf/CqH4ZeF27/kG84ewE0zRnR9rkACNCjpCAtIAFU/uzppebPaqzT/RZcoJq4kPmnSSfibfmCOsfwDWgbJn4hmgovfUU7cajttdn8eHnWU+pytWPtfCHDI+lHcmr5nhmtWGQQ/3RB6AQ035+VkGP242LbPlSD0CgnZw+9yLgvc7//Wrxu5S6uzk6CXtmYrOTicAZejCpfzQVxsaGnZI2luyfXSFEC80N7s8m+O51Xj/Ru69QdPnEbG0R8tszVLa0EHR9v7hLLyxQjSQraiHcpnfxDJB1Kfzh2A1NvsNlk3ywJs/2qZtPPGvEG1nQ90iu67txRGLvJX+N5/4M7uaPdig0JgVeS/kosu2f4WLM8ixq1QUsRWlYEfVLu04bicMZjo5Sxn6HSQrQo9ERxwfzMQXv2F0trsX4Cxsk3NZ1uM12w+GDyw8YxstNp11M6n6tKz8HgcteQZDIjxGV9pXZypwMEaLgb0OaeGgEzamRLU/WqGXmPZMP71PNNqXpFQbccWOByFbc/J7wnnsXvrX9c2kqnT7u567RRH3NaMhsLEAHZgUtFdwwb0TJs7x5tsRR7lWMlbTpSWAkPBEfCfkDIZMaX9oJNa8S4o4yN6dRwnisxbtgr+hEQTqNgq9owkM1bSGhXYzfqboRCL3zSlgcc76tsdGt7X1lj/ZddOawVinVxpiuV7ikcMFi4ps7IdrHSna/oGk72FAbISoICOFZNChRXOfbfAWWwj9fxqTKe5BHZRLQaqgZ0GpiMotONB+dsfL4TalAnaSdukYyjqfmsKRWRQmDkalut86D4MdeOu3o1OsSsYxXFKDABvCltHP/aSDhxWdBWhbE9Lr27bAj/A4lM7/lGjn9CfBUyCfoqr42J45IqhRB3BfuYkVf7U30gt5OAZFm66z783xbC3l9qPYarhPtYRSTUXkGvPe5DJyQ7Up82hG/ikq+cLk30+IUuX1mLByToIuzqm6pOz/uXBEABEJCjsHxlzd5IWrcZi5Il2kdo/Ut2VOhHgAA="><div><b>LAP <i>X</i><em>Pit</em></b><small>Live · Results · Practice</small></div></div><button id="vl_pittk" title="트랙 바꾸기"></button><button class="tab" data-tab="board">🏁<span class="vl-tn"> 레이스</span><span class="vl-tl"> 보드</span><span class="vl-lxn">Live Race</span></button><button class="tab" data-tab="res" id="vl_tres">📋<span class="vl-tn"> 결과</span><span class="vl-lxn">대회 결과</span></button><button class="tab" data-tab="main" id="vl_tmain" style="display:none">🏆<span class="vl-tn"> 메인</span><span class="vl-lxn">오늘 메인</span></button><button class="tab" data-tab="prac">📊<span class="vl-tn"> 연습</span><span class="vl-tl"> 기록</span><span class="vl-lxn">연습 기록</span></button><button class="tab" data-tab="tire" id="vl_ttire">🛞<span class="vl-tn"> 타이어</span><span class="vl-lxn">타이어</span></button><span id="vl_lxsp"></span><button class="tab" data-tab="set">⚙<span class="vl-tn"> 설정</span><span class="vl-lxn">설정</span><i id="vl_upddot" title="새 버전이 있어요 — 설정 › 일반 › 업데이트"></i></button>' +
    '<span id="vl_zm" title="화면 확대/축소"><i>🔍</i><button data-zs="-1" title="작게">−</button><button id="vl_zv" title="눌러서 퍼센트 고르기">100%</button><button data-zs="1" title="크게">+</button><span id="vl_zl"></span></span>' +
    '<button id="vl_go"></button><span class="vl-tsep"></span><button class="tab vl-tkb" data-tab="trk" title="트랙 바꾸기 — 눌러도 바로 이동하지 않아요">📍<span class="vl-tn"> 트랙</span><span class="vl-lxn">트랙</span></button><span id="vl_net" style="display:none"></span><button id="vl_fs" title="전체 화면"></button><span id="vl_min" title="접기">─</span><div id="vl_sdrv" data-dpk="1"></div><div id="vl_tools"></div><button id="vl_navdrv" data-dpk="1" title="선수 찾기 · S">🏎</button><button id="vl_navzm" title="확대 · 축소 (+ −)">🔍</button><button id="vl_navt" title="메뉴 접기 · M"></button><div id="vl_lxft"></div></div><button id="vl_navf" title="메뉴 열기 · M">☰</button><div id="vl_nave"></div>' +
    '<div id="vl_unl">🔊 화면을 한 번 누르면 음성이 켜져요</div>' +
    '<div id="vl_warn" style="display:none;background:#5a1414;color:#ffd2d2;font-size:12px;line-height:1.45;padding:8px 12px;border-bottom:1px solid #7a2020"></div>' +
    '<div id="vl_body">' +
    
    '<div id="vl_tab_board"><div id="vl_rb">' +
    '<div class="hdr" id="vl_hdr"><div style="min-width:0"><div style="display:flex;align-items:baseline;gap:10px;flex-wrap:wrap"><div class="cls" id="vl_cls">LIVE</div>' +
    '<div style="white-space:nowrap"><span class="sub2 vl-hl vl-hl-rem">남은 시간</span><span class="clk" id="vl_rem">0:00</span></div>' +
    '<button id="vl_passb" title="통과 알림음 켜기/끄기">🔕</button><button id="vl_mapb" title="트랙 지도 크게 보기 (단축키 T)">🗺 지도 <kbd>T</kbd></button><button id="vl_podb" title="이번 레이스 시상대 다시 보기" style="display:none">🏆</button><div id="vl_fuel"><button id="vl_fbtn" title="주유 타이머 켜기/끄기">⛽</button><span id="vl_fbox"></span><button id="vl_freset" title="수동 리셋 — 지금 주유 (다음 라인 통과 때 피트 타임 계산)">↺</button></div><button id="vl_bigb" title="내 선수 크게 보기 ↔ 표 보기">👤 크게</button></div><div class="sub2" id="vl_rnd"></div><button id="vl_clchip" data-clp="1"></button></div>' +
    '<div style="text-align:right" id="vl_elab"><div class="sub2 vl-hl vl-hl-ela">경과 시간</div><div class="clk" id="vl_clk"></div></div></div>' +
    '<div id="vl_pitin"><div class="pi-cls" id="vl_picls"></div><div id="vl_pistrip"></div><div class="pi-row"><input id="vl_piq" type="search" autocomplete="off" placeholder="선수 한 명 · 이름 또는 초성 (예: ㄴㅎ)"><button id="vl_piadd">등록</button></div><div id="vl_pisug"></div><div id="vl_pichip"></div><div id="vl_pifuel"></div><div id="vl_pitire"></div><div id="vl_piempty"></div></div>' +
    '<div id="vl_tms"></div><div id="vl_ovt"></div><div id="vl_mstrip"></div><div id="vl_lxR"><div id="vl_big"></div><div id="vl_lxl"></div></div><div id="vl_lxL"><div class="tw"><table><thead id="vl_rbh"></thead><tbody id="vl_rbb"></tbody></table></div><div id="vl_lxg"></div>' +
    '<div id="vl_qual"></div><div id="vl_lxm"></div>' +
    '<div class="lgd"><span id="vl_lgfin" style="display:none">🏁 (진행 중 칸) 완주 · 남은 시간 0 뒤 통과</span><span><i style="background:#2b250f;outline:1px solid #ffd54a"></i>안내 중인 선수</span><span><i style="background:#17351f"></i>방금 통과</span><span><b class="pb">하늘색</b> 개인 베스트</span><span><b class="rf">보라</b> 레이스 최고</span><span><b style="color:#ffb74d">+1L</b> Behind 랩 차이</span><span id="vl_lgcl"><i id="vl_lgclc" class="vl-cbk">↑</i>접전 (뒤 선수 → 앞 선수, 설정한 초 이내)</span><span id="vl_lgpc"></span><span id="vl_lgbd">Behind <b class="pu">줄어듦</b>/<b class="pd">늘어남</b> (변한 초)</span></div>' +
    '<div id="vl_team"></div>' +
    '<div id="vl_gbar"><span>그래프</span><button class="gch" data-g="pos">순위</button><button class="gch" data-g="lap">랩타임</button><button class="gch" data-g="avg">평균 랩</button><button class="gch" data-g="list">랩타임 표</button>' +
    '<span id="vl_ghint" style="margin-left:4px"></span></div>' +
    '<div id="vl_gsel"><button class="gch" id="vl_gall">전체 선택</button><button class="gch" id="vl_gclr">선택 해제</button></div>' +
    '<div id="vl_glg"></div><div id="vl_glaps"></div><div id="vl_graphs"></div>' +
    '</div></div></div>' +
    '<div id="vl_tab_main" style="display:none"><div id="vl_main"></div></div>' +
    '<div id="vl_tab_tire" style="display:none"><div id="vl_tire"></div></div><div id="vl_tab_res" style="display:none"><div id="vl_res"></div></div><div id="vl_tab_my" style="display:none"><div id="vl_my"></div></div>' +
    '<div id="vl_tab_trk" style="display:none"><div id="vl_th"></div><div id="vl_tk"></div></div>' +
    '<div id="vl_tab_set">' +
    '<div class="vlver"><span><b>LAP X</b> v' + VERSION + '</span><span>Made by <b>NAMO</b></span></div>' +
    '<div class="gtools"><button class="pb2" id="vl_gopen">모두 펼치기</button><button class="pb2" id="vl_gclose">모두 접기</button></div>' +
    '<div class="sec grp" data-g="voice"><div class="gh"><span class="ar"></span><span class="sech">🗣 보이스 알림</span><span class="gs" id="vl_gs_voice"></span><label class="gsw" title="이 그룹 기능 전체 켜기/끄기"><input type="checkbox" id="vl_voiceOn"><i></i></label></div><div class="gb">' +
    '<div id="vl_drvsec"><div class="sub"><span>안내할 선수 체크 · 불러줄 이름</span><span id="vl_cnt"></span></div>' +
    '<input id="vl_dq" type="search" placeholder="선수 검색 — 이름·초성(ㄱㄴㅎ)·부를 이름">' +
    '<div class="vl-favs" id="vl_dfav"></div>' +
    '<div id="vl_drv"></div>' +
    '<details><summary>이름/번호로 직접 추가</summary>' +
    '<div style="margin:4px 0">목록에 없는 선수는 이름 일부나 번호로 (쉼표 구분 · <b>번호=호칭</b>)</div>' +
    '<textarea id="vl_t" rows="2" placeholder="예: 1234=남호, 12"></textarea></details></div>' +
    '<div id="vl_drvpit">선수는 <b>라이브</b> 탭 맨 위 입력 칸에서 고르세요 (이름 · 초성 · 대소문자 상관없음)</div>' +
    '<div class="sub"><span>읽어 줄 내용</span></div>' +
    '<div class="grid">' +
    '<label class="ck"><input type="checkbox" id="vl_all">전체 선수</label>' +
    '<label class="ck"><input type="checkbox" id="vl_lap">랩 수</label>' +
    '<label class="ck"><input type="checkbox" id="vl_time">랩타임</label>' +
    '<label class="ck"><input type="checkbox" id="vl_best">베스트 알림</label>' +
    '<label class="ck" title="랩타임 뒤에 베스트와의 차이 · 베스트를 새로 내면 얼마나 줄었는지"><input type="checkbox" id="vl_delta">베스트와 차이 <small style="color:#999">(+0.4)</small></label>' +
    '</div>' +
    '<div class="gap"><label><input type="checkbox" id="vl_nmulti">이름은 <b>안내 선수가 2명 이상</b> 함께 달릴 때만 부르기</label>' +
    '<div class="lim"><span style="color:#999">1명이면 이름 없이 “23.4” · 2명 이상이면 “남호, 23.4” · 선수 줄의 ‘이름’ 체크를 끈 선수는 항상 안 부름 · 알림음을 고른 선수는 1명이어도 🔔 먼저</span></div></div>' +
    '<div class="gap"><label><input type="checkbox" id="vl_selkeep">선수를 <b>해제해도 알림음·부를 이름 기억</b></label>' +
    '<div class="lim"><span style="color:#999">다시 체크하면 같은 알림음으로 · 끄면 해제할 때 그 선수 설정을 지움 · 기억된 선수는 목록에 🔔 표시</span></div>' +
    '<label style="margin-top:6px"><input type="checkbox" id="vl_toneauto">새로 체크한 선수에게 <b>안 겹치는 알림음 자동 지정</b></label>' +
    '<div class="lim"><span style="color:#999">2명 이상 함께 안내할 때 소리만 듣고도 누구인지 구분 · 기억된 알림음이 있으면 그걸 씀</span></div></div>' +
    '<div class="sub"><span>연습 주행 시간</span></div>' +
    '<div class="gap"><label><input type="checkbox" id="vl_run">예상 시간(<b class="vl-rpj" style="color:#7fd4ff"></b>)이 지나면 알림</label><div class="lim" style="color:#999;font-size:13px">시간 = 라이브 랩 표 · 연습 기록의 “예상 [− N분 +]”에서 바꿈</div><label style="display:none">주행 시간이 <input type="number" id="vl_rmin" min="0" max="120" style="width:56px;background:#111;color:#fff;border:1px solid #444;border-radius:6px;padding:3px 6px;font-size:15px">분 <input type="number" id="vl_rsec" min="0" max="59" style="width:56px;background:#111;color:#fff;border:1px solid #444;border-radius:6px;padding:3px 6px;font-size:15px">초 지나면 알림</label>' +
    '<div class="lim"><label><input type="checkbox" id="vl_runsum">요약도 함께 <small style="color:#999">(“베스트 22.9초, 평균 23.4초, 0.5초 이내 70퍼센트”)</small></label></div>' +
    '<div class="lim" style="flex-wrap:wrap">알림 문구 <input type="text" id="vl_rword" style="width:120px;background:#111;color:#fff;border:1px solid #444;border-radius:6px;padding:3px 6px;font-size:15px"></div>' +
    '<details class="inf"><summary>ⓘ 설명</summary><div>안내 중인 선수의 경과 시간 기준, 그 시간이 지난 뒤 첫 라인 통과 때 한 번 · Open Practice에서만 (예선·결승 등 경기에서는 알리지 않음)</div></details></div>' +
    '<div class="sub"><span>목소리</span></div>' +
    '<div style="display:flex;align-items:center;gap:8px;font-size:14px;margin-bottom:8px;flex-wrap:wrap">음성<select id="vl_voice" style="background:#111;color:#fff;border:1px solid #444;border-radius:6px;padding:4px;font-size:15px"><option value="def">기본 (현재 음성)</option><option value="f1">여성 1 · 또렷하게</option><option value="f2">여성 2 · 밝고 높게</option><option value="f3">여성 3 · 차분하게</option></select><span id="vl_vinfo" style="color:#999;font-size:12px"></span></div>' +
    '<div style="display:flex;align-items:center;gap:8px;font-size:14px">속도<input type="range" id="vl_rate" min="0.6" max="2" step="0.1" style="flex:1;accent-color:#ff7a1a"><span id="vl_rv" style="width:28px"></span></div>' +
    '<div style="display:flex;align-items:center;gap:8px;font-size:14px;margin-bottom:8px">랩타임 소수점<select id="vl_dec" style="background:#111;color:#fff;border:1px solid #444;border-radius:6px;padding:4px;font-size:15px"><option value="0">0자리 (23초)</option><option value="1">1자리 (23.6초)</option><option value="2">2자리 (23.69초)</option><option value="3">3자리 (23.698초)</option></select><span style="color:#999;font-size:12px">아래는 버림</span></div>' +
    '<div style="display:flex;align-items:center;gap:8px;font-size:14px;margin-bottom:8px">앞뒤 여유<select id="vl_pad" style="background:#111;color:#fff;border:1px solid #444;border-radius:6px;padding:4px;font-size:15px"><option value="0">없음</option><option value="1">짧게</option><option value="2">보통</option><option value="3">길게</option></select><span style="color:#999;font-size:12px">앞뒤가 잘리면 늘리세요</span></div>' +
    '<div style="display:flex;align-items:center;gap:8px;font-size:14px;margin:4px 0">알림음 크기<input type="range" id="vl_tvol" min="20" max="100" step="5" style="flex:1;accent-color:#ff7a1a"><b id="vl_tvv" style="width:44px"></b><button class="pb2" id="vl_tvt" title="알림음 들어 보기">▶</button></div>' +
    '<div class="lim" style="margin:0 0 8px"><span style="color:#999">음성 크기는 그대로 · 알림음(띵·선수별 소리·통과 알림음)만</span></div>' +
    '<div class="sub"><span>여러 명이 함께 지나갈 때</span></div>' +
    '<div class="gap"><label><input type="checkbox" id="vl_vmerge">1.5초 안에 함께 지나가면 <b>한 문장으로 묶어서</b></label>' +
    '<div class="lim"><span style="color:#999">“남호 23.4, 형준 23.6” · 끄면 한 명씩 차례로(앞 안내가 끝난 뒤 다음)</span></div>' +
    '<label style="margin-top:6px"><input type="checkbox" id="vl_vlatest">안내가 밀리면 <b>지난 랩은 건너뛰고 최신 랩만</b></label>' +
    '<div class="lim"><span style="color:#999">같은 선수의 안내가 기다리는 중에 다음 랩이 오면 새 랩으로 바꿈</span></div></div>' +
    '<button id="vl_test">🗣 음성 테스트</button>' +
    '<div id="vl_hint"></div>' +
    '<div id="vl_vstat" class="vl-vstat"></div>' +
    '<div id="vl_vlog" class="vl-vlog"></div>' +
    '</div></div>' +
    '<div class="sec grp" data-g="race"><div class="gh"><span class="ar"></span><span class="sech">🏎 레이스 기능</span><span class="gs" id="vl_gs_race"></span><label class="gsw" title="이 그룹 기능 전체 켜기/끄기"><input type="checkbox" id="vl_raceOn"><i></i></label></div><div class="gb">' +
    '<div class="sub"><span>LAPS (랩 수 칸)</span></div>' +
    '<div class="gap"><label><input type="checkbox" id="vl_lpass">LAPS에 통과 시각 표시 <small style="color:#999">(그 랩을 지난 레이스 시간 · Open Practice와 좁은 화면에서는 자동으로 숨김)</small></label></div>' +
    '<div class="gap"><label><input type="checkbox" id="vl_llive">LAPS에 진행 중 랩 시간 표시 <small style="color:#999">(예: 12랩 0:14.2 · 라인을 지난 뒤 흐른 시간)</small></label>' +
    '<div class="lim" style="flex-wrap:wrap">평소 <input type="color" id="vl_lvok" class="vlcol"> · 베스트 <input type="number" id="vl_lvs" min="0" max="30" step="0.1" style="width:60px;background:#111;color:#fff;border:1px solid #444;border-radius:6px;padding:3px 6px;font-size:15px">초 전부터 <input type="color" id="vl_lvnr" class="vlcol"> · 베스트를 넘으면 <input type="color" id="vl_lvov" class="vlcol"></div>' +
    '<details class="inf"><summary>ⓘ 설명</summary><div>그 선수의 베스트 랩(F:) 기준 · 페이지를 연 뒤 첫 통과 전에는 “-” · 레이스가 끝나면 멈춤 · 끄면 LAPS는 숫자만</div></details></div>' +
    '<div class="sub"><span>🏁 레이스 종료</span></div>' +
    '<div class="gap"><label><input type="checkbox" id="vl_fin">남은 시간이 끝난 뒤 라인을 통과한 선수의 「진행 중」 칸에 🏁 표시</label>' +
    '<div class="lim"><label><input type="checkbox" id="vl_finsay">안내 선수가 끝나면 음성 알림</label></div>' +
    '<div class="lim">알림 문구 <input type="text" id="vl_finw" style="width:140px;background:#111;color:#fff;border:1px solid #444;border-radius:6px;padding:3px 6px;font-size:15px"> <label><input type="checkbox" id="vl_finpos">최종 순위도 함께 <small style="color:#999">(“레이스 종료, 3등”)</small></label></div>' +
    '<details class="inf"><summary>ⓘ 설명</summary><div>남은 시간이 0 아래(마이너스)로 내려간 뒤 처음 라인을 통과하면 그 선수는 끝 · 마지막 랩 안내 뒤에 이어서 말하고 그 뒤 랩은 안내하지 않음 · 끝난 선수끼리는 접전 화살표 없음 · Open Practice에서는 표시·알림 없음</div></details></div>' +
    '<div class="sub"><span>🏆 메인전</span></div>' +
    '<div class="gap"><label><input type="checkbox" id="vl_msay">메인전 음성 — 범프권 진입·밖, “A메인 진출 · N번 그리드”, 전동 “종합 N등”</label>' +
    '<div class="lim"><span style="color:#999">오늘 대회에 메인 출전표(Main Events)가 있으면 🏆 메인 탭이 생겨요</span></div></div>' +
    '<div class="sub"><span>⏱ 남은 시간 알림</span></div>' +
    '<div class="gap"><label><input type="checkbox" id="vl_remon">남은 시간을 음성으로 알림 <small style="color:#999">(안내 선수가 달리는 경기에서만 · Open Practice 제외)</small></label>' +
    '<div class="lim" id="vl_remat">' + [180, 120, 60, 30, 10].map(function (t) { return '<label><input type="checkbox" data-rt="' + t + '">' + (t >= 60 ? t / 60 + '분' : t + '초') + '</label>'; }).join(' ') + '</div></div>' +
    '<div class="gap"><label><input type="checkbox" id="vl_tqsay">🏆 예선에서 <b>예상 등수</b>도 함께 말하기</label>' +
    '<div class="lim">1등 문구 <input type="text" id="vl_tqword" style="width:140px;background:#111;color:#fff;border:1px solid #444;border-radius:6px;padding:3px 6px;font-size:15px"> <span style="color:#999">2등부터 “N등 예상” · 🏁 레이스 종료 때도 “예선 N등 예상” · 안내 선수가 2명 이상이면 이름도</span></div></div>' +
    '<div class="gap"><label>🏆 종합 예상 순위 알림 <small style="color:#999">(예선 · 메인전 · 범프권)</small></label><div class="lim"><select id="vl_ovwhen" style="max-width:100%;background:#111;color:#fff;border:1px solid #444;border-radius:6px;padding:3px 6px;font-size:15px"><option value="end">남은 시간 · 종료 때만</option><option value="chg">순위 바뀔 때도</option></select></div></div>' +
    '<div class="sub" id="vl_gapsec"><span>📏 차이 안내 · Behind · 접전</span></div>' +
    '<div class="sub2">🔊 음성</div>' +
    '<div class="gap"><label><input type="checkbox" id="vl_gl">1등일 때 → 2등과의 차이</label>' +
    '<div class="lim">최대 <select id="vl_gln"><option value="0">같은 랩만</option><option value="1">1랩</option><option value="2">2랩</option><option value="3">3랩</option><option value="4">4랩</option><option value="5">5랩</option></select> 차이까지 안내</div></div>' +
    '<div class="gap"><label><input type="checkbox" id="vl_ga">2등 아래일 때 → 앞차와의 차이</label>' +
    '<div class="lim">최대 <select id="vl_gan"><option value="0">같은 랩만</option><option value="1">1랩</option><option value="2">2랩</option><option value="3">3랩</option><option value="4">4랩</option><option value="5">5랩</option></select> 차이까지 안내</div></div>' +
    '<div class="gap"><label><input type="checkbox" id="vl_gbh">뒤차가 접전 기준(자동)<input type="hidden" id="vl_gbs">초 안으로 붙으면 “뒤차 0.4초”</label></div>' +
    '<div class="gap"><label><input type="checkbox" id="vl_posc">순위가 바뀐 랩에 “3등으로 올라감 / 내려감”</label></div>' +
    '<div class="sub2">🖥 화면 — Behind 칸 · 접전</div>' +
    '<div class="gap"><label><input type="checkbox" id="vl_bhdc"><span>Behind 변화 표시 — 앞차와 차이가 줄면 <b class="pu">초록</b>, 늘면 <b class="pd">빨강</b>, 괄호 안에 변한 초</span></label></div>' +
    '<div class="gap"><label><input type="checkbox" id="vl_cl">Behind가 <b id="vl_clnow" style="color:#ff7ae6">자동</b> 이내면 쫓는 선수 → 앞 선수로 네온 화살표 표시<input type="hidden" id="vl_clpct"><input type="hidden" id="vl_cls2"></label><div class="lim" style="color:#999">접전 기준 %와 시작 시간은 Live Race 위 ⚡ 접전 칩을 눌러서 바꿔요 · Open Practice에서는 Behind 칸·접전 색·차이 안내 음성 모두 꺼짐</div>' +
    '<div class="lim">색 <input type="color" id="vl_clc" style="width:44px;height:28px;padding:0;border:1px solid #444;border-radius:6px;background:#111;cursor:pointer"><span style="color:#999">기본 네온 핑크 · Behind 숫자도 이 색 · 같은 랩일 때만 · P 순서로 볼 때 화살표</span></div>' +
    '<input type="hidden" id="vl_cla"></div>' +
    '<div class="gap"><label><input type="checkbox" id="vl_gcshow">💬 접전 차이 변화 — 👤 크게 보기 앞차·뒤차 카드에 “0.2초 줄임 / 다가옴”</label>' +
    '<div class="lim"><label><input type="checkbox" id="vl_gcsay">🔊 짧게 음성으로도 (“앞차 0.2 줄임”, “뒤차 0.2 다가옴”)</label></div>' +
    '<div class="lim"><input type="number" id="vl_gcmin" min="0" max="2" step="0.01" style="width:64px;background:#111;color:#fff;border:1px solid #444;border-radius:6px;padding:3px 6px;font-size:15px">초보다 작은 변화는 무시 <span style="color:#999">· 접전(위 기준)일 때만</span></div></div>' +
    '<div class="sub"><span>앞차 통과 알림음</span></div>' +
    '<div class="gap"><label><input type="checkbox" id="vl_ding"><span>안내 중인 선수의 <b>앞차</b>가 라인을 통과하면 알림음</span></label>' +
    '<div class="lim">소리 <select id="vl_tone" style="background:#111;color:#fff;border:1px solid #444;border-radius:6px;padding:4px;font-size:15px">' + toneOpts() + '</select>' +
    '<button id="vl_dingt" style="background:#333;color:#fff;border:0;border-radius:6px;padding:5px 10px;cursor:pointer">🔔 소리 테스트</button><span style="color:#999">안내 중에만 울립니다</span></div></div>' +
    '<div class="sub" style="margin-top:12px"><span>주유 타이머 · 피트 타임</span></div>' +
    '<div class="gap"><label><input type="checkbox" id="vl_fon">주유 타이머 사용 <small style="color:#999">(레이스 보드 ⛽ 버튼으로도 켜고 끔)</small></label>' +
    '<div class="lim" style="flex-wrap:wrap">주유 시간 <input type="number" id="vl_fmin" min="0" max="60" style="width:56px;background:#111;color:#fff;border:1px solid #444;border-radius:6px;padding:3px 6px;font-size:15px">분 <input type="number" id="vl_fsec" min="0" max="59" style="width:56px;background:#111;color:#fff;border:1px solid #444;border-radius:6px;padding:3px 6px;font-size:15px">초</div>' +
    '<div class="lim" style="flex-wrap:wrap">알림 문구 <input type="text" id="vl_pword" style="width:120px;background:#111;color:#fff;border:1px solid #444;border-radius:6px;padding:3px 6px;font-size:15px"><span style="color:#999">2바퀴 뒤 남은 주유 시간이 마이너스가 될 것 같으면 알림</span></div>' +
    '<div class="lim" style="flex-wrap:wrap">목표 피트 타임 <input type="number" id="vl_ptgt" min="1" max="120" step="0.5" style="width:56px;background:#111;color:#fff;border:1px solid #444;border-radius:6px;padding:3px 6px;font-size:15px">초 · 이내 <input type="color" id="vl_pfast" class="vlcol"> 넘으면 <input type="color" id="vl_pslow" class="vlcol"></div>' +
    '<div class="lim" style="flex-wrap:wrap">폰더 라인 위치 <select id="vl_fline" style="background:#111;color:#fff;border:1px solid #444;border-radius:6px;padding:4px;font-size:15px;max-width:100%"><option value="0">피트보다 앞 — 라인을 지나서 피트로 들어감</option><option value="1">피트보다 뒤 — 주유하고 나오면서 바로 라인 통과</option></select></div>' +
    '<details class="inf"><summary>ⓘ 설명</summary><div>안내 중인 선수의 남은 주유 시간을 레이스 보드 남은 시간 옆에 줄여 가며 보여줍니다(0초 아래는 마이너스). <b>피트보다 앞</b>: 알림 뒤 라인 통과 = 주유 시작, 그다음 통과 = 주유 끝 — 그 랩 − 보통 랩 = 피트 타임, 주유 시간에서 (그 랩 − 피트 타임)을 뺀 값부터 다시 줄어듦. <b>피트보다 뒤</b>: 알림 뒤 첫 통과 랩에 피트가 들어 있음 — 그 랩 − 보통 랩 = 피트 타임, 주유 시간 그대로 다시 시작. ↺ 버튼 = 지금 주유(수동 리셋), 다음 통과 때 피트 타임 계산</div></details></div>' +
    '<div class="sub"><span>🏆 예선 순위</span></div>' +
    '<div class="gap"><label><input type="checkbox" id="vl_qon">예선 레이스에서 레이스 보드 아래 예선 순위 표시 <small style="color:#999">(LiveRC 결과 + 지금 레이스 페이스로 예상)</small></label>' +
    '<div class="lim" style="flex-wrap:wrap">TQ·순위 방식 <select id="vl_qmode" style="background:#111;color:#fff;border:1px solid #444;border-radius:6px;padding:4px;font-size:15px;max-width:100%"><option value="auto">자동 — 대회에 LiveRC “Qual Points” 표가 있으면 포인트, 없으면 베스트</option><option value="best">베스트 랩/시간 — 모든 예선 중 가장 좋은 랩/시간</option><option value="points">포인트 — 대회 규칙 자동(그 전엔 1등 0 · 2등 2 · 3등 3 …, 적은 순)</option></select></div>' +
    '<details class="inf"><summary>ⓘ 설명</summary><div><b>베스트 랩/시간</b>: 모든 예선 라운드 중 각자 가장 좋은 기록(랩 많은 순 → 시간 짧은 순)으로 순위. <b>포인트</b>: 라운드마다 그 클래스 모든 선수를 랩/시간으로 줄 세워 등수별 포인트, 합계로 순위 · 동점이면 모든 예선 중 최고 랩/시간. 1라운드 결과가 올라오면 LiveRC의 이 대회 “Qual Points” 표에서 등수별 포인트, 많은/적은 쪽이 이기는지, 좋은 N라운드만 합산하는지를 읽어 자동으로 적용(그 전엔 기본 1등 0 · 2등 2 · 3등 3 … 적은 순). 지금 레이스 중인 선수는 LiveRC 페이스(예상 랩/시간)로 넣어 랩마다 다시 계산. 결과는 이 트랙 LiveRC 결과 페이지(오늘 대회)에서 1분마다 읽음 · 예선(Qualifier) 레이스에서만 보임</div></details></div>' +
    '</div></div>' +
    '<div class="sec grp" data-g="team"><div class="gh"><span class="ar"></span><span class="sech">👥 팀전</span><span class="gs" id="vl_gs_team"></span><label class="gsw" title="팀전 켜기/끄기"><input type="checkbox" id="vl_teamOn"><i></i></label></div><div class="gb">' +
    '<div id="vl_teamset"></div>' +
    '<details class="inf"><summary>ⓘ 설명</summary><div>팀을 2개 이상 만들고 선수를 팀에 넣으면, 레이스가 끝날 때(🏁 남은 시간 0 뒤 모두 통과, 또는 다음 레이스 시작) 최종 순위로 포인트를 매겨 팀 점수(팀원 전원 합계)를 쌓습니다. 레이스 중에는 지금 순위로 예상 점수를 보여 줍니다. 기록은 이 기기에 저장됩니다.</div></details>' +
    '</div></div>' +
    '<div class="sec grp" data-g="pass" id="vl_passgrp"><div class="gh"><span class="ar"></span><span class="sech">🔔 통과 알림음</span><span class="gs" id="vl_gs_pass"></span></div><div class="gb">' +
    '<label class="ck"><input type="checkbox" id="vl_pson"> 선수가 폰더를 지날 때 알림음 <small style="color:#999">(LAP X · 음성 없이 소리만 · 레이스 보드 위 🔔로도 켜고 끔)</small></label>' +
    '<div class="vl-psr"><span>🥇 1등 선수 통과</span><select id="vl_psl"></select><button class="pb2" data-pst="psl">▶ 듣기</button></div>' +
    '<div class="vl-psr"><span>나머지 선수 통과</span><select id="vl_pso"></select><button class="pb2" data-pst="pso">▶ 듣기</button></div>' +
    '<div class="vl-psr"><span>🏎 고른 선수 통과</span><select id="vl_psm"></select><button class="pb2" data-pst="psm">▶ 듣기</button></div>' +
    '<div class="vl-psr"><span>언제</span><select id="vl_psw"><option value="all">대회 · 연습 모두</option><option value="race">대회만</option></select></div>' +
    '<div class="vl-psr"><span>소리 크기</span><input type="range" id="vl_psv" min="20" max="100" step="5" style="flex:1;max-width:260px;accent-color:#ff7a1a"><b id="vl_psvv"></b></div>' +
    '<div id="vl_psdiag" style="font-size:15px;color:#d8deea;margin:4px 0 6px"></div>' +
    '<details class="inf"><summary>ⓘ 설명</summary><div>1등 = 레이스 보드 1등(연습은 베스트 랩 1등). 고른 선수가 1등이면 1등 소리. 여러 명이 거의 같이(0.15초 안) 지나가면 소리 하나 — 1등 · 고른 선수가 끼면 그 소리. 브라우저는 화면을 한 번 누른 뒤부터 소리가 나요(PC 앱은 바로).</div></details>' +
    '</div></div>' +
    '<div class="sec grp" data-g="board"><div class="gh"><span class="ar"></span><span class="sech">🏁 레이스 보드 화면</span><span class="gs" id="vl_gs_board"></span></div><div class="gb">' +
    '<details class="vl-cfold" id="vl_cfold"><summary><span class="cf-a"></span><span class="cf-t">표시 항목 · 순서</span><span class="cf-s" id="vl_colsum"></span><span class="cf-o"></span></summary>' +
    '<div style="font-size:12px;color:#999;margin:2px 0 6px">체크 = 표시 · ▲▼ = 왼쪽/오른쪽으로 옮기기</div>' +
    '<div id="vl_cols"></div>' +
    '<div style="display:flex;gap:6px;margin:6px 0 4px"><button class="pb2" id="vl_colreset">기본 순서로</button></div></details>' +
    '<label class="ck" style="margin:2px 0 8px"><input type="checkbox" id="vl_lxall"> PC·아이패드 큰 화면에서도 평균 · Top 3 · 통과 시각 칸 보기 <small style="color:#999">(기본: 숨김 — 보드를 크게)</small></label>' +
    '<label class="ck" style="margin:2px 0 8px"><input type="checkbox" id="vl_ovton"> 🔀 추월 표시 <small style="color:#999">(대회 중 · 위 띠 가운데 최근 5개까지(자리만큼) · 끄면 위 띠는 지금 모양 그대로)</small></label>' +
    '<div class="sub"><span>🗺 트랙 지도 · 대회 중 화면 효과 (PC · 아이패드)</span></div>' +
    '<label class="ck" style="margin:2px 0 6px"><input type="checkbox" id="vl_mapon"> 🗺 트랙 지도 <small style="color:#999">(점 = 선수 · 위치는 마지막 통과 뒤 시간 ÷ 평균 랩으로 추정 · 점을 누르면 그 선수 · T 또는 위 띠 🗺 = 크게)</small></label>' +
    '<div class="vl-psr" style="margin:4px 0 6px 26px"><span style="width:auto">진행 방향 <small style="color:#999">(이 트랙만 기억)</small></span><button class="pb2" id="vl_mdcw">↻ 시계</button><button class="pb2" id="vl_mdccw">↺ 반시계</button></div>' +
    '<label class="ck" style="margin:2px 0 6px 26px"><input type="checkbox" id="vl_mapblue"> 🔵 따라잡히는 차 <small style="color:#999">(바로 뒤 접전 초 안에 랩이 더 많은 차가 있으면 푸른 점선 원)</small></label>' +
    '<label class="ck" style="margin:2px 0 6px"><input type="checkbox" id="vl_fxflow"> 📉 레이스 흐름 그래프 <small style="color:#999">(1등과의 차이)</small></label>' +
    '<label class="ck" style="margin:2px 0 6px"><input type="checkbox" id="vl_fxmove"> ↕ 순위가 바뀌면 줄이 미끄러지며 이동 · ▲▼ 3초</label>' +
    '<label class="ck" style="margin:2px 0 6px"><input type="checkbox" id="vl_fxfire"> 🔥 3랩 연속 빨라진 선수</label>' +
    '<label class="ck" style="margin:2px 0 2px"><input type="checkbox" id="vl_fxfast"> 💜 세션 최고 랩 순간 알림 <small style="color:#999">(위 띠 · 누르면 바로 닫힘)</small></label>' +
    '<div class="vl-psr" style="margin:2px 0 8px 26px"><span style="width:auto">보이는 시간</span><button class="pb2" id="vl_flsm">−</button><b id="vl_flsv" style="min-width:44px;text-align:center"></b><button class="pb2" id="vl_flsp">+</button><small style="color:#999">1초씩 · 1~15초</small></div>' +
    '<label class="ck" style="margin:2px 0 6px"><input type="checkbox" id="vl_fxfinal"> 🏁 FINAL LAP <small style="color:#999">(남은 시간 &lt; 1등 평균 랩 · 위 띠 추월 칸 자리)</small></label>' +
    '<label class="ck" style="margin:2px 0 6px"><input type="checkbox" id="vl_fxgauge"> ⚔ 배틀 게이지 <small style="color:#999">(접전 카드 안 막대)</small></label>' +
    '<label class="ck" style="margin:2px 0 8px"><input type="checkbox" id="vl_fxpod"> 🏆 레이스가 끝나면 시상대 <small style="color:#999">(8초 · 누르면 닫힘 · 위 띠 🏆로 다시)</small></label>' +
    '<div class="sub"><span>색 표시</span></div>' +
    '<div class="gap"><label><input type="checkbox" id="vl_pcol"><span>변화 색 표시 — 빨라지면 <b class="pu">초록</b>, 느려지면 <b class="pd">빨강</b></span></label>' +
    '<div class="lim"><span style="white-space:nowrap">기준</span> <select id="vl_tsrc" style="background:#111;color:#fff;border:1px solid #444;border-radius:6px;padding:4px;font-size:15px"><option value="pace">Pace (예상 랩 수/시간)</option><option value="avg">평균 랩 (Avg Lap)</option><option value="best">베스트 랩 차이 (Last Lap)</option></select><span style="color:#999" id="vl_tsrch"></span></div></div>' +
    '<div class="sub"><span>평균 랩 · 그래프</span></div>' +
    '<div class="gap"><div class="lim" style="margin:0">평균 랩 계산 <select id="vl_avgm" style="background:#111;color:#fff;border:1px solid #444;border-radius:6px;padding:4px;font-size:15px"><option value="top10">10랩까지 전체 평균 · 이후 빠른 10랩 평균</option><option value="site">LiveRC 값 그대로</option></select></div>' +
    '<div class="lim">크게 다른 랩 제외 <select id="vl_avgo" style="background:#111;color:#fff;border:1px solid #444;border-radius:6px;padding:4px;font-size:15px"><option value="10">보통 랩과 10% 넘게 차이</option><option value="15">15% 넘게 차이</option><option value="20">20% 넘게 차이</option><option value="30">30% 넘게 차이</option><option value="0">제외 안 함</option></select></div>' +
    '<details class="inf"><summary>ⓘ 설명</summary><div>피트 아웃·사고·컷처럼 보통 랩(중앙값)과 크게 다른 랩은 빼고 계산합니다. 시작 전 랩을 모르면 아는 랩 중 빠른 10랩(10랩 이하면 LiveRC 값)을 씁니다</div></details></div>' +
    '<div class="gap"><label><input type="checkbox" id="vl_gbf"><span>그래프에 시작 전 기록도 넣기 — 연습 세션은 LiveRC 연습 기록에서 이전 랩을 불러오고, 새로고침해도 같은 세션 기록을 이어서 그립니다</span></label></div>' +
    '<div class="sub"><span>그래프 자동 선택</span></div>' +
    '<div class="gap"><label><input type="checkbox" id="vl_gallp"><span><b>Open Practice</b>에서는 코스에 나온 선수를 <b>모두</b> 그래프에 자동 선택</span></label>' +
    '<div class="lim"><span style="color:#999">끄면 직접 체크한 선수만 · 레이스(예선·결승)는 원래 자동 선택 없음</span></div>' +
    '<label style="margin-top:6px"><input type="checkbox" id="vl_gvoice"><span><b>🔊 보이스 알림 선수</b>는 그래프에 자동 선택 <small style="color:#999">(연습·레이스 모두)</small></span></label>' +
    '<div class="lim"><span style="color:#999">코스에 나오면 자동으로 체크 · 안내를 끄면 자동으로 넣었던 체크도 빠짐 · 직접 체크를 끄면 그 세션 동안은 다시 넣지 않음</span></div>' +
    '<label style="margin-top:6px"><input type="checkbox" id="vl_gvbold"><span>그래프에서 🔊 선수 선을 <b>굵게</b>, 맨 앞에</span></label></div>' +
    '</div></div>' +
    '<div class="sec grp" data-g="prac"><div class="gh"><span class="ar"></span><span class="sech">📊 연습</span><span class="gs" id="vl_gs_prac"></span></div><div class="gb">' +
    '<div class="sub" style="margin-top:12px"><span>세션 목록 — 표시 항목 · 순서</span></div>' +
    '<div style="font-size:12px;color:#999;margin:-2px 0 6px">체크 = 표시 · ▲▼ = 왼쪽/오른쪽으로 옮기기</div>' +
    '<div id="vl_pcols"></div>' +
    '<div style="display:flex;gap:6px;margin:6px 0 10px"><button class="pb2" id="vl_pcolreset">기본 순서로</button></div>' +
    '<div class="gap"><div class="lim" style="margin:0;flex-wrap:wrap">예상 기록 시간 <input type="number" id="vl_pjm" min="1" max="60" step="1" style="width:60px;background:#111;color:#fff;border:1px solid #444;border-radius:6px;padding:3px 6px;font-size:15px">분</div>' +
    '<div class="lim">제외할 랩 <select id="vl_pjo" style="background:#111;color:#fff;border:1px solid #444;border-radius:6px;padding:4px;font-size:15px"><option value="0">* 표시(무효) 랩만</option><option value="10">+ 보통 랩과 10% 넘게 다른 랩</option><option value="15">+ 보통 랩과 15% 넘게 다른 랩</option><option value="20">+ 보통 랩과 20% 넘게 다른 랩</option><option value="30">+ 보통 랩과 30% 넘게 다른 랩</option></select></div>' +
    '<details class="inf"><summary>ⓘ 설명</summary><div>세션 처음부터 레이스처럼 랩을 순서대로 더해, 이 시간 동안 몇 랩을 몇 분 몇 초에 마치는지 계산합니다(시간이 지난 뒤 라인을 넘는 랩까지, 그 뒤 랩은 쓰지 않음). LiveRC가 * 표시한 무효 랩은 빼고, 원하면 보통 랩(중앙값)과 크게 다른 랩(피트 아웃·사고 등)도 뺍니다. 세션이 이 시간보다 짧으면 그 랩들의 평균으로 추정해 ≈를 붙입니다</div></details></div>' +
    '<div class="sub" style="margin-top:12px"><span>Consistency</span></div>' +
    '<div class="gap"><label><input type="checkbox" id="vl_cson">세션 목록에서 Consistency가 <input type="number" id="vl_csp" min="0" max="100" step="1" style="width:60px;background:#111;color:#fff;border:1px solid #444;border-radius:6px;padding:3px 6px;font-size:15px">% 이상이면 색으로 표시</label>' +
    '<div class="lim">색 <input type="color" id="vl_csc" class="vlcol"></div></div>' +
    '<div class="sub"><span>요약 · 세션 목록 색</span></div>' +
    '<div class="gap"><div class="lim" style="margin:0;flex-wrap:wrap">빨라짐 <input type="color" id="vl_pcu" class="vlcol"> 느려짐 <input type="color" id="vl_pcd" class="vlcol"> 그날 가장 빠른 기록 <input type="color" id="vl_pct" class="vlcol">' +
    '<button class="pb2" id="vl_pcreset">기본 색으로</button></div><div style="color:#999;font-size:12px;margin-top:4px">요약의 변화(▲ 빨라짐 · ▼ 느려짐)와 세션 목록의 그날 최고 기록에 쓰입니다</div></div>' +
    '</div></div>' +
    '<div class="sec grp" data-g="color"><div class="gh"><span class="ar"></span><span class="sech">🎨 랩타임 색</span><span class="gs" id="vl_gs_color"></span></div><div class="gb">' +
    '<div class="gap"><div class="lim" style="margin:0;flex-wrap:wrap">베스트와 차이 <input type="number" id="vl_ldev" min="0.05" max="10" step="0.05" style="width:70px;background:#111;color:#fff;border:1px solid #444;border-radius:6px;padding:3px 6px;font-size:15px">초 이하 <input type="color" id="vl_lnear" class="vlcol"> 그보다 크면 <input type="color" id="vl_lfar" class="vlcol"> 베스트 <input type="color" id="vl_lbest" class="vlcol"></div>' +
    '<div style="color:#999;font-size:12px;margin-top:4px">레이스 보드 랩타임 표 · 세션 랩타임 · PC 앱 저장된 기록에 공통</div></div>' +
    '</div></div>' +
    '<div class="sec grp" data-g="gen"><div class="gh"><span class="ar"></span><span class="sech">⚙ 일반</span><span class="gs" id="vl_gs_gen"></span></div><div class="gb">' +
    '<div id="vl_trmx" style="display:none;margin:4px 0 10px;padding:10px 12px;border:1px solid #2c3a62;border-radius:10px"><div style="font-weight:700;margin-bottom:6px">📍 최근 트랙 <small style="color:#9aa4b8;font-weight:400">PC 앱</small></div><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">첫 화면 · 트랙 탭 최근 트랙 <span class="vl-trmx"><button data-trmx="-1">−</button><b id="vl_trmxn">5개</b><button data-trmx="1">+</button></span><small id="vl_trmxl" style="color:#9aa4b8"></small></div></div>' +
    '<div class="gap" id="vl_upd"><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><b style="font-size:15px">🔄 업데이트</b><span style="color:#bbb" id="vl_updv"></span><button class="ub" id="vl_updb" style="margin-left:auto">업데이트 확인</button></div><div id="vl_updi"></div>' +
    '<div style="margin-top:6px;color:#999;font-size:12px">하루 한 번 자동으로 확인하고, 새 버전이 있으면 ⚙ 설정 탭에 빨간 점 · Tampermonkey 자동 업데이트도 그대로</div></div>' +
    '<div class="gap" id="vl_keys"><b style="font-size:15px">⌨ 단축키</b> <span style="color:#b8c0d0;font-size:13px">PC · 아이패드 키보드 · 입력 칸에 쓰는 중에는 안 됨</span><table class="vl-keyt">' + [['1', 'Live Race'], ['2', '대회 결과'], ['3', '연습 기록'], ['4', '타이어'], ['↑ ↓', '연습 기록: 이전 · 다음 세션'], ['← →', '연습 기록: 이전 · 다음 날짜'], ['F', '창 모드 ↔ 전체 화면'], ['M', '왼쪽 메뉴 접기 → 숨기기 → 펼치기'], ['+ / −', '확대 · 축소 10%'], ['S', '선수 찾기'], ['T', 'Live Race: 트랙 지도 크게 ↔ 원래대로'], ['Esc', '열린 창 닫기 · 지도 크게 닫기 · 없으면 고른 선수 해제']].map(function (k) { return '<tr><td><kbd>' + k[0] + '</kbd></td><td>' + k[1] + '</td></tr>'; }).join('') + '</table>' +
    '<div class="vl-navrow">왼쪽 메뉴 <span class="vl-sg"><button data-navset="full">펼침</button><button data-navset="rail">아이콘만</button><button data-navset="hide">숨김</button></span></div><div style="color:#b8c0d0;font-size:13px;line-height:1.6">메뉴 맨 아래 « » 단추로도 바꿔요 · 숨김은 전체 화면일 때만(창 모드에서는 아이콘만) · 숨김일 때 PC는 M 키 · 화면 왼쪽 끝 주황 선에 마우스, 아이패드는 왼쪽 위 ☰ → 메뉴가 떠서 열리고 탭을 누르면 닫혀요 · 이 기기에만 기억</div></div>' +
    '<div class="grid"><label class="ck" style="grid-column:1/3"><input type="checkbox" id="vl_wake">화면 꺼짐 방지 (휴대폰 · 아이패드 · PC)</label>' +
    '<label class="ck" style="grid-column:1/3"><input type="checkbox" id="vl_afit"><span>넓은 화면에서 표를 화면 폭에 맞춰 크게 <small style="color:#999">(PC·아이패드, 최대 1.5배)</small></span></label></div>' +
    '<div class="sub"><span>☁ 구글 드라이브 동기화</span><span id="vl_sdot"></span></div>' +
    '<div class="gap"><div class="lim" style="margin:0;flex-wrap:wrap">웹 앱 URL <input type="url" id="vl_surl" placeholder="https://script.google.com/macros/s/…/exec" style="background:#111;color:#fff;border:1px solid #444;border-radius:6px;padding:5px 8px;font-size:14px;flex:1;min-width:200px"></div>' +
    '<div class="lim" style="flex-wrap:wrap">비밀 단어 <input type="text" id="vl_skey" placeholder="(넣었을 때만)" style="background:#111;color:#fff;border:1px solid #444;border-radius:6px;padding:5px 8px;font-size:14px;width:130px"><button class="pb2" id="vl_stest">연결 확인</button><button class="pb2" id="vl_snow">지금 동기화</button></div>' +
    '<div class="lim" style="flex-wrap:wrap"><button class="pb2" id="vl_sdown">⬇ 드라이브 설정 받기</button><button class="pb2" id="vl_sup">⬆ 이 기기 설정 올리기</button><button class="pb2" id="vl_sprev" style="display:none">↩ 받기 전 설정으로</button></div>' +
    '<div id="vl_sst" style="font-size:14px;color:#aaa;margin-top:6px;line-height:1.5"></div>' +
    '<details class="inf"><summary>ⓘ 설명</summary><div>웹(휴대폰·PC 브라우저)과 PC 앱이 같은 구글 드라이브 폴더에 <b>설정</b>(선수 선택·즐겨찾기·표시 항목·색 등)과 <b>기록</b>(레이스 랩 기록·연습 기록 CSV)을 저장해 함께 씁니다. 설정은 가장 나중에 바꾼 쪽이 다른 기기에 적용되고(열 때 확인), 기록은 같은 랩·같은 세션이 겹치지 않게 합쳐집니다. 처음 한 번 구글 계정에 “VoiceLab 동기화 스크립트”를 설치하고 나온 웹 앱 URL을 여기에 붙여 넣으세요 — 설치 방법은 보이스랩 설치 페이지의 “구글 드라이브 동기화” 안내. 기기·브라우저마다 한 번씩 넣으면 되고, 화면 위 트랙 이동 줄로 다른 트랙에 가면 함께 넘어갑니다. 인터넷이 안 될 때 생긴 기록은 모아 두었다가 연결되면 올립니다. 화면 상태(열린 탭·전체 화면)는 기기마다 따로입니다</div></details></div>' +
    '<div class="sub"><span>설정 파일</span></div>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="pb2" id="vl_cfgexp" style="padding:7px 12px;font-size:14px">⬇ 설정 내보내기 (CSV)</button><button class="pb2" id="vl_cfgimp" style="padding:7px 12px;font-size:14px">⬆ 설정 가져오기 (CSV)</button></div>' +
    '<div id="vl_cfgmsg" style="color:#999;font-size:12px;margin-top:6px">선수 선택·부를 이름·알림음·표시 항목·색 등 모든 설정을 CSV 파일로 저장하거나 불러옵니다</div>' +
    '</div></div>' +
    '</div>' +
    '<div id="vl_tab_prac">' +
    '<div class="pr-row"><span>기간</span><input type="date" id="vl_pf"><span>~</span><input type="date" id="vl_pt"></div>' +
    '<div class="pr-row"><button class="pb" data-r="t">오늘</button><button class="pb" data-r="7">7일</button><button class="pb" data-r="30">30일</button><button class="pb" data-r="90">90일</button><button class="pb" data-r="m">이번 달</button>' +
    '<button class="pb pri" id="vl_pload">불러오기</button><button class="pb" id="vl_pchip"></button><button class="pb" id="vl_pchipx" title="선수 선택 해제">✕</button></div>' +
    '<div id="vl_ppk"><div class="pp-l">선수</div><div class="pi-row"><input id="vl_ppq" type="search" autocomplete="off" placeholder="이름 또는 초성 (예: ㄴㅎ)"><button id="vl_ppadd">바꾸기</button></div><div id="vl_ppsug"></div><div id="vl_ppchip"></div></div>' +
    '<div id="vl_pstat"></div>' +
    '<div id="vl_pselbox" style="display:none"><div class="sub" style="align-items:center"><span>선수 선택 (눌러서 켜기/끄기 · 여러 명 가능) <span id="vl_pcnt" style="color:#ff7a1a;margin-left:4px"></span></span><span style="display:flex;gap:6px"><button class="pb" id="vl_pclr">모두 해제</button><button class="pb" id="vl_ptog"></button></span></div>' +
    '<div id="vl_plist"><input id="vl_pq" type="search" placeholder="이름·초성(ㄱㄴㅎ) 또는 트랜스폰더 검색">' +
    '<div class="vl-favs" id="vl_pfav"></div>' +
    '<div id="vl_pdrv"></div></div></div>' +
    '<div id="vl_pres"></div>' +
    '</div>' +
    '</div><div id="vl_clpop"></div><div id="vl_dpk"></div><div id="vl_pitbar"><button data-tab="board"><i>🔊</i>라이브</button><button data-tab="my"><i>🏆</i>결과</button><button data-tab="prac"><i>📊</i>연습 기록</button><button data-tab="set"><i>⚙</i>설정</button></div></div>' +
    '<button id="vl_fab" title="LAP X">🎙<span class="dot"></span></button>';
  document.body.appendChild(root);
  var $ = function (id) { return root.querySelector('#' + id); };
  var panel = $('vl_panel');
  try { var tset0 = $('vl_teamset'); tset0.parentNode.insertBefore($('vl_team'), tset0.nextSibling); } catch (e) {}
  var trkOnly = !SC() && onTracks;
  var pracOnly = !SC() && onPractice;
  if (pracOnly) panel.classList.add('pmode');
  if (trkOnly) panel.classList.add('tmode');
  var showPanel = function (v) { cfg.open = v; save(); panel.style.display = v ? '' : 'none'; fit(); };
  /* ---- full screen ----
     iPhone Safari cannot make a page element full screen, so on phones the open panel covers exactly the visible
     area (window.visualViewport) and follows it when the address bar shows/hides; the page behind is locked so
     scrolling cannot slide the panel under the toolbars. Where the real Fullscreen API exists (Android, iPad, PC)
     the ⛶ button also asks for it. */
  function isPhone() {
    try { return W.matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 700; } catch (e) { return false; }
  }
  function isLx() { return (W.innerWidth || 0) >= 1000; }   /* LAP X wide layout: PC, iPad landscape */
  function fullOn() { return cfg.full === true || (cfg.full !== false && (isPhone() || isLx())); }
  /* LAP X side menu: full (212px) · rail (icons, 64px) · hide (full screen only; ☰ / left edge / M opens it over the page) */
  function navMode() { var n = cfg.nav === 'rail' || cfg.nav === 'hide' ? cfg.nav : 'full'; return n === 'hide' && !(cfg.full === true || (cfg.full !== false && isLx())) ? 'rail' : n; }
  function navApply() {
    var n = navMode(), lx = root.classList.contains('vl-lx') && !root.classList.contains('vl-pit');
    root.classList.toggle('vl-nav1', lx && n === 'rail'); root.classList.toggle('vl-nav0', lx && n === 'hide');
    if (!(lx && n === 'hide')) root.classList.remove('vl-navpk');
    if (!(lx && n === 'rail')) root.classList.remove('vl-zpop');
    var t = $('vl_navt'); if (t) { t.textContent = n === 'full' ? '«' : '»'; t.title = n === 'full' ? '메뉴 접기 · M' : '메뉴 펼치기 · M'; }
    var d = $('vl_navdrv'); if (d) d.title = (myName() ? myName() + ' · ' : '') + '선수 찾기 · S';
    [].forEach.call(root.querySelectorAll('[data-navset]'), function (b) { b.classList.toggle('on', b.getAttribute('data-navset') === (cfg.nav || 'full')); });
    [].forEach.call(root.querySelectorAll('#vl_head .tab'), function (b) { var l = b.querySelector('.vl-lxn'), k = { board: '1', res: '2', prac: '3', tire: '4' }[b.getAttribute('data-tab')]; if (l) b.title = l.textContent + (k ? ' · ' + k : ''); });
  }
  function navSet(n) { var was = navMode(); cfg.nav = n; save(); navApply(); try { fit(); } catch (e) {} if (was !== 'hide' && navMode() === 'hide') navTip(); }
  /* PC (mouse) has no ☰ — say once how to bring the menu back */
  function navTip() { try { if (!matchMedia('(hover:hover) and (pointer:fine)').matches) return; } catch (e) { return; } var d = $('vl_navtip'); if (!d) { d = document.createElement('div'); d.id = 'vl_navtip'; root.appendChild(d); } d.textContent = '메뉴 숨김 · M 키 또는 왼쪽 끝에 마우스를 대면 열려요'; d.style.display = ''; clearTimeout(navTip.t); navTip.t = setTimeout(function () { d.style.display = 'none'; }, 3000); }
  function navCycle() { var n = navMode(), full = cfg.full === true || (cfg.full !== false && isLx()); navSet(n === 'full' ? 'rail' : n === 'rail' && full ? 'hide' : 'full'); }
  $('vl_navt').onclick = function () { navSet(navMode() === 'full' ? 'rail' : 'full'); };
  $('vl_navf').onclick = function () { root.classList.toggle('vl-navpk'); };
  $('vl_nave').addEventListener('mouseenter', function () { root.classList.add('vl-navpk'); });
  $('vl_head').addEventListener('mouseleave', function () { if (root.classList.contains('vl-nav0')) root.classList.remove('vl-navpk'); });
  $('vl_head').addEventListener('click', function (e) { if (root.classList.contains('vl-nav0') && e.target.closest && e.target.closest('.tab')) setTimeout(function () { root.classList.remove('vl-navpk'); }, 0); });
  $('vl_navzm').onclick = function () { root.classList.toggle('vl-zpop'); };
  root.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-navset]'); if (b) navSet(b.getAttribute('data-navset')); else if (root.classList.contains('vl-zpop') && !(e.target.closest && e.target.closest('#vl_zm,#vl_navzm'))) root.classList.remove('vl-zpop'); });
  function fit() {
    var on = fullOn() && panel.style.display !== 'none', st = root.style;
    root.classList.toggle('full', on);
    root.classList.toggle('vl-lx', on && isLx());
    try { ovPlace(); } catch (e) {}
    clearTimeout(pxGT); pxGT = setTimeout(function () { try { pxGFit(); } catch (e) {} }, 60);
    root.classList.toggle('vl-lxmd', on && isLx() && (W.innerWidth || 0) < 1300);
    root.classList.toggle('vl-lxall', !!cfg.lxAll);
    try { navApply(); } catch (e) {}
    root.classList.toggle('vl-pit', on && !isLx() && (W.innerWidth || 0) < 700);
    document.documentElement.classList.toggle('vl-lock', on);
    if (on) {
      var vv = W.visualViewport;
      var vw0 = vv ? vv.width : W.innerWidth, vh0 = vv ? vv.height : W.innerHeight;
      var zs = isLx() && vw0 > 1440 ? Math.min(2, vw0 / 1440) : 1;   /* LAP X on big screens: everything as on a 1440 px screen, just larger */
      st.zoom = zs > 1.001 ? String(zs) : '';
      st.left = ((vv ? vv.offsetLeft : 0) / zs) + 'px'; st.top = ((vv ? vv.offsetTop : 0) / zs) + 'px';
      st.width = (vw0 / zs) + 'px'; st.height = (vh0 / zs) + 'px';
    } else {
      st.left = st.top = st.height = ''; st.zoom = '';
      var vv2 = W.visualViewport, vw = vv2 ? vv2.width : W.innerWidth;
      st.width = vw <= 600 ? Math.max(200, vw - 16) + 'px' : '';   /* phones: never wider than what is actually visible */
      if (vw <= 600 && vv2) st.left = (vv2.offsetLeft + 8) + 'px';
    }
    var b = root.querySelector('#vl_fs'); if (b) { b.textContent = on ? '⤡' : '⛶'; b.title = on ? '전체 화면 끄기' : '전체 화면'; }
    var tl = $('vl_tools'), hd = $('vl_head');
    if (tl && hd) {
      if (root.classList.contains('vl-lx')) { if ($('vl_zm').parentNode !== tl) { tl.appendChild($('vl_zm')); tl.appendChild($('vl_net')); tl.appendChild($('vl_fs')); } }
      else if ($('vl_zm').parentNode === tl) { hd.insertBefore($('vl_zm'), $('vl_go')); hd.insertBefore($('vl_net'), $('vl_min')); hd.insertBefore($('vl_fs'), $('vl_min')); }
    }
    var fu = $('vl_fuel'), pf = $('vl_pifuel');   /* Pit: the fuel timer lives in the live tab (the header is hidden there) */
    if (fu && pf) { if (root.classList.contains('vl-pit')) { if (fu.parentNode !== pf) pf.appendChild(fu); } else if (fu.parentNode === pf) $('vl_bigb').parentNode.insertBefore(fu, $('vl_bigb')); }
    try { root.style.setProperty('--vlbh', ($('vl_body').clientHeight || 800) + 'px'); } catch (e) {}
  }
  try {
    if (W.visualViewport) { W.visualViewport.addEventListener('resize', fit); W.visualViewport.addEventListener('scroll', fit); }
    W.addEventListener('orientationchange', function () { setTimeout(fit, 300); });
  } catch (e) {}
  $('vl_fs').onclick = function () {
    var on = !fullOn(); cfg.full = on; save();
    var d = document.documentElement;
    try {
      if (on && !document.fullscreenElement) { var rq = d.requestFullscreen || d.webkitRequestFullscreen; if (rq) { var pr = rq.call(d); if (pr && pr.catch) pr.catch(function () {}); } }
      if (!on && (document.fullscreenElement || document.webkitFullscreenElement)) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } catch (e) {}
    fit(); setTimeout(fit, 400);
  };
  showPanel(cfg.open !== false);
  $('vl_fab').onclick = function () { showPanel(panel.style.display === 'none'); };
  $('vl_min').onclick = function () { showPanel(false); };
  function showWarn() {
    var w = $('vl_warn');
    w.textContent = '⚠ 예전 버전 보이스랩이 함께 실행 중입니다. 설정이 적용되지 않거나 안내가 두 번 나올 수 있어요. Tampermonkey 대시보드에서 예전 “보이스랩” 스크립트를 삭제(또는 끄기)한 뒤 페이지를 새로고침하세요.';
    w.style.display = '';
  }
  /* recent tracks count (PC app): first screen chips + track tab list, 1–10 */
  function trkMax() { var n = Math.round(+cfg.trkMax || 5); return Math.max(1, Math.min(10, n)); }
  function trmxPaint() {
    var bx = $('vl_trmx'); if (!bx) return; var ok = !!(DESK && DESK.setRecentMax); bx.style.display = ok ? '' : 'none'; if (!ok) return;
    $('vl_trmxn').textContent = trkMax() + '개';
    var L = []; try { L = DESK.recentTracks() || []; } catch (e) {} $('vl_trmxl').textContent = '1 ~ 10' + (L.length ? ' · 지금: ' + L.slice(0, trkMax()).join(' · ') : '');
  }
  function trmxSet(n) { cfg.trkMax = Math.max(1, Math.min(10, n)); cfg.trkRecent = (cfg.trkRecent || []).slice(0, cfg.trkMax); save(); try { DESK.setRecentMax(cfg.trkMax); } catch (e) {} trmxPaint(); }
  function setTab(t) {
    if (pracOnly && t === 'board') { if (curTrk) location.href = 'https://' + curTrk + '.liverc.com/live/scoring/#vl-trk=' + (cfg.trkRecent || []).join(',') + syncHash(); return; }   /* this page has no live data: go to the track's live scoring */
    if (t === 'trk' && !trkOnly && cfg.tab !== 'trk') thPg = (pracOnly || cfg.tab === 'prac') ? 'prac' : 'board';   /* where a picked track opens */
    if (trkOnly) t = 'trk';
    else if (pracOnly && t !== 'set' && t !== 'res' && t !== 'my' && t !== 'tire') t = 'prac';
    if (t === 'main' && !(md.ok && md.classes.length)) t = 'board';
    if (t === 'tire' && !lxTire()) t = 'prac';
    cfg.tab = t === 'board' || t === 'prac' || t === 'main' || t === 'trk' || t === 'res' || t === 'my' || t === 'tire' ? t : 'set'; if (!pracOnly && !trkOnly) save();
    $('vl_tab_board').style.display = cfg.tab === 'board' ? '' : 'none';
    $('vl_tab_set').style.display = cfg.tab === 'set' ? '' : 'none';
    $('vl_tab_prac').style.display = cfg.tab === 'prac' ? '' : 'none';
    $('vl_tab_main').style.display = cfg.tab === 'main' ? '' : 'none';
    $('vl_tab_trk').style.display = cfg.tab === 'trk' ? '' : 'none';
    $('vl_tab_res').style.display = cfg.tab === 'res' ? '' : 'none';
    $('vl_tab_my').style.display = cfg.tab === 'my' ? '' : 'none';
    $('vl_tab_tire').style.display = cfg.tab === 'tire' ? '' : 'none';
    if (cfg.tab === 'tire') try { renderTireMain(); } catch (e) {}
    root.querySelectorAll('#vl_pitbar button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === (cfg.tab === 'res' ? 'my' : cfg.tab)); });
    if (cfg.tab === 'res') try { renderRes(); } catch (e) {}
    if (cfg.tab === 'set') try { trmxPaint(); } catch (e) {}
    if (cfg.tab === 'my') try { renderMy(); } catch (e) {}
    if (cfg.tab === 'main') try { renderMain(true); } catch (e) {}
    if (cfg.tab === 'trk') try { if (trkOnly) tkOpen(); else renderTrk(); } catch (e) {}
    try { fitWidths(); fitPrac(); } catch (e) {}
    root.querySelectorAll('#vl_head .tab').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === cfg.tab); });
    setWide();
    if (cfg.tab === 'board') renderRaceBoard(true);
    if (cfg.tab === 'prac') pracOpen();
    if (cfg.tab === 'set') try { teamSetRender(); renderTeam(true); $('vl_cfold').open = false; } catch (e) {}
    try { lxFoot(); } catch (e) {}
  }
  $('vl_rbb').addEventListener('click', function (e) {
    var td = e.target.closest && e.target.closest('td.c-nm'); if (!td) return;
    var n = td.parentNode.getAttribute('data-n');
    if (e.target.closest('.tmdb')) { if (n) teamCycle(n); return; }   /* the team dot: change team, not voice */
    if (n) toggleVoice(n);
  });
  $('vl_rbb').addEventListener('change', function (e) {
    var n = e.target.getAttribute && e.target.getAttribute('data-g'); if (n === null || n === undefined) return;
    var i = cfg.graphSel.indexOf(n);
    if (e.target.checked && i < 0) { cfg.graphSel.push(n); delete gNo[n]; } else if (!e.target.checked && i >= 0) { cfg.graphSel.splice(i, 1); gNo[n] = 1; if (cfg.graphAuto) delete cfg.graphAuto[n]; }   /* un-ticked by hand: not put back this session */
    save(); renderRaceBoard(true);
  });
  root.querySelectorAll('#vl_gbar .gch[data-g]').forEach(function (b) { b.onclick = function () { var k = b.getAttribute('data-g'); cfg.gShow = cfg.gShow || {}; cfg.gShow[k] = !cfg.gShow[k]; save(); renderGraphs(true); }; });
  $('vl_gclr').onclick = function () { (cfg.graphSel || []).forEach(function (n) { gNo[n] = 1; }); cfg.graphSel = []; cfg.graphAuto = {}; save(); renderRaceBoard(true); };
  /* name in the graph legend / lap list header: lap-time chart for that driver only (best / within / over colours); again = all */
  function gfClick(e) {
    var t = e.target.closest('[data-gf]'); if (!t) return;
    var n = t.getAttribute('data-gf');
    gFocus = gFocus ? null : n;
    lastGSig = ''; renderGraphs(true);
  }
  $('vl_glg').addEventListener('click', gfClick); $('vl_glaps').addEventListener('click', gfClick);
  $('vl_gall').onclick = function () {
    var sc = SC(); if (!sc || !sc.driverData) return;
    list(sc.driverData).sort(function (a, b) { return (+a.position || 999) - (+b.position || 999); }).forEach(function (d) { var n = nameOf(d); if (n && cfg.graphSel.indexOf(n) < 0) cfg.graphSel.push(n); });
    save(); renderRaceBoard(true);
  };
  $('vl_rbh').addEventListener('click', function (e) { var th = e.target.closest ? e.target.closest('th') : null; if (th) onSort(th.getAttribute('data-k')); });
  root.querySelectorAll('#vl_head .tab').forEach(function (b) { b.onclick = function () { setTab(b.getAttribute('data-tab')); }; });
  root.querySelectorAll('[data-trmx]').forEach(function (b) { b.onclick = function () { trmxSet(trkMax() + (+b.getAttribute('data-trmx'))); }; });
  try { if (DESK && DESK.setRecentMax) DESK.setRecentMax(trkMax()); } catch (e) {}   /* keep the app's first-screen list the same size */
  function setWide() { panel.classList.toggle('wide', W.innerWidth > 640); try { fitWidths(); fitPrac(); } catch (e) {} }
  try { W.addEventListener('resize', function () { setWide(); fit(); renderRaceBoard(true); }); } catch (e) {}

  var bind = function (id, key, fn) { var el = $(id); el.checked = !!cfg[key]; el.onchange = function () { cfg[key] = el.checked; save(); if (fn) fn(); }; };
  $('vl_t').value = cfg.targets;
  $('vl_t').oninput = function () { cfg.targets = this.value; save(); parseTargets(); };
  bind('vl_all', 'all'); bind('vl_lap', 'sayLap'); bind('vl_time', 'sayTime'); bind('vl_best', 'sayBest');
  $('vl_dec').value = String(cfg.dec); $('vl_dec').onchange = function () { cfg.dec = +this.value; save(); };
  $('vl_pad').value = String(cfg.pad); $('vl_pad').onchange = function () { cfg.pad = +this.value; save(); };
  bind('vl_gl', 'gapLead'); bind('vl_ga', 'gapAhead');
  [['vl_gln', 'gapLeadLaps'], ['vl_gan', 'gapAheadLaps']].forEach(function (x) { var el = $(x[0]); el.value = String(cfg[x[1]]); el.onchange = function () { cfg[x[1]] = +el.value; save(); }; });
  bind('vl_cl', 'closeOn', function () { renderRaceBoard(true); });
  $('vl_cla').value = cfg.closeAfter === undefined ? 3 : cfg.closeAfter;
  $('vl_cla').oninput = function () { var v = parseInt(this.value, 10); if (v >= 0) { cfg.closeAfter = v; save(); renderRaceBoard(true); } };
  bind('vl_llive', 'lapLive', function () { renderRaceBoard(true); });
  $('vl_clpct').value = +cfg.closePct || 21;
  $('vl_clpct').onchange = function () { var v = Math.round(+this.value); if (v >= 5 && v <= 50) { cfg.closePct = v; save(); clAt = 0; renderRaceBoard(true); } else this.value = cfg.closePct; };
  bind('vl_ovton', 'ovtOn', function () { renderRaceBoard(true); });
  [['vl_mapon', 'mapOn'], ['vl_mapblue', 'mapBlue'], ['vl_fxflow', 'fxFlow'], ['vl_fxmove', 'fxMove'], ['vl_fxfire', 'fxFire'], ['vl_fxfast', 'fxFast'], ['vl_fxfinal', 'fxFinal'], ['vl_fxgauge', 'fxGauge'], ['vl_fxpod', 'fxPod']].forEach(function (x) { bind(x[0], x[1], function () { if (x[1] === 'mapOn' && !cfg.mapOn && mapBig) mapBigSet(false); lxSig = ''; renderRaceBoard(true); }); });
  function mapDirSet(d) { cfg.mapDir = cfg.mapDir || {}; cfg.mapDir[trkKey()] = d; save(); mapDirUi(); var mb = $('vl_mbig'); if (mb) mb.removeAttribute('data-sig'); lxSig = ''; renderRaceBoard(true); }
  function mapDirUi() { var cw = mapCw(); $('vl_mdcw').classList.toggle('on', cw); $('vl_mdccw').classList.toggle('on', !cw); $('vl_mdcw').style.borderColor = cw ? '#ff7a1a' : ''; $('vl_mdccw').style.borderColor = cw ? '' : '#ff7a1a'; }
  $('vl_mdcw').onclick = function () { mapDirSet('cw'); }; $('vl_mdccw').onclick = function () { mapDirSet('ccw'); }; mapDirUi();
  function flSecUi() { $('vl_flsv').textContent = Math.max(1, Math.min(15, +cfg.fxFastSec || 5)) + '초'; }
  [['vl_flsm', -1], ['vl_flsp', 1]].forEach(function (x) { $(x[0]).onclick = function () { cfg.fxFastSec = Math.max(1, Math.min(15, (+cfg.fxFastSec || 5) + x[1])); save(); flSecUi(); }; }); flSecUi();
  $('vl_mapb').onclick = function () { mapBigSet(!mapBig); };
  $('vl_podb').onclick = function () { fxPd.until = Date.now() + 8000; podShow(); };
  root.addEventListener('click', function (e) {
    var t = e.target; if (!t.closest) return;
    var pd = t.closest('#vl_pod'); if (pd) { pd.style.display = 'none'; return; }
    if (t.closest('#vl_fl')) { if (fxFl.show) fxFl.show.x = 1; $('vl_fl').style.display = 'none'; return; }
    var g2 = t.closest('[data-g2]'); if (g2) { cfg.lxG2 = g2.getAttribute('data-g2'); save(); lxSig = ''; renderRaceBoard(true); return; }
    var md = t.closest('[data-mdir]'); if (md) { mapDirSet(mapCw() ? 'ccw' : 'cw'); return; }
    var mn = t.closest('[data-mn]'); if (mn && t.closest('#vl_rb')) { toggleVoice(mn.getAttribute('data-mn')); return; }
  });
  bind('vl_lxall', 'lxAll', function () { root.classList.toggle('vl-lxall', !!cfg.lxAll); renderRaceBoard(true); });
  /* 🔍 zoom of everything inside the panel (this device only) */
  var ZPRE = [80, 90, 100, 110, 125, 150, 175];
  function zoomSet(z) {
    z = Math.max(60, Math.min(200, Math.round(+z || 100)));
    cfg.zoom = z; save();
    try { $('vl_body').style.zoom = z === 100 ? '' : String(z / 100); } catch (e) {}
    try { fitWidths(); fitPrac(); } catch (e) {}
    $('vl_zv').textContent = z + '%';
    $('vl_zl').innerHTML = ZPRE.map(function (p) { return '<button data-zp="' + p + '" class="' + (p === z ? 'sel' : '') + '">' + p + '%' + (p === 100 ? ' 기본' : '') + '</button>'; }).join('');
  }
  $('vl_zm').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.id === 'vl_zv') { $('vl_zl').classList.toggle('on'); return; }
    if (b.hasAttribute('data-zp')) { zoomSet(+b.getAttribute('data-zp')); $('vl_zl').classList.remove('on'); return; }
    if (b.hasAttribute('data-zs')) zoomSet((+cfg.zoom || 100) + 10 * +b.getAttribute('data-zs'));
  });
  document.addEventListener('click', function (e) { if (!e.target.closest || !e.target.closest('#vl_zm')) { try { $('vl_zl').classList.remove('on'); } catch (x) {} } }, true);
  zoomSet(cfg.zoom || 100);
  bind('vl_qon', 'qualOn', function () { qd.html = ''; renderQual(); });
  $('vl_qmode').value = cfg.qualMode === 'points' || cfg.qualMode === 'best' ? cfg.qualMode : 'auto'; $('vl_qmode').onchange = function () { cfg.qualMode = this.value; save(); qd.html = ''; renderQual(); };
  $('vl_qual').addEventListener('click', function (e) { if (e.target.closest('[data-qt]')) { cfg.qualOpen = cfg.qualOpen === false; save(); qd.html = ''; renderQual(); } });
  bind('vl_lpass', 'lapPass', function () { renderRaceBoard(true); });
  $('vl_lvs').value = cfg.liveSec; $('vl_lvs').oninput = function () { var v = parseFloat(this.value); if (v >= 0) { cfg.liveSec = v; save(); updLive(); } };
  [['vl_lvok', 'liveOk'], ['vl_lvnr', 'liveNear'], ['vl_lvov', 'liveOver']].forEach(function (x) { $(x[0]).value = cfg[x[1]]; $(x[0]).oninput = function () { cfg[x[1]] = this.value; save(); updLive(); }; });
  $('vl_cls2').value = cfg.closeSec; $('vl_cls2').oninput = function () { var v = parseFloat(this.value); if (v > 0) { cfg.closeSec = v; save(); renderRaceBoard(true); } };
  $('vl_clc').value = /^#[0-9a-f]{6}$/i.test(cfg.closeColor) ? cfg.closeColor : '#ff2bd6'; $('vl_clc').oninput = function () { cfg.closeColor = this.value; save(); renderRaceBoard(true); };
  bind('vl_ding', 'dingAhead');
  $('vl_bigb').onclick = function () { cfg.bigView = !cfg.bigView; save(); renderRaceBoard(true); };
  bind('vl_nmulti', 'nameMulti'); bind('vl_selkeep', 'selKeep', function () { Object.keys(rows).forEach(rowSync); }); bind('vl_toneauto', 'toneAuto');
  bind('vl_vmerge', 'voiceMerge'); bind('vl_msay', 'mainSay'); bind('vl_vlatest', 'voiceLatest');
  /* 🔔 LAP X pass tones */
  (function () {
    var no = '<option value="-1">없음</option>';
    [['vl_psl', 'passLead', 5, ''], ['vl_pso', 'passOther', 2, no], ['vl_psm', 'passMe', 6, no]].forEach(function (x) {
      var el = $(x[0]); el.innerHTML = x[3] + toneOpts(); if (cfg[x[1]] === undefined) cfg[x[1]] = x[2]; el.value = String(cfg[x[1]]);
      el.onchange = function () { cfg[x[1]] = +el.value; save(); passSum(); if (+el.value >= 0) { audioOn(); playTone(+el.value, true); } };
    });
    $('vl_psw').value = cfg.passWhen === 'race' ? 'race' : 'all'; $('vl_psw').onchange = function () { cfg.passWhen = this.value; save(); passSum(); };
    var r = $('vl_psv'), v = $('vl_psvv'); r.value = Math.round(toneVol() * 100); v.textContent = r.value + '%';
    r.oninput = function () { cfg.toneVol = +r.value; v.textContent = r.value + '%'; try { $('vl_tvol').value = r.value; $('vl_tvv').textContent = r.value + '%'; } catch (e) {} save(); };
    r.onchange = function () { audioOn(); playTone(+cfg.passLead >= 0 ? +cfg.passLead : 5, true); };
    bind('vl_pson', 'passOn', function () { passSum(); if (cfg.passOn) audioOn(); });
    root.querySelector('#vl_passgrp').addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-pst]'); if (!b) return; var i = +$('vl_' + b.getAttribute('data-pst')).value; if (i >= 0) { audioOn(); playTone(i, true); } });
    $('vl_passb').onclick = function () { if (cfg.passOn && (medOn() ? !tMed.ok : (!actx || actx.state !== 'running'))) { passUnlock(); setTimeout(function () { playTone(+cfg.passLead >= 0 ? +cfg.passLead : 5, true); }, 80); return; } cfg.passOn = !cfg.passOn; save(); $('vl_pson').checked = !!cfg.passOn; passSum(); if (cfg.passOn) { audioOn(); playTone(+cfg.passLead >= 0 ? +cfg.passLead : 5, true); } };
    /* browsers start audio only after a touch / click */
    /* iPad / iPhone Safari wake audio only on touchend / click (not touchstart / pointerdown), and only by really playing something then */
    setInterval(function () { if (cfg.passOn && root.classList.contains('vl-lx')) passSum(); }, 2000);   /* iPad puts audio to sleep when the screen / app goes away: show the hint again */
    ['touchend', 'click', 'keydown'].forEach(function (ev) { document.addEventListener(ev, function () { if (cfg.passOn && root.classList.contains('vl-lx')) passUnlock(); }, true); });
    passSum(); try { rpjSync(); } catch (e) {}
  })();
  (function () {
    var r = $('vl_tvol'), v = $('vl_tvv'); r.value = Math.round(toneVol() * 100); v.textContent = r.value + '%';
    r.oninput = function () { cfg.toneVol = +r.value; v.textContent = r.value + '%'; save(); };
    r.onchange = function () { ding(); };
    $('vl_tvt').onclick = function () { ding(); };
  })(); bind('vl_delta', 'sayDelta'); bind('vl_runsum', 'runSum');
  bind('vl_fin', 'finOn', function () { renderRaceBoard(true); }); bind('vl_finsay', 'finSay'); bind('vl_finpos', 'finPos');
  $('vl_finw').value = cfg.finWord || '레이스 종료'; $('vl_finw').oninput = function () { cfg.finWord = this.value; save(); };
  bind('vl_remon', 'remOn');
  root.querySelectorAll('#vl_remat input[data-rt]').forEach(function (el) {
    var t = el.getAttribute('data-rt'); el.checked = !!(cfg.remAt || {})[t];
    el.onchange = function () { cfg.remAt = Object.assign({}, cfg.remAt); cfg.remAt[t] = el.checked; save(); };
  });
  bind('vl_gbh', 'gapBehind'); bind('vl_posc', 'posChg');
  $('vl_gbs').value = cfg.behindSec; $('vl_gbs').oninput = function () { var v = parseFloat(this.value); if (v > 0) { cfg.behindSec = v; save(); } };
  bind('vl_afit', 'autoFit', function () { try { fitWidths(); fitPrac(); } catch (e) {} });
  $('vl_dingt').onclick = function () { ding(); };
  $('vl_tone').value = String(cfg.dingTone || 0); $('vl_tone').onchange = function () { cfg.dingTone = +this.value; save(); ding(); };
  bind('vl_pcol', 'paceColor', function () { renderRaceBoard(true); });
  bind('vl_gbf', 'gBackfill', function () { bf.next = 0; renderGraphs(true); });
  bind('vl_gallp', 'gAllPrac', function () { gPresent = null; renderGraphs(true); }); bind('vl_gvoice', 'gVoice', function () { renderGraphs(true); }); bind('vl_gvbold', 'gVoiceBold', function () { renderGraphs(true); });
  function tsrcHint() { $('vl_tsrch').textContent = cfg.trendSrc === 'avg' ? 'Last Lap이 평균 랩보다 빠르면 초록, 느리면 빨강 · 괄호 안에 평균과의 차이 (예 21.200 (+0.140))' : cfg.trendSrc === 'best' ? 'Last Lap을 베스트 랩과의 차이로 — 베스트 보라 · 세션 랩타임 기준 초 이하 초록 · 그 이상 주황, 괄호 안에 차이 (기준·색은 🎨 랩타임 색)' : 'Pace가 빨라지면 초록, 느려지면 빨강 (Pace 칸에 표시)'; }
  $('vl_tsrc').value = cfg.trendSrc === 'avg' || cfg.trendSrc === 'best' ? cfg.trendSrc : 'pace'; tsrcHint(); $('vl_tsrc').onchange = function () { cfg.trendSrc = this.value; save(); tsrcHint(); renderRaceBoard(true); };
  bind('vl_bhdc', 'bhdColor', function () { renderRaceBoard(true); });
  bind('vl_gcshow', 'gcShow', function () { renderRaceBoard(true); }); bind('vl_gcsay', 'gcSay'); bind('vl_tqsay', 'tqSay'); $('vl_ovwhen').value = cfg.ovWhen === 'chg' ? 'chg' : 'end'; $('vl_ovwhen').onchange = function () { cfg.ovWhen = this.value; save(); };
  $('vl_gcmin').value = cfg.gcMin; $('vl_gcmin').onchange = function () { var v = +this.value; if (v >= 0) { cfg.gcMin = v; save(); renderRaceBoard(true); } };
  $('vl_tqword').value = cfg.tqWord || ''; $('vl_tqword').oninput = function () { cfg.tqWord = this.value; save(); };
  $('vl_avgo').value = String(cfg.avgOut === undefined ? 15 : cfg.avgOut); $('vl_avgo').onchange = function () { cfg.avgOut = +this.value; save(); lastGSig = ''; renderRaceBoard(true); };
  $('vl_avgm').value = cfg.avgMode === 'site' ? 'site' : 'top10'; $('vl_avgm').onchange = function () { cfg.avgMode = this.value; save(); lastGSig = ''; renderRaceBoard(true); };
  $('vl_colreset').onclick = function () { cfg.colOrder = null; save(); renderColList(); renderRaceBoard(true); };
  $('vl_cols').addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('button[data-mv]') : null; if (!b) return;
    var o = colOrder(), k = b.getAttribute('data-k'), i = o.indexOf(k), j = i + (+b.getAttribute('data-mv'));
    if (i < 0 || j < 0 || j >= o.length) return;
    o.splice(i, 1); o.splice(j, 0, k); cfg.colOrder = o; save(); renderColList(); renderRaceBoard(true);
  });
  $('vl_cols').addEventListener('change', function (e) {
    var k = e.target.getAttribute && e.target.getAttribute('data-show'); if (!k) return;
    cfg.colHide[k] = !e.target.checked; save(); renderColList(); renderRaceBoard(true);
  });
  bind('vl_wake', 'wake', function () { (running || root.classList.contains('vl-lx')) && cfg.wake ? wakeOn() : wakeOff(); });
  bind('vl_fon', 'fuelOn', function () { updFuel(list(((SC() || {}).driverData) || {})); });
  bind('vl_run', 'runOn');
  [['vl_fmin', 'fuelMin', 0, 60], ['vl_fsec', 'fuelSec', 0, 59], ['vl_rmin', 'runMin', 0, 120], ['vl_rsec', 'runSec', 0, 59], ['vl_ptgt', 'pitTarget', 0.5, 120]].forEach(function (x) {
    var el = $(x[0]); el.value = cfg[x[1]];
    el.onchange = function () { var v = +this.value; if (!(v >= x[2] && v <= x[3])) v = cfg[x[1]]; cfg[x[1]] = v; this.value = v; save(); };
  });
  $('vl_pword').value = cfg.pitWord || '피트 인'; $('vl_pword').oninput = function () { cfg.pitWord = this.value.trim() || '피트 인'; save(); };
  [['vl_pfast', 'pitFast', '#3ddc84'], ['vl_pslow', 'pitSlow', '#ff5252']].forEach(function (x) {
    var el = $(x[0]); el.value = /^#[0-9a-f]{6}$/i.test(cfg[x[1]]) ? cfg[x[1]] : x[2]; el.oninput = function () { cfg[x[1]] = el.value; save(); };
  });
  $('vl_freset').onclick = fuelReset;
  /* ---- Google Drive sync (through the user's own "VoiceLab sync" Apps Script web app) ---- */
  var SYNC_LOCAL = ['syncUrl', 'syncKey', 'tab', 'open', 'full', '_ts', 'graphSel', 'zoom', 'bigView', 'gOpen', 'syncOk', 'v228s', 'graphAuto', 'nav'];   /* stay on this device */
  var syncQK = 'vlSyncQ', syncTmr = null, syncBusy = false, syncLast = 0, syncErr = '', syncFolder = '', syncPushT = null;
  function vlSafe(h) { return String(h || '').toLowerCase().replace(/[^a-z0-9.-]/g, '').replace(/\.liverc\.com$/, '').slice(0, 60) || 'track'; }
  function vlStamp(d) { var p2 = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':' + p2(d.getSeconds()); }
  function syncHash() { return cfg.syncUrl ? '&vl-sync=' + encodeURIComponent(cfg.syncUrl + '\n' + (cfg.syncKey || '')) : ''; }
  function syncShared() { var o = {}; Object.keys(cfg).forEach(function (k) { if (SYNC_LOCAL.indexOf(k) < 0) o[k] = cfg[k]; }); return o; }
  function syncSigOf() { return JSON.stringify(syncShared()); }
  function gmGet(cb) {
    try { if (typeof GM_getValue === 'function') { cb(GM_getValue('vlSync', '') || ''); return; } } catch (e) {}
    try { if (typeof GM !== 'undefined' && GM.getValue) { GM.getValue('vlSync', '').then(function (v) { cb(v || ''); }, function () { cb(''); }); return; } } catch (e) {}
    cb('');
  }
  function gmSet(v) {
    try { if (typeof GM_setValue === 'function') { GM_setValue('vlSync', v); return; } } catch (e) {}
    try { if (typeof GM !== 'undefined' && GM.setValue) GM.setValue('vlSync', v); } catch (e) {}
  }
  function syncReq(o) {
    var body = JSON.stringify(Object.assign({ key: cfg.syncKey || '' }, o));
    return fetch(cfg.syncUrl, { method: 'POST', body: body, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, redirect: 'follow', credentials: 'omit' })
      .then(function (r) { return r.json(); }, function () { throw new Error('인터넷 또는 드라이브 스크립트에 연결할 수 없습니다'); })
      .then(function (j) { if (j && j.folder) syncFolder = j.folder; if (!j || !j.ok) throw new Error(j && j.err === 'key' ? '비밀 단어가 스크립트와 다릅니다' : '드라이브 오류: ' + ((j && j.err) || '알 수 없음')); return j; });
  }
  function syncQ() { try { return JSON.parse(localStorage.getItem(syncQK) || '{}') || {}; } catch (e) { return {}; } }
  function syncQSave(q) { try { localStorage.setItem(syncQK, JSON.stringify(q)); } catch (e) {} }
  function syncQN() { var q = syncQ(), n = 0; Object.keys(q).forEach(function (k) { n += q[k].length; }); return n; }
  /* rows waiting for Drive (kept in this browser, so a lost connection at the track only delays them) */
  function syncAdd(name, rows) {
    var q = syncQ(), cur = q[name] || [];
    if (/^practice_/.test(name)) { var by = {}; cur.concat(rows).forEach(function (r) { by[r[0]] = r; }); cur = Object.keys(by).map(function (k) { return by[k]; }); }
    else cur = cur.concat(rows);
    q[name] = cur; syncQSave(q);
    if (!syncTmr) syncTmr = setTimeout(syncFlush, 15000);
    syncShow();
  }
  function syncFlush() {
    syncTmr = null;
    if (!cfg.syncUrl || syncBusy) return Promise.resolve();
    var q = syncQ(), names = Object.keys(q); if (!names.length) return Promise.resolve();
    var name = names[0], rows = q[name];
    syncBusy = true;
    return syncReq({ a: 'add', name: name, rows: rows }).then(function () {
      var q2 = syncQ(), left = (q2[name] || []).slice(rows.length);
      if (/^practice_/.test(name)) { var sent = {}; rows.forEach(function (r) { sent[r[0] + '|' + JSON.stringify(r)] = 1; }); left = (q2[name] || []).filter(function (r) { return !sent[r[0] + '|' + JSON.stringify(r)]; }); }
      if (left.length) q2[name] = left; else delete q2[name];
      syncQSave(q2); syncLast = Date.now(); syncErr = ''; syncBusy = false; syncShow();
      if (Object.keys(q2).length) return syncFlush();
    }, function (e) {
      syncBusy = false; syncErr = (e && e.message) || '연결 안 됨'; syncShow();
      if (!syncTmr) syncTmr = setTimeout(syncFlush, 60000);   /* try again in a minute */
    });
  }
  function syncPushSoon() { clearTimeout(syncPushT); syncPushT = setTimeout(syncPush, 3000); }
  function syncPush() {
    if (!cfg.syncUrl || cfg.syncOk !== cfg.syncUrl) return Promise.resolve();
    var o = syncShared(); o._ts = cfg._ts || Date.now();
    return syncReq({ a: 'cfgSet', cfg: JSON.stringify(o) }).then(function () { syncLast = Date.now(); syncErr = ''; syncShow(); }, function (e) { syncErr = (e && e.message) || '연결 안 됨'; syncShow(); });
  }
  /* on open: the newer settings win — Drive's are applied here (panel rebuilt), or ours go up */
  /* keep this device's settings before Drive's replace them, so they can be put back */
  function syncKeepPrev() { try { localStorage.setItem('vlCfgPrev', JSON.stringify({ t: Date.now(), cfg: syncShared() })); } catch (e) {} }
  function syncApply(r, rts, msg) {
    syncKeepPrev();
    var n = Object.assign({}, r); SYNC_LOCAL.forEach(function (k) { if (k !== '_ts') n[k] = cfg[k]; }); n._ts = rts; n.syncOk = cfg.syncUrl;
    var txt = JSON.stringify(n);
    try { localStorage.setItem(LS, txt); } catch (e) {}
    try { if (DESK && DESK.cfgSet) DESK.cfgSet(txt); } catch (e) {}
    syncLast = Date.now();
    window.__vlSyncNote = msg || '☁ 드라이브의 설정을 적용했습니다';
    root.remove(); stopAll(); main();   /* rebuild the panel with Drive's settings */
  }
  /* on open: the newer settings win — Drive's are applied here (panel rebuilt), or ours go up.
     A device connecting to this Drive for the first time always takes Drive's settings (a fresh device must not overwrite them). */
  function syncStart(manual) {
    if (!cfg.syncUrl) { syncReady = true; syncSig = syncSigOf(); syncShow(); return Promise.resolve(); }
    syncErr = ''; syncShow('연결 중…');
    return syncReq({ a: 'cfgGet' }).then(function (j) {
      var r = null; try { r = j.cfg ? JSON.parse(j.cfg) : null; } catch (e) {}
      var first = cfg.syncOk !== cfg.syncUrl;
      var rts = r ? +r._ts || 0 : 0, lts = manual ? +cfg._ts || 0 : syncTs0;
      if (r && (first || rts > lts)) { syncApply(r, rts, first ? '☁ 드라이브의 설정을 받았습니다 (이 기기 첫 연결)' : ''); return; }
      cfg.syncOk = cfg.syncUrl;
      syncReady = true; syncSig = syncSigOf(); syncLast = Date.now(); save();
      if (!r || lts > rts) { if (!cfg._ts) cfg._ts = Date.now(); return syncPush(); }
      syncShow();
    }).then(function () { return syncFlush(); }, function (e) { syncReady = true; syncSig = syncSigOf(); syncErr = (e && e.message) || '연결 안 됨'; syncShow(); });
  }
  function syncShow(msg) {
    try {
      var el = $('vl_sst'), dot = $('vl_sdot'), n = syncQN(), hh = function (t) { var d = new Date(t); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); };
      if (!cfg.syncUrl) { el.textContent = '꺼짐 — 이 기기 안에만 저장합니다'; dot.textContent = ''; return; }
      dot.innerHTML = syncErr ? '<b style="color:#ff6b6b">● 연결 안 됨</b>' : '<b style="color:#3ddc84">● 연결됨</b>';
      el.innerHTML = esc(msg || (syncErr ? '⚠ ' + syncErr : (syncFolder ? '드라이브 폴더 “' + syncFolder + '”' : '드라이브') + (syncLast ? ' · 마지막 동기화 ' + hh(syncLast) : ''))) + (n ? ' · 올릴 기록 ' + n + '줄 대기' : '');
    } catch (e) {}
  }
  $('vl_surl').value = cfg.syncUrl || ''; $('vl_skey').value = cfg.syncKey || '';
  function syncSetAddr() {
    var u = $('vl_surl').value.trim(), k = $('vl_skey').value.trim();
    if (u && !/^https:\/\/script\.google(usercontent)?\.com\//.test(u)) { syncErr = 'script.google.com 으로 시작하는 웹 앱 URL을 넣으세요'; syncShow(); return false; }
    var changed = u !== (cfg.syncUrl || '') || k !== (cfg.syncKey || '');
    cfg.syncUrl = u; cfg.syncKey = k; gmSet(u ? JSON.stringify([u, k]) : ''); save();
    return changed;
  }
  $('vl_surl').onchange = $('vl_skey').onchange = function () { if (syncSetAddr()) { syncReady = false; syncStart(true); } };
  $('vl_stest').onclick = function () {
    if (syncSetAddr() === false && !cfg.syncUrl) return;
    if (!cfg.syncUrl) { syncShow(); return; }
    syncShow('확인 중…');
    syncReq({ a: 'ping' }).then(function (j) { syncFolder = j.folder || ''; syncErr = ''; syncShow('✓ 연결됨 — 드라이브 폴더 “' + syncFolder + '”'); }, function (e) { syncErr = (e && e.message) || '연결 안 됨 — URL과 배포 설정(액세스: 모든 사용자)을 확인하세요'; syncShow(); });
  };
  $('vl_snow').onclick = function () { if (!cfg.syncUrl) return; syncReady = false; syncStart(true); };
  /* two taps to confirm (no browser dialogs on the LiveRC page) */
  function twoTap(b, label, ask, run) {
    b.onclick = function () {
      if (!cfg.syncUrl) { syncErr = '먼저 웹 앱 URL을 넣으세요'; syncShow(); return; }
      if (b.getAttribute('data-ask')) { b.removeAttribute('data-ask'); clearTimeout(b._t); b.textContent = label; run(); return; }
      b.setAttribute('data-ask', '1'); b.textContent = ask; b._t = setTimeout(function () { b.removeAttribute('data-ask'); b.textContent = label; }, 4000);
    };
  }
  twoTap($('vl_sdown'), '⬇ 드라이브 설정 받기', '한 번 더 누르면 이 기기 설정을 바꿈', function () {
    syncShow('받는 중…');
    syncReq({ a: 'cfgGet' }).then(function (j) {
      var r = null; try { r = j.cfg ? JSON.parse(j.cfg) : null; } catch (e) {}
      if (!r) { syncShow('드라이브에 저장된 설정이 없습니다'); return; }
      syncApply(r, +r._ts || Date.now(), '☁ 드라이브의 설정을 받았습니다');
    }, function (e) { syncErr = (e && e.message) || '연결 안 됨'; syncShow(); });
  });
  twoTap($('vl_sup'), '⬆ 이 기기 설정 올리기', '한 번 더 누르면 드라이브 설정을 바꿈', function () {
    syncShow('올리는 중…');
    syncReq({ a: 'ping' }).then(function () {
      cfg.syncOk = cfg.syncUrl; cfg._ts = Date.now(); syncTs0 = cfg._ts; syncReady = true; syncSig = syncSigOf(); save();
      return syncPush().then(function () { if (!syncErr) syncShow('✓ 이 기기 설정을 드라이브에 올렸습니다'); });
    }, function (e) { syncErr = (e && e.message) || '연결 안 됨'; syncShow(); });
  });
  (function () {
    var pv = null; try { pv = JSON.parse(localStorage.getItem('vlCfgPrev') || 'null'); } catch (e) {}
    if (!pv || !pv.cfg || Date.now() - pv.t > 14 * 864e5) return;
    var b = $('vl_sprev'), d = new Date(pv.t);
    var lab = '↩ 받기 전 설정으로 (' + (d.getMonth() + 1) + '/' + d.getDate() + ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) + ')';
    b.style.display = ''; b.textContent = lab;
    b.onclick = function () {
      if (!b.getAttribute('data-ask')) { b.setAttribute('data-ask', '1'); b.textContent = '한 번 더 누르면 되돌림'; setTimeout(function () { b.removeAttribute('data-ask'); b.textContent = lab; }, 4000); return; }
      var n = Object.assign({}, pv.cfg); SYNC_LOCAL.forEach(function (k) { n[k] = cfg[k]; }); n._ts = Date.now();
      try { localStorage.removeItem('vlCfgPrev'); localStorage.setItem(LS, JSON.stringify(n)); } catch (e) {}
      try { if (DESK && DESK.cfgSet) DESK.cfgSet(JSON.stringify(n)); } catch (e) {}
      window.__vlSyncNote = '↩ 받기 전 설정으로 되돌렸습니다' + (cfg.syncUrl && cfg.syncOk === cfg.syncUrl ? ' — 드라이브에도 올립니다' : '');
      root.remove(); stopAll(); main();
    };
  })();
  /* run alert word */
  $('vl_rword').value = cfg.runWord || '주행 완료';
  $('vl_rword').onchange = function () { cfg.runWord = this.value.trim() || '주행 완료'; this.value = cfg.runWord; save(); };
  /* track bar show/hide (same flag as the ✕ on the bar) */
  /* settings groups: fold/unfold (remembered), one-line summary, master switches */
  function grpSet() {
    root.querySelectorAll('#vl_tab_set .grp').forEach(function (g) {
      var k = g.getAttribute('data-g');
      g.classList.toggle('open', !!(cfg.gOpen || {})[k]);
      g.classList.toggle('dim', (k === 'voice' && cfg.voiceOn === false) || (k === 'race' && cfg.raceOn === false) || (k === 'team' && !cfg.teamOn));
    });
  }
  function gsum() {
    try {
      var on = Object.keys(cfg.sel || {}).filter(function (k) { return cfg.sel[k] && cfg.sel[k].on; }), lab = function (k) { return (cfg.sel[k] && cfg.sel[k].alias) || k; };
      var mm = function (m, s2) { return (+m || 0) + ':' + ('0' + (+s2 || 0)).slice(-2); };
      var v = [on.length ? lab(on[0]) + (on.length > 1 ? ' 외 ' + (on.length - 1) + '명' : '') : (cfg.all ? '전체 선수' : '선수 없음')];
      var r = [cfg.sayLap && '랩 수', cfg.sayTime && '랩타임', cfg.sayBest && '베스트', cfg.sayDelta && '베스트 차이'].filter(Boolean);
      if (r.length) v.push(r.join('·'));
      if (cfg.runOn) v.push((cfg.runWord || '주행 완료') + ' ' + (+cfg.projMin || 5) + '분');
      v.push({ def: '기본 음성', f1: '여성 1', f2: '여성 2', f3: '여성 3' }[cfg.voice || 'def'] || '기본 음성');
      $('vl_gs_voice').textContent = cfg.voiceOn === false ? '꺼짐 — 음성 안내 모두 쉼' : v.join(' · ');
      var rc = [cfg.closeOn && '접전 ' + (+cfg.closePct || 21) + '%', cfg.finOn !== false && '🏁 종료', cfg.remOn !== false && '남은 시간', (cfg.gapLead || cfg.gapAhead) && '차이 안내', cfg.gapBehind && '뒤차', cfg.posChg && '순위 변동', cfg.fuelOn && '주유 ' + mm(cfg.fuelMin, cfg.fuelSec), cfg.dingAhead && '앞차 알림음'].filter(Boolean);
      $('vl_gs_race').textContent = cfg.raceOn === false ? '꺼짐 — Behind 색·접전·LAPS 시간·종료·음성 안내·주유 모두 쉼' : (rc.join(' · ') || '켠 기능 없음');
      var nCol = 0; try { nCol = $('vl_cols').querySelectorAll('input[type=checkbox]:checked').length; } catch (e) {}
      var bd = [nCol ? '표시 항목 ' + nCol + '개' : '', cfg.paceColor !== false && '변화 색(' + ({ pace: 'Pace', avg: '평균', best: '베스트 차이' }[cfg.trendSrc] || 'Pace') + ')'].filter(Boolean);
      $('vl_gs_board').textContent = bd.join(' · ');
      $('vl_gs_prac').textContent = [cfg.consOn && 'Consistency ' + cfg.consPct + '%'].filter(Boolean).join(' · ');
      var sw = function (c) { return '<i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:' + c + ';margin:0 3px 0 0;vertical-align:0"></i>'; };
      $('vl_gs_color').innerHTML = sw(cfg.lapBest) + '베스트 · ' + sw(cfg.lapNear) + (+cfg.lapDev || 0.5) + '초 이내 · ' + sw(cfg.lapFar) + '그 이상';
      var tcp = null; try { tcp = tcCup(null, false); } catch (e) {}
      $('vl_gs_team').textContent = !cfg.teamOn ? '꺼짐' : ['팀 ' + teams().length, ({ count: '출전 수 기준', custom: '직접 입력' }[cfg.ptsMode] || '고정표'), tcp ? tcp.name + ' · 세션 ' + tcp.races.length + '개' : ''].filter(Boolean).join(' · ');
      $('vl_gs_gen').textContent = [cfg.wake && '화면 꺼짐 방지', cfg.syncUrl ? '☁ 드라이브 동기화' : '설정 파일'].filter(Boolean).join(' · ');
    } catch (e) {}
  }
  root.querySelectorAll('#vl_tab_set .grp > .gh').forEach(function (h) {
    h.onclick = function (e) {
      if (e.target.closest('.gsw')) return;
      var k = h.parentNode.getAttribute('data-g'); cfg.gOpen = cfg.gOpen || {}; cfg.gOpen[k] = !cfg.gOpen[k]; save(); grpSet();
    };
  });
  $('vl_gopen').onclick = function () { cfg.gOpen = { voice: 1, race: 1, board: 1, prac: 1, color: 1, gen: 1 }; save(); grpSet(); };
  $('vl_gclose').onclick = function () { cfg.gOpen = {}; save(); grpSet(); };
  $('vl_voiceOn').checked = cfg.voiceOn !== false;
  $('vl_voiceOn').onchange = function () { cfg.voiceOn = this.checked; if (!this.checked) try { vqClear(); spCancel(); } catch (e) {} save(); grpSet(); };
  /* 👥 team race: settings and the card */
  $('vl_teamOn').checked = !!cfg.teamOn;
  $('vl_teamOn').onchange = function () { cfg.teamOn = this.checked; if (cfg.teamOn) teamEnsure(); grpSet(); teamChanged(); };
  setTimeout(function () { try { teamSetRender(); gsumSafe(); } catch (e) {} }, 0);   /* after the rest of the panel is set up */
  function tmsg(t) { var m = $('vl_tmsg'); if (m) m.textContent = t; }
  $('vl_teamset').addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button'); if (!b) return;
    var o, cup;
    if (b.id === 'vl_tmadd') { var i = teams().length; cfg.teams = teams().concat([{ id: 't' + Date.now().toString(36), name: TEAM_DEF[i % TEAM_DEF.length], color: TEAM_COLS[i % TEAM_COLS.length] }]); teamChanged(); return; }
    if (b.classList.contains('tmdel')) {
      var t = teams()[+b.getAttribute('data-ti')]; if (!t || teams().length <= 2) return;
      cfg.teams = teams().filter(function (x) { return x !== t; }); cfg.teamOf = Object.assign({}, cfg.teamOf || {});
      Object.keys(cfg.teamOf).forEach(function (n) { if (cfg.teamOf[n] === t.id) delete cfg.teamOf[n]; }); teamChanged(); return;
    }
    if (b.classList.contains('tmchip')) {
      var n = b.getAttribute('data-n'), tid = b.getAttribute('data-t'); cfg.teamOf = Object.assign({}, cfg.teamOf || {});
      if (tid) cfg.teamOf[n] = tid; else delete cfg.teamOf[n]; teamChanged(); return;
    }
    if (b.id === 'vl_tmrf') { tmRosterGet(true); return; }
    if (b.id === 'vl_ptadd' || b.id === 'vl_ptdel') {
      var a = (cfg.ptsCustom || []).slice(); if (b.id === 'vl_ptadd') a.push(Math.max(0, (+a[a.length - 1] || 1) - 1)); else if (a.length > 1) a.pop();
      cfg.ptsCustom = a; teamChanged(); return;
    }
    if (b.id === 'vl_cupnew') { o = tcLoad(); o.cur = ''; tcSave(o); tcCup(o, true); tlast = null; teamChanged(); return; }
    if (b.id === 'vl_tcopy') {
      var txt = teamText('\t'); if (!txt) { tmsg('아직 기록이 없어요'); return; }
      try { navigator.clipboard.writeText(txt).then(function () { tmsg('복사했어요 — 엑셀·메모에 붙여 넣기'); }, function () { tmsg('복사하지 못했어요'); }); } catch (x) { tmsg('복사하지 못했어요'); }
      return;
    }
    if (b.id === 'vl_tcsv') {
      var csv = teamText(','); if (!csv) { tmsg('아직 기록이 없어요'); return; }
      csv = '﻿' + csv; var name = 'voicelab-team-' + todayS() + '.csv';
      if (DESK && DESK.saveSettings) { DESK.saveSettings(csv, name).then(function (p) { if (p) tmsg('저장했습니다: ' + p); }); return; }
      var a2 = document.createElement('a'); a2.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a2.download = name;
      document.body.appendChild(a2); a2.click(); setTimeout(function () { URL.revokeObjectURL(a2.href); a2.remove(); }, 1000); tmsg('내려받았습니다: ' + name); return;
    }
    if (b.id === 'vl_tclr') {
      if (!b.getAttribute('data-ask')) { b.setAttribute('data-ask', '1'); b.textContent = '한 번 더 누르면 비움'; setTimeout(function () { b.removeAttribute('data-ask'); b.textContent = '이 팀전 비우기'; }, 4000); return; }
      o = tcLoad(); cup = tcCup(o, false); if (cup) { cup.races = []; tcSave(o); } tlast = null; teamChanged(); return;
    }
  });
  $('vl_teamset').addEventListener('input', function (e) { if (e.target.id === 'vl_tmq') { tmQ = e.target.value.trim(); teamListRender(); } });
  $('vl_teamset').addEventListener('change', function (e) {
    var el = e.target, o, cup;
    if (el.id === 'vl_tmun') { tmUn = el.checked; teamListRender(); return; }
    if (el.id === 'vl_tmq') return;
    if (el.classList.contains('tmname')) { var t = teams()[+el.getAttribute('data-ti')]; if (t) { t.name = el.value.trim() || t.name; cfg.teams = teams().slice(); teamChanged(); } return; }
    if (el.classList.contains('tmc')) { var t2 = teams()[+el.getAttribute('data-ti')]; if (t2) { t2.color = el.value; cfg.teams = teams().slice(); teamChanged(); } return; }
    if (el.id === 'vl_ptsm') { cfg.ptsMode = el.value; teamChanged(); return; }
    if (el.classList.contains('tmpt')) { var a = (cfg.ptsCustom || []).slice(); a[+el.getAttribute('data-i')] = Math.max(0, +el.value || 0); cfg.ptsCustom = a; teamChanged(); return; }
    if (el.id === 'vl_cupsel') { o = tcLoad(); if (o.cups[el.value]) { o.cur = el.value; tcSave(o); } tlast = null; teamOpen = null; teamChanged(); return; }
    if (el.id === 'vl_cupname') { o = tcLoad(); cup = tcCup(o, false); if (cup) { cup.name = el.value.trim() || cup.name; tcSave(o); } teamChanged(); return; }
  });
  $('vl_team').addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button');
    if (!b) { var tr = e.target.closest && e.target.closest('tr.tsr'); if (tr && !(e.target.closest && e.target.closest('input'))) { var k = tr.getAttribute('data-ri'); teamOpen = k === 'live' ? 'live' : +k; renderTeam(true); } return; }
    if (b.getAttribute('data-ed')) { teamEdit = !teamEdit; renderTeam(true); return; }
    var di = b.getAttribute('data-del');
    if (di !== null) {
      if (!b.getAttribute('data-ask')) { b.setAttribute('data-ask', '1'); b.textContent = '빼기?'; setTimeout(function () { if (b.isConnected) { b.removeAttribute('data-ask'); b.textContent = '✕'; } }, 4000); return; }
      var o = tcLoad(), cup = tcCup(o, false); if (cup) { cup.races.splice(+di, 1); tcSave(o); } tlast = null; teamOpen = null; renderTeam(true); gsumSafe(); return;
    }
  });
  $('vl_team').addEventListener('toggle', function (e) { if (e.target.classList && e.target.classList.contains('tmdrv')) { cfg.teamDrvOpen = e.target.open; save(); } }, true);
  $('vl_team').addEventListener('change', function (e) {
    var el = e.target; if (!el.classList.contains('tme')) return;
    var o = tcLoad(), cup = tcCup(o, false); if (!cup) return;
    var rc = cup.races[+el.getAttribute('data-ri')], n = el.getAttribute('data-n'); if (!rc) return;
    var r = rc.res.filter(function (x) { return x.n === n; })[0];
    if (!r) { r = { n: n, pos: 0, laps: 0, best: 0, fin: false }; rc.res.push(r); }
    if (el.value === '') delete r.adj; else r.adj = +el.value || 0;
    tcSave(o); tlast = null; renderTeam(true);
  });
  $('vl_main').addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-mc]'); if (b) { md.sel = b.getAttribute('data-mc'); renderMain(true); } });
  $('vl_mstrip').addEventListener('click', function () { if (md.ok) setTab('main'); });
  $('vl_raceOn').checked = cfg.raceOn !== false;
  $('vl_raceOn').onchange = function () { cfg.raceOn = this.checked; save(); grpSet(); updFuel(list(((SC() || {}).driverData) || {})); };
  var save0 = save; save = function () { save0(); gsum(); };
  root.querySelector('#vl_tab_set').addEventListener('change', function () { setTimeout(gsum, 0); });
  root.querySelector('#vl_tab_set').addEventListener('click', function () { setTimeout(gsum, 0); });
  grpSet(); gsum();
  $('vl_fline').value = cfg.lineAfterPit ? '1' : '0'; $('vl_fline').onchange = function () { cfg.lineAfterPit = this.value === '1'; save(); };
  $('vl_fbtn').onclick = function () { cfg.fuelOn = !cfg.fuelOn; save(); $('vl_fon').checked = !!cfg.fuelOn; updFuel(list(((SC() || {}).driverData) || {})); };
  $('vl_voice').value = VPRESET[cfg.voice] ? cfg.voice : 'def';
  $('vl_voice').onchange = function () { cfg.voice = this.value; save(); voiceInfo(); speak(cfg.voice === 'def' ? '기본 음성입니다' : '보이스랩 여성 음성입니다'); };
  voiceInfo();
  $('vl_rate').value = cfg.rate; $('vl_rv').textContent = cfg.rate;
  $('vl_rate').oninput = function () { cfg.rate = +this.value; $('vl_rv').textContent = cfg.rate; save(); };
  /* ---- online / offline icon (desktop app) ---- */
  var NET_ON = '<svg viewBox="0 0 24 24"><path fill="#3ddc84" d="M19.4 10.1A7 7 0 0 0 6.2 8.2 5.5 5.5 0 0 0 6.5 19h12.4a4.5 4.5 0 0 0 .5-8.9z"/><path fill="none" stroke="#0b3d1f" stroke-width="2" d="M9 14l2 2 4-4"/></svg>';
  var NET_OFF = '<svg viewBox="0 0 24 24"><path fill="#ff6b6b" d="M19.4 10.1A7 7 0 0 0 6.2 8.2 5.5 5.5 0 0 0 6.5 19h12.4a4.5 4.5 0 0 0 .5-8.9z"/><path stroke="#3d0b0b" stroke-width="2" d="M9.5 11.5l5 5M14.5 11.5l-5 5"/></svg>';
  function setNet(on) { var n = $('vl_net'); n.style.display = ''; n.innerHTML = on ? NET_ON : NET_OFF; n.title = on ? '온라인 — LiveRC 실시간 데이터 수신 가능' : '오프라인 — 저장된 CSV 기록만 볼 수 있습니다'; }
  if (DESK) {
    try { var nv = DESK.onNet ? DESK.onNet(function (v) { setNet(!!v); }) : navigator.onLine; setNet(nv === undefined ? navigator.onLine : !!nv); } catch (e) { setNet(navigator.onLine); }
    try { W.addEventListener('online', function () { setNet(true); }); W.addEventListener('offline', function () { setNet(false); }); } catch (e) {}
  }
  /* ---- settings file: CSV with one "key,value" row per setting (value = JSON) ---- */
  function csvCell(v) { v = String(v); return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function csvParse(text) {
    var rows = [], row = [], cur = '', q = false, i = 0; text = String(text).replace(/^﻿/, '');
    for (; i < text.length; i++) {
      var c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
      else if (c === '"') q = true;
      else if (c === ',') { row.push(cur); cur = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
      else cur += c;
    }
    if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
    return rows;
  }
  function cfgCSV() {
    return '﻿key,value\r\n' + CFG_KEYS.map(function (k) { return csvCell(k) + ',' + csvCell(JSON.stringify(cfg[k] === undefined ? null : cfg[k])); }).join('\r\n') + '\r\n';
  }
  function cfgFromCSV(text) {
    var rows = csvParse(text), n = 0, bad = 0;
    if (!rows.length || String(rows[0][0]).trim() !== 'key') throw new Error('보이스랩 설정 CSV가 아닙니다 (첫 줄이 key,value 이어야 함)');
    rows.slice(1).forEach(function (r) {
      var k = (r[0] || '').trim(); if (!k || CFG_KEYS.indexOf(k) < 0) return;
      try { var v = JSON.parse(r[1]); if (v === null && CFG_DEF[k] !== null) v = CFG_DEF[k]; cfg[k] = v; n++; } catch (e) { bad++; }
    });
    return { n: n, bad: bad };
  }
  function cfgMsg(t) { $('vl_cfgmsg').textContent = t; $('vl_cfgmsg').style.color = '#ff7a1a'; }
  $('vl_cfgexp').onclick = function () {
    var csv = cfgCSV(), name = 'voicelab-settings-' + todayS() + '.csv';
    if (DESK && DESK.saveSettings) { DESK.saveSettings(csv, name).then(function (p) { if (p) cfgMsg('저장했습니다: ' + p); }); return; }
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    cfgMsg('내려받았습니다: ' + name);
  };
  function applyImported(text) {
    try {
      var r = cfgFromCSV(text); save();
      cfgMsg('설정 ' + r.n + '개를 가져왔습니다' + (r.bad ? ' (읽지 못한 값 ' + r.bad + '개)' : '') + '. 화면을 새로 고칩니다…');
      setTimeout(function () { location.reload(); }, 900);
    } catch (e) { cfgMsg('가져오기 실패: ' + e.message); }
  }
  $('vl_cfgimp').onclick = function () {
    if (DESK && DESK.openSettings) { DESK.openSettings().then(function (t) { if (t) applyImported(t); }); return; }
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.csv,text/csv';
    inp.onchange = function () { var f = inp.files && inp.files[0]; if (!f) return; var fr = new FileReader(); fr.onload = function () { applyImported(fr.result); }; fr.readAsText(f, 'utf-8'); };
    inp.click();
  };
  /* ---- track bar (race board / practice): go to another LiveRC track, last 5 tracks as buttons, can be hidden ---- */
  var curTrk = (location.host.match(/^([a-z0-9-]+)\.liverc\.com$/i) || [])[1];
  var tkFrom = '', tkPg = '';
  curTrk = curTrk ? curTrk.toLowerCase() : '';
  /* each track is its own site (own storage), so the recent list travels in the address when moving: #vl-trk=a,b,c */
  var hm = location.hash.match(/vl-trk=([a-z0-9,-]*)/i);
  if (hm) {
    var carried = hm[1].toLowerCase().split(',').filter(Boolean);
    cfg.trkRecent = (cfg.trkRecent || []).concat(carried);
    var hf = location.hash.match(/vl-fav=([a-z0-9,-]*)/i);
    if (hf) cfg.trkFav = hf[1].toLowerCase().split(',').filter(Boolean);   /* favourites travel with the address too (every track site keeps its own storage) */
    var hfr = location.hash.match(/vl-from=([a-z0-9-]*)/i), hpg = location.hash.match(/vl-pg=([a-z]*)/i);
    tkFrom = hfr ? hfr[1].toLowerCase() : ''; tkPg = hpg ? hpg[1] : '';
    if (/^#vl-trk=[a-z0-9,-]*(&vl-(fav|from|pg)=[a-z0-9,-]*)*(&vl-sync=[^&]*)?$/i.test(location.hash)) try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  }
  if (curTrk && curTrk !== 'www' && curTrk !== 'live') {
    var seenT = {};
    cfg.trkRecent = (hm ? hm[1].toLowerCase().split(',').filter(Boolean) : []).length ? [curTrk].concat(hm[1].toLowerCase().split(',')) : [curTrk].concat(cfg.trkRecent || []);
    cfg.trkRecent = cfg.trkRecent.filter(function (t) { if (!t || seenT[t]) return false; seenT[t] = 1; return true; }).slice(0, trkMax()); save();
  }
  function trkHash(list) {
    return '#vl-trk=' + list.join(',') + ((cfg.trkFav || []).length ? '&vl-fav=' + cfg.trkFav.join(',') : '');
  }
  function trkGo(t, pg) {
    t = String(t || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\.liverc\.com.*$/, '').replace(/[^a-z0-9-]/g, '');
    if (!t) return;
    var prac = pg ? pg === 'prac' : (pracOnly || cfg.tab === 'prac');
    var keep = [t].concat(cfg.trkRecent || []).filter(function (x, i, a) { return x !== 'live' && a.indexOf(x) === i; }).slice(0, trkMax());
    location.href = 'https://' + t + '.liverc.com' + (prac ? '/practice/' : '/live/scoring/') + trkHash(keep) + syncHash();
  }
  /* 📍 트랙 tab on a track's page: open LiveRC's track list, where VoiceLab becomes the picker */
  function trkPick(pg) {
    pg = pg || ((pracOnly || cfg.tab === 'prac') ? 'prac' : 'board');
    location.href = 'https://live.liverc.com/' + trkHash((cfg.trkRecent || []).filter(function (x) { return x !== 'live'; }).slice(0, trkMax())) + (curTrk && curTrk !== 'live' ? '&vl-from=' + curTrk : '') + '&vl-pg=' + pg + syncHash();
  }
  /* 📍 트랙 tab on a track's page: shows the current track, favourites/recents and the full-list button — nothing moves until one of those is pressed */
  var thPg = 'board';
  function renderTrk() {
    var el = $('vl_th'); if (!el) return;
    if (trkOnly) { el.innerHTML = ''; return; }
    var fav = cfg.trkFav || [], seen = {};
    var list = fav.concat(cfg.trkRecent || []).filter(function (t) { if (!t || t === 'live' || seen[t]) return false; seen[t] = 1; return true; }).slice(0, 10);
    el.innerHTML =
      '<div class="thc"><div class="ths">지금 트랙</div><div class="thn">📍 ' + esc(curTrk || '-') + '</div><div class="ths">' + esc(curTrk || '-') + '.liverc.com · ' + (pracOnly ? '연습 기록' : '라이브 스코어링') + ' 페이지</div></div>' +
      '<div class="thc"><div class="ths">★ 즐겨찾기 · 최근 — 눌러서 이동</div>' +
      (list.length ? '<div class="thchips">' + list.map(function (t) { return '<button data-trk="' + esc(t) + '"' + (t === curTrk ? ' class="cur" title="지금 트랙"' : '') + '>' + (fav.indexOf(t) >= 0 ? '★ ' : '') + esc(t) + '</button>'; }).join('') + '</div>' : '<div class="ths" style="margin-top:6px">아직 없어요 — 아래 전체 트랙에서 찾아 주세요 (★는 트랙 목록에서 표시)</div>') +
      '<div class="thpg">가는 곳: <button data-pg="board"' + (thPg === 'board' ? ' class="on"' : '') + '>🏁 라이브 스코어링</button><button data-pg="prac"' + (thPg === 'prac' ? ' class="on"' : '') + '>📊 연습 기록</button></div></div>' +
      '<button id="vl_thall">🔍 전체 트랙에서 찾기 (LiveRC 트랙 목록)</button>' +
      '<div class="thnote">누르면 live.liverc.com 트랙 목록으로 이동해 검색 · 필터 · ★ 즐겨찾기</div>';
  }
  $('vl_th').addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button'); if (!b) return;
    if (b.id === 'vl_thall') { trkPick(thPg); return; }
    var pg = b.getAttribute('data-pg'); if (pg) { thPg = pg; renderTrk(); return; }
    var t = b.getAttribute('data-trk'); if (t && t !== curTrk) trkGo(t, thPg);
  });
  /* ---------- 📍 track picker (on live.liverc.com) ----------
     LiveRC's track list page holds every track (1,200+) in one table: row data-href "//sub.liverc.com/live/",
     icons status_2 = racing, status_1 = open practice, status_video_1 = live video, status_featured; "1 minute ago"; name; current event */
  var tk = { list: null, busy: false, q: '', f: 'all', err: '' };
  function tkParse(doc) {
    var out = [];
    [].forEach.call(doc.querySelectorAll('table.track_list tbody tr'), function (tr, i) {
      var a = tr.querySelector('a[href*=".liverc.com"]'), href = tr.getAttribute('data-href') || (a && a.getAttribute('href')) || '';
      var m = href.match(/\/\/([a-z0-9-]+)\.liverc\.com/i); if (!m) return;
      var st = tr.querySelector('.status_2') ? 2 : tr.querySelector('.status_1') ? 1 : 0;
      var nm = tr.querySelector('strong'), ev = tr.querySelector('.indent'), ago = tr.querySelector('small small') || tr.querySelector('td small');
      out.push({ s: m[1].toLowerCase(), n: nm ? nm.textContent.trim() : m[1], e: ev ? ev.textContent.replace(/\s+/g, ' ').trim() : '', st: st, v: !!tr.querySelector('.status_video_1'), ft: !!tr.querySelector('.status_featured'), t: ago ? ago.textContent.trim() : '', i: i });
    });
    return out;
  }
  function tkAgo(t) {
    var m = String(t || '').match(/(\d+)\s*(second|minute|hour|day|week|month|year)/i); if (!m) return t || '';
    return m[1] + ({ second: '초', minute: '분', hour: '시간', day: '일', week: '주', month: '달', year: '년' }[m[2].toLowerCase()]) + ' 전';
  }
  function tkOpen() {
    tkRender();
    if (tk.list || tk.busy) return;
    tk.busy = true;
    var fromDom = function () { return tkParse(document); };
    fetch('/', { credentials: 'same-origin' }).then(function (r) { return r.text(); }).then(function (h) {
      var l = tkParse(new DOMParser().parseFromString(h, 'text/html')); tk.list = l.length ? l : fromDom();
    }, function () { tk.list = fromDom(); }).then(function () { tk.busy = false; if (!tk.list.length) tk.err = '트랙 목록을 읽지 못했어요'; tkRender(); });
  }
  function tkGoPick(s2) { trkGo(s2, tkPg === 'prac' ? 'prac' : 'board'); }
  function tkRender() {
    var box = $('vl_tk'); if (!box) return;
    var L = tk.list || [], fav = cfg.trkFav || [], rec = (cfg.trkRecent || []).filter(function (x) { return x !== 'live'; });
    var by = {}; L.forEach(function (x) { by[x.s] = x; });
    var nKr = function (x) { return /[가-힣]/.test(x.n + x.e); };
    var pass = function (x) {
      if (tk.f === 'race' && x.st !== 2) return false; if (tk.f === 'prac' && x.st !== 1) return false; if (tk.f === 'kr' && !nKr(x)) return false;
      return !tk.q || kmatch(x.n, tk.q) || kmatch(x.s, tk.q) || kmatch(x.e, tk.q);
    };
    var hl = function (txt) {
      txt = String(txt || ''); var q = tk.q.trim(); if (!q) return esc(txt);
      var i = txt.toLowerCase().indexOf(q.toLowerCase()); if (i < 0) return esc(txt);
      return esc(txt.slice(0, i)) + '<span class="tkhl">' + esc(txt.slice(i, i + q.length)) + '</span>' + esc(txt.slice(i + q.length));
    };
    var row = function (x) {
      var on = fav.indexOf(x.s) >= 0, cur = x.s === tkFrom;
      return '<div class="tkr' + (cur ? ' cur' : '') + '" data-s="' + esc(x.s) + '"><span class="tki">' + (x.st === 2 ? '🏁' : x.st === 1 ? '🟢' : '·') + (x.v ? '<small>📹</small>' : '') + '</span>' +
        '<div class="tkn"><b>' + hl(x.n) + '</b> <span class="tks">' + hl(x.s) + '</span>' + (x.e ? '<div class="tke">' + hl(x.e) + '</div>' : '') + '</div>' +
        '<div class="tkt"><button class="tkst' + (on ? ' on' : '') + '" data-fav="' + esc(x.s) + '" title="즐겨찾기">' + (on ? '★' : '☆') + '</button><br>' + esc(tkAgo(x.t)) + '</div></div>';
    };
    var h = '<div class="tktop">🌐 <b>live.liverc.com</b> ' + (tk.busy ? '<span style="color:#aaa">목록 읽는 중…</span>' : tk.err ? '<span style="color:#ff9a9a">⚠ ' + esc(tk.err) + '</span>' : '<span style="color:#3ddc84">● 실시간 목록 ' + L.length.toLocaleString() + '곳</span>') +
      (tkFrom ? '<button class="pb2" id="vl_tkback">↩ ' + esc((by[tkFrom] || {}).n || tkFrom) + '(으)로</button>' : '') +
      '<div class="tkfrom">' + (tkFrom ? '지금 있던 트랙: ' + esc((by[tkFrom] || {}).n || tkFrom) + ' (' + esc(tkFrom) + ') · ' : '') + '고르면 그 트랙 ' + (tkPg === 'prac' ? '연습 기록' : '라이브 스코어링') + '으로</div></div>';
    h += '<input type="search" id="vl_tkq" placeholder="트랙 이름 · 주소 · 대회 이름 · 초성" value="' + esc(tk.q) + '" autocomplete="off">';
    h += '<div class="tkf">' + [['all', '전체'], ['race', '🏁 레이스 중'], ['prac', '🟢 연습 중'], ['kr', '🇰🇷 한글 트랙']].map(function (f) { return '<button class="tkc' + (tk.f === f[0] ? ' on' : '') + '" data-f="' + f[0] + '">' + f[1] + '</button>'; }).join('') + '</div>';
    h += '<div id="vl_tkl"></div>';
    h += '<div class="tknote">누르면 이동 · ☆ = 즐겨찾기 · 상태와 대회 이름은 이 페이지에서 바로 읽어 실시간<br><span class="tkman">주소 직접 입력 <input id="vl_tkman" placeholder="예: thetrackkr" autocomplete="off"><button class="pb2" id="vl_tkgo">이동</button></span></div>';
    if (!box.querySelector('#vl_tkq')) box.innerHTML = h;
    else { box.querySelector('.tktop').outerHTML = h.match(/^<div class="tktop">[\s\S]*?<\/div><\/div>/)[0]; box.querySelectorAll('.tkc').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-f') === tk.f); }); }
    var top = fav.concat(rec).filter(function (x, i, a) { return a.indexOf(x) === i; }).map(function (x2) { return by[x2] || { s: x2, n: x2, e: '', st: 0, t: '', i: 1e9 }; }).filter(pass);
    var topS = {}; top.forEach(function (x) { topS[x.s] = 1; });
    var rest = L.filter(function (x) { return !topS[x.s] && pass(x); });
    var lh = (top.length ? '<div class="tkgh">★ 즐겨찾기 · 최근</div>' + top.map(row).join('') : '') +
      '<div class="tkgh">' + (tk.q || tk.f !== 'all' ? '찾은 트랙 ' + rest.length : '모든 트랙 ' + rest.length) + ' <small>(최근 활동순)</small></div>' +
      rest.slice(0, 150).map(row).join('') + (rest.length > 150 ? '<div class="tknote">… ' + (rest.length - 150) + '곳 더 — 검색으로 좁혀 보세요</div>' : '') +
      (!tk.busy && L.length && !rest.length && !top.length ? '<div class="tknote">찾는 트랙이 없어요</div>' : '');
    $('vl_tkl').innerHTML = lh;
  }
  $('vl_tk').addEventListener('input', function (e) { if (e.target.id === 'vl_tkq') { tk.q = e.target.value.trim(); tkRender(); } });
  $('vl_tk').addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.id === 'vl_tkman' && !e.isComposing) tkGoPick(e.target.value); });
  $('vl_tk').addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button,.tkr'); if (!b) return;
    if (b.id === 'vl_tkback') { tkGoPick(tkFrom); return; }
    if (b.id === 'vl_tkgo') { tkGoPick($('vl_tkman').value); return; }
    var f = b.getAttribute('data-f'); if (f) { tk.f = f; tkRender(); return; }
    var fv = b.getAttribute('data-fav');
    if (fv) { var a = (cfg.trkFav || []).slice(), i = a.indexOf(fv); if (i >= 0) a.splice(i, 1); else a.unshift(fv); cfg.trkFav = a.slice(0, 20); save(); tkRender(); return; }
    var s2 = b.getAttribute('data-s'); if (s2) tkGoPick(s2);
  });
  /* no start/stop button: voice runs whenever at least one driver is picked for announcements (checked, typed in, or "all"),
     the status pill mutes / unmutes for a while without touching the picks */
  var muted = false;
  /* browsers (iPhone Safari above all) only let a page speak after the person has touched it once */
  var unlocked = NB || !hasSpeech || !!DESK || !!(navigator.userActivation && navigator.userActivation.hasBeenActive && !IOS);   /* PC app: speech allowed without a touch (if not, the not-allowed error brings the banner back) */
  function voiceCount() { return cfg.all ? -1 : Object.keys(cfg.sel).filter(function (k) { return cfg.sel[k] && cfg.sel[k].on; }).length + (targets ? targets.length : 0); }
  var paint = function () {
    var b = $('vl_go'), n = voiceCount();
    b.className = 'vl-st ' + (!n ? 'no' : muted ? 'mu' : 'on');
    var L = function (lg, sh) { return '<span class="vl-pl">' + lg + '</span><span class="vl-ps">' + sh + '</span>'; }, cnt = n < 0 ? '전체' : n + '명';   /* long label / short label for phones */
    b.innerHTML = !n ? L('🔇 안내 없음', '🔇 없음') : muted ? L('🔇 음소거', '🔇 음소거') : L('🔊 안내 ' + cnt, '🔊 ' + cnt);
    b.title = !n ? '안내할 선수가 없어요 — 눌러서 선수 고르기' : muted ? '눌러서 다시 켜기' : '눌러서 잠시 음소거';
    $('vl_fab').classList.toggle('on', running);
    $('vl_unl').classList.toggle('on', running && !unlocked);
  };
  function autoRun() {
    var want = voiceCount() !== 0 && !muted;
    if (want !== running) {
      running = want;
      if (running) { seed(); spk.q = 0; if (cfg.wake) wakeOn(); }
      else { vqClear(); if (NB) native({ type: 'stop' }); else if (hasSpeech) spCancel(); if (!wakeLx()) wakeOff(); audioOff(); }
    }
    paint();
  }
  $('vl_go').onclick = function () {
    if (!voiceCount()) { setTab('set'); try { var g = root.querySelector('.grp[data-g="voice"]'); if (g && !g.classList.contains('open')) g.querySelector('.gh').click(); g.scrollIntoView({ block: 'start' }); } catch (e) {} return; }
    muted = !muted; autoRun();
  };
  function unlock() {
    if (unlocked) return; unlocked = true;
    try { if (hasSpeech && !NB) { var u = new SpeechSynthesisUtterance(' '); u.volume = 0; u.lang = 'ko-KR'; speechSynthesis.speak(u); } } catch (e) {}
    audioOn(); if (running && cfg.wake) wakeOn(); paint();   /* iOS: the tone engine must be started by a touch too */
  }
  document.addEventListener('click', unlock, true); document.addEventListener('touchend', unlock, true); document.addEventListener('keydown', unlock, true);
  $('vl_unl').onclick = function () { unlock(); };

  /* ---------- 🔄 update check (GitHub namogun80/voicelab · version.json) ---------- */
  var GH = 'namogun80/voicelab', UPD_JSON = 'https://raw.githubusercontent.com/' + GH + '/main/version.json';
  var UPD_US = 'https://raw.githubusercontent.com/' + GH + '/main/voicelab.user.js';
  var UPD_LD = 'https://raw.githubusercontent.com/' + GH + '/main/voicelab-auto.user.js';
  /* iPhone (Userscripts app): opening a .user.js only shows its text → hand over a file to download instead (tapped as a real link, so Safari allows it) */
  var dlUrl = {};
  function dlPrep(key, url, cb) {
    if (dlUrl[key]) { cb && cb(); return; }
    fetch(url + '?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }).then(function (t) {
      dlUrl[key] = URL.createObjectURL(new Blob([t], { type: 'application/octet-stream' })); cb && cb();
    }).catch(function (e) { upd.err = String(e && e.message || e).slice(0, 60); cb && cb(); });
  }
  var IOS_STEPS = '<ol class="vl-dls"><li><b>파일</b> 앱 › <b>다운로드</b> 폴더 열기</li><li><b>voicelab.user.js</b> 길게 누르기 › <b>이동</b></li><li><b>Userscripts</b> 폴더 고르기 › <b>이동</b> › <b>대치</b></li><li>이 페이지 새로 고침 → 위 버전 확인</li></ol>' +
    '<div style="color:#aaa;font-size:14px">💡 설정 › Safari › 다운로드 위치를 <b>Userscripts</b> 폴더로 바꿔 두면 1~3번 없이 받기만 하면 돼요 (이름 뒤에 “-2”가 붙으면 예전 파일을 지우기)</div>';
  var upd = { busy: false, err: '', msg: '' };
  /* how this copy was started: PC app, userscript (Tampermonkey / Userscripts) or a bookmark */
  var KIND = DESK ? 'pc' : NB ? 'app' : window.__vlLoader ? 'ld' : window.__vlAuto ? 'us' : 'bm';
  var KIND_TXT = { pc: 'PC 앱', app: '아이폰 앱', ld: '자동 업데이트 유저스크립트', us: '유저스크립트', bm: '북마크' }[KIND];
  var IOSDL = KIND === 'us' && IOS;   /* iPhone + Userscripts app */
  function updGet() { try { return JSON.parse(localStorage.getItem('vlUpd') || '{}') || {}; } catch (e) { return {}; } }
  function updNewer(u) { return +u.ver > VER; }
  function updPaint() {
    var u = updGet(), nw = updNewer(u);
    $('vl_upddot').classList.toggle('on', nw);
    var v = $('vl_updv'); if (!v) return;
    v.innerHTML = '지금 <b style="color:#fff">v' + VERSION + '</b> · ' + KIND_TXT;
    $('vl_updb').textContent = upd.busy ? '확인 중…' : '업데이트 확인';
    var h = '';
    if (upd.err) h = '<div style="margin-top:6px;color:#ff9a9a">확인하지 못했어요 (' + esc(upd.err) + ') — 인터넷 연결을 확인하세요</div>';
    else if (nw) {
      var how = { us: IOSDL ? '아이폰은 파일로 받아서 바꿔요 · 받은 뒤 아래 순서대로' : 'Tampermonkey 설치 창이 열려요 · “업데이트”를 누른 뒤 이 페이지를 새로고침', ld: '페이지를 새로 고치면 새 버전으로 바뀌어요 (열 때마다 자동)', bm: '이 자리에서 바로 새 버전으로 바뀌어요 · 북마크를 “🔄 자동 업데이트 북마크”로 바꾸면 늘 최신', pc: '새 코어를 받아 이 화면을 다시 불러와요', app: '아이폰 앱은 새 앱 파일이 필요해요' }[KIND];
      h = '<div class="nw"><div><b style="color:#3ddc84">새 버전 v' + esc(u.version) + '</b> <small style="color:#9a9">' + esc(u.date || '') + '</small></div>' +
        (u.notes && u.notes.length ? '<ul>' + u.notes.slice(0, 6).map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' : '') +
        (IOSDL ? (dlUrl.us ? '<a class="ub go vl-dlb" id="vl_updgo" href="' + dlUrl.us + '" download="voicelab.user.js">⬇ 새 파일 받기 (voicelab.user.js)</a> ' : '<span class="ub go vl-dlb" style="opacity:.6">파일 준비 중…</span> ')
          : KIND !== 'app' ? '<button class="ub go" id="vl_updgo">지금 업데이트</button> ' : '') + '<small style="color:#aaa">' + how + '</small>' + (upd.msg ? '<div style="margin-top:4px;color:#ffd54a">' + esc(upd.msg) + '</div>' : '') +
        (IOSDL && upd.dl ? '<div class="vl-dlg"><b>✓ 받았어요 — 이렇게 바꾸세요</b>' + IOS_STEPS + '</div>' : '') + '</div>';
      if (IOSDL && !dlUrl.us) dlPrep('us', UPD_US, updPaint);
    } else if (u.t) h = '<div style="margin-top:6px;color:#3ddc84">최신 버전이에요 <small style="color:#888">(' + new Date(u.t).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' 확인)</small></div>';
    /* iPhone userscript: one-time switch to the self-updating userscript */
    if (IOSDL) h += '<div class="vl-dlg" style="border-color:#6a4a80;background:#1a1726"><b style="color:#e6c8ff">💡 한 번만 바꾸면 끝</b><br><b>자동 업데이트 유저스크립트</b>로 한 번 바꿔 두면, 앞으로는 열 때마다 깃허브의 최신 보이스랩을 받아 실행해서 <b>파일을 다시 바꿀 일이 없어요</b>.<br><span style="color:#aaa;font-size:14px">인터넷이 안 되면 마지막에 받아 둔 버전으로 실행 · 설정·기록은 그대로 · 받는 파일 이름도 voicelab.user.js라 같은 방법으로 대치</span><br>' +
      (dlUrl.ld ? '<a class="ub vl-dlb2" id="vl_updld" href="' + dlUrl.ld + '" download="voicelab.user.js">⬇ 자동 업데이트 유저스크립트 받기</a>' : '<button class="ub vl-dlb2" id="vl_updldp">⬇ 자동 업데이트 유저스크립트 받기</button>') +
      (upd.dlLd ? '<div style="margin-top:6px"><b>✓ 받았어요 — 이렇게 바꾸세요</b>' + IOS_STEPS + '</div>' : '') + '</div>';
    if (KIND === 'ld') h += '<div style="margin-top:6px;color:#aaa;font-size:14px">🔄 자동 업데이트 유저스크립트 — 페이지를 열 때마다 최신 버전을 받아 실행해요</div>';
    $('vl_updi').innerHTML = h;
    var g = $('vl_updgo');
    if (g && IOSDL) g.onclick = function () { setTimeout(function () { upd.dl = true; updPaint(); }, 300); };
    else if (g) g.onclick = updGo;
    var gl = $('vl_updld'); if (gl) gl.onclick = function () { setTimeout(function () { upd.dlLd = true; updPaint(); }, 300); };
    var gp = $('vl_updldp'); if (gp) gp.onclick = function () { gp.textContent = '파일 준비 중…'; dlPrep('ld', UPD_LD, updPaint); };
  }
  function updCheck() {
    if (upd.busy) return; upd.busy = true; upd.err = ''; updPaint();
    fetch(UPD_JSON + '?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(function (j) {
      var o = { t: Date.now(), ver: +j.ver || 0, version: String(j.version || ''), date: String(j.date || ''), notes: Array.isArray(j.notes) ? j.notes.map(String) : [] };
      try { localStorage.setItem('vlUpd', JSON.stringify(o)); } catch (e) {}
    }).catch(function (e) { upd.err = String(e && e.message || e).slice(0, 60); }).then(function () { upd.busy = false; updPaint(); });
  }
  function updGo() {
    if (KIND === 'ld') { location.reload(); return; }
    if (KIND === 'us') { window.open(UPD_US, '_blank'); upd.msg = '설치 창에서 업데이트한 뒤 이 페이지를 새로고침하세요'; updPaint(); return; }
    if (KIND === 'pc') { upd.msg = '새 코어를 받는 중…'; updPaint(); var p = DESK.coreUpdate ? DESK.coreUpdate() : Promise.resolve(); Promise.resolve(p).then(function () { location.reload(); }, function () { upd.msg = '받지 못했어요 — 앱을 다시 열어 보세요'; updPaint(); }); return; }
    /* bookmark: load the newest core of the latest commit right here; the newer copy takes over this panel */
    upd.msg = '새 버전을 불러오는 중…'; updPaint();
    var go = function (v) { var sc2 = document.createElement('script'); sc2.src = 'https://cdn.jsdelivr.net/gh/' + GH + '@' + v + '/voicelab-core.js'; sc2.onerror = function () { if (v !== 'main') go('main'); else { upd.msg = '불러오지 못했어요'; updPaint(); } }; document.head.appendChild(sc2); };
    fetch('https://api.github.com/repos/' + GH + '/commits/main').then(function (r) { return r.json(); }).then(function (j) { go(j && j.sha ? j.sha : 'main'); }, function () { go('main'); });
  }
  if ($('vl_updb')) $('vl_updb').onclick = updCheck;
  updPaint();
  if (Date.now() - (+updGet().t || 0) > 864e5) setTimeout(updCheck, 4000);   /* once a day, a few seconds after start */
  $('vl_test').onclick = function () { say('test', '남호, 28랩, 23.69초, 베스트 랩', -1); };
  paint();
  var hint = function (s) { $('vl_hint').textContent = s; };

  /* ---------- screen wake lock ---------- */
  var wl = null;
  function wakeOn() { if (NB) { native({ type: 'wake', on: true }); return; } try { navigator.wakeLock && navigator.wakeLock.request('screen').then(function (l) { wl = l; }).catch(function () {}); } catch (e) {} }
  function wakeOff() { if (NB) { native({ type: 'wake', on: false }); return; } try { wl && wl.release(); } catch (e) {} wl = null; }
  function wakeLx() { return cfg.wake && root.classList.contains('vl-lx'); }   /* PC / iPad: no voice engine running, but the race screen should stay on */
  setTimeout(function () { if (wakeLx()) wakeOn(); }, 2500);
  document.addEventListener('pointerdown', function () { if (wakeLx() && !wl) wakeOn(); }, true);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible') return;
    if ((running || wakeLx()) && cfg.wake) wakeOn();
    if (IOS && hasSpeech && !NB) { try { if (speechSynthesis.paused) speechSynthesis.resume(); if (spk.q) { spk.q = 0; spCancel(); } } catch (e) {} }
  });

  /* ---------- speech ---------- */
  /* Korean voices the device has; female ones by name (Windows Heami/SunHi, Chrome "Google 한국의", Apple Yuna/Sora …) */
  var FEM = /yuna|sora|heami|sun-?hi|seoyeon|ji-?min|yu-?jin|nara|google\s*한국|female|여성|여자/i, MALE = /injoon|hyunsu|bongjin|minsu|gookmin|male|남성|남자/i;
  var pickVoice = function () {
    if (!hasSpeech) return;
    var v = speechSynthesis.getVoices();
    koVoices = v.filter(function (x) { return /^ko/i.test(x.lang); });
    koVoice = koVoices[0] || null;
    femVoices = koVoices.filter(function (x) { return FEM.test(x.name) && !/\bmale\b/i.test(x.name.replace(/female/i, '')); });
    if (!femVoices.length) femVoices = koVoices.filter(function (x) { return !MALE.test(x.name); });
    try { voiceInfo(); } catch (e) {}
  };
  /* 기본 = the voice used so far; 여성 1·2·3 = female Korean voices of this device (several if it has them),
     each with its own tone (pitch / speed) so the three sound different even when the device has only one */
  /* voices that failed on this device (iOS lists voices it cannot actually use, e.g. not downloaded or a second voice of the same language) */
  var badVoice = {};
  function voiceFor() {
    var p = VPRESET[cfg.voice] || VPRESET.def;
    var v = p.i < 0 ? koVoice : (femVoices[p.i] || femVoices[0] || koVoice);
    if (v && badVoice[v.voiceURI]) v = koVoices.filter(function (x) { return !badVoice[x.voiceURI]; })[0] || null;
    return { voice: v, pitch: p.pitch, rate: p.rate };
  }
  /* the same voice taken from the current list (Safari can hand out stale voice objects that then speak nothing) */
  function liveVoice(v) {
    if (!v) return null;
    try { var l = speechSynthesis.getVoices(); for (var i = 0; i < l.length; i++) if (l[i].voiceURI === v.voiceURI) return l[i]; } catch (e) {}
    return null;
  }
  function voiceInfo() {
    var el = root.querySelector('#vl_vinfo'); if (!el) return;
    var vf = voiceFor();
    el.textContent = (vf.voice ? '이 기기: ' + vf.voice.name + (cfg.voice !== 'def' && !femVoices.length ? ' (여성 음성 없음)' : '') : (hasSpeech ? (koVoices.length ? '한국어 기본 음성' : '한국어 음성 목록 없음 — 기본 음성으로 시도') : '이 브라우저는 음성 안내를 지원하지 않음')) +
      (spk && spk.n ? ' · 재생 ' + spk.ok + '/' + spk.n + (spk.err ? ' · 마지막 오류: ' + spk.err : '') : '');
  }
  pickVoice(); if (hasSpeech) speechSynthesis.onvoiceschanged = pickVoice;
  /* keep the audio output awake (Bluetooth / USB / HDMI devices sleep and clip the first syllable) */
  var actx = null;
  function audioOn() {
    try {
      if (!actx) {
        var AC = W.AudioContext || W.webkitAudioContext || window.AudioContext || window.webkitAudioContext; if (!AC) return;
        actx = new AC();
        if (!IOS) {   /* keep-alive hum for Bluetooth/HDMI on computers; on iOS it only fights speech for the audio session */
          var osc = actx.createOscillator(), g = actx.createGain();
          osc.frequency.value = 30; g.gain.value = 0.0005;   /* inaudible */
          osc.connect(g); g.connect(actx.destination); osc.start();
        }
      }
      if (actx.state === 'suspended') actx.resume();
    } catch (e) {}
  }
  function audioOff() { if (IOS) return; try { actx && actx.suspend(); } catch (e) {} }   /* iOS: a suspended context may not wake without a touch */
  /* alert tones, made for earphones: soft attack (no click), nothing sharp (all through a 3 kHz low-pass), under a second.
     p = tones { w wave, f Hz, f2 glide-to Hz over gl s, g peak, a attack s, r decay s, t delay s }, nz = noise bursts { lp | bp Hz, q, g, a, r, t } */
  var TONES = [
    { p: [{ w: 'sine', f: 880, g: .16, a: .012, r: .45 }] },                                   /* 부드러운 띵 */
    { p: [{ w: 'sine', f: 523, g: .20, a: .015, r: .40 }] },                                   /* 낮은 퐁 */
    { p: [{ w: 'triangle', f: 660, g: .12, a: .006, r: .12 }] },                               /* 짧은 톡 */
    { p: [{ w: 'triangle', f: 440, g: .18, a: .004, r: .18 }] },                               /* 나무 똑 */
    { p: [{ w: 'sine', f: 1047, g: .08, a: .010, r: .35 }] },                                  /* 맑은 핑 (quieter: the highest one) */
    { p: [{ w: 'sine', f: 659, g: .13, a: .012, r: .30 }, { w: 'sine', f: 523, g: .13, a: .012, r: .45, t: .17 }] },   /* 띵동 */
    { p: [{ w: 'sine', f: 523, g: .18, a: .005, r: .35 }, { w: 'sine', f: 2093, g: .035, a: .003, r: .05 }] },        /* 마림바 */
    { p: [{ w: 'sine', f: 950, f2: 480, gl: .09, g: .13, a: .004, r: .16 }] },                 /* 물방울 */
    { p: [{ w: 'sine', f: 392, g: .14, a: .010, r: .75 }, { w: 'sine', f: 784, g: .035, a: .010, r: .45 }, { w: 'sine', f: 1082, g: .02, a: .006, r: .25 }] },   /* 낮은 종 */
  ];
  var toneOut = null, toneCtxOf = null;
  function toneVol() { var v = +cfg.toneVol; return (v > 0 ? Math.min(100, v) : 70) / 100; }
  function ding() { return playTone(+cfg.dingTone || 0); }
  function playToneLen(i) {
    if (!voiceOK()) return 0;
    var tn = TONES[Math.max(0, Math.min(TONES.length - 1, +i || 0))], e = 0;
    (tn.p || []).concat(tn.nz || []).forEach(function (x) { e = Math.max(e, (x.t || 0) + x.a + x.r); });
    return Math.round(e * 1000) + 20;
  }
  /* plays tone #i and returns its length in ms (speech waits for it) */
  /* iPad (LAP X): Web Audio can stay silent there, so the tone is rendered once into a small WAV and played as media (media volume) */
  function medOn() { return IOS && root.classList.contains('vl-lx') && !root.classList.contains('vl-pit'); }
  function wavURL(buf) {
    var d = buf.getChannelData(0), n = d.length, sr = buf.sampleRate, b = new Uint8Array(44 + n * 2), v = new DataView(b.buffer);
    var ws = function (o, t) { for (var k = 0; k < t.length; k++) b[o + k] = t.charCodeAt(k); };
    ws(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); ws(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); ws(36, 'data'); v.setUint32(40, n * 2, true);
    for (var k = 0; k < n; k++) { var x = Math.max(-1, Math.min(1, d[k])); v.setInt16(44 + k * 2, x < 0 ? x * 0x8000 : x * 0x7fff, true); }
    var str = ''; for (var j = 0; j < b.length; j += 8192) str += String.fromCharCode.apply(null, b.subarray(j, j + 8192));
    return 'data:audio/wav;base64,' + btoa(str);
  }
  function medURL(i, cb) {
    var vol = Math.round(toneVol() * 100), key = i + '|' + vol; if (tMed.url[key]) return cb(tMed.url[key]);
    var OAC = W.OfflineAudioContext || W.webkitOfflineAudioContext || window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!OAC) { tMed.err = 'OfflineAudioContext 없음'; return; }
    var tn = TONES[Math.max(0, Math.min(TONES.length - 1, +i || 0))], len = 1.2, sr = 22050;
    try {
      var c = new OAC(1, Math.ceil(sr * len), sr), lpf = c.createBiquadFilter(), vg = c.createGain();
      lpf.type = 'lowpass'; lpf.frequency.value = 3000; lpf.Q.value = 0.5; vg.gain.value = vol / 100 * 1.6; lpf.connect(vg); vg.connect(c.destination);
      var end = toneGraph(c, lpf, tn, 0.01), done = function (buf) { try { var u = wavURL(buf); tMed.url[key] = u; cb(u); } catch (e) { tMed.err = 'WAV ' + e; } };
      var pr = c.startRendering(); if (pr && pr.then) pr.then(done, function (e) { tMed.err = '렌더 ' + e; }); else c.oncomplete = function (ev) { done(ev.renderedBuffer); };
    } catch (e) { tMed.err = '렌더 ' + e; }
  }
  function medEl() { if (!tMed.el) { tMed.el = new Audio(); tMed.el.preload = 'auto'; tMed.el.setAttribute('playsinline', ''); } return tMed.el; }
  var SILENT = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAIlYAAESsAAACABAAZGF0YQIAAAAAAA==';
  function medUnlock() { try { ['passLead', 'passMe', 'passOther'].forEach(function (k) { if (+cfg[k] >= 0) medURL(+cfg[k], function () {}); }); var el = medEl(); if (tMed.ok) return; el.src = SILENT; var pr = el.play(); if (pr && pr.then) pr.then(function () { tMed.ok = 1; }, function (e) { tMed.err = '잠김 ' + (e && e.name || e); }); } catch (e) {} }
  function medPlay(i) {
    medURL(i, function (u) {
      try { var el = medEl(); el.src = u; el.currentTime = 0; var pr = el.play(); tMed.last = Date.now(); if (pr && pr.then) pr.then(function () { tMed.err = ''; tMed.ok = 1; passSum(); }, function (e) { tMed.err = (e && e.name === 'NotAllowedError' ? '화면을 한 번 눌러야 해요' : String(e && e.name || e)); tMed.ok = 0; passSum(); }); } catch (e) { tMed.err = String(e); }
    });
    return 600;
  }
  function playTone(i, force) {
    if (!voiceOK() && !force) return;
    if (force && medOn()) return medPlay(i);
    var tn = TONES[Math.max(0, Math.min(TONES.length - 1, +i || 0))];
    audioOn(); if (!actx) return 0;
    var end = 0;
    try {
      if (!toneOut || toneCtxOf !== actx) {   /* one shared output: 3 kHz low-pass → volume */
        var lpf = actx.createBiquadFilter(); lpf.type = 'lowpass'; lpf.frequency.value = 3000; lpf.Q.value = 0.5;
        var vg = actx.createGain(); lpf.connect(vg); vg.connect(actx.destination);
        toneOut = { lp: lpf, vol: vg }; toneCtxOf = actx;
      }
      toneOut.vol.gain.value = toneVol();
      end = toneGraph(actx, toneOut.lp, tn, actx.currentTime + 0.02);
    } catch (e) {}
    return Math.round(end * 1000) + 20;
  }
  function toneGraph(c, out, tn, t0) {
    var end = 0;
      (tn.p || []).forEach(function (p) {
        var s0 = t0 + (p.t || 0), o = c.createOscillator(), g = c.createGain();
        o.type = p.w; o.frequency.setValueAtTime(p.f, s0); if (p.f2) o.frequency.exponentialRampToValueAtTime(p.f2, s0 + p.gl);
        g.gain.setValueAtTime(0.0001, s0); g.gain.linearRampToValueAtTime(p.g, s0 + p.a); g.gain.exponentialRampToValueAtTime(0.0001, s0 + p.a + p.r);
        o.connect(g); g.connect(out); o.start(s0); o.stop(s0 + p.a + p.r + 0.05);
        end = Math.max(end, (p.t || 0) + p.a + p.r);
      });
      (tn.nz || []).forEach(function (z) {
        var s0 = t0 + (z.t || 0), len = Math.ceil(c.sampleRate * (z.a + z.r + 0.05)), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
        for (var k = 0; k < len; k++) d[k] = Math.random() * 2 - 1;
        var src = c.createBufferSource(); src.buffer = buf;
        var f = c.createBiquadFilter(); f.type = z.bp ? 'bandpass' : 'lowpass'; f.frequency.value = z.bp || z.lp; f.Q.value = z.q || 0.7;
        var g = c.createGain(); g.gain.setValueAtTime(0.0001, s0); g.gain.linearRampToValueAtTime(z.g, s0 + z.a); g.gain.exponentialRampToValueAtTime(0.0001, s0 + z.a + z.r);
        src.connect(f); f.connect(g); g.connect(out); src.start(s0);
        end = Math.max(end, (z.t || 0) + z.a + z.r);
      });
    return end;
  }
  /* silent utterance used as lead-in / tail so the engine and speaker are ready before the words and don't stop on the last one */
  var PAD = ['', '음', '음 음', '음 음 음 음'];
  function silent(n) {
    var u = new SpeechSynthesisUtterance(PAD[n]);
    u.lang = 'ko-KR'; u.volume = 0; u.rate = 1; var v = liveVoice(voiceFor().voice); if (v) u.voice = v;
    return u;
  }
  /* speech health: n = asked, ok = actually started, err = last error, q = time the oldest unstarted words were queued */
  var spk = { n: 0, ok: 0, err: '', q: 0, gen: 0 };
  /* every cancel starts a new generation: words dropped by it are not "failed" and must not be retried */
  function spCancel() { spk.gen++; spk.q = 0; speechSynthesis.cancel(); }
  function spkInfo() { try { voiceInfo(); } catch (e) {} }
  /* iOS Safari can get stuck "speaking" with nothing coming out (after a failed voice, a phone call, going to the background):
     words queued but not started for 8 s → clear the queue so the next announcement plays */
  function speechUnstick() {
    if (!spk.q || Date.now() - spk.q < 5000) return false;
    spk.q = 0; spk.err = '멈춤 → 초기화'; vstatMiss('엔진 멈춤');
    try { spCancel(); } catch (e) {}
    spkInfo(); return true;
  }
  /* try = 0: chosen voice, 1: first working Korean voice, 2: no voice (language only).
     cb(status) is called once when the words are done: 'ok', 'retry' (said with a fallback voice), 'fail', 'cut' */
  function speak(text, tryN, cb) {
    if (!voiceOK()) { if (cb) cb('fail'); return; }
    var doneOnce = false, done = function (st) { if (doneOnce) return; doneOnce = true; clearTimeout(wd); if (cb) try { cb(st); } catch (e) {} };
    var wd = setTimeout(function () { done('fail'); }, 4000 + String(text).length * 220 / Math.max(0.6, +cfg.rate || 1));   /* the engine never reported back */
    if (NB) { native({ type: 'speak', text: text, rate: +cfg.rate || 1, pad: Math.max(0, Math.min(3, cfg.pad === undefined ? 2 : +cfg.pad)) }); clearTimeout(wd); wd = setTimeout(function () { done('ok'); }, 600 + String(text).length * 110 / Math.max(0.6, +cfg.rate || 1)); return; }
    if (!hasSpeech) { done('fail'); return; }
    tryN = tryN || 0;
    if (!koVoices.length) pickVoice();   /* Safari often never fires voiceschanged */
    if (!tryN && speechUnstick()) { clearTimeout(wd); setTimeout(function () { speak(text, 0, cb); }, 300); return; }   /* WebKit drops words queued right after cancel() */
    if (!IOS) audioOn();   /* the keep-alive hum is for Bluetooth/HDMI on computers; on iOS it only fights speech for the audio session */
    try { if (speechSynthesis.paused) speechSynthesis.resume(); } catch (e) {}
    /* silent lead-in / tail: not on iOS (it may ignore volume 0, and every extra utterance is another chance to stall) */
    var n = IOS ? 0 : Math.min(1, Math.max(0, cfg.pad === undefined ? 1 : +cfg.pad));   /* one silent lead-in (as Lite), no tail */
    if (n) speechSynthesis.speak(silent(n));
    var u = new SpeechSynthesisUtterance(text);
    var vf = voiceFor(), v = null;
    if (tryN === 0) v = liveVoice(vf.voice);
    else if (tryN === 1) v = liveVoice(koVoices.filter(function (x) { return !badVoice[x.voiceURI]; })[0]);
    u.lang = 'ko-KR'; u.rate = Math.min(2, (+cfg.rate || 1) * vf.rate); u.pitch = vf.pitch; try { if (v) u.voice = v; } catch (e) {}
    var started = false, failed = false, gen = spk.gen;
    var fail = function (why) {
      if (failed || started) return; failed = true;
      if (gen !== spk.gen) { done('cut'); return; }
      spk.err = why + (v ? ' (' + v.name + ')' : ''); spk.q = 0;
      if (v) badVoice[v.voiceURI] = 1;
      spkInfo();
      if (tryN < 2) { clearTimeout(wd); setTimeout(function () { speak(text, tryN + 1, function (st) { done(st === 'ok' || st === 'retry' ? 'retry' : st); }); }, 250); }   /* same words with the next fallback voice */
      else done('fail');
    };
    u.onstart = function () { started = true; spk.ok++; spk.q = 0; spk.err = ''; spkInfo(); };
    u.onerror = function (e) { var er = (e && e.error) || 'error'; if (er === 'interrupted' || er === 'canceled') { done('cut'); return; } if (er === 'not-allowed') { unlocked = false; spk.q = 0; try { paint(); } catch (x) {} done('fail'); return; } fail(er); };
    /* WebKit sometimes "ends" an utterance at once without saying anything when the voice is unusable */
    u.onend = function () { if (!started) fail('소리 없이 끝남'); else done(tryN ? 'retry' : 'ok'); };
    if (!tryN) spk.n++;
    if (!spk.q) spk.q = Date.now();
    speechSynthesis.speak(u);
  }

  /* ---------- announcement queue ----------
     Safari drops or stalls words handed to it while it is still speaking, so only one announcement goes to the engine at a time.
     Drivers crossing together (within 1.5 s) are said as one sentence; a driver whose call is still waiting when the next lap comes
     gets the new lap instead (old one skipped). Each item: { key, text, ti (tone, -1 none), at, hold } */
  var vq = [], vqBusy = false, vqT = null, vlog = [], vqGen = 0;
  function vlogAdd(text, st) {
    vlog.unshift({ t: Date.now(), x: text, s: st }); if (vlog.length > 5) vlog.length = 5;
    var el = $('vl_vlog'); if (!el) return;
    var hh = function (t) { var d = new Date(t); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) + ':' + ('0' + d.getSeconds()).slice(-2); };
    var W = { ok: '<span style="color:#3ddc84">✓ 재생</span>', retry: '<span style="color:#ff6b6b">✕ 소리 없음</span> → 다시 시도 <span style="color:#3ddc84">✓</span>', fail: '<span style="color:#ff6b6b">✕ 소리 없음</span>', skip: '<span style="color:#ffa94d">↷ 건너뜀</span>', cut: '<span style="color:#999">■ 멈춤</span>' };
    el.innerHTML = '<b>최근 안내 기록</b> <span style="color:#999">(소리가 빠질 때 확인용)</span>' + vlog.map(function (e) { return '<div>' + hh(e.t) + ' ' + (W[e.s] || e.s) + ' ' + esc(e.x) + (e.s === 'skip' ? ' <small style="color:#999">(다음 랩으로 바꿈)</small>' : '') + '</div>'; }).join('');
    el.style.display = 'block';
  }
  function vqClear() { vq.forEach(function (it) { vlogAdd(it.text, 'cut'); }); vq = []; clearTimeout(vqT); vqT = null; vqGen++; vqBusy = false; }
  function say(key, text, ti, hold, lap) {
    if (!voiceOK()) return;
    if (!text && !(ti >= 0)) return;
    if (cfg.voiceLatest !== false && key) {
      for (var i = 0; i < vq.length; i++) if (vq[i].key === key) { vlogAdd(vq[i].text, 'skip'); if (vq[i].lap) vstatMiss('다음 랩에 밀림'); vq.splice(i, 1); break; }
    }
    var it = { key: key, text: text || '', ti: ti >= 0 ? ti : -1, at: Date.now(), hold: hold || 0, lap: !!lap };
    if (lap) {   /* a lap call goes ahead of everything but other lap calls; waiting extras (close-battle calls …) are dropped */
      vq = vq.filter(function (x) { if (x.lap) return true; vlogAdd(x.text, 'skip'); return false; });
      vq.push(it);
    } else vq.push(it);
    vqPump();
  }
  /* voice health of this session (Pit settings): loops = the driver's line crossings, ok = lap calls heard, miss = lap calls lost (why) */
  var vstat = { sid: '', loops: 0, ok: 0, miss: 0, why: {} };
  function vstatMiss(w) { vstat.miss++; vstat.why[w] = (vstat.why[w] || 0) + 1; vstatShow(); }
  function vstatShow() {
    var el = $('vl_vstat'); if (!el) return;
    var w = Object.keys(vstat.why).map(function (k) { return k + ' ' + vstat.why[k]; }).join(' · ');
    el.innerHTML = '이번 세션: 루프 <b>' + vstat.loops + '</b>번 · 안내 <b>' + vstat.ok + '</b>번 · 빠짐 <b' + (vstat.miss ? ' style="color:#ff6b6b"' : '') + '>' + vstat.miss + '</b>' + (w ? ' <small>(' + esc(w) + ')</small>' : '');
  }
  function vqPump() {
    if (vqBusy || !vq.length) return;
    clearTimeout(vqT); vqT = null;
    var now = Date.now(), first = vq[0];
    /* another voice driver is due at the line within 1.5 s: wait a moment so both go in one sentence */
    if (cfg.voiceMerge !== false && first.hold > now) { vqT = setTimeout(vqPump, Math.min(250, first.hold - now)); return; }
    var take = [vq.shift()];
    if (cfg.voiceMerge !== false) while (vq.length && vq[0].at - take[0].at <= 1500 && vq[0].key !== 'rem') take.push(vq.shift());
    vqBusy = true; var gen = vqGen;
    var tones = take.filter(function (it) { return it.ti >= 0; }), wait = 0;
    tones.forEach(function (it, k) { setTimeout(function () { if (gen === vqGen) playTone(it.ti); }, wait); wait += (k < tones.length - 1 ? 260 : 0); });
    if (tones.length) wait += playToneLen(tones[tones.length - 1].ti) + 120;
    var text = take.map(function (it) { return it.text; }).filter(Boolean).join(', ');
    var fin = function (st) { if (gen !== vqGen) return; take.forEach(function (it) { if (it.text) vlogAdd(it.text, st); if (it.lap && !/:st$/.test(it.key)) { if (st === 'ok' || st === 'retry') { vstat.ok++; vstatShow(); } else vstatMiss(st === 'cut' ? '끊김' : '소리 없음'); } }); vqBusy = false; setTimeout(vqPump, 120); };
    setTimeout(function () { if (gen !== vqGen) return; if (!text) { fin('ok'); return; } speak(text, 0, fin); }, wait);
  }
  /* ---------- matching ---------- */
  var targets = [];
  function parseTargets() {
    targets = cfg.targets.split(/[,\n]/).map(function (s) { return s.trim(); }).filter(Boolean).map(function (s) {
      var i = s.indexOf('='); var key = (i > 0 ? s.slice(0, i) : s).trim(); var alias = i > 0 ? s.slice(i + 1).trim() : '';
      return { key: key.toLowerCase(), alias: alias, numeric: /^\d+$/.test(key) };
    });
  }
  parseTargets();
  /* the name LiveRC itself shows (driverName, e.g. "도형준 MBX8Re" — the same as the practice records), not the account name (realName) */
  function clnName(v) { return String(v || '').replace(/<[^>]*>/g, '').trim(); }
  function nameOf(d) { return clnName(d.driverName) || clnName(d.nickName) || clnName(d.realName); }
  /* LiveRC shows "driver car" (e.g. "김정선 S355E", "TONY JEON MBX8RE"): the last word holds a digit = the car */
  function splitName(n) { n = String(n || '').trim(); var m = n.match(/^(.*\S)\s+(\S*\d\S*)$/); return m ? { p: m[1], c: m[2] } : { p: n, c: '' }; }
  function pName(n) { return splitName(n).p; }
  function pKey(n) { return nmKey(pName(n)); }
  function nmH(n) { var x = splitName(n); return esc(x.p) + (x.c ? ' <span class="vl-car">(' + esc(x.c) + ')</span>' : ''); }
  /* sound only on phones (LAP X Pit); PC / iPad are silent */
  function voiceOK() { return isPhone() || root.classList.contains('vl-pit'); }
  function MK() { return voiceOK() ? '🔊 ' : '<span class="vl-mk">🏎</span>'; }
  /* settings saved before v2.18.2 used realName: move each such driver's voice settings / favourite / graph tick to the shown name once */
  var nameMoved = {};
  function migrateName(d) {
    var oldN = clnName(d.realName), newN = nameOf(d);
    if (!oldN || oldN === newN || nameMoved[oldN]) return;
    nameMoved[oldN] = 1;
    var ch = false;
    if (cfg.sel && cfg.sel[oldN]) { if (!cfg.sel[newN]) cfg.sel[newN] = cfg.sel[oldN]; delete cfg.sel[oldN]; ch = true; }
    ['favs', 'graphSel'].forEach(function (k) {
      var a = cfg[k]; if (!Array.isArray(a)) return;
      var i = a.indexOf(oldN); if (i < 0) return;
      if (a.indexOf(newN) < 0) a[i] = newN; else a.splice(i, 1);
      ch = true;
    });
    if (ch) { save(); try { refreshDrivers(); dfavs(); } catch (e) {} }
  }
  function match(d) {
    var s = cfg.sel[pName(nameOf(d))] || cfg.sel[nameOf(d)];
    if (s && s.on) return { alias: '', nm: false, tone: !!s.tone, ti: +s.ti || 0 };
    var names =[d.realName, d.driverName, d.nickName].map(function (s) { return (s || '').toLowerCase(); });
    for (var i = 0; i < targets.length; i++) {
      var t = targets[i];
      if (t.numeric) {
        var re = new RegExp('(^|\\D)' + t.key + '(\\D|$)');
        if (String(d.carNum) === t.key || names.some(function (n) { return re.test(n); })) return t;
      } else if (names.some(function (n) { return n.indexOf(t.key) >= 0; })) return t;
    }
    return cfg.all ? { alias: '', nm: !!cfg.sayName, tone: false } : null;
  }

  /* ---------- driver picker ---------- */
  var rows = {};
  var selT = 0;
  function setSel(name, patch) {
    name = pName(name);
    var was = cfg.sel[name] || {}, offs = [];
    /* LAP X: one driver at a time — picking someone switches the one before off (their name / tone settings are kept) */
    if (patch.on === true) Object.keys(cfg.sel).forEach(function (k) {
      var o = cfg.sel[k]; if (k === name || !o || !o.on) return;
      offs.push(k);
      if (cfg.selKeep === false || (!o.alias && o.nm !== false && !o.tone && !o.ti)) delete cfg.sel[k]; else o.on = false;
    });
    var s = Object.assign({ on: false, alias: '' }, was, patch);
    if (patch.on === false && cfg.selKeep === false) s = { on: false, alias: '' };   /* “forget on un-pick” */
    if (!s.on && !s.alias && s.nm !== false && !s.tone && !s.ti) delete cfg.sel[name]; else cfg.sel[name] = s;
    /* two or more voice drivers: everyone picked without a tone of their own (never set, not switched off) gets one nobody else uses */
    var touched = [name];
    if (patch.on === true && !was.on && cfg.toneAuto !== false) {
      var on = Object.keys(cfg.sel).filter(function (k) { return cfg.sel[k].on; });
      if (on.length >= 2) {
        var used = {}; on.forEach(function (k) { var o = cfg.sel[k]; if (o.tone) used[+o.ti || 0] = 1; });
        on.forEach(function (k) {
          var o = cfg.sel[k]; if (o.tone !== undefined) return;
          for (var i = 0; i < TONE_NAMES.length; i++) if (!used[i]) { used[i] = 1; o.tone = true; o.ti = i; o.auto = true; if (touched.indexOf(k) < 0) touched.push(k); break; }
        });
      }
    }
    save(); touched.concat(offs).forEach(rowSync);
    clearTimeout(selT); selT = setTimeout(function () { try { selSync(); } catch (e) {} }, 0);
  }
  /* settings row ↔ saved settings (also after changes made from the race board / favourites) */
  function rowSync(name) {
    var el = rows[name]; if (!el) return;
    var s = cfg.sel[name] || {};
    var ck = el.querySelector('input.o-on'), al = el.querySelector('input.al'), onm = el.querySelector('input.o-nm'), otn = el.querySelector('input.o-tn'), oti = el.querySelector('select.o-ti');
    ck.checked = !!s.on; if (document.activeElement !== al) al.value = s.alias || '';
    onm.checked = s.nm !== false; otn.checked = !!s.tone; oti.value = String(s.ti || 0); oti.disabled = !otn.checked;
    el.classList.toggle('on', !!s.on);
    el.querySelector('.vl-auto').style.display = s.on && s.tone && s.auto ? '' : 'none';
    var rm = el.querySelector('.vl-rm'), bits = [];
    if (!s.on && cfg.selKeep !== false) {
      if (s.tone) bits.push('<span class="vl-rmt">🔔 ' + esc(TONE_NAMES[+s.ti || 0] || '') + '</span>');
      if ((s.alias || '').trim()) bits.push('부를 이름 “' + esc(s.alias.trim()) + '”');
      if (s.nm === false) bits.push('이름 안 부름');
    }
    rm.innerHTML = bits.length ? '<span>해제됨 · 기억</span> ' + bits.join(' ') : '';
    rm.style.display = bits.length ? '' : 'none';
  }
  /* voice on/off for one driver from the race board — kept in step with the settings list */
  function toggleVoice(name) {
    name = pName(name);
    var on = !(cfg.sel[name] && cfg.sel[name].on);
    setSel(name, { on: on });
    var el = rows[name];
    if (el) { el.querySelector('input.o-on').checked = on; el.classList.toggle('on', on); }
    count(); renderRaceBoard(true); if ($('vl_dfav')) dfavs();
  }
  function makeRow(name) {
    var el = document.createElement('div'); el.className = 'd';
    el.innerHTML = '<div class="r1"><input type="checkbox" class="o-on"><div class="nm"><small></small><span></span></div><input class="al" type="text" placeholder="부를 이름"><button class="vl-fv" title="즐겨찾기">☆</button></div>' +
      '<div class="r2"><span style="color:#999">읽기</span><label><input type="checkbox" class="o-nm">이름</label>' +
      '<label><input type="checkbox" class="o-tn">알림음</label><select class="o-ti" title="이 선수의 알림음">' + toneOpts() + '</select><span class="vl-auto">자동 지정</span>' +
      '<span style="color:#888;font-size:12px">둘 다면 알림음 → 이름</span></div><div class="vl-rm"></div>';
    var ck = el.querySelector('input.o-on'), al = el.querySelector('input.al');
    var onm = el.querySelector('input.o-nm'), otn = el.querySelector('input.o-tn'), oti = el.querySelector('select.o-ti');
    el.querySelector('.nm span').textContent = name;
    var fvb = el.querySelector('.vl-fv'); fvb.onclick = function () { favToggle(name); };
    el.querySelector('.nm').onclick = function () { ck.checked = !ck.checked; ck.onchange(); };
    rows[name] = el; rowSync(name);
    onm.onchange = function () { setSel(name, { nm: onm.checked }); };
    otn.onchange = function () { setSel(name, { tone: otn.checked, auto: false }); if (otn.checked) playTone(+oti.value); };
    oti.onchange = function () { setSel(name, { ti: +oti.value, auto: false }); playTone(+oti.value); };
    ck.onchange = function () {
      setSel(name, { on: ck.checked }); dfavs();
      if (ck.checked && !al.value) al.focus();
      count();
    };
    al.oninput = function () {
      var patch = { alias: al.value };
      if (al.value.trim() && !ck.checked) { ck.checked = true; patch.on = true; el.classList.add('on'); }
      setSel(name, patch); count();
    };
    rows[name] = el;
    return el;
  }
  /* Korean-aware search: plain substring, or initial consonants (초성) — 김남호 matches ㄱㄴㅎ, ㄱㄴ, ㄴㅎ, 김ㄴ —
     and the last typed syllable may still be incomplete (김나 → 김남). Spaces and letter case are ignored. */
  var CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  function kmatch(text, q) {
    q = String(q || '').toLowerCase().replace(/\s+/g, ''); if (!q) return true;
    var t = String(text || '').toLowerCase().replace(/\s+/g, '');
    if (t.indexOf(q) >= 0) return true;
    function one(a, b, last) {
      if (a === b) return true;
      var bc = b.charCodeAt(0) - 0xAC00, ac = a.charCodeAt(0) - 0xAC00;
      if (CHO.indexOf(a) >= 0) return bc >= 0 && bc < 11172 && CHO[Math.floor(bc / 588)] === a;
      /* still typing the last syllable: same initial + vowel, no final consonant yet */
      return last && ac >= 0 && ac < 11172 && ac % 28 === 0 && bc >= 0 && bc < 11172 && Math.floor(ac / 28) === Math.floor(bc / 28);
    }
    for (var i = 0; i + q.length <= t.length; i++) {
      var ok = true;
      for (var j = 0; j < q.length && ok; j++) ok = one(q[j], t[i + j], j === q.length - 1);
      if (ok) return true;
    }
    return false;
  }
  function count() {
    var n = Object.keys(cfg.sel).filter(function (k) { return cfg.sel[k].on; }).length;
    $('vl_cnt').textContent = n ? n + '명 선택' : '';
  }
  function refreshDrivers() {
    var dd = (SC() || {}).driverData || {};
    var present = {};
    Object.keys(dd).forEach(function (k) {
      var d = dd[k]; if (!d || typeof d !== 'object') return;
      var n = nameOf(d); if (n) present[n] = +d.position || 999;
    });
    var names = Object.keys(present).sort(nmSort);
    Object.keys(cfg.sel).forEach(function (n) { if (cfg.sel[n].on && !(n in present)) names.push(n); });
    (cfg.favs || []).forEach(function (n) { if (names.indexOf(n) < 0) names.push(n); });   /* favourites can be chosen before they are on track */
    var box = $('vl_drv');
    var typing = box.contains(document.activeElement);
    names.forEach(function (n) {
      var el = rows[n] || makeRow(n);
      el.classList.toggle('off', !(n in present));
      el.querySelector('small').textContent = n in present ? present[n] + '등' : (isFav(n) ? '★ 레이스에 없음' : '대기');
      var fb = el.querySelector('.vl-fv'); fb.classList.toggle('on', isFav(n)); fb.textContent = isFav(n) ? '★' : '☆';
      if (!typing || !el.parentNode) box.appendChild(el);
    });
    Object.keys(rows).forEach(function (n) { if (names.indexOf(n) < 0 && rows[n].parentNode && !typing) rows[n].remove(); });
    dfilter();
    var empty = box.querySelector('.empty');
    if (!names.length && !empty) box.innerHTML = '<div class="empty">아직 코스에 나온 선수가 없습니다. 주행이 시작되면 자동으로 나타납니다.</div>';
    else if (names.length && empty) empty.remove();
    count();
  }
  /* ---- favourites (★): kept by name, shown as chips under every driver search ---- */
  function isFav(n) { return (cfg.favs || []).indexOf(n) >= 0; }
  function favToggle(n) {
    var f = cfg.favs || (cfg.favs = []), i = f.indexOf(n);
    if (i < 0) f.push(n); else f.splice(i, 1);
    save(); refreshDrivers(); dfavs(); if (prac.rows && prac.rows.length) renderDrivers();
  }
  function dfavs() {   /* settings: favourite chips = voice on/off */
    var f = cfg.favs || [];
    $('vl_dfav').innerHTML = f.length ? '★ 즐겨찾기 ' + f.map(function (n) { var on = !!(cfg.sel[n] && cfg.sel[n].on); return '<button data-fn="' + esc(n) + '"' + (on ? ' class="on"' : '') + ' title="음성 안내 켜기/끄기">' + esc(n) + '</button>'; }).join('') : '';
  }
  $('vl_dfav').addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('button[data-fn]'); if (b) { toggleVoice(b.getAttribute('data-fn')); dfavs(); } });
  /* settings driver list: filter rows in place (the search box itself is never rebuilt, so Korean input keeps composing) */
  function dfilter() {
    var q = ($('vl_dq').value || '').trim();
    Object.keys(rows).forEach(function (n) {
      var el = rows[n], al = el.querySelector('input[type=text]');
      el.style.display = !q || kmatch(n, q) || (al && kmatch(al.value, q)) ? '' : 'none';
    });
  }
  $('vl_dq').oninput = dfilter;
  refreshDrivers();
  dfavs();
  var timer2 = setInterval(refreshDrivers, 1500);

  /* ---------- lap time to speech ---------- */
  function sayTime(t) {
    if (!t) return '';
    var m = String(t).trim().match(/^(?:(\d+):)?(\d+)(?:\.(\d*))?$/); if (!m) return t;
    var min = +(m[1] || 0), dec = Math.max(0, Math.min(3, +cfg.dec || 0));
    var frac = ((m[3] || '') + '000').slice(0, dec);   /* cut off, never round */
    var s = (+m[2]) + (dec ? '.' + frac : '') + (cfg.unit === false ? '' : '초');
    return min ? min + '분 ' + s : s;
  }

  /* ---------- race board (RC Scoring Pro style) ---------- */
  var lastCross = {}, lastSig = '', paceSt = {}, avgSt = {}, lapHist = {}, lastGSig = '';
  /* one point per lap crossing: l lap, p position, t lap time, a average lap, b site F: so far, e elapsed, w wall clock (ms) */
  function recLap(d, key, lapsDown) {
    var L = +d.laps || 0, h = lapHist[key], E = secs(d.elapsedTime);
    if (!h && cfg.gBackfill !== false) h = lapHist[key] = lhTake(key, L, E);
    if (!h || lapsDown) h = lapHist[key] = [];
    if (L < 1) return;
    var last = h[h.length - 1];
    if (last && last.l === L) { if (+d.position) last.p = +d.position; return; }
    if (last && last.l > L) { h = lapHist[key] = []; last = null; }
    h.push({ l: L, p: +d.position || NaN, t: r3(secs(d.lapTime)), a: r3(secs(d.avgLap)), b: r3(siteFast(d)), e: r3(E), w: Date.now() });
    if ((DESK && DESK.appendLap) || cfg.syncUrl) deskLap(d, h);   /* PC app: the app itself copies its CSV files to Drive */
    if (h.length > 400) h.shift();
    lhDirty = true;
  }
  /* desktop app: every lap crossing goes to the day's CSV (laps_YYYY-MM-DD_<track>.csv) */
  function deskLap(d, h) {
    try {
      var r = (SC() || {}).raceData || {}, L = +d.laps || 0;
      var o = {
        host: location.host, cls: pageText('#class .value') || r.className || r.parsedHeat || '', round: pageText('#round .value') || r.roundNumber || '',
        race: pageText('#race .value') || r.raceNumber || '', pos: d.position || '', name: nameOf(d), car: d.carNum || '', lap: L,
        lapTime: d.lapTime || '', elapsed: d.elapsedTime || '', fast: d.fastLap || '', avgSite: d.avgLap || '', avgRule: (function () { var v = ruleAvg(h, L, secs(d.avgLap)); return v > 0 ? v.toFixed(3) : ''; })(),
        top3: d.top3Consecutive && d.top3Consecutive !== '0' ? d.top3Consecutive : ''
      };
      if (DESK && DESK.appendLap) DESK.appendLap(o);
      if (cfg.syncUrl && !DESK) {
        var st = vlStamp(new Date());
        syncAdd('laps_' + st.slice(0, 10) + '_' + vlSafe(o.host) + '.csv', [[st, vlSafe(o.host), o.cls, o.round, o.race, o.pos, o.name, o.car, o.lap, o.lapTime, o.elapsed, o.fast, o.avgSite, o.avgRule, o.top3].map(function (v) { return v === undefined || v === null ? '' : String(v); })]);
      }
    } catch (e) {}
  }
  function r3(v) { return v > 0 ? Math.round(v * 1000) / 1000 : NaN; }
  /* ---- the lap history survives a page reload within the same session ---- */
  var LHK = 'vlLapHist', lhStore, lhDirty = false, lhSaved = 0;
  function sessSig() { var r = (SC() || {}).raceData || {}; return [location.host, r.className, r.parsedHeat, r.roundNumber, r.raceNumber, r.race, r.heatNumber].join('|'); }
  function lhTake(key, L, E) {
    if (lhStore === undefined) { lhStore = null; try { var o = JSON.parse(localStorage.getItem(LHK) || 'null'); if (o && o.sig === sessSig() && Date.now() - o.ts < 4 * 3600e3) lhStore = o.h; } catch (e) {} }
    var h = lhStore && lhStore[key]; if (!h || !h.length) return undefined;
    var z = h[h.length - 1];
    /* same run = it started at the same moment (wall clock minus elapsed) and has not gone backwards */
    if (!(z.l <= L) || !(z.e > 0) || !(E > 0) || !(z.w > 0)) return undefined;
    if (Math.abs((Date.now() - E * 1000) - (z.w - z.e * 1000)) > 120000) return undefined;
    return h.map(function (x) { if (x.p === null) x.p = NaN; ['t', 'a', 'b', 'e'].forEach(function (k) { if (x[k] === null) x[k] = NaN; }); return x; });
  }
  function lhSave() {
    if (!lhDirty || Date.now() - lhSaved < 4000) return;
    lhDirty = false; lhSaved = Date.now();
    try { localStorage.setItem(LHK, JSON.stringify({ sig: sessSig(), ts: Date.now(), h: lapHist })); } catch (e) {}
  }
  /* ---- practice: laps run before the script started come from LiveRC's practice records ---- */
  var bf = { tried: {}, done: {}, busy: false, next: 0 };
  function isPractice(sc) {
    var r = (sc && sc.raceData) || {};
    return r.roundNumber === 'OP' || /practi/i.test((r.parsedHeat || '') + ' ' + (r.className || '') + ' ' + pageText('#class .value'));
  }
  function localMs(day, hms) { var t = new Date(day + 'T' + hms); return t.getTime(); }
  function backfill() {
    var sc = SC();
    if (cfg.gBackfill === false || bf.busy || Date.now() < bf.next || !sc || !sc.driverData || !isPractice(sc)) return;
    var me0 = myName(), gs = cfg.graphSel || [];
    if (!gs.length && !me0) return;
    var all = list(sc.driverData);
    var need = all.filter(function (d) {
      var k = keyOf(d), h = lapHist[k];
      if (gs.indexOf(nameOf(d)) < 0 && !match(d)) return false;
      return h && h.length && h[0].l > 1 && !bf.done[k] && (bf.tried[k] || 0) < 8;
    });
    if (!need.length) return;
    bf.busy = true; bf.next = Date.now() + 30000;
    var day = todayS();
    getDoc('/practice/?p=session_list&d=' + day).then(function (doc) {
      var rows = parseDay(doc), jobs = [];
      need.forEach(function (d) {
        var k = keyOf(d); bf.tried[k] = (bf.tried[k] || 0) + 1;
        var c = rows.filter(function (r) { return r[1] === nameOf(d); }).sort(function (a, b) { return a[4] < b[4] ? 1 : -1; });
        if (c.length) jobs.push({ d: d, k: k, rows: c.slice(0, 2) });
      });
      return pool(jobs, 3, function (j) {
        return j.rows.reduce(function (pr, r) {
          return pr.then(function (ok) { return ok || fetch(location.origin + '/practice/?p=view_session&id=' + r[0], { credentials: 'same-origin' }).then(function (x) { return x.text(); }).then(function (t) { return mergeRun(j.d, j.k, t, day); }); });
        }, Promise.resolve(false));
      });
    }).catch(function () {}).then(function () { bf.busy = false; rankBackfill(); lhDirty = true; renderGraphs(true); });
  }
  function mergeRun(d, k, html, day) {
    var m = html.match(/lapsObj\s*=\s*(\[[\s\S]*?\])\s*;/); if (!m) return false;
    var laps; try { laps = JSON.parse(m[1]); } catch (e) { return false; }
    laps = laps.map(function (x) { return { l: +x.x, t: parseFloat(x.lap_time), v: x.is_valid !== '0', w: localMs(x.date || day, x.time) }; })
      .filter(function (x) { return x.l > 0 && x.t > 0 && x.w > 0; }).sort(function (a, b) { return a.l - b.l; });
    var h = lapHist[k]; if (!laps.length || !h || !h.length) return false;
    var N = laps[laps.length - 1].l, z = h[h.length - 1], S = 0;
    laps.forEach(function (x) { S += x.t; });
    if (N > z.l) return false;
    /* same run: both started at the same wall-clock moment (first lap may include the pit-out, so allow it) */
    var liveStart = z.w - z.e * 1000, runStart = laps[laps.length - 1].w - S * 1000;
    if (!(Math.abs(liveStart - runStart) < 60000 + laps[0].t * 1000)) return false;
    var have = {}; h.forEach(function (x) { have[x.l] = 1; });
    var sum = 0, n = 0, best = NaN, cum = 0, add = [];
    laps.forEach(function (x) {
      cum += x.t;
      if (x.v) { sum += x.t; n++; if (!(best <= x.t)) best = x.t; }
      if (!have[x.l]) add.push({ l: x.l, p: NaN, t: r3(x.t), a: n ? r3(sum / n) : NaN, b: r3(best), e: r3(cum), w: x.w, bf: 1 });
    });
    if (add.length) { lapHist[k] = add.concat(h).sort(function (a, b) { return a.l - b.l; }); }
    if (N >= h[0].l - 1) bf.done[k] = true;
    return true;
  }
  /* positions for filled-in laps: rebuild the board at each crossing from everyone's history,
     ordered the way the board orders right now (practice usually by fast lap, races by laps then time) */
  function rankBackfill() {
    var sc = SC(); if (!sc || !sc.driverData) return;
    var all = list(sc.driverData), keys = all.map(keyOf);
    var byF = all.slice().sort(function (a, b) { var x = siteFast(a), y = siteFast(b); return (x > 0 ? x : 1e9) - (y > 0 ? y : 1e9); });
    var hit = byF.filter(function (d, i) { return +d.position === i + 1; }).length, fastRule = all.length > 1 && hit >= all.length * 0.8;
    keys.forEach(function (k) {
      (lapHist[k] || []).forEach(function (x) {
        if (!x.bf) return;
        var T = x.w, mine = fastRule ? x.b : x.l, better = 0;
        keys.forEach(function (o) {
          if (o === k) return;
          var oh = lapHist[o] || [], cur = null;
          for (var i = 0; i < oh.length && oh[i].w <= T; i++) cur = oh[i];
          if (!cur) return;
          if (fastRule ? (cur.b > 0 && (!(mine > 0) || cur.b < mine)) : (cur.l > mine || (cur.l === mine && cur.w < T))) better++;
        });
        x.p = better + 1;
      });
    });
  }
  function median(a) { var b = a.slice().sort(function (x, y) { return x - y; }); return b.length ? b[Math.floor(b.length / 2)] : NaN; }
  /* small line chart over laps; smaller values (1st place, faster times) are drawn higher up */
  function lapChart(series, kind, W2o, Ho) {
    var FS = W2o ? 13 : 10, W2 = W2o || 300, H = Ho || 170, L = W2o ? 46 : 38, R = 8, T = 8, B = W2o ? 24 : 20, pts = [];
    series.forEach(function (s) { s.pts.forEach(function (p) { pts.push(p); }); });
    if (!pts.length) return '<div style="color:#777;font-size:12px;padding:30px 6px;text-align:center">아직 기록이 없습니다<br>선수가 라인을 지나면 그려집니다</div>';
    var xs = pts.map(function (p) { return p.x; }), ys = pts.map(function (p) { return p.y; });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs); if (x0 === x1) { x0 -= 1; x1 += 1; }
    var y0, y1, cap = Infinity;
    if (kind === 'pos') { y0 = 1; y1 = Math.max(2, Math.max.apply(null, ys)); y0 -= 0.3; y1 += 0.3; }
    else {
      y0 = Math.min.apply(null, ys); cap = median(ys) * 1.35;   /* crash / pit laps would flatten everything else */
      y1 = Math.min(Math.max.apply(null, ys), cap); if (y1 - y0 < 0.2) { y0 -= 0.1; y1 += 0.1; }
      var pd = (y1 - y0) * 0.08; y0 -= pd; y1 += pd;
    }
    var X = function (x) { return L + (x - x0) / (x1 - x0) * (W2 - L - R); }, Y = function (y) { return T + (Math.min(y, y1) - y0) / (y1 - y0) * (H - T - B); };
    var g = '', i;
    if (kind === 'pos') {
      var step = Math.max(1, Math.ceil((Math.round(y1) - 1) / 5));
      for (i = 1; i <= Math.round(y1); i += step) g += '<line x1="' + L + '" x2="' + (W2 - R) + '" y1="' + Y(i) + '" y2="' + Y(i) + '" stroke="#24242a"/><text x="' + (L - 5) + '" y="' + (Y(i) + 4) + '" fill="#888" font-size="' + FS + '" text-anchor="end">' + i + '등</text>';
    } else {
      for (i = 0; i <= 3; i++) { var yv = y0 + (y1 - y0) * i / 3; g += '<line x1="' + L + '" x2="' + (W2 - R) + '" y1="' + Y(yv) + '" y2="' + Y(yv) + '" stroke="#24242a"/><text x="' + (L - 5) + '" y="' + (Y(yv) + 4) + '" fill="#888" font-size="' + FS + '" text-anchor="end">' + (yv < 60 ? yv.toFixed(1) : fmtS(yv).replace(/\.\d+$/, '')) + '</text>'; }
    }
    var nx = Math.min(5, x1 - x0 + 1);
    for (i = 0; i < nx; i++) { var xv = Math.round(x0 + (x1 - x0) * i / Math.max(1, nx - 1)); g += '<text x="' + X(xv) + '" y="' + (H - 6) + '" fill="#888" font-size="' + FS + '" text-anchor="middle">' + xv + '</text>'; }
    series.filter(function (s) { return !s.v; }).concat(series.filter(function (s) { return s.v; })).forEach(function (s) {   /* 🔊 drivers on top, thicker */
      if (!s.pts.length) return;
      g += '<path d="' + s.pts.map(function (p, k) { return (k ? 'L' : 'M') + X(p.x).toFixed(1) + ' ' + Y(p.y).toFixed(1); }).join(' ') + '" fill="none" stroke="' + s.color + '" stroke-width="' + (s.v ? 3.4 : 1.8) + '"' + (s.dash ? ' stroke-dasharray="6 5" opacity=".85"' : '') + '/>';
      if (!s.dot && s.dot !== undefined) return;
      s.pts.forEach(function (p) {
        var out = p.y > y1;   /* clipped slow lap: hollow marker at the edge */
        g += '<circle cx="' + X(p.x).toFixed(1) + '" cy="' + Y(p.y).toFixed(1) + '" r="' + (s.v ? 3.4 : 2.6) + '" fill="' + (out ? '#0f0f12' : s.color) + '" stroke="' + s.color + '"><title>' +
          esc(s.name + ' · ' + p.x + '랩 · ' + (kind === 'pos' ? p.y + '등' : fmtS(p.y))) + '</title></circle>';
      });
    });
    return '<svg viewBox="0 0 ' + W2 + ' ' + H + '">' + g + '</svg>';
  }
  /* Open Practice: a driver who comes on track is ticked for the graphs by itself, one who leaves is taken off */
  var gPresent = null, gFocus = null, gFocusSel = '';
  /* graph ticks chosen for the user: everyone on track in Open Practice (setting), and the 🔊 voice drivers (setting).
     cfg.graphAuto = names ticked by the voice rule (taken off again when their voice goes off); gNo = names the user un-ticked this session */
  var gNo = {}, gNoSid = '';
  function autoGraph(sc, present, presentD) {
    var sel = cfg.graphSel || (cfg.graphSel = []), ch = false, sid = sc ? sessId(sc) : '';
    if (sid !== gNoSid) { gNo = {}; gNoSid = sid; }
    if (sc && isPractice(sc) && cfg.gAllPrac !== false) {
      Object.keys(present).forEach(function (n) { if ((!gPresent || !gPresent[n]) && sel.indexOf(n) < 0 && !gNo[n]) { sel.push(n); ch = true; } });
      for (var i = sel.length - 1; i >= 0; i--) if (!present[sel[i]]) { sel.splice(i, 1); ch = true; }
      gPresent = Object.assign({}, present);
    } else gPresent = null;
    var ga = cfg.graphAuto || (cfg.graphAuto = {});
    Object.keys(presentD || {}).forEach(function (n) {
      var v = cfg.gVoice !== false && !!match(presentD[n]);
      if (v && !gNo[n] && sel.indexOf(n) < 0) { sel.push(n); ga[n] = 1; ch = true; }
      else if (!v && ga[n]) { var j = sel.indexOf(n); if (j >= 0) { sel.splice(j, 1); ch = true; } delete ga[n]; ch = true; }
    });
    if (ch) save();
  }
  function renderGraphs(force) {
    var show = cfg.gShow || {};
    var sc = SC(), present = {};
    var presentD = {}, vmap = {};
    if (sc && sc.driverData) list(sc.driverData).forEach(function (d) { if (nameOf(d)) { present[nameOf(d)] = keyOf(d); presentD[nameOf(d)] = d; if (match(d)) vmap[nameOf(d)] = 1; } });
    autoGraph(sc, present, presentD);
    var sel = cfg.graphSel || [];
    /* only drivers still on the timing screen get a column / a line (colour stays with the tick order) */
    var ser = sel.map(function (n, i) { var k = present[n]; return { name: n, color: PCOL[i % PCOL.length], k: k, h: (k && lapHist[k]) || [], v: cfg.gVoiceBold !== false && !!vmap[n] }; }).filter(function (s) { return s.k; });
    if (sel.join('\n') !== gFocusSel) { gFocusSel = sel.join('\n'); gFocus = null; }   /* ticking someone else = back to all */
    if (gFocus && !ser.some(function (s) { return s.name === gFocus; })) gFocus = null;
    if (show.list === undefined) show.list = true;
    var gsig = JSON.stringify([gFocus, show, ser.map(function (s) { return s.v ? 1 : 0; }), cfg.avgMode, cfg.avgOut, cfg.lapDev, cfg.lapNear, cfg.lapFar, cfg.lapBest, ser.map(function (s) { return [s.name, s.h.length, s.h.length ? s.h[0] : 0, s.h.length ? s.h[s.h.length - 1] : 0]; })]);
    if (gsig === lastGSig && !force) return;
    lastGSig = gsig;
    root.querySelectorAll('#vl_gbar .gch[data-g]').forEach(function (b) { b.classList.toggle('on', !!show[b.getAttribute('data-g')]); });
    $('vl_gclr').style.display = sel.length ? '' : 'none';
    sel = ser.map(function (s) { return s.name; });

    $('vl_ghint').textContent = sel.length ? '' : '표에서 ☐를 체크한 선수가 그래프에 그려집니다';
    $('vl_glg').innerHTML = ser.map(function (s) { return '<span data-gf="' + esc(s.name) + '" class="' + (gFocus ? (gFocus === s.name ? 'on' : 'off') : '') + '" title="눌러서 랩타임 변화를 이 선수만 보기 (다시 누르면 전체)"><i style="background:' + s.color + '"></i>' + esc(s.name) + '</span>'; }).join('') +
      (ser.length > 1 && show.lap ? '<span class="gfh">' + (gFocus ? '이름을 다시 누르면 전체 보기' : '이름을 누르면 랩타임 변화를 그 선수만') + '</span>' : '');
    /* lap lists like the practice session list: one column per selected driver, side by side, newest lap in view */
    var dByKey = {}; if (sc && sc.driverData) list(sc.driverData).forEach(function (d) { dByKey[keyOf(d)] = d; });
    var siteBest = function (s, lst) {
      var d = dByKey[s.k], f = d ? siteFast(d) : NaN;
      /* LiveRC's F: of this session; if the site has none right now, the last F: seen in this session (the lap history starts over with every session) */
      if (!(f > 0)) for (var i = s.h.length - 1; i >= 0; i--) if (s.h[i].b > 0) { f = s.h[i].b; break; }
      lst.best = f; lst.bestOn = d ? +d.fastLapOn || 0 : 0; return lst;
    };
    $('vl_glaps').innerHTML = !sel.length || !show.list ? '' : '<div class="glrow">' + ser.map(function (s) {
      var lst = siteBest(s, s.h.filter(function (e) { return e.t > 0; }).map(function (e) { return { n: e.l, v: e.t, p: e.p, e: e.e }; }));
      return '<div class="glc"><h5 data-gf="' + esc(s.name) + '" title="눌러서 랩타임 변화를 이 선수만 보기"><i style="background:' + s.color + '"></i>' + esc(s.name) + '<small>' + (lst.length ? lst.length + '랩' : '') + '</small></h5>' + lapSum(lst) + '<div class="ll">' +
        (lst.length ? lapTbl(lst, !isPractice(sc), true, { D: raceDur() }) : '<div style="color:#777;font-size:12px;padding:12px">아직 기록이 없습니다</div>') + '</div></div>';
    }).join('') + '</div><div class="glk">' + lapKey(null, true) + '</div>';
    fitWidths();
    var kinds = [['pos', '순위 변화', function (e) { return e.p; }], ['lap', '랩타임 변화', function (e) { return e.t; }], ['avg', '평균 랩 변화', null]];
    $('vl_graphs').innerHTML = !sel.length ? '' : kinds.filter(function (k) { return show[k[0]]; }).map(function (k) {
      var series = ser.map(function (s) { return { name: s.name, color: s.color, v: s.v, pts: s.h.map(function (e, i) { return { x: e.l, y: k[2] ? k[2](e) : ruleAvg(s.h.slice(0, i + 1), e.l, e.a) }; }).filter(function (p) { return p.y > 0; }) }; });
      /* one driver: the lap-time chart looks like the session one (best / within / over colours, dashed best + seconds) */
      var one = k[0] === 'lap' && (ser.length === 1 || gFocus) ? (ser.filter(function (s) { return s.name === gFocus; })[0] || ser[0]) : null;
      var body = one ? lapSvg(siteBest(one, one.h.filter(function (e) { return e.t > 0; }).map(function (e) { return { n: e.l, v: e.t }; })), 300, 170) : lapChart(series, k[0]);
      return '<div class="gc"><h5><span>' + k[1] + (one && ser.length > 1 ? ' · <b style="color:' + one.color + '">' + esc(one.name) + '</b>' : '') + '</span><small>X = 랩 · 위쪽이 ' + (k[0] === 'pos' ? '앞 순위' : '빠름') + (one ? ' · 점선 = 베스트 + ' + lapCols().dev + '초' : '') + '</small></h5>' + body + '</div>';
    }).join('');
  }
  function paceVal(p) { var m = String(p || '').match(/^(\d+)\/(.+)$/); if (!m) return NaN; var t = secs(m[2]); return t >= 0 ? +m[1] * 1e6 - t : NaN; }
  /* bigger value = faster. dir: 1 faster, -1 slower, 0 none (kept until the value changes again) */
  function trend(store, key, raw, val, lapsDown) {
    var st = store[key], v = val(raw);
    if (!st || lapsDown) { store[key] = { p: raw, dir: 0 }; return; }   /* first sight / new session: no colour yet */
    if (String(raw) === String(st.p) || !(v === v)) return;
    var pv = val(st.p);
    st.dir = pv === pv ? (v > pv + 0.0005 ? 1 : (v < pv - 0.0005 ? -1 : 0)) : 0;
    st.p = raw;
  }
  function avgVal(a) { var v = secs(a); return v > 0 ? -v : NaN; }
  function trackPace(d, key, lapsDown) { trend(paceSt, key, d.pace, paceVal, lapsDown); trend(avgSt, key, d.avgLap, avgVal, lapsDown); }
  function trendCls(st) { return st ? (st.dir > 0 ? 'pu' : (st.dir < 0 ? 'pd' : '')) : ''; }
  function fmtAvg(a) { var v = secs(a); return v > 0 ? fmtS(v) : '-'; }
  /* average lap: up to 10 laps = mean of all laps, after that = mean of the 10 fastest laps.
     h = this driver's lap history (lap numbers 1..L when complete); site = LiveRC's own average as fallback */
  function ruleAvg(h, L, site) {
    if (cfg.avgMode === 'site' || !(L > 0)) return site;
    var ts = [], seen = {};
    for (var i = 0; i < h.length; i++) { var e = h[i]; if (e.l <= L && e.t > 0 && !seen[e.l]) { seen[e.l] = 1; ts.push(e.t); } }
    if (L <= 10) { if (ts.length < L) return site; }
    else { if (ts.length < 10) return site; ts = dropOut(ts).sort(function (a, b) { return a - b; }).slice(0, 10); }
    ts = dropOut(ts);
    var sum = 0; ts.forEach(function (x) { sum += x; });
    return Math.round(sum / ts.length * 1000) / 1000;
  }
  /* leave out laps far from the typical lap (pit-out, crash, cut): more than avgOut % from the median */
  function dropOut(ts) {
    var pct = +cfg.avgOut || 0; if (!pct || ts.length < 2) return ts;
    var b = ts.slice().sort(function (x, y) { return x - y; }), med = b[Math.floor((b.length - 1) / 2)];
    var keep = ts.filter(function (x) { return Math.abs(x - med) <= med * pct / 100; });
    return keep.length ? keep : ts;
  }
  function avgOf(d) { return ruleAvg(lapHist[keyOf(d)] || [], +d.laps || 0, secs(d.avgLap)); }
  /* behind of each car vs the car right ahead: v = same-lap seconds, or NaN when a lap or more down */
  var bhdSt = {};
  function bhdNow(d, prev, T) {
    if (!prev || !(+d.laps > 0)) return null;
    var gi = gapInfo(d, prev, T);
    if (gi && gi.laps > 0) return { lap: gi.laps, v: NaN, t: gi.time };
    if (gi && gi.time >= 0) return { lap: 0, v: gi.time };
    return null;
  }
  function trackBhd(all) {
    var T = raceClock(all), srt = all.slice().sort(function (a, b) { return (+a.position || 999) - (+b.position || 999); });
    srt.forEach(function (d, i) {
      var k = keyOf(d), L = +d.laps || 0, b = bhdNow(d, srt[i - 1], T), st = bhdSt[k];
      if (st && L < st.L) st = bhdSt[k] = null;
      if (!b) { if (st) st.L = L; return; }
      if (!st) { bhdSt[k] = { L: L, v: b.v, dl: NaN }; return; }
      var changed = (b.v >= 0) !== (st.v >= 0) || (b.v >= 0 && Math.abs(b.v - st.v) > 0.0005);
      if (changed) {
        st.dl = b.v >= 0 && st.v >= 0 ? Math.round((b.v - st.v) * 1000) / 1000 : NaN; st.v = b.v;
        var sd = st.dl === st.dl && Math.abs(st.dl) >= 0.0005 ? (st.dl < 0 ? -1 : 1) : 0;   /* same direction lap after lap → “3랩 연속” */
        st.n = sd && sd === st.sd ? (st.n || 1) + 1 : sd ? 1 : 0; st.sd = sd; st.fr = 1;
      }
      st.L = L;
    });
  }
  function short(t) { return t ? String(t).replace(/^0:/, '') : '-'; }
  function fmtS(v) {
    if (!(v > 0)) return '-';
    if (v < 60) return v.toFixed(3);
    var m = Math.floor(v / 60), r = v - m * 60;
    return m + ':' + (r < 10 ? '0' : '') + r.toFixed(3);
  }
  function esc(t) { return String(t === undefined || t === null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function pageText(sel) { try { var w = SCW(); var el = w && w.document.querySelector(sel); return el ? el.textContent.trim() : ''; } catch (e) { return ''; } }
  var COLDEF = {
    p: { lg: 'P', sm: 'P', ko: '순위 (P)', fixed: 1 }, nm: { lg: 'Name', sm: 'Name', ko: '이름 (Name)', fixed: 1 }, l: { lg: 'Laps', sm: 'L', ko: '랩 수 (Laps) — 랩 · 통과 시각 · 진행 중 시간' },
    rem: { lg: '롤링<br>타임', sm: '롤링', ko: '롤링 타임 (예선 선수별 남은 시간 · 메인전 · 연습은 안 보임)' }, bhd: { lg: 'Behind', sm: 'Bhd', ko: '앞차와 차이 (Behind)' },
    pace: { lg: '예상 기록', sm: '예상', ko: '예상 기록 (대회 시간 기준 직접 계산 · 연습은 LiveRC Pace)' }, avg: { lg: 'Avg Lap', sm: 'Avg', ko: '평균 랩 (Avg Lap)' },
    last: { lg: 'Last Lap', sm: 'Last', ko: '마지막 랩 (Last Lap)' }, fast: { lg: 'Fast Lap', sm: 'Fast', ko: '베스트 랩 (Fast Lap)' },
    t3: { lg: 'Top 3', sm: 'Top3', ko: '연속 3랩 (Top 3)' }
  };
  var COLDEFAULT = ['p', 'nm', 'l', 'rem', 'last', 'bhd', 'avg', 't3', 'fast', 'pace'];   /* 경과 시간 칸은 v3.2.53에서 뺌(통과 시각은 LAPS 칸에) */
  function colOrder() {   /* saved order, plus any column added in a later version */
    var o = (cfg.colOrder || COLDEFAULT).filter(function (k) { return COLDEF[k]; });
    COLDEFAULT.forEach(function (k, i) {   /* a new column goes right after the one it follows by default */
      if (o.indexOf(k) >= 0) return;
      var at = i > 0 ? o.indexOf(COLDEFAULT[i - 1]) : -1;
      if (at >= 0) o.splice(at + 1, 0, k); else o.push(k);
    });
    return o;
  }
  function COLS() {
    var o = colOrder().filter(function (k) { return COLDEF[k].fixed || !cfg.colHide[k]; });
    return [{ k: 'sel', lg: '', sm: '' }].concat(o.map(function (k) { return { k: k, lg: COLDEF[k].lg, sm: COLDEF[k].sm }; }));   /* graph checkbox column always first */
  }
  function renderColList() {
    var o = colOrder();
    $('vl_cols').innerHTML = o.map(function (k, i) {
      var d = COLDEF[k], show = d.fixed || !cfg.colHide[k];
      return '<div class="cr' + (show ? '' : ' off') + '"><input type="checkbox" data-show="' + k + '"' + (show ? ' checked' : '') + (d.fixed ? ' disabled title="항상 표시"' : '') + '>' +
        '<span class="cl">' + d.ko + '</span>' +
        '<button data-mv="-1" data-k="' + k + '"' + (i === 0 ? ' disabled' : '') + ' title="왼쪽으로">▲</button>' +
        '<button data-mv="1" data-k="' + k + '"' + (i === o.length - 1 ? ' disabled' : '') + ' title="오른쪽으로">▼</button></div>';
    }).join('');
    var on = o.filter(function (k) { return COLDEF[k].fixed || !cfg.colHide[k]; }).map(function (k) { return COLDEF[k].ko.replace(/\s*[(—].*$/, ''); });
    $('vl_colsum').textContent = on.length + '개 표시 · ' + on.slice(0, 6).join(' · ') + (on.length > 6 ? ' …' : '');
  }
  /* sorting: dir 1 = ascending; empty values ('-') always go last */
  var SORT_DEF = { p: 1, nm: 1, l: -1, el: 1, bhd: 1, pace: -1, avg: 1, last: 1, fast: 1, t3: 1 };
  function sortVal(r, k) {
    if (k === 'nm') return r.nm;
    if (k === 'pace') { var m = String(r.pace).match(/^(\d+)\/(.+)$/); return m ? +m[1] * 1e6 - secs(m[2]) : NaN; }   /* more laps first, then faster */
    if (k === 'bhd') return r.bhdN;   /* lap gaps sort after any same-lap time gap */
    if (k === 'p' || k === 't3') return parseFloat(r[k]);
    if (k === 'l') { var pe = secs(r.el); return parseFloat(r.l) * 1e6 - (pe >= 0 ? pe : 0); }   /* more laps first, then the one that crossed first */
    return secs(r[k]);
  }
  function sortRows(rows) {
    var k = cfg.sortK || 'p', d = cfg.sortD || 1;
    return rows.slice().sort(function (a, b) {
      if (k === 'nm') return d * String(a.nm).localeCompare(String(b.nm), 'ko');
      var x = sortVal(a, k), y = sortVal(b, k), xn = isNaN(x), yn = isNaN(y);
      if (xn || yn) return xn && yn ? (+a.p || 999) - (+b.p || 999) : (xn ? 1 : -1);
      return x === y ? (+a.p || 999) - (+b.p || 999) : d * (x - y);
    });
  }
  function onSort(k) {
    if (!k) return;
    if (cfg.sortK === k) cfg.sortD = -(cfg.sortD || 1); else { cfg.sortK = k; cfg.sortD = SORT_DEF[k] || 1; }
    save(); renderRaceBoard(true);
  }
  /* colour c over the board background at strength a, as an opaque rgb() */
  function mix(c, a, bg) {
    var h = /^#([0-9a-f]{6})$/i.exec(c) || ['', 'ff5252'], g = /^#([0-9a-f]{6})$/i.exec(bg || '#0b0b0d');
    var x = parseInt(h[1], 16), y = parseInt(g[1], 16);
    function ch(sh) { var p = (x >> sh) & 255, q = (y >> sh) & 255; return Math.round(q + (p - q) * a); }
    return 'rgb(' + ch(16) + ',' + ch(8) + ',' + ch(0) + ')';
  }
  /* 👤 big view: one large card per voice driver on track (pit wall / phone on a stand) — position, laps, last lap, lap in progress, best, gaps */
  /* 👤 big view during a main: bump spot (engine, lower main) or overall standing (electric) for this driver */
  function mainCard(r) {
    try {
      if (!mainLive) return '';
      var sc = SC(), c = mainLive.c, m = mainLive.m;
      if (c.kind === 'bump') {
        var E = mainLive.E, up = mainLive.up; if (!E || !up || !(+r.p > 0)) return '';
        var p = +r.p, head = '⬆ <span>' + esc(m.code) + '메인 → ' + esc(up.code) + '메인</span>';
        if (p <= E) return '<div class="bc-q">' + head + '<b class="ok">범프권</b><span>' + esc(up.code) + '메인 ' + (up.rows.filter(function (x) { return !x.bump && !x.empty; }).length + p) + '번 그리드</span></div>';
        var ord = list(sc.driverData).filter(function (d) { return nameOf(d); }).sort(function (a, b) { return (+a.position || 99) - (+b.position || 99); });
        var me = ord.filter(function (d) { return keyOf(d) === r.key; })[0], g = gapTxt(ord[E - 1], me);
        return '<div class="bc-q">' + head + '<b class="no">범프권 밖</b><span>' + E + '등까지' + (g ? ' · 범프까지 <b class="pk">' + esc(g) + '</b>' : '') + '</span></div>';
      }
      if (c.kind === 'pts') {
        var live = mainLiveLeg(sc), st = mainStand(c, live).list, k = nmKey(r.nm), i = -1;
        st.forEach(function (e, j) { if (nmKey(e.name) === k) i = j; }); if (i < 0) return '';
        var gl = mainGoals(c, live, st[i].name) || [], g2 = gl.filter(function (x) { return !x.none; })[0], gt = '';
        if (g2) gt = g2.all ? g2.k + '등 확정' : g2.k + '등 되려면 이번 ' + g2.p + '등 이상';
        return '<div class="bc-q">🏆 <span>' + esc(m.code) + ' · 메인 종합</span><b>' + (i + 1) + '등</b>' + (gt ? '<span>' + esc(gt) + '</span>' : '') + '</div>';
      }
    } catch (e) {}
    return '';
  }
  function renderBig(rows, closeCol) {
    var lx = root.classList.contains('vl-lx'), pit = root.classList.contains('vl-pit'), on = !!cfg.bigView || lx || pit, mine = rows.filter(function (r) { return r.mine; }), box = $('vl_big');
    $('vl_bigb').classList.toggle('on', on);
    $('vl_rb').classList.toggle('vl-bigon', !lx && on && mine.length > 0);
    if (!on || !mine.length) { if (box.innerHTML) box.innerHTML = ''; return; }
    var C = lapCols(), wide = panel.classList.contains('wide'), n = lx ? 1 : Math.min(mine.length, wide ? 3 : 2);
    box.style.setProperty('--n', n); box.classList.toggle('two', mine.length > 1);
    var pred = (qd && qd.pred) || {}, tq = qd && qd.tq;
    var col = function (r) { return r.ls > 0 && r.bn > 0 ? lapCol(r.ls, r.bn, C) : '#fff'; };
    /* races (qualifiers, mains): the car ahead / behind always has a card — neon only in a close battle (v2.29.4) */
    var nbOn = !isPractice(SC());
    /* 💬 how the gap moved at the last crossing: st = the Behind state of the car behind in this pair (me for the car ahead) */
    var gcMsg = function (st, ahead) {
      if (cfg.gcShow === false || !st || !(st.dl === st.dl) || Math.abs(st.dl) < gcMinNow() || Math.abs(st.dl) < 0.0005) return '';
      var a = Math.abs(st.dl).toFixed(3) + '초', a1 = Math.abs(st.dl).toFixed(1) + '초', shrink = st.dl < 0, n = st.n > 1 ? st.n + '랩 연속' : '';
      var m = ahead ? (shrink ? ['good', '▲ ', ' 줄임', '따라잡는 중'] : ['bad', '▼ ', ' 벌어짐', ''])
                    : (shrink ? ['warn', '⚠ ', ' 다가옴', ''] : ['good', '▲ ', ' 벌림', '달아나는 중']);
      var sm = [m[3], n].filter(Boolean).join(' · '), sm2 = [m[3], st.n > 1 ? st.n + '연속' : ''].filter(Boolean).join(' · ');
      /* brief cards: when the line does not fit, the change seconds drop to one decimal (data-s) before anything is cut */
      return '<div class="rv-x ' + m[0] + '"><span data-s="' + esc(m[1] + a1 + m[2]) + '">' + m[1] + a + m[2] + '</span>' + (sm ? '<small data-b="' + esc(sm2) + '">' + sm + '</small>' : '') + '</div>';
    };
    var rival = function (r, cls, lab, gap, st, ahead) {
      var cl = / cl\b/.test(' ' + cls);
      return '<div class="vl-bc rv ' + cls + '" style="--cc:' + closeCol + '"><div class="rv-h"><span>' + lab + '</span><span class="rv-p">P' + esc(r.p || '-') + '</span>' + cnH(r.car) + '<span class="rv-n">' + nmH(r.nm) + '</span></div>' +
        '<div class="rv-m"><span class="rv-t" style="color:' + col(r) + '">' + esc(r.last) + '</span><span class="rv-g">' + esc(gap) + '</span>' + (cl ? gcMsg(st, ahead) : '') + '</div>' + (function () {
        var gv = parseFloat(gap), lim = closeSecNow(); if (!lx || !cl || cfg.fxGauge === false || /L$/.test(String(gap)) || !(gv >= 0) || !(lim > 0)) return '';
        var w = Math.max(6, Math.min(100, (1 - gv / lim) * 100)), c = gv <= lim * 0.25 ? '#ff3030' : '#ff3ea5';   /* ⚔ fuller = closer */
        return '<div class="vl-gau' + (gv <= 0.3 ? ' hot' : '') + '" title="차이 ' + gv.toFixed(2) + '초 · 접전 기준 ' + lim + '초"><i style="width:' + w.toFixed(0) + '%;background:linear-gradient(90deg,#3a2a6a,' + c + ')"></i></div>';
      })() + '</div>';
    };
    var gapLab = function (g, w) { g = String(g || ''); return /L$/.test(g) ? g + ' ' + w : g + '초 ' + w; };
    box.innerHTML = mine.map(function (r) {
      var i = rows.indexOf(r), ahead = rows[i - 1], back = rows[i + 1], lc = col(r), dl = r.ls > 0 && r.bn > 0 ? r.ls - r.bn : NaN;
      var dTxt = dl === dl ? (dl < -0.0005 ? '제외' : dl < 0.0005 ? '베스트' : '+' + dl.toFixed(3)) : '';
      var gapA = r.p == 1 ? '선두' : r.bhd, gapB = back ? back.bhd : '-';
      var BC = lapCols().B, bst = function (v) { return '<span style="color:' + BC + '">' + v + '</span>'; };
      var cell = function (k, v, cls, st) { return '<div><div class="bc-k">' + k + '</div><div class="bc-v' + (cls ? ' ' + cls : '') + '"' + (st || '') + '>' + v + '</div></div>'; };
      var q = pred[nmKey(r.nm)], qTxt = '';
      if (q) qTxt = '<div class="bc-q">🏆 <span>예선 예상</span><b>' + (q.rank ? q.rank + '등' : '대기') + '</b>' + (q.chg ? '<span class="' + (q.chg > 0 ? 'up' : 'dn') + '">' + (q.chg > 0 ? '▲' : '▼') + Math.abs(q.chg) + '</span>' : '') +
        (q.rank === 1 ? '' : tq ? '<span>· TQ 예상 ' + esc(tq) + '</span>' : '') + '</div>';
      if (!qTxt) qTxt = mainCard(r);
      return '<div class="bcol">' +
        (nbOn && ahead ? rival(ahead, 'ah' + (r.closeTo ? ' cl' : ''), '▲ 앞차', gapLab(r.bhd, '앞'), bhdSt[r.key], true) :
          nbOn && r.p == 1 ? '<div class="vl-bc rv ah lead"><div class="rv-h"><span>▲ 선두</span><span class="rv-n" style="color:#bbb">앞차 없음</span></div></div>' : '') +
        '<div class="vl-bc mine">' +
        '<div class="bc-top"><span class="bc-p"><small>P</small>' + esc(r.p || '-') + '</span>' + (nbOn ? cnH(r.car) : '') + '<span class="bc-nm">' + (r.held ? '<span class="bc-held">지난 런 · 다시 찍히면 새로</span>' : '') + (r.tc ? '<i class="tmd" style="background:' + esc(r.tc) + ';width:.6em;height:.6em"></i>' : '') + nmH(r.nm) + '</span>' + (q && q.rank === 1 ? '<span class="bc-tq">TQ 예상</span>' : '') + (nbOn ? remChip(r.key) : '') + '<span class="bc-l">' + (+r.l || 0) + '랩</span></div>' + qTxt +
        '<div class="bc-main"><div class="bc-k">LAST LAP</div><div class="bc-last" style="color:' + lc + '">' + esc(r.last) + '</div><div class="bc-d" style="color:' + lc + '">' + dTxt + '</div></div>' +
        '<div class="bc-row' + (!nbOn ? ' pr' : '') + '">' + (!nbOn ? cell(bst('베스트'), bst(esc(r.fast))) + cell('Top 3', esc(t3Fmt(r.t3))) + cell('<span style="color:#7fd4ff">' + (+cfg.projMin || 5) + '분 예상</span>', '<span style="color:#7fd4ff">' + esc(pjCard(r)) + '</span>') : (function () { var v = liveOf(r.key); return cell('진행 중', v.t, 'lt', ' data-lt="' + esc(r.key) + '"' + (v.c ? ' style="color:' + v.c + '"' : '')); })() +
          cell(bst('베스트'), bst(esc(r.fast))) +
          cell('앞차', esc(gapA), r.closeTo ? 'cl' : '', r.closeTo ? ' style="--cc:' + closeCol + '"' : '') +
          cell('뒤차', esc(gapB), back && back.closeTo ? 'cl' : '', back && back.closeTo ? ' style="--cc:' + closeCol + '"' : '')) +
        '</div>' + (r.pj ? '<div class="bc-pj">예상 기록 <b>' + esc(r.pj) + '</b>' + (raceDur() ? '<small>' + fmtClock(raceDur()) + ' 기준</small>' : '') + '</div>' : '') + '</div>' +
        (nbOn && back ? rival(back, 'bh' + (back.closeTo ? ' cl' : ''), '▼ 뒤차', gapLab(back.bhd, '뒤'), bhdSt[back.key], false) : '') +
        '</div>';
    }).join('');
    /* 간략히 / 상세히 (one button for both cards, on the upper card): brief = no lap time, gap + change on one line */
    var brief = !!cfg.nbBrief; box.classList.toggle('nbb', brief);
    [].forEach.call(box.querySelectorAll('.bcol'), function (bc) { var h = bc.querySelector('.vl-bc.rv .rv-h'); if (h) h.insertAdjacentHTML('beforeend', '<button class="nb-t" data-nbb="1" title="앞차 · 뒤차 카드 간략히 / 상세히">' + (brief ? '상세히' : '간략히') + ' ⇄</button>'); });
    if (brief) [].forEach.call(box.querySelectorAll('.vl-bc.rv .rv-m'), function (m) {
      [].forEach.call(m.querySelectorAll('small[data-b]'), function (x) { x.textContent = x.getAttribute('data-b'); });
      var over = function () { return [].some.call(m.querySelectorAll('.rv-x, .rv-x small'), function (x) { return x.scrollWidth > x.clientWidth + 1; }) || m.scrollWidth > m.clientWidth + 1; };
      if (over()) [].forEach.call(m.querySelectorAll('[data-s]'), function (x) { x.textContent = x.getAttribute('data-s'); });   /* then … by CSS */
    });
    /* the change message sits beside the gap when there is room, else drops to its own line */
    else [].forEach.call(box.querySelectorAll('.rv-x'), function (x) { var f = x.parentNode.firstElementChild; if (f && x.offsetTop > f.offsetTop + f.offsetHeight * 0.6) x.classList.add('wr'); });
  }
  /* ---------- LAP X helpers ---------- */
  /* wide screens: 남은 시간 sits on the right next to 경과 (phones: where it always was) */
  var remHome = null;
  var fuelHome = null;
  function hdrPlace() {
    var box = $('vl_rem').parentNode, el = $('vl_elab'), lx = root.classList.contains('vl-lx');
    if (!remHome) remHome = { p: box.parentNode, n: box.nextSibling };
    if (lx && box.parentNode !== el.parentNode) { el.parentNode.insertBefore(box, el.nextSibling); box.classList.add('vl-hrem'); }
    else if (!lx && box.parentNode !== remHome.p) { remHome.p.insertBefore(box, remHome.n); box.classList.remove('vl-hrem'); }
    var fu = $('vl_fuel');
    if (fu && !root.classList.contains('vl-pit')) {
      if (!fuelHome) fuelHome = { p: fu.parentNode, n: fu.nextSibling };
      if (lx && fu.nextSibling !== el) el.parentNode.insertBefore(fu, el);
      else if (!lx && fu.parentNode !== fuelHome.p) fuelHome.p.insertBefore(fu, fuelHome.n);
      [$('vl_mapb'), $('vl_podb')].forEach(function (b) { if (b && lx && b.parentNode !== fu.parentNode) fu.parentNode.insertBefore(b, fu); });   /* 🗺 · 🏆 beside the fuel timer */
    }
  }
  /* race length in seconds (elapsed + remaining, read while the clock runs) — 0 in practice or when unknown */
  /* 접전 threshold: the middle average lap of this race (else today's last value, else lap times) × cfg.closePct % */
  var clAvg = (function () { try { return JSON.parse(localStorage.getItem('vlClAvg') || 'null') || { v: 0, d: '' }; } catch (e) { return { v: 0, d: '' }; } })(), clAt = 0, clVal = 0;
  function closeAvg() {
    if (Date.now() - clAt < 1500) return clVal;
    var sc = SC(), ds = sc ? list(sc.driverData) : [], med = function (a) { a.sort(function (x, y) { return x - y; }); return a.length ? (a.length % 2 ? a[(a.length - 1) / 2] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2) : 0; };
    var a = ds.map(function (d) { return secs(d.avgLap); }).filter(function (v) { return v > 1; }), v = 0;
    if (a.length) { v = med(a); if (Math.abs(v - clAvg.v) > 0.05 || clAvg.d !== todayS()) { clAvg = { v: v, d: todayS() }; try { localStorage.setItem('vlClAvg', JSON.stringify(clAvg)); } catch (e) {} } }
    else if (clAvg.v > 0 && clAvg.d === todayS()) v = clAvg.v;
    else v = med(ds.map(function (d) { return secs(d.lapTime); }).filter(function (x) { return x > 1; }));
    clAt = Date.now(); clVal = v; return v;
  }
  /* 접전 starts once the session clock has run cfg.closeMin minutes (0 = from the start) */
  function closeTimeOk() { var m = cfg.closeMin === undefined ? 1 : +cfg.closeMin; if (!(m > 0)) return true; var e = secs(pageText('#time_elapsed .value')); return e >= m * 60; }
  function closeSecNow() { var a = closeAvg(); return a > 0 ? Math.max(1, Math.floor(a * (+cfg.closePct || 21) / 100 + 1e-9)) : 1; }   /* whole seconds, fractions dropped */
  function gcMinNow() { var a = closeAvg(); return a > 0 ? a * 0.003 : 0.05; }
  function raceDur() { var sc = SC(); return sc && !isPractice(sc) && rs && rs.id === sessId(sc) && rs.dur > 0 ? rs.dur : 0; }
  /* our own projected result for a driver (laps/time at the end of the race), from this session's lap history */
  function projLT(d) {
    var D = raceDur(); if (!D) return null;
    var h = (lapHist[keyOf(d)] || []).filter(function (e) { return e.t > 0; }); if (!h.length) return null;
    var lst = h.map(function (e) { return { n: e.l, v: e.t, e: e.e }; }); lst.best = siteFast(d);
    var p = projAt(lst, lst.length - 1, D, lapBest(lst)); if (!p) return null;
    return { L: p.L, T: p.T, s: fmtLT(p) };
  }
  /* 👥 one line: this session only — every team's points in the race on track (or the session that just ended), nothing carried over */
  function teamStrip() {
    var el = $('vl_tms'); if (!el) return;
    var off = function () { if (el.innerHTML) el.innerHTML = ''; el.style.display = 'none'; };
    if (!cfg.teamOn || teams().length < 2) return off();
    var S = teamShown(); if (!S) return off();
    var st = sessTeams(S.res), mineN = Object.keys(cfg.sel || {}).filter(function (k) { return cfg.sel[k] && cfg.sel[k].on; })[0], mt = mineN ? teamOfName(mineN) : null;
    var win = S.fin ? sessWin(st) : null;
    var h = '<b class="tsh">👥 팀전</b>' + (S.label ? '<span class="tsl">' + esc(S.label) + '</span>' : '') + st.map(function (x, i) {
      return '<span class="tsi' + (mt && mt.id === x.t.id ? ' mine' : '') + '"><i style="background:' + esc(x.t.color) + '"></i>' + (i + 1) + ' ' + esc(x.t.name) + ' <b>' + x.pts + '</b></span>';
    }).join('') + (S.fin ? '<small class="tfn">🏁 확정' + (win ? ' · ' + esc(win.name) + ' 승' : '') + '</small>' : '<small class="tlv">● 지금 순위로 예상</small>');
    if (el.innerHTML !== h) el.innerHTML = h;
    el.style.display = 'flex';
  }
  /* side menu footer: track · driver · version */
  function lxFoot() {
    var el = $('vl_lxft'); if (!el) return;
    var nm = Object.keys(cfg.sel || {}).filter(function (k) { return cfg.sel[k] && cfg.sel[k].on; })[0];
    var h = '📍 <b>' + esc((location.hostname || '').split('.')[0]) + '</b><div class="v">LAP X v' + VERSION + ' · Made by NAMO</div>';
    if (el.innerHTML !== h) el.innerHTML = h;
    var b = $('vl_sdrv'); if (!b) return;
    var cd = '';
    if (nm) { if (cfg.car) cd = cfg.carD || cfg.car; else { var sc = SC(), d = sc ? list(sc.driverData).filter(function (x) { return pKey(nameOf(x)) === pKey(nm); })[0] : null; if (d) cd = splitName(nameOf(d)).c; } }
    var h2 = '<small>선수 · 모든 탭 같이</small><b>' + (!nm && cfg.selQ ? '🔎 ' + esc(cfg.selQ) + ' <span class="vl-car">찾는 중</span>' : nm ? '<span class="vl-mk">🏎</span>' + esc(nm) + (cd ? ' <span class="vl-car">(' + esc(cd) + ')</span>' : '') : '선수 고르기') + ' ▾</b>';
    if (b.innerHTML !== h2) b.innerHTML = h2;
  }
  /* the one driver changed (any tab): every view follows */
  var selLast = myName();
  function selSync() {
    var me = myName(); if (pKey(me) !== pKey(selLast)) { cfg.car = ''; cfg.carD = ''; save(); } selLast = me;   /* another driver: all their cars again */
    lxFoot();
    if (cfg.tab === 'res') renderRes();
    if (cfg.tab === 'my') renderMy();
    if (cfg.tab === 'prac' && prac.rows.length) pracAnalyze();
    if (cfg.tab === 'tire') try { renderTireMain(); } catch (e) {}
    renderRaceBoard(true);
  }
  function setPerson(n) {
    var me = myName(); n = n ? pName(n) : '';
    if (n && !dpkPeople().some(function (o) { return o.k === pKey(n); }) && !(SC() && list(SC().driverData).some(function (d) { return pKey(nameOf(d)) === pKey(n); }))) {
      cfg.selQ = n; cfg.car = ''; cfg.carD = ''; cfg.pracSel = []; if (me) setSel(me, { on: false }); save(); clearTimeout(selT); selT = setTimeout(function () { try { selSync(); } catch (e) {} }, 0); return;
    }
    cfg.selQ = '';
    if (pKey(n) !== pKey(me)) { cfg.car = ''; cfg.carD = ''; }
    if (!n) { cfg.selQ = ''; if (me) setSel(me, { on: false }); else { save(); clearTimeout(selT); selT = setTimeout(function () { try { selSync(); } catch (e) {} }, 0); } }
    else setSel(n, { on: true });
    cfg.pracSel = n ? [n] : []; save();
  }
  function setCar(k, d) { cfg.car = k || ''; cfg.carD = d || ''; save(); clearTimeout(selT); selT = setTimeout(function () { try { selSync(); } catch (e) {} }, 0); }
  /* driver picker: everyone seen here — on the course now, in practice, in event results */
  function dpkPeople() {
    var P = {}, add = function (name, live, w) { var x = splitName(name), k = nmKey(x.p); if (!x.p) return; var o = P[k] = P[k] || { p: x.p, k: k, cars: {}, live: '', n: 0 }; o.n += w; if (x.c) o.cars[x.c.toLowerCase()] = o.cars[x.c.toLowerCase()] || x.c; if (live) o.live = x.c || '●'; };
    var sc = SC(); if (sc) list(sc.driverData).forEach(function (d) { add(nameOf(d), true, 5); });
    (prac.rows || []).forEach(function (r) { add(r[1], false, 1); });
    var c = evCacheGet(); Object.keys(ev.data).forEach(function (id) { c[id] = ev.data[id]; });
    Object.keys(c).forEach(function (id) { ((c[id] || {}).classes || []).forEach(function (cl) { cl.rows.forEach(function (r) { add(r.name, false, 2); }); }); });
    return Object.keys(P).map(function (k) { return P[k]; }).sort(function (a, b) { return (b.live ? 1 : 0) - (a.live ? 1 : 0) || b.n - a.n; });
  }
  function dpkList() {
    var q = ($('vl_dpq') || {}).value || '', me = myName(), mk = pKey(me);
    var ps = dpkPeople().filter(function (o) { return kmatch(o.p, q); }).sort(function (a, b) { return (b.live ? 1 : 0) - (a.live ? 1 : 0) || nmSort(a.p, b.p); }).slice(0, 80), nLive = ps.filter(function (o) { return o.live; }).length;
    $('vl_dpl').innerHTML = (me && !q ? '<div class="dp-r dp-x" data-dpn="">✕ 선택 해제 (' + esc(me) + ')</div>' : '') +
      ps.map(function (o) { var cs = Object.keys(o.cars).map(function (c) { return o.cars[c]; }); return '<div class="dp-r' + (o.k === mk ? ' on' : '') + '" data-dpn="' + esc(o.p) + '"><b>' + esc(o.p) + '</b>' + (cs.length ? ' <span class="vl-car">(' + esc(cs.slice(0, 3).join(' · ')) + (cs.length > 3 ? ' …' : '') + ')</span>' : '') + (o.live ? '<em>코스</em>' : '') + '</div>'; }).map(function (h, i) { return (nLive && i === 0 ? '<div class="dp-sec">지금 코스</div>' : '') + (i === nLive ? '<div class="dp-sec">전체</div>' : '') + h; }).join('') +
      (q && !ps.length ? '<div class="dp-r" data-dpn="' + esc(q.trim()) + '">“' + esc(q.trim()) + '” 으로 고르기</div>' : '');
  }
  function dpkOpen(anchor) {
    var p = $('vl_dpk');
    p.innerHTML = '<input id="vl_dpq" type="search" placeholder="선수 이름 · 초성" autocomplete="off"><div id="vl_dpl"></div>';
    p.style.display = 'block'; dpkList();
    var r = anchor.getBoundingClientRect(), z = parseFloat(root.style.zoom) || 1, rr = root.getBoundingClientRect(), H = root.clientHeight;
    var top = (r.bottom - rr.top) / z + 6; if (top + 380 > H) top = Math.max(6, (r.top - rr.top) / z - 386);
    p.style.left = Math.max(6, Math.min((r.left - rr.left) / z, root.clientWidth - 340)) + 'px'; p.style.top = top + 'px';
    try { $('vl_dpq').focus(); } catch (e) {}
  }
  root.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-dpk]'), r = e.target.closest && e.target.closest('#vl_dpk [data-dpn]'), p = $('vl_dpk');
    if (t) { e.stopPropagation(); if (p.style.display === 'block') p.style.display = 'none'; else dpkOpen(t); return; }
    if (r) { p.style.display = 'none'; setPerson(r.getAttribute('data-dpn')); return; }
    if (p.style.display === 'block' && !(e.target.closest && e.target.closest('#vl_dpk'))) p.style.display = 'none';
  });
  root.addEventListener('input', function (e) { if (e.target.id === 'vl_dpq') dpkList(); });
  root.addEventListener('keydown', function (e) {
    if (e.target.id !== 'vl_dpq') return;
    if (e.key === 'Escape') $('vl_dpk').style.display = 'none';
    if (e.key === 'Enter') { var f = $('vl_dpl').querySelector('[data-dpn]:not(.dp-x)'); if (f) { $('vl_dpk').style.display = 'none'; setPerson(f.getAttribute('data-dpn')); } }
  });
  /* no driver picked during a main: electric = predicted overall result (points), engine = bump-up places */
  function lxMainBox(rows) {
    if (!mainLive) return '';
    var c = mainLive.c, m = mainLive.m, card = function (t, sm, body) { return '<div class="vl-lxc"><h5>' + t + '<small>' + sm + '</small></h5>' + body + '</div>'; };
    if (c.kind === 'pts') {
      var st = mainStand(c, mainLiveLeg(SC())), nl = c.mains.filter(function (x) { return x.leg > 0; }).length, L = Math.max(nl || st.nLegs || 0, st.li + 1, 1), legs = [];
      for (var i = 0; i < L; i++) legs.push(i);
      var lt = String(m.letter || '').toUpperCase() || 'A';
      var h = '<table class="vl-lt"><thead><tr><th>예상</th><th style="text-align:left">선수</th>' + legs.map(function (i) { return '<th>' + esc(lt) + (i + 1) + (i === st.li ? ' 지금' : '') + '</th>'; }).join('') + '<th>합계</th></tr></thead><tbody>' +
        st.list.map(function (e, k) {
          return '<tr><td>' + (k + 1) + '</td><td style="text-align:left">' + (e.voice ? MK() : '') + nmH(e.name) + '</td>' + legs.map(function (i) {
            if (e.legs[i] === undefined) return '<td>-</td>';
            return '<td style="' + (e.est[i] ? 'color:#7dffa8;font-weight:700;' : '') + (!e.use[i] ? 'text-decoration:line-through;color:#8a93a6;' : '') + '">' + e.legs[i] + '</td>';
          }).join('') + '<td><b>' + e.tot + '</b></td></tr>';
        }).join('') + '</tbody></table>';
      return card('🏆 메인 예상 결과 (포인트)', esc(c.name || '') + ' · 좋은 ' + st.K + '/' + L + ' · ' + (st.rule.low ? '적은' : '많은') + ' 순 · 초록 = 지금 레그 예상 · 취소선 = 합계에서 빠짐', h);
    }
    var E = mainLive.E, up = mainLive.up; if (!E || !up) return '';
    var base = up.rows.filter(function (r) { return !r.bump && !r.empty; }).length, byK = {};
    list(SC().driverData).forEach(function (d) { byK[keyOf(d)] = d; });
    var g = rows[E] && rows[E - 1] ? gapTxt(byK[rows[E - 1].key], byK[rows[E].key]) : '';
    var top = rows[E] ? '<div style="background:#2a2410;border:1px solid #ffd400;border-radius:10px;padding:7px 12px;margin:0 0 8px;font-size:15px">⬆ 범프권 경계 <b style="color:#ffd400">' + E + '등 ' + esc(rows[E - 1].nm) + '</b> ↔ ' + (E + 1) + '등 ' + esc(rows[E].nm) + (g ? ' <b style="color:#ffd400">' + esc(g) + '</b> 차' : '') + '</div>' : '';
    var h2 = '<table class="vl-lt"><thead><tr><th>P</th><th style="text-align:left">선수</th><th>랩</th><th>Behind</th><th style="text-align:left">범프</th><th style="text-align:left">' + esc(up.code) + '메인 그리드</th></tr></thead><tbody>' +
      rows.map(function (r, k) {
        var inZ = k < E, ln = k === E - 1 ? ' style="box-shadow:inset 0 -2px 0 #ffd400"' : '';
        return '<tr' + ln + '><td>' + esc(r.p) + '</td><td style="text-align:left">' + (r.mine ? MK() : '') + nmH(r.nm) + '</td><td>' + (+r.l || 0) + '</td><td>' + esc(r.bhd) + '</td><td style="text-align:left;' + (inZ ? 'color:#3ddc84;font-weight:800' : 'color:#b8c0d0') + '">' + (inZ ? '⬆ 범프권' : k === E && g ? '범프까지 ' + esc(g) : '') + '</td><td style="text-align:left">' + (inZ ? (base + k + 1) + '번' : '') + '</td></tr>';
      }).join('') + '</tbody></table>';
    return card('⬆ 범프업 예상', esc(m.code) + '메인 위 ' + E + '명 → ' + esc(up.code) + '메인', top + h2);
  }
  /* wide screens: lap + position graphs, the picked driver's lap list; no driver picked = everyone's positions next to the qualifier / main box */
  var lxSig = '';
  function clChipTxt(short) {
    var a = closeAvg(); if (!a || !cfg.closeOn || cfg.raceOn === false) return '';
    var cm = cfg.closeMin === undefined ? 1 : +cfg.closeMin, wait = cm > 0 && !closeTimeOk();
    return '⚡ ' + (short ? '' : '접전 ') + closeSecNow() + '초' + (short ? '' : '<small> · ' + (+cfg.closePct || 21) + '%' + (wait ? ' · ' + cm + ':00부터' : '') + '</small>');
  }
  function clPop(anchor) {
    var p = $('vl_clpop'), a = closeAvg(), pc = +cfg.closePct || 21;
    p.innerHTML = '<b>⚡ 접전 기준</b><div class="cp-s">' + (a ? '이 레이스 평균 랩 ' + a.toFixed(1) + '초 × %' : '평균 랩을 기다리는 중') + '</div>' +
      '<div class="cp-st"><button data-cl="-1">−</button><b>' + pc + '%</b><button data-cl="1">+</button><span class="cp-v">→ ' + (a ? closeSecNow() + '초' : '-') + '</span></div>' +
      '<div class="cp-m">경과 시간 <span class="cp-mc"><button data-clm="-1">−</button><b>' + (cfg.closeMin === undefined ? 1 : +cfg.closeMin) + '</b>분<button data-clm="1">+</button></span> 지나면 접전 표시 <small>(0 = 처음부터)</small></div>' +
      '<div class="cp-s">모든 트랙에 같은 % · 시간 · Behind가 이 초 이내면 접전(네온)</div><div class="cp-b"><button data-cl="def">기본 21% · 1분으로</button><button data-cl="x">닫기</button></div>';
    p.style.display = 'block';
    if (anchor) { var r = anchor.getBoundingClientRect(), z = parseFloat(root.style.zoom) || 1, rr = root.getBoundingClientRect(); p.style.left = Math.max(6, Math.min((r.left - rr.left) / z, root.clientWidth - 320)) + 'px'; p.style.top = ((r.bottom - rr.top) / z + 6) + 'px'; }
  }
  root.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-clp]'), b = e.target.closest && e.target.closest('#vl_clpop [data-cl]'), bm = e.target.closest && e.target.closest('#vl_clpop [data-clm]');
    if (bm) { e.stopPropagation(); cfg.closeMin = Math.max(0, Math.min(10, (cfg.closeMin === undefined ? 1 : +cfg.closeMin) + (+bm.getAttribute('data-clm')))); save(); clPop(null); renderRaceBoard(true); return; }
    if (t) { e.stopPropagation(); if ($('vl_clpop').style.display === 'block') $('vl_clpop').style.display = 'none'; else clPop(t); return; }
    if (b) {
      var v = b.getAttribute('data-cl');
      if (v === 'x') { $('vl_clpop').style.display = 'none'; return; }
      cfg.closePct = v === 'def' ? 21 : Math.max(5, Math.min(50, (+cfg.closePct || 21) + (+v))); if (v === 'def') cfg.closeMin = 1;
      $('vl_clpct').value = cfg.closePct; save(); clAt = 0; clPop(null); renderRaceBoard(true);
    }
  });
  /* position changes of this race: "랩 12 · 김레이서 3 → 2등 (퐝노 추월)", newest first (wide screens, not practice) */
  var ov = { sid: '', pos: {}, list: [] }, ovFit = 0;
  function ovUpdate(rows, prc) {
    var el = $('vl_ovt'); if (!el) return;
    var sc = SC(), sid = sc ? sessId(sc) : '';
    if (sid !== ov.sid) ov = { sid: sid, pos: {}, list: [] };
    if (!prc && rows.length > 1) {
      var now = {}, nm = {}, laps = {}, car = {}; rows.forEach(function (r) { if (+r.p > 0) { now[r.key] = +r.p; nm[r.key] = r.nm; laps[r.key] = +r.l || 0; car[r.key] = r.car; } });
      rows.forEach(function (r) {
        var k = r.key, o = ov.pos[k], n = now[k]; if (!(o > 0) || !(n > 0) || n >= o || !(laps[k] > 1)) return;   /* first lap: everyone is still sorting out */
        var by = rows.filter(function (x) { var po = ov.pos[x.key], pn = now[x.key]; return x.key !== k && po > 0 && pn > 0 && po < o && pn > n; }).map(function (x) { return { nm: x.nm, car: x.car }; });
        if (!by.length) return;
        ov.list.unshift({ L: laps[k], t: Date.now(), txt: nm[k], car: car[k], from: o, to: n, by: by, mine: !!r.mine });
      });
      if (ov.list.length > 30) ov.list.length = 30;
      ov.pos = now;
    }
    var show = root.classList.contains('vl-lx') && !prc && cfg.raceOn !== false && cfg.ovtOn !== false && rows.length > 1;
    /* top bar, between the class/round block and the clocks: the 3 latest, fixed height (nothing below moves) */
    var cw = el.clientWidth, noNm = cw > 0 && cw < 190, wide = cw >= 420;
    /* v3.2.73: as many as fit in the top bar's height, up to 5 (no row is cut) — the list never makes the bar taller */
    var nF = Math.max(1, Math.min(5, ovFit || 3));
    var h = show ? '<div class="ov-in"><div class="ov-h">🔀 추월 · 최근 ' + nF + '개 · 위가 최신</div>' + (ov.list.length ? '<div class="ov-g">' + ov.list.slice(0, nF).map(function (x, i) {
      var byT = x.by.map(function (b) { return pName(b.nm); }).join(', ');
      return '<div class="ov-r' + (i === 0 && Date.now() - x.t < 8000 ? ' new' : '') + (x.mine ? ' mine' : '') + '" title="랩 ' + x.L + ' · ' + esc(pName(x.txt)) + ' ' + x.from + ' → ' + x.to + '등 · ' + esc(byT) + ' 추월"><span class="ov-l">L' + x.L + '</span><span class="ov-c">' + cnH(x.car) + '</span>' + (noNm ? '' : '<b class="ov-n">' + esc(pName(x.txt)) + '</b>') + '<span class="ov-p">' + x.from + '→<em>' + x.to + '</em></span><span class="ov-a">↙</span><span class="ov-b">' +
        x.by.slice(0, wide ? 3 : 2).map(function (b) { return cnH(b.car, true) + (wide ? '<span class="ov-bn">' + esc(pName(b.nm)) + '</span>' : ''); }).join('') + (x.by.length > (wide ? 3 : 2) ? '<span class="ov-bn">+' + (x.by.length - (wide ? 3 : 2)) + '</span>' : '') + '</span></div>';
    }).join('') + '</div>' : '<div class="ov-e">아직 추월 없음</div>') + '</div>' : '';
    if (el.innerHTML !== h) el.innerHTML = h; el.style.display = show ? 'flex' : 'none';
    if (show) {   /* how many rows fit: (box height − title) ÷ row height */
      var bh = el.clientHeight, th = (el.querySelector('.ov-h') || {}).offsetHeight || 18, c0 = el.querySelector('.ov-g>.ov-r>*'), rh = (c0 ? c0.offsetHeight : 22) + 3, nf = Math.max(1, Math.min(5, Math.floor((bh - 4 - th) / rh)));
      if (bh > 0 && nf !== ovFit) { ovFit = nf; if (ov.list.length) return ovUpdate(rows, prc); }
    }
    var hd = $('vl_hdr'); if (hd) hd.classList.toggle('vl-hov', show);
    ovPlace();
  }
  /* the overtake list sits under the big card (driver picked) or beside the rank graph (no driver) — never above the board, so nothing below it jumps */
  function ovPlace() {
    var el = $('vl_ovt'), rb = $('vl_rb'), hd = $('vl_hdr'); if (!el || !rb) return;
    if (root.classList.contains('vl-lx') && hd && hd.firstElementChild) { if (el.parentNode !== hd || el.previousElementSibling !== hd.firstElementChild) hd.insertBefore(el, hd.firstElementChild.nextSibling); }
    else { if (el.parentNode !== rb) rb.insertBefore(el, $('vl_mstrip')); el.style.display = 'none'; if (hd) hd.classList.remove('vl-hov'); }
  }
  /* ===== v3.2.63 대회 중 시각 기능 (PC · 아이패드): 트랙 지도 · 레이스 흐름 · 순위 이동 · 🔥 · FASTEST LAP · FINAL LAP · 시상대 · 배틀 게이지 ===== */
  var mapBig = false, fxMv = { sid: '', pos: {}, mark: {} }, fxFl = { sid: '', best: Infinity, show: null }, fxPd = { sid: '', t0: 0, data: null, until: 0 };
  function trkKey() { return ((location.hostname || '').split('.')[0] || '').toLowerCase(); }
  function mapCw() { return ((cfg.mapDir || {})[trkKey()] || 'cw') !== 'ccw'; }
  /* a point on the rounded-rectangle track, f = 0..1 from the start line (bottom middle), clockwise on the screen */
  function mapPath(x0, y0, w, h, r) {
    var cx = x0 + w / 2, P = Math.PI, segs = [['L', cx, y0 + h, x0 + r, y0 + h], ['A', x0 + r, y0 + h - r, P / 2, P], ['L', x0, y0 + h - r, x0, y0 + r], ['A', x0 + r, y0 + r, P, 1.5 * P],
      ['L', x0 + r, y0, x0 + w - r, y0], ['A', x0 + w - r, y0 + r, 1.5 * P, 2 * P], ['L', x0 + w, y0 + r, x0 + w, y0 + h - r], ['A', x0 + w - r, y0 + h - r, 0, P / 2], ['L', x0 + w - r, y0 + h, cx, y0 + h]];
    var L = segs.map(function (s) { return s[0] === 'L' ? Math.hypot(s[3] - s[1], s[4] - s[2]) : r * (s[4] - s[3]); }), T = L.reduce(function (a, b) { return a + b; }, 0);
    return function (f) {
      var d = (((f % 1) + 1) % 1) * T;
      for (var i = 0; i < segs.length; i++) {
        var s = segs[i], l = L[i]; if (d <= l || i === segs.length - 1) {
          var u = l ? Math.min(1, d / l) : 0;
          if (s[0] === 'L') return [s[1] + (s[3] - s[1]) * u, s[2] + (s[4] - s[2]) * u, Math.atan2(s[4] - s[2], s[3] - s[1])];
          var t = s[3] + (s[4] - s[3]) * u; return [s[1] + r * Math.cos(t), s[2] + r * Math.sin(t), t + P / 2];
        }
        d -= l;
      }
      return [cx, y0 + h, P];
    };
  }
  /* where every car is: the share of its average lap since it last crossed the line (put right again at every crossing) */
  function mapCars() {
    var sc = SC(), prc = isPractice(sc), now = Date.now(), all = sc ? list(sc.driverData || {}).filter(function (d) { return nameOf(d); }) : [];
    all.sort(function (a, b) { return (+a.position || 999) - (+b.position || 999); });
    var fin = rs && sc && rs.id === sessId(sc) ? rs.fin || {} : {}, me = myName() ? pKey(myName()) : '';
    var cars = all.map(function (d, i) {
      var k = keyOf(d), av = avgOf(d) || secs(d.lapTime) || secs(d.avgLap), lc = lastCross[k], L = +d.laps || 0, f = 0, stale = !lc || !(av > 1);
      if (!stale) { f = (now - lc) / 1000 / av; if (f > 1.15) { stale = true; f = 0.985; } else f = Math.min(f, 0.985); }
      return { k: k, n: nameOf(d), car: d.carNum || String(d.position || ''), p: +d.position || i + 1, L: L, f: f, av: av, stale: stale, fin: !!fin[k], me: !!me && pKey(nameOf(d)) === me, lead: i === 0 && !prc, blue: false };
    });
    if (!prc && cfg.mapBlue !== false) {   /* 🔵 a car about to be lapped: right behind it on the track (within the 접전 seconds) is a car with more laps */
      var lim = closeSecNow();
      cars.forEach(function (a) {
        if (a.stale || a.fin) return;
        a.blue = cars.some(function (b) { if (b === a || b.stale || b.fin) return false; var df = ((a.f - b.f) % 1 + 1) % 1; return df * b.av <= lim + 1e-6 && (b.L + b.f) - (a.L + a.f) > 0.5; });
      });
    }
    return { cars: cars, prc: prc };
  }
  function mapSvg(W, H, big, hover) {
    var M = mapCars(), cars = M.cars, cw = mapCw(), m = big ? 64 : 34, w = W - 2 * m, h = H - 2 * m - (big ? 10 : 8); if (!(w > 40 && h > 30)) return '';
    var r = Math.min(w, h) * 0.22, at = mapPath(m, m, w, h, r), sw = big ? 50 : 30;
    var P = function (f) { var p = at(f); return cw ? p : [W - p[0], p[1], Math.PI - p[2]]; };
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" style="display:block;max-width:100%">';
    s += '<rect x="' + m + '" y="' + m + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="none" stroke="#2b3654" stroke-width="' + sw + '"/>';
    s += '<rect x="' + m + '" y="' + m + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="none" stroke="#3a4766" stroke-width="1.5" stroke-dasharray="7 9"/>';
    var nA = big ? 14 : 12, k = big ? 10 : 7;   /* › arrows on the track: the way the cars go */
    for (var i = 0; i < nA; i++) { var q = P((i + 0.5) / nA), d = q[2] * 180 / Math.PI; s += '<path d="M' + (q[0] - k / 2).toFixed(1) + ' ' + (q[1] - k).toFixed(1) + ' L' + (q[0] + k / 2).toFixed(1) + ' ' + q[1].toFixed(1) + ' L' + (q[0] - k / 2).toFixed(1) + ' ' + (q[1] + k).toFixed(1) + '" transform="rotate(' + d.toFixed(1) + ' ' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + ')" fill="none" stroke="#7f8db3" stroke-width="' + (big ? 3 : 2.4) + '" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>'; }
    var st = P(0), cs = big ? 8 : 6; for (var y = 0; y < Math.floor(sw / cs); y++) for (var x = 0; x < 2; x++) s += '<rect x="' + (st[0] - cs + x * cs).toFixed(1) + '" y="' + (st[1] - sw / 2 + y * cs).toFixed(1) + '" width="' + cs + '" height="' + cs + '" fill="' + ((x + y) % 2 ? '#111' : '#fff') + '"/>';
    s += '<text x="' + st[0].toFixed(1) + '" y="' + (st[1] + sw / 2 + (big ? 24 : 16)).toFixed(1) + '" font-size="' + (big ? 19 : 13) + '" font-weight="900" fill="#ff7a1a" text-anchor="middle" data-mdir="1" style="cursor:pointer">' + (cw ? '◀◀ START' : 'START ▶▶') + '</text>';
    var ord = cars.slice().sort(function (a, b) { return (a.me ? 2 : a.lead ? 1 : 0) - (b.me ? 2 : b.lead ? 1 : 0); }), labs = [], put = [];   /* mine and the leader on top */
    ord.forEach(function (c) {
      var p = P(c.f), x = p[0].toFixed(1), y = p[1].toFixed(1), rr = big ? (c.me ? 22 : 18) : (c.me ? 14 : 11), col = c.me ? '#ff7a1a' : c.lead ? '#ffd54a' : '#e8ecf4';
      s += '<g data-mn="' + esc(c.n) + '" style="cursor:pointer' + (c.stale || c.fin ? ';opacity:.45' : '') + '"><title>' + esc(pName(c.n)) + ' · P' + c.p + ' · ' + c.L + '랩 — 누르면 이 선수로' + (c.me ? ' (다시 누르면 해제)' : '') + '</title>';
      if (c.me) s += '<circle cx="' + x + '" cy="' + y + '" r="' + (rr + 9) + '" fill="#ff7a1a" opacity=".22"/>';
      if (c.blue) s += '<circle cx="' + x + '" cy="' + y + '" r="' + (rr + 6) + '" fill="none" stroke="#2f8cff" stroke-width="' + (big ? 4 : 3) + '" stroke-dasharray="6 4"/>';
      s += '<circle cx="' + x + '" cy="' + y + '" r="' + rr + '" fill="' + col + '" stroke="#0b0f1a" stroke-width="2.5"/><text x="' + x + '" y="' + (p[1] + (big ? 7 : 5)).toFixed(1) + '" font-size="' + (big ? 19 : 13) + '" font-weight="800" text-anchor="middle" fill="#000">' + esc(String(c.car).slice(0, 3)) + '</text>';
      if (big) labs.push({ c: c, x: p[0], y: p[1] + (p[1] < H / 2 ? -(rr + 12) : rr + 22) });
      s += '</g>';
    });
    /* names (big map): mine, the leader, then the rest — a name that would sit on another is left out */
    labs.reverse().forEach(function (l) {
      var c = l.c, wd = Math.min(140, 9 * pName(c.n).length + 16); if (put.some(function (q) { return Math.abs(q.x - l.x) < (q.w + wd) / 2 && Math.abs(q.y - l.y) < 17; })) return; put.push({ x: l.x, y: l.y, w: wd });
      s += '<text x="' + l.x.toFixed(1) + '" y="' + l.y.toFixed(1) + '" font-size="15" text-anchor="middle" font-weight="' + (c.me || c.lead ? 800 : 500) + '" fill="' + (c.me ? '#ff9a4a' : c.lead ? '#ffd54a' : '#c9d1e0') + '" style="pointer-events:none">' + esc(pName(c.n)) + (c.blue ? ' 🔵' : '') + '</text>';
    });
    return s + '</svg>';
  }
  function mapSide() {   /* beside the map (driver picked): the car ahead · me · the car behind, and a car about to be lapped right in front */
    var M = mapCars(), c = M.cars, i = -1; c.forEach(function (x, j) { if (x.me) i = j; }); if (i < 0) return '';
    var me = c[i], A = c[i - 1], B = c[i + 1], pct = function (o) { var d = Math.abs((o.L + o.f) - (me.L + me.f)); return d >= 1 ? '+' + Math.floor(d) + 'L' : '약 ' + (d * (me.av || 0)).toFixed(1) + '초'; };
    if (M.prc) {   /* v3.2.69 practice: no order to keep — the cars just ahead / behind me on the track */
      var tg = function (o, fw) { return ((fw ? o.f - me.f : me.f - o.f) % 1 + 1) % 1; }, on = c.filter(function (o) { return o !== me && !o.stale; });
      A = on.slice().sort(function (x, y) { return tg(x, 1) - tg(y, 1); })[0]; B = on.slice().sort(function (x, y) { return tg(x, 0) - tg(y, 0); })[0]; if (B === A && on.length < 2) B = null;
      pct = function (o) { return '트랙 약 ' + (tg(o, o === A) * (me.av || 0)).toFixed(1) + '초'; };
    }
    var bm = M.prc ? null : c.filter(function (x) { return x.blue && !x.me && ((x.f - me.f) % 1 + 1) % 1 * me.av <= closeSecNow() + 1e-6 && (me.L + me.f) - (x.L + x.f) > 0.5; })[0];
    return (A ? '<div>▲ ' + cnH(A.car) + ' <b>' + esc(pName(A.n)) + '</b> <span style="color:#9aa4b8">' + pct(A) + ' 앞</span></div>' : '<div style="color:#9aa4b8">▲ 앞차 없음</div>') +
      '<div style="color:#ff9a4a;font-weight:800">● ' + esc(pName(me.n)) + ' P' + me.p + '</div>' +
      (B ? '<div>▼ ' + cnH(B.car) + ' <b>' + esc(pName(B.n)) + '</b> <span style="color:#9aa4b8">' + pct(B) + ' 뒤</span></div>' : '') +
      (bm ? '<div style="color:#7fb6ff;font-weight:700">🔵 앞에 백마커 ' + cnH(bm.car) + esc(pName(bm.n)) + '</div>' : '');
  }
  /* every 0.25 s: the cars move */
  function mapTick() {
    if (!root.classList.contains('vl-lx') || cfg.tab !== 'board' || panel.style.display === 'none') return;
    [].forEach.call(root.querySelectorAll('[data-map]'), function (el) {
      if (!el.offsetParent) return;
      var big = el.getAttribute('data-map') === 'b', W = Math.max(200, el.clientWidth), H = big ? Math.max(260, el.clientHeight) : Math.round(W * 0.62);
      el.innerHTML = mapSvg(W, H, big);
    });
    var sd = $('vl_mside'); if (sd && sd.offsetParent) sd.innerHTML = mapSide();
    var ml = $('vl_mrank'); if (ml && ml.offsetParent) ml.innerHTML = mapRank();
  }
  function mapRank() {   /* big map, no driver picked: a small standing list */
    var M = mapCars();
    return '<table class="vl-mrk">' + M.cars.map(function (c) { return '<tr data-mn="' + esc(c.n) + '"><td><b>' + c.p + '</b></td><td>' + cnH(c.car) + '</td><td style="' + (c.lead ? 'color:#ffd54a;font-weight:800' : '') + '">' + esc(pName(c.n)) + (c.blue ? ' 🔵' : '') + '</td><td>' + c.L + '랩</td></tr>'; }).join('') + '</table>';
  }
  setInterval(function () { try { mapTick(); } catch (e) {} }, 250);
  function mapBigSet(on) {
    mapBig = !!on; var b = $('vl_mapb'); if (b) b.classList.toggle('on', mapBig);
    var bd = $('vl_body'); if (bd) bd.scrollTop = 0;   /* v3.2.64: opened while scrolled down → the map was off screen until a scroll */
    if (mapBig && cfg.tab !== 'board') { var t = root.querySelector('#vl_head [data-tab="board"]'); if (t) t.click(); }
    lxSig = ''; try { renderRaceBoard(true); } catch (e) {}
  }
  function mapBigBox(mine) {
    var mb = $('vl_mbig'); if (!mb) { mb = document.createElement('div'); mb.id = 'vl_mbig'; $('vl_lxL').insertBefore(mb, $('vl_lxL').firstChild); }
    var on = mapBig && cfg.mapOn !== false && root.classList.contains('vl-lx'); $('vl_rb').classList.toggle('vl-mapbig', on);
    if (!on) { if (mb.innerHTML) mb.innerHTML = ''; mb.removeAttribute('data-sig'); return; }   /* v3.2.66: the cached size stayed after closing → the 2nd open drew nothing */
    /* v3.2.64: the big-screen zoom (root.style.zoom) and the panel's scroll are taken out — the map fits the window */
    var z = parseFloat(root.style.zoom) || 1, bd = $('vl_body'), top0 = ($('vl_lxL').getBoundingClientRect().top || 140) + (bd ? bd.scrollTop * z : 0);
    var H = Math.max(320, Math.floor(((W.innerHeight || 800) - top0) / z) - 18), sig = [!!mine, H, mapCw()].join();
    if (mb.getAttribute('data-sig') === sig) return; mb.setAttribute('data-sig', sig);
    var hd = '<h5>🗺 트랙 지도<small>크게 · T · Esc · 🗺 버튼으로 닫기' + (isPractice(SC()) ? '' : ' · 🔵 = 바로 뒤 ' + closeSecNow() + '초(접전) 안에 랩이 더 많은 차') + '</small><span class="vl-mdir" data-mdir="1">방향 <b>' + (mapCw() ? '↻ 시계' : '↺ 반시계') + '</b></span></h5>';
    mb.style.height = H + 'px';
    mb.innerHTML = mine ? '<div class="vl-lxc vl-mbc">' + hd + '<div class="vl-mbw" data-map="b"></div></div>'
      : '<div class="vl-mbg"><div class="vl-lxc vl-mbc">' + hd + '<div class="vl-mbw" data-map="b"></div></div><div class="vl-lxc vl-mbr"><h5>순위<small>이름 · 점을 누르면 그 선수로</small></h5><div id="vl_mrank"></div></div></div>';
    mapTick();
  }
  /* 📉 레이스 흐름: each lap, how far behind the leader (whoever completed that lap first) */
  function flowSvg(rows, mine, W, H) {
    var hOf = function (k) { return (lapHist[k] || []).filter(function (e) { return e.l > 0 && e.e > 0; }); }, lead = {}, maxL = 0;
    rows.forEach(function (r) { hOf(r.key).forEach(function (e) { if (!(lead[e.l] <= e.e)) lead[e.l] = e.e; if (e.l > maxL) maxL = e.l; }); });
    if (maxL < 2) return '<div style="color:#9aa4b8;padding:16px 4px">2랩부터 그려요</div>';
    var pick = rows.slice(0, 6); if (mine) { var i = rows.indexOf(mine); pick = rows.slice(Math.max(0, i - 2), i + 3); if (rows[0] && pick.indexOf(rows[0]) < 0) pick.unshift(rows[0]); }
    var ser = pick.map(function (r, j) { return { r: r, pts: hOf(r.key).map(function (e) { return [e.l, Math.max(0, e.e - lead[e.l])]; }) }; });
    var mx = 4; ser.forEach(function (s) { s.pts.forEach(function (p) { if (p[1] > mx) mx = p[1]; }); }); mx = Math.min(Math.ceil(mx / 2) * 2, 40);
    var x0 = 40, x1 = W - 92, y0 = 12, y1 = H - 22, X = function (l) { return x0 + (x1 - x0) * (l - 1) / Math.max(1, maxL - 1); }, Y = function (g) { return y0 + (y1 - y0) * Math.min(g, mx) / mx; };
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto;display:block">';
    for (var g = 0; g <= mx; g += Math.max(2, Math.round(mx / 4 / 2) * 2)) s += '<line x1="' + x0 + '" x2="' + x1 + '" y1="' + Y(g).toFixed(1) + '" y2="' + Y(g).toFixed(1) + '" stroke="#1f2840"/><text x="' + (x0 - 4) + '" y="' + (Y(g) + 4).toFixed(1) + '" font-size="11" fill="#8a93a8" text-anchor="end">' + (g ? '+' + g + '초' : '1등') + '</text>';
    var used = [];
    ser.forEach(function (sr, j) {
      if (!sr.pts.length) return;
      var r = sr.r, col = r.mine ? '#ff7a1a' : r === rows[0] ? '#ffd54a' : PCOL[(j + 1) % PCOL.length], ly = Y(sr.pts[sr.pts.length - 1][1]) + 4;
      while (used.some(function (u) { return Math.abs(u - ly) < 13; })) ly += 13; used.push(ly);
      s += '<polyline points="' + sr.pts.map(function (p) { return X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1); }).join(' ') + '" fill="none" stroke="' + col + '" stroke-width="' + (r.mine ? 4 : 2) + '"' + (r.mine || r === rows[0] ? '' : ' opacity=".8"') + '/>';
      s += '<text x="' + (x1 + 6) + '" y="' + ly.toFixed(1) + '" font-size="12" font-weight="700" fill="' + col + '">' + esc(pName(r.nm)).slice(0, 10) + '</text>';
    });
    for (var l = 1; l <= maxL; l += Math.max(1, Math.ceil(maxL / 8))) s += '<text x="' + X(l).toFixed(1) + '" y="' + (H - 6) + '" font-size="11" fill="#8a93a8" text-anchor="middle">' + l + '</text>';
    return s + '</svg>';
  }
  /* board extras: ▲▼ after a position change (3 s) · 🔥 3 laps in a row faster */
  function fxRows(rowsData, prc) {
    var sc = SC(), sid = sc ? sessId(sc) : '', now = Date.now(), lx = root.classList.contains('vl-lx');
    if (fxMv.sid !== sid) fxMv = { sid: sid, pos: {}, mark: {} };
    rowsData.forEach(function (r) {
      r.mv = 0; r.fire = 0; if (!lx || prc) return;
      var o = fxMv.pos[r.key], n = +r.p; if (o > 0 && n > 0 && o !== n && +r.l > 1) fxMv.mark[r.key] = { d: o - n, t: now };
      if (n > 0) fxMv.pos[r.key] = n;
      var m = fxMv.mark[r.key]; if (cfg.fxMove !== false && m && now - m.t < 3000) r.mv = m.d;
      if (cfg.fxFire !== false) { var h = (lapHist[r.key] || []).filter(function (e) { return e.t > 0; }), c = 0; for (var i = h.length - 1; i > 0 && h[i].t < h[i - 1].t - 0.0005; i--) c++; if (c >= 3) r.fire = c; }
    });
  }
  function fxNm(r) { return (r.fire ? ' <span class="vl-fire" title="' + r.fire + '랩 연속 빨라짐">🔥<small>' + r.fire + '랩</small></span>' : '') + (r.mv ? ' <b class="vl-mv ' + (r.mv > 0 ? 'up' : 'dn') + '">' + (r.mv > 0 ? '▲' : '▼') + Math.abs(r.mv) + '</b>' : ''); }
  /* the board rows glide to their new place (0.6 s) instead of jumping */
  function fxFlipBefore() { var m = {}; if (cfg.fxMove === false || !root.classList.contains('vl-lx')) return m; [].forEach.call($('vl_rbb').querySelectorAll('tr[data-n]'), function (tr) { m[tr.getAttribute('data-n')] = tr.getBoundingClientRect().top; }); return m; }
  function fxFlipAfter(m) {
    if (!m || !Object.keys(m).length) return;
    [].forEach.call($('vl_rbb').querySelectorAll('tr[data-n]'), function (tr) {
      var o = m[tr.getAttribute('data-n')]; if (o === undefined) return; var d = o - tr.getBoundingClientRect().top; if (Math.abs(d) < 4) return;
      tr.style.transition = 'none'; tr.style.transform = 'translateY(' + d + 'px)'; tr.style.position = 'relative'; tr.style.zIndex = d > 0 ? '2' : '1';
      requestAnimationFrame(function () { requestAnimationFrame(function () { tr.style.transition = 'transform .6s ease'; tr.style.transform = ''; setTimeout(function () { tr.style.zIndex = ''; tr.style.position = ''; tr.style.transition = ''; }, 650); }); });
    });
  }
  /* top bar: 💜 FASTEST LAP (2 s) · 🏁 FINAL LAP · 🏆 podium */
  function fxHdr(all, prc) {
    var hd = $('vl_hdr'), lx = root.classList.contains('vl-lx'), sc = SC(), sid = sc ? sessId(sc) : '', now = Date.now(); if (!hd) return;
    var fl = $('vl_fl'), fn = $('vl_finl');
    if (!fl) { fl = document.createElement('div'); fl.id = 'vl_fl'; hd.appendChild(fl); fn = document.createElement('div'); fn.id = 'vl_finl'; fn.innerHTML = '<span>🏁 FINAL LAP</span>'; hd.appendChild(fn); }
    if (fxFl.sid !== sid) fxFl = { sid: sid, best: Infinity, show: null };
    var bi = -1, bv = Infinity; all.forEach(function (d, i) { var v = siteFast(d); if (v > 0 && v < bv) { bv = v; bi = i; } });
    if (bi >= 0 && bv < fxFl.best - 0.0005) {
      var d0 = all[bi], ok = !prc && isFinite(fxFl.best) && (+d0.laps || 0) >= 3;
      if (ok) fxFl.show = { t: now, h: '💜 FASTEST LAP · ' + cnH(d0.carNum) + esc(pName(nameOf(d0))) + ' · ' + fmtS(bv) + '<small>세션 최고 · 이전 ' + fmtS(fxFl.best) + '</small>' };
      fxFl.best = bv;
    }
    var flOn = lx && cfg.fxFast !== false && fxFl.show && !fxFl.show.x && now - fxFl.show.t < Math.max(1, Math.min(15, +cfg.fxFastSec || 5)) * 1000;   /* v3.2.65: seconds from the settings · a tap closes it */
    if (flOn && fl.innerHTML !== fxFl.show.h) fl.innerHTML = fxFl.show.h; fl.style.display = flOn ? 'flex' : 'none';
    /* 🏁 FINAL LAP: the time left is shorter than the leader's average lap, until the leader takes the flag — over the overtake list */
    var L0 = all[0], k0 = L0 ? keyOf(L0) : '', rem = remSecs(), av0 = L0 ? avgOf(L0) || secs(L0.avgLap) : 0;
    var fOn = lx && cfg.fxFinal !== false && !prc && L0 && rs.id === sid && rs.clk && +L0.laps > 0 && !(rs.fin || {})[k0] && av0 > 0 && rem === rem && rem < av0;
    if (fOn) { var ov = $('vl_ovt'), hr = hd.getBoundingClientRect(); if (ov && ov.offsetParent && ov.parentNode === hd) { var o = ov.getBoundingClientRect(); fn.style.left = (o.left - hr.left) + 'px'; fn.style.width = o.width + 'px'; fn.style.right = ''; } else { fn.style.left = '38%'; fn.style.width = '24%'; } }
    fn.style.display = fOn ? 'flex' : 'none';
    fxPod(all, prc, sid, now);
  }
  function fxPod(all, prc, sid, now) {
    if (fxPd.sid !== sid) fxPd = { sid: sid, t0: 0, data: null, until: 0 };
    var lx = root.classList.contains('vl-lx'), b = $('vl_podb'), L0 = all[0];
    if (lx && !prc && cfg.fxPod !== false && L0 && rs.id === sid && rs.fin && rs.fin[keyOf(L0)] && !fxPd.data) {
      if (!fxPd.t0) fxPd.t0 = now;
      var run = all.filter(function (d) { return +d.laps > 0; }), allIn = run.every(function (d) { return rs.fin[keyOf(d)]; }), av = avgOf(L0) || 30;
      if (allIn || now - fxPd.t0 > av * 1500) { fxPd.data = podData(all); fxPd.until = now + 8000; podShow(); }
    }
    if (b) b.style.display = lx && fxPd.data ? '' : 'none';
    var pv = $('vl_pod'); if (pv && pv.style.display !== 'none' && fxPd.until && now > fxPd.until) pv.style.display = 'none';
  }
  function podData(all) {
    var sc = SC(), cls = pageText('#class .value') || (sc && sc.raceData && sc.raceData.className) || '', rd = [pageText('#round .value') && 'Round ' + pageText('#round .value'), pageText('#race .value') && 'Race ' + pageText('#race .value')].filter(Boolean).join(' · ');
    var top = all.slice(0, 3).map(function (d) { return { n: nameOf(d), car: d.carNum, lt: (d.laps || 0) + '/' + short(d.elapsedTime) }; });
    var bf = null; all.forEach(function (d) { var v = siteFast(d); if (v > 0 && (!bf || v < bf.v)) { var h = (lapHist[keyOf(d)] || []).filter(function (e) { return Math.abs(e.t - v) < 0.0005; })[0]; bf = { v: v, n: nameOf(d), l: h ? h.l : 0 }; } });
    var oc = {}; (ov.sid === fxPd.sid ? ov.list : []).forEach(function (x) { oc[x.txt] = (oc[x.txt] || 0) + x.by.length; });
    var om = null; Object.keys(oc).forEach(function (n) { if (!om || oc[n] > om.c) om = { n: n, c: oc[n] }; });
    var cs = null; all.forEach(function (d) { var b = siteFast(d), ts = (lapHist[keyOf(d)] || []).map(function (e) { return e.t; }).filter(function (t) { return t > 0 && (!(b > 0) || t <= b + 5); }); if (ts.length < 3) return; var m = ts.reduce(function (a, c) { return a + c; }, 0) / ts.length, sd = Math.sqrt(ts.reduce(function (a, c) { return a + (c - m) * (c - m); }, 0) / ts.length); if (!cs || sd < cs.sd) cs = { n: nameOf(d), sd: sd }; });
    var me = null, mn = myName(); if (mn) all.forEach(function (d) { if (pKey(nameOf(d)) === pKey(mn)) { var h = (lapHist[keyOf(d)] || []).filter(function (e) { return e.p > 0; }); me = { n: nameOf(d), from: h.length ? h[0].p : 0, to: +d.position || 0, best: siteFast(d) }; } });
    return { t: '🏁 ' + [cls, rd].filter(Boolean).join(' · ') + ' 결과', top: top, bf: bf, om: om, cs: cs, me: me };
  }
  function podShow() {
    var D = fxPd.data; if (!D) return; var pv = $('vl_pod'); if (!pv) { pv = document.createElement('div'); pv.id = 'vl_pod'; root.appendChild(pv); }
    var col = ['vl-pd2', 'vl-pd1', 'vl-pd3'], ord = [1, 0, 2];
    var cell = function (ic, t, v, s, me) { return '<div class="vl-pdk' + (me ? ' me' : '') + '"><div>' + ic + ' ' + t + '</div><b>' + v + '</b><small>' + s + '</small></div>'; };
    pv.innerHTML = '<div class="vl-pdb"><div class="vl-pdt"><b>' + esc(D.t) + '</b><span>누르면 닫기 ✕</span></div><div class="vl-pds">' + ord.map(function (i) { var x = D.top[i]; if (!x) return '<div></div>'; return '<div class="vl-pdc">' + (i === 0 ? '<div style="font-size:24px">👑</div>' : '') + '<div class="nm">' + cnH(x.car) + esc(pName(x.n)) + '</div><div class="lt">' + esc(x.lt) + '</div><div class="st ' + col[ord.indexOf(i)] + '">' + (i + 1) + '</div></div>'; }).join('') + '</div>' +
      '<div class="vl-pdg">' + cell('💜', '가장 빠른 랩', D.bf ? '<span style="color:#d27cff">' + fmtS(D.bf.v) + '</span>' : '-', D.bf ? esc(pName(D.bf.n)) + (D.bf.l ? ' · ' + D.bf.l + '랩' : '') : '') +
      cell('🔀', '가장 많이 추월', D.om ? D.om.c + '번' : '-', D.om ? esc(pName(D.om.n)) : '추월 기록 없음') + cell('🎯', '가장 고른 랩', D.cs ? '편차 ' + D.cs.sd.toFixed(2) + '초' : '-', D.cs ? esc(pName(D.cs.n)) : '') +
      (D.me ? cell('🏎', esc(pName(D.me.n)), (D.me.from ? D.me.from + '등 → ' : '') + '<span style="color:#ffd54a">' + D.me.to + '등</span>', D.me.best > 0 ? '베스트 ' + fmtS(D.me.best) : '', true) : '') + '</div></div>';
    pv.style.display = 'flex';
  }
  function renderLx(rows, prc) {
    teamStrip(); lxFoot(); try { ovUpdate(rows, prc); } catch (e) {}
    var ct = prc ? '' : clChipTxt(false), cb = $('vl_clchip');
    if (cb.innerHTML !== ct) cb.innerHTML = ct; cb.style.display = ct ? 'inline-block' : 'none';
    if ($('vl_clnow')) $('vl_clnow').textContent = closeAvg() ? closeSecNow() + '초' : '자동'; try { piRender(rows); } catch (e) {}
    if (cfg.tab === 'my' && Date.now() - (renderLx.myAt || 0) > 5000) { renderLx.myAt = Date.now(); try { renderMy(); } catch (e) {} }
    var rb = $('vl_rb'), mine = rows.filter(function (r) { return r.mine; })[0];
    rb.classList.toggle('vl-lxsel', !!mine); rb.classList.toggle('vl-nosel', !mine);
    var pit = root.classList.contains('vl-pit');
    if (!root.classList.contains('vl-lx') && !pit) { if ($('vl_lxg').innerHTML) $('vl_lxg').innerHTML = ''; if ($('vl_lxl').innerHTML) $('vl_lxl').innerHTML = ''; lxSig = ''; return; }
    var D = prc ? 0 : raceDur(), hOf = function (k) { return lapHist[k] || []; };
    var sig = JSON.stringify([+cfg.projMin || 5, pit, mine && mine.key, rows.map(function (r) { var h = hOf(r.key); return [r.key, h.length, h.length ? h[h.length - 1].p : 0]; }), D, prc, cfg.lapDev, cfg.lapBest, cfg.lapNear, cfg.lapFar, cfg.pitPv, runNote.until > Date.now() ? runNote.txt : '', $('vl_qual').innerHTML ? 1 : 0, !!mainLive, rows.map(function (r) { return r.bhd; }), cfg.lxG2, cfg.mapOn, cfg.fxFlow, mapBig]);
    try { mapBigBox(mine); } catch (e) {}
    if (sig === lxSig) return; lxSig = sig;
    var mb = ''; if (!mine && mainLive) try { mb = lxMainBox(rows); } catch (e) {}
    if ($('vl_lxm').innerHTML !== mb) $('vl_lxm').innerHTML = mb;
    rb.classList.toggle('vl-hasq', !!(mb || $('vl_qual').innerHTML));
    var lg = function (ser) { return '<div class="vl-lxlg">' + ser.map(function (s) { return '<span><i style="background:' + s.color + (s.dash ? ';height:0;border-top:2px dashed ' + s.color + ';background:none' : '') + '"></i>' + esc(s.name) + '</span>'; }).join('') + '</div>'; };
    var card = function (t, sm, body) { return '<div class="vl-lxc"><h5>' + t + '<small>' + sm + '</small></h5>' + body + '</div>'; };
    var lapPts = function (k) { return hOf(k).filter(function (e) { return e.t > 0; }).map(function (e) { return { x: e.l, y: e.t }; }); };
    var posPts = function (k) { return hOf(k).filter(function (e) { return e.p > 0; }).map(function (e) { return { x: e.l, y: e.p }; }); };
    var g = '';
    if (pit) {} else if (mine) {
      var i = rows.indexOf(mine), A = rows[i - 1], B = rows[i + 1], s1 = [];
      if (A) s1.push({ name: '앞차 ' + A.nm, color: '#8fa0c0', dash: 1, dot: false, pts: lapPts(A.key) });
      if (B) s1.push({ name: '뒤차 ' + B.nm, color: '#c9a0ff', dash: 1, dot: false, pts: lapPts(B.key) });
      s1.push({ name: pName(mine.nm), color: '#ff7a1a', v: true, pts: lapPts(mine.key) });
      var s2 = rows.map(function (r) { return { name: r.nm, color: r === mine ? '#ff7a1a' : '#5b6680', v: r === mine, dot: r === mine, pts: posPts(r.key) }; });
      var toL = function (k) { return hOf(k).filter(function (e) { return e.t > 0; }).map(function (e) { return { n: e.l, v: e.t }; }); }, ml = toL(mine.key); ml.best = mine.bn > 0 ? mine.bn : NaN;
      var oth = []; if (!prc) { if (A) oth.push({ color: '#8fa0c0', list: toL(A.key) }); if (B) oth.push({ color: '#c9a0ff', list: toL(B.key) }); }
      var bl = lapBest(ml), key = '<div class="vl-lxlg"><span><i style="height:0;border-top:2px dashed #d27cff;background:none"></i>베스트 ' + (bl > 0 ? fmtS(bl) : '-') + '</span>' + (oth.length ? (A ? '<span><i style="height:0;border-top:2px dashed #8fa0c0;background:none"></i>앞차</span>' : '') + (B ? '<span><i style="height:0;border-top:2px dashed #c9a0ff;background:none"></i>뒤차</span>' : '') : '') + '<span>▼ 베스트 +5초 넘는 랩</span></div>';
      /* v3.2.63: the second card = [📊 순위 | 📉 흐름 | 🗺 지도] chips (the chosen one is kept) */
      var g2s = [['pos', '📊 순위']].concat(cfg.fxFlow !== false ? [['flow', '📉 흐름']] : []).concat(cfg.mapOn !== false ? [['map', '🗺 지도']] : []), g2 = cfg.lxG2 || 'map';
      if (!g2s.some(function (x) { return x[0] === g2; })) g2 = 'pos';
      var g2b = g2 === 'map' ? '<div class="vl-mrow"><div data-map="s"></div><div id="vl_mside"></div></div>' : g2 === 'flow' ? flowSvg(rows, mine, 380, 190) : lapChart(s2, 'pos', 380, 190);
      var pmap = prc && cfg.mapOn !== false;   /* v3.2.69: practice + a driver picked → the map beside the lap graph (it was left out) */
      g = card('📈 랩 그래프', '위 = 베스트 · 아래로 갈수록 느림', key + lapGapSvg(ml, oth, prc && !pmap ? 760 : 380, prc && !pmap ? 220 : 190)) +
          (prc ? (pmap ? card('🗺 트랙 지도', '위치는 추정 · 점을 누르면 그 선수 · T = 크게', '<div class="vl-mrow"><div data-map="s"></div><div id="vl_mside"></div></div>') : '') : '<div class="vl-lxc">' + (g2s.length > 1 ? '<div class="vl-g2c">' + g2s.map(function (x) { return '<button data-g2="' + x[0] + '" class="' + (x[0] === g2 ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '<small style="color:#8a93a8;align-self:center">' + (g2 === 'map' ? '점 누르면 선수 · T = 크게' : g2 === 'flow' ? '1등과의 차이 · 위 = 1등' : '위 = 1등 · 랩마다') + '</small></div>' : '<h5>📊 순위 그래프<small>위 = 1등 · 랩마다</small></h5>') + g2b + '</div>');   /* practice: no rank graph */
    } else if (rows.length && !prc) {
      var s3 = rows.map(function (r, k) { return { name: r.nm, color: PCOL[k % PCOL.length], dot: false, pts: posPts(r.key) }; });
      g = card('📊 순위 그래프', '위 = 1등 · 랩마다 · 이름을 누르면 그 선수 화면', lg(s3) + lapChart(s3, 'pos', 560, 330)) +
        (cfg.mapOn !== false ? card('🗺 트랙 지도', '노랑 = 1등 · 위치는 추정 · 점을 누르면 그 선수 · T = 크게', '<div data-map="s"></div>') : '') +
        (cfg.fxFlow !== false ? card('📉 레이스 흐름', '1등과의 차이 · 위 = 1등 · 상위 6명', flowSvg(rows, null, 560, 330)) : '');
    } else if (rows.length && prc && !mine && cfg.mapOn !== false) g = card('🗺 트랙 지도', '위치는 추정 · 점을 누르면 그 선수 · T = 크게', '<div data-map="s"></div>');
    $('vl_lxg').innerHTML = g; ovPlace(); $('vl_lxg').classList.toggle('vl-g3', !mine && !prc && (cfg.mapOn !== false || cfg.fxFlow !== false)); try { mapTick(); } catch (e) {}
    if (mine) {
      var lst = hOf(mine.key).filter(function (e) { return e.t > 0; }).map(function (e) { return { n: e.l, v: e.t, p: e.p, e: e.e }; });
      lst.best = mine.bn > 0 ? mine.bn : NaN;
      if (!(lst.best > 0)) for (var q = lst.length - 1, hh = hOf(mine.key); q >= 0; q--) if (hh[q] && hh[q].b > 0) { lst.best = hh[q].b; break; }
      var tbl = lst.length ? lapSum(lst, prc ? { live: true } : null) + liveLapTbl(lst, !prc, prc ? (+cfg.projMin || 5) * 60 : D, prc) : '<div style="color:#999;padding:10px 2px">라인을 지나면 랩이 쌓여요</div>';
      if (pit) {
        /* this run (practice): when it started, a note when the same driver starts a new run; table or lap graph like 연습 기록 */
        var h0 = hOf(mine.key)[0], st = h0 && h0.w > 0 && h0.e > 0 ? h0.w - h0.e * 1000 : 0;
        if (prc && runMem.key === mine.key && runMem.st && st && Math.abs(st - runMem.st) > 60000 && runMem.n) runNote = { until: Date.now() + 90000, txt: '🔄 새 런 — 표 · 그래프 새로 (지난 런 ' + runHM(runMem.st) + ' · ' + runMem.n + '랩' + (runMem.b > 0 ? ' · 베스트 ' + fmtS(runMem.b) : '') + ' ▸)' };
        if (runMem.key !== mine.key) runNote = { until: 0, txt: '' };
        runMem = { key: mine.key, st: st, n: lst.length, b: lapBest(lst) };
        var sub = prc && st ? '이번 런 · ' + runHM(st) + ' 시작' + (lst.length ? ' · ' + lst[0].n + '~' + lst[lst.length - 1].n + '랩' : '') : '최신 랩 위', gv = cfg.pitPv === 'svg';
        var body = (runNote.until > Date.now() ? '<div class="pi-new" data-goprac="1">' + esc(runNote.txt) + '</div>' : '') +
          '<div class="px-seg"><button data-lpv="tbl" class="' + (gv ? '' : 'on') + '">📋 랩 표</button><button data-lpv="svg" class="' + (gv ? 'on' : '') + '">📈 랩타임 그래프</button></div>' +
          (gv ? (lst.length ? lapGapSvg(lst, [], 360, 220) + lapKey('', true) : '<div style="color:#999;padding:10px 2px">라인을 지나면 랩이 쌓여요</div>') : tbl);
        $('vl_lxl').innerHTML = card('📋 랩 타임', sub, body);
      } else $('vl_lxl').innerHTML = card('📋 랩 타임', '최신 랩 위', tbl);
      lxlFit();
    } else $('vl_lxl').innerHTML = '';
  }
  var runMem = {}, runNote = { until: 0, txt: '' };
  function runHM(ms) { var d = new Date(ms); return d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2); }
  $('vl_lxl').addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-lpv]'), g = e.target.closest && e.target.closest('[data-goprac]');
    if (b) { cfg.pitPv = b.getAttribute('data-lpv'); save(); lxSig = ''; renderRaceBoard(true); }
    else if (g) { runNote.until = 0; var t = root.querySelector('#vl_pitbar [data-tab="prac"]'); if (t) t.click(); }
  });
  document.addEventListener('keydown', function (e) {
    if (!root.classList.contains('vl-lx') || e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target, tag = t && t.tagName; if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
    var k = e.key, tab = function (n) { var b = root.querySelector('#vl_head [data-tab="' + n + '"]') || root.querySelector('[data-tab="' + n + '"]'); if (b) b.click(); };
    if ((k === 'ArrowUp' || k === 'ArrowDown' || k === 'ArrowLeft' || k === 'ArrowRight') && cfg.tab === 'prac' && !root.classList.contains('vl-pit') && lastPrac && cfg.pxTab !== 'tire') {
      var up = k === 'ArrowUp' || k === 'ArrowLeft', sel = k === 'ArrowUp' || k === 'ArrowDown' ? '#vl_pres .px-sta tr[data-psid]' : '#vl_pres .px-day[data-pday]', L = [].slice.call(root.querySelectorAll(sel)); if (!L.length) return;
      var on = L.filter(function (x) { return x.classList.contains('on'); })[0], i = L.indexOf(on), j = i < 0 ? 0 : Math.max(0, Math.min(L.length - 1, i + (up ? -1 : 1)));
      if (k === 'ArrowLeft' || k === 'ArrowRight') j = i < 0 ? 0 : Math.max(0, Math.min(L.length - 1, i + (k === 'ArrowLeft' ? -1 : 1)));
      if (j !== i) { e.preventDefault(); L[j].click(); var n2 = root.querySelector(sel + '.on'); if (n2 && n2.scrollIntoView) try { n2.scrollIntoView({ block: 'nearest' }); } catch (x) {} } else e.preventDefault();
      return;
    }
    if (k === '1') tab('board'); else if (k === '2') tab('res'); else if (k === '3') tab('prac'); else if (k === '4') tab('tire');
    else if (k === 'f' || k === 'F') { var f = $('vl_fs'); if (f) f.click(); }
    else if (k === '+' || k === '=') zoomSet((+cfg.zoom || 100) + 10); else if (k === '-' || k === '_') zoomSet((+cfg.zoom || 100) - 10);
    else if (k === 's' || k === 'S') { var d = root.querySelector(root.classList.contains('vl-nav1') || root.classList.contains('vl-nav0') ? '#vl_navdrv' : '#vl_sdrv[data-dpk], [data-dpk]'); if (d) d.click(); }
    else if (k === 'm' || k === 'M') navCycle();
    else if ((k === 't' || k === 'T') && cfg.mapOn !== false) mapBigSet(!mapBig);
    else if (k === 'Escape') {
      var pop = [$('vl_clpop'), $('vl_dpk')].filter(function (p) { return p && p.style.display === 'block'; })[0];
      if ($('vl_pod') && $('vl_pod').style.display === 'flex') $('vl_pod').style.display = 'none'; else if (pop) pop.style.display = 'none'; else if (mapBig) mapBigSet(false); else if (myName()) setPerson('');
      else return;
    } else return;
    e.preventDefault();
  });
  /* 대회: after a heat the board, predictions, lap table and graphs stay until the next heat's clock starts (or someone crosses) */
  var hold = { shown: '', skip: '' };
  function holdNow(sc) {
    if (!(root.classList.contains('vl-lx') || root.classList.contains('vl-pit')) || !sc || isPractice(sc)) return false;
    var sid = sessId(sc), all = list(sc.driverData || {}), laps = all.some(function (d) { return (+d.laps || 0) > 0; });
    if (laps) { hold.shown = sid; return false; }
    if (!hold.shown || sid === hold.shown || hold.skip === sid) return false;
    if (rs.id === sid && rs.clk) { hold.shown = sid; return false; }
    return true;
  }
  function holdBar(sc) {
    var b = $('vl_hold'); if (!b) { b = document.createElement('div'); b.id = 'vl_hold'; $('vl_rb').insertBefore(b, $('vl_rb').firstChild); }
    var nx = [pageText('#class .value'), pageText('#round .value'), pageText('#race .value')].filter(Boolean).join(' · ');
    var h = '<span>⏸ 지난 세션 결과를 보여 주는 중</span><small>다음: ' + esc(nx || '대기') + ' — 시계가 돌면 바뀜</small><button data-holdx="1">다음 세션 보기</button>';
    if (b.innerHTML !== h) b.innerHTML = h; b.style.display = 'flex';
  }
  var prHold = null;
  function renderRaceBoard(force) {
    if (cfg.tab !== 'board' && !force) return;
    var scH = SC();
    if (holdNow(scH)) { holdBar(scH); return; }
    if ($('vl_hold')) $('vl_hold').style.display = 'none';
    renderGraphs(force);
    var sc = SC(), dd = sc && sc.driverData, now = Date.now();
    var all = dd ? list(dd).filter(function (d) { return nameOf(d); }) : [];
    all.sort(function (a, b) { return (+a.position || 999) - (+b.position || 999); });
    var bests = all.map(siteFast);
    var raceBest = Math.min.apply(null, bests.filter(function (x) { return x > 0; }).concat([Infinity]));
    var prc = isPractice(sc), raceT = raceClock(all);
    var fin = cfg.raceOn !== false && cfg.finOn !== false && !prc && rs && rs.id === sessId(sc) ? rs.fin : {};
    var leadL = all.length ? (+all[0].laps || 0) : 0, closeOk = !prc && leadL > 0 && closeTimeOk();
    var remOk = !prc && qualRound(sc) > 0 && !mainNow(sc);   /* 롤링 타임: qualifiers only — never in a main or practice */
    var cols = COLS().filter(function (c) { return !(prc && c.k === 'bhd') && (c.k !== 'rem' || remOk); });   /* open practice: no Behind at all */
    var rowsData = all.map(function (d, i) {
      var key = keyOf(d), prev = all[i - 1], best = bests[i], lapS = secs(d.lapTime);
      var bhd = '-', bhdN = NaN;
      if (prev && +d.laps > 0) {
        var gi = gapInfo(d, prev, raceT);   /* brought up to date whenever any car crosses */
        var dL = (+prev.laps || 0) - (+d.laps || 0);   /* fewer laps than the car ahead: show the lap-count difference, same as the LAPS column (17 − 15 = +2L) */
        if (dL > 0) { bhd = '+' + dL + 'L'; bhdN = dL * 1e5 + (gi && gi.time > 0 ? gi.time : 0); }
        else if (gi && gi.laps > 0) { bhd = '+' + gi.laps + 'L'; bhdN = gi.laps * 1e5 + (gi.time > 0 ? gi.time : 0); }
        else if (gi && gi.time >= 0) { bhd = gi.time.toFixed(3); bhdN = gi.time; }
      }
      var m = match(d), av = avgOf(d), bs = bhdSt[key], bm = cfg.paceColor !== false && cfg.trendSrc === 'best';
      var bd = cfg.raceOn !== false && cfg.bhdColor !== false && bs && bhd.charAt(0) !== '+' && bhd !== '-' && bs.dl === bs.dl && Math.abs(bs.dl) >= 0.0005 ? bs.dl : NaN;
      return {
        key: key, p: d.position || '', nm: nameOf(d), car: d.carNum || '', l: d.laps || '0', el: short(d.elapsedTime), bhd: bhd, bhdN: bhdN, pace: (function () { var pq = prc ? null : projLT(d); return pq ? pq.s : prc ? (d.pace || '-') : '-'; })(), avg: av > 0 ? fmtS(av) : '-',
        bhdD: bd, bhdCls: bd < 0 ? 'pu' : (bd > 0 ? 'pd' : ''),
        lastD: cfg.paceColor !== false && cfg.trendSrc === 'avg' && lapS > 0 && av > 0 ? Math.round((lapS - av) * 1000) / 1000 : NaN,
        /* "베스트 랩 차이": this lap against the driver's best (site F:), coloured like the session lap lists */
        lastBD: bm && lapS > 0 && best > 0 ? Math.round((lapS - best) * 1000) / 1000 : NaN, lastBC: bm && lapS > 0 && best > 0 ? lapCol(lapS, best, lapCols()) : '',
        paceCls: cfg.paceColor !== false && cfg.trendSrc !== 'avg' ? trendCls(paceSt[key]) : '',
        avgCls: '',
        last: short(d.lapTime), fast: fmtS(best), t3: d.top3Consecutive && d.top3Consecutive !== '0' ? d.top3Consecutive : '-',
        lastCls: lapS > 0 && Math.abs(lapS - raceBest) < 0.0005 ? 'rf' : (lapS > 0 && Math.abs(lapS - best) < 0.0005 ? 'pb' : '') ||
          /* "평균 랩" colour source: last lap against the driver's average */
          (cfg.paceColor !== false && cfg.trendSrc === 'avg' && lapS > 0 && av > 0 && Math.abs(lapS - av) >= 0.0005 ? (lapS < av ? 'pu' : 'pd') : ''),
        fastCls: best > 0 && Math.abs(best - raceBest) < 0.0005 ? 'rf' : '',
        pj: prc ? '' : ((projLT(d) || {}).s || ''), mine: !!m, isNew: now - (lastCross[key] || 0) < 2500, ls: lapS > 0 ? lapS : 0, bn: best > 0 ? best : 0, alias: m && m.alias ? m.alias : '',
        fin: fin[key] || 0, tc: cfg.teamOn && teams().length >= 2 ? ((teamOfName(nameOf(d)) || {}).color || '#444') : '', close: false, closeTo: !!(cfg.raceOn !== false && cfg.closeOn && closeOk && bhd.charAt(0) !== '+' && bhdN >= 0 && bhdN <= closeSecNow() + 0.0005)
      };
    });
    /* a close gap colours both cars: the chaser and the car right ahead */
    rowsData.forEach(function (r, i) { if (r.closeTo && r.fin && rowsData[i - 1] && rowsData[i - 1].fin) r.closeTo = false; });   /* both finished: no battle any more */
    rowsData.forEach(function (r, i) { if (r.closeTo) { r.close = true; if (rowsData[i - 1]) rowsData[i - 1].close = true; } });
    var bE = 0; try { bE = mainBumpE(); } catch (e) {}
    rowsData.forEach(function (r, i) { r.bmp = bE > 0 && i < bE; r.bline = bE > 0 && i === bE - 1; });   /* 🏆 lower main: places that move up */
    var closeCol = /^#[0-9a-f]{6}$/i.test(cfg.closeColor) ? cfg.closeColor : '#ff2bd6';
    var hdr = { cls: pageText('#class .value') || (sc && sc.raceData && sc.raceData.className) || 'LIVE',
      rnd: [pageText('#round .value') && 'Round ' + pageText('#round .value'), pageText('#race .value') && 'Race ' + pageText('#race .value')].filter(Boolean).join(' · '),
      rem: pageText('#time_remaining .value'), ela: pageText('#time_elapsed .value'),
      color: (sc && sc.raceData && sc.raceData.raceClassColor) || '#01B2F0' };
    var rowsX = rowsData, mr = rowsData.filter(function (r) { return r.mine; })[0], meP = myName();
    if (!prc || !meP) prHold = null;
    else if (mr && +mr.l > 0) prHold = { k: pKey(meP), row: Object.assign({}, mr), hist: (lapHist[mr.key] || []).slice() };
    else if (prHold && prHold.k === pKey(meP)) {   /* left the course / new run not crossed yet: last run's card */
      lapHist['~held'] = prHold.hist;
      rowsX = rowsData.filter(function (r) { return r !== mr; }).concat([Object.assign({}, prHold.row, { key: '~held', mine: true, held: true, isNew: false })]);
    }
    try { fxRows(rowsData, prc); } catch (e) {}
    renderBig(rowsX, closeCol);
    try { renderLx(rowsX, prc); } catch (e) {}
    try { fxHdr(all, prc); } catch (e) {}
    rowsData = sortRows(rowsData);   /* Behind was computed in position order above; only the display order changes */
    var sig = JSON.stringify([rowsData, hdr, cols.map(function (c) { return c.k; }), cfg.sortK, cfg.sortD, closeCol, cfg.trendSrc, cfg.paceColor, cfg.graphSel, cfg.lapLive, cfg.lapPass, cfg.raceOn, cfg.finOn, cfg.bigView, prc, cfg.lapDev, cfg.lapNear, cfg.lapFar, cfg.lapBest]);
    if (sig === lastSig && !force) return;
    lastSig = sig;
    var hb = $('vl_hdr'), col = /^#?[0-9a-f]{6}$/i.test(hdr.color.replace('#', '')) ? (hdr.color[0] === '#' ? hdr.color : '#' + hdr.color) : '#01B2F0';
    var rgb = parseInt(col.slice(1), 16), lum = ((rgb >> 16) * 299 + ((rgb >> 8) & 255) * 587 + (rgb & 255) * 114) / 1000;
    hb.style.background = col; hb.style.color = lum > 140 ? '#000' : '#fff';
    $('vl_cls').textContent = hdr.cls;
    var evN = (sc && sc.raceData && sc.raceData.eventName) || '', dur0 = raceDur();
    $('vl_rnd').textContent = [hdr.rnd, root.classList.contains('vl-lx') ? evN : '', dur0 ? '대회 시간 ' + fmtClock(dur0) : ''].filter(Boolean).join(' · ');
    hb.style.setProperty('--cc', col); hdrPlace();
    $('vl_rem').textContent = hdr.rem || '0:00';
    var remV = remSecs(); $('vl_rem').parentNode.style.display = !prc && remV > 0 ? '' : 'none';   /* 남은 시간: live races only (not practice, not a finished / old heat) */
    var cbOn = cfg.raceOn !== false && !!cfg.closeOn && !prc;
    $('vl_lgcl').style.display = cbOn ? '' : 'none'; $('vl_rb').classList.toggle('vl-cbon', cbOn);
    $('vl_lgfin').style.display = rowsData.some(function (r) { return r.fin; }) ? '' : 'none'; $('vl_lgpc').style.display = cfg.paceColor !== false ? '' : 'none'; $('vl_lgpc').innerHTML = cfg.trendSrc === 'best' ? (function () { var C = lapCols(); return 'Last Lap 베스트와 차이 <b style="color:' + C.B + '">베스트</b>/<b style="color:' + C.N + '">' + C.dev + '초 이하</b>/<b style="color:' + C.F + '">그 이상</b>'; })() : cfg.trendSrc === 'avg' ? 'Last Lap 평균보다 <b class="pu">빠름</b>/<b class="pd">느림</b>' : 'Pace <b class="pu">빨라짐</b>/<b class="pd">느려짐</b>'; $('vl_lgbd').style.display = cfg.raceOn !== false && cfg.bhdColor !== false ? '' : 'none'; $('vl_lgclc').style.setProperty('--cc', closeCol);
    $('vl_clk').textContent = hdr.ela || '';
    $('vl_elab').style.display = hdr.ela ? '' : 'none';
    /* wide screens: LAPS · 통과 시각 · 진행 중 in their own columns (with a short note in the head) */
    var LXS = root.classList.contains('vl-lx'), lxPs = LXS && cfg.raceOn !== false && cfg.lapPass !== false && !prc, lxLv = LXS && cfg.raceOn !== false && cfg.lapLive !== false && !prc;
    $('vl_rbh').innerHTML = '<tr>' + cols.map(function (c) {
      if (c.k === 'sel') return '<th class="c-sel" title="체크한 선수를 아래 그래프에 표시">📈</th>';
      var on = (cfg.sortK || 'p') === c.k;
      return '<th class="c-' + c.k + (on ? ' sorted' : '') + '" data-k="' + c.k + '" title="눌러서 정렬"><span class="lg">' + c.lg + '</span><span class="sm">' + c.sm + '</span>' + (on ? '<span class="ar">' + ((cfg.sortD || 1) > 0 ? '▲' : '▼') + '</span>' : '') + '</th>' +
        (c.k === 'l' && lxPs ? '<th class="c-lps">통과 시각<small>그 랩을 지난 경과</small></th>' : '') + (c.k === 'l' && lxLv ? '<th class="c-llv">진행 중<small>이번 랩 흐른 시간</small></th>' : '');
    }).join('') + '</tr>';
    if (!rowsData.length) { $('vl_rbb').innerHTML = '<tr><td class="empty" colspan="' + (cols.length + 2) + '">코스에 나온 선수가 없습니다.<br>주행이 시작되면 자동으로 표시됩니다.</td></tr>'; renderQual(); fitWidths(); return; }
    var fxM = fxFlipBefore();
    $('vl_rbb').innerHTML = rowsData.map(function (r, ri) {
      var cs = '';   /* close battles: no row colour any more (it clashed with the lap-update colours) → neon arrow in the P cell */
      var prv = rowsData[ri - 1], chase = r.closeTo && prv && +prv.p === +r.p - 1;
      return '<tr class="' + (r.mine ? 'vl-mine ' : '') + (r.isNew ? 'vl-new ' : '') + (r.close ? 'vl-close ' : '') + (r.bline ? 'vl-bline' : '') + '" data-n="' + esc(r.nm) + '">' + cols.map(function (c) {
        if (c.k === 'sel') { var gi = cfg.graphSel.indexOf(r.nm); return '<td class="c-sel"' + cs + '><input type="checkbox" data-g="' + esc(r.nm) + '"' + (gi >= 0 ? ' checked' : '') + ' title="그래프에 표시">' + (gi >= 0 ? '<i style="background:' + PCOL[gi % PCOL.length] + '"></i>' : '') + '</td>'; }
        if (c.k === 'p') return '<td class="c-p">' + esc(r.p) + (!prc ? cnH(r.car) : '') + (chase ? '<span class="vl-cbl" style="--cc:' + closeCol + '" title="접전: 앞 선수와 ' + esc(r.bhd) + '초"></span>' : '') + '</td>';
        if (c.k === 'pace') return '<td class="c-pace ' + r.paceCls + '"' + cs + '>' + esc(r.pace) + '</td>';
        if (c.k === 'avg') return '<td class="c-avg ' + r.avgCls + '"' + cs + '>' + esc(r.avg) + '</td>';
        var dtx = r.bhdD === r.bhdD ? '<small class="' + r.bhdCls + '">(' + (r.bhdD > 0 ? '+' : '−') + Math.abs(r.bhdD).toFixed(3) + ')</small>' : '';
        if (c.k === 'bhd' && r.closeTo) return '<td class="c-bhd"' + cs + '><b style="color:' + closeCol + '">' + esc(r.bhd) + '</b>' + dtx + '</td>';
        if (c.k === 'nm') return '<td class="c-nm" title="' + (voiceOK() ? '눌러서 음성 안내 켜기/끄기' : '누르면 이 선수로 · 다시 누르면 해제') + '"' + cs + '>' + (r.tc ? '<i class="tmd tmdb" style="background:' + esc(r.tc) + '" title="팀 — 눌러서 바꾸기"></i>' : '') + (r.bmp ? '<span class="vl-bmp" title="위 메인으로 범프 업">⬆</span>' : '') + (r.mine ? '<span class="vo">' + MK() + '</span>' : '') + nmH(r.nm) + (r.car && prc ? '<small>#' + esc(r.car) + '</small>' : '') + fxNm(r) + '</td>';
        if (c.k === 'last' && r.lastBC) return '<td class="c-last"' + cs + '><b style="color:' + r.lastBC + '">' + esc(r.last) + '</b><small style="color:' + r.lastBC + '">(' + (r.lastBD < 0.0005 ? '베스트' : '+' + r.lastBD.toFixed(3)) + ')</small>' +
          (r.lastD === r.lastD ? '<small class="' + (r.lastD < 0 ? 'pu' : (r.lastD > 0 ? 'pd' : '')) + '">(평균 ' + (r.lastD > 0 ? '+' : (r.lastD < 0 ? '−' : '±')) + Math.abs(r.lastD).toFixed(3) + ')</small>' : '') + '</td>';
        if (c.k === 'last') return '<td class="c-last ' + r.lastCls + '"' + cs + '>' + esc(r.last) + (r.lastD === r.lastD ? '<small class="' + (r.lastD < 0 ? 'pu' : (r.lastD > 0 ? 'pd' : '')) + '">(' + (r.lastD > 0 ? '+' : (r.lastD < 0 ? '−' : '±')) + Math.abs(r.lastD).toFixed(3) + ')</small>' : '') + '</td>';
        if (c.k === 'fast') return '<td class="c-fast ' + r.fastCls + '"' + cs + '>' + esc(r.fast) + '</td>';
        /* LAPS: laps completed (same number as 통과, 0 before the first crossing) + time since the line (live, see updLive) */
        /* LAPS = laps completed · race time that lap was completed at (not in open practice, hidden when narrow) · time on the lap in progress (live) */
        if (c.k === 'l' && LXS) return '<td class="c-l"' + cs + '><span class="ln">' + (+r.l || 0) + '랩</span></td>' +
          (lxPs ? '<td class="c-lps"' + cs + '>' + (+r.l > 0 ? esc(r.el) : '-') + '</td>' : '') + (lxLv ? '<td class="c-llv"' + cs + '>' + liveSpan(r.key, 'span') + '</td>' : '');
        if (c.k === 'l') return '<td class="c-l"' + cs + '><span class="ln">' + (+r.l || 0) + '랩</span>' +
          (cfg.raceOn !== false && cfg.lapPass !== false && !prc ? '<span class="ps">' + (+r.l > 0 ? esc(r.el) : '-') + '</span>' : '') +
          (cfg.raceOn !== false && cfg.lapLive !== false && !prc ? liveSpan(r.key, 'span') : '') + '</td>';
        if (c.k === 'bhd') return '<td class="c-bhd' + (r.bhd.charAt(0) === '+' ? ' lapgap' : ' ' + r.bhdCls) + '"' + cs + '>' + esc(r.bhd) + dtx + '</td>';
        if (c.k === 'rem') return '<td class="c-rem"' + cs + '>' + remCellH(r.key) + '</td>';
        return '<td class="c-' + c.k + '"' + cs + '>' + esc(r[c.k]) + '</td>';
      }).join('') + '</tr>';
    }).join('');
    try { fxFlipAfter(fxM); } catch (e) {}
    updLive();
    renderQual();
    renderTeam();
    fitWidths();
  }
  /* wide panel: the header bar and the colour keys follow the width of the table they belong to (narrow: tables fill the screen anyway) */
  /* big screens (PC, iPad): a table much narrower than the panel is scaled up (CSS zoom, at most 1.5×) to fill ~95 % of the width,
     the rest of the width goes between the columns. The 🔍 setting multiplies on top. Narrow screens: untouched */
  var fitS = {};
  function autoFit(el, tbls, key, stretch) {
    if (!el) return 1;
    var on = panel.classList.contains('wide') && cfg.autoFit !== false;
    if (!on) { el.style.zoom = ''; tbls.forEach(function (t) { t.style.width = ''; }); fitS[key] = 1; return 1; }
    var z0 = fitS[key] || 1;
    el.style.zoom = ''; tbls.forEach(function (t) { t.style.width = ''; });
    var avail = el.clientWidth, nat = 0;
    tbls.forEach(function (t) { nat = Math.max(nat, t.offsetWidth); });
    if (!avail || !nat) { if (z0 > 1.001) el.style.zoom = String(z0); return z0; }   /* tab hidden: keep what we had */
    var s = Math.max(1, Math.min(1.5, avail * 0.95 / nat));
    if (Math.abs(s - z0) / z0 < 0.04) s = z0;   /* small content changes (a longer name, a new time) must not make the board twitch */
    fitS[key] = s; if (s > 1.001) el.style.zoom = String(s);
    if (stretch) { var tw = Math.floor(avail / s) - 4; tbls.forEach(function (t) { if (tw > t.offsetWidth) t.style.width = tw + 'px'; }); }
    return s;
  }
  /* wide panel: the header bar, the colour keys and the open qualifier box follow the width of the board table (narrow: tables fill the screen anyway) */
  function fitWidths() {
    if (root.classList.contains('vl-lx')) {
      $('vl_rb').style.zoom = ''; fitS.rb = 1;
      var h0 = $('vl_hdr'); h0.style.width = ''; h0.style.flexWrap = ''; h0.style.boxSizing = '';
      var ms0 = $('vl_mstrip'); if (ms0) ms0.style.width = '';
      var l0 = root.querySelector('#vl_rb .lgd'); if (l0) l0.style.maxWidth = '';
      var qb0 = root.querySelector('#vl_qual .vl-qbox'); if (qb0) qb0.style.width = '';
      [].forEach.call(root.querySelectorAll('#vl_qual .vl-qsc'), function (q) { q.style.setProperty('--qh', 'none'); });
      /* the board needs more room than the left column has (iPad, small PC windows): board on top across, card + graphs below */
      var tb0 = root.querySelector('#vl_rb .tw table'), rb0 = $('vl_rb');
      if (rb0) rb0.classList.remove('vl-lxst');
      if (tb0) tb0.style.width = '';   /* the floating panel stretched the table to its own width — full screen fills by CSS */
      /* long names: the board must not spill over (last column cut off) — narrow the name column by what is missing */
      var tw0 = tb0 && tb0.parentNode, nms = tb0 ? tb0.querySelectorAll('td.c-nm') : [];
      if (tw0 && nms.length) {
        [].forEach.call(nms, function (c) { c.style.maxWidth = ''; });
        var over = tw0.scrollWidth - tw0.clientWidth;
        if (over > 0) { var nw = 0; [].forEach.call(nms, function (c) { nw = Math.max(nw, c.offsetWidth); }); var mw = Math.max(80, nw - over - 4) + 'px'; [].forEach.call(nms, function (c) { c.style.maxWidth = mw; }); }
      }
      /* driver picked: the board column grows (cards narrower, at least 260px) if the board still does not fit */
      if (rb0) {
        rb0.style.gridTemplateColumns = '';
        var ov2 = tw0 ? tw0.scrollWidth - tw0.clientWidth : 0;
        if (ov2 > 0 && rb0.classList.contains('vl-lxsel')) { var lw = tw0.clientWidth + ov2 + 2, cap = rb0.clientWidth - 16 - 260; if (cap > tw0.clientWidth) rb0.style.gridTemplateColumns = Math.min(lw, cap) + 'px minmax(0,1fr)'; }
      }
      return;
    }
    var wide = panel.classList.contains('wide');
    var t = root.querySelector('#vl_rb .tw table'), h = $('vl_hdr'), l = root.querySelector('#vl_rb .lgd');
    if (t && !$('vl_rb').classList.contains('vl-bigon')) autoFit($('vl_rb'), [t], 'rb', true); else { $('vl_rb').style.zoom = ''; fitS.rb = 1; }
    var w = wide && t ? t.offsetWidth : 0;   /* offsetWidth: CSS px, unaffected by the zoom setting */
    if (wide && $('vl_rb').classList.contains('vl-bigon')) {   /* 👤 big view: the header bar (and the 🏆 strip) as wide as the driver cards */
      var L = 1e9, R = 0;
      [].forEach.call(root.querySelectorAll('#vl_big .bcol'), function (c) { var b = c.getBoundingClientRect(); if (b.width) { L = Math.min(L, b.left); R = Math.max(R, b.right); } });
      w = R > L ? Math.round(R - L) : 0;
    }
    var ms = $('vl_mstrip'); if (ms) { ms.style.width = w && $('vl_rb').classList.contains('vl-bigon') ? w + 'px' : ''; ms.style.boxSizing = 'border-box'; }
    if (h) { h.style.width = w ? w + 'px' : ''; h.style.boxSizing = w ? 'border-box' : ''; h.style.flexWrap = w ? 'wrap' : ''; }
    if (l) l.style.maxWidth = w ? w + 'px' : '';
    var r = root.querySelector('#vl_glaps .glrow'), k = root.querySelector('#vl_glaps .glk');
    if (k) { var cw = 0; if (r) [].forEach.call(r.querySelectorAll('.glc'), function (c, i) { cw += c.offsetWidth + (i ? 8 : 0); }); k.style.maxWidth = cw ? cw + 'px' : ''; }   /* colour key as wide as the lap cards */
    var qb = root.querySelector('#vl_qual .vl-qbox');
    if (qb) qb.style.width = w && qb.classList.contains('vl-qo') ? w + 'px' : '';
    [].forEach.call(root.querySelectorAll('#vl_qual .vl-qsc'), function (sc) {
      var tb = sc.querySelector('table'), rows = tb ? tb.rows : [];
      sc.style.setProperty('--qh', wide && rows.length > 11 ? rows[11].offsetTop + 'px' : 'none');   /* header + 10 places */
    });
  }
  /* practice records: the same scale-up for the results area (summary, session list, lap lists) */
  function fitPrac() {
    var el = $('vl_pres'); if (!el) return;
    if (root.classList.contains('vl-lx')) { el.style.zoom = ''; fitS.pres = 1; return; }
    var tb = [].filter.call(el.querySelectorAll('table'), function (t) { return !(t.parentNode.closest && t.parentNode.closest('table')); });
    autoFit(el, tb, 'pres', false);
  }
  /* ---------- 🏆 qualifier standings (race board, qualifier rounds only) ----------
     LiveRC results of today's event on this track (/results/ → "Qualifier Round N Rankings") + the drivers racing now,
     put in with their LiveRC pace (projected laps/time). best: best laps/time of all qualifiers. points: round position 1st 0, 2nd 1 …, lowest total, tie → best laps/time */
  var qd = { key: '', at: 0, busy: false, ok: false, err: '', rounds: {}, html: '' };
  function ltParse(v) { var m = String(v || '').trim().match(/^(\d+)\/(\d[\d:.]*)$/); if (!m) return null; var t = secs(m[2]); return t >= 0 ? { L: +m[1], T: t, s: m[1] + '/' + m[2] } : null; }
  function ltCmp(a, b) { if (!a && !b) return 0; if (!a) return 1; if (!b) return -1; return a.L !== b.L ? b.L - a.L : a.T - b.T; }
  function nmKey(n) { return String(n || '').toLowerCase().replace(/\s+/g, ' ').trim(); }
  function qualRound(sc) {
    var r = (sc && sc.raceData) || {};
    if (!sc || isPractice(sc) || /main|final/i.test((r.parsedHeat || '') + ' ' + (r.roundType || '') + ' ' + (r.race || ''))) return 0;
    /* "2" on some tracks, "Q4" (roundType "q") on others; mains / other round types are not qualifiers */
    var rn = String(r.roundNumber || '').trim(), rt = String(r.roundType || '').trim();
    if (rt && !/^q/i.test(rt)) return 0;
    if (/^[a-z]/i.test(rn) && !/^q/i.test(rn)) return 0;
    var m = rn.match(/(\d+)/), n = m ? +m[1] : 0; return n > 0 ? n : 0;
  }
  function parseRanking(html, cls) {
    var doc = new DOMParser().parseFromString(html, 'text/html'), want = nmKey(cls), out = [];
    var tbl = [].slice.call(doc.querySelectorAll('table')).filter(function (t) { var h = t.querySelector('.class_header'); return h && nmKey(h.textContent) === want; })[0];
    if (!tbl) return out;
    [].forEach.call(tbl.querySelectorAll('.hidden'), function (e) { e.remove(); });   /* sort keys hidden in each cell */
    var heads = [].slice.call(tbl.querySelectorAll('tr')).filter(function (tr) { return /driver/i.test(tr.textContent) && tr.querySelector('th'); })[0];
    if (!heads) return out;
    var hs = [].map.call(heads.children, function (c) { return c.textContent.trim().toLowerCase(); });
    var iN = hs.indexOf('driver'), iLT = hs.indexOf('laps/time'), iT3 = hs.indexOf('top 3 consecutive'), iF = hs.indexOf('fastest lap');
    if (iN < 0 || iLT < 0) return out;
    [].forEach.call(tbl.querySelectorAll('tr'), function (tr) {
      var td = tr.querySelectorAll('td'); if (td.length <= iLT) return;
      var lt = ltParse(td[iLT].textContent), nm = td[iN].textContent.replace(/\s+/g, ' ').trim();
      if (lt && !(lt.L > 0)) lt = null;
      if (nm) out.push({ name: nm, lt: lt, t3: iT3 >= 0 && td[iT3] ? td[iT3].textContent.trim() : '', fast: iF >= 0 && td[iF] ? td[iF].textContent.trim() : '' });
    });
    return out;
  }
  /* LiveRC "Qual Points" page: per round "points : laps/time" for each driver; title "(best 2 of 3)" */
  function parsePoints(html, cls) {
    var doc = new DOMParser().parseFromString(html, 'text/html'), want = nmKey(cls), out = { rounds: {} };
    var tbl = [].slice.call(doc.querySelectorAll('table')).filter(function (t) { var h = t.querySelector('tr'); return h && nmKey(h.textContent).indexOf(want) === 0; })[0];
    if (!tbl) return null;
    var heads = [].slice.call(tbl.querySelectorAll('tr')).filter(function (tr) { return /driver/i.test(tr.textContent) && tr.querySelector('th'); })[0];
    if (!heads) return null;
    var hs = [].map.call(heads.children, function (c) { return c.textContent.trim().toLowerCase(); }), iN = hs.indexOf('driver'), rc = {};
    hs.forEach(function (h, i) { var m = h.match(/^round\s*(\d+)/); if (m) rc[i] = +m[1]; });
    [].forEach.call(tbl.querySelectorAll('tr'), function (tr) {
      var td = tr.querySelectorAll('td'); if (td.length <= iN || iN < 0) return;
      var nm = td[iN].textContent.replace(/\s+/g, ' ').trim(); if (!nm) return;
      Object.keys(rc).forEach(function (i) {
        var m = td[i] && td[i].textContent.replace(/\s+/g, ' ').match(/(-?\d+(?:\.\d+)?)\s*:\s*(\d+\/[\d:.]+)/); if (!m) return;
        var lt = ltParse(m[2]); if (!lt || !(lt.L > 0)) return;   /* "0 : 0/0.000" = round not run yet */
        (out.rounds[rc[i]] || (out.rounds[rc[i]] = [])).push({ name: nm, pts: +m[1], lt: lt });
      });
    });
    return Object.keys(out.rounds).length ? out : null;
  }
  /* points rule: read from the event once round 1 is scored (position → points, which way wins, best N rounds), default 1st 0, 2nd 2, 3rd 3 … lowest wins */
  function ptsRule() {
    var P = qd.points, best = qd.bestN || 0, map = null, low = true, src = 'def';
    if (P) {
      var big = Object.keys(P.rounds).map(function (n) { return P.rounds[n]; }).sort(function (a, b) { return b.length - a.length; })[0];
      if (big && big.length > 1) {
        var srt = big.filter(function (x) { return x.lt; }).sort(function (a, b) { return ltCmp(a.lt, b.lt); });
        map = srt.map(function (x) { return x.pts; }); low = map[0] <= map[map.length - 1]; src = 'event';
      }
    }
    var at = function (i) {
      if (map) { if (i < map.length) return map[i]; var st = map.length > 1 ? map[map.length - 1] - map[map.length - 2] : (low ? 1 : -1); return Math.max(0, map[map.length - 1] + st * (i - map.length + 1)); }
      return i === 0 ? 0 : i + 1;
    };
    return { at: at, low: low, best: best, src: src, txt: [0, 1, 2, 3].map(function (i) { return (i + 1) + '등 ' + at(i); }).join(' · ') + ' …' };
  }
  function qualFetch(cls, round, key) {
    if (qd.busy) return; qd.busy = true;
    fetch('/results/', { credentials: 'same-origin' }).then(function (r) { return r.text(); }).then(function (h) {
      var doc = new DOMParser().parseFromString(h, 'text/html'), links = {}, sheet = false, today = false;
      /* only today's event (the date heading of the newest event) */
      [].forEach.call(doc.querySelectorAll('h1,h2,h3,h4,h5,h6'), function (x) { var t = Date.parse(x.textContent.trim()); if (t > 0 && Math.abs(Date.now() - t) < 2 * 86400e3) today = true; });
      [].forEach.call(doc.querySelectorAll('a[href*="view_round_ranking"]'), function (a) { var m = a.textContent.match(/Qualifier Round\s*(\d+)\s*Rankings/i); if (m) links[+m[1]] = a.getAttribute('href'); });
      [].forEach.call(doc.querySelectorAll('a[href*="view_heat_sheet"]'), function (a) { var m = a.textContent.match(/Qualifier Round\s*(\d+)/i); if (m && +m[1] === round) sheet = a.getAttribute('href') || true; });
      var pl = [].slice.call(doc.querySelectorAll('a[href*="view_points"]')).filter(function (a) { return /qual/i.test(a.textContent); })[0];
      var bm = pl && pl.textContent.match(/(\d+)\s*of\s*(\d+)/i);
      if (!today || !(sheet || links[round])) { qd.ok = false; return null; }
      var ns = Object.keys(links).map(Number).filter(function (n) { return n <= round; }), got = {}, pts = null;
      var jobs = ns.map(function (n) { return fetch(links[n], { credentials: 'same-origin' }).then(function (r) { return r.text(); }).then(function (t) { got[n] = parseRanking(t, cls); }); });
      if (pl) jobs.push(fetch(pl.getAttribute('href'), { credentials: 'same-origin' }).then(function (r) { return r.text(); }).then(function (t) { pts = parsePoints(t, cls); }, function () {}));
      /* this round's heat sheet: drivers of this class in heats not run yet (their round is estimated from the round before) */
      var left = null;
      if (typeof sheet === 'string') jobs.push(fetch(sheet, { credentials: 'same-origin' }).then(function (r) { return r.text(); }).then(function (t) {
        var hs = evParseSheet(new DOMParser().parseFromString(t, 'text/html')).filter(function (x) { return nmKey(x.label).indexOf(nmKey(cls)) === 0; });
        if (hs.length) { left = {}; hs.forEach(function (x) { if (!x.done) x.rows.forEach(function (r) { left[nmKey(r.name)] = 1; }); }); }
      }, function () {}));
      return Promise.all(jobs).then(function () { if (qd.key === key) { qd.rounds = got; qd.points = pts; qd.hasPts = !!pl; qd.bestN = bm ? +bm[1] : 0; qd.ofN = bm ? +bm[2] : 0; qd.left = left; qd.ok = true; } });
    }).then(function () { qd.busy = false; qd.at = Date.now(); qd.err = ''; qd.html = ''; renderQual(); },
      function () { qd.busy = false; qd.at = Date.now(); qd.err = 'LiveRC 결과 페이지를 읽지 못했습니다'; qd.html = ''; renderQual(); });
  }
  /* everyone in the class this qualifier: rounds n → laps/time, live estimate for the round being raced now */
  function qualEntries(sc, R, withLive) {
    var by = {}, get = function (nm) { var k = nmKey(nm); return by[k] || (by[k] = { name: nm, r: {}, live: false, est: {}, voice: false }); };
    for (var n = 1; n <= R; n++) (qd.rounds[n] || []).forEach(function (x) { if (x.lt) get(x.name).r[n] = x.lt; else get(x.name); });
    var running = /running|start/i.test(String(((sc || {}).raceData || {}).raceStatus || '')) || !/complete|finish|stop|ended/i.test(String(((sc || {}).raceData || {}).raceStatus || ''));
    if (sc && sc.driverData) list(sc.driverData).forEach(function (d) {
      var nm = nameOf(d); if (!nm) return;
      var e = get(nm); e.live = true; e.voice = !!match(d); e.name = nm;
      if (!withLive) { if (running) delete e.r[R]; return; }
      var lt = liveLT(d);
      if (lt && (running || !e.r[R])) { e.r[R] = lt; e.est[R] = true; }
    });
    return Object.keys(by).map(function (k) { return by[k]; });
  }
  /* this heat's live estimate for one driver: the projection, else laps/time so far — none after a start-line crossing only (1 lap, 2 s) */
  function liveLT(d) { return projLT(d) || (+d.laps > 0 && secs(d.elapsedTime) / +d.laps >= 3 ? ltParse(d.laps + '/' + short(d.elapsedTime)) : null); }
  /* v3.2.80: drivers whose heat of this round has not run yet → this round = their round before (else the one before that), so an early heat
     is not ranked only against the drivers that have run. Heat sheet when read; otherwise everyone with an earlier round but none in this one. */
  function qualFill(list, R) {
    if (!(R > 1)) return list;
    list.forEach(function (e) {   /* v3.2.83: their best round so far (not just the one before); on track with no estimate yet = the same */
      if (e.r[R]) return;
      if (!e.live && qd.left && !qd.left[nmKey(e.name)]) return;
      var b = bestOf(e, R - 1); if (b.lt) { e.r[R] = b.lt; e.est[R] = true; e.prevEst = b.n; }
    });
    return list;
  }
  /* LiveRC tie-breaker (IFMAR, used for every event): counted scores best first, one by one → counted rounds' laps/time best first */
  function tbKey(e) { return (e.tbP || []).slice().sort(function (x, y) { return x - y; }).join(','); }
  function tieCmp(a, b, low) {
    var pa = a.tbP.slice().sort(function (x, y) { return low ? x - y : y - x; }), pb = b.tbP.slice().sort(function (x, y) { return low ? x - y : y - x; });
    for (var i = 0; i < Math.min(pa.length, pb.length); i++) if (pa[i] !== pb[i]) { return low ? pa[i] - pb[i] : pb[i] - pa[i]; }
    var la = a.tbL.filter(Boolean).sort(ltCmp), lb = b.tbL.filter(Boolean).sort(ltCmp);
    for (var j = 0; j < Math.max(la.length, lb.length); j++) { var c = ltCmp(la[j], lb[j]); if (c) return c; }
    return 0;
  }
  function bestOf(e, R) { var b = null, bn = 0; for (var n = 1; n <= R; n++) if (e.r[n] && ltCmp(e.r[n], b) < 0) { b = e.r[n]; bn = n; } return { lt: b, n: bn }; }
  function qualRank(list, R, mode) {
    list.forEach(function (e) { var b = bestOf(e, R); e.best = b.lt; e.bestN = b.n; e.pts = {}; e.tot = 0; e.wait = !e.r[R]; });
    if (mode === 'points') {
      var PR = ptsRule(), off = {};
      if (qd.points) Object.keys(qd.points.rounds).forEach(function (n) { qd.points.rounds[n].forEach(function (x) { off[n + '|' + nmKey(x.name)] = x.pts; }); });
      for (var n = 1; n <= R; n++) list.filter(function (e) { return e.r[n]; }).sort(function (a, b) { return ltCmp(a.r[n], b.r[n]); }).forEach(function (e, i) {
        var o = off[n + '|' + nmKey(e.name)];
        e.pts[n] = n < R && o !== undefined && !e.est[n] ? o : PR.at(i);   /* finished rounds: the event's own points */
      });
      list.forEach(function (e) {
        var ks = Object.keys(e.pts).map(Number), use = ks.slice();
        if (PR.best > 0 && ks.length > PR.best) use = ks.slice().sort(function (a, b) { return PR.low ? e.pts[a] - e.pts[b] : e.pts[b] - e.pts[a]; }).slice(0, PR.best);
        e.drop = {}; ks.forEach(function (k) { if (use.indexOf(k) < 0) e.drop[k] = 1; });
        e.tot = use.reduce(function (t, k) { return t + e.pts[k]; }, 0);
      });
      list.forEach(function (e) { var ks = Object.keys(e.pts).filter(function (k) { return !e.drop[k]; }); e.tbP = ks.map(function (k) { return e.pts[k]; }); e.tbL = ks.map(function (k) { return e.r[k]; }); });
      return list.filter(function (e) { return Object.keys(e.pts).length; }).sort(function (a, b) { return a.tot !== b.tot ? (PR.low ? a.tot - b.tot : b.tot - a.tot) : tieCmp(a, b, PR.low) || ltCmp(a.best, b.best); })
        .concat(list.filter(function (e) { return !Object.keys(e.pts).length; }));
    }
    return list.slice().sort(function (a, b) { return ltCmp(a.best, b.best); });
  }
  /* ---------- 👥 team race ----------
     Teams (cfg.teams: [{id, name, color}]) and drivers' teams (cfg.teamOf: name → id) are settings.
     The races of a team cup live on this device (localStorage vlTeamCup): { cur, cups: { id: { name, races: [ { id, label, at, res: [ { n, pos, laps, best, fin, adj } ] } ] } } } */
  var TEAM_COLS = ['#ff5a5f', '#4dabf7', '#3ddc84', '#ffc72c', '#c77dff', '#ff922b', '#20c997', '#f06595'];
  var TEAM_DEF = ['레드', '블루', '그린', '옐로', '퍼플', '오렌지', '민트', '핑크'];
  var TCK = 'vlTeamCup', tcur = { id: '', res: null, said: '' }, teamEdit = false;
  function tcLoad() { var o = null; try { o = JSON.parse(localStorage.getItem(TCK) || 'null'); } catch (e) {} if (!o || !o.cups) o = { cur: '', cups: {} }; return o; }
  function tcSave(o) { try { localStorage.setItem(TCK, JSON.stringify(o)); } catch (e) {} }
  function tcCup(o, make) {
    o = o || tcLoad();
    if (!o.cur || !o.cups[o.cur]) {
      if (!make) return null;
      var d = new Date(), id = 'c' + d.getTime();
      o.cups[id] = { name: (d.getMonth() + 1) + '월 ' + d.getDate() + '일 팀전', races: [] }; o.cur = id; tcSave(o);
    }
    return o.cups[o.cur];
  }
  function teams() { return Array.isArray(cfg.teams) ? cfg.teams : []; }
  function teamById(id) { return teams().filter(function (t) { return t.id === id; })[0] || null; }
  function teamOfName(n) { var id = (cfg.teamOf || {})[n]; return id ? teamById(id) : null; }
  function teamEnsure() {
    if (teams().length >= 2) return;
    cfg.teams = teams().slice();
    while (cfg.teams.length < 2) { var i = cfg.teams.length; cfg.teams.push({ id: 't' + Date.now().toString(36) + i, name: TEAM_DEF[i], color: TEAM_COLS[i] }); }
    save();
  }
  /* points for finishing position pos (1-based) among n starters */
  function ptsFor(pos, n) {
    if (!(pos > 0)) return 0;
    if (cfg.ptsMode === 'count') return Math.max(0, n - pos + 1);
    var tb = cfg.ptsMode === 'custom' ? cfg.ptsCustom : cfg.ptsFixed;
    if (!Array.isArray(tb)) tb = [10, 8, 6, 5, 4, 3, 2, 1];
    return +tb[pos - 1] || 0;
  }
  /* one race → { driverName: points } (DNS = no laps → 0; bonuses; hand-set points win) */
  function racePts(res) {
    var started = res.filter(function (r) { return r.laps > 0; }), n = started.length, out = {};
    var fast = Math.min.apply(null, started.map(function (r) { return r.best > 0 ? r.best : Infinity; }).concat([Infinity]));
    res.forEach(function (r) {
      var p = r.laps > 0 ? ptsFor(r.pos, n) : 0;
      if (r.laps > 0 && cfg.bonusBest && r.best > 0 && Math.abs(r.best - fast) < 0.0005) p += 1;
      if (r.laps > 0 && cfg.bonusFin && r.fin) p += 1;
      out[r.n] = typeof r.adj === 'number' ? r.adj : p;
    });
    return out;
  }
  /* the race on track as a result list (positions as they stand) */
  function liveRes(all) {
    return all.filter(function (d) { return nameOf(d); }).map(function (d) {
      return { n: nameOf(d), pos: +d.position || 0, laps: +d.laps || 0, best: siteFast(d) || 0, fin: !!(rs.fin && rs.fin[keyOf(d)]) };
    }).sort(function (a, b) { return (a.pos || 999) - (b.pos || 999); });
  }
  function hasTeamDriver(res) { return res.some(function (r) { return r.laps > 0 && teamOfName(r.n); }); }
  /* one session → every team's points in that session only (sorted; tie = the team with the better-placed driver) */
  function sessTeams(res) {
    var pts = racePts(res), T = {};
    teams().forEach(function (t) { T[t.id] = { t: t, pts: 0, top: 999 }; });
    res.forEach(function (r) {
      var tm = teamOfName(r.n); if (!tm || !T[tm.id]) return;
      T[tm.id].pts += pts[r.n] || 0;
      if (r.laps > 0 && r.pos > 0) T[tm.id].top = Math.min(T[tm.id].top, r.pos);
    });
    return Object.keys(T).map(function (k) { return T[k]; }).sort(function (a, b) { return b.pts - a.pts || a.top - b.top; });
  }
  function sessWin(st) { return st[0] && st[0].pts > 0 && (!st[1] || st[0].pts > st[1].pts || st[0].top < st[1].top) ? st[0].t : null; }
  /* the session the team line shows: the race on track; once it is final, that result until the next team race starts (≤ 30 min) */
  var tlast = null;
  function teamShown() {
    var liveOk = tcur.res && hasTeamDriver(tcur.res);
    if (liveOk && !tcur.stored) return { res: tcur.res, label: tcur.label, fin: false };
    if (liveOk && tcur.stored) return { res: tcur.res, label: tcur.label, fin: true };
    if (tcur.res && tcur.res.some(function (r) { return r.laps > 0; })) return null;   /* a session without team drivers is running */
    if (!tlast) { var cup = tcCup(tcLoad(), false), lr = cup && cup.races[cup.races.length - 1]; if (lr && Date.now() - lr.at < 1800000) tlast = { res: lr.res, label: lr.label, at: lr.at }; }
    if (tlast && Date.now() - tlast.at < 1800000) return { res: tlast.res, label: tlast.label, fin: true };
    return null;
  }
  /* called every tick: keeps the race on track, stores it in the cup when it is over */
  function teamTick(all, sc, sid, prc, over) { teamTick0(all, sc, sid, prc, over); try { teamStrip(); } catch (e) {} }
  function teamTick0(all, sc, sid, prc, over) {
    if (!cfg.teamOn || teams().length < 2) { tcur = { id: '', res: null, said: tcur.said }; return; }
    var res = prc ? null : liveRes(all);
    if (tcur.id && tcur.id !== sid && tcur.res && tcur.over) teamStore(tcur);   /* the next race started: the last one is final */
    if (tcur.id !== sid) tcur = { id: sid, res: null, over: false, said: tcur.said };
    if (!res || !res.some(function (r) { return r.laps > 0; })) return;
    tcur.res = res; tcur.over = tcur.over || over; var rd = sc.raceData || {}, rn = pageText('#round .value') || rd.roundNumber || '', rc = pageText('#race .value') || rd.raceNumber || '';
    tcur.label = [pageText('#class .value') || rd.className || '', rn && 'R' + rn, rc && '#' + rc].filter(Boolean).join(' ');
    /* everyone still on track has crossed after the clock ran out → final now */
    if (over && res.filter(function (r) { return r.laps > 0; }).every(function (r) { return r.fin; })) teamStore(tcur);
  }
  function teamStore(c) {
    if (!c || !c.res || c.stored || cfg.teamAuto === false || !hasTeamDriver(c.res)) return;
    c.stored = true;
    var o = tcLoad(), cup = tcCup(o, true), rid = c.id + '|' + new Date().toDateString();
    if (cup.races.some(function (r) { return r.id === rid; })) return;
    cup.races.push({ id: rid, label: c.label || '레이스', at: Date.now(), res: c.res.map(function (r) { return { n: r.n, pos: r.pos, laps: r.laps, best: r.best, fin: r.fin }; }) });
    tcSave(o);
    var last = cup.races[cup.races.length - 1]; tlast = { res: last.res, label: last.label, at: last.at };
    if (cfg.teamSay !== false && cfg.voiceOn !== false && running) {
      var tt = sessTeams(last.res);
      say('team', '이번 세션 팀 순위, ' + tt.map(function (x, i) { return (i + 1) + '등 ' + x.t.name + ' ' + x.pts + '점'; }).join(', '), -1);
    }
    renderTeam(true);
  }
  function teamLiveSay(st) {
    if (!cfg.teamSayLive || !st || cfg.voiceOn === false || !running) return;
    var lead = st[0], sig = lead && st[1] && lead.pts > st[1].pts ? lead.t.id : '';
    if (sig && tcur.said && sig !== tcur.said) say('team', lead.t.name + ' 팀 1등으로', -1);
    if (sig) tcur.said = sig;
  }
  var teamSig = '', teamOpen = null;   /* teamOpen = index of the session whose drivers are shown ('live' = the race on track) */
  function renderTeam(force) {
    var box = $('vl_team'); if (!box) return;
    if (!cfg.teamOn || teams().length < 2) { box.innerHTML = ''; box.style.display = 'none'; teamSig = ''; return; }
    var o = tcLoad(), cup = tcCup(o, false);
    var live = tcur.res && !tcur.stored && hasTeamDriver(tcur.res) ? { res: tcur.res, label: tcur.label } : null;
    if (!cup && !live) { box.style.display = 'block'; box.innerHTML = '<div class="tmh">👥 세션별 팀 점수 <small>세션(레이스)이 끝나면 자동으로 기록돼요 · 아래에서 선수를 팀에 넣으세요</small></div>'; teamSig = ''; return; }
    var races = cup ? cup.races : [], nR = races.length, T = teams();
    var lst = live ? sessTeams(live.res) : null;
    teamLiveSay(lst);
    var open = teamOpen === 'live' ? (live ? 'live' : nR - 1) : teamOpen === null || teamOpen >= nR ? (live ? 'live' : nR - 1) : teamOpen;
    var sig = JSON.stringify([races.length, live, lst && lst.map(function (x) { return x.pts; }), open, teamEdit, cfg.teams, cup && cup.name, cfg.ptsMode, cfg.ptsFixed, cfg.ptsCustom, cfg.bonusBest, cfg.bonusFin, cfg.teamOf, races.map(function (r) { return r.res.map(function (x) { return x.adj; }); })]);
    if (sig === teamSig && !force) return; teamSig = sig;
    var dot = function (t) { return '<i class="tsd" style="background:' + esc(t.color) + '"></i>'; };
    var row = function (key, label, res, isLive, ri) {
      var st = sessTeams(res), by = {}, w = isLive ? null : sessWin(st), lead = isLive && sessWin(st);
      st.forEach(function (x) { by[x.t.id] = x.pts; });
      return '<tr class="tsr' + (String(open) === String(key) ? ' on' : '') + '" data-ri="' + key + '"><td class="l' + (isLive ? ' now' : '') + '">' + (isLive ? '● ' : '') + esc(label) +
        (teamEdit && !isLive ? ' <button class="tmx" data-del="' + ri + '" title="이 세션 빼기">✕</button>' : '') + '</td>' +
        T.map(function (t) { var v = by[t.id] || 0; return '<td class="' + (isLive ? 'now' : w && w.id === t.id ? 'tw' : '') + '">' + v + '</td>'; }).join('') +
        '<td class="l tmwc">' + (isLive ? '<span style="color:#aaa">' + (lead ? '예상 ' + esc(lead.name) : '') + '</span>' : w ? '🏆 ' + esc(w.name) : '-') + '</td></tr>';
    };
    var h = '<div class="tmh">👥 세션별 팀 점수 <small>' + esc(cup ? cup.name : '새 팀전') + ' · 세션 ' + nR + '개' + (live ? ' · <b class="now">● 지금 세션 진행 중</b>' : '') + '</small></div>';
    h += '<div class="tmw"><table class="tmt"><tr><th class="l">세션</th>' + T.map(function (t) { return '<th>' + dot(t) + esc(t.name) + '</th>'; }).join('') + '<th class="l tmwc">이긴 팀</th></tr>';
    if (live) h += row('live', live.label || '지금 세션', live.res, true);
    for (var i = nR - 1; i >= 0; i--) h += row(i, races[i].label || ('세션 ' + (i + 1)), races[i].res, false, i);
    h += '</table>';
    /* drivers of the open session */
    var osess = open === 'live' ? live : races[open];
    if (osess) {
      var pts = racePts(osess.res), drv = osess.res.filter(function (r) { return teamOfName(r.n); }).sort(function (a, b) { return (a.laps > 0 ? a.pos || 999 : 999) - (b.laps > 0 ? b.pos || 999 : 999); });
      var canEd = teamEdit && open !== 'live';
      h += '<table class="tmt"><tr><th class="l">' + esc(osess.label || '세션') + ' 선수</th><th>등수</th><th>점수</th></tr>' + drv.map(function (r) {
        var tm = teamOfName(r.n), v = pts[r.n] || 0;
        return '<tr><td class="l">' + dot(tm) + esc(r.n) + '</td><td>' + (r.laps > 0 && r.pos ? r.pos : '- (랩 0)') + '</td><td class="tot2' + (open === 'live' ? ' now' : '') + '">' +
          (canEd ? '<input class="tme" type="number" data-ri="' + open + '" data-n="' + esc(r.n) + '" value="' + (typeof r.adj === 'number' ? r.adj : v) + '">' : v) + '</td></tr>';
      }).join('') + '</table>';
    }
    h += '</div>';
    h += '<div class="tmn">' + ({ count: '출전 수 기준', custom: '직접 입력' }[cfg.ptsMode] || '고정표 ' + (cfg.ptsFixed || []).join('·')) + ' · 팀 점수 = 그 세션 팀원 포인트 합계(세션마다 새로, 이어서 더하지 않음) · 세션 줄을 누르면 선수별 점수' +
      (live ? ' · 진행 중 세션은 끝나면 확정' : '') + (nR ? ' · <button class="tmlink" data-ed="1">' + (teamEdit ? '✓ 고치기 끝' : '✎ 점수 고치기 · 세션 빼기') + '</button>' : '') + '</div>';
    box.style.display = 'block'; box.innerHTML = h;
  }
  /* settings › 👥 팀전 (rebuilt when teams change) */
  function teamSetRender() {
    var el = $('vl_teamset'); if (!el) return;
    var T = teams(), names = {};
    Object.keys(rows || {}).forEach(function (n) { names[n] = 1; });
    Object.keys(cfg.teamOf || {}).forEach(function (n) { names[n] = 1; });
    var cup = tcCup(null, false), o = tcLoad();
    var h = '<div class="sub"><span>팀 (2개 이상)</span></div>';
    T.forEach(function (t, i) {
      var cnt = Object.keys(cfg.teamOf || {}).filter(function (n) { return cfg.teamOf[n] === t.id; }).length;
      h += '<div class="tmrow"><input type="color" class="tmc" data-ti="' + i + '" value="' + esc(t.color) + '" title="색"><input type="text" class="tmname" data-ti="' + i + '" value="' + esc(t.name) + '"><span style="color:#aaa">' + cnt + '명</span>' +
        (T.length > 2 ? '<button class="pb2 tmdel" data-ti="' + i + '" title="팀 지우기">✕</button>' : '') + '</div>';
    });
    h += '<div class="tmrow"><button class="pb2" id="vl_tmadd">＋ 팀 추가</button></div>';
    h += '<div class="sub"><span>선수 배정</span><span style="color:#999">레이스 보드에서 팀 색 점을 눌러도 바뀌어요</span></div>';
    h += '<div class="lim" style="margin:0 0 6px;flex-wrap:wrap"><input type="search" id="vl_tmq" placeholder="선수 검색 — 이름·초성(ㄱㄴㅎ)" value="' + esc(tmQ) + '"><button class="pb2" id="vl_tmrf">↻ 다시 받기</button></div>' +
      '<div id="vl_tmst" class="tmst"></div><div style="margin-bottom:4px"><label class="tmun"><input type="checkbox" id="vl_tmun"' + (tmUn ? ' checked' : '') + '> 배정 안 된 선수만</label></div><div id="vl_tmlist"></div>';
    var tb = cfg.ptsMode === 'custom' ? cfg.ptsCustom : cfg.ptsFixed;
    h += '<div class="sub"><span>포인트 규칙</span></div><div class="gap"><div class="lim" style="margin:0">방식 <select id="vl_ptsm"><option value="fixed">고정표 (기본)</option><option value="count">출전 수 기준 (N명 → 1등 N점)</option><option value="custom">직접 입력</option></select></div>';
    if (cfg.ptsMode === 'count') h += '<div class="lim"><span style="color:#999">출전한 선수가 N명이면 1등 N점, 2등 N−1점 … 꼴찌 1점</span></div>';
    else h += '<div class="tmpts">' + (tb || []).map(function (v, i) { return '<span class="pt">' + (i + 1) + '등 ' + (cfg.ptsMode === 'custom' ? '<input type="number" class="tmpt" data-i="' + i + '" value="' + v + '">' : '<b>' + v + '</b>') + '</span>'; }).join('') +
      (cfg.ptsMode === 'custom' ? '<button class="pb2" id="vl_ptadd" title="등수 추가">＋</button><button class="pb2" id="vl_ptdel" title="마지막 등수 빼기">−</button>' : '') + '<span class="pt" style="color:#999">그 아래 0</span></div>';
    h += '<div class="lim"><span style="color:#999">못 달린 선수(랩 0) 0점' + (cfg.ptsMode === 'fixed' ? ' · 직접 입력을 고르면 칸마다 숫자를 바꿀 수 있어요' : '') + '</span></div>' +
      '<label style="margin-top:6px"><input type="checkbox" id="vl_bbest">보너스 · 베스트랩 +1</label> <label><input type="checkbox" id="vl_bfin">완주 +1 <small style="color:#999">(🏁 종료 뒤 통과)</small></label></div>';
    h += '<div class="sub"><span>팀 점수</span></div><div class="gap"><div><b>세션마다</b> 그 세션 팀원 포인트 합계 · 지난 세션 점수는 이어서 더하지 않음 · 동점이면 더 높은 순위 선수가 있는 팀</div></div>';
    h += '<div class="sub"><span>팀전 묶음</span></div><div class="gap"><div class="lim" style="margin:0;flex-wrap:wrap"><select id="vl_cupsel">' +
      Object.keys(o.cups).map(function (id) { return '<option value="' + id + '"' + (id === o.cur ? ' selected' : '') + '>' + esc(o.cups[id].name) + ' (세션 ' + o.cups[id].races.length + '개)</option>'; }).join('') +
      (Object.keys(o.cups).length ? '' : '<option value="">(아직 없음 — 첫 레이스가 끝나면 만들어져요)</option>') + '</select><button class="pb2" id="vl_cupnew">＋ 새 팀전</button></div>' +
      (cup ? '<div class="lim">이름 <input type="text" id="vl_cupname" value="' + esc(cup.name) + '" style="background:#111;color:#fff;border:1px solid #444;border-radius:6px;padding:4px 8px;font-size:15px;width:180px"></div>' : '') +
      '<label><input type="checkbox" id="vl_tauto">끝난 레이스 <b>자동으로 넣기</b></label><div class="lim"><span style="color:#999">🏁 레이스 종료 때 최종 순위 저장 · 팀 선수가 달린 레이스만 · 연습(Open Practice) 제외 · 클래스 상관없음</span></div>' +
      '<label style="margin-top:6px"><input type="checkbox" id="vl_tsay">세션이 끝나면 <b>팀 순위 음성</b></label><div class="lim"><span style="color:#999">“이번 세션 팀 순위, 1등 레드 15점, 2등 블루 11점”</span></div>' +
      '<label style="margin-top:6px"><input type="checkbox" id="vl_tsayl">레이스 중 팀 순위가 바뀌면 음성 <small style="color:#999">(“블루 팀 1등으로”)</small></label>' +
      '<div class="lim" style="margin-top:8px;flex-wrap:wrap"><button class="pb2" id="vl_tcopy">📋 표 복사</button><button class="pb2" id="vl_tcsv">⬇ CSV</button><button class="pb2" id="vl_tclr">이 팀전 비우기</button><span id="vl_tmsg" style="color:#999"></span></div></div>';
    el.innerHTML = h;
    teamListRender(); tmRosterGet(false);
    $('vl_ptsm').value = cfg.ptsMode === 'count' || cfg.ptsMode === 'custom' ? cfg.ptsMode : 'fixed';
    bind('vl_bbest', 'bonusBest', teamChanged); bind('vl_bfin', 'bonusFin', teamChanged);
    $('vl_tauto').checked = cfg.teamAuto !== false; $('vl_tauto').onchange = function () { cfg.teamAuto = this.checked; save(); };
    $('vl_tsay').checked = cfg.teamSay !== false; $('vl_tsay').onchange = function () { cfg.teamSay = this.checked; save(); };
    bind('vl_tsayl', 'teamSayLive');
  }
  /* today's practice list (/practice/?p=session_list&d=today) → everyone who ran today, for team picking */
  var tmRoster = { t: 0, busy: false, names: {}, err: '' }, tmQ = '', tmUn = false;
  function tmRosterGet(force) {
    if (tmRoster.busy || (!force && Date.now() - tmRoster.t < 300000)) return;
    tmRoster.busy = true; tmStatus();
    getDoc('/practice/?p=session_list&d=' + todayS()).then(function (doc) {
      var nm = {}; parseDay(doc).forEach(function (r) { if (r[1] && !nm[r[1]]) nm[r[1]] = r[2] || ''; });
      tmRoster.names = nm; tmRoster.err = '';
    }).catch(function () { tmRoster.err = '오늘 연습 기록을 읽지 못했어요'; }).then(function () { tmRoster.busy = false; tmRoster.t = Date.now(); teamListRender(); });
  }
  function tmStatus() {
    var st = $('vl_tmst'); if (!st) return;
    var nT = Object.keys(tmRoster.names).length, nA = Object.keys(cfg.teamOf || {}).filter(function (n) { return teamById(cfg.teamOf[n]); }).length;
    var hh = tmRoster.t ? ('0' + new Date(tmRoster.t).getHours()).slice(-2) + ':' + ('0' + new Date(tmRoster.t).getMinutes()).slice(-2) : '';
    st.innerHTML = tmRoster.busy ? '📋 오늘 연습 기록을 받는 중…' : tmRoster.err ? '<span style="color:#ff9a9a">⚠ ' + esc(tmRoster.err) + '</span> · 배정 ' + nA + '명'
      : '📋 오늘 연습 기록에서 <b style="color:#fff">' + nT + '명</b> · 배정 ' + nA + '명' + (hh ? ' · ' + hh + ' 받음' : '');
  }
  function teamListRender() {
    var box = $('vl_tmlist'); if (!box) return;
    tmStatus();
    var T = teams(), info = {}, now = {};
    Object.keys(tmRoster.names).forEach(function (n) { info[n] = tmRoster.names[n]; });
    try { var sc = SC(); if (sc && sc.driverData) list(sc.driverData).forEach(function (d) { var n = nameOf(d); if (n) { now[n] = 1; if (!(n in info)) info[n] = ''; } }); } catch (e) {}
    Object.keys(rows || {}).forEach(function (n) { if (!(n in info)) info[n] = ''; });
    Object.keys(cfg.teamOf || {}).forEach(function (n) { if (!(n in info)) info[n] = ''; });
    var all = Object.keys(info).filter(function (n) { return !tmQ || kmatch(n, tmQ); });
    var cmp = function (a, b) { return a.localeCompare(b, 'ko'); };
    var asg = all.filter(function (n) { return teamById((cfg.teamOf || {})[n]); }).sort(cmp), un = all.filter(function (n) { return !teamById((cfg.teamOf || {})[n]); }).sort(cmp);
    var line = function (n) {
      var cur = (cfg.teamOf || {})[n] || '', ct = teamById(cur);
      return '<div class="tmdr"><span class="tmdn"><i class="tmd" style="background:' + (ct ? esc(ct.color) : '#444') + '"></i>' + esc(n) +
        (info[n] ? '<small class="tmcls">' + esc(info[n]) + '</small>' : '') + (now[n] ? '<small class="tmnow">● 코스</small>' : '') + '</span><span class="tmchips">' +
        T.map(function (t) { return '<button class="tmchip' + (cur === t.id ? ' on' : '') + '" data-n="' + esc(n) + '" data-t="' + t.id + '"' + (cur === t.id ? ' style="background:' + esc(t.color) + ';border-color:' + esc(t.color) + '"' : '') + '>' + esc(t.name) + '</button>'; }).join('') +
        '<button class="tmchip' + (ct ? '' : ' on none') + '" data-n="' + esc(n) + '" data-t="">없음</button></span></div>';
    };
    var h = '';
    if (!tmUn && asg.length) h += '<div class="tmgh">배정된 선수 ' + asg.length + '</div>' + asg.map(line).join('');
    h += '<div class="tmgh">배정 안 됨 ' + un.length + ' <small>(오늘 연습한 선수 · 가나다순)</small></div>' + (un.length ? un.map(line).join('') : '<div class="lim"><span style="color:#999">' + (tmQ ? '찾는 선수가 없어요' : '모두 배정했어요') + '</span></div>');
    box.innerHTML = h;
  }
  function teamChanged() { save(); teamSetRender(); renderTeam(true); try { renderRaceBoard(true); } catch (e) {} gsumSafe(); }
  function gsumSafe() { try { gsum(); } catch (e) {} }
  function teamCycle(n) {   /* race board: tap the team dot → next team → … → none */
    var T = teams(), cur = (cfg.teamOf || {})[n] || '', i = -1;
    T.forEach(function (t, k) { if (t.id === cur) i = k; });
    cfg.teamOf = Object.assign({}, cfg.teamOf || {});
    var nx = T[i + 1]; if (nx) cfg.teamOf[n] = nx.id; else delete cfg.teamOf[n];
    teamChanged();
  }
  function teamText(sep) {
    var cup = tcCup(null, false); if (!cup || !cup.races.length) return '';
    var T = teams(), R = cup.races, q = function (v) { v = String(v); return sep === ',' && /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var L = [['세션'].concat(T.map(function (t) { return t.name; })).concat(['이긴 팀']).map(q).join(sep)];
    R.forEach(function (r, i) {
      var st = sessTeams(r.res), by = {}, w = sessWin(st); st.forEach(function (x) { by[x.t.id] = x.pts; });
      L.push([(i + 1) + ' ' + r.label].concat(T.map(function (t) { return by[t.id] || 0; })).concat([w ? w.name : '']).map(q).join(sep));
    });
    L.push('');
    L.push(['세션', '선수', '팀', '등수', '점수'].map(q).join(sep));
    R.forEach(function (r, i) {
      var pts = racePts(r.res);
      r.res.forEach(function (x) { var tm = teamOfName(x.n); if (tm) L.push([(i + 1) + ' ' + r.label, x.n, tm.name, x.laps > 0 ? x.pos : '', pts[x.n] || 0].map(q).join(sep)); });
    });
    return L.join('\n');
  }
  /* ---------- 🏆 main events ----------
     Results site of today's event: "Main Events" heat sheet (every main of every class in table.heat_sheet; rows filled by a lower main
     show Seed Result "Bump-Up"), and "… Triple A-Main Results" (table.multi_main: leg cells "1st (1pts) : 20/8:02.016").
     Nitro-style classes (A/B/C-Main): the free places of an upper main are taken by the top finishers of the main below, at the back of the grid.
     Electric-style classes (A1/A2/A3-Main): points per leg (the event's own table, read from the results once a leg is done), best legs count. */
  function mainParseSheet(doc) {
    var out = [], cur = null;
    [].forEach.call(doc.querySelectorAll('table.heat_sheet tr'), function (tr) {
      var h = tr.querySelector('.class_header');
      if (h) {
        var full = h.textContent.replace(/\s+/g, ' ').trim(), mm = full.match(/^(.*?)\s+([A-Z])(\d*)-Main\s*$/i);
        if (!mm) { cur = null; return; }
        var st = tr.querySelector('.race_status'), a = st && st.querySelector('a'), ln = tr.querySelector('.race_length');
        cur = { full: full, cls: mm[1].trim(), letter: mm[2].toUpperCase(), leg: +mm[3] || 0, code: mm[2].toUpperCase() + (mm[3] || ''), num: +((tr.querySelector('.race_num') || {}).textContent || 0),
          len: ln ? ln.textContent.replace(/Length:\s*/i, '').trim() : '', done: !!(st && /complete/i.test(st.textContent)), res: a ? a.getAttribute('href') : '', rows: [] };
        out.push(cur); return;
      }
      var td = tr.querySelectorAll('td'); if (!cur || td.length < 3) return;
      var nc = td[1].cloneNode(true); [].forEach.call(nc.querySelectorAll('.car_num'), function (x) { x.remove(); });
      var name = nc.textContent.replace(/\s+/g, ' ').trim(), seedRes = td[td.length - 1].textContent.replace(/\s+/g, ' ').trim(), seed = td[td.length - 2].textContent.trim();
      cur.rows.push({ pos: +td[0].textContent.trim() || cur.rows.length + 1, name: name, seed: seed, bump: /bump/i.test(seedRes), empty: !name });
    });
    return out;
  }
  function mainParseMulti(doc) {
    var t = doc.querySelector('table.multi_main'); if (!t) return null;
    var head = (doc.body.textContent.match(/Completed:\s*(\d+)\s*of\s*(\d+)/i) || []), rows = [];
    [].forEach.call(t.querySelectorAll('tbody tr'), function (tr) {
      var td = [].map.call(tr.querySelectorAll('td'), function (x) { return x.textContent.replace(/\s+/g, ' ').trim(); }); if (td.length < 5) return;
      var nc = tr.querySelectorAll('td')[2].cloneNode(true); [].forEach.call(nc.querySelectorAll('.car_num,.hidden'), function (x) { x.remove(); });
      rows.push({ pos: +td[0] || 0, name: nc.textContent.replace(/\s+/g, ' ').trim(), points: +td[3] || 0, legs: td.slice(4).map(function (c) {
        var m = c.match(/(\d+)\w*\s*\(\s*(-?[\d.]+)\s*pts?\s*\)\s*:\s*(\d+)\/([\d:.]+)/i);
        return m ? { pos: +m[1], pts: +m[2], L: +m[3], T: secs(m[4]) } : null;
      }) });
    });
    return { done: +head[1] || 0, of: +head[2] || 0, rows: rows };
  }
  var md = { ok: false, classes: [], at: 0, busy: false, err: '', ev: '', sel: '', said: {} };
  function mainFetch() {
    if (md.busy) return; md.busy = true;
    getDoc('/results/').then(function (doc) {
      var today = false;
      [].forEach.call(doc.querySelectorAll('h1,h2,h3,h4,h5,h6'), function (x) { var t = Date.parse(x.textContent.trim()); if (t > 0 && Math.abs(Date.now() - t) < 2 * 86400e3) today = true; });
      var sheet = [].filter.call(doc.querySelectorAll('a[href*="view_heat_sheet"]'), function (a) { return /main\s*events/i.test(a.textContent); })[0];
      var multis = [].filter.call(doc.querySelectorAll('a[href*="view_multi_main_result"]'), function (a) { return true; });
      md.ev = ((doc.querySelector('h3,h2') || {}).textContent || '').trim();
      if (!today || !sheet) { md.ok = false; md.classes = []; return; }
      var mains = [], mult = {};
      var jobs = [fetch(sheet.getAttribute('href'), { credentials: 'same-origin' }).then(function (r) { return r.text(); }).then(function (h) { mains = mainParseSheet(new DOMParser().parseFromString(h, 'text/html')); })];
      multis.forEach(function (a) {
        var tx = a.textContent.replace(/\s+/g, ' ').trim(), lm = tx.match(/\s*(?:Double|Triple|Quad\w*|Multi)?\s*([A-Z])-Main\s*Results\s*$/i), cls = lm ? tx.slice(0, lm.index).trim() : tx, L = lm ? lm[1].toUpperCase() : 'A';
        jobs.push(fetch(a.getAttribute('href'), { credentials: 'same-origin' }).then(function (r) { return r.text(); }).then(function (h) { mult[nmKey(cls) + '|' + L] = mainParseMulti(new DOMParser().parseFromString(h, 'text/html')); }, function () {}));
      });
      return Promise.all(jobs).then(function () {
        var by = {};
        mains.forEach(function (m) { var k = nmKey(m.cls); (by[k] = by[k] || { name: m.cls, key: k, mains: [] }).mains.push(m); });
        /* multi-leg mains (A1 · A2 · A3, B1 · B2 · B3, C1 …): every letter is its own points main with its own legs; single mains keep the bump group */
        md.classes = [];
        Object.keys(by).forEach(function (k) {
          var c = by[k], srt = function (a, b) { return a.letter === b.letter ? a.leg - b.leg : a.letter < b.letter ? -1 : 1; };
          var LL = []; c.mains.forEach(function (m) { if (m.leg > 0 && LL.indexOf(m.letter) < 0) LL.push(m.letter); }); LL.sort();
          if (!LL.length) { c.kind = 'bump'; c.mains.sort(srt); c.multi = null; md.classes.push(c); return; }
          LL.forEach(function (L) {
            md.classes.push({ name: c.name + (LL.length > 1 || L !== 'A' ? ' · ' + L + '메인' : ''), key: k + '|' + L, letter: L, kind: 'pts', mains: c.mains.filter(function (m) { return m.letter === L && m.leg > 0; }).sort(srt), multi: mult[k + '|' + L] || null });
          });
          var rest = c.mains.filter(function (m) { return !(m.leg > 0); });
          if (rest.length) md.classes.push({ name: c.name, key: k, kind: 'bump', mains: rest.sort(srt), multi: null });
        });
        md.ok = md.classes.length > 0;
      });
    }).then(function () { md.busy = false; md.at = Date.now(); md.err = ''; mainTabShow(); renderMain(true); },
      function () { md.busy = false; md.at = Date.now(); md.err = 'LiveRC 결과 페이지를 읽지 못했습니다'; renderMain(true); });
  }
  function mainTabShow() { var b = $('vl_tmain'); if (b) b.style.display = md.ok && !trkOnly && !pracOnly ? '' : 'none'; if (!md.ok && cfg.tab === 'main') setTab('board'); }
  /* which main is on track now: the one whose line-up holds most of the drivers on the timing screen (legs A1/A2/A3 share a line-up: the first one not done) */
  function mainNow(sc) {
    if (!md.ok || !sc || !sc.driverData || isPractice(sc)) return null;
    var live = list(sc.driverData).map(function (d) { return nmKey(nameOf(d)); }).filter(Boolean); if (!live.length) return null;
    var txt = nmKey([pageText('#class .value'), (sc.raceData || {}).className, (sc.raceData || {}).parsedHeat, (sc.raceData || {}).heatName].join(' '));
    var best = null, bs = 0;
    md.classes.forEach(function (c) {
      c.mains.forEach(function (m) {
        var names = {}; m.rows.forEach(function (r) { if (r.name) names[nmKey(r.name)] = 1; });
        var hit = live.filter(function (n) { return names[n]; }).length / live.length;
        if (txt.indexOf(nmKey(m.code + '-main')) >= 0) hit += 0.3;
        if (m.leg && m.done) hit -= 0.2;
        if (hit > bs) { bs = hit; best = { c: c, m: m }; }
      });
    });
    return bs >= 0.5 ? best : null;
  }
  /* free places of the main above m (bump spots) */
  function mainUpper(c, m) { return c.mains.filter(function (x) { return !x.leg && x.letter === String.fromCharCode(m.letter.charCodeAt(0) - 1); })[0] || null; }
  function mainSlots(up) { return up ? up.rows.filter(function (r) { return r.bump || r.empty; }).length : 0; }
  var mainLive = null;   /* { c, m, E } for this tick */
  function mainBumpE() { return mainLive && mainLive.c.kind === 'bump' ? mainLive.E : 0; }
  /* ---- electric: points ---- */
  function mainRule(c) {
    var map = {}, maxP = 0;
    if (c.multi) c.multi.rows.forEach(function (r) { r.legs.forEach(function (l) { if (l && l.pos > 0) { map[l.pos] = l.pts; maxP = Math.max(maxP, l.pos); } }); });
    var ks = Object.keys(map).map(Number).sort(function (a, b) { return a - b; });
    var src = ks.length > 1 ? 'ev' : 'def';
    var at = function (pos) {
      if (src === 'def') return pos;
      if (map[pos] !== undefined) return map[pos];
      var a = ks[ks.length - 2], b = ks[ks.length - 1], step = (map[b] - map[a]) / (b - a);
      return pos > b ? map[b] + step * (pos - b) : map[ks[0]];
    };
    var low = src === 'def' || at(1) <= at(Math.max(2, maxP));
    return { at: at, low: low, src: src };
  }
  function mainBestK(c) {
    var n = c.mains.filter(function (m) { return m.leg > 0; }).length || (c.multi ? c.multi.of : 0) || 3;
    return n >= 3 ? n - 1 : n;
  }
  /* standings: finished legs from the results + the leg on track (live order) */
  function mainStand(c, liveLeg, override) {
    var R = mainRule(c), K = mainBestK(c), by = {}, nLegs = Math.max(c.mains.filter(function (m) { return m.leg > 0; }).length, c.multi ? c.multi.of : 0);
    var get = function (nm) { var k = nmKey(nm); return by[k] || (by[k] = { name: nm, legs: [], lt: [], L: 0, T: 0, est: {} }); };
    var doneN = c.multi ? c.multi.done : 0;
    if (c.multi) c.multi.rows.forEach(function (r) { var e = get(r.name); e.off = r.pos; for (var i = 0; i < doneN; i++) if (r.legs[i]) { e.legs[i] = r.legs[i].pts; e.lt[i] = r.legs[i].L ? { L: r.legs[i].L, T: r.legs[i].T } : null; e.L += r.legs[i].L; e.T += r.legs[i].T; } });
    var li = -1;
    if (liveLeg && liveLeg.length) {
      li = doneN;
      var order = override || liveLeg;
      order.forEach(function (x, i) { var e = get(x.name); e.legs[li] = R.at(i + 1); e.est[li] = true; e.lt[li] = x.L ? { L: x.L, T: x.T || 0 } : null; e.L += x.L || 0; e.T += x.T || 0; e.live = true; e.lpos = i + 1; e.voice = x.voice; });
    }
    var arr = Object.keys(by).map(function (k) {
      var e = by[k], got = e.legs.map(function (v, i) { return { v: v, i: i }; }).filter(function (x) { return x.v !== undefined; });
      got.sort(function (a, b) { return R.low ? a.v - b.v : b.v - a.v; });
      var use = got.slice(0, Math.min(K, got.length)); e.use = {}; use.forEach(function (x) { e.use[x.i] = 1; });
      e.tot = use.reduce(function (s, x) { return s + x.v; }, 0); e.n = got.length; e.tbP = use.map(function (x) { return x.v; }); e.tbL = use.map(function (x) { return e.lt[x.i]; }); return e;
    });
    var allDone = doneN && doneN >= nLegs && li < 0;
    arr.sort(function (a, b) {
      if (allDone && a.off && b.off) return a.off - b.off;   /* final: the event's own order (its tie-breaker) */
      if (b.n !== a.n) return b.n - a.n;
      if (a.tot !== b.tot) return R.low ? a.tot - b.tot : b.tot - a.tot;
      return tieCmp(a, b, R.low) || (b.L !== a.L ? b.L - a.L : a.T - b.T);
    });
    return { list: arr, rule: R, K: K, nLegs: nLegs, done: doneN, li: li };
  }
  function mainLiveLeg(sc) {
    return list(sc.driverData).filter(function (d) { return nameOf(d); }).sort(function (a, b) { return (+a.position || 99) - (+b.position || 99); })
      .map(function (d) { return { name: nameOf(d), L: +d.laps || 0, T: secs(d.elapsedTime) || 0, voice: !!match(d) }; });
  }
  /* what a voice driver needs in the leg on track for overall 1st / 2nd / 3rd (others keep their current order) */
  function mainGoals(c, live, who) {
    var others = live.filter(function (x) { return nmKey(x.name) !== nmKey(who); }), me = live.filter(function (x) { return nmKey(x.name) === nmKey(who); })[0]; if (!me) return null;
    var rankAt = function (p) {
      var o = others.slice(0, p - 1).concat([me]).concat(others.slice(p - 1));
      var st = mainStand(c, live, o).list; for (var i = 0; i < st.length; i++) if (nmKey(st[i].name) === nmKey(who)) return i + 1; return 99;
    };
    var ranks = []; for (var p = 1; p <= live.length; p++) ranks[p] = rankAt(p);
    return [1, 2, 3].map(function (k) {
      var worst = 0; for (var p2 = 1; p2 <= live.length; p2++) if (ranks[p2] <= k) worst = p2;
      return { k: k, p: worst, all: worst === live.length, none: !worst };
    });
  }
  function gapTxt(a, b) {   /* a ahead of b */
    if (!a || !b) return '';
    var la = +a.laps || 0, lb = +b.laps || 0;
    if (la > lb) return '+' + (la - lb) + 'L';
    var d = (secs(b.elapsedTime) || 0) - (secs(a.elapsedTime) || 0); return d >= 0 ? d.toFixed(1) + '초' : '';
  }
  /* every tick: which main is on track; voice for bump spots / overall standing */
  function mainTick(sc, all, fin) {
    mainLive = null;
    if (!md.ok) return;
    var w = mainNow(sc); if (!w) return;
    var up = w.c.kind === 'bump' ? mainUpper(w.c, w.m) : null;
    mainLive = { c: w.c, m: w.m, up: up, E: mainSlots(up) };
    if (!running || cfg.voiceOn === false || cfg.mainSay === false) return;
    var ord = all.slice().sort(function (a, b) { return (+a.position || 99) - (+b.position || 99); });
    if (w.c.kind === 'bump' && mainLive.E > 0) {
      ord.forEach(function (d, i) {
        if (!match(d) || !(+d.laps > 0)) return;
        var k = keyOf(d), inZ = i < mainLive.E, prev = md.said['z' + k];
        if (fin && fin[k]) {
          if (!md.said['f' + k]) { md.said['f' + k] = 1; say('main' + k, inZ ? up.code + '메인 진출, ' + (up.rows.filter(function (r) { return !r.bump && !r.empty; }).length + i + 1) + '번 그리드' : w.m.code + '메인 ' + (i + 1) + '등', -1); }
          return;
        }
        if (prev !== undefined && prev !== inZ && cfg.ovWhen === 'chg') say('main' + k, inZ ? '범프권' : '범프권 밖', -1);
        md.said['z' + k] = inZ;
      });
    }
    if (w.c.kind === 'pts') {
      var live = mainLiveLeg(sc), st = mainStand(w.c, live).list;
      st.forEach(function (e, i) {
        if (!e.voice || !e.live) return;
        var d = ord.filter(function (x) { return nmKey(nameOf(x)) === nmKey(e.name); })[0]; if (!d || !(+d.laps > 0)) return;
        var k = keyOf(d), prev = md.said['o' + k];
        if (fin && fin[k]) { if (!md.said['of' + k]) { md.said['of' + k] = 1; if (cfg.ovWhen === 'chg' || cfg.finSay === false || cfg.raceOn === false) say('main' + k, '종합 ' + (i + 1) + '등', -1); } return; }   /* else: said with the finish call */
        if (prev !== undefined && prev !== i + 1 && cfg.ovWhen === 'chg') say('main' + k, '종합 ' + (i + 1) + '등', -1);
        md.said['o' + k] = i + 1;
      });
    }
  }
  /* race tab: one line above the board */
  function mainStrip() {
    var el = $('vl_mstrip'); if (!el) return;
    if (!mainLive) { el.style.display = 'none'; return; }
    var c = mainLive.c, m = mainLive.m, h;
    if (c.kind === 'bump') h = '🏆 <b>' + esc(m.code) + '메인</b>' + (mainLive.E ? ' · 상위 ' + mainLive.E + '명 ' + esc(mainLive.up.code) + '메인 범프 업' : '') + ' <span class="mlink">메인 탭에서 자세히 ▸</span>';
    else {
      var st = mainStand(c, mainLiveLeg(SC())).list, v = st.filter(function (e) { return e.voice; }).map(function (e) { return '🔊 ' + esc(e.name) + ' 종합 <b>' + (st.indexOf(e) + 1) + '등</b>'; });
      h = '🏆 <b>' + esc(m.code) + '</b> · ' + esc(c.name) + (v.length ? ' · ' + v.join(' · ') : '') + ' <span class="mlink">메인 탭에서 자세히 ▸</span>';
    }
    el.innerHTML = h; el.style.display = 'block';
  }
  var mainSig = '';
  function renderMain(force) {
    var box = $('vl_main'); if (!box) return;
    if (!md.ok) { box.innerHTML = '<div class="mnote">' + (md.busy ? '메인 정보를 읽는 중…' : md.err ? '⚠ ' + esc(md.err) : '오늘 대회의 메인 출전표(Main Events)가 아직 없어요') + '</div>'; return; }
    var sc = SC(), voiceNames = {};
    if (sc && sc.driverData) list(sc.driverData).forEach(function (d) { if (match(d)) voiceNames[nmKey(nameOf(d))] = 1; });
    Object.keys(cfg.sel || {}).forEach(function (n) { if (cfg.sel[n].on) voiceNames[nmKey(n)] = 1; });
    if (mainLive && mainLive.c.key !== md.liveKey) { md.liveKey = mainLive.c.key; md.sel = mainLive.c.key; }   /* a new main on track: show its class */
    if (!md.sel || !md.classes.some(function (c) { return c.key === md.sel; })) {
      var pick = md.classes.filter(function (c) { return c.mains.some(function (m) { return m.rows.some(function (r) { return voiceNames[nmKey(r.name)]; }); }); })[0];
      md.sel = (mainLive && mainLive.c.key) || (pick || md.classes[0]).key;
    }
    var c = md.classes.filter(function (x) { return x.key === md.sel; })[0];
    var liveD = {}; if (sc && sc.driverData) list(sc.driverData).forEach(function (d) { liveD[nmKey(nameOf(d))] = d; });
    var h = '<div class="mchips">' + md.classes.map(function (x) {
      var hasV = x.mains.some(function (m) { return m.rows.some(function (r) { return voiceNames[nmKey(r.name)]; }); });
      return '<button class="mchip' + (x.key === md.sel ? ' on' : '') + '" data-mc="' + esc(x.key) + '">' + esc(x.name.replace(/^1\/\d+\s*/, '')) + (hasV ? ' 🔊' : '') + '</button>';
    }).join('') + '</div>';
    var vn = function (n) { return voiceNames[nmKey(n)] ? MK() : ''; };
    if (c.kind === 'bump') {
      h += '<div class="mnote">' + esc(md.ev) + ' · 🔧 범프업 방식 (위 메인의 빈 자리 = 아래 메인에서 올라오는 수, 맨 뒤 그리드에 아래 메인 순위대로)</div>';
      c.mains.forEach(function (m) {
        var isLive = mainLive && mainLive.m === m, up = mainUpper(c, m), E = mainSlots(up), lower = c.mains.filter(function (x) { return x.letter === String.fromCharCode(m.letter.charCodeAt(0) + 1); })[0];
        var fixed = m.rows.filter(function (r) { return !r.bump && !r.empty; }), slots = m.rows.filter(function (r) { return r.bump || r.empty; });
        h += '<div class="mcard' + (isLive ? ' live' : '') + '"><div class="mt">' + esc(m.code) + '메인 <small>' + esc(m.len) + ' · ' + (isLive ? '<span class="ok">● 진행 중</span>' : m.done ? '✓ 끝남' : '대기') +
          (slots.length ? ' · ' + fixed.length + '명 + <span class="pk">' + (slots.some(function (r) { return r.bump && r.name; }) ? '범프업 ' : '빈 자리 ') + slots.length + '</span>' : '') + (E ? ' · 상위 ' + E + '명 범프 업' : '') + '</small></div>';
        var rowsH = '';
        if (isLive) {
          var ord = Object.keys(liveD).map(function (k) { return liveD[k]; }).sort(function (a, b) { return (+a.position || 99) - (+b.position || 99); });
          ord.forEach(function (d, i) {
            rowsH += '<tr class="' + (match(d) ? 'me' : '') + (E && i === E ? ' bl' : '') + '"><td class="g">' + (i + 1) + '</td><td>' + vn(nameOf(d)) + esc(nameOf(d)) + '</td><td class="r">' +
              (E && i < E ? '<span class="bu">⬆' + (match(d) ? ' 범프권' : '') + '</span>' : E && i === E ? '<span class="og">범프까지 ' + esc(gapTxt(ord[E - 1], d)) + '</span>' : '') + '</td></tr>';
          });
          var me = ord.map(function (d, i) { return { d: d, i: i }; }).filter(function (x) { return match(x.d) && E && x.i < E; });
          if (me.length && up) rowsH += '<tr><td colspan="3" class="mnote">' + me.map(function (x) { return '지금 순위면 🔊 ' + esc(nameOf(x.d)) + ' → ' + esc(up.code) + '메인 <b>' + (up.rows.filter(function (r) { return !r.bump && !r.empty; }).length + x.i + 1) + '번 그리드</b>'; }).join('<br>') + '</td></tr>';
        } else if (m.done && !slots.length && !isLive && m.letter !== 'A') {
          rowsH = '<tr><td colspan="3" class="mnote">' + (m.res ? '<a href="' + esc(m.res) + '" target="_blank" rel="noopener">결과 보기 ▸</a>' : '') + '</td></tr>';
        } else {
          var lowerLive = lower && mainLive && mainLive.m === lower, lowOrd = lowerLive ? Object.keys(liveD).map(function (k) { return liveD[k]; }).sort(function (a, b) { return (+a.position || 99) - (+b.position || 99); }) : null;
          m.rows.forEach(function (r) {
            if (!r.bump && !r.empty) { rowsH += '<tr class="' + (voiceNames[nmKey(r.name)] ? 'me' : '') + '"><td class="g">' + r.pos + '</td><td>' + vn(r.name) + esc(r.name) + '</td><td class="r">' + (r.seed === '1' ? 'TQ' : '') + '</td></tr>'; return; }
            var j = slots.indexOf(r), guess = r.name || (lowOrd && lowOrd[j] ? nameOf(lowOrd[j]) : '');
            rowsH += '<tr class="emp' + (guess && voiceNames[nmKey(guess)] ? ' me' : '') + '"><td class="g">' + r.pos + '</td><td>⬆ ' + esc(lower ? lower.code : '') + '메인 ' + (j + 1) + '등' + (r.name ? ' — ' + vn(r.name) + esc(r.name) : guess ? ' 자리 — 예상: ' + vn(guess) + esc(guess) : ' 자리') + '</td><td></td></tr>';
          });
        }
        h += '<table class="mt2">' + rowsH + '</table></div>';
      });
    } else {
      var live = mainLive && mainLive.c === c && sc ? mainLiveLeg(sc) : null, S = mainStand(c, live), legs = [];
      for (var i = 0; i < Math.max(S.nLegs, S.done + (live ? 1 : 0)); i++) legs.push(i);
      h += '<div class="mnote">' + esc(md.ev) + ' · ⚡ 포인트 방식 · ' + (S.rule.src === 'ev' ? '<b>대회 규칙: 결과에서 읽음</b> (' + [1, 2, 3].map(function (p) { return p + '등 ' + S.rule.at(p) + '점'; }).join(' · ') + ' …, ' + (S.rule.low ? '적은' : '많은') + ' 순)' : '기본 규칙 1등 1점 · 2등 2점 … 적은 순 <span class="og">— A1이 끝나면 대회 규칙으로 바꿈</span>') +
        ' · ' + (S.nLegs >= 3 ? '좋은 ' + S.K + '레그 합산' : '레그 ' + S.nLegs + '번 모두 합산') + ' · 같으면 레그 전체 랩/시간</div>';
      h += '<div class="mcard' + (live ? ' live' : '') + '"><div class="mt">' + (c.letter || 'A') + '메인 종합 <small>' + (live ? (c.letter || 'A') + (S.li + 1) + ' <span class="ok">● 진행 중 — 지금 순위로 예상</span>' : S.done ? '레그 ' + S.done + '/' + S.nLegs + ' 끝남' : '아직 시작 전') + '</small></div>';
      h += '<table class="mt2"><tr><th class="g">#</th><th>선수</th>' + legs.map(function (i) { return '<th class="r' + (i === S.li ? ' ok' : '') + '">' + (c.letter || 'A') + (i + 1) + '</th>'; }).join('') + '<th class="r">합</th></tr>' +
        S.list.map(function (e, k) {
          return '<tr class="' + (voiceNames[nmKey(e.name)] ? 'me' : '') + '"><td class="g">' + (k + 1) + '</td><td>' + vn(e.name) + esc(e.name) + '</td>' +
            legs.map(function (i) { var v = e.legs[i]; return '<td class="r' + (e.est[i] ? ' ok' : '') + (v !== undefined && !e.use[i] ? ' x' : '') + '">' + (v === undefined ? '-' : v) + '</td>'; }).join('') +
            '<td class="r big">' + e.tot + '</td></tr>';
        }).join('') + '</table><div class="mnote">줄 그은 칸 = 버리는 레그</div>';
      if (live) live.filter(function (x) { return x.voice; }).forEach(function (x) {
        var G = mainGoals(c, live, x.name); if (!G) return;
        var cur = live.indexOf(x) + 1;
        h += '<div class="mgoal"><b>🔊 ' + esc(x.name) + ' 목표</b> <small>(다른 선수가 지금 순위로 끝난다고 보면 · 지금 ' + cur + '등)</small>' + G.map(function (g) {
          return '<div>' + ['🏆', '🥈', '🥉'][g.k - 1] + ' 종합 ' + g.k + '등: ' + (g.none ? '<span style="color:#ff9a9a">어려움</span>' : g.all ? '이미 <b class="ok">확정</b>' : g.p === 1 ? '이번 레그 <b>1등</b> 해야 함' : '<b>' + g.p + '등 안</b>이면 됨') + '</div>';
        }).join('') + '</div>';
      });
      h += '</div>';
    }
    if (h === mainSig && !force) return; mainSig = h;
    box.innerHTML = h;
  }
  function renderQual() {
    var box = $('vl_qual'); if (!box) return;
    var sc = SC(), R = qualRound(sc), cls = ((sc || {}).raceData || {}).className || pageText('#class .value') || '';
    if (!cfg.qualOn || cfg.raceOn === false || !R || !cls) { if (box.innerHTML) box.innerHTML = ''; qd.html = ''; qd.pred = {}; qd.tq = ''; return; }
    var key = location.host + '|' + nmKey(cls) + '|' + R;
    if (qd.key !== key) { qd = { key: key, at: 0, busy: false, ok: false, err: '', rounds: {}, html: '' }; }
    if (!qd.busy && Date.now() - qd.at > 60000) qualFetch(cls, R, key);
    if (!qd.ok) { if (box.innerHTML) box.innerHTML = ''; qd.html = ''; qd.pred = {}; qd.tq = ''; return; }
    var mode = cfg.qualMode === 'points' || cfg.qualMode === 'best' ? cfg.qualMode : (qd.hasPts ? 'points' : 'best');   /* auto: the event's own rule */
    var now = qualRank(mode === 'points' && R > 1 ? qualFill(qualEntries(sc, R, true), R) : qualEntries(sc, R, true), R, mode), before = qualRank(qualEntries(sc, R, false), R, mode), pos0 = {};
    before.forEach(function (e, i) { pos0[nmKey(e.name)] = i + 1; });
    /* for the 👤 big cards: predicted standing (and change) per driver, predicted TQ */
    var nowP = now;   /* v3.2.83: table, big card and voice all count the heats still to run with their best round */
    qd.pred = {}; qd.tq = nowP[0] && nowP[0].best ? nowP[0].name : '';
    nowP.forEach(function (e, i) { var p0 = pos0[nmKey(e.name)]; qd.pred[nmKey(e.name)] = { rank: e.best ? i + 1 : 0, chg: e.best && p0 ? p0 - (i + 1) : 0 }; });
    var rowCls = function (e) { return e.voice ? ' class="vl-qv"' : e.live ? ' class="vl-ql"' : ''; };
    var nmCell = function (e, tq) { return '<td class="vl-qn">' + (e.live ? '<i class="vl-qd"></i>' : '') + (e.voice ? MK() : '') + (tq ? '🏁 ' : '') + nmH(e.name) + (tq ? ' <small class="vl-qtq">TQ</small>' : '') + '</td>'; };
    var chg = function (e, i) { var p0 = pos0[nmKey(e.name)]; if (!p0 || p0 === i + 1) return '<td class="vl-qc">–</td>'; return p0 > i + 1 ? '<td class="vl-qc vl-qup">▲' + (p0 - i - 1) + '</td>' : '<td class="vl-qc vl-qdn">▼' + (i + 1 - p0) + '</td>'; };
    var qeC = function (e, n) { return e.est[n] ? (n === R && e.prevEst ? 'vl-qe2' : 'vl-qe') : ''; };   /* sky = best round so far, green = this heat's estimate */
    var ltCell = function (e, n, bold) { var v = e.r[n]; if (!v) return '<td class="vl-qw">' + (n === R && e.wait ? '대기' : '-') + '</td>'; var pe = n === R && e.prevEst; return '<td' + (e.est[n] ? ' class="' + qeC(e, n) + '"' : '') + '>' + (bold ? '<b>' + esc(v.s) + '</b>' : esc(v.s)) + (pe ? '<small>지난 최고 R' + e.prevEst + '</small>' : e.est[n] && bold ? '<small>예상</small>' : '') + '</td>'; };
    var rs = []; for (var n = 1; n <= R; n++) rs.push(n);
    var h, sum = '', mine = now.filter(function (e) { return e.voice; });
    /* wide screens: each table shows 10 places, the rest scrolls inside (CSS + fitWidths); the voice driver's row stays pinned at the bottom */
    var qsc = function (tbl, n) { return '<div class="vl-qsc">' + tbl + '</div>' + (n > 10 ? '<div class="vl-qmore">아래로 ' + (n - 10) + '명 더 — 표 안에서 스크롤</div>' : ''); };
    var qscIn = function (card, n) { var a = card.indexOf('<table class="vl-qt">'), b = card.lastIndexOf('</table>') + 8; return card.slice(0, a) + qsc(card.slice(a, b), n) + card.slice(b); };
    if (mode === 'best') {
      h = '<table class="vl-qt"><tr><th>예상</th><th>변동</th><th class="vl-qn">NAME</th><th>최고 기록</th><th class="vl-qn">라운드</th>' + rs.map(function (n) { return '<th>R' + n + '</th>'; }).join('') + '</tr>' +
        now.map(function (e, i) {
          return '<tr' + rowCls(e) + '><td class="vl-qp">' + (e.best ? i + 1 : '-') + '</td>' + chg(e, i) + nmCell(e, i === 0 && e.best) +
            (e.best ? '<td' + (e.est[e.bestN] ? ' class="vl-qe"' : '') + '><b>' + esc(e.best.s) + '</b>' + (e.est[e.bestN] ? '<small>예상</small>' : '') + '</td><td class="vl-qn">R' + e.bestN + '</td>' : '<td class="vl-qw">대기</td><td></td>') +
            rs.map(function (n) { return ltCell(e, n, false); }).join('') + '</tr>';
        }).join('') + '</table>';
      h = qsc(h, now.length);
      sum = mine.map(function (e) { var i = now.indexOf(e), p0 = pos0[nmKey(e.name)]; return esc(e.name) + ' 예상 ' + (e.best ? (i + 1) + '등' : '대기') + (p0 && e.best && p0 !== i + 1 ? (p0 > i + 1 ? ' ▲' + (p0 - i - 1) : ' ▼' + (i + 1 - p0)) : ''); }).join(' · ');
    } else {
      var rr = now.filter(function (e) { return e.r[R]; }).sort(function (a, b) { return ltCmp(a.r[R], b.r[R]); }).concat(now.filter(function (e) { return !e.r[R]; }));
      var PR = ptsRule();
      var t1 = '<div class="vl-qs"><div class="vl-qsh">이번 라운드 예상 <small>— ' + R + '라운드 · 모든 선수 랩/시간 순 → 포인트</small></div><table class="vl-qt"><tr><th>순위</th><th class="vl-qn">NAME</th><th>랩/시간</th><th>포인트</th></tr>' +
        rr.map(function (e, i) { var w = !e.r[R]; return '<tr' + rowCls(e) + (w ? ' style="color:#777"' : '') + '><td class="vl-qp">' + (w ? '-' : i + 1) + '</td>' + nmCell(e, false) + ltCell(e, R, false) + '<td class="' + qeC(e, R) + '"><b>' + (w ? '-' : e.pts[R] + '점') + '</b></td></tr>'; }).join('') + '</table></div>';
      var t2 = '<div class="vl-qs"><div class="vl-qsh">포인트 합계 예상 순위 <small>— 합계 ' + (PR.low ? '적은' : '많은') + ' 순' + (PR.best ? ' · 좋은 ' + PR.best + '라운드만' : '') + ' · 동점이면 최고 랩/시간</small></div><table class="vl-qt"><tr><th>예상</th><th>변동</th><th class="vl-qn">NAME</th>' + rs.map(function (n) { return '<th>R' + n + '</th>'; }).join('') + '<th>합계</th><th>최고 기록</th></tr>' +
        now.map(function (e, i) {
          var has = Object.keys(e.pts).length, tie = has && !e.wait && now.filter(function (x) { return Object.keys(x.pts).length && !x.wait && x.tot === e.tot; });
          var tieTxt = tie && tie.length > 1 ? '<small class="vl-qtie">동점 ' + e.tot + ' → ' + (tie.some(function (x) { return x !== e && tbKey(x) === tbKey(e); }) ? '기록' : '포인트') + ' ' + (tie.indexOf(e) + 1) + '등</small>' : '';
          return '<tr' + rowCls(e) + '><td class="vl-qp">' + (has ? i + 1 : '-') + '</td>' + chg(e, i) + nmCell(e, i === 0 && has) +
            rs.map(function (n) { return e.pts[n] !== undefined ? '<td class="' + qeC(e, n) + (e.drop && e.drop[n] ? ' vl-qx' : '') + '"' + (e.drop && e.drop[n] ? ' title="합계에 안 들어감 (좋은 ' + qd.bestN + '라운드만)"' : '') + '>' + e.pts[n] + '</td>' : '<td class="vl-qw">' + (n === R ? '대기' : '-') + '</td>'; }).join('') +
            '<td><b>' + (has ? e.tot + (e.wait ? '+' : '') : '-') + '</b></td><td>' + (e.best ? esc(e.best.s) : '-') + tieTxt + '</td></tr>';
        }).join('') + '</table></div>';
      h = '<div class="vl-qpair">' + qscIn(t1, rr.length) + qscIn(t2, now.length) + '</div>';
      sum = mine.map(function (e) { var i = now.indexOf(e), j = rr.indexOf(e), p0 = pos0[nmKey(e.name)]; return esc(e.name) + ' ' + R + '라운드 ' + (e.r[R] ? (j + 1) + '등(' + e.pts[R] + '점)' : '대기') + ' → 합계 예상 ' + (Object.keys(e.pts).length ? (i + 1) + '등' : '-') + (p0 && p0 !== i + 1 ? (p0 > i + 1 ? ' ▲' + (p0 - i - 1) : ' ▼' + (i + 1 - p0)) : ''); }).join(' · ');
    }
    /* folded: the predicted TQ always, then every voice driver, one per row at table size */
    var foldRows = '', tq = now[0] && (mode === 'points' ? Object.keys(now[0].pts).length : now[0].best) ? now[0] : null;
    var rrF = mode === 'points' ? now.filter(function (e) { return e.r[R]; }).sort(function (a, b) { return ltCmp(a.r[R], b.r[R]); }) : null;
    var foldRow = function (e, isTq) {
      var i = now.indexOf(e), p0 = pos0[nmKey(e.name)], ch = p0 && p0 !== i + 1 ? (p0 > i + 1 ? '<td class="vl-qup">▲' + (p0 - i - 1) + '</td>' : '<td class="vl-qdn">▼' + (i + 1 - p0) + '</td>') : '<td class="vl-qc">–</td>';
      var nm = '<td class="vl-qn">' + (isTq ? '<span class="vl-qtqb">TQ</span>' : '') + (e.live ? '<i class="vl-qd"></i>' : '') + (e.voice ? MK() : (isTq ? '🏁 ' : '')) + nmH(e.name) + '</td>';
      var body;
      if (mode === 'points') {
        var j = rrF.indexOf(e);
        body = '<td>' + R + '라운드 ' + (e.r[R] ? '<b class="vl-qbig">' + (j + 1) + '등</b> <span class="' + (e.est[R] ? 'vl-qg' : '') + '">' + e.pts[R] + '점</span>' : '<span class="vl-qw">대기</span>') + '</td>' +
          '<td>→ 합계 예상 ' + (Object.keys(e.pts).length ? '<b class="vl-qbig">' + (i + 1) + '등</b>' + (isTq && !e.voice ? ' · ' + e.tot : '') : '-') + '</td>';
      } else {
        body = '<td>예상 ' + (e.best ? '<b class="vl-qbig">' + (i + 1) + '등</b>' : '<span class="vl-qw">대기</span>') + '</td><td>' + (e.best ? esc(e.best.s) + (e.est[e.bestN] ? ' <span class="vl-qg">예상</span>' : '') : '<span class="vl-qw">대기</span>') + '</td>';
      }
      return '<tr class="' + (e.voice ? 'vl-qv' : isTq ? 'vl-qtqr' : '') + '">' + nm + body + ch + '</tr>';
    };
    if (tq) foldRows += foldRow(tq, true);
    mine.forEach(function (e) { if (e !== tq) foldRows += foldRow(e, false); });
    var open = cfg.qualOpen !== false;
    var html = '<div class="vl-qbox' + (open ? ' vl-qo' : '') + '"><div class="vl-qh" data-qt="1"><span class="vl-qar">' + (open ? '▾' : '▸') + '</span><b class="vl-qtt">🏆 예선 순위</b><span class="vl-qm vl-qm-' + mode + '">' + (mode === 'points' ? '포인트' : '베스트 랩/시간') + '</span>' +
      '<span class="vl-qi">' + esc(cls) + ' · ' + R + '라운드' + (open ? ' · ' + now.length + '명' : '') + '</span><span class="vl-qb">' + (open ? '숨기기' : '보기') + '</span></div>' +
      (!open && foldRows ? '<table class="vl-qt vl-qfold">' + foldRows + '</table>' : '') +
      (open ? h + '<div class="vl-qsrc">' + (mode === 'points' ? (function () { var r = ptsRule(); return '포인트 규칙: ' + (r.src === 'event' ? '이 대회(LiveRC Qual Points)' : '기본 — 1라운드 결과가 올라오면 대회 규칙으로 자동 변경') + ' · ' + r.txt + ' · ' + (r.low ? '적은' : '많은') + ' 순' + (r.best ? ' · 좋은 ' + r.best + '/' + (qd.ofN || '?') + '라운드 합산(회색 취소선 = 제외)' : '') + '<br>'; })() + '초록 숫자 = 지금 레이스 기록으로 예상한 값 · 하늘색 = 이번 라운드를 아직 안 뛴 선수의 지난 최고 라운드 기록 · 대기 = 이번 라운드 아직 안 뜀(합계 뒤 +)' : '최고 기록 = 모든 예선 라운드 중 가장 좋은 랩/시간 · 지금 뛰는 선수는 예상 기록 반영') + ' · 변동 = 이번 레이스 시작 전과 비교' + (qd.err ? ' · ⚠ ' + esc(qd.err) : '') + '</div>' : '') + '</div>';
    if (html !== qd.html) {
      var st = [].map.call(box.querySelectorAll('.vl-qsc'), function (e) { return e.scrollTop; });   /* live updates must not jump the list back to the top */
      qd.html = html; box.innerHTML = html;
      try { fitWidths(); } catch (e) {}
      [].forEach.call(box.querySelectorAll('.vl-qsc'), function (e, k) { if (st[k]) e.scrollTop = st[k]; });
    }
  }
  /* running time of the lap in progress: green, orange within liveSec of the driver's best, red past the best; stops when the race is over */
  function liveOf(k) {
    if (rs && rs.fin && rs.fin[k]) return { t: cfg.finOn !== false ? '🏁' : '', c: '' };
    var t0 = lastCross[k], sc = SC(), d = null; if (!t0 || !sc) return { t: '', c: '' };
    list(sc.driverData).some(function (x) { if (keyOf(x) === k) { d = x; return true; } return false; }); if (!d || !(+d.laps > 0)) return { t: '', c: '' };   /* 0 laps: a crossing from an earlier race doesn't count */
    var t = (Date.now() - t0) / 1000, best = siteFast(d), ns = +cfg.liveSec; if (!(ns >= 0)) ns = 2;
    return { t: fmtRun(t), c: best > 0 && t > best ? (cfg.liveOver || '#ff5252') : best > 0 && t >= best - ns ? (cfg.liveNear || '#ffa94d') : (cfg.liveOk || '#3ddc84') };
  }
  function liveSpan(k, tag) { var v = liveOf(k); return '<' + tag + ' class="lt" data-lt="' + esc(k) + '"' + (v.c ? ' style="color:' + v.c + '"' : '') + '>' + v.t + '</' + tag + '>'; }
  function fmtRun(t) { var m = Math.floor(t / 60), r = t - m * 60; return m + ':' + (r < 10 ? '0' : '') + r.toFixed(1); }
  function updLive() {
    if (cfg.raceOn === false || cfg.lapLive === false || cfg.tab !== 'board') return;
    if ($('vl_hold') && $('vl_hold').style.display === 'flex') return;
    var els = root.querySelectorAll('#vl_rb .lt[data-lt]'); if (!els.length) return;
    var sc = SC(), st = String(((sc || {}).raceData || {}).raceStatus || '');
    if (/complete|finish|stop|ended/i.test(st)) return;
    var byKey = {}; if (sc && sc.driverData) list(sc.driverData).forEach(function (d) { byKey[keyOf(d)] = d; });
    var now = Date.now(), ns = +cfg.liveSec; if (!(ns >= 0)) ns = 2;
    els.forEach(function (el) {
      var k = el.getAttribute('data-lt'), t0 = lastCross[k], d = byKey[k];
      if (!t0 || !d || !(+d.laps > 0) || (rs && rs.fin[k])) { el.textContent = rs && rs.fin[k] && cfg.finOn !== false ? '🏁' : ''; el.style.color = ''; return; }   /* finished: the clock stops; not known yet: blank */
      var t = (now - t0) / 1000, best = siteFast(d);
      el.textContent = fmtRun(t);
      el.style.color = best > 0 && t > best ? (cfg.liveOver || '#ff5252') : best > 0 && t >= best - ns ? (cfg.liveNear || '#ffa94d') : (cfg.liveOk || '#3ddc84');
    });
  }


  /* ---------- practice history (📊 연습 기록) ----------
     LiveRC practice pages on the same site:
       /practice/?d=YYYY-MM                      → dates in that month that have sessions
       /practice/?p=session_list&d=YYYY-MM-DD    → every session that day (driver, class (transponder), start, laps, length, fast, avg)
       /practice/?p=view_session&id=N            → one session (Top 3 Consec)
     Past days never change, so they are cached in localStorage. */
  var PK = 'vlPracCache';
  var pc = { days: {}, months: {}, t3: {} };
  try { var pcs = JSON.parse(localStorage.getItem(PK) || 'null'); if (pcs && pcs.days) pc = pcs; } catch (e) {}
  if (!pc.t3) pc.t3 = {}; if (!pc.cons) pc.cons = {}; if (!pc.laps || pc.lv !== 2) { pc.laps = {}; pc.lv = 2; }   /* v2: lap validity kept */
  function pcSave() {
    var dk = Object.keys(pc.days).sort();
    while (dk.length > 150) delete pc.days[dk.shift()];   /* keep the newest 150 days */
    try { localStorage.setItem(PK, JSON.stringify(pc)); }
    catch (e) { pc.days = {}; try { localStorage.setItem(PK, JSON.stringify(pc)); } catch (e2) {} }
  }
  var PCOL = ['#ff7a1a', '#4fc3f7', '#3ddc84', '#ff7a7a', '#d27cff', '#ffa94d', '#8bd3c7', '#f06292', '#c5e1a5', '#b0bec5'];
  var prac = { rows: [], lseq: 0, aseq: 0, loaded: '', busy: false };
  function ymd(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function todayS() { return ymd(new Date()); }
  function addDays(s, n) { var d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return ymd(d); }
  function getDoc(path) {
    return fetch(location.origin + path, { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then(function (h) { return new DOMParser().parseFromString(h, 'text/html'); });
  }
  function pool(items, n, fn, onStep) {   /* run fn over items with n at a time */
    var i = 0, done = 0;
    return new Promise(function (res) {
      if (!items.length) return res();
      function next() {
        if (i >= items.length) return;
        var it = items[i++];
        Promise.resolve().then(function () { return fn(it); }).catch(function () {}).then(function () {
          done++; if (onStep) onStep(done, items.length);
          if (done === items.length) res(); else next();
        });
      }
      for (var k = 0; k < Math.min(n, items.length); k++) next();
    });
  }
  function parseDay(doc) {
    var out = [];
    doc.querySelectorAll('table.practice_session_list tbody tr').forEach(function (tr) {
      var td = tr.children; if (td.length < 4) return;
      var a = td[0].querySelector('a'), sm = td[0].querySelector('small');
      var id = a && (a.getAttribute('href').match(/id=(\d+)/) || [])[1]; if (!id) return;
      var cls = sm ? sm.textContent.trim() : '', tp = (cls.match(/\((\d+)\)\s*$/) || [])[1] || '';
      var hid = td[1].querySelector('.hidden');
      var lp = td[2].innerHTML.split(/<br\s*\/?>/i).map(function (x) { return x.replace(/<[^>]*>/g, '').trim(); });
      var fa = td[3].textContent.match(/Fast:\s*([\d:.]+)/), av = td[3].textContent.match(/Avg:\s*([\d:.]+)/);
      out.push([id, a.textContent.trim(), cls.replace(/\s*\(\d+\)\s*$/, ''), tp, hid ? hid.textContent.trim() : '', +lp[0] || 0, lp[1] || '', fa ? fa[1] : '', av ? av[1] : '']);
    });
    return out;
  }
  function monthsBetween(f, t) {
    var out = [], y = +f.slice(0, 4), m = +f.slice(5, 7), ty = +t.slice(0, 4), tm = +t.slice(5, 7);
    while (y < ty || (y === ty && m <= tm)) { out.push(y + '-' + ('0' + m).slice(-2)); m++; if (m > 12) { m = 1; y++; } }
    return out;
  }
  function pstat(msg, frac) {
    $('vl_pstat').innerHTML = esc(msg) + (frac >= 0 ? '<div class="bar"><i style="width:' + Math.round(frac * 100) + '%"></i></div>' : '');
  }
  function setRange(r) {
    var t = todayS(), f;
    if (r === 'm') f = t.slice(0, 8) + '01'; else if (r === 't') f = t; else f = addDays(t, -(+r - 1));
    $('vl_pf').value = f; $('vl_pt').value = t;
    cfg.pracFrom = f; cfg.pracTo = t; save();
  }
  function pracOpen() {
    if (prac.loaded && prac.rows.length && lxP()) setTimeout(pracAnalyze, 0);   /* the driver may have changed in another tab */
    if (!$('vl_pf').value) {
      $('vl_pf').value = cfg.pracFrom || addDays(todayS(), -29);
      $('vl_pt').value = cfg.pracTo || todayS();
    }
    if (!prac.loaded && !prac.busy) pracLoad();
  }
  function pracLoad() {
    var f = $('vl_pf').value, t = $('vl_pt').value;
    if (!f || !t) { pstat('기간을 선택하세요.'); return; }
    if (f > t) { var x = f; f = t; t = x; $('vl_pf').value = f; $('vl_pt').value = t; }
    cfg.pracFrom = f; cfg.pracTo = t; save();
    var seq = ++prac.lseq, today = todayS(), curMonth = today.slice(0, 7);
    prac.busy = true; $('vl_pload').disabled = true;
    var months = monthsBetween(f, t), dates = [];
    pstat('날짜 목록 확인 중…', 0);
    pool(months, 3, function (ym) {
      if (ym < curMonth && pc.months[ym]) { dates = dates.concat(pc.months[ym]); return; }
      return getDoc('/practice/?d=' + ym).then(function (doc) {
        var ds = {};
        doc.querySelectorAll('a[href*="session_list&d="]').forEach(function (a) { var m = a.getAttribute('href').match(/d=(\d{4}-\d{2}-\d{2})/); if (m && m[1].slice(0, 7) === ym) ds[m[1]] = 1; });
        var list = Object.keys(ds).sort();
        if (ym < curMonth) pc.months[ym] = list;
        dates = dates.concat(list);
      });
    }).then(function () {
      if (seq !== prac.lseq) return;
      dates = dates.filter(function (d) { return d >= f && d <= t; }).sort();
      var need = dates.filter(function (d) { return !(d < today && pc.days[d]); });
      var fresh = {};
      pstat('세션 목록 불러오는 중… (' + dates.length + '일)', 0);
      return pool(need, 3, function (d) {
        return getDoc('/practice/?p=session_list&d=' + d).then(function (doc) {
          var rows = parseDay(doc); fresh[d] = rows;
          if (d < today) pc.days[d] = rows;
        });
      }, function (n, all) { if (seq === prac.lseq) pstat('세션 목록 불러오는 중… ' + n + '/' + all + '일', n / all); })
        .then(function () {
          if (seq !== prac.lseq) return;
          pcSave();
          var rows = [];
          dates.forEach(function (d) { (fresh[d] || pc.days[d] || []).forEach(function (r) { rows.push(r); }); });
          prac.rows = rows; prac.loaded = f + '~' + t; deskPrac();
          pstat(dates.length ? f + ' ~ ' + t + ' · 연습한 날 ' + dates.length + '일 · 세션 ' + rows.length + '개' : f + ' ~ ' + t + ' 기간에 연습 기록이 없습니다.');
          renderDrivers(); pracAnalyze();
        });
    }).catch(function (e) { pstat('불러오기 실패: ' + e.message + ' (LiveRC 페이지에서 실행 중인지 확인하세요)'); })
      .then(function () { if (seq === prac.lseq) { prac.busy = false; $('vl_pload').disabled = false; } });
  }
  function driverStats() {
    var by = {};
    prac.rows.forEach(function (r) {
      var o = by[r[1]] || (by[r[1]] = { name: r[1], n: 0, tps: {} });
      o.n++; if (r[3]) o.tps[r[3]] = 1;
    });
    return Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return a.name.localeCompare(b.name, 'ko'); });
  }
  function selColor(name) { var i = cfg.pracSel.indexOf(name); return i < 0 ? '' : PCOL[i % PCOL.length]; }
  function renderDrivers() {
    if (lxP()) return renderPersons();
    var ds = driverStats(), q = ($('vl_pq').value || '').trim();
    $('vl_pselbox').style.display = ds.length ? '' : 'none';
    var present = {}; ds.forEach(function (d) { present[d.name] = 1; });
    $('vl_pcnt').textContent = cfg.pracSel.length ? cfg.pracSel.length + '명 선택' : '';
    $('vl_pclr').disabled = !cfg.pracSel.length;
    $('vl_pdrv').innerHTML = ds.filter(function (d) {
      return !q || kmatch(d.name, q) || kmatch(Object.keys(d.tps).join(' '), q);
    }).map(function (d) {
      var on = cfg.pracSel.indexOf(d.name) >= 0, tp = Object.keys(d.tps);
      return '<button class="dch' + (on ? ' on' : '') + '" data-n="' + esc(d.name) + '" title="' + esc(d.name) + '">' +
        '<span class="sw" style="background:' + (on ? selColor(d.name) : 'transparent') + ';border:1px solid ' + (on ? 'transparent' : '#44444c') + '"></span>' +
        '<span class="nm">' + esc(d.name) + '</span><span class="tp">' + (tp.length ? '#' + esc(tp.join(', #')) : '폰더 번호 없음') + '</span><small>세션 ' + d.n + '</small>' +
        '<span class="vl-fv' + (isFav(d.name) ? ' on' : '') + '" data-fav="' + esc(d.name) + '" title="즐겨찾기">' + (isFav(d.name) ? '★' : '☆') + '</span></button>';
    }).join('') || '<div style="color:#888;font-size:13px;padding:6px">검색 결과가 없습니다.</div>';
    var f = cfg.favs || [];
    $('vl_pfav').innerHTML = f.length ? '★ 즐겨찾기 ' + f.map(function (n) { return '<button data-pf="' + esc(n) + '" class="' + (cfg.pracSel.indexOf(n) >= 0 ? 'on' : '') + (present[n] ? '' : ' na') + '"' + (present[n] ? '' : ' title="이 기간에 기록 없음"') + '>' + esc(n) + '</button>'; }).join('') : '';
  }
  function renderPersons() {
    var q = ($('vl_pq').value || '').trim(), P = {}, order = [];
    prac.rows.forEach(function (r) { var x = splitName(r[1]), k = nmKey(x.p); if (!P[k]) { P[k] = { p: x.p, n: 0, cars: {} }; order.push(k); } P[k].n++; if (x.c) P[k].cars[x.c.toLowerCase()] = P[k].cars[x.c.toLowerCase()] || x.c; });
    $('vl_pselbox').style.display = order.length ? '' : 'none';
    var cur = myName() ? pKey(myName()) : '';
    order.sort(function (a, b) { return nmSort(P[a].p, P[b].p); });
    $('vl_pdrv').innerHTML = order.filter(function (k) { return !q || kmatch(P[k].p, q); }).map(function (k) {
      var x = P[k], cs = Object.keys(x.cars).map(function (c) { return x.cars[c]; });
      return '<button class="dch' + (k === cur ? ' on' : '') + '" data-n="' + esc(x.p) + '"><span class="sw" style="background:' + (k === cur ? '#ff7a1a' : 'transparent') + ';border:1px solid ' + (k === cur ? 'transparent' : '#44444c') + '"></span><span class="nm">' + esc(x.p) + '</span><span class="tp">' + (cs.length > 1 ? '차 ' + cs.length + '대' : esc(cs[0] || '')) + '</span><small>세션 ' + x.n + '</small></button>';
    }).join('') || '<div style="color:#888;font-size:13px;padding:6px">검색 결과가 없습니다.</div>';
    if (cur && !q) $('vl_pdrv').insertAdjacentHTML('afterbegin', '<button class="dch vl-pdx" data-n=""><span class="sw" style="background:transparent;border:0"></span><span class="nm">✕ 선택 해제 (' + esc(pName(myName())) + ')</span><span class="tp"></span><small></small></button>');
    try { var hs = $('vl_pselbox').querySelector('.sub > span'); if (hs && hs.firstChild) hs.firstChild.nodeValue = '선수 고르기 · 고른 선수를 다시 누르면 해제 '; } catch (e) {}
    $('vl_pcnt').textContent = ''; $('vl_pfav').innerHTML = '';
  }
  function hms(sec) {
    sec = Math.round(sec || 0);
    var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s2 = sec % 60;
    return h ? h + '시간 ' + m + '분' : (m ? m + '분 ' + s2 + '초' : s2 + '초');
  }
  function lxP() { return root.classList.contains('vl-lx') || root.classList.contains('vl-pit'); }
  function pracAnalyze() {
    var lxm = lxP(), inSel = function (r, n) { return lxm ? pKey(r[1]) === pKey(n) : r[1] === n; };
    var sel = cfg.pracSel.filter(function (n) { return prac.rows.some(function (r) { return inSel(r, n); }); });
    if (lxm) sel = myName() ? [myName()] : [];   /* LAP X: the driver picked anywhere */
    pchip(sel[0]);
    try { ppChip(); } catch (e) {}
    if (!sel.length && lxm && prac.rows.length) { prac.aseq++; prac.aBusy = false; prac.sum = ''; pallDraw(true); return; }   /* v3.2.77: everyone of the day */
    if (!sel.length) { $('vl_pres').innerHTML = prac.rows.length ? '<div style="color:#888;font-size:13px;padding:8px 2px">위에서 선수 버튼을 누르면 기록을 정리해서 보여줍니다.</div>' : ''; return; }
    prac.aBusy = false; var seq = ++prac.aseq, rows = prac.rows.filter(function (r) { return sel.some(function (n) { return inSel(r, n); }); });
    var need = rows.filter(function (r) { return pc.t3[r[0]] === undefined || pc.cons[r[0]] === undefined || pc.laps[r[0]] === undefined; }).map(function (r) { return r[0]; });
    function draw() { if (seq === prac.aseq) renderPractice(sel, rows); }
    if (!need.length) return draw();
    draw();
    prac.aBusy = true; pstat('세션 기록(Top 3 · Consistency · 랩타임) 불러오는 중… 0/' + need.length, 0);
    var last = Date.now();
    pool(need, 4, function (id) {
      return pcFetch(id);
    }, function (n, all) {
      if (seq !== prac.aseq) return;
      pstat('세션 기록(Top 3 · Consistency · 랩타임) 불러오는 중… ' + n + '/' + all, n / all);
      if (Date.now() - last > 1500) { last = Date.now(); draw(); }
    }).then(function () {
      if (seq !== prac.aseq) return;
      prac.aBusy = false; prac.sum = ''; pcSave(); draw(); deskPrac();
      if (!prac.sum) pstat(prac.loaded.replace('~', ' ~ ') + ' · 세션 ' + prac.rows.length + '개 중 선택한 선수 ' + rows.length + '개');
    });
  }
  /* one practice session page → Top 3 · Consistency · laps (pc cache) */
  function pcFetch(id) {
      return getDoc('/practice/?p=view_session&id=' + id).then(function (doc) {
        var v = '';
        doc.querySelectorAll('table tr').forEach(function (tr) { var th = tr.querySelector('th'), td = tr.querySelector('td'); if (th && td && /Top\s*3\s*Consec/i.test(th.textContent)) v = td.textContent.trim(); });
        pc.t3[id] = v;
        /* Consistency (%) sits with the averages; read the first "N%" after the word, whatever the table layout */
        var cells = [].map.call(doc.querySelectorAll('th,td'), function (c) { return c.textContent.replace(/\s+/g, ' ').trim(); }).join(' | ');
        var cm = (cells + ' | ' + (doc.body ? doc.body.innerText || '' : '')).match(/Consistency[^%]{0,300}?(?:^|[\s|:])(\d+(?:\.\d+)?)\s*%/i);
        pc.cons[id] = cm ? cm[1] : '';
        var lm = [].map.call(doc.querySelectorAll('script'), function (sc) { return sc.textContent; }).join('\n').match(/lapsObj\s*=\s*(\[[\s\S]*?\])\s*;/), la = [];
        try { if (lm) la = JSON.parse(lm[1]).map(function (x) { var v = Math.round(parseFloat(x.lap_time) * 1000) / 1000; return v > 0 ? (x.is_valid === '0' || x.is_valid === 0 ? -v : v) : 0; }).filter(function (v) { return v; }); } catch (e2) {}   /* invalid (*) laps stored negative */
        pc.laps[id] = la;
      });
  }
  function f3(v) { return v > 0 ? v.toFixed(3) : '-'; }
  function lineChart(series, title, fmt, timeAxis, width) {
    fmt = fmt || fmtS;
    var pts = []; series.forEach(function (s) { s.pts.forEach(function (p) { pts.push(p); }); });
    if (!pts.length) return '<div style="color:#888;font-size:12px;padding:6px 0">' + esc(title) + ': 데이터 없음</div>';
    var W2 = width || 720, H = width ? 250 : 230, L = 58, R = 14, T = 12, B = 30;
    var xs = pts.map(function (p) { return p.x; }), ys = pts.map(function (p) { return p.y; });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs);
    if (x0 === x1) { var padX = timeAxis ? 1800000 : 86400000; x0 -= padX; x1 += padX; }
    var y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), pad = Math.max((y1 - y0) * 0.12, 0.05); y0 -= pad; y1 += pad;
    var X = function (x) { return L + (x - x0) / (x1 - x0) * (W2 - L - R); }, Y = function (y) { return T + (y - y0) / (y1 - y0) * (H - T - B); };  /* faster (smaller) is higher up */
    var g = '';
    for (var i = 0; i <= 4; i++) { var yv = y0 + (y1 - y0) * i / 4, yy = Y(yv); g += '<line x1="' + L + '" x2="' + (W2 - R) + '" y1="' + yy + '" y2="' + yy + '" stroke="#26262c"/><text x="' + (L - 6) + '" y="' + (yy + 4) + '" fill="#888" font-size="11" text-anchor="end">' + fmt(yv) + '</text>'; }
    var nx = timeAxis ? 6 : Math.min(6, Math.max(2, Math.round((x1 - x0) / 86400000) + 1));
    for (var j = 0; j < nx; j++) {
      var xv = x0 + (x1 - x0) * j / (nx - 1), d = new Date(xv);
      var lab = timeAxis ? d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2) : (d.getMonth() + 1) + '/' + d.getDate();
      g += '<text x="' + X(xv) + '" y="' + (H - 10) + '" fill="#888" font-size="11" text-anchor="middle">' + lab + '</text>';
    }
    series.forEach(function (s) {
      if (!s.pts.length) return;
      var path = s.pts.map(function (p, k) { return (k ? 'L' : 'M') + X(p.x).toFixed(1) + ' ' + Y(p.y).toFixed(1); }).join(' ');
      g += '<path d="' + path + '" fill="none" stroke="' + s.color + '" stroke-width="2"/>';
      s.pts.forEach(function (p) { g += '<circle cx="' + X(p.x).toFixed(1) + '" cy="' + Y(p.y).toFixed(1) + '" r="3.5" fill="' + s.color + '"><title>' + esc(s.name + ' · ' + p.label + ' · ' + fmt(p.y)) + '</title></circle>'; });
    });
    return '<svg viewBox="0 0 ' + W2 + ' ' + H + '" role="img" aria-label="' + esc(title) + '">' + g + '</svg>';
  }
  /* session-list columns (order / show set in the settings tab) */
  var PCDEF = { d: { ko: '시간 (원본 세션 링크)', fixed: 1 }, l: { ko: '랩 수' }, st: { ko: '세션 시간' }, b: { ko: '베스트 랩' }, t3: { ko: 'Top 3 Consec' },
    pj: { ko: 'N분 예상 (설정한 시간에 몇 랩 · 몇 분 몇 초)' }, a: { ko: '평균 랩' }, c: { ko: 'Consistency' } };
  var PCDEFAULT = ['d', 'l', 'st', 'b', 't3', 'pj', 'a', 'c'];
  function pcolOrder() {
    var o = (cfg.pcolOrder || PCDEFAULT).filter(function (k) { return PCDEF[k]; });
    PCDEFAULT.forEach(function (k) { if (o.indexOf(k) < 0) o.push(k); });
    return o;
  }
  function pcolHead(k) { return { d: '시간', l: '랩', st: '세션 시간', b: '베스트', t3: 'Top 3', pj: (+cfg.projMin || 5) + '분 예상', a: '평균', c: 'Consistency' }[k]; }
  function renderPColList() {
    var o = pcolOrder(), hide = cfg.pcolHide || {};
    $('vl_pcols').innerHTML = o.map(function (k, i) {
      var d = PCDEF[k], show = d.fixed || !hide[k];
      return '<div class="cr' + (show ? '' : ' off') + '"><input type="checkbox" data-pshow="' + k + '"' + (show ? ' checked' : '') + (d.fixed ? ' disabled title="항상 표시"' : '') + '>' +
        '<span class="cl">' + d.ko + '</span>' +
        '<button data-pmv="-1" data-k="' + k + '"' + (i === 0 ? ' disabled' : '') + ' title="왼쪽으로">▲</button>' +
        '<button data-pmv="1" data-k="' + k + '"' + (i === o.length - 1 ? ' disabled' : '') + ' title="오른쪽으로">▼</button></div>';
    }).join('');
  }
  /* "N minutes" projection from a session's own lap times, counted from the start of the session like a race:
     add the laps in order until the total first reaches N minutes (the lap that crosses after the time is up counts).
     Only those laps are used — nothing after the projected lap count. Left out: laps LiveRC marks invalid (*), and —
     only if chosen in the settings (cfg.projOut %) — laps that far from the typical lap. If the session ends first,
     the laps it has give the average for an estimate marked ≈ (all of them lie before the projected lap count). */
  var projC = {};
  function projOf(id) {
    var laps = pc.laps[id]; if (laps === undefined) return undefined;
    var T = (+cfg.projMin || 5) * 60, ck = id + '|' + T; if (projC[ck]) return projC[ck];
    var clean = laps.filter(function (x) { return x > 0; });
    if (clean.length) { var srt = clean.slice().sort(function (x, y) { return x - y; }), lim = srt[Math.floor((srt.length - 1) / 2)] * 2; clean = clean.filter(function (x) { return x < lim; }); }   /* a lap lost (twice the middle lap) doesn't count */
    if (!clean.length) return (projC[ck] = null);
    var sum = 0;
    for (var i = 0; i < clean.length; i++) { sum += clean[i]; if (sum >= T) return (projC[ck] = { n: i + 1, t: sum }); }
    var a = sum / clean.length, n = Math.floor(T / a) + 1;
    return (projC[ck] = { n: n, t: n * a, est: true });
  }
  function fmtProj(p) { return p ? (p.est ? '≈' : '') + p.n + '랩 ' + Math.floor(p.t / 60) + '분 ' + (p.t % 60).toFixed(3) + '초' : '-'; }
  /* one session's laps, top to bottom, coloured against the session's best lap, with a chart beside them.
     laps: signed numbers (negative = invalid on LiveRC, shown grey with *) */
  function lapCols() { return { B: cfg.lapBest || '#d27cff', N: cfg.lapNear || '#3ddc84', F: cfg.lapFar || '#ffa94d', dev: +cfg.lapDev || 0.5 }; }
  /* list.best (race board): LiveRC's own fast lap (F:) — a very short first lap (start right at the line) must not become the best */
  /* shortest real lap: a "lap" shorter than this is the start-line crossing (0.9 s right after the start), not a lap */
  function lapLo(list) { var g = list.filter(function (x) { return x.v > 0; }).map(function (x) { return x.v; }).sort(function (a, b) { return a - b; }), med = g.length ? g[Math.floor(g.length / 2)] : 0; return Math.max(3, med * 0.5, list.best > 0 ? list.best - 0.0005 : 0); }
  function lapBest(list) { if (list.best > 0) return list.best; var lo = lapLo(list), g = list.filter(function (x) { return x.v >= lo; }).map(function (x) { return x.v; }); return g.length ? Math.min.apply(null, g) : NaN; }
  function lapCol(v, best, C) { if (v < 0) return '#777'; var d = v - best; if (d < -0.0005) return '#777';   /* shorter than LiveRC's fast lap: not counted */ return d < 0.0005 ? C.B : (d <= C.dev + 1e-9 ? C.N : C.F); }
  /* laps top to bottom: lap · time · gap to the best (best purple, within the set seconds green, more orange, invalid grey) */
  /* pos: also the position each lap was completed in (heats / mains) — up green, down red */
  /* projected result of a race of D seconds, as seen when lap i was completed (no LiveRC pace):
     race time at that crossing + the average of the last 3 laps (laps more than 2 s off the best left out) until the clock runs out, then the lap that crosses the line */
  function projAt(list, i, D, best) {
    var x = list[i]; if (!x || !(D > 0)) return null;
    var T = x.e > 0 ? x.e : 0; if (!T) for (var k = 0; k <= i; k++) T += Math.abs(list[k].v) || 0;
    if (!(T > 0)) return null;
    var ok = [], lim = best > 0 ? best + 2 : Infinity, lo = lapLo(list.slice(0, i + 1));
    for (var j = i; j >= 0 && ok.length < 3; j--) { var v = list[j].v; if (v > 0 && v >= lo && v <= lim && !(best > 0 && v < best - 0.0005)) ok.push(v); }
    if (!ok.length && !(Math.abs(x.v) >= lo)) return null;   /* only the start-line crossing so far */
    var a = ok.length ? ok.reduce(function (t, v) { return t + v; }, 0) / ok.length : Math.abs(x.v);
    if (!(a > 0)) return null;
    var n = T >= D ? 0 : Math.ceil((D - T) / a - 1e-9);
    return { L: (+x.n || 0) + n, T: T + n * a };
  }
  /* practice: a race of D seconds from the start of the session; LiveRC's invalid laps and laps of twice the middle lap or more (a lap lost) don't count */
  function pracSlow(list) { var g = list.filter(function (x) { return x.v > 0; }).map(function (x) { return x.v; }).sort(function (a, b) { return a - b; }); return g.length ? g[Math.floor((g.length - 1) / 2)] * 2 : Infinity; }
  /* race (B): only LiveRC's invalid laps are left out — every other lap's time counts; the average that fills the rest still skips laps over best + 2 s */
  function pracProj(list, D, race) {
    var lim = race ? Infinity : pracSlow(list), best = lapBest(list), lo = lapLo(list), out = [], ok = [], T = 0, done = false;
    list.forEach(function (x, i) {
      if (!(x.v > 0) || x.v >= lim) { out.push({ x: 1 }); return; }
      ok.push({ v: x.v, n: x.n }); T += x.v;
      if (!done && T < D - 1e-9) {
        var r3 = [], k; for (k = ok.length - 1; k >= 0 && r3.length < 3; k--) if (ok[k].v >= lo && ok[k].v <= best + 2) r3.push(ok[k].v);
        if (!r3.length && x.v >= lo) r3.push(x.v);
        if (!r3.length) { out.push({ none: 1 }); return; }   /* only the start-line crossing so far: nothing to project from */
        var a = r3.reduce(function (t, v) { return t + v; }, 0) / r3.length, n = Math.ceil((D - T) / a - 1e-9);
        out.push({ L: ok.length + n, T: T + n * a }); return;
      }
      if (!done) { done = true; out.push({ L: ok.length, T: T, fin: 1 }); return; }
      var S = 0, c = 0; for (k = ok.length - 1; k >= 0; k--) { S += ok[k].v; c++; if (S >= D - 1e-9) break; }   /* the D seconds that end with this lap */
      out.push({ L: c, T: S, from: ok[k].n });
    });
    return out;
  }
  /* Top 3 consecutive: the 3 laps in a row (no invalid lap between) with the smallest sum → {s: first index, sum}, or null */
  function top3Of(list) {
    var b = null;
    var lo = lapLo(list);
    for (var i = 0; i + 2 < list.length; i++) { var a = list[i].v, c = list[i + 1].v, d = list[i + 2].v; if (a >= lo && c >= lo && d >= lo && (!b || a + c + d < b.sum - 1e-9)) b = { s: i, sum: a + c + d }; }
    return b;
  }
  /* bracket class on the lap-time cell (rev: newest on top) and the label in the middle lap */
  /* lap number: a purple circle on the 3 laps of the Top 3 (the time is in the summary chip above the table) */
  function t3N(t3, i, n) { return t3 && i >= t3.s && i <= t3.s + 2 ? '<span class="t3n" title="Top 3 ' + fmtS(t3.sum) + '">' + n + '</span>' : n; }
  function t3Ring(t3, list, i, cx, cy, r) { return t3 && i >= t3.s && i <= t3.s + 2 ? '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="#d27cff" stroke-width="2.2"><title>Top 3 ' + fmtS(t3.sum) + '</title></circle>' : ''; }
  function pracLapTbl(list) {
    var C = lapCols(), best = lapBest(list), D = (+cfg.projMin || 5) * 60, pj = pracProj(list, D), t3 = top3Of(list);
    return '<div class="px-pj">예상 기록 <span class="pjc"><button data-pjm="-1">−</button><input type="number" class="pjin" min="1" max="60" step="1" value="' + (+cfg.projMin || 5) + '">분<button data-pjm="1">+</button></span><small>세션 표도 같이</small></div>' +
      '<table class="vl-lt px-lt lt-left"><thead><tr><th>랩</th><th>랩타임 (베스트 차)</th><th>예상 랩/시간</th></tr></thead><tbody>' + list.map(function (x, i) {
        var t = Math.abs(x.v), c = lapCol(x.v, best, C), d = t - best, sh = x.v > 0 && d < -0.0005, gap = x.v < 0 ? '무효' : sh ? '제외' : d < 0.0005 ? '베스트' : '+' + d.toFixed(3), p = pj[i];
        var pc = p.x ? '<span class="px-no">제외</span>' : p.none ? '-' : p.fin ? '<b>🏁 ' + fmtLT(p) + '</b>' : fmtLT(p) + (p.from ? ' <small>' + p.from + '~' + x.n + '랩</small>' : '');
        return '<tr data-lapn="' + x.n + '"' + (p.fin ? ' class="px-fin"' : '') + '><td>' + t3N(t3, i, x.n) + '</td><td class="lt-d" style="color:' + c + '"><b style="font-weight:' + (x.v > 0 && !sh && d < 0.0005 ? 800 : 700) + '">' + fmtS(t) + (x.v < 0 ? '*' : '') + '</b> (' + gap + ')' + '</td><td class="lt-p">' + pc + '</td></tr>';
      }).join('') + '</tbody></table>';
  }
  /* practice card: the N-minute projection of this run, same numbers as the lap table (1 decimal to fit) */
  function pjCard(r) {
    var lst = (lapHist[r.key] || []).filter(function (e) { return e.t > 0; }).map(function (e) { return { n: e.l, v: e.t }; }); if (!lst.length) return '-';
    lst.best = r.bn > 0 ? r.bn : NaN;
    var o = pracProj(lst, (+cfg.projMin || 5) * 60), p = o[o.length - 1]; if (!p || !(p.L > 0)) return '-';
    var m = Math.floor(p.T / 60), x = p.T - m * 60; return p.L + '/' + m + ':' + (x < 10 ? '0' : '') + x.toFixed(1);
  }
  /* car number box (races only — LiveTime shows it right after the position) */
  function cnH(car, gray) { return car !== undefined && car !== null && String(car) !== '' && String(car) !== '0' ? '<span class="vl-cn' + (gray ? ' g' : '') + '">' + esc(car) + '</span>' : ''; }
  function fmtLT(p) { var m = Math.floor(p.T / 60), r = p.T - m * 60; return p.L + '/' + m + ':' + (r < 10 ? '0' : '') + r.toFixed(3); }
  /* laps: lap · time (gap to the best, same colour: best purple, within the set seconds green, more orange, invalid grey) · projected result (races) · position (heats / mains, up green, down red) */
  function lapTbl(list, pos, rev, pj) {
    var C = lapCols(), best = lapBest(list), D = pj && pj.D > 0 ? pj.D : 0;
    var t3 = top3Of(list), h = '<table class="vl-lt lt-left"><thead><tr><th>랩</th><th>랩타임 (베스트 차)</th>' + (D ? '<th>예상 기록</th>' : '') + (pos ? '<th>순위</th>' : '') + '</tr></thead><tbody>', rows = list.map(function (x, i) {
      var t = Math.abs(x.v), c = lapCol(x.v, best, C), d = t - best;
      var pp = '', pv = i > 0 ? list[i - 1].p : NaN;
      if (pos) pp = '<td' + (x.p > 0 && pv > 0 && x.p !== pv ? ' style="color:' + (x.p < pv ? '#3ddc84' : '#ff6b6b') + ';font-weight:700"' : '') + '>' + (x.p > 0 ? x.p : '-') + '</td>';
      var sh = x.v > 0 && d < -0.0005, gap = x.v < 0 ? '무효' : sh ? '제외' : d < 0.0005 ? '베스트' : '+' + d.toFixed(3);
      var pr = D ? projAt(list, i, D, best) : null;
      return '<tr><td>' + t3N(t3, i, x.n) + '</td><td class="lt-d" style="color:' + c + '"' + (sh ? ' title="LiveRC Fast Lap보다 짧은 랩 (출발 직후 등) — 베스트로 치지 않음"' : '') + '><b style="font-weight:' + (x.v > 0 && !sh && d < 0.0005 ? 800 : 700) + '">' + fmtS(t) + (x.v < 0 ? '*' : '') + '</b> (' + gap + ')</td>' +
        (D ? '<td class="lt-p">' + (pr ? fmtLT(pr) : '-') + '</td>' : '') + pp + '</tr>';
    });
    if (rev) rows.reverse();   /* newest lap on top (position colours still compare with the lap before) */
    return h + rows.join('') + '</tbody></table>';
  }
  /* summary above a lap list: best lap, how many laps within the set seconds / beyond (count + % of valid laps), invalid, and a bar */
  /* live lap table: newest on top, projected laps/time as in 연습 기록 (practice: minutes from the table, race: the race time) */
  function liveLapTbl(list, pos, D, prc) {
    var C = lapCols(), best = lapBest(list), pj = D > 0 ? (function () { var cp = list.map(function (x) { return { n: x.n, v: x.v }; }); cp.best = list.best; return pracProj(cp, D, !prc); })() : null, t3 = top3Of(list);
    var chip = prc ? '<div class="px-pj">예상 기록 <span class="pjc"><button data-pjm="-1">−</button><input type="number" class="pjin" min="1" max="60" step="1" value="' + (+cfg.projMin || 5) + '">분<button data-pjm="1">+</button></span><small>연습 기록과 같은 값</small></div>'
      : D > 0 ? '<div class="px-pj">예상 기록 <span class="pjc auto">' + fmtClock(D) + ' · 대회 시간</span></div>' : '';
    var rows = list.map(function (x, i) {
      var t = Math.abs(x.v), c = lapCol(x.v, best, C), d = t - best, sh = x.v > 0 && d < -0.0005, gap = x.v < 0 ? '무효' : sh ? '제외' : d < 0.0005 ? '베스트' : '+' + d.toFixed(3);
      var pv = i > 0 ? list[i - 1].p : NaN, pp = pos ? '<td' + (x.p > 0 && pv > 0 && x.p !== pv ? ' style="color:' + (x.p < pv ? '#3ddc84' : '#ff6b6b') + ';font-weight:700"' : '') + '>' + (x.p > 0 ? x.p : '-') + '</td>' : '';
      var p = pj ? pj[i] : null, pc = !p ? '' : p.x ? '<span class="px-no">제외</span>' : p.none ? '-' : p.fin ? '<b>🏁 ' + fmtLT(p) + '</b>' : fmtLT(p) + (p.from ? ' <small>' + p.from + '~' + x.n + '랩</small>' : '');
      return '<tr' + (p && p.fin ? ' class="px-fin"' : '') + '><td>' + t3N(t3, i, x.n) + '</td><td class="lt-d" style="color:' + c + '"><b style="font-weight:' + (x.v > 0 && !sh && d < 0.0005 ? 800 : 700) + '">' + fmtS(t) + (x.v < 0 ? '*' : '') + '</b> (' + gap + ')' + '</td>' + (pj ? '<td class="lt-p">' + pc + '</td>' : '') + pp + '</tr>';
    });
    rows.reverse();
    return chip + '<table class="vl-lt px-lt lt-left"><thead><tr><th>랩</th><th>랩타임 (베스트 차)</th>' + (pj ? '<th>예상 랩/시간</th>' : '') + (pos ? '<th>순위</th>' : '') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table>';
  }
  /* lap graph like 연습 기록: gap to the best lap (top = best, dashed), dots in the lap-table colours, very slow laps parked at the bottom (▼) */
  function lapGapSvg(mineL, others, W, H) {
    var C = lapCols(), best = lapBest(mineL), cap = 5, L = 44, T = 14, R = 12, B = 26, all = mineL.concat.apply(mineL, others.map(function (o) { return o.list; }));
    var nMax = Math.max.apply(null, all.map(function (x) { return x.n; }).concat([2])), nMin = Math.min.apply(null, all.map(function (x) { return x.n; }).concat([1]));
    if (!(best > 0)) return '';
    var X = function (n) { return L + (W - L - R) * (n - nMin) / Math.max(1, nMax - nMin); }, Y = function (d) { return T + (H - T - B) * Math.max(0, Math.min(d, cap)) / cap; };
    var h = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" class="vl-gap">';
    for (var g = 0; g <= cap; g++) h += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(g) + '" y2="' + Y(g) + '" stroke="#1f2740"/><text x="' + (L - 6) + '" y="' + (Y(g) + 4) + '" fill="#9aa4b8" font-size="11" text-anchor="end">' + (g ? '+' + g : '베스트') + '</text>';
    h += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(0) + '" y2="' + Y(0) + '" stroke="#d27cff" stroke-dasharray="5 4" stroke-width="1.5"/>';
    others.forEach(function (o) { var pts = o.list.filter(function (x) { return x.v > 0 && x.v - best <= cap; }).map(function (x) { return X(x.n).toFixed(1) + ',' + Y(x.v - best).toFixed(1); }); if (pts.length > 1) h += '<polyline fill="none" stroke="' + o.color + '" stroke-opacity=".55" stroke-dasharray="4 4" stroke-width="1.5" points="' + pts.join(' ') + '"/>'; });
    var mp = mineL.filter(function (x) { return x.v > 0 && x.v - best <= cap; }).map(function (x) { return X(x.n).toFixed(1) + ',' + Y(x.v - best).toFixed(1); });
    if (mp.length > 1) h += '<polyline fill="none" stroke="#ff7a1a" stroke-opacity=".5" stroke-width="2" points="' + mp.join(' ') + '"/>';
    var t3 = top3Of(mineL);
    mineL.forEach(function (x, i) {
      if (!(x.v > 0)) return;
      if (x.v - best > cap) { h += '<text x="' + X(x.n).toFixed(1) + '" y="' + (H - B + 2) + '" fill="#7d8698" font-size="12" text-anchor="middle">▼<title>' + x.n + '랩 ' + fmtS(x.v) + '</title></text>'; return; }
      h += '<circle cx="' + X(x.n).toFixed(1) + '" cy="' + Y(x.v - best).toFixed(1) + '" r="4.5" fill="' + lapCol(x.v, best, C) + '"><title>' + x.n + '랩 ' + fmtS(x.v) + '</title></circle>' + t3Ring(t3, mineL, i, X(x.n).toFixed(1), Y(x.v - best).toFixed(1), 8);
    });
    var step = Math.max(1, Math.ceil((nMax - nMin) / 8));
    for (var n = nMin; n <= nMax; n += step) h += '<text x="' + X(n).toFixed(1) + '" y="' + (H - 6) + '" fill="#9aa4b8" font-size="11" text-anchor="middle">' + n + '</text>';
    return h + '</svg>';
  }
  /* 🏁 chips under Top 3: the lap table's flag row (first lap past N minutes) + the best N-minute stretch of the session */
  function pjChips(list, live) {
    var N = +cfg.projMin || 5, pj = pracProj(list, N * 60), fi = -1, bw = null, h = '';
    pj.forEach(function (p, i) {
      if (p.fin) fi = i;
      if ((p.fin || p.from) && p.L > 0) { var w = { L: p.L, T: p.T, a: p.fin ? list[0].n : p.from, b: list[i].n }; if (!bw || w.L > bw.L || (w.L === bw.L && w.T < bw.T - 1e-9)) bw = w; }
    });
    if (fi >= 0) h += '<span class="pjk" title="랩 표 🏁 줄 — 예상 ' + N + '분을 처음 넘긴 랩">🏁 <b>' + N + '분 ' + fmtLT(pj[fi]) + '</b> <small>' + list[fi].n + '랩째</small></span>';
    else if (live) { var lp = null; for (var i = pj.length - 1; i >= 0; i--) if (pj[i].L > 0 && !pj[i].from) { lp = pj[i]; break; } if (lp) h += '<span class="pjk" title="지금 랩으로 본 예상">🏁 <b>' + N + '분 ' + fmtLT(lp) + '</b> <small>예상 · 진행 중</small></span>'; }
    if (bw && fi >= 0 && pj.some(function (p) { return p.from; })) h += '<span class="pjk bw" title="세션 안에서 가장 잘 탄 ' + N + '분 구간">⭐ <b>가장 좋은 ' + N + '분 ' + fmtLT(bw) + '</b> <small>' + bw.a + '~' + bw.b + '랩</small></span>';
    return h;
  }
  function lapSum(list, pjo) {
    var C = lapCols(), best = lapBest(list), nb = 0, nn = 0, nf = 0, nx = 0, ns = 0, bn = 0;
    list.forEach(function (x) {
      if (!(x.v > 0)) { nx++; return; }
      var d = x.v - best;
      if (d < -0.0005) { ns++; return; }   /* shorter than LiveRC's fast lap */
      if (d < 0.0005) { nb++; if (!bn) bn = x.n; } else if (d <= C.dev + 1e-9) nn++; else nf++;
    });
    if (!bn && list.bestOn > 0) bn = list.bestOn;
    var tot = nb + nn + nf; if (!tot) return '';
    var pc = function (n) { return Math.round(n / tot * 100); }, sw = function (c) { return '<i style="background:' + c + '"></i>'; };
    return '<div class="vl-ls"><div class="lsc">' +
      '<span title="베스트 (LiveRC Fast)">' + sw(C.B) + '<b>' + fmtS(best) + '</b> <small>(' + (nb ? bn + '랩' + (nb > 1 ? ' 외 ' + (nb - 1) : '') : 'LiveRC Fast' + (bn > 0 ? ' · ' + bn + '랩' : '') + ', 표에 없음') + ')</small></span>' +
      '<span title="베스트 + ' + C.dev + '초 이내">' + sw(C.N) + '<b>' + nn + '랩</b> <small>' + pc(nn) + '%</small></span>' +
      '<span title="그보다 느린 랩">' + sw(C.F) + '<b>' + nf + '랩</b> <small>' + pc(nf) + '%</small></span>' +
      (function () { var t = top3Of(list); return t ? '<span class="t3c" title="Top 3 연속 (보라 원 랩)"><i></i><b>Top 3 ' + fmtS(t.sum) + '</b> <small>' + list[t.s].n + '~' + list[t.s + 2].n + '랩</small></span>' : ''; })() +
      (pjo ? (function () { try { return pjChips(list, pjo.live); } catch (e) { return ''; } })() : '') +
      (nx ? '<span class="lx">무효 ' + nx + '랩</span>' : '') + (ns ? '<span class="lx" title="LiveRC Fast Lap보다 짧은 랩 (출발 직후 등)">제외 ' + ns + '랩</span>' : '') + '</div>' +
      '<div class="lsb"><i style="width:' + (nb / tot * 100) + '%;background:' + C.B + '"></i><i style="width:' + (nn / tot * 100) + '%;background:' + C.N + '"></i><i style="width:' + (nf / tot * 100) + '%;background:' + C.F + '"></i></div></div>';
  }
  /* chart in the same colours: x = lap, faster higher; values outside the range sit on the edge as hollow dots */
  /* practice lap graph: redrawn at the box's real width; its height fits what is left of the first screen below it (legend included), never taller than 0.6 × width, at least 240px — text 13px, dots ×1.6 */
  var pxGL = null, pxGT = 0;
  function pxGFit() {
    var g = root.querySelector('.px-gbig'), sv = g && g.querySelector('svg'); if (!sv || !pxGL || !g.offsetWidth) return;
    var w = Math.round(g.clientWidth), sc = (g.getBoundingClientRect().width / (g.offsetWidth || 1)) || 1, bd = $('vl_body'), top = sv.getBoundingClientRect().top + (bd ? bd.scrollTop : 0);
    var h = Math.round(Math.max(240, Math.min(innerHeight - top - 44, w * sc * 0.6)) / sc);
    if (w < 200) return; var t = document.createElement('div'); t.innerHTML = lapSvg(pxGL, w, h); var n = t.querySelector('svg'); if (!n) return;
    [].forEach.call(n.querySelectorAll('text'), function (e) { e.setAttribute('font-size', Math.max(13, (+e.getAttribute('font-size') || 10) + 3)); });
    [].forEach.call(n.querySelectorAll('circle'), function (e) { e.setAttribute('r', (+e.getAttribute('r') || 3) * 1.6); });
    n.style.maxWidth = w + 'px'; sv.replaceWith(n);
  }
  window.addEventListener('resize', function () { clearTimeout(pxGT); pxGT = setTimeout(function () { try { pxGFit(); } catch (e) {} }, 200); });
  function lapSvg(list, W2, H) {
    W2 = W2 || 420; H = H || 220;
    var C = lapCols(), best = lapBest(list), L = 50, R = 10, T = 10, B = 24;
    var srt = list.filter(function (x) { return x.v > 0; }).map(function (x) { return x.v; }).sort(function (a, b) { return a - b; });
    if (!srt.length) return '<div style="color:#777;font-size:12px;padding:30px 6px;text-align:center">아직 기록이 없습니다</div>';
    var y0 = best, y1 = Math.min(srt[srt.length - 1], srt[Math.floor(srt.length / 2)] * 1.25); if (!(y1 - y0 > 0.2)) y1 = y0 + 0.4;
    var pd = (y1 - y0) * 0.08; y0 -= pd; y1 += pd;
    var n0 = list[0].n, n1 = list[list.length - 1].n;
    var X = function (n) { return L + (n1 > n0 ? (n - n0) / (n1 - n0) : 0.5) * (W2 - L - R); }, Y = function (v) { return T + (Math.max(y0, Math.min(v, y1)) - y0) / (y1 - y0) * (H - T - B); };
    var g = '', k;
    for (k = 0; k <= 4; k++) { var yv = y0 + (y1 - y0) * k / 4; g += '<line x1="' + L + '" x2="' + (W2 - R) + '" y1="' + Y(yv) + '" y2="' + Y(yv) + '" stroke="#24242a"/><text x="' + (L - 5) + '" y="' + (Y(yv) + 4) + '" fill="#888" font-size="10" text-anchor="end">' + fmtS(yv) + '</text>'; }
    g += '<line x1="' + L + '" x2="' + (W2 - R) + '" y1="' + Y(best + C.dev) + '" y2="' + Y(best + C.dev) + '" stroke="' + C.N + '" stroke-dasharray="4 4" opacity=".6"/>';
    var nx = Math.min(8, n1 - n0 + 1);
    for (k = 0; k < nx; k++) { var ln = Math.round(n0 + (n1 - n0) * k / Math.max(1, nx - 1)); g += '<text x="' + X(ln) + '" y="' + (H - 7) + '" fill="#888" font-size="10" text-anchor="middle">' + ln + '</text>'; }
    var pts = list.filter(function (x) { return x.v > 0; }).map(function (x) { return [X(x.n), Y(x.v)]; });
    if (pts.length > 1) g += '<path d="' + pts.map(function (q, i) { return (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join(' ') + '" fill="none" stroke="#666" stroke-width="1.4"/>';
    var t3 = top3Of(list);
    list.forEach(function (x, i) {
      var t = Math.abs(x.v), c = lapCol(x.v, best, C), out = t > y1 || t < y0;
      g += '<circle data-lapn="' + x.n + '" cx="' + X(x.n).toFixed(1) + '" cy="' + Y(t).toFixed(1) + '" r="3.2" fill="' + (out || x.v < 0 ? '#0f0f12' : c) + '" stroke="' + c + '"><title>' + x.n + '랩 · ' + fmtS(t) + (x.v < 0 ? ' (무효)' : '') + '</title></circle>' + t3Ring(t3, list, i, X(x.n).toFixed(1), Y(t).toFixed(1), 6.5);
    });
    return '<svg viewBox="0 0 ' + W2 + ' ' + H + '">' + g + '</svg>';
  }
  function lapKey(link, noDash) {
    var C = lapCols();
    return '<div class="lk"><b style="color:' + C.B + '">■</b> 베스트 · <b style="color:' + C.N + '">■</b> ' + C.dev + '초 이하 · <b style="color:' + C.F + '">■</b> 그 이상' + (noDash ? '' : ' · 점선 = 베스트 + ' + C.dev + '초') +
      ' · <b style="color:#d27cff">●</b> Top 3 연속' + (link ? ' · <a href="' + link + '" target="_blank" rel="noopener">LiveRC 원본 ↗</a>' : '') + '</div>';
  }
  /* one session's laps, top to bottom, with the chart beside them. laps: signed numbers (negative = invalid on LiveRC) */
  function lapDetail(laps, link) {
    if (laps === undefined) return '<div style="color:#888;padding:6px">랩타임 불러오는 중…</div>';
    if (!laps || !laps.length) return '<div style="color:#888;padding:6px">이 세션의 랩타임이 없습니다</div>' + (link ? '<div class="lk"><a href="' + link + '" target="_blank" rel="noopener">LiveRC 원본 ↗</a></div>' : '');
    var list = laps.map(function (v, i) { return { n: i + 1, v: v }; });
    return lapSum(list, {}) + '<div class="vl-ld"><div class="ll">' + lapTbl(list, false, true) + '</div><div class="lc">' + lapSvg(list) + lapKey(link) + '</div></div>';
  }
  var psOpen = null;   /* session whose laps are unfolded in the session list */
  var dgOpen = {};   /* date groups the user collapsed: key name|date → false */
  /* desktop app: practice sessions of each loaded day go to practice_YYYY-MM-DD_<track>.csv for offline viewing */
  function deskPrac() {
    if (!(DESK && DESK.savePractice) && !cfg.syncUrl) return;
    try {
      var byDay = {};
      prac.rows.forEach(function (r) {
        var d = r[4].slice(0, 10), lp = pc.laps[r[0]];
        (byDay[d] || (byDay[d] = [])).push({ id: r[0], date: d, time: r[4].slice(11, 19), name: r[1], tp: r[3], cls: r[2], laps: r[5], len: r[6], best: r[7], avg: r[8],
          top3: pc.t3[r[0]] || '', cons: pc.cons[r[0]] || '', lapTimes: lp ? lp.map(function (v) { return v < 0 ? (-v).toFixed(3) + '*' : v.toFixed(3); }).join(' ') : '' });
      });
      Object.keys(byDay).forEach(function (d) {
        if (DESK && DESK.savePractice) DESK.savePractice(location.host, d, byDay[d]);
        if (cfg.syncUrl && !DESK) syncAdd('practice_' + d + '_' + vlSafe(location.host) + '.csv', byDay[d].map(function (o) { return [o.id, o.date, o.time, o.name, o.tp, o.cls, o.laps, o.len, o.best, o.avg, o.top3, o.cons, o.lapTimes].map(function (v) { return v === undefined || v === null ? '' : String(v); }); }));
      });
    } catch (e) {}
  }
  var lastPrac = null;
  function renderPractice(sel, rows) {
    lastPrac = [sel, rows];
    if (lxP()) { renderPracLx(sel[0], rows); try { fitPrac(); } catch (e) {} return; }
    var per = sel.map(function (n, i) {
      var rs = rows.filter(function (r) { return r[1] === n; }).sort(function (a, b) { return a[4] < b[4] ? -1 : 1; });
      var o = { name: n, color: PCOL[i % PCOL.length], rs: rs, n: rs.length, sec: 0, laps: 0, best: NaN, bestD: '', t3: NaN, t3D: '', days: {} };
      rs.forEach(function (r) {
        var day = r[4].slice(0, 10), f = secs(r[7]), t3 = secs(pc.t3[r[0]]);
        o.sec += secs(r[6]) || 0; o.laps += r[5] || 0;
        var dd = o.days[day] || (o.days[day] = { best: NaN, t3: NaN });
        if (f > 0) { if (!(f >= o.best)) { o.best = f; o.bestD = day; } if (!(f >= dd.best)) dd.best = f; }
        if (t3 > 0) { if (!(t3 >= o.t3)) { o.t3 = t3; o.t3D = day; } if (!(t3 >= dd.t3)) dd.t3 = t3; }
      });
      o.ndays = Object.keys(o.days).length;
      return o;
    });
    /* one practice day → compare and chart session by session; otherwise day by day (each day's best) */
    var dayset = {}; rows.forEach(function (r) { dayset[r[4].slice(0, 10)] = 1; });
    var oneDay = Object.keys(dayset).length === 1;
    function seriesOf(o, key) {   /* ordered points {x, y, label} */
      if (oneDay) return o.rs.map(function (r) { return { x: new Date(r[4].replace(' ', 'T')).getTime(), y: key === 'best' ? secs(r[7]) : secs(pc.t3[r[0]]), label: r[4].slice(11, 16) }; })
        .filter(function (p) { return p.y > 0; });
      return Object.keys(o.days).sort().filter(function (d) { return o.days[d][key] > 0; })
        .map(function (d) { return { x: new Date(d + 'T12:00:00').getTime(), y: o.days[d][key], label: md(d) }; });
    }
    function changeOf(pts) { return pts.length > 1 ? pts[pts.length - 1].y - pts[0].y : NaN; }
    per.forEach(function (o) { o.bestPts = seriesOf(o, 'best'); o.t3Pts = seriesOf(o, 't3'); o.change = changeOf(o.bestPts); o.t3change = changeOf(o.t3Pts); });
    var tot = per.reduce(function (a, o) { a.n += o.n; a.sec += o.sec; a.laps += o.laps; return a; }, { n: 0, sec: 0, laps: 0 });
    function md(d) { return d ? (+d.slice(5, 7)) + '/' + (+d.slice(8, 10)) : ''; }
    function chg(v) {   /* colour only: faster = green ▲, slower = red ▼ */
      if (!(v === v)) return '-';
      if (Math.abs(v) < 0.0005) return '<span style="color:#aaa">0.000</span>';
      return v < 0 ? '<span class="up">▲' + (-v).toFixed(3) + '</span>' : '<span class="down">▼' + v.toFixed(3) + '</span>';
    }
    /* two lines: the driver's last practice day, then the fastest in the whole period (each with its date) */
    function two(o, key, pv, pd, fmt) {
      var ld = Object.keys(o.days).sort().pop(), lv = ld ? o.days[ld][key] : NaN;
      return '<div class="l2"><span class="lb">마지막</span>' + (lv > 0 ? fmt(lv) : '-') + (ld ? ' <small>' + md(ld) + '</small>' : '') + '</div>' +
        '<div class="l2 pk"><span class="lb">최고</span>' + (pv > 0 ? fmt(pv) : '-') + (pd ? ' <small>' + md(pd) + '</small>' : '') + '</div>';
    }
    var h = '<div class="card"><h4><span>요약</span><small>' + esc(prac.loaded.replace('~', ' ~ ')) + '</small></h4><div class="tw"><table><thead><tr>' +
      '<th>선수</th><th>베스트 랩</th><th>Top 3 Consec</th><th>베스트 변화</th><th>Top 3 변화</th><th>세션</th><th>연습일</th><th>총 세션 시간</th><th>총 랩</th></tr></thead><tbody>';
    per.forEach(function (o) {
      h += '<tr><td><span style="color:' + o.color + '">●</span> ' + esc(o.name) + '</td>' +
        '<td>' + two(o, 'best', o.best, o.bestD, fmtS) + '</td>' +
        '<td>' + two(o, 't3', o.t3, o.t3D, f3) + '</td><td>' + chg(o.change) + '</td><td>' + chg(o.t3change) + '</td>' +
        '<td>' + o.n + '</td><td>' + o.ndays + '</td><td>' + hms(o.sec) + '</td><td>' + o.laps.toLocaleString() + '</td></tr>';
    });
    if (per.length > 1) h += '<tr class="tot"><td>합계</td><td></td><td></td><td></td><td></td><td>' + tot.n + '</td><td></td><td>' + hms(tot.sec) + '</td><td>' + tot.laps.toLocaleString() + '</td></tr>';
    h += '</tbody></table></div><div style="font-size:11px;color:#888;margin-top:6px">' + (oneDay
      ? '변화 = 그날 마지막 세션 기록 − 첫 세션 기록 (기록이 하루뿐이라 세션별로 비교)'
      : '변화 = 기간 중 마지막 연습일의 최고 기록 − 첫 연습일의 최고 기록') + ' · 베스트·Top 3: <b>마지막</b> = 마지막 연습일 기록, <b>최고</b> = 기간 중 가장 빠른 기록 · <span class="up">초록 ▲ 빨라짐</span> · <span class="down">빨강 ▼ 느려짐</span></div></div>';
    var legend = '<div class="lg2">' + per.map(function (o) { return '<span><i style="background:' + o.color + '"></i>' + esc(o.name) + '</span>'; }).join('') + '</div>';
    function ser(key) { return per.map(function (o) { return { name: o.name, color: o.color, pts: key === 'best' ? o.bestPts : o.t3Pts }; }); }
    var sub = (oneDay ? md(Object.keys(dayset)[0]) + ' 세션별 기록' : '연습일별 최고 기록') + ' · 위로 갈수록 빠름';
    /* session list: per driver, grouped by date (each date can be hidden), sortable by any column;
       the fastest best lap / Top 3 / projection of each day gets the "day best" colour */
    var psK = cfg.psK || 'd', psD = cfg.psD || -1, cols = pcolOrder().filter(function (k) { return PCDEF[k].fixed || !(cfg.pcolHide || {})[k]; });
    if (cols.indexOf(psK) < 0) psK = 'd';
    function psv(r, k) {
      if (k === 'd') return r[4]; if (k === 'l') return +r[5];
      if (k === 'st') return secs(r[6]); if (k === 'b') return secs(r[7]);
      if (k === 't3') return secs(pc.t3[r[0]]); if (k === 'c') return parseFloat(pc.cons[r[0]]);
      if (k === 'pj') { var q = projOf(r[0]); return q ? -q.n * 1e5 + q.t : NaN; }
      return secs(r[8]);
    }
    function consTd(v) {
      if (v === undefined) return '<td>…</td>';
      var x = parseFloat(v); if (!(x >= 0)) return '<td>-</td>';
      return '<td' + (cfg.consOn && x >= (+cfg.consPct || 0) ? ' class="csok"' : '') + '>' + x.toFixed(1) + '%</td>';
    }
    var WD = ['일', '월', '화', '수', '목', '금', '토'];
    h += '<div class="card"><h4><span>세션 목록</span><small>선수별 · 날짜별 · 머리글을 누르면 정렬 · <b style="color:var(--vlTop,#d27cff)">이 색</b> = 그날 가장 빠른 기록' +
      (cfg.consOn ? ' · <b style="color:var(--vlCons,#4fc3f7)">이 색</b> = Consistency ' + (+cfg.consPct || 0) + '% 이상' : '') + '</small></h4>';
    per.forEach(function (o) {
      var byDay = {};
      o.rs.forEach(function (r) { var d = r[4].slice(0, 10); (byDay[d] || (byDay[d] = [])).push(r); });
      var days = Object.keys(byDay).sort(); if (!(psK === 'd' && psD > 0)) days.reverse();
      h += '<details data-pn="' + esc(o.name) + '"><summary><span style="color:' + o.color + '">●</span> ' + esc(o.name) + ' · 세션 ' + o.n + '개 · ' + days.length + '일</summary><div class="tw"><table><thead><tr>' +
        cols.map(function (k) { return '<th data-ps="' + k + '" style="cursor:pointer;white-space:nowrap' + (k === psK ? ';color:#ff7a1a' : '') + '">' + pcolHead(k) + (k === psK ? (psD > 0 ? ' ▲' : ' ▼') : '') + '</th>'; }).join('') +
        '</tr></thead>';
      days.forEach(function (d) {
        var rs = byDay[d], bB = NaN, bT = NaN, bP = null, laps = 0;
        rs.forEach(function (r) {
          var b = secs(r[7]), t = secs(pc.t3[r[0]]), q = projOf(r[0]); laps += +r[5] || 0;
          if (b > 0 && !(b >= bB)) bB = b; if (t > 0 && !(t >= bT)) bT = t;
          if (q && (!bP || q.n > bP.n || (q.n === bP.n && q.t < bP.t))) bP = q;
        });
        rs = rs.slice().sort(function (x, y) {
          var a = psv(x, psK), b = psv(y, psK), an = a === '' || a !== a, bn = b === '' || b !== b;
          if (an || bn) return an && bn ? (x[4] < y[4] ? 1 : -1) : (an ? 1 : -1);   /* empty values last */
          if (a === b) return x[4] < y[4] ? 1 : -1;
          return (a < b ? -1 : 1) * psD;
        });
        var gk = o.name + '|' + d, open = dgOpen[gk] !== false;
        h += '<tbody><tr class="dgh" data-dg="' + esc(gk) + '"><td colspan="' + cols.length + '">' + (open ? '▼ ' : '▶ ') + md(d) + ' (' + WD[new Date(d + 'T12:00:00').getDay()] + ')' +
          '<small>세션 ' + rs.length + '개 · ' + laps + '랩' + (bB > 0 ? ' · 베스트 ' + fmtS(bB) : '') + '</small><span class="dgb">' + (open ? '숨기기' : '보이기') + '</span></td></tr>';
        if (open) rs.forEach(function (r) {
          var b = secs(r[7]), t = secs(pc.t3[r[0]]), q = projOf(r[0]);
          h += '<tr class="psr' + (psOpen === r[0] ? ' on' : '') + '" data-sid="' + r[0] + '" title="눌러서 랩타임 보기">' + cols.map(function (k) {
            if (k === 'd') return '<td style="color:#8ab4ff">' + (psOpen === r[0] ? '▼ ' : '▸ ') + esc(r[4].slice(11, 16)) + '</td>';
            if (k === 'l') return '<td>' + r[5] + '</td>';
            if (k === 'st') return '<td>' + esc(r[6]) + '</td>';
            if (k === 'b') return '<td' + (b > 0 && Math.abs(b - bB) < 0.0005 ? ' class="dtop"' : '') + '>' + esc(r[7] || '-') + '</td>';
            if (k === 't3') return '<td' + (t > 0 && Math.abs(t - bT) < 0.0005 ? ' class="dtop"' : '') + '>' + esc(pc.t3[r[0]] || (pc.t3[r[0]] === '' ? '-' : '…')) + '</td>';
            if (k === 'pj') return '<td style="white-space:nowrap"' + (q && bP && q.n === bP.n && Math.abs(q.t - bP.t) < 0.0005 && !q.est ? ' class="dtop"' : '') + '>' + (q === undefined ? '…' : fmtProj(q)) + '</td>';
            if (k === 'c') return consTd(pc.cons[r[0]]);
            return '<td>' + esc(r[8] || '-') + '</td>';
          }).join('') + '</tr>';
          if (psOpen === r[0]) h += '<tr class="ldr"><td colspan="' + cols.length + '" style="text-align:left;white-space:normal;padding:4px 6px 10px">' + lapDetail(pc.laps[r[0]], location.origin + '/practice/?p=view_session&id=' + r[0]) + '</td></tr>';
        });
        h += '</tbody>';
      });
      h += '</table></div></details>';
    });
    h += '</div>';
    var pg = cfg.pgShow || {};
    h += '<div class="card"><h4><span>그래프</span><small>' + sub + '</small></h4>' +
      '<div id="vl_pgbar"><button class="gch' + (pg.best ? ' on' : '') + '" data-pg="best">베스트 랩</button><button class="gch' + (pg.t3 ? ' on' : '') + '" data-pg="t3">Top 3 Consec</button></div>' + legend +
      '<div id="vl_pgraphs">' +
      (pg.best ? '<div class="card"><h4><span>베스트 랩 변화</span></h4>' + lineChart(ser('best'), '베스트 랩 변화', fmtS, oneDay, 420) + '</div>' : '') +
      (pg.t3 ? '<div class="card"><h4><span>Top 3 Consec 변화</span></h4>' + lineChart(ser('t3'), 'Top 3 Consec 변화', f3, oneDay, 420) + '</div>' : '') +
      '</div></div>';
    var open = {}; root.querySelectorAll('#vl_pres details[open]').forEach(function (e) { open[e.getAttribute('data-pn')] = 1; });
    $('vl_pres').innerHTML = h;
    try { fitPrac(); } catch (e) {}
    root.querySelectorAll('#vl_pres details').forEach(function (e) { if (open[e.getAttribute('data-pn')]) e.open = true; });
  }
  $('vl_pres').addEventListener('click', function (e) {
    var sr = e.target.closest && e.target.closest('tr[data-sid]');
    if (sr && lastPrac) { var sid = sr.getAttribute('data-sid'); psOpen = psOpen === sid ? null : sid; renderPractice(lastPrac[0], lastPrac[1]); return; }
    var dg = e.target.closest && e.target.closest('tr[data-dg]');
    if (dg && lastPrac) { var dk = dg.getAttribute('data-dg'); dgOpen[dk] = dgOpen[dk] === false; renderPractice(lastPrac[0], lastPrac[1]); return; }
    var gb = e.target.closest && e.target.closest('button[data-pg]');
    if (gb && lastPrac) { var gk = gb.getAttribute('data-pg'); cfg.pgShow = cfg.pgShow || {}; cfg.pgShow[gk] = !cfg.pgShow[gk]; save(); renderPractice(lastPrac[0], lastPrac[1]); return; }
    var th = e.target.closest && e.target.closest('th[data-ps]'); if (!th || !lastPrac) return;
    var k = th.getAttribute('data-ps');
    if (cfg.psK === k) cfg.psD = -(cfg.psD || -1); else { cfg.psK = k; cfg.psD = k === 'd' || k === 'c' ? -1 : 1; }   /* pj: most laps / least time first */   /* times: fastest first; date: newest first; consistency: highest first */
    save(); renderPractice(lastPrac[0], lastPrac[1]);
  });
  $('vl_pload').onclick = pracLoad;
  var PDEF = { pcUp: '#3ddc84', pcDown: '#ff7a7a', pcTop: '#d27cff' };
  function applyPracColors() {
    var st = $('vl_tab_prac').style;
    st.setProperty('--vlUp', cfg.pcUp || PDEF.pcUp); st.setProperty('--vlDown', cfg.pcDown || PDEF.pcDown);
    st.setProperty('--vlTop', cfg.pcTop || PDEF.pcTop); st.setProperty('--vlCons', cfg.consCol || '#4fc3f7');
  }
  function rePrac() { if (lxP() && !myName()) { if (prac.rows.length) pallDraw(); return; } if (lastPrac) renderPractice(lastPrac[0], lastPrac[1]); }
  [['vl_pcu', 'pcUp'], ['vl_pcd', 'pcDown'], ['vl_pct', 'pcTop'], ['vl_csc', 'consCol']].forEach(function (x) {
    var el = $(x[0]); el.value = /^#[0-9a-f]{6}$/i.test(cfg[x[1]]) ? cfg[x[1]] : (PDEF[x[1]] || '#4fc3f7');
    el.oninput = function () { cfg[x[1]] = el.value; save(); applyPracColors(); };
  });
  $('vl_pcreset').onclick = function () { Object.keys(PDEF).forEach(function (k) { cfg[k] = PDEF[k]; }); $('vl_pcu').value = PDEF.pcUp; $('vl_pcd').value = PDEF.pcDown; $('vl_pct').value = PDEF.pcTop; save(); applyPracColors(); };
  bind('vl_cson', 'consOn', rePrac);
  $('vl_csp').value = cfg.consPct; $('vl_csp').onchange = function () { var v = +this.value; if (!(v >= 0 && v <= 100)) v = 90; cfg.consPct = v; this.value = v; save(); rePrac(); };
  applyPracColors();
  renderPColList();
  $('vl_pcolreset').onclick = function () { cfg.pcolOrder = null; save(); renderPColList(); rePrac(); };
  $('vl_pcols').addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('button[data-pmv]') : null; if (!b) return;
    var o = pcolOrder(), k = b.getAttribute('data-k'), i = o.indexOf(k), j = i + (+b.getAttribute('data-pmv'));
    if (i < 0 || j < 0 || j >= o.length) return;
    o.splice(i, 1); o.splice(j, 0, k); cfg.pcolOrder = o; save(); renderPColList(); rePrac();
  });
  $('vl_pcols').addEventListener('change', function (e) {
    var k = e.target.getAttribute && e.target.getAttribute('data-pshow'); if (!k) return;
    cfg.pcolHide = cfg.pcolHide || {}; cfg.pcolHide[k] = !e.target.checked; save(); renderPColList(); rePrac();
  });
  [['vl_lnear', 'lapNear', '#3ddc84'], ['vl_lfar', 'lapFar', '#ffa94d'], ['vl_lbest', 'lapBest', '#d27cff']].forEach(function (x) {
    var el = $(x[0]); el.value = /^#[0-9a-f]{6}$/i.test(cfg[x[1]]) ? cfg[x[1]] : x[2];
    el.oninput = function () { cfg[x[1]] = el.value; save(); rePrac(); };
  });
  $('vl_ldev').value = cfg.lapDev || 0.5;
  $('vl_ldev').onchange = function () { var v = Math.round(+this.value * 1000) / 1000; if (!(v > 0 && v <= 10)) v = 0.5; cfg.lapDev = v; this.value = v; save(); rePrac(); };
  $('vl_pjo').value = String(+cfg.projOut || 0); $('vl_pjo').onchange = function () { cfg.projOut = +this.value; save(); rePrac(); };
  $('vl_pjm').value = cfg.projMin || 5;
  $('vl_pjm').onchange = function () { var v = Math.round(+this.value); if (!(v >= 1 && v <= 60)) v = 5; cfg.projMin = v; this.value = v; save(); rePrac(); };
  root.querySelectorAll('#vl_tab_prac .pb[data-r]').forEach(function (b) { b.onclick = function () { setRange(b.getAttribute('data-r')); pracLoad(); }; });
  $('vl_pf').onchange = $('vl_pt').onchange = function () { cfg.pracFrom = $('vl_pf').value; cfg.pracTo = $('vl_pt').value; save(); };
  $('vl_pq').oninput = renderDrivers;
  function pdrvVis() {
    $('vl_plist').style.display = cfg.pdrvHide ? 'none' : '';
    $('vl_ptog').textContent = cfg.pdrvHide ? '▼ 선수 목록 보기' : '▲ 선수 목록 숨기기';
  }
  $('vl_ptog').onclick = function () { cfg.pdrvHide = !cfg.pdrvHide; save(); pdrvVis(); };
  pdrvVis();
  $('vl_pclr').onclick = function () { cfg.pracSel = []; save(); renderDrivers(); pracAnalyze(); };
  $('vl_pfav').addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button[data-pf]'); if (!b) return;
    var n = b.getAttribute('data-pf'), i = cfg.pracSel.indexOf(n);
    if (i < 0) { if (!prac.rows.some(function (r) { return r[1] === n; })) return; cfg.pracSel.push(n); } else cfg.pracSel.splice(i, 1);
    save(); renderDrivers(); pracAnalyze();
  });
  function rpjSync() { root.querySelectorAll('.vl-rpj').forEach(function (e) { e.textContent = (+cfg.projMin || 5) + '분'; }); }
  function setPjm(v) { v = Math.round(+v); if (!(v >= 1 && v <= 60)) return; cfg.projMin = v; save(); try { rpjSync(); } catch (e) {} try { $('vl_pjm').value = v; } catch (e) {} lxSig = ''; try { renderRaceBoard(true); } catch (e) {} rePrac(); }
  $('vl_lxl').addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-pjm]'); if (b) setPjm((+cfg.projMin || 5) + (+b.getAttribute('data-pjm'))); });
  $('vl_lxl').addEventListener('change', function (e) { if (e.target.classList && e.target.classList.contains('pjin')) setPjm(e.target.value); });
  $('vl_tab_prac').addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-pjm]'); if (b) setPjm((+cfg.projMin || 5) + (+b.getAttribute('data-pjm'))); });
  $('vl_tab_prac').addEventListener('change', function (e) { if (e.target.classList && e.target.classList.contains('pjin')) setPjm(e.target.value); });
  $('vl_pdrv').addEventListener('click', function (e) {
    var fv = e.target.closest && e.target.closest('[data-fav]'); if (fv) { e.stopPropagation(); favToggle(fv.getAttribute('data-fav')); return; }
    var bt = e.target.closest && e.target.closest('button[data-n]'); if (!bt) return;
    var n = bt.getAttribute('data-n'), i = cfg.pracSel.indexOf(n);
    if (lxP()) { $('vl_tab_prac').classList.remove('vl-popen'); setPerson(n && pKey(n) !== pKey(myName()) ? n : ''); try { pracAnalyze(); } catch (e2) {} return; }   /* LAP X: the one driver of every tab · v3.2.77: ✕ row or the picked driver again = clear */
    else if (i < 0) cfg.pracSel.push(n); else cfg.pracSel.splice(i, 1);
    save(); renderDrivers(); pracAnalyze();
  });

  /* ---------- 📋 대회 결과: LiveRC events of this track (/events/), one event = final results + qual points per class ---------- */
  var ev = { list: null, at: 0, busy: false, err: '', sel: '', cls: '', q: '', data: {}, loading: {}, cbs: {}, fail: {} };
  var EVK = 'vlEvCache', EVV = 5;   /* saved-event format: raise when what an event keeps changes */
  function evCacheGet() { try { return JSON.parse(localStorage.getItem(EVK) || '{}') || {}; } catch (e) { return {}; } }
  function evCachePut(id, d) { if (d && (d.inc || d.incM)) return; try { var o = evCacheGet(); o[id] = d; var ks = Object.keys(o); if (ks.length > 120) ks.sort(function (a, b) { return (o[a].t || 0) - (o[b].t || 0); }).slice(0, ks.length - 120).forEach(function (k) { delete o[k]; }); localStorage.setItem(EVK, JSON.stringify(o)); } catch (e) {} }
  function evListLoad(cb) {
    if (ev.busy) return; if (ev.list && Date.now() - ev.at < 600000) { if (cb) cb(); return; }
    ev.busy = true;
    getDoc('/events/').then(function (doc) {
      ev.list = [].map.call(doc.querySelectorAll('#events tbody tr, table tbody tr'), function (tr) {
        var a = tr.querySelector('a[href*="view_event"]'); if (!a) return null;
        var id = (a.getAttribute('href').match(/id=(\d+)/) || [])[1], h = tr.querySelector('.hidden'), td = tr.querySelectorAll('td');
        return id ? { id: id, name: a.textContent.trim(), date: h ? h.textContent.trim().slice(0, 10) : '', n: td[2] ? +td[2].textContent.trim() || 0 : 0, d: td[3] ? +td[3].textContent.trim() || 0 : 0 } : null;
      }).filter(Boolean).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
      ev.err = ''; ev.off = 0;
      try { localStorage.setItem('vlEvList', JSON.stringify({ t: Date.now(), host: location.host, list: ev.list })); } catch (e) {}
    }).catch(function () {
      var c = null; try { c = JSON.parse(localStorage.getItem('vlEvList') || 'null'); } catch (e) {}
      if (c && c.host === location.host && c.list && c.list.length) { ev.list = c.list; ev.off = c.t; ev.err = ''; }   /* offline: the list saved last time; finished events open from their saved copy */
      else ev.err = 'LiveRC 대회 목록을 읽지 못했어요';
    }).then(function () { ev.busy = false; ev.at = Date.now(); if (cb) cb(); });
  }
  function cellTxt(td) { var c = td.cloneNode(true); [].forEach.call(c.querySelectorAll('.hidden,.car_num,br,small'), function (x) { x.remove(); }); return c.textContent.replace(/\s+/g, ' ').trim(); }
  function evParseFinal(doc) {
    return [].map.call(doc.querySelectorAll('table.round_rankings, table'), function (t) {
      var h = t.querySelector('.class_header'); if (!h) return null;
      var hr = [].filter.call(t.querySelectorAll('thead tr, tr'), function (tr) { return /driver/i.test(tr.textContent) && tr.querySelector('th'); })[0]; if (!hr) return null;
      var hs = [].map.call(hr.children, function (c) { return c.textContent.trim().toLowerCase(); }), iP = hs.indexOf('pos'), iD = hs.indexOf('driver'), iR = hs.indexOf('result'), iC = hs.indexOf('race');
      if (iD < 0) return null;
      var rows = [].map.call(t.querySelectorAll('tbody tr'), function (tr) { var td = tr.querySelectorAll('td'); if (td.length <= iD) return null; return { pos: +cellTxt(td[iP >= 0 ? iP : 0]) || 0, name: cellTxt(td[iD]), res: iR >= 0 && td[iR] ? cellTxt(td[iR]) : '', race: iC >= 0 && td[iC] ? cellTxt(td[iC]) : '' }; }).filter(function (r) { return r && r.name; });
      return { name: h.textContent.replace(/\s+/g, ' ').trim(), rows: rows };
    }).filter(Boolean);
  }
  function evParsePoints(doc) {
    var out = {};
    [].forEach.call(doc.querySelectorAll('table.leaderboard_points'), function (t) {
      var h = t.querySelector('.class_header'); if (!h) return;
      var hr = [].filter.call(t.querySelectorAll('thead tr'), function (tr) { return /driver/i.test(tr.textContent); })[0]; if (!hr) return;
      var hs = [].map.call(hr.children, function (c) { return c.textContent.trim(); }), iD = hs.map(function (x) { return x.toLowerCase(); }).indexOf('driver'), iT = hs.map(function (x) { return x.toLowerCase(); }).indexOf('result'), rc = [];
      hs.forEach(function (x, i) { if (/^round\s*\d+/i.test(x)) rc.push(i); });
      out[nmKey(h.textContent.replace(/\s+/g, ' '))] = { name: h.textContent.replace(/\s+/g, ' ').trim(), rounds: rc.map(function (i) { return 'R' + hs[i].replace(/\D/g, ''); }), rows: [].map.call(t.querySelectorAll('tbody tr'), function (tr) {
        var td = tr.querySelectorAll('td'); if (td.length <= iD) return null;
        return { pos: +td[0].textContent.trim() || 0, name: cellTxt(td[iD]), tot: iT >= 0 ? td[iT].textContent.trim() : '', r: rc.map(function (i) {
          var c = td[i], m = c && c.textContent.replace(/\s+/g, ' ').match(/(-?\d+(?:\.\d+)?)\s*:\s*(\d+)\/([\d:.]+)/);
          return m ? { p: m[1], lt: m[2] + '/' + m[3], u: !!c.querySelector('b'), none: +m[2] === 0 } : null;
        }) };
      }).filter(function (r) { return r && r.name; }) };
    });
    return out;
  }
  /* names: Korean (가나다) first, then English A–Z (case ignored), then digits / signs */
  function nmGrp(s) { var c = String(s || '').trim().charAt(0); return /[가-힣ㄱ-ㅎ]/.test(c) ? 0 : /[a-z]/i.test(c) ? 1 : 2; }
  function nmSort(a, b) { var g = nmGrp(a) - nmGrp(b); return g || String(a).localeCompare(String(b), 'ko', { sensitivity: 'base' }); }
  /* a heat sheet (qualifier round or the mains): every heat, its drivers and whether it has run */
  function evParseSheet(doc) {
    var out = [], cur = null;
    [].forEach.call(doc.querySelectorAll('table.heat_sheet tr'), function (tr) {
      var h = tr.querySelector('.class_header');
      if (h) { var st = tr.querySelector('.race_status'); cur = { label: h.textContent.replace(/\s+/g, ' ').trim(), num: +((tr.querySelector('.race_num') || {}).textContent || 0) || out.length + 1, done: !!(st && /complete/i.test(st.textContent)), rows: [] }; out.push(cur); return; }
      var td = tr.querySelectorAll('td'); if (!cur || td.length < 2) return;
      var nc = td[1].cloneNode(true); [].forEach.call(nc.querySelectorAll('.car_num'), function (x) { x.remove(); });
      var nm = nc.textContent.replace(/\s+/g, ' ').trim(); if (nm && !/bump/i.test(nm)) cur.rows.push({ pos: +td[0].textContent.trim() || cur.rows.length + 1, name: nm });
    });
    return out;
  }
  /* round rankings (one qualifier round): best laps/time, top 3, fastest lap and the heat of every driver */
  function evParseRank(doc) {
    var out = [];
    [].forEach.call(doc.querySelectorAll('table.round_rankings'), function (t) {
      var hr = [].filter.call(t.querySelectorAll('thead tr'), function (tr) { return /driver/i.test(tr.textContent) && /pos/i.test(tr.textContent); })[0]; if (!hr) return;
      var hs = [].map.call(hr.children, function (c) { return c.textContent.replace(/\s+/g, ' ').trim().toLowerCase(); });
      var I = function (k) { return hs.indexOf(k); }, iD = I('driver'), iL = I('laps/time'), iT = I('top 3 consecutive'), iF = I('fastest lap'), iH = I('heat');
      var cls = ((t.querySelector('thead th') || {}).textContent || '').replace(/\s+/g, ' ').trim();
      [].forEach.call(t.querySelectorAll('tbody tr'), function (tr) {
        var td = tr.children; if (iD < 0 || td.length <= iD) return;
        var g = function (i) { return i >= 0 && td[i] ? cellTxt(td[i]) : ''; };
        out.push({ cls: cls, name: g(iD), lt: g(iL), t3: g(iT), fast: g(iF), heat: (g(iH).match(/^(\d+)/) || [])[1] || '' });
      });
    });
    return out;
  }
  function rndKo(n) { return String(n || '').replace(/qualifier round\s*/i, '예선 ').replace(/seeding round\s*/i, '시딩 ').replace(/main events/i, '메인').replace(/\s*rankings?$/i, ''); }
  function timeKo(t) { var m = String(t || '').match(/(\d+):(\d+)\s*(am|pm)/i); if (!m) return ''; var h = +m[1] % 12 + (/pm/i.test(m[3]) ? 12 : 0); return h + ':' + m[2]; }
  function toSec(v) { v = String(v || '').trim(); if (!v) return NaN; var p = v.split(':'); return p.length > 1 ? (+p[0]) * 60 + parseFloat(p[1]) : parseFloat(v); }
  /* extra pages of one event, read when needed (heat sheets, round rankings, mains) and kept with it */
  function evX(id, o, key, url, parse, cb) {
    o.x = o.x || {}; if (o.x[key] !== undefined) return o.x[key];
    if (ev.loading['x' + id + key]) return undefined; ev.loading['x' + id + key] = 1;
    getDoc(url).then(function (d) { o.x[key] = parse(d) || null; }, function () { o.x[key] = null; }).then(function () {
      delete ev.loading['x' + id + key];
      if (evDone(id) && ev.data[id] === o) evCachePut(id, o);
      cb();
    });
    return undefined;
  }
  /* "● 진행 중": not by date (foreign tracks, multi-day events) — the live scoring page runs a race (not practice) of this event (v3.2.60) */
  function evLiveId() {
    var sc = SC(); if (!sc || !sc.raceData || isPractice(sc)) return '';
    var L = (ev.list || []).slice(); if (!L.length) return '';
    var n = sc.raceData.eventName, cl = nmKey(sc.raceData.className || '');
    var byName = n ? L.filter(function (e) { return nmKey(e.name) === nmKey(n); }) : [];
    var pick = byName.length ? byName : L.filter(function (e) { var o = ev.data && ev.data[e.id]; return cl && o && o.classes && o.classes.some(function (c) { return nmKey(c.name || c) === cl; }); });
    if (!pick.length && !n) pick = L;
    pick.sort(function (x, y) { return String(y.date || '').localeCompare(String(x.date || '')); });
    return pick.length ? pick[0].id : '';
  }
  function evIsToday(e) { return !!(e && e.id && e.id === evLiveId()); }
  function evIsPrac(e) { return /practice|연습/i.test((e && e.name) || ''); }
  /* the events of the period that 대회별 shows: no practice events · at least N drivers in the whole event (# Drivers) · today's event always — 종합 순위 uses these same events */
  function resEvs() {
    var mn = +cfg.resMin || 0, todayE = (ev.list || []).filter(evIsToday)[0] || null, inPer = (ev.list || []).filter(function (e) { return resPerOk(e.date || ''); }), per = [], xP = [], xM = [];
    inPer.forEach(function (e) { if (evIsPrac(e)) xP.push(e); else if (e === todayE || !mn || (e.d || e.n || 0) >= mn) per.push(e); else xM.push(e); });
    if (todayE && !evIsPrac(todayE) && per.indexOf(todayE) < 0) per.unshift(todayE);
    return { per: per, inPer: inPer, todayE: todayE, xP: xP, xM: xM, mn: mn };
  }
  function resXline(R, long) {
    var n = R.xP.length + R.xM.length; if (!n) return '';
    var ls = function (a, cnt) { return a.slice(0, 6).map(function (e) { return esc(e.date.slice(5, 10).replace('-', '.')) + ' ' + esc(e.name) + (cnt ? ' <b>' + (e.d || e.n || 0) + '명</b>' : ''); }).join(' · ') + (a.length > 6 ? ' …' : ''); };
    if (!long) return '<div class="sr-xev rs-xn">빠진 대회 ' + n + '개' + (R.xP.length ? ' · 연습 ' + R.xP.length : '') + (R.xM.length ? ' · 참가 ' + R.mn + '명 미만 ' + R.xM.length : '') + '</div>';
    return '<div class="sr-xev">대회별 목록에서 빠진 대회 ' + n + '개' + (R.xP.length ? ' — 연습 ' + R.xP.length + '개: ' + ls(R.xP) : '') + (R.xM.length ? (R.xP.length ? ' / ' : ' — ') + '참가 ' + R.mn + '명 미만 ' + R.xM.length + '개: ' + ls(R.xM, 1) : '') + '</div>';
  }
  /* Triple / Double A-Main standings page: legs per driver (place · points · laps/time) */
  function evParseMulti(doc) {
    var r = mainParseMulti(doc); if (!r) return null;
    var t = doc.querySelector('table.multi_main');
    r.legN = [].map.call(t.querySelectorAll('thead th'), function (x) { return x.textContent.replace(/\s+/g, ' ').trim(); }).filter(function (x) { return /^[A-Z]\d+$/.test(x); });
    return r;
  }
  /* one race result (a main): place · driver · laps/time · fastest lap */
  function evParseRace(doc) {
    var t = doc.querySelector('table.race_result'); if (!t) return null;
    var hr = [].filter.call(t.querySelectorAll('thead tr'), function (tr) { return /pos/i.test(tr.textContent) && /driver/i.test(tr.textContent); })[0]; if (!hr) return null;
    var hs = [].map.call(hr.children, function (c) { return c.textContent.replace(/\s+/g, ' ').trim().toLowerCase(); });
    var iL = hs.indexOf('laps/time'), iF = hs.indexOf('fastest lap'), iD = hs.indexOf('driver'), iT = hs.indexOf('top 3 consecutive');
    return [].map.call(t.querySelectorAll('tbody tr'), function (tr) {
      var td = tr.children; if (td.length <= iD) return null;
      var nm = td[iD].querySelector('.driver_name'), f = iF >= 0 && td[iF] ? td[iF].cloneNode(true) : null; if (f) [].forEach.call(f.querySelectorAll('sup'), function (x) { x.remove(); });
      return { pos: +td[0].textContent.trim() || 0, name: (nm ? nm.textContent : cellTxt(td[iD]).replace(/view laps/i, '')).replace(/\s+/g, ' ').trim(), lt: iL >= 0 && td[iL] ? td[iL].textContent.trim() : '', fast: f ? f.textContent.trim() : '', t3: iT >= 0 && td[iT] ? cellTxt(td[iT]) : '' };
    }).filter(function (r) { return r && r.name; });
  }
  /* a saved event is taken out once and kept (rankings · race tables read later go into the same object and the cache) */
  function evGet(id, cache) {
    if (ev.data[id]) return ev.data[id];
    var c = cache && cache[id];
    if (c && c.v === EVV && !evIsToday((ev.list || []).filter(function (x) { return x.id === id; })[0])) { ev.data[id] = c; return c; }
    return null;
  }
  function evLoad(id, cb, force) {
    if (!force && ev.data[id]) { if (cb) cb(ev.data[id]); return; }
    var c = force ? null : evCacheGet()[id]; if (c && c.v === EVV && !evIsToday((ev.list || []).filter(function (x) { return x.id === id; })[0])) { ev.data[id] = c; if (cb) cb(c); return; }   /* only saves of this format (older ones are read again) */
    if (ev.loading[id]) { if (cb) (ev.cbs[id] = ev.cbs[id] || []).push(cb); return; }   /* already loading (background): tell this caller too when it's done */
    if (!force && ev.fail && Date.now() - (ev.fail[id] || 0) < 30000) return;   /* failed a moment ago (offline): don't retry in a loop */
    ev.loading[id] = 1;
    getDoc('/results/?p=view_event&id=' + id).then(function (doc) {
      var fin = doc.querySelector('a[href*="event_overall_ranking"]'), pts = doc.querySelector('a[href*="view_points"]');
      var o = { v: EVV, t: Date.now(), mlinks: [], name: ((doc.querySelectorAll('h2,h3')[1] || {}).textContent || '').trim(), classes: [], points: {}, multi: {}, multiL: {}, races: {}, mainRaces: [], rows: [], lineups: [], ranks: [],
        mains: [].map.call(doc.querySelectorAll('a[href*="view_race_result"]'), function (a) { return a.textContent.replace(/\s+/g, ' ').trim(); }).filter(function (x) { return /main/i.test(x); }) };
      /* the race list: every race with its round ("Main Events", "Qualifier Round 3" …) and time; mains top (latest) first */
      var sec = '';
      [].forEach.call(doc.querySelectorAll('table.entry_list_data tr'), function (tr) {
        var a = tr.querySelector('a[href*="view_race_result"]'), tx = tr.textContent.replace(/\s+/g, ' ').trim();
        if (!a) { if (/time completed/i.test(tx)) sec = tx.replace(/\s*time completed.*$/i, '').trim(); return; }
        var r = { id: (a.getAttribute('href').match(/id=(\d+)/) || [])[1], name: a.textContent.replace(/\s+/g, ' ').trim().replace(/^race\s*\d+\s*:\s*/i, ''), sec: sec, at: timeKo((tx.match(/at\s+(\d+:\d+\s*[ap]m)/i) || [])[1]) };
        o.rows.push(r); if (/main events/i.test(sec)) o.mainRaces.push(r);
      });
      [].forEach.call(doc.querySelectorAll('a[href*="view_heat_sheet"]'), function (a) { o.lineups.push({ name: a.textContent.replace(/\s+/g, ' ').trim(), id: (a.getAttribute('href').match(/id=(\d+)/) || [])[1] }); });
      [].forEach.call(doc.querySelectorAll('a[href*="view_round_ranking"]'), function (a) { o.ranks.push({ name: a.textContent.replace(/\s+/g, ' ').trim().replace(/\s*rankings?$/i, ''), href: a.getAttribute('href') }); });
      var jobs = [];
      if (fin) jobs.push(getDoc(fin.getAttribute('href')).then(function (d) { o.classes = evParseFinal(d); }, function () { o.inc = 1; }));
      if (pts) { o.ptsName = pts.textContent.replace(/\s+/g, ' ').trim(); jobs.push(getDoc(pts.getAttribute('href')).then(function (d) { o.points = evParsePoints(d); }, function () { o.inc = 1; })); }
      [].forEach.call(doc.querySelectorAll('a[href*="view_multi_main_result"]'), function (a) {
        var tx0 = a.textContent.replace(/\s+/g, ' ').trim(), lm0 = tx0.match(/\s*(?:double|triple|quad\w*|multi)?\s*([a-z])-?main results?$/i);
        var L0 = lm0 ? lm0[1].toUpperCase() : 'A', cls = lm0 ? tx0.slice(0, lm0.index).trim() : tx0;
        o.mlinks.push({ L: L0, cls: cls, href: a.getAttribute('href') });
        jobs.push(getDoc(a.getAttribute('href')).then(function (d) { muPut(o, cls, L0, evParseMulti(d)); }, function () { o.incM = 1; }));
      });
      return Promise.all(jobs).then(function () { return o; });
    }).then(function (o) {
      ev.data[id] = o; delete ev.loading[id];
      if (evDone(id)) evCachePut(id, o);   /* finished events never change */
      var q = ev.cbs[id] || []; delete ev.cbs[id];
      if (cb) cb(o); q.forEach(function (f) { try { f(o); } catch (e) {} });
    }, function () { delete ev.loading[id]; (ev.fail = ev.fail || {})[id] = Date.now(); var q = ev.cbs[id] || []; delete ev.cbs[id]; if (cb) cb(null); q.forEach(function (f) { try { f(null); } catch (e) {} }); });
  }
  function evDone(id) { var e = (ev.list || []).filter(function (x) { return x.id === id; })[0]; return !!(e && e.date && e.date.slice(0, 10) < todayS() && !evIsToday(e)); }
  /* the mains of one class (engine: A/B/C, 1/4 → 1/2 → final), top first; loads their results on demand */
  function evClassMains(o, cls) {
    var k = nmKey(cls);
    return (o.mainRaces || []).filter(function (r) { return nmKey(r.name).indexOf(k) === 0; }).map(function (r) { return { id: r.id, label: r.name.slice(cls.length).replace(/^[\s\-:]+/, '') || r.name }; });
  }
  function evRacesLoad(id, o, list, cb) {
    var need = list.filter(function (r) { return !o.races[r.id] && !ev.loading['r' + r.id]; }); if (!need.length) return false;
    need.forEach(function (r) {
      ev.loading['r' + r.id] = 1;
      getDoc('/results/?p=view_race_result&id=' + r.id).then(function (d) { o.races[r.id] = evParseRace(d) || []; }, function () { o.races[r.id] = []; }).then(function () {
        delete ev.loading['r' + r.id];
        if (list.every(function (x) { return o.races[x.id]; })) { if (evDone(id)) evCachePut(id, o); cb(); }
      });
    });
    return true;
  }
  /* legs that count in a Triple/Double A-Main total (the worse ones drop out) */
  function muPut(o, cls, L, m) { if (!m) return; m.name = cls; m.letter = L; if (L === 'A') o.multi[nmKey(cls)] = m; else { o.multiL = o.multiL || {}; (o.multiL[nmKey(cls)] = o.multiL[nmKey(cls)] || {})[L] = m; } }
  /* a multi-main page that failed (or is missing from an older save) is read when the class is shown */
  function muFill(id, o, cls, again) {
    var k = nmKey(cls), miss = (o.mlinks || []).filter(function (x) { return nmKey(x.cls) === k && !(x.L === 'A' ? (o.multi || {})[k] : ((o.multiL || {})[k] || {})[x.L]) && !ev.loading['m' + id + x.href]; });
    if (!miss.length) return;
    var left = miss.length; miss.forEach(function (x) {
      ev.loading['m' + id + x.href] = 1;
      getDoc(x.href).then(function (d) { muPut(o, x.cls, x.L, evParseMulti(d)); }, function () {}).then(function () {
        delete ev.loading['m' + id + x.href];
        if (--left) return;
        var all = (o.mlinks || []).every(function (y) { return y.L === 'A' ? (o.multi || {})[nmKey(y.cls)] : ((o.multiL || {})[nmKey(y.cls)] || {})[y.L]; });
        if (all && o.incM) delete o.incM;
        if (evDone(id) && ev.data[id] === o) evCachePut(id, o);
        if (again) again();
      });
    });
  }
  /* every multi-main of a class: { A: m, B: m, C: m } top first */
  function muAll(o, cls) {
    var k = nmKey(cls), out = {}, a = (o.multi || {})[k], l = (o.multiL || {})[k] || {};
    if (a) out.A = a; Object.keys(l).sort().forEach(function (L) { out[L] = l[L]; });
    return out;
  }
  function raceL(t) { var m = String(t || '').match(/\b([A-Z])\s*-?\s*main/i) || String(t || '').match(/^([A-Z])\d/); return m ? m[1].toUpperCase() : ''; }
  function multiUsed(m, row) {
    var legs = row.legs.map(function (l, i) { return { i: i, l: l }; }).filter(function (x) { return x.l && x.l.L > 0; }), n = m.of || row.legs.length, k = n >= 3 ? n - 1 : n, used = {};
    legs.sort(function (a, b) { return a.l.pts - b.l.pts; }).slice(0, k).forEach(function (x) { used[x.i] = 1; });
    return used;
  }
  function fmtLegLT(l) { if (!l) return ''; var m = Math.floor(l.T / 60), r = l.T - m * 60; return l.L + '/' + m + ':' + (r < 10 ? '0' : '') + r.toFixed(3); }
  function resNoBr(t) { return String(t || '').replace(/^\[\d+\]\s*/, ''); }
  function myName() { return Object.keys(cfg.sel || {}).filter(function (k) { return cfg.sel[k] && cfg.sel[k].on; })[0] || ''; }
  /* where a driver finished in one event: class, qualifying (points) place, the race he ended in, final place */
  /* every class a driver raced in one event: class, qualifying (points) place, the race he ended in, final place */
  function evMineAll(o, nm) {
    if (!o || !nm) return []; var k = pKey(nm), out = [], seen = {};
    o.classes.forEach(function (c) { c.rows.forEach(function (r) { if (pKey(r.name) === k && !seen[nmKey(c.name)]) { seen[nmKey(c.name)] = 1; out.push({ cls: c.name, fin: r, car: splitName(r.name).c }); } }); });
    Object.keys(o.points || {}).forEach(function (ck) { var pr = o.points[ck].rows.filter(function (r) { return pKey(r.name) === k; })[0]; if (!seen[ck] && pr) { seen[ck] = 1; out.push({ cls: o.points[ck].name || ck, fin: null, car: splitName(pr.name).c }); } });
    Object.keys(o.multi || {}).forEach(function (ck) { var mr = o.multi[ck].rows.filter(function (r) { return pKey(r.name) === k; })[0]; if (!seen[ck] && mr) { seen[ck] = 1; out.push({ cls: o.multi[ck].name || ck, fin: null, car: splitName(mr.name).c }); } });
    out.forEach(function (h) { h.mr = evMainOf(o, h.cls, nm); });
    out.forEach(function (h) { var pt = (o.points || {})[nmKey(h.cls)], mu = (o.multi || {})[nmKey(h.cls)]; h.q = pt ? pt.rows.filter(function (r) { return pKey(r.name) === k; })[0] : null; h.mm = mu ? mu.rows.filter(function (r) { return pKey(r.name) === k; })[0] || null : null; });
    return out;
  }
  function evMine(o, nm) { return evMineAll(o, nm)[0] || null; }
  function evMainOf(o, cls, nm) {
    var k = pKey(nm), hit = null;
    evClassMains(o, cls).forEach(function (r) { if (hit) return; var x = ((o.races || {})[r.id] || []).filter(function (y) { return pKey(y.name) === k; })[0]; if (x) hit = { label: r.label, pos: x.pos, lt: x.lt, fast: x.fast }; });
    return hit;
  }
  function mainKo(t) { return String(t || '').replace(/\s*-?\s*main\b/i, '메인'); }
  /* one line per class: 예선 (blue) → 메인 (orange) · 최종 (yellow) */
  function evLine(m) {
    if (!m) return '';
    var Q = m.q ? '<span class="ev-q">예선 ' + m.q.pos + '등</span>' : '';
    if (m.mm) return (Q ? Q + ' → ' : '') + '<span class="ev-m">A메인 ' + m.mm.legs.map(function (l) { return l && l.L > 0 ? l.pos : '-'; }).join('·') + '등(' + m.mm.points + '점)</span> · <span class="ev-f">최종 <b>' + (m.fin ? m.fin.pos : m.mm.pos) + '등</b></span>';
    var race = m.fin ? m.fin.race : '', main = /main/i.test(race), M = '';
    if (m.mr) M = '<span class="ev-m">' + esc(mainKo(m.mr.label)) + ' ' + m.mr.pos + '등</span>';
    else if (main) { var rp = (m.fin.res.match(/^\[(\d+)\]/) || [])[1]; M = '<span class="ev-m">' + esc(mainKo(race)) + (rp ? ' ' + rp + '등' : '') + '</span>'; }
    var F = m.fin && (main || !m.mr) ? '<span class="ev-f">최종 <b>' + m.fin.pos + '등</b></span>' : m.mr ? '<span class="ev-f">최종 -</span>' : '';
    return [Q && M ? Q + ' → ' + M : Q || M, F].filter(Boolean).join(' · ');
  }
  var RPER = [['30', '최근 30일'], ['90', '90일'], ['year', '올해'], ['last', '작년'], ['all', '전체']];
  function resPerOk(d) {
    var p = cfg.resPer || 'year', t = todayS(), y = +t.slice(0, 4);
    if (p === 'all') return true; if (p === 'year') return +d.slice(0, 4) === y; if (p === 'last') return +d.slice(0, 4) === y - 1;
    return d >= addDays(t, -(+p || 30));
  }
  /* ---- event results by stage: 🏁 final · 🏆 mains · ⏱ qualifying · 🌱 seeding (latest first) ---- */
  var STG = [['fin', '🏁 최종'], ['main', '🏆 메인'], ['qual', '⏱ 예선'], ['seed', '🌱 시딩'], ['car', '🚗 차량'], ['uni', '⚖ 통합']], stgSub = {}, stgPk = null;
  function stgOf(sec) { sec = String(sec || ''); return /seed/i.test(sec) ? 'seed' : /main/i.test(sec) ? 'main' : /qual|round/i.test(sec) ? 'qual' : ''; }
  function rnum(n) { return +(String(n).match(/(\d+)/) || [0, 0])[1]; }
  /* one stage, seeding apart: seeding ranks by Top 3 to make the qualifying heats — it is not part of qualifying */
  /* v3.2.74: 🚗 출전 차량 — per class (or every class) how many of each car (name suffix), a 3D pie, and [🚗 차종별 | 🏁 순위별] (each car's top 3) */
  var CPCOL = ['#ff7a1a', '#4fc3f7', '#3ddc84', '#d27cff', '#ffd54a', '#ff5a8a', '#26c6da', '#a5d65a'], CPNONE = '#5d6884', carSel = {};
  function cpShade(h, f) { var x = parseInt(h.slice(1), 16), c = [x >> 16 & 255, x >> 8 & 255, x & 255].map(function (v) { v = Math.max(0, Math.min(255, Math.round(v * f))); return (v < 16 ? '0' : '') + v.toString(16); }); return '#' + c.join(''); }
  function cpCarKey(c) { return String(c || '').toUpperCase().replace(/\s+/g, ''); }
  /* drivers of one class: { k, nm, car, rank } — rank = final (mains done) · A-main total · 예선 포인트 · the class list · latest 예선 round */
  function cpClassRows(evId, o, cls, again) {
    var ck = nmKey(cls), fc = o.classes.filter(function (c) { return nmKey(c.name) === ck; })[0], pt = (o.points || {})[ck], mu = (o.multi || {})[ck], D = {}, order = [];
    var add = function (n) { var k = pKey(n); if (!k) return; var c = splitName(n).c; if (!D[k]) { D[k] = { k: k, nm: pName(n), car: c, rank: 0 }; order.push(k); } else if (!D[k].car && c) D[k].car = c; };
    var rank = function (rows, f) { var any = false; rows.forEach(function (r, i) { var k = pKey(r.name); if (D[k] && !D[k].rank) { D[k].rank = +f(r, i) || 0; any = true; } }); return any; };
    if (fc) fc.rows.forEach(function (r) { add(r.name); }); if (mu) mu.rows.forEach(function (r) { add(r.name); }); if (pt) pt.rows.forEach(function (r) { add(r.name); });
    var qr = (o.ranks || []).filter(function (r) { return stgOf(r.name) === 'qual'; }).sort(function (a, b) { return rnum(b.name) - rnum(a.name); })[0], QL = null;
    if (qr) { var rr = evX(evId, o, 'rk' + qr.name, qr.href, evParseRank, again); if (rr) { QL = rr.filter(function (r) { return !r.cls || nmKey(r.cls).indexOf(ck) === 0 || ck.indexOf(nmKey(r.cls)) === 0; }); QL.forEach(function (r) { add(r.name); }); } }
    var fMain = fc && fc.rows.some(function (r) { return /main/i.test(r.race); }), basis = '';
    if (fMain && rank(fc.rows, function (r) { return r.pos; })) basis = '최종 순위';
    else if (mu && rank(mu.rows, function (r) { return r.pos; })) basis = 'A메인 합계';
    else if (pt && rank(pt.rows, function (r) { return r.pos; })) basis = '예선 포인트';
    else if (fc && rank(fc.rows, function (r) { return r.pos; })) basis = '순위';
    else if (QL && rank(QL, function (r, i) { return i + 1; })) basis = rndKo(qr.name) + ' 순위';
    return { rows: order.map(function (k) { return D[k]; }), basis: basis };
  }
  function cpClasses(o) { var L = []; o.classes.map(function (c) { return c.name; }).concat(Object.keys(o.points || {}).map(function (x) { return o.points[x].name || x; }), Object.keys(o.multi || {}).map(function (x) { return o.multi[x].name || x; })).forEach(function (c) { if (c && !L.some(function (x) { return nmKey(x) === nmKey(c); })) L.push(c); }); return L; }
  /* slices: cars by count (≤ 8 colours: 7 + 기타 N종 when more), 차 이름 없음 grey at the end */
  function cpSlices(rows) {
    var C = {}, none = [];
    rows.forEach(function (r) { var k = cpCarKey(r.car); if (!k) { none.push(r); return; } var c = C[k] = C[k] || { k: k, n: {}, rows: [] }; c.rows.push(r); c.n[r.car] = (c.n[r.car] || 0) + 1; });
    var L = Object.keys(C).map(function (k) { var c = C[k]; c.nm = Object.keys(c.n).sort(function (a, b) { return c.n[b] - c.n[a]; })[0]; c.v = c.rows.length; return c; }).sort(function (a, b) { return b.v - a.v || (a.nm < b.nm ? -1 : 1); });
    if (L.length > 8) { var rest = L.slice(7); L = L.slice(0, 7); L.push({ k: '~etc', nm: '기타 ' + rest.length + '종', v: rest.reduce(function (s, c) { return s + c.v; }, 0), rows: [].concat.apply([], rest.map(function (c) { return c.rows; })), sub: rest.map(function (c) { return c.nm + ' ' + c.v; }).join(' · ') }); }
    L.forEach(function (c, i) { c.col = CPCOL[i % 8]; });
    if (none.length) L.push({ k: '~none', nm: '차 이름 없음', v: none.length, rows: none, col: CPNONE });
    return L;
  }
  function cpPie(S, selK, small) {
    /* v3.2.76: phone — lines to the names like PC when the pie stays big enough (radius ≥ 70), else the names in a row under the pie */
    var lineOK = !small, W = 520, H = 310, cx, cy = 132, rx = 148, ry = 84, dep = 30, fs = 14;
    if (small) {
      var pw = Math.max(240, Math.min(440, (window.innerWidth || 320) - 58)), ra = Math.min(120, pw / 2 - 26 - Math.max.apply(null, S.map(function (c) { return c.nm.length * 8.6; })));
      if (ra >= 70) { lineOK = true; W = pw; H = 240; cy = 100; rx = ra; ry = ra * .58; dep = 16; }
      else { W = Math.min(300, pw + 4); rx = W / 2 - 18; ry = rx * .55; cy = ry + 10; dep = 22; H = Math.round(cy + ry + dep + 22); fs = 15; }
    }
    cx = W / 2;
    var leg = [], two = small && lineOK, tot = S.reduce(function (s, c) { return s + c.v; }, 0), PI = Math.PI, f1 = function (v) { return v.toFixed(1); };
    var s = '<svg class="vl-cpsvg" viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;max-width:' + W + 'px"><defs>' + S.map(function (c, i) { return '<linearGradient id="vlcpg' + i + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + cpShade(c.col, 1.15) + '"/><stop offset="1" stop-color="' + cpShade(c.col, .85) + '"/></linearGradient>'; }).join('') +
      '<radialGradient id="vlcpgl" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></radialGradient><filter id="vlcpsh"><feGaussianBlur stdDeviation="8"/></filter></defs>' +
      '<ellipse cx="' + cx + '" cy="' + (cy + dep + 12) + '" rx="' + (rx + 8) + '" ry="' + (ry + 6) + '" fill="#000" opacity=".5" filter="url(#vlcpsh)"/>';
    var a0 = -PI / 2, SL = S.map(function (c, i) { var a1 = a0 + 2 * PI * c.v / tot, mid = (a0 + a1) / 2, off = c.k === selK && S.length > 1 ? (small ? 10 : 14) : 0, x = { i: i, c: c, a0: a0, a1: a1, mid: mid, ox: off * Math.cos(mid), oy: off * Math.sin(mid) * ry / rx }; a0 = a1; return x; });
    var P = function (a, x) { return [cx + x.ox + rx * Math.cos(a), cy + x.oy + ry * Math.sin(a)]; };
    SL.slice().sort(function (a, b) { return Math.sin(a.mid) - Math.sin(b.mid); }).forEach(function (x) {
      [0, 2 * PI, -2 * PI].forEach(function (k) {
        var s0 = Math.max(x.a0 + k, 0), s1 = Math.min(x.a1 + k, PI); if (s1 <= s0) return; var pts = [];
        for (var t = 0; t <= 24; t++) pts.push(P(s0 + (s1 - s0) * t / 24, x));
        s += '<path data-carp="' + esc(x.c.k) + '" d="M' + pts.map(function (p) { return f1(p[0]) + ' ' + f1(p[1]); }).join(' L') + ' L' + pts.slice().reverse().map(function (p) { return f1(p[0]) + ' ' + f1(p[1] + dep); }).join(' L') + ' Z" fill="' + cpShade(x.c.col, .62) + '" stroke="#0b0f1a" stroke-width=".6"/>';
      });
      if (x.ox || x.oy) [x.a0, x.a1].forEach(function (a) { var p = P(a, x); s += '<path d="M' + f1(cx + x.ox) + ' ' + f1(cy + x.oy) + ' L' + f1(p[0]) + ' ' + f1(p[1]) + ' L' + f1(p[0]) + ' ' + f1(p[1] + dep) + ' L' + f1(cx + x.ox) + ' ' + f1(cy + x.oy + dep) + ' Z" fill="' + cpShade(x.c.col, .5) + '"/>'; });
    });
    SL.forEach(function (x) {
      if (S.length === 1) { s += '<ellipse data-carp="' + esc(x.c.k) + '" cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="url(#vlcpg0)" stroke="#0b0f1a" stroke-width="1.2"/>'; return; }
      var p0 = P(x.a0, x), p1 = P(x.a1, x);
      s += '<path data-carp="' + esc(x.c.k) + '" d="M' + f1(cx + x.ox) + ' ' + f1(cy + x.oy) + ' L' + f1(p0[0]) + ' ' + f1(p0[1]) + ' A' + rx + ' ' + ry + ' 0 ' + (x.a1 - x.a0 > PI ? 1 : 0) + ' 1 ' + f1(p1[0]) + ' ' + f1(p1[1]) + ' Z" fill="url(#vlcpg' + x.i + ')" stroke="#0b0f1a" stroke-width="1.2"/>';
    });
    s += '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="url(#vlcpgl)" pointer-events="none"/>';
    var outs = [];
    SL.forEach(function (x) {
      var pct = Math.round(100 * x.c.v / tot), ang = (x.a1 - x.a0) * 180 / PI, tw = Math.max(x.c.nm.length * fs * .62, 34), px = cx + x.ox + rx * .6 * Math.cos(x.mid), py = cy + x.oy + ry * .6 * Math.sin(x.mid);
      if (S.length === 1) { px = cx; py = cy; }
      if (ang >= (small ? 55 : 40) && tw <= rx * .9) s += '<text x="' + f1(px) + '" y="' + f1(py - 2) + '" font-size="' + fs + '" font-weight="900" fill="#0b0f1a" text-anchor="middle" pointer-events="none">' + esc(x.c.nm) + '</text><text x="' + f1(px) + '" y="' + f1(py + fs + 1) + '" font-size="' + (fs - 1) + '" font-weight="700" fill="#0b0f1a" text-anchor="middle" opacity=".8" pointer-events="none">' + pct + '%</text>';
      else if (lineOK) outs.push({ x: x, pct: pct }); else leg.push(x.c, pct);
    });
    [1, -1].forEach(function (side) {
      var L = outs.filter(function (o) { return (Math.cos(o.x.mid) >= 0) === (side > 0); }).sort(function (a, b) { return Math.sin(a.x.mid) - Math.sin(b.x.mid); }), ys = [];
      L.forEach(function (o) {
        var x = o.x, ex = cx + x.ox + rx * Math.cos(x.mid), ey = cy + x.oy + ry * Math.sin(x.mid) + (Math.sin(x.mid) > 0 ? dep / 2 : 0), ty = Math.max(fs, cy + (ry + 26) * Math.sin(x.mid));
        while (ys.some(function (q) { return Math.abs(ty - q) < (two ? 2 * fs + 6 : fs + 6); })) ty += two ? 2 * fs + 6 : fs + 6; ys.push(ty);
        var tx = cx + side * (rx + (two ? 16 : 34)), lc = x.c.k === '~none' ? '#8a93a8' : x.c.col;
        s += '<polyline points="' + f1(ex) + ',' + f1(ey) + ' ' + f1(cx + side * (rx + (two ? 8 : 22))) + ',' + f1(ty) + ' ' + f1(tx) + ',' + f1(ty) + '" fill="none" stroke="' + lc + '" stroke-width="1.5"/><circle cx="' + f1(ex) + '" cy="' + f1(ey) + '" r="2.5" fill="#e8ecf4"/>' +
          '<text x="' + f1(tx + side * 4) + '" y="' + f1(ty + 5) + '" font-size="' + fs + '" font-weight="800" fill="#e8ecf4" text-anchor="' + (side > 0 ? 'start' : 'end') + '" data-carp="' + esc(x.c.k) + '">' + esc(x.c.nm) + (two ? '<tspan x="' + f1(tx + side * 4) + '" dy="' + (fs + 2) + '"' : ' <tspan') + ' fill="#9aa4b8" font-weight="600">' + o.pct + '%</tspan></text>';
      });
    });
    if (leg.length) { var lg = ''; for (var q = 0; q < leg.length; q += 2) lg += '<span data-carp="' + esc(leg[q].k) + '"><i style="background:' + leg[q].col + '"></i>' + esc(leg[q].nm) + ' <em>' + leg[q + 1] + '%</em></span>'; return s + '</svg><div class="vl-cpleg">' + lg + '</div>'; }
    return s + '</svg>';
  }
  function cpHas(o) { return cpClasses(o).some(function (c) { return (o.classes.filter(function (x) { return nmKey(x.name) === nmKey(c); })[0] || { rows: [] }).rows.concat(((o.points || {})[nmKey(c)] || { rows: [] }).rows, ((o.multi || {})[nmKey(c)] || { rows: [] }).rows).some(function (r) { return !!splitName(r.name).c; }); }); }
  function cpClassHas(o, cls) { var ck = nmKey(cls); return (o.classes.filter(function (x) { return nmKey(x.name) === ck; })[0] || { rows: [] }).rows.concat(((o.points || {})[ck] || { rows: [] }).rows, ((o.multi || {})[ck] || { rows: [] }).rows).some(function (r) { return !!splitName(r.name).c; }); }
  function cpView(A) {
    var o = A.o, all = !!cfg.carAll, me = A.me, mk = me ? pKey(me) : '', rows = [], basis = '', nCls = 0;
    if (all) cpClasses(o).forEach(function (c) { if (!cpClassHas(o, c)) return; nCls++; rows = rows.concat(cpClassRows(A.evId, o, c, A.again).rows); });
    else { var R = cpClassRows(A.evId, o, A.cls, A.again); rows = R.rows; basis = R.basis; }
    if (!rows.length) return '<div class="vl-pnone">차 정보가 없어요</div>';
    var S = cpSlices(rows), ctx = A.evId + '|' + (all ? '*' : nmKey(A.cls)), myR = me ? rows.filter(function (r) { return r.k === mk; })[0] : null;
    var mySl = myR ? S.filter(function (c) { return c.rows.indexOf(myR) >= 0; })[0] : null;
    var selK = carSel[ctx] !== undefined ? carSel[ctx] : (mySl ? mySl.k : S[0].k), sel = S.filter(function (c) { return c.k === selK; })[0];
    var tb = all || !basis ? 'car' : 'rank',   /* v3.2.75: one table (car · 대수 · % · top 3) — 전체 / no ranks: car · 대수 · % */ tot = rows.length, named = S.filter(function (c) { return c.k !== '~none'; }).reduce(function (s, c) { return s + (c.k === '~etc' ? c.sub.split(' · ').length : 1); }, 0);
    var h = '<div data-cpx="' + esc(ctx) + '"><div class="vl-cpsc"><button data-carsc="0" class="' + (all ? '' : 'on') + '">' + esc(A.cls) + ' <small>' + (all ? '' : tot + '대') + '</small></button><button data-carsc="1" class="' + (all ? 'on' : '') + '">전체 클래스' + (all ? ' <small>' + tot + '대</small>' : '') + '</button></div>';
    h += '<div class="vl-cp' + (A.pit ? ' pit' : '') + (tb === 'rank' ? ' rk' : '') + '"><div class="vl-cppie">' + cpPie(S, selK, A.pit) + '</div><div class="vl-cpr"><div class="vl-cph"><b>' + esc(all ? '전체 클래스' : A.cls) + '</b><small>' + tot + '대 · 차 ' + named + '종류' + (all ? ' · ' + nCls + '개 클래스' : '') + '</small></div>';
    var medal = function (r) { return r >= 1 && r <= 3 ? ' m' + r : ''; };
    if (tb === 'car') h += '<div class="vl-cpt">' + S.map(function (c) { return '<div class="vl-cpl' + (c.k === selK ? ' on' : '') + '" data-carp="' + esc(c.k) + '"><i style="background:' + c.col + '"></i><b>' + esc(c.nm) + (mySl === c ? ' <span class="vl-mk">🏎</span>' : '') + (c.sub ? '<small>' + esc(c.sub) + '</small>' : '') + '</b><span>' + c.v + '대</span><em>' + Math.round(100 * c.v / tot) + '%</em></div>'; }).join('') + '</div>';
    else {
      var G = S;   /* v3.2.75: same order as 차종별 (a tap only marks it) */
      h += '<div class="vl-cpk">' + G.map(function (c) {
        var top = c.rows.filter(function (r) { return r.rank > 0; }).sort(function (a, b) { return a.rank - b.rank; }).slice(0, 3);
        return '<div class="vl-cpg' + (c === sel ? ' on' : '') + '"><div class="vl-cpn" data-carp="' + esc(c.k) + '"><i style="background:' + c.col + '"></i><b>' + esc(c.nm) + '</b><small>' + c.v + '대 · ' + Math.round(100 * c.v / tot) + '%</small></div>' +
          [0, 1, 2].map(function (j) { var r = top[j]; return r ? '<div class="vl-cpc' + (r.k === mk ? ' me' : '') + '"><b class="vl-cprb' + medal(r.rank) + '">' + r.rank + '등</b><span>' + esc(r.nm) + (r.k === mk ? ' <span class="vl-mk">🏎</span>' : '') + '</span></div>' : '<div class="vl-cpc em"></div>'; }).join('') + '</div>';
      }).join('') + '</div><div class="vl-cpb">순위 = ' + esc(basis) + ' · 차마다 상위 3명</div>';
    }
    if (sel) h += '<div class="vl-cpw"><i style="background:' + sel.col + '"></i><b>' + esc(sel.nm) + '</b> 출전 ' + sel.v + '명: ' + sel.rows.slice().sort(function (a, b) { return (a.rank || 999) - (b.rank || 999); }).map(function (r) { return '<span' + (r.k === mk ? ' class="me"' : '') + '>' + (r.rank && !all ? r.rank + '등 ' : '') + esc(r.nm) + (sel.k === '~etc' && r.car ? ' (' + esc(r.car) + ')' : '') + '</span>'; }).join(' · ') + '</div>';   /* v3.2.75: the picked car's drivers, at the bottom */
    if (myR) h += '<div class="vl-cpme"><span class="vl-mk">🏎</span> ' + esc(myR.nm) + ' = ' + esc(myR.car || '차 이름 없음') + (mySl ? ' (같은 차 ' + mySl.v + '대' + (myR.rank && !all ? ' · ' + myR.rank + '등' : '') + ')' : '') + '</div>';
    return h + '</div></div></div>';
  }
  /* v3.2.79: ⚖ 통합 — two grades of one class (Pro · Expert …) raced their own A-Main: one table "had they raced together".
     Both A-Mains are cut at T = the shorter race (each A-Main winner's time rounded down to the minute): laps up to the first
     crossing at/after T (how a real race ends, so the shorter class keeps its real result) → more laps first, then less time. */
  var UNIG = /\b(pro|expert|advanced|intermediate|sportsman|sport|amateur|novice|rookie|beginner)\b/i, UNIO = ['pro', 'expert', 'advanced', 'intermediate', 'sportsman', 'sport', 'amateur', 'novice', 'rookie', 'beginner'], uniPk = {};
  var UNIL = { pro: ['PRO', '프로'], expert: ['EX', '익스퍼트'], advanced: ['ADV', '어드밴스드'], intermediate: ['INT', '인터미디엇'], sportsman: ['SPT', '스포츠맨'], sport: ['SPT', '스포츠'], amateur: ['AM', '아마추어'], novice: ['NOV', '노비스'], rookie: ['RK', '루키'], beginner: ['BEG', '비기너'] };
  function uniGrade(c) { var m = String(c || '').match(UNIG); return m ? m[1].toLowerCase() : ''; }
  function uniBase(c) { return nmKey(String(c || '').replace(new RegExp(UNIG.source, 'ig'), ' ')); }
  function uniAMain(o, cls) { return evClassMains(o, cls).filter(function (r) { return /^a\s*-?\s*main$/i.test(String(r.label).trim()); })[0] || null; }
  function uniPairs(o, cls) {
    var g = uniGrade(cls), b = uniBase(cls); if (!g || !uniAMain(o, cls)) return [];
    return cpClasses(o).filter(function (c) { var g2 = uniGrade(c); return nmKey(c) !== nmKey(cls) && g2 && g2 !== g && uniBase(c) === b && !!uniAMain(o, c); });
  }
  /* every driver of one race: table + racerLaps laps */
  function uniParse(doc) {
    var tab = evParseRace(doc) || [], L = {};
    [].map.call(doc.querySelectorAll('script'), function (x) { return x.textContent; }).join('\n').split('racerLaps[').slice(1).forEach(function (ch) {
      var nm = (ch.match(/'driverName'\s*:\s*'([^']*)'/) || [])[1] || ''; if (!nm || L[pKey(nm)]) return;
      var re = /'lapNum'\s*:\s*'(\d+)'[\s\S]*?'time'\s*:\s*'([\d.]+)'/g, m, a = [];
      while ((m = re.exec(ch))) if (+m[1] > 0 && +m[2] > 0) a.push(Math.round(+m[2] * 1000) / 1000);
      L[pKey(nm)] = a;
    });
    return tab.map(function (r) { return { nm: r.name, pos: r.pos, lt: r.lt, fast: r.fast, laps: L[pKey(r.name)] || [] }; });
  }
  function uniLoad(evId, o, ids, again) {
    var U = o.uni = o.uni || {}, need = ids.filter(function (id) { var x = U[id]; return (!x || (!x.rows.length && Date.now() - x.t > 30000)) && !ev.loading['u' + id]; });
    if (!need.length) return false;
    need.forEach(function (id) {
      ev.loading['u' + id] = 1;
      getDoc('/results/?p=view_race_result&id=' + id).then(function (d) { U[id] = { t: Date.now(), rows: uniParse(d) }; }, function () { U[id] = { t: Date.now(), rows: [] }; }).then(function () {
        delete ev.loading['u' + id];
        if (ids.every(function (x) { return U[x] && !ev.loading['u' + x]; })) { if (evDone(evId)) evCachePut(evId, o); if (again) again(); }
      });
    });
    return true;
  }
  function uniLT(lt) { var p = String(lt || '').split('/'); return { L: +p[0] || 0, T: p.length > 1 ? toSec(p[1]) || 0 : 0 }; }
  function uniFmt(t) { var m = Math.floor(t / 60), r = t - m * 60; return m + ':' + (r < 10 ? '0' : '') + r.toFixed(3); }
  function uniView(A) {
    var o = A.o, ck = nmKey(A.cls), P = uniPairs(o, A.cls); if (!P.length) return '<div class="vl-pnone">같이 볼 클래스가 없어요</div>';
    var px = A.evId + '|' + ck, oth = P.filter(function (c) { return nmKey(c) === nmKey(uniPk[px] || ''); })[0] || P[0];
    var cls2 = [A.cls, oth].sort(function (a, b) { return UNIO.indexOf(uniGrade(a)) - UNIO.indexOf(uniGrade(b)); });   /* higher grade first */
    var R = cls2.map(function (c) { return uniAMain(o, c); }), busy = uniLoad(A.evId, o, R.map(function (r) { return r.id; }), A.again), U = o.uni || {};
    var me = A.me, mk = me ? pKey(me) : '';
    var G = cls2.map(function (c, i) { var g = uniGrade(c); return { c: c, g: g, b: (UNIL[g] || [g.toUpperCase()])[0], k: (UNIL[g] || [, g])[1], cl: i ? 'e' : 'p' }; });
    var badge = function (gi) { return '<span class="vl-ung ' + G[gi].cl + '">' + esc(G[gi].b) + '</span>'; };
    if (R.some(function (r) { var x = U[r.id]; return !x || !x.rows.length; })) return '<div class="vl-lxc"><div class="vl-pnone">' + (busy || R.some(function (r) { return ev.loading['u' + r.id]; }) ? '두 A메인 랩 기록을 읽는 중…' : 'A메인 결과를 읽지 못했어요') + '</div></div>';
    /* T per class: the winner's time rounded down to the minute; T = the shorter */
    var Tc = R.map(function (r) {
      var rows = U[r.id].rows, w = rows.filter(function (x) { return x.pos === 1; })[0] || rows[0], t = w.laps.length ? w.laps.reduce(function (a, v) { return a + v; }, 0) : uniLT(w.lt).T;
      return Math.max(60, Math.floor(t / 60) * 60);
    }), T = Math.min.apply(null, Tc), TM = Math.round(T / 60);
    var all = [];
    R.forEach(function (r, gi) {
      U[r.id].rows.forEach(function (x) {
        var k = 0, t = 0, est = false, cut = [];
        if (x.laps.length) { for (var i = 0; i < x.laps.length; i++) { t += x.laps[i]; k++; cut.push(x.laps[i]); if (t >= T) break; } }
        else { var lt = uniLT(x.lt); if (lt.L && lt.T) { if (lt.T <= T || Tc[gi] <= T) { k = lt.L; t = lt.T; } else { var av = lt.T / lt.L; k = Math.ceil(T / av - 1e-9); t = k * av; est = true; } } }
        if (!k) return;
        var b3 = 0; for (var j = 0; j + 2 < cut.length; j++) { var s3 = cut[j] + cut[j + 1] + cut[j + 2]; if (!b3 || s3 < b3) b3 = s3; }
        var fb = parseFloat(x.fast) || (x.laps.length ? Math.min.apply(null, x.laps) : 0);
        all.push({ nm: x.nm, gi: gi, pos: x.pos, k: k, t: t, est: est, best: fb, avg: t / k, t3: b3 });
      });
    });
    all.sort(function (a, b) { return b.k - a.k || a.t - b.t; });
    if (!all.length) return '<div class="vl-lxc"><div class="vl-pnone">A메인 기록이 없어요</div></div>';
    var L0 = all[0], beh = function (x) { return x === L0 ? '-' : x.k < L0.k ? (L0.k - x.k) + '랩' : '+' + (x.t - L0.t).toFixed(3); };
    var mn = function (f) { var v = all.map(f).filter(function (v) { return v > 0; }); return v.length ? Math.min.apply(null, v) : 0; }, bB = mn(function (x) { return x.best; }), bA = mn(function (x) { return x.avg; }), b3 = mn(function (x) { return x.t3; });
    var P1 = function (v, b) { return !v ? '-' : Math.abs(v - b) < 1e-9 ? '<span class="vl-unb">' + v.toFixed(3) + '</span>' : v.toFixed(3); };
    var mark = function (x) { return mk && pKey(x.nm) === mk ? ' class="me"' : ''; }, who = function (x) { return (mk && pKey(x.nm) === mk ? MK() : '') + (A.pit ? esc(pName(x.nm)) : nmH(x.nm)); };
    var ltH = function (x) { return x.k + '/' + uniFmt(x.t) + (x.est ? ' <small class="vl-une">추정</small>' : ''); };
    /* summary: my place, the nearest other-grade driver ahead and behind, and where the grades mix */
    var sum = '', mi = -1; all.forEach(function (x, i) { if (mk && pKey(x.nm) === mk) mi = i; });
    var gap = function (a, b) { return a.k !== b.k ? Math.abs(a.k - b.k) + '랩' : Math.abs(a.t - b.t).toFixed(3) + '초'; };
    if (mi >= 0) {
      var m0 = all[mi], up = null, dn = null; for (var i = mi - 1; i >= 0; i--) if (all[i].gi !== m0.gi) { up = all[i]; break; } for (i = mi + 1; i < all.length; i++) if (all[i].gi !== m0.gi) { dn = all[i]; break; }
      sum = MK() + esc(pName(m0.nm)) + '(' + esc(G[m0.gi].b) + ' ' + m0.pos + '등) → <b>통합 ' + (mi + 1) + '등</b>' +
        (dn ? ' · ' + esc(G[dn.gi].k) + ' ' + dn.pos + '등 ' + esc(pName(dn.nm)) + '보다 ' + gap(m0, dn) + ' 앞' : '') + (up ? (A.pit ? '<br>' : ', ') + esc(G[up.gi].k) + ' ' + up.pos + '등 ' + esc(pName(up.nm)) + '보다 ' + gap(m0, up) + ' 뒤' : '');
    }
    var fl = [0, 1].map(function (gi) { var ix = all.map(function (x, i) { return x.gi === gi ? i : -1; }).filter(function (i) { return i >= 0; }); return ix.length ? [ix[0], ix[ix.length - 1]] : null; }), mix = '';
    if (fl[0] && fl[1]) { var s0 = Math.max(fl[0][0], fl[1][0]), e0 = Math.min(fl[0][1], fl[1][1]); mix = '<span class="nw">' + (s0 <= e0 ? '두 등급이 섞이는 구간: ' + (s0 + 1) + '등 ~ ' + (e0 + 1) + '등' : '두 등급이 섞이지 않아요') + '</span>'; }
    var nOf = function (gi) { return U[R[gi].id].rows.length; };
    var h = '<div class="vl-lxc vl-un' + (A.pit ? ' my-tb pit' : '') + '"><div class="vl-unh"><div class="vl-unp">' + G.map(function (g, gi) { return '<div>' + badge(gi) + ' ' + esc(g.c) + (A.pit ? ' <span>' + Math.round(Tc[gi] / 60) + '분</span>' : ' · A메인 <span>' + Math.round(Tc[gi] / 60) + '분 · ' + nOf(gi) + '명</span>') + '</div>'; }).join('') + '</div>' +
      '<div class="vl-unt">기준 시간 <b>짧은 쪽 ' + TM + '분</b></div></div>';
    if (P.length > 1) h += '<div class="vl-stgs">' + P.map(function (c) { return '<button data-unip="' + esc(c) + '" data-unix="' + esc(px) + '" class="' + (c === oth ? 'on' : '') + '">' + esc(c) + '</button>'; }).join('') + '</div>';
    if (sum || mix) h += '<div class="vl-uns">' + [sum, mix].filter(Boolean).join(A.pit ? '<br>' : ' &nbsp;·&nbsp; ') + '</div>';
    if (A.pit) h += '<table class="vl-unt2"><thead><tr><th>#</th><th>선수</th><th class="r">' + TM + '분 랩/시간</th><th class="r">베스트</th></tr></thead><tbody>' + all.map(function (x, i) {
      return '<tr' + mark(x) + '><td>' + (i + 1) + '</td><td><div class="vl-unn">' + who(x) + '</div><div class="vl-uno">' + badge(x.gi) + ' ' + x.pos + '등</div></td><td class="r">' + ltH(x) + '<div class="vl-uno">' + beh(x) + '</div></td><td class="r">' + P1(x.best, bB) + '</td></tr>';
    }).join('') + '</tbody></table>';
    else h += '<div class="px-sw"><table class="vl-unt2 wide"><thead><tr><th>#</th><th>등급</th><th class="l">선수</th><th>원래 A메인</th><th>' + TM + '분 랩/시간</th><th>차이</th><th>베스트</th><th>평균 랩</th><th>Top 3</th></tr></thead><tbody>' + all.map(function (x, i) {
      return '<tr' + mark(x) + '><td>' + (i + 1) + '</td><td class="c">' + badge(x.gi) + '</td><td class="l">' + who(x) + '</td><td class="o">' + Math.round(Tc[x.gi] / 60) + '분 ' + x.pos + '등</td><td>' + ltH(x) + '</td><td>' + beh(x) + '</td><td>' + P1(x.best, bB) + '</td><td>' + P1(x.avg, bA) + '</td><td>' + P1(x.t3, b3) + '</td></tr>';
    }).join('') + '</tbody></table></div>';
    h += '<div class="vl-unf">예상 순위 · 두 경기는 시간대가 달라 노면 차이가 있을 수 있음' + (A.pit ? '' : ' · ' + TM + '분이 된 뒤 첫 통과까지(실제 레이스가 끝나는 방식)' + (Tc[0] !== Tc[1] ? ', ' + Math.round(Math.min(Tc[0], Tc[1]) / 60) + '분 경기는 실제 결과 그대로' : '') + ' · 각 칸 1등 보라 글자') + (all.some(function (x) { return x.est; }) ? ' · 추정 = 랩 기록이 없어 평균 랩으로 계산' : '') + '</div>';
    return h + '</div>';
  }
  function resStages(A) {
    var o = A.o, ck = nmKey(A.cls), rk = o.ranks || [];
    var qr = rk.filter(function (r) { return stgOf(r.name) === 'qual'; }).sort(function (a, b) { return rnum(a.name) - rnum(b.name); });
    var sr = rk.filter(function (r) { return stgOf(r.name) === 'seed'; }).sort(function (a, b) { return rnum(a.name) - rnum(b.name); });
    var cm = evClassMains(o, A.cls);
    var av = { fin: !!A.finT, main: cm.length > 0 || !!A.mainT, qual: qr.length > 0 || !!A.ptsT, seed: sr.length > 0, car: false, uni: false };
    try { av.car = cpClassHas(o, A.cls) || (!!cfg.carAll && cpHas(o)); } catch (e) {}
    try { av.uni = uniPairs(o, A.cls).length > 0; } catch (e) {}
    if (!av.fin && !av.main && !av.qual && !av.seed && !av.car) return '<div class="vl-pnone">이 클래스의 결과가 아직 없어요</div>';
    /* a picked tab stays (any event); a live event opens on the stage running now (the latest one with results) */
    var want = stgPk && (!A.live || stgPk.ev === A.evId) ? stgPk.k : '';
    var cur = av[want] ? want : STG.map(function (x) { return x[0]; }).filter(function (k) { return av[k] && k !== 'car' && k !== 'uni' && !(k === 'fin' && A.finWait); })[0] || STG.map(function (x) { return x[0]; }).filter(function (k) { return av[k]; })[0];
    var muLs = A.mu ? Object.keys(A.muL || { A: 1 }).sort() : [];
    var sm = { main: muLs.length ? muLs.join(' · ') : cm.length ? cm.slice(0, 3).map(function (r) { return mainKo(r.label).replace(/메인$/, ''); }).reverse().join(' · ') + (cm.length > 3 ? ' …' : '') : '', qual: (A.ptsT ? '포인트' + (qr.length ? ' · ' : '') : '') + qr.map(function (r) { return 'R' + rnum(r.name); }).join(' · '), seed: sr.map(function (r) { return 'R' + rnum(r.name); }).join(' · ') };
    var stgL = STG.filter(function (x) { return (x[0] !== 'seed' || av.seed) && (x[0] !== 'car' || av.car) && (x[0] !== 'uni' || av.uni); });
    var h = '<div class="vl-stg' + (av.seed ? '' : ' s3') + '" style="grid-template-columns:repeat(' + stgL.length + ',1fr);max-width:' + (stgL.length * 180) + 'px">' + stgL.map(function (x) {
      return '<button data-stg="' + x[0] + '" class="' + (x[0] === cur ? 'on' : '') + (av[x[0]] ? '' : ' dim') + '"' + (av[x[0]] ? '' : ' disabled') + '>' + x[1] + (sm[x[0]] && !A.pit ? '<small>' + esc(sm[x[0]]) + '</small>' : '') + '</button>';
    }).join('') + '</div>';
    if (!A.pit) h += '<div class="vl-stgn">← 최근 · 시간 순서</div>';
    var ctx = A.evId + '|' + ck + '|' + cur, subBar = function (L, def) {
      var K = L.filter(function (x) { return x.k; }), s = K.some(function (x) { return x.k === stgSub[ctx]; }) ? stgSub[ctx] : K.some(function (x) { return x.k === def; }) ? def : (K[0] || {}).k;
      return { s: s, h: K.length > 1 ? '<div class="vl-stgs">' + L.map(function (x) { return x.sep ? '<span class="vl-stgsep">' + esc(x.sep) + '</span>' : '<button data-stgs="' + esc(x.k) + '" data-ctx="' + esc(ctx) + '" class="' + (x.k === s ? 'on' : '') + (x.sum ? ' sum' : '') + '">' + esc(x.t) + '</button>'; }).join('') + '</div>' : '' };
    };
    var me = A.me, mk = me ? pKey(me) : '', mark = function (n) { return me && pKey(n) === mk ? ' class="me"' : ''; }, who = function (n) { return (me && pKey(n) === mk ? MK() : '') + (A.pit ? esc(pName(n)) : nmH(n)); };
    var card = function (t, body) { return '<div class="vl-lxc' + (A.pit ? ' my-tb' : '') + '">' + (t ? '<h5>' + t + '</h5>' : '') + body + '</div>'; };
    var rankT = function (rr, seed) {
      if (rr === undefined) return '<div class="vl-pnone">순위를 읽는 중…</div>';
      var L = (rr || []).filter(function (r) { return !r.cls || nmKey(r.cls).indexOf(ck) === 0 || ck.indexOf(nmKey(r.cls)) === 0; });
      if (seed) L = L.slice().sort(function (a, b) { var x = toSec(a.t3) || 1e9, y = toSec(b.t3) || 1e9; return x - y; });
      if (!L.length) return '<div class="vl-pnone">이 클래스 기록이 없어요</div>';
      return '<div class="px-sw"><table class="vl-lt rs-t"><thead><tr><th>#</th><th>선수</th>' + (seed ? '<th>Top 3</th><th>베스트</th>' : '<th>랩/시간</th><th>Top 3</th>') + (A.pit ? '' : (seed ? '<th>랩/시간</th>' : '<th>베스트</th>') + '<th>히트</th>') + '</tr></thead><tbody>' +
        L.map(function (r, i) { return '<tr' + mark(r.name) + '><td>' + (i + 1) + '</td><td>' + who(r.name) + '</td>' + (seed ? '<td><b>' + esc(r.t3 || '-') + '</b></td><td>' + esc(r.fast || '-') + '</td>' : '<td><b>' + esc(r.lt || '-') + '</b></td><td>' + esc(r.t3 || '-') + '</td>') + (A.pit ? '' : (seed ? '<td>' + esc(r.lt || '-') + '</td>' : '<td>' + esc(r.fast || '-') + '</td>') + '<td>' + esc(r.heat || '') + '</td>') + '</tr>'; }).join('') + '</tbody></table></div>';
    };
    if (me && cur !== 'fin' && cur !== 'car' && cur !== 'uni' && A.clsAll && A.clsAll.length) h += myRacesH(A.evId, o, A.cls, A.clsAll, me, A.pit, A.again, cur);
    if (cur === 'uni') { try { h += uniView(A); } catch (e) { h += '<div class="vl-pnone">통합 순위를 만들지 못했어요</div>'; } return h; }
    if (cur === 'car') { try { h += cpView(A); } catch (e) { h += '<div class="vl-pnone">차 그래프를 그리지 못했어요</div>'; } return h; }
    if (cur === 'fin') h += A.finT;
    else if (cur === 'main') {
      var LM = [], defM = '';
      if (A.mu) {   /* multi-mains: A total · A1 · A2 · A3 | B total · B1 … top main first, each total in front */
        var Ls = Object.keys(A.muL || { A: 1 }); cm.forEach(function (r) { var l = raceL(r.label); if (l && Ls.indexOf(l) < 0) Ls.push(l); }); Ls.sort();
        Ls.forEach(function (l, gi) { var rs = cm.filter(function (r) { return raceL(r.label) === l; }); if (!rs.length && !(A.muL || {})[l]) return; LM.push({ sep: l + '메인' }); if ((A.muL || {})[l] || (l === 'A' && A.muT)) LM.push({ k: 'sum' + l, t: l + ' 합계', sum: 1 }); rs.slice().reverse().forEach(function (r) { LM.push({ k: String(r.id), t: mainKo(r.label).replace(/메인$/, '') }); }); });   /* A1 · A2 · A3 */
        defM = A.live && cm[0] ? String(cm[0].id) : 'sum' + (A.myL && Ls.indexOf(A.myL) >= 0 ? A.myL : 'A');   /* live: the leg running now */
      } else { LM = cm.slice().reverse().sort(function (a, b) { return (raceL(a.label) || 'Z').localeCompare(raceL(b.label) || 'Z'); }).map(function (r) { return { k: String(r.id), t: mainKo(r.label) }; }); defM = cm[0] ? String(cm[0].id) : ''; }   /* top main first, legs in order; opens on the latest */
      var sb = subBar(LM, defM); h += sb.h;
      if (/^sum/.test(sb.s || '')) { var sl = sb.s.slice(3) || 'A'; h += (A.muL || {})[sl] || (sl === 'A' ? A.muT || A.finT : ''); }
      else if (cm.length) {
        var r0 = cm.filter(function (r) { return String(r.id) === sb.s; })[0] || cm[0], rows = (o.races || {})[r0.id];
        if (!rows) { evRacesLoad(A.evId, o, [r0], A.again); h += '<div class="vl-pnone">메인 결과를 읽는 중…</div>'; }
        else h += card(esc(mainKo(r0.label)) + (A.pit ? '' : '<small>' + esc(A.cls) + '</small>'), '<div class="px-sw"><table class="vl-lt rs-t rs-mn2"><thead><tr><th>#</th><th>선수</th><th>랩/시간</th><th>베스트</th></tr></thead><tbody>' +
          rows.map(function (x) { return '<tr' + mark(x.name) + '><td>' + x.pos + '</td><td>' + who(x.name) + '</td><td>' + esc(x.lt) + '</td><td>' + esc(x.fast) + '</td></tr>'; }).join('') + '</tbody></table></div>');
      } else h += A.mainT || '';
    } else if (cur === 'qual') {
      var LQ = qr.map(function (r) { return { k: r.href, t: rndKo(r.name) }; }); if (A.ptsT) LQ.unshift({ k: 'pts', t: '포인트', sum: 1 });
      var sq = subBar(LQ, qr.length ? qr[qr.length - 1].href : 'pts');   /* points first, rounds oldest → newest; opens on the latest round */ h += sq.h;
      if (sq.s === 'pts') h += A.ptsT;
      else { var rq = qr.filter(function (r) { return r.href === sq.s; })[0]; if (rq) h += card(esc(rndKo(rq.name)) + ' 순위', rankT(evX(A.evId, o, 'rk' + rq.name, rq.href, evParseRank, A.again), false)); }
    } else if (cur === 'seed') {
      var LS = sr.map(function (r) { return { k: r.href, t: rndKo(r.name) }; }), ss = subBar(LS); h += ss.h;
      var rs0 = sr.filter(function (r) { return r.href === ss.s; })[0] || sr[0];
      h += card(esc(rndKo(rs0.name)) + ' 순위<small>Top 3 연속 순 · 예선 조 편성용 · 예선 포인트에 안 들어감</small>', rankT(evX(A.evId, o, 'rk' + rs0.name, rs0.href, evParseRank, A.again), true));
    }
    return h;
  }
  /* my seeding place in a class (latest seeding round, ranked by Top 3) */
  function seedOf(evId, o, cls, me, again) {
    if (!me) return null; var sr = (o.ranks || []).filter(function (r) { return stgOf(r.name) === 'seed'; }).sort(function (a, b) { return rnum(b.name) - rnum(a.name); })[0]; if (!sr) return null;
    var rr = evX(evId, o, 'rk' + sr.name, sr.href, evParseRank, again); if (!rr) return null;
    var ck = nmKey(cls), L = rr.filter(function (r) { return !r.cls || nmKey(r.cls).indexOf(ck) === 0 || ck.indexOf(nmKey(r.cls)) === 0; }).sort(function (a, b) { return (toSec(a.t3) || 1e9) - (toSec(b.t3) || 1e9); });
    for (var i = 0; i < L.length; i++) if (pKey(L[i].name) === pKey(me)) return { pos: i + 1, t3: L[i].t3 };
    return null;
  }
  /* a refresh of the same view keeps the reader where they were (the box keeps its height while parts reload) */
  function keepScroll(box, key, fn) {
    var b = $('vl_body'), st = b ? b.scrollTop : 0, same = !!box && box._ksKey === key;
    if (box) { if (same) { box.style.minHeight = box.offsetHeight + 'px'; clearTimeout(box._ksT); box._ksT = setTimeout(function () { box.style.minHeight = ''; }, 2500); } else box.style.minHeight = ''; }
    fn(); if (box) box._ksKey = key;
    if (same && b && b.scrollTop !== st) b.scrollTop = st;
  }
  /* phone (Pit): this tab is 🏆 종합 순위 only — the event list there is 내 대회 */
  function resPit() { return root.classList.contains('vl-pit'); }
  function resTp() { return resPit() ? !!cfg.pitTp : cfg.resMode === 'tp'; }
  function resSr() { return !resTp() && (resPit() || cfg.resMode === 'sr'); }
  function pitTog(sr) { return '<div class="pit-tg"><span class="sr-tg"><button data-mygo="my"' + (sr ? '' : ' class="on"') + '>📋 내 대회</button><button data-mygo="res"' + (sr === true ? ' class="on"' : '') + '>🏆 종합 순위</button><button data-mygo="tp"' + (sr === 'tp' ? ' class="on"' : '') + '>🏅 TOP 20</button></span></div>'; }
  function renderRes() { keepScroll($('vl_res'), [ev.sel, ev.cls, cfg.resMode, cfg.pitTp, myName(), cfg.resPer].join('|'), renderRes0); }
  function renderRes0() {
    var box = $('vl_res'); if (!box) return;
    if (!ev.list) { box.innerHTML = '<div class="vl-pnone">' + (ev.err ? '⚠ ' + esc(ev.err) : '대회 목록을 읽는 중…') + '</div>'; evListLoad(renderRes); return; }
    var me = myName(), cache = evCacheGet(), q = nmKey(ev.q), mn = +cfg.resMin || 0;
    var tog = '<span class="sr-tg"><button data-rmode="ev"' + (cfg.resMode !== 'sr' && cfg.resMode !== 'tp' ? ' class="on"' : '') + '>📋 대회별</button><button data-rmode="sr"' + (cfg.resMode === 'sr' ? ' class="on"' : '') + '>🏆 종합 순위</button><button data-rmode="tp"' + (cfg.resMode === 'tp' ? ' class="on"' : '') + '>🏅 TOP 20</button></span>';
    if (resTp()) { renderTop20(box, tog, me); return; }
    if (resSr()) { renderSeries(box, (resPit() ? pitTog(true) : '') + '<div class="rs-top">' + (resPit() ? '' : tog) + '<span class="lab">기간</span>' + RPER.map(function (x) { return '<button class="rs-p' + ((cfg.resPer || 'year') === x[0] ? ' on' : '') + '" data-rper="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '<span class="lab sp">선수</span><button class="rs-who" data-dpk="1">' + (me ? '<span class="vl-mk">🏎</span>' + esc(me) : '선수 고르기') + ' ▾</button></div>'); return; }
    /* period + at least N drivers (today's event always) */
    var RE = resEvs(), per = RE.per, perAll = RE.inPer.length, todayE = RE.todayE;
    /* the driver's cars in this period (events read so far) */
    var cars = {}, joined = 0, msOf = {}, wait = 0;
    var offN = 0;
    if (me) per.forEach(function (e) { var o = evGet(e.id, cache); if (!o) { if (ev.off && ev.fail && ev.fail[e.id]) offN++; else wait++; return; } var ms = evMineAll(o, me); msOf[e.id] = ms; if (!ms.length) return; joined++; var seen = {}; ms.forEach(function (m) { var k = (m.car || '').toLowerCase(); if (!k || seen[k]) return; seen[k] = 1; cars[k] = cars[k] || { d: m.car, n: 0 }; cars[k].n++; }); });
    var CAR = me && cfg.car && cars[cfg.car] ? cfg.car : '';
    /* a driver picked: only the events he raced in (read so far) — none picked: every event; today's event always on top */
    var lst = per.filter(function (e) { return !q || nmKey(e.name).indexOf(q) >= 0 || e.date.indexOf(ev.q) >= 0; })
      .filter(function (e) { if (!me || e === todayE) return true; var ms = msOf[e.id]; return ms && ms.length && (!CAR || ms.some(function (m) { return (m.car || '').toLowerCase() === CAR; })); }).slice(0, 200);
    if (!ev.picked && todayE && lst.indexOf(todayE) >= 0) ev.sel = todayE.id;   /* today's event opens by itself */
    if (ev.sel && !lst.some(function (e) { return e.id === ev.sel; })) ev.sel = '';
    var top = '<div class="rs-top">' + tog + '<span class="lab">기간</span>' + RPER.map(function (x) { return '<button class="rs-p' + ((cfg.resPer || 'year') === x[0] ? ' on' : '') + '" data-rper="' + x[0] + '">' + x[1] + '</button>'; }).join('') +
      '<span class="lab sp">선수</span><button class="rs-who" data-dpk="1">' + (me ? '<span class="vl-mk">🏎</span>' + esc(me) : '선수 고르기') + ' ▾</button>' +
      (me && Object.keys(cars).length ? '<span class="lab sp">차</span><button class="rs-car' + (!CAR ? ' on' : '') + '" data-rcar="">전체 <small>' + joined + '</small></button>' + Object.keys(cars).map(function (k) { return '<button class="rs-car' + (CAR === k ? ' on' : '') + '" data-rcar="' + esc(k) + '" data-rcd="' + esc(cars[k].d) + '">' + esc(cars[k].d) + ' <small>' + cars[k].n + '</small></button>'; }).join('') : '') + '</div>';
    if (!ev.sel && lst.length && !me) ev.sel = lst[0].id;   /* a driver picked: nothing selected = his graph */
    var perN = RPER.filter(function (x) { return x[0] === (cfg.resPer || 'year'); })[0][1];
    var left = '<div class="vl-lxc rs-l"><div class="rs-lh">' + (ev.off ? '<div class="rs-off">📴 오프라인 · ' + new Date(ev.off).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' 저장 목록 · 저장된 대회만 열려요</div>' : '') + '<h5>대회 목록<small>' + perN + ' ' + perAll + '개 중 ' + per.length + '개' + (me ? ' · 참가 ' + joined : '') + '</small></h5>' +
      '<div class="rs-min">참가 <span class="pjc"><button data-rmin="-1">−</button><input type="number" class="rminin" min="0" max="99" value="' + mn + '">명<button data-rmin="1">+</button></span> 이상만</div>' +
      '<input id="vl_rsq" type="search" placeholder="대회 이름 · 날짜 찾기" value="' + esc(ev.q) + '"></div>' +
      lst.map(function (e) {
        var o = evGet(e.id, cache), ms = o && me ? evMineAll(o, me) : [], m = ms[0], td = e === todayE;
        return '<div class="rs-e' + (e.id === ev.sel ? ' on' : '') + '" data-ev="' + e.id + '"><b>' + esc(e.name) + (td ? ' <span class="rs-lv">● 진행 중</span>' : '') + '</b><span>' + (td ? (e.date.slice(0, 10) === todayS() ? '오늘 ' : '현지 ') : '') + esc(e.date.replace(/-/g, '.').slice(td ? 5 : 0, 10)) + ' · ' + (e.d || e.n) + '명</span>' + (m ? (ms.length > 1 ? '<em>' + ms.length + '종목</em>' : '') + ms.map(function (x) { return '<em class="cl">' + esc(x.cls) + (x.car ? ' <span class="vl-car">(' + esc(x.car) + ')</span>' : '') + ' · ' + evLine(x) + '</em>'; }).join('') : '') + '</div>';
      }).join('') + resXline(RE) + (me && wait ? '<div class="rs-wait">⏳ 참가 확인 중 · ' + wait + '개 남음</div>' : '') + (me && offN ? '<div class="rs-wait">📴 저장 안 된 대회 ' + offN + '개 — 인터넷 연결 뒤 확인</div>' : '') + (!lst.length && !(me && (wait || offN)) ? '<div class="vl-pnone">' + (me ? '이 기간에 참가한 대회가 없어요' : '이 기간에 대회가 없어요') + '</div>' : '') + '</div>';
    var o = ev.sel ? ev.data[ev.sel] || evGet(ev.sel, cache) : null, right, again = function () { setTimeout(function () { if (cfg.tab === 'res') renderRes(); }, 0); }, live = !!(todayE && ev.sel === todayE.id);
    if (!ev.sel) right = me ? resGraph(per, cache, CAR, joined, wait) : '<div class="vl-pnone"></div>';
    else if (!o) { right = '<div class="vl-pnone">' + (ev.off ? '📴 오프라인 — 이 대회는 저장된 결과가 없어요' : '대회 결과를 읽는 중…') + '</div>'; evLoad(ev.sel, again); }
    else {
      var ms = me ? evMineAll(o, me) : [], m = ms[0] || null, names = o.classes.map(function (c) { return c.name; });
      Object.keys(o.multi || {}).concat(Object.keys(o.points || {})).forEach(function (k) { if (!names.some(function (n) { return nmKey(n) === k; })) names.push(((o.multi || {})[k] || {}).name || ((o.points || {})[k] || {}).name || k); });
      var liveCls = ''; try { liveCls = live && SC() && SC().raceData ? nmKey(SC().raceData.className || '') : ''; } catch (e) {}
      var msLive = liveCls ? ms.filter(function (x) { return nmKey(x.cls) === liveCls; })[0] : null;
      if (live && msLive && !ev.clsPick) ev.cls = msLive.cls;   /* today: the class racing now, until a class is picked */
      if (!ev.cls || !names.some(function (n) { return nmKey(n) === nmKey(ev.cls); })) ev.cls = m ? m.cls : names[0] || '';
      var ck = nmKey(ev.cls), cl = o.classes.filter(function (c) { return nmKey(c.name) === ck; })[0], pt = (o.points || {})[ck], mu = (o.multi || {})[ck], mk = pKey(me);
      var meta = (ev.list.filter(function (e) { return e.id === ev.sel; })[0] || {});
      /* per class the driver ran (the picked class and every other one): mains · bump-ups · main entry · best of the day */
      var PCC = {}, pcOf = function (cls) {
        var kk = nmKey(cls); if (PCC[kk]) return PCC[kk];
        var P = PCC[kk] = { entry: {} };
        P.mains = me ? evClassMains(o, cls) : []; P.waitR = P.mains.length && evRacesLoad(ev.sel, o, P.mains, again);
        P.mine = P.mains.filter(function (r) { return (o.races[r.id] || []).some(function (x) { return pKey(x.name) === mk; }); });
        P.upOf = function (r) { var i = P.mains.indexOf(r), up = {}; P.mains.slice(0, i).forEach(function (u) { (o.races[u.id] || []).forEach(function (x) { up[pKey(x.name)] = 1; }); }); return up; };
        if (sheet) sheet.filter(function (h) { return nmKey(h.label).indexOf(kk) === 0; }).sort(function (a, b) { return a.num - b.num; }).forEach(function (h) {
          var lab = h.label.slice(cls.length).replace(/^[\s\-:]+/, '').replace(/-?\s*main$/i, '') || h.label;
          h.rows.forEach(function (r) { var q = pKey(r.name); if (!P.entry[q]) P.entry[q] = lab + ' · ' + r.pos + '번'; });
        });
        P.hasEntry = Object.keys(P.entry).length > 0;
        P.bests = null;
        if (me && ms.some(function (x) { return nmKey(x.cls) === kk; })) {
          var cand = [];
          (o.ranks || []).forEach(function (rk) {
            var rr = evX(ev.sel, o, 'rk' + rk.name, rk.href, evParseRank, again); if (!rr) return;
            rr.filter(function (r) { return pKey(r.name) === mk && (!r.cls || nmKey(r.cls) === kk); }).forEach(function (r) {
              var at = (o.rows || []).filter(function (x) { return nmKey(x.sec) === nmKey(rk.name) && nmKey(x.name).indexOf(kk) === 0 && new RegExp('heat\\s*' + r.heat + '\\s*/', 'i').test(x.name); })[0];
              cand.push({ w: rndKo(rk.name) + (r.heat ? ' · 히트 ' + r.heat : '') + (at && at.at ? ' · ' + at.at : ''), f: r.fast, t3: r.t3, lt: r.lt });
            });
          });
          P.mains.forEach(function (r) { (o.races[r.id] || []).filter(function (x) { return pKey(x.name) === mk; }).forEach(function (x) { var at = (o.rows || []).filter(function (y) { return y.id === r.id; })[0]; cand.push({ w: r.label + (at && at.at ? ' · ' + at.at : ''), f: x.fast, t3: x.t3, lt: x.lt }); }); });
          var pick = function (q) { var b = null; cand.forEach(function (c) { var v = toSec(c[q]); if (v > 0 && (!b || v < toSec(b[q]))) b = c; }); return b; };
          var pickLT = function () { var b = null, sc = function (c) { var m2 = String(c.lt).match(/^(\d+)\/(.+)$/); return m2 ? [+m2[1], toSec(m2[2])] : null; }; cand.forEach(function (c) { var x = sc(c); if (!x) return; var bs = b && sc(b); if (!bs || x[0] > bs[0] || (x[0] === bs[0] && x[1] < bs[1])) b = c; }); return b; };
          P.bests = { f: pick('f'), t3: pick('t3'), lt: pickLT() };
          if (!P.bests.f && !P.bests.t3 && !P.bests.lt) P.bests = null;
        }
        return P;
      };
      var msh = (o.lineups || []).filter(function (l) { return /main/i.test(l.name); })[0], sheet = msh ? evX(ev.sel, o, 'sh' + msh.id, '/results/?p=view_heat_sheet&id=' + msh.id, evParseSheet, again) : null;
      var P0 = pcOf(ev.cls), mains = P0.mains, waitR = P0.waitR, mine = P0.mine, upOf = P0.upOf, entry = P0.entry, hasEntry = P0.hasEntry, bests = P0.bests;
      ms.forEach(function (x) { pcOf(x.cls); });
      /* today: rounds so far (heat sheets) and the driver's next heat */
      var strip = '', nextH = '';
      if (live) {
        var rs = (o.lineups || []).filter(function (l) { return !/entry/i.test(l.name); }).map(function (l) { return { l: l, s: evX(ev.sel, o, 'sh' + l.id, '/results/?p=view_heat_sheet&id=' + l.id, evParseSheet, again) }; });
        rs.sort(function (a, b) { var r = function (n) { return /seed/i.test(n) ? 0 : /qual/i.test(n) ? 1 : 2; }; return r(a.l.name) - r(b.l.name) || (+(a.l.name.match(/\d+/) || [0])[0]) - (+(b.l.name.match(/\d+/) || [0])[0]); });
        var nowSet = false;
        strip = '<div class="rs-strip">' + rs.map(function (x) {
          var hs = (x.s || []).filter(function (h) { return nmKey(h.label).indexOf(ck) === 0; }), dn = hs.filter(function (h) { return h.done; }).length, cls2 = 'w', tx = rndKo(x.l.name);
          if (x.s === undefined) tx += ' …';
          else if (hs.length && dn === hs.length) { cls2 = 'ok'; tx += ' ✔'; }
          else if (!nowSet && hs.length) {
            nowSet = true; cls2 = 'now'; var cur = hs.filter(function (h) { return !h.done; })[0];
            tx += dn ? ' 진행 중 · ' + (hs.indexOf(cur) + 1) + '/' + hs.length : ' 다음';
            var myH = me ? hs.filter(function (h) { return h.rows.some(function (r) { return pKey(r.name) === mk; }); })[0] : null;
            if (myH && !myH.done) nextH = rndKo(x.l.name) + ' · 히트 ' + (hs.indexOf(myH) + 1) + '/' + hs.length + '|' + (myH === cur ? (dn ? '지금 · 다음 차례' : '첫 히트') : '지금 히트 ' + (hs.indexOf(cur) + 1));
          }
          return '<span class="' + cls2 + '">' + esc(tx) + '</span>';
        }).join('') + '</div>';
      }
      right = '<div class="rs-h"><b>' + esc(meta.name || o.name) + '</b><span>' + (live ? '오늘 ' : '') + esc((meta.date || '').replace(/-/g, '.').slice(0, 10)) + '</span>' + (live ? (ev.loading[ev.sel] ? '<span class="rs-live">⟳ 새 결과 읽는 중…</span>' : '<span class="rs-live"><i>●</i> 진행 중 · 🔄 새로를 누르면 다시 읽기 · 마지막 ' + new Date(o.t).toTimeString().slice(0, 8) + '</span>') + '<button class="rs-rf" data-rsrf="1" title="지금 다시 읽기">🔄 새로</button>' : '') + '<a href="/results/?p=view_event&id=' + esc(ev.sel) + '" target="_blank" rel="noopener">LiveRC ↗</a></div>' +
        strip + '<div class="rs-chips">' + names.map(function (n) { return '<button class="rs-c' + (nmKey(n) === ck ? ' on' : '') + '" data-cls="' + esc(n) + '">' + esc(n) + '</button>'; }).join('') + '</div>';
      if (me) {
        var B = function (lab, val, sub, cls) { return '<span' + (cls ? ' class="' + cls + '"' : '') + '><small>' + lab + '</small><b>' + val + '</b>' + (sub ? '<i' + (cls === 'gb' ? ' class="g"' : '') + '>' + sub + '</i>' : '') + '</span>'; };
        var flow = function (mm) {
          var on = nmKey(mm.cls) === ck, P = pcOf(mm.cls), sd0 = seedOf(ev.sel, o, mm.cls, me, again), h = '<div class="rs-flow">' + (sd0 ? B('🌱 시딩', sd0.pos + '등', 'Top 3 ' + esc(sd0.t3 || '-'), 'sd') : '') + (mm.q ? B('예선 포인트' + (o.ptsName && /\(/.test(o.ptsName) ? ' ' + esc((o.ptsName.match(/\(([^)]*)\)/) || [])[1].replace(/\s*of\s*/i, '/')) : ''), mm.q.pos + '등') : '');
          if (live && liveCls && nmKey(mm.cls) === liveCls) {   /* the prediction belongs to the class racing now */
            var pr = null; try { var dd = SC() ? list(SC().driverData).filter(function (x) { return pKey(nameOf(x)) === mk; })[0] : null; if (dd && qd.pred) pr = qd.pred[nmKey(nameOf(dd))]; } catch (e) {}
            if (pr && pr.rank) h += B('이번 라운드 예상 · LAP X', pr.rank + '등', pr.chg ? (pr.chg > 0 ? '▲' + pr.chg : '▼' + (-pr.chg)) : '');
          }
          if (on && live && nextH) h += B('다음 히트', esc(nextH.split('|')[0]), esc(nextH.split('|')[1]));
          if (P.hasEntry) h += B('메인 엔트리', esc(P.entry[mk] || '-'), '');
          if (mm.mm) {   /* Triple / Double A-Main: every leg, then the total */
            var M = (o.multi || {})[nmKey(mm.cls)], used = multiUsed(M, mm.mm), drop = [];
            h += mm.mm.legs.map(function (l, i) { var nm = M.legN[i] || 'A' + (i + 1); var ok = l && l.L > 0; if (ok && !used[i]) drop.push(nm); return B(esc(nm), ok ? l.pos + '등' : '-', ok ? l.pts + '점 · ' + fmtLegLT(l) : '', ok && !used[i] ? 'dr' : ''); }).join('') +
              B(drop.length ? esc(drop.join('·')) + ' 빠짐' : '합계', mm.mm.points + '점', '', 'tot');
          } else if (P.mine.length) {   /* engine: mains from the lowest up, bump-ups in green */
            h += P.mine.slice().reverse().map(function (r) { var x = (o.races[r.id] || []).filter(function (y) { return pKey(y.name) === mk; })[0], up = P.upOf(r)[mk]; return B(esc(r.label), x.pos + '등', up ? '⬆ 범프 업' : esc(x.lt), up ? 'gb' : ''); }).join('');
          } else if (mm.fin && /main/i.test(mm.fin.race)) h += B(esc(mm.fin.race), (((mm.fin.res.match(/^\[(\d+)\]/) || [])[1]) || '-') + '등', '');
          if (mm.fin || mm.mm) h += B('최종', (mm.fin ? mm.fin.pos : mm.mm.pos) + '등', '', 'fin');
          if (P.bests) {
            if (P.bests.f) h += B('베스트 랩', esc(P.bests.f.f), esc(P.bests.f.w), 'bl');
            if (P.bests.t3) h += B('Top 3 연속', esc(P.bests.t3.t3), esc(P.bests.t3.w), 'bl');
            if (P.bests.lt) h += B('최고 랩/시간', esc(P.bests.lt.lt), esc(P.bests.lt.w), 'bl');
          } else if (mm.fin && !mm.mm) h += B('기록', esc(resNoBr(mm.fin.res)), '');
          return h + '</div>';
        };
        var msL = ms.length ? ms : (live && me ? [{ cls: ev.cls, fin: null, q: pt ? pt.rows.filter(function (r) { return pKey(r.name) === mk; })[0] : null }] : []);
        right += msL.length ? '<div class="rs-me"><b>' + MK() + esc(me) + '</b>' + (msL.length > 1 ? ' <span class="rs-n">' + msL.length + '종목 참가</span>' : '') +
          msL.map(function (mm) { var on = nmKey(mm.cls) === ck; return '<div class="rs-mc' + (on ? ' on' : '') + '" data-cls="' + esc(mm.cls) + '"><div class="rs-mn">' + esc(mm.cls) + (mm.car ? ' <span class="vl-car">(' + esc(mm.car) + ')</span>' : '') + (on ? '' : ' <small>눌러서 표 보기</small>') + '</div>' + flow(mm) + '</div>'; }).join('') + '</div>'
          : '<div class="rs-me no">' + MK() + esc(me) + ' — 이 대회 기록 없음</div>';
      }
      var finWait = false, isMe = function (n) { return me && pKey(n) === mk; }, mark = function (n) { return isMe(n) ? ' class="me"' : ''; }, who = function (n) { return (isMe(n) ? MK() : '') + nmH(n); };
      try { muFill(ev.sel, o, ev.cls, again); } catch (e) {}
      var finT = '', MU = muAll(o, ev.cls);
      var legTd = function (m, r) { var used = multiUsed(m, r); return r.legs.map(function (l, i) { return !l || !(l.L > 0) ? '<td class="x">' + (l ? '<b>' + l.pts + '</b><small>0랩</small>' : '-') + '</td>' : '<td' + (used[i] ? ' class="u"' : ' class="x"') + '><b>' + l.pts + '</b><small>' + fmtLegLT(l) + '</small></td>'; }).join(''); };
      var muSum = function (m, L) {   /* one main's total: its legs · points · final place */
        return '<div class="vl-lxc"><h5>' + L + '메인 합계<small>' + L + '메인 ' + m.legN.length + '레그' + (m.legN.length >= 3 ? ' · 좋은 ' + (m.legN.length - 1) + ' 합계' : ' · 합계') + (m.of > m.done ? ' · ' + m.done + '/' + m.of + ' 끝남' : '') + '</small></h5><div class="px-sw"><table class="vl-lt rs-t rs-m"><thead><tr><th>#</th><th>선수</th>' + m.legN.map(function (n) { return '<th>' + esc(n) + '</th>'; }).join('') + '<th>합계</th><th>' + (cl ? '최종' : '기록') + '</th></tr></thead><tbody>' +
          m.rows.map(function (r) { var f = cl ? cl.rows.filter(function (x) { return pKey(x.name) === pKey(r.name); })[0] : null; return '<tr' + mark(r.name) + '><td>' + r.pos + '</td><td>' + who(r.name) + '</td>' + legTd(m, r) + '<td><b>' + r.points + '</b></td><td>' + (f ? f.pos + '등' : '') + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
      };
      var muL = {}; Object.keys(MU).forEach(function (L) { muL[L] = muSum(MU[L], L); });
      var nLeg = Math.max.apply(null, Object.keys(MU).map(function (L) { return MU[L].legN.length; }).concat([0]));
      if (mu && cl && cl.rows.some(function (r) { return raceL(r.race); })) {   /* final: everyone, grouped by the main they ran, legs of that main */
        var gL = '';
        finT = '<div class="vl-lxc"><h5>최종 결과<small>LiveRC 최종 순서 · 메인마다 그 메인 레그 · 초록 = 합계에 듦</small></h5><div class="px-sw"><table class="vl-lt rs-t rs-m"><thead><tr><th>#</th><th>선수</th>' + Array.apply(null, Array(nLeg)).map(function (_, i) { return '<th>레그 ' + (i + 1) + '</th>'; }).join('') + '<th>합계</th><th>기록</th></tr></thead><tbody>' +
          cl.rows.map(function (r) {
            var L = raceL(r.race), m = MU[L], mr = m ? m.rows.filter(function (x) { return pKey(x.name) === pKey(r.name); })[0] : null, gh = '';
            if (L !== gL) { gL = L; var g = cl.rows.filter(function (x) { return raceL(x.race) === L; }); gh = '<tr class="rs-gh"><td colspan="' + (nLeg + 4) + '"><span class="rs-mb m' + (L || '-') + '">' + (L ? L + '메인' : esc(r.race || '-')) + '</span>최종 ' + g[0].pos + '~' + g[g.length - 1].pos + '등' + (m ? ' · ' + L + '메인 ' + m.legN.length + '레그' + (m.legN.length >= 3 ? ' · 좋은 ' + (m.legN.length - 1) + ' 합계' : '') + ' <small>' + esc(m.legN.join(' · ')) + '</small>' : '') + '</td></tr>'; }
            var cells = mr ? legTd(m, mr) + Array.apply(null, Array(Math.max(0, nLeg - mr.legs.length))).map(function () { return '<td></td>'; }).join('') : Array.apply(null, Array(nLeg)).map(function () { return '<td class="x">-</td>'; }).join('');
            return gh + '<tr' + mark(r.name) + '><td>' + r.pos + '</td><td>' + who(r.name) + '</td>' + cells + '<td><b>' + (mr ? mr.points : '') + '</b></td><td>' + esc(resNoBr(r.res)) + '</td></tr>';
          }).join('') + '</tbody></table></div></div>';
      } else if (mu) {   /* electric: each A-Main leg (points · laps/time), dropped legs struck through */
        finT = '<div class="vl-lxc"><h5>최종 결과<small>A메인 ' + mu.legN.length + '레그' + (mu.legN.length >= 3 ? ' · 좋은 ' + (mu.legN.length - 1) + ' 합계' : ' · 합계') + (mu.of > mu.done ? ' · ' + mu.done + '/' + mu.of + ' 끝남' : '') + '</small></h5><div class="px-sw"><table class="vl-lt rs-t rs-m"><thead><tr><th>#</th><th>선수</th>' + mu.legN.map(function (n) { return '<th>' + esc(n) + '</th>'; }).join('') + '<th>합계</th><th>기록</th></tr></thead><tbody>' +
          mu.rows.map(function (r) {
            var used = multiUsed(mu, r), f = cl ? cl.rows.filter(function (x) { return pKey(x.name) === pKey(r.name); })[0] : null;
            return '<tr' + mark(r.name) + '><td>' + r.pos + '</td><td>' + who(r.name) + '</td>' + r.legs.map(function (l, i) { return !l || !(l.L > 0) ? '<td class="x">' + (l ? '<b>' + l.pts + '</b><small>0랩</small>' : '-') + '</td>' : '<td' + (used[i] ? ' class="u"' : ' class="x"') + '><b>' + l.pts + '</b><small>' + fmtLegLT(l) + '</small></td>'; }).join('') +
              '<td><b>' + r.points + '</b></td><td>' + (f ? esc(resNoBr(f.res)) : '') + '</td></tr>';
          }).join('') + '</tbody></table></div></div>';
      } else if (cl) finT = '<div class="vl-lxc"><h5>최종 결과<small>' + (o.mains.length ? '메인 ' + o.mains.length + '개' : '') + '</small></h5><table class="vl-lt rs-t"><thead><tr><th>#</th><th>선수</th><th>기록</th><th>레이스</th></tr></thead><tbody>' +
        cl.rows.map(function (r) { return '<tr' + mark(r.name) + '><td>' + r.pos + '</td><td>' + who(r.name) + '</td><td>' + esc(resNoBr(r.res)) + '</td><td>' + esc(r.race) + '</td></tr>'; }).join('') + '</tbody></table></div>';
      else if (live && hasEntry && (finWait = true)) finT = '<div class="vl-lxc"><h5>최종 결과<small>메인이 끝나면 채워짐</small></h5><div class="vl-pnone">메인 라인업: ' + esc(sheet.filter(function (h) { return nmKey(h.label).indexOf(ck) === 0; }).map(function (h) { return (h.label.slice(ev.cls.length).trim() || h.label) + ' ' + h.rows.length + '명'; }).join(' · ')) + '</div></div>';
      /* engine + a driver: the mains he ran, top main first; who moved up from a main is marked in that main */
      var mainT = mu ? '' : mine.map(function (r) {
        var up = upOf(r), isTop = mains.indexOf(r) === 0;
        return '<div class="vl-lxc"><h5>' + esc(r.label) + '<small>' + esc(ev.cls) + '</small></h5><table class="vl-lt rs-t rs-mn2"><thead><tr><th>#</th><th>선수</th><th>랩/시간</th><th>베스트</th></tr></thead><tbody>' +
          (o.races[r.id] || []).map(function (x) { var b = !isTop && up[pKey(x.name)]; return '<tr' + (isMe(x.name) ? ' class="me"' : b ? ' class="bu"' : '') + '><td>' + x.pos + '</td><td>' + who(x.name) + (b ? ' <span class="rs-bu">⬆ 범프 업</span>' : '') + '</td><td>' + esc(x.lt) + '</td><td>' + esc(x.fast) + '</td></tr>'; }).join('') + '</tbody></table></div>';
      }).join('') + (waitR ? '<div class="vl-pnone">메인 결과를 읽는 중…</div>' : '');
      var ptsT = pt ? '<div class="vl-lxc"><h5>예선 포인트<small>' + (o.ptsName ? esc(o.ptsName) + ' · ' : '') + '초록 = 합계에 들어감 · 회색 취소선 = 빠짐</small></h5><div class="px-sw"><table class="vl-lt rs-t rs-m"><thead><tr><th>#</th><th>선수</th>' + (hasEntry ? '<th>메인</th>' : '') + '<th>합계</th>' + pt.rounds.map(function (r) { return '<th>' + r + '</th>'; }).join('') + '</tr></thead><tbody>' +
        pt.rows.map(function (r) { return '<tr' + mark(r.name) + '><td>' + r.pos + '</td><td>' + who(r.name) + '</td>' + (hasEntry ? '<td class="mn">' + esc(entry[pKey(r.name)] || '') + '</td>' : '') + '<td><b>' + esc(r.tot) + '</b></td>' + r.r.map(function (x) { return !x || x.none ? '<td class="x">-</td>' : '<td' + (x.u ? ' class="u"' : ' class="x"') + '><b>' + esc(x.p) + '</b><small>' + esc(x.lt) + '</small></td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div></div>' : '';
      right += resStages({ live: live, finWait: finWait, evId: ev.sel, o: o, cls: ev.cls, me: me, clsAll: ms.map(function (x) { return x.cls; }), pit: false, again: again, finT: finT, mainT: mainT, ptsT: ptsT, mu: mu, muL: muL, myL: me && cl ? raceL((cl.rows.filter(function (x) { return pKey(x.name) === mk; })[0] || {}).race) : '' });
    }
    var foc = document.activeElement && document.activeElement.id === 'vl_rsq', ss = foc ? document.activeElement.selectionStart : 0;
    var ol = box.querySelector('.rs-l'), st = ol ? ol.scrollTop : 0;
    box.innerHTML = top + '<div class="vl-res">' + left + '<div class="rs-r">' + right + '</div></div>';
    var nl = box.querySelector('.rs-l');
    if (nl) {   /* keep the list where it was; a clicked event goes to the top of the list */
      nl.scrollTop = st;
      if (ev.jump) { var it = nl.querySelector('.rs-e.on'), lh = nl.querySelector('.rs-lh'); if (it) nl.scrollTop = Math.max(0, it.offsetTop - (lh ? lh.offsetHeight : 0) - 4); ev.jump = false; }
    }
    if (foc) { var qi = $('vl_rsq'); qi.focus(); try { qi.setSelectionRange(ss, ss); } catch (e) {} }
    /* which events the driver raced in: read the period's events in the background, 4 at a time (finished ones are kept on this device) */
    if (me) { var todo = per.filter(function (e) { return !evGet(e.id, cache) && !ev.loading[e.id]; }).slice(0, Math.max(0, 4 - Object.keys(ev.loading).filter(function (k) { return /^\d+$/.test(k); }).length)); todo.forEach(function (e) { evLoad(e.id, function () { if (cfg.tab === 'res') renderRes(); }); }); }
  }
  /* v3.2.70: today's event is read again when something on the 대회 결과 page is pressed (not every 30 s) — at most once in 10 s, 🔄 = now */
  function resRefresh(force) {
    try {
      if (cfg.tab !== 'res' || !ev.list || panel.style.display === 'none') return;
      var t = ev.list.filter(evIsToday)[0]; if (!t || ev.sel !== t.id || ev.loading[t.id]) return;
      var o = ev.data[t.id]; if (!force && o && Date.now() - (o.t || 0) < 10000) return;
      evLoad(t.id, function () { if (cfg.tab === 'res') renderRes(); }, true);
      if (Date.now() - ev.at > 60000) { ev.at = 0; evListLoad(function () { if (cfg.tab === 'res') renderRes(); }); }
      renderRes();   /* shows "⟳ 새 결과 읽는 중…" */
    } catch (e) {}
  }
  $('vl_res').addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-rsrf]')) setTimeout(function () { resRefresh(true); }, 0); });   /* v3.2.71: only 🔄 새로 reads again */
  /* the driver's final position in every event he raced in (this period), one line per class; a dot opens that event */
  function resGraph(per, cache, CAR, joined, wait) {
    var me = myName(), pts = {}, evs = [], nWin = 0, nPod = 0, sum = 0, cnt = 0;
    per.slice().reverse().forEach(function (e) {
      var o = evGet(e.id, cache); if (!o) return;
      var ms = evMineAll(o, me).filter(function (m) { return !CAR || (m.car || '').toLowerCase() === CAR; }), any = false;
      ms.forEach(function (m) {
        var p = m.fin ? +m.fin.pos : m.mm ? +m.mm.pos : 0; if (!(p > 0)) return;
        var k = nmKey(m.cls); (pts[k] = pts[k] || { name: m.cls, list: [] }).list.push({ e: e, p: p, cls: m.cls }); any = true;
        if (p === 1) nWin++; if (p <= 3) nPod++; sum += p; cnt++;
      });
      if (any) evs.push(e);
    });
    var head = '<div class="rg-h">' + MK() + esc(me) + ' · ' + RPER.filter(function (x) { return x[0] === (cfg.resPer || 'year'); })[0][1] + ' 참가 대회 ' + joined + '개' + (wait ? ' <small>(확인 중 ' + wait + '개)</small>' : '') + '</div>' +
      '<div class="rg-k"><div><small>대회</small><b>' + evs.length + '</b></div><div><small>우승</small><b style="color:#ffd54a">' + nWin + '</b></div><div><small>포디움(3등 안 · 종목)</small><b>' + nPod + '</b></div><div><small>평균 최종 순위</small><b>' + (cnt ? (sum / cnt).toFixed(1) + '등' : '-') + '</b></div></div>';
    if (!evs.length) return head + '<div class="vl-pnone">' + (wait ? '참가한 대회를 찾는 중…' : '이 기간에 최종 순위가 있는 대회가 없어요') + '</div>';
    var COLS = ['#4fc3f7', '#ff7a1a', '#3ddc84', '#d27cff', '#ffd54a', '#f06292'], ks = Object.keys(pts), maxP = 3;
    ks.forEach(function (k) { pts[k].list.forEach(function (x) { if (x.p > maxP) maxP = x.p; }); });
    var W = 820, H = 310, L = 50, T = 24, R = 30, B = 58, n = evs.length;
    var X = function (e) { var i = evs.indexOf(e); return n === 1 ? (L + W - R) / 2 : L + (W - L - R) * i / (n - 1); }, Y = function (p) { return T + (H - T - B) * (p - 1) / Math.max(1, maxP - 1); };
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" class="rg-svg">', st = Math.max(1, Math.ceil(maxP / 8));
    for (var p = 1; p <= maxP; p += st) svg += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(p) + '" y2="' + Y(p) + '" stroke="#1f2740"/><text x="' + (L - 8) + '" y="' + (Y(p) + 4) + '" fill="#9aa4b8" font-size="12" text-anchor="end">' + p + '등</text>';
    evs.forEach(function (e) { svg += '<text x="' + X(e) + '" y="' + (H - 26) + '" fill="#b8c0d0" font-size="12" text-anchor="middle">' + esc(e.date.slice(5, 10).replace('-', '.')) + '</text><text x="' + X(e) + '" y="' + (H - 10) + '" fill="#7d8698" font-size="11" text-anchor="middle">' + esc(e.name.length > 12 ? e.name.slice(0, 11) + '…' : e.name) + '</text>'; });
    ks.forEach(function (k, ci) {
      var c = COLS[ci % COLS.length], l = pts[k].list;
      if (l.length > 1) svg += '<polyline fill="none" stroke="' + c + '" stroke-width="3" points="' + l.map(function (x) { return X(x.e).toFixed(1) + ',' + Y(x.p).toFixed(1); }).join(' ') + '"/>';
      l.forEach(function (x) { svg += '<g data-ev="' + esc(x.e.id) + '" data-evc="' + esc(x.cls) + '" style="cursor:pointer"><circle cx="' + X(x.e).toFixed(1) + '" cy="' + Y(x.p).toFixed(1) + '" r="7" fill="' + c + '" stroke="#0b0f1a" stroke-width="2"/><text x="' + X(x.e).toFixed(1) + '" y="' + (Y(x.p) - 11).toFixed(1) + '" fill="' + c + '" font-size="13" font-weight="800" text-anchor="middle">' + x.p + '</text><title>' + esc(x.e.name + ' · ' + x.cls + ' · 최종 ' + x.p + '등') + '</title></g>'; });
    });
    svg += '</svg>';
    return head + '<div class="vl-lxc"><h5>클래스별 최종 순위<small>위쪽이 좋은 순위 · 점을 누르면 그 대회 열기</small></h5><div class="rg-lg">' + ks.map(function (k, ci) { return '<span><i style="background:' + COLS[ci % COLS.length] + '"></i>' + esc(pts[k].name) + ' · ' + pts[k].list.length + '개</span>'; }).join('') + '</div>' + svg + '</div>';
  }
  /* ---------- 🏆 종합 순위: one class over the period's events (events with at least N drivers, same setting as the list) ---------- */
  var SRM = [['pt', '포인트'], ['wr', '이긴 비율'], ['h2h', '맞대결'], ['sp', '속도']];
  function srClsKey(n) { return nmKey(n).replace(/[^0-9a-z가-힣\/\.]+/g, ' ').split(' ').filter(Boolean).sort().join(' '); }
  function srKeyOf(n) { var k = srClsKey(n), m = cfg.srMerge || {}, g = 0; while (m[k] && m[k] !== k && g++ < 8) k = m[k]; return k; }
  /* every class of one event with its final places (final results, or the A-Main standings when there is no final page) */
  function srClassRows(o) {
    var out = [], seen = {};
    (o.classes || []).forEach(function (c) { if (c.rows.length) { seen[nmKey(c.name)] = 1; out.push({ cls: c.name, rows: c.rows.map(function (r) { return { pos: r.pos, name: r.name }; }) }); } });
    Object.keys(o.multi || {}).forEach(function (k) { var m = o.multi[k]; if (!seen[k] && m.rows && m.rows.length) out.push({ cls: m.name || k, rows: m.rows.map(function (r) { return { pos: r.pos, name: r.name }; }) }); });
    return out;
  }
  function srGroups(per, cache) {
    var C = {}, wait = 0;
    per.slice().reverse().forEach(function (e) {   /* oldest first */
      var o = evGet(e.id, cache); if (!o) { if (!(ev.off && ev.fail && ev.fail[e.id])) wait++; return; }
      srClassRows(o).forEach(function (c) {
        var k = srKeyOf(c.cls), g = C[k] = C[k] || { k: k, names: {}, evs: [], raw: {} }; g.raw[srClsKey(c.cls)] = c.cls;
        g.names[c.cls] = (g.names[c.cls] || 0) + 1;
        if (!g.evs.some(function (x) { return x.e === e; })) g.evs.push({ e: e, o: o, cls: c.cls, rows: c.rows });
      });
    });
    Object.keys(C).forEach(function (k) { var g = C[k]; g.name = Object.keys(g.names).sort(function (a, b) { return g.names[b] - g.names[a]; })[0]; g.drv = {}; g.evs.forEach(function (x) { x.rows.forEach(function (r) { g.drv[pKey(r.name)] = 1; }); }); g.nd = Object.keys(g.drv).length; });
    return { C: C, wait: wait };
  }
  /* fastest lap of every driver of this class in one event: qualifier round rankings (read when 속도 is picked, 4 pages at a time) */
  function srFast(x, k, again) {
    var o = x.o, out = {}, miss = 0;
    (o.ranks || []).forEach(function (rk) {
      var key = 'rk' + rk.name, rr = o.x && o.x[key] !== undefined ? o.x[key] : undefined;
      if (rr === undefined) { if (Object.keys(ev.loading).filter(function (q) { return q[0] === 'x'; }).length < 4) rr = evX(x.e.id, o, key, rk.href, evParseRank, again); if (rr === undefined) { miss++; return; } }
      (rr || []).forEach(function (r) { if (r.cls && srKeyOf(r.cls) !== k) return; var v = toSec(r.fast), p = pKey(r.name); if (v > 0 && (!out[p] || v < out[p])) out[p] = v; });
    });
    (o.mainRaces || []).forEach(function (r) { if (nmKey(r.name).indexOf(nmKey(x.cls)) !== 0) return; (o.races[r.id] || []).forEach(function (y) { var v = toSec(y.fast), p = pKey(y.name); if (v > 0 && (!out[p] || v < out[p])) out[p] = v; }); });
    return { f: out, miss: miss };
  }
  function srRank(g, M, again, min) {
    var N = +cfg.srN || 5, MIN = min || +cfg.srMin || 2, D = {}, E = g.evs.length;
    g.evs.forEach(function (x, i) {
      var cnt = x.rows.length;
      x.rows.forEach(function (r) {
        var p = pKey(r.name), d = D[p] = D[p] || { k: p, res: new Array(E), nm: '', car: '' };
        if (d.res[i] && d.res[i].pos <= r.pos) return;
        var sn = splitName(r.name); d.nm = sn.p || r.name; d.car = sn.c || d.car;
        d.res[i] = { pos: r.pos, pts: Math.max(1, 101 - r.pos), wr: cnt > 1 ? (cnt - r.pos) / (cnt - 1) * 100 : 100 };
      });
    });
    var miss = 0;
    if (M === 'sp') g.evs.forEach(function (x, i) {
      var F = srFast(x, g.k, again); miss += F.miss; var best = Infinity; Object.keys(F.f).forEach(function (p) { if (F.f[p] < best) best = F.f[p]; });
      Object.keys(D).forEach(function (p) { var c = D[p].res[i]; if (c && F.f[p] && best < Infinity) { c.f = F.f[p]; c.sp = (F.f[p] / best - 1) * 100; } });
    });
    var L = Object.keys(D).map(function (p) { return D[p]; });
    L.forEach(function (d) {
      var at = []; d.res.forEach(function (c, i) { if (c) at.push(i); });
      d.n = at.length; d.w = at.filter(function (i) { return d.res[i].pos === 1; }).length; d.used = {};
      if (M === 'pt') { at.slice().sort(function (a, b) { return d.res[b].pts - d.res[a].pts || b - a; }).slice(0, N).forEach(function (i) { d.used[i] = 1; d.sc = (d.sc || 0) + d.res[i].pts; }); d.sc = d.sc || 0; }
      else if (M === 'wr') { d.sc = at.reduce(function (t, i) { return t + d.res[i].wr; }, 0) / (at.length || 1); }
      else if (M === 'sp') { var s = at.filter(function (i) { return d.res[i].sp >= 0; }); d.sn = s.length; d.sc = s.length ? s.reduce(function (t, i) { return t + d.res[i].sp; }, 0) / s.length : Infinity; }
    });
    if (M === 'h2h') L.forEach(function (a) {
      a.hw = 0; a.hl = 0;
      L.forEach(function (b) { if (a === b) return; a.res.forEach(function (c, i) { var o2 = b.res[i]; if (c && o2) { if (c.pos < o2.pos) a.hw++; else if (c.pos > o2.pos) a.hl++; } }); });
      a.sc = a.hw + a.hl ? a.hw / (a.hw + a.hl) * 100 : 0;
    });
    var tie = function (a, b) {
      if (b.w !== a.w) return b.w - a.w;
      var pa = a.res.filter(Boolean).map(function (c) { return c.pos; }).sort(function (x, y) { return x - y; }), pb = b.res.filter(Boolean).map(function (c) { return c.pos; }).sort(function (x, y) { return x - y; });
      for (var i = 0; i < Math.min(pa.length, pb.length); i++) if (pa[i] !== pb[i]) return pa[i] - pb[i];
      for (i = E - 1; i >= 0; i--) { var x = a.res[i], y = b.res[i]; if (x && y && x.pos !== y.pos) return x.pos - y.pos; if (x && !y) return -1; if (y && !x) return 1; }
      return nmSort(a.nm, b.nm);
    };
    L.sort(function (a, b) {
      var x = a.sc, y = b.sc;
      if (M === 'sp') { if (x !== y) { if (!isFinite(x)) return 1; if (!isFinite(y)) return -1; return x - y; } }
      else if (Math.abs(x - y) > 1e-9) return y - x;
      if (M === 'h2h' && b.hw !== a.hw) return b.hw - a.hw;
      return tie(a, b);
    });
    var ok = L.filter(function (d) { return d.n >= MIN && (M !== 'sp' || d.sn > 0); }), out = L.filter(function (d) { return ok.indexOf(d) < 0; });
    return { ok: ok, out: out, miss: miss };
  }
  function srScore(d, M, lead) {
    if (M === 'pt') return '<b>' + d.sc + '</b>' + (lead && lead !== d ? '<small>−' + (lead.sc - d.sc) + '</small>' : '');
    if (M === 'wr') return '<b>' + d.sc.toFixed(1) + '%</b>';
    if (M === 'h2h') return '<b>' + Math.round(d.sc) + '%</b><small>' + d.hw + '승 ' + d.hl + '패</small>';
    return isFinite(d.sc) ? '<b>+' + d.sc.toFixed(2) + '%</b><small>' + d.sn + '개 대회</small>' : '<b>-</b>';
  }
  function srCell(c, i, d, M) {
    if (!c) return '<td class="na">-</td>';
    var w = c.pos === 1 ? ' sr-w' : '';
    if (M === 'pt') return '<td class="' + (d.used[i] ? 'u' : 'x') + w + '"><b>' + c.pos + '등</b><small>' + c.pts + '</small></td>';
    if (M === 'wr') return '<td class="' + w + '"><b>' + c.pos + '등</b><small>' + Math.round(c.wr) + '%</small></td>';
    if (M === 'sp') return '<td class="' + w + '"><b>' + c.pos + '등</b><small>' + (c.f ? c.f.toFixed(3) + ' · +' + c.sp.toFixed(2) + '%' : '-') + '</small></td>';
    return '<td class="' + w + '"><b>' + c.pos + '등</b></td>';
  }
  /* the events picked for 종합 순위: b 1 = all but x, b 0 = only x (a new event follows b) */
  function srSel() { var v = cfg.srSel; return v && v.x ? v : (cfg.srSel = { b: 1, x: {} }); }
  function srOn(id) { var v = srSel(); return !!v.b !== !!v.x[id]; }
  var srCur = '', srOpen = false, srNew = false, srNm = '';   /* the event list is closed until its button is pressed */
  function renderSeries(box, top) {
    var me = myName(), mk = pKey(me), cache = evCacheGet(), mn = +cfg.resMin || 0, M = cfg.srM || 'pt';
    var RE = resEvs(), all = RE.per, per = all.filter(function (e) { return srOn(e.id); }), part = per.length < all.length;   /* = the events 대회별 shows (its driver · car · search picks are not passed on) — no second filter here */
    var G = srGroups(per, cache), C = G.C, again = function () { if (cfg.tab === 'res' && resSr()) renderRes(); };
    var ks = Object.keys(C).sort(function (a, b) { return C[b].evs.length - C[a].evs.length || nmSort(C[a].name, C[b].name); });
    var mine = function (g) { return !!(me && g.drv[mk]); };
    srCur = C[cfg.srCls] ? cfg.srCls : (ks.filter(function (k) { return mine(C[k]); })[0] || ks[0] || '');   /* the picked class is kept while its events are off */
    var cap = function (g) { var m = +cfg.srMin || 2; return part ? Math.max(1, Math.min(m, g.evs.length)) : m; };
    var perN = RPER.filter(function (x) { return x[0] === (cfg.resPer || 'year'); })[0][1];
    var left = '<div class="vl-lxc rs-l"><div class="rs-lh"><h5>클래스<small>' + perN + ' · 대회 ' + per.length + '개</small></h5>' +
      '<div class="rs-from">📋 ' + (part ? '대회별 목록 ' + all.length + '개 중 고른 ' : '대회별 목록 대회 ') + per.length + '개로 계산<small>' + (mn ? '참가 ' + mn + '명 이상 · ' : '') + '연습 제외 · <button data-rmode="ev">대회별에서 바꾸기</button></small></div></div>' +
      ks.map(function (k) {
        var g = C[k], my = '';
        if (mine(g)) { var R = srRank(g, M === 'sp' ? 'pt' : M, null, cap(g)), ix = R.ok.map(function (d) { return d.k; }).indexOf(mk), dd = R.ok[ix] || R.out.filter(function (d) { return d.k === mk; })[0]; my = '<em>🏎 ' + esc(me) + ' ' + (ix >= 0 ? '<b class="sr-me">' + (ix + 1) + '등</b>' : '순위 밖') + ' · ' + (dd ? dd.n : 0) + '개 출전</em>'; }
        return '<div class="rs-e' + (k === srCur ? ' on' : '') + '" data-srcls="' + esc(k) + '"><b>' + esc(g.name) + '</b><span>대회 ' + g.evs.length + '개 · 선수 ' + g.nd + '명</span>' + my + '</div>';
      }).join('') + (G.wait ? '<div class="rs-wait">⏳ 대회 결과 읽는 중 · ' + G.wait + '개 남음</div>' : '') + (!ks.length && !G.wait ? '<div class="vl-pnone">' + (all.length && !per.length ? '대회를 고르면 클래스가 나와요' : '이 기간에 결과가 있는 대회가 없어요') + '</div>' : '') + '</div>';
    if (resPit()) left = '<div class="vl-lxc rs-l"><div class="rs-lh"><h5>클래스<small>' + perN + ' · 대회 ' + per.length + '개</small></h5></div>' +
      (ks.length ? '<select class="sr-pc" data-srcl="1">' + ks.map(function (k) { return '<option value="' + esc(k) + '"' + (k === srCur ? ' selected' : '') + '>' + (mine(C[k]) ? '🏎 ' : '') + esc(C[k].name) + ' (대회 ' + C[k].evs.length + '개)</option>'; }).join('') + '</select>' : '') +
      '<div class="rs-min">참가 <span class="pjc"><button data-rmin="-1">−</button><b class="sr-v">' + mn + '</b>명<button data-rmin="1">+</button></span> 이상 대회 · 연습 제외</div>' +
      (G.wait ? '<div class="rs-wait">⏳ 대회 결과 읽는 중 · ' + G.wait + '개 남음</div>' : '') + (!ks.length && !G.wait ? '<div class="vl-pnone">' + (all.length && !per.length ? '대회를 고르면 클래스가 나와요' : '이 기간에 결과가 있는 대회가 없어요') + '</div>' : '') + '</div>';
    var g = C[srCur], right;
    if (!g) right = '<div class="vl-pnone">' + (G.wait ? '대회 결과를 읽는 중…' : all.length && !per.length ? '계산할 대회를 하나 이상 골라 주세요' : '클래스가 없어요') + '</div>';
    else {
      var R = srRank(g, M, again, cap(g)), N = +cfg.srN || 5, MIN = cap(g), raw = +cfg.srMin || 2, lead = R.ok[0];
      var kids = Object.keys(cfg.srMerge || {}).filter(function (x) { return srKeyOf(x) === g.k && x !== g.k; });
      var srnH = '<span class="pjc sr-n"><small>좋은</small><button data-srn="-1">−</button><b class="sr-v">' + N + '</b>개<button data-srn="1">+</button></span>';
      right = '<div class="rs-h"><b>' + esc(g.name) + ' · ' + esc(perN) + (part ? ' 고른 대회' : '') + ' 종합 순위</b><span>대회 ' + g.evs.length + '개 · 선수 ' + g.nd + '명 · 순위 ' + R.ok.length + '명</span></div>' +
        '<div class="sr-bar">' + SRM.map(function (x) { return '<button class="rs-p' + (M === x[0] ? ' on' : '') + '" data-srm="' + x[0] + '">' + x[1] + '</button>'; }).join('') +
        '<span class="lab">최소</span><span class="pjc"><button data-srmin="' + (MIN - 1 - raw) + '"' + (MIN <= 1 ? ' disabled' : '') + '>−</button><b class="sr-v">' + MIN + '</b>개 대회<button data-srmin="1"' + (MIN < raw || (part && MIN >= g.evs.length) ? ' disabled title="고른 대회 수까지만"' : '') + '>+</button></span>' + (M === 'pt' && resPit() ? srnH : '') +
        '<select class="sr-mg" data-srmg="1"><option value="">다른 클래스와 합치기 ▾</option>' + ks.filter(function (k) { return k !== g.k; }).map(function (k) { return '<option value="' + esc(k) + '">' + esc(C[k].name) + ' (대회 ' + C[k].evs.length + '개)</option>'; }).join('') + '</select>' +
        kids.map(function (x) { return '<button class="rs-car" data-srun="' + esc(x) + '">합침: ' + esc(g.raw[x] || x) + ' ✕</button>'; }).join('') + '</div>' +
        resXline(RE, 1) +
        (M === 'sp' && R.miss ? '<div class="rs-wait">⏳ 예선 기록 읽는 중 · ' + R.miss + '쪽 남음</div>' : '');
      var sh = M === 'pt' ? '점수' + (resPit() ? '' : srnH) : M === 'wr' ? '이긴 비율<small class="sr-hs">평균</small>' : M === 'h2h' ? '맞대결 승률' : '베스트 랩<small class="sr-hs">그날 1등 대비</small>';
      var th = '<tr><th>#</th><th>선수</th><th class="sr-sc">' + sh + '</th><th>대회</th><th>우승</th>' + g.evs.map(function (x) { return '<th class="sr-ev" data-ev="' + esc(x.e.id) + '" data-evc="' + esc(x.cls) + '" data-srgo="1" title="이 대회 결과 열기"><b>' + esc(x.e.date.slice(5, 10).replace('-', '.')) + '</b><small>' + esc(x.e.name) + '</small><i>' + (x.e.d || x.e.n || 0) + '명</i></th>'; }).join('') + '</tr>';
      var row = function (d, rk) { var isMe = me && d.k === mk; return '<tr' + (isMe ? ' class="me"' : rk ? '' : ' class="sr-o"') + '><td>' + (rk || '-') + '</td><td>' + (isMe ? MK() : '') + esc(d.nm) + (d.car ? ' <span class="vl-car">(' + esc(d.car) + ')</span>' : '') + '</td><td class="sr-sc">' + srScore(d, M, lead) + '</td><td>' + d.n + '</td><td>' + (d.w ? '<b class="sr-wn">' + d.w + '</b>' : '-') + '</td>' + g.evs.map(function (x, i) { return srCell(d.res[i], i, d, M); }).join('') + '</tr>'; };   /* (res is sparse: map over the events) */
      right += '<div class="vl-lxc"><div class="px-sw"><table class="vl-lt rs-t rs-m sr-t"><thead>' + th + '</thead><tbody>' + R.ok.map(function (d, i) { return row(d, i + 1); }).join('') +
        (R.out.length ? '<tr class="sr-sep"><td colspan="' + (5 + g.evs.length) + '">' + (M === 'sp' ? '대회 ' + MIN + '개 미만 또는 랩 기록 없음' : '대회 ' + MIN + '개 미만') + ' — 순위에서 빠짐</td></tr>' + R.out.map(function (d) { return row(d, 0); }).join('') : '') + '</tbody></table></div>' +
        '<div class="sr-lg">' + (M === 'pt' ? '점수 = 대회 최종 순위 1등 100 · 2등 99 · 3등 98 …(1점씩) · 좋은 ' + N + '개만 합계(초록), 빠진 대회 회색 취소선' : M === 'wr' ? '이긴 비율 = 그 대회 그 클래스에서 내 아래 선수 비율((인원 − 순위) ÷ (인원 − 1)), 나간 대회 평균' : M === 'h2h' ? '맞대결 = 같은 대회에 나온 두 선수 중 누가 앞섰는지, 전체 승률' : '속도 = 그 대회 그 클래스 가장 빠른 랩 대비 내 베스트 랩(예선 · 메인), 나간 대회 평균 — 작을수록 빠름') +
        ' · 동점 = 우승 수 → 좋은 순위 수 → 최근 대회 · 대회 이름을 누르면 그 대회 결과</div></div>';
    }
    var ol = box.querySelector('.rs-l'), st = ol ? ol.scrollTop : 0;
    var pk = '';
    if (all.length) {
      var iN = me ? all.filter(function (e) { var o = evGet(e.id, cache); return o && srClassRows(o).some(function (c) { return c.rows.some(function (r) { return pKey(r.name) === mk; }); }); }).length : 0, op = srOpen, myP = function (e) { var o = evGet(e.id, cache), c = o && srCur ? srClassRows(o).filter(function (x) { return srKeyOf(x.cls) === srCur; })[0] : null, r = c && me ? c.rows.filter(function (y) { return pKey(y.name) === mk; })[0] : null; return !o || !srCur ? '' : !c ? '<u class="no">이 클래스 없음</u>' : r ? '<u>🏎 ' + r.pos + '등</u>' : ''; },
        sets = (cfg.srSets || []).map(function (t, i) { return { i: i, n: t.n, k: all.filter(function (e) { return t.ids.indexOf(e.id) >= 0; }).length, on: part && per.length === all.filter(function (e) { return t.ids.indexOf(e.id) >= 0; }).length && per.every(function (e) { return t.ids.indexOf(e.id) >= 0; }) }; }).filter(function (t) { return t.k; }), sd = function (e) { return esc(e.date.slice(cfg.resPer === 'all' ? 2 : 5, 10).replace(/-/g, '.')); },
        mw = me ? all.filter(function (e) { return !evGet(e.id, cache) && !(ev.fail && ev.fail[e.id]); }).length : 0;
      pk = '<div class="vl-lxc sr-pk"><div class="sr-pkh"><h5>계산할 대회</h5><button class="rs-p fo" data-srfo="1" aria-expanded="' + op + '">' + (part ? per.length + ' / ' + all.length + '개' : '전체 ' + all.length + '개') + (op ? ' ▴' : ' ▾') + '</button>' +
        (!op && part && per.length ? '<span class="nm">' + per.slice(0, 2).map(function (e) { return sd(e) + ' ' + esc(e.name); }).join(' · ') + (per.length > 2 ? ' 외 ' + (per.length - 2) + '개' : '') + '</span>' : '') + '</div>' +
        (op ? '<div class="sr-pkb"><button class="rs-p" data-srall="1">모두 선택</button><button class="rs-p" data-srall="0">모두 선택 해제</button>' +
          (mw ? '<button class="rs-p" disabled>🏎 내가 나간 대회만 · 확인 중 ' + mw + '</button>' : iN ? '<button class="rs-p" data-srall="me">🏎 내가 나간 대회만 ' + iN + '</button>' : '') + '</div>' +
          '<div class="sr-pks">' + sets.map(function (t) { return '<span class="st"><button class="rs-p' + (t.on ? ' on' : '') + '" data-srset="' + t.i + '">⭐ ' + esc(t.n) + ' ' + t.k + '</button><button class="rs-p" data-srsdel="' + t.i + '" title="묶음 지우기">✕</button></span>'; }).join('') +
          (srNew && per.length ? '<input id="vl_srnm" maxlength="20" placeholder="묶음 이름" value="' + esc(srNm) + '"><button class="rs-p on" data-srsave="1">저장</button><button class="rs-p" data-srnew="1">취소</button>' : part && per.length && !sets.some(function (t) { return t.on; }) ? '<button class="rs-p" data-srnew="1">⭐ 고른 ' + per.length + '개를 묶음으로 저장</button>' : '') + '</div>' +
          '<div class="sr-pkl">' + all.map(function (e) { var on = srOn(e.id); return '<button class="sr-pi' + (on ? ' on' : '') + '" role="checkbox" aria-checked="' + on + '" data-srpk="' + esc(e.id) + '"><i>✓</i><em>' + sd(e) + '</em><span>' + esc(e.name) + '</span>' + myP(e) + '<small>' + (e.d || e.n || 0) + '명</small></button>'; }).join('') + '</div>' +
          '<div class="sr-pkf"><button class="rs-p on" data-srfo="1"' + (per.length ? '' : ' disabled') + '>' + (per.length ? per.length + '개로 순위 보기' : '대회를 골라 주세요') + '</button></div>' : '') + '</div>';
    }
    var ae = document.activeElement, nmF = srNew && (srNew === 1 || (ae && ae.id === 'vl_srnm'));
    box.innerHTML = top + '<div class="vl-res">' + left + '<div class="rs-r">' + pk + right + '</div></div>';
    var nl = box.querySelector('.rs-l'); if (nl) nl.scrollTop = st;
    if (nmF && $('vl_srnm')) { var ni = $('vl_srnm'); srNew = true; ni.focus(); ni.setSelectionRange(srNm.length, srNm.length); }
    /* read the period's events in the background, 4 at a time */
    var todo = per.concat(all.filter(function (e) { return per.indexOf(e) < 0; })).filter(function (e) { return !evGet(e.id, cache) && !ev.loading[e.id]; }).slice(0, Math.max(0, 4 - Object.keys(ev.loading).filter(function (k) { return /^\d+$/.test(k); }).length));
    todo.forEach(function (e) { evLoad(e.id, again); });
  }
  /* ---------- 🏅 TOP 20: one class over one year — points 25-18-15-12-10-8-6-4-2-1 + 1 per event + 1 per TQ ---------- */
  var tpOp = false, TPP = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], tpCur = '', tpYr = 0, tpOpen = false, tpAll = false;
  function tpPts(p) { return p > 0 && p <= TPP.length ? TPP[p - 1] : 0; }
  function tpSet() { var k = tpYr + '|' + tpCur, m = cfg.tpEv = cfg.tpEv || {}; return m[k] = m[k] || { x: {}, p: {} }; }   /* per year + class: x = left out, p = counted for taking part only (class key) */
  function tpEvs(y) { return (ev.list || []).filter(function (e) { return +e.date.slice(0, 4) === y && !evIsPrac(e) && (e.d || e.n || 0) >= (+cfg.tpMin || 0); }); }
  /* TQ of a class: 1st of the qual points page, or the best laps/time of the qualifier rounds when there is none */
  function tpTq(x, again) {
    var o = x.o, k = srKeyOf(x.cls), P = o.points || {}, ck = Object.keys(P).filter(function (q) { return srKeyOf(String(P[q].name || q).replace(/\s*\(?tie breaker.*$/i, '')) === k; })[0], out = {};
    if (ck) { P[ck].rows.forEach(function (r) { if (r.pos === 1) out[pKey(r.name)] = 1; }); return out; }
    var best = null;
    (o.ranks || []).filter(function (r) { return /qualif/i.test(r.name); }).forEach(function (rk) {
      (evX(x.e.id, o, 'rk' + rk.name, rk.href, evParseRank, again) || []).forEach(function (r) {
        var m = srKeyOf(r.cls) === k && String(r.lt).match(/^(\d+)\/([\d:.]+)/); if (!m || !+m[1]) return;
        var L = +m[1], T = toSec(m[2]); if (!best || L > best.L || (L === best.L && T < best.T)) best = { L: L, T: T, k: pKey(r.name) };
      });
    });
    if (best) out[best.k] = 1; return out;
  }
  function tpRank(E, again) {
    var N = +cfg.tpN || 0, D = {}, S = E.filter(function (x) { return !x.po; });
    E.forEach(function (x, i) {
      var tq = x.po ? {} : x.tq || (x.tq = tpTq(x, again));
      x.rows.forEach(function (r) {
        var p = pKey(r.name), d = D[p] = D[p] || { k: p, res: [], nm: '', car: '' }; if (d.res[i] && d.res[i].pos <= r.pos) return;
        var sn = splitName(r.name); d.nm = sn.p || r.name; d.car = sn.c || d.car;
        d.res[i] = { pos: r.pos, pts: x.po ? 0 : tpPts(r.pos), po: !!x.po, tq: !!tq[p] };
      });
    });
    var L = Object.keys(D).map(function (p) { return D[p]; }).filter(function (d) { return d.res.some(function (c) { return c && !c.po; }); });
    L.forEach(function (d) {
      var at = []; d.n = d.tq = 0; d.c = [0, 0, 0]; d.used = {};
      E.forEach(function (x, i) { var c = d.res[i]; if (!c) return; d.n++; if (c.po) return; at.push(i); if (c.tq) d.tq++; if (c.pos >= 1 && c.pos <= 3) d.c[c.pos - 1]++; });
      at.sort(function (a, b) { return d.res[b].pts - d.res[a].pts || b - a; });
      at.forEach(function (i, q) { if (!N || q < N) d.used[i] = 1; });
      d.p = at.reduce(function (t, i) { return t + (d.used[i] ? d.res[i].pts : 0); }, 0);
      d.dr = N ? at.slice(N).map(function (i) { return d.res[i].pts; }) : [];
      d.t = d.p + (cfg.tpAtt !== false ? d.n : 0) + (cfg.tpTq !== false ? d.tq : 0);
    });
    /* ties: 1st · 2nd · 3rd places → best left-out event (6th, 7th …) → latest event, then the one before */
    var tie = function (a, b) {
      for (var i = 0; i < 3; i++) if (a.c[i] !== b.c[i]) return { v: b.c[i] - a.c[i], w: (i + 1) + '등 ' + Math.max(a.c[i], b.c[i]) + '회' };
      for (i = 0; i < Math.max(a.dr.length, b.dr.length); i++) { var x = a.dr[i] === undefined ? -1 : a.dr[i], y = b.dr[i] === undefined ? -1 : b.dr[i]; if (x !== y) return { v: y - x, w: '예비 ' + Math.max(x, y) + '점' }; }
      for (i = E.length - 1; i >= 0; i--) { if (E[i].po) continue; var p = a.res[i] ? a.res[i].pos : 1e4, q = b.res[i] ? b.res[i].pos : 1e4; if (p !== q) return { v: p - q, w: E[i].e.date.slice(5, 10).replace('-', '.') + ' ' + Math.min(p, q) + '등' }; }
      return { v: 0, w: '' };
    };
    L.sort(function (a, b) { return b.t - a.t || tie(a, b).v || nmSort(a.nm, b.nm); });
    L.forEach(function (d, i) {
      var u = L[i - 1], n = L[i + 1], on = cfg.tpTie !== false;
      d.rk = u && u.t === d.t && (!on || !tie(u, d).v) ? u.rk : i + 1;
      d.why = n && n.t === d.t && on ? tie(d, n).w : '';
    });
    L.forEach(function (d) { d.co = L.filter(function (x) { return x.rk === d.rk; }).length > 1; });
    return { L: L, S: S };
  }
  function renderTop20(box, tog, me) {
    var mk = pKey(me), cache = evCacheGet(), pit = resPit(), again = function () { if (cfg.tab === 'res' && resTp()) renderRes(); };
    var ys = []; (ev.list || []).forEach(function (e) { var y = +e.date.slice(0, 4); if (y && ys.indexOf(y) < 0 && tpEvs(y).length) ys.push(y); }); ys.sort();
    tpYr = ys.indexOf(+cfg.tpY) >= 0 ? +cfg.tpY : ys[ys.length - 1] || +todayS().slice(0, 4);   /* nothing picked: the latest year with events */
    var yi = ys.indexOf(tpYr), all = tpEvs(tpYr), G = srGroups(all, cache), C = G.C;
    var ks = Object.keys(C).sort(function (a, b) { return C[b].evs.length - C[a].evs.length || C[b].nd - C[a].nd || nmSort(C[a].name, C[b].name); });
    tpCur = C[srKeyOf(cfg.tpCls || '')] ? srKeyOf(cfg.tpCls) : (ks.filter(function (k) { return me && C[k].drv[mk]; })[0] || ks[0] || '');
    var top = (pit ? pitTog('tp') : '') + '<div class="rs-top">' + (pit ? '' : tog) + '<span class="pjc tp-y"><button data-tp="y" data-v="' + (ys[yi - 1] || '') + '"' + (ys[yi - 1] ? '' : ' disabled') + ' aria-label="이전 해">‹</button><b class="sr-v">' + tpYr + '년</b><button data-tp="y" data-v="' + (ys[yi + 1] || '') + '"' + (ys[yi + 1] ? '' : ' disabled') + ' aria-label="다음 해">›</button></span><span class="lab sp">선수</span><button class="rs-who" data-dpk="1">' + (me ? '<span class="vl-mk">🏎</span>' + esc(me) : '선수 고르기') + ' ▾</button></div>';
    var S = tpSet(), E = [], g = C[tpCur];
    all.slice().reverse().forEach(function (e) {
      if (S.x[e.id]) return; var o = evGet(e.id, cache); if (!o) return;
      var R = srClassRows(o), own = R.filter(function (c) { return srKeyOf(c.cls) === tpCur; })[0], alt = S.p[e.id] && R.filter(function (c) { return srKeyOf(c.cls) === (S.p[e.id] === '1' ? tpCur : srKeyOf(S.p[e.id])); })[0];
      if (alt) E.push({ e: e, o: o, cls: alt.cls, rows: alt.rows, po: 1 }); else if (own) E.push({ e: e, o: o, cls: own.cls, rows: own.rows });
    });
    var mn = '<div class="rs-min">참가 <span class="pjc"><button data-tp="min" data-v="-1">−</button><b class="sr-v">' + (+cfg.tpMin || 0) + '</b>명<button data-tp="min" data-v="1">+</button></span> 이상 대회</div>', wait = G.wait ? '<div class="rs-wait">⏳ 대회 결과 읽는 중 · ' + G.wait + '개 남음</div>' : '';
    var left = '<div class="vl-lxc rs-l"><div class="rs-lh"><h5>클래스<small>' + tpYr + '년 · 대회 ' + all.length + '개</small></h5></div>' + (pit ? (ks.length ? '<select class="sr-pc" data-tpcl="1">' + ks.map(function (k) { return '<option value="' + esc(k) + '"' + (k === tpCur ? ' selected' : '') + '>' + esc(C[k].name) + ' (대회 ' + C[k].evs.length + '개)</option>'; }).join('') + '</select>' : '') + mn :
      mn + ks.map(function (k) { return '<div class="rs-e' + (k === tpCur ? ' on' : '') + '" data-tp="cls" data-v="' + esc(k) + '"><b>' + esc(C[k].name) + '</b><span>대회 ' + C[k].evs.length + '개 · 선수 ' + C[k].nd + '명</span></div>'; }).join('')) + wait + '</div>';
    /* same class under another name: one shared setting with 종합 순위 (cfg.srMerge); a class that ran in the same event is marked */
    var mg = '';
    if (g) {
      var kids = Object.keys(cfg.srMerge || {}).filter(function (x) { return x !== tpCur && srKeyOf(x) === tpCur; }), ids = {}; g.evs.forEach(function (x) { ids[x.e.id] = 1; });
      var rest = ks.filter(function (k) { return k !== tpCur; }).map(function (k) { return { k: k, n: C[k].evs.filter(function (x) { return ids[x.e.id]; }).length }; }).sort(function (a, b) { return !!a.n - !!b.n; });
      mg = (rest.length || kids.length ? '<div class="tp-mg">' : '') + (rest.length ? '<select class="sr-mg" data-tpmg="1"><option value="">다른 클래스와 합치기 ▾</option>' + rest.map(function (q) { return '<option value="' + esc(q.k) + '">' + esc(C[q.k].name) + ' (대회 ' + C[q.k].evs.length + '개' + (q.n ? ' · 같은 대회에 둘 다 있음' : '') + ')</option>'; }).join('') + '</select>' : '') +
        kids.map(function (x) { return '<button class="rs-car" data-srun="' + esc(x) + '" title="합치기 풀기">합침: ' + esc(g.raw[x] || x) + ' ✕</button>'; }).join('') + (rest.length || kids.length ? '</div>' : '');
    }
    if (pit && mg) left = left.replace(mn, mg + mn);
    var right;
    if (!g) right = '<div class="vl-pnone">' + (G.wait ? '대회 결과를 읽는 중…' : '참가 ' + (+cfg.tpMin || 0) + '명 이상인 대회가 없어요. 인원을 줄여 보세요') + '</div>';
    else {
      var sd = function (e) { return esc(e.date.slice(5, 10).replace('-', '.')); }, sc = E.filter(function (x) { return !x.po; }), po = E.length - sc.length;
      var pk = '<div class="vl-lxc sr-pk tp-l"><div class="sr-pkh"><h5>계산할 대회</h5><button class="rs-p fo" data-tp="open">득점 ' + sc.length + '개' + (po ? ' · 참가만 ' + po + '개' : '') + (tpOpen ? ' ▴' : ' ▾') + '</button></div>' + (tpOpen ? '<div class="sr-pkb"><button class="rs-p" data-tp="all" data-v="1">모두 선택</button><button class="rs-p" data-tp="all" data-v="0">모두 선택 해제</button></div><div class="sr-pkl">' + all.map(function (e) {
        var o = evGet(e.id, cache), R = o ? srClassRows(o) : [], own = R.some(function (c) { return srKeyOf(c.cls) === tpCur; }), p = S.p[e.id], on = !S.x[e.id] && (own || !!p);
        return '<div class="tp-r"><button class="sr-pi' + (on ? ' on' : '') + '" data-tp="ev" data-v="' + esc(e.id) + '" role="checkbox" aria-checked="' + on + '"' + (own || p ? '' : ' disabled') + '><i>✓</i><em>' + sd(e) + '</em><span>' + esc(e.name) + '</span>' + (own || !o ? '' : '<u class="no">이 클래스 없음</u>') + '<small>' + (e.d || e.n || 0) + '명</small></button>' +
          (own ? '<span class="tp-sg"><button class="rs-p' + (p ? '' : ' on') + '" data-tp="full" data-v="' + esc(e.id) + '">득점</button><button class="rs-p' + (p ? ' on' : '') + '" data-tp="part" data-v="' + esc(e.id) + '">참가만</button></span>' : R.length ? '<select data-tpad="' + esc(e.id) + '"><option value="">' + (pit ? '이 클래스 없음 · ' : '') + '참가만 넣기 ▾</option>' + R.map(function (c) { var k = srKeyOf(c.cls); return '<option value="' + esc(k) + '"' + (p === k ? ' selected' : '') + '>참가만: ' + esc(c.cls) + '</option>'; }).join('') + '</select>' : '') + '</div>';
      }).join('') + '</div><div class="sr-pkf"><button class="rs-p on" data-tp="open"' + (sc.length ? '' : ' disabled') + '>' + (sc.length ? '이 대회들로 순위 보기' : '득점 대회를 골라 주세요') + '</button></div>' : '') + '</div>';
      var R = tpRank(E, again), L = R.L, ls = -1; E.forEach(function (x, i) { if (!x.po) ls = i; });
      var prev = {}, pv = sc.length > 1 ? tpRank(E.slice(0, ls), again).L : []; pv.forEach(function (d) { prev[d.k] = d.rk; });
      var N = +cfg.tpN || 0, b = function (k, v, on, t) { return '<button class="rs-p' + (on ? ' on' : '') + '" data-tp="' + k + '" data-v="' + v + '">' + t + '</button>'; };
      var opt = (pit ? '<div class="tp-o cl"><button class="rs-p fo" data-tp="opt">계산 방식' + (tpOp ? ' ▴' : ' ▾') + '</button><span class="tx">' + (N ? '좋은 ' + N + '개' : '전부 합산') + (cfg.tpAtt !== false ? ' · 참가' : '') + (cfg.tpTq !== false ? ' · TQ' : '') + (cfg.tpTie === false ? ' · 공동 순위' : '') + '</span></div>' : '') + (pit && !tpOp ? '' : '<div class="tp-o"><span>득점 합산<span class="tp-sg">' + b('n', 0, !N, '전부') + b('n', N || 5, N, '좋은 대회만') + '</span>' + (N ? '<span class="pjc"><button data-tp="n" data-v="' + Math.max(1, N - 1) + '">−</button><b class="sr-v">' + N + '</b>개<button data-tp="n" data-v="' + Math.min(30, N + 1) + '">+</button></span>' : '') + '</span><span>보너스' + b('att', '', cfg.tpAtt !== false, '참가 +1') + b('tq', '', cfg.tpTq !== false, 'TQ +1') + '</span><span>동점<span class="tp-sg">' + b('tie', 1, cfg.tpTie !== false, '기준으로 가르기') + b('tie', 0, cfg.tpTie === false, '공동 순위') + '</span></span></div>');
      var th = '<tr><th>순위</th><th>선수</th><th>합산</th>' + (pv.length ? '<th>변동</th>' : '') + '<th>득점</th>' + (cfg.tpAtt !== false ? '<th>참가</th>' : '') + (cfg.tpTq !== false ? '<th>TQ</th>' : '') + '<th>우승</th>' + E.map(function (x) { return '<th class="sr-ev" data-ev="' + esc(x.e.id) + '" data-evc="' + esc(x.cls) + '" data-srgo="1" title="이 대회 결과 열기"><b>' + sd(x.e) + '</b><small>' + esc(x.e.name) + '</small>' + (x.po ? '<em>참가만</em>' : '<i>' + (x.e.d || x.e.n || 0) + '명</i>') + '</th>'; }).join('') + '</tr>';
      var row = function (d) {
        var isMe = me && d.k === mk, q = prev[d.k], v = q ? q - d.rk : 0;
        return '<tr' + (isMe ? ' class="me"' : '') + '><td>' + d.rk + '</td><td>' + (isMe ? MK() : '') + esc(d.nm) + '</td><td class="tp-tot"><b>' + d.t + '</b>' + (d.co ? '<small>공동</small>' : d.why ? '<small>동점 · ' + esc(d.why) + '</small>' : '') + '</td>' + (pv.length ? '<td>' + (!q ? '<span class="tp-new">NEW</span>' : v > 0 ? '<span class="tp-up">▲' + v + '</span>' : v < 0 ? '<span class="tp-dn">▼' + -v + '</span>' : '-') + '</td>' : '') + '<td>' + d.p + '</td>' + (cfg.tpAtt !== false ? '<td>' + d.n + '</td>' : '') + (cfg.tpTq !== false ? '<td>' + (d.tq || '-') + '</td>' : '') + '<td>' + (d.c[0] ? '<b class="sr-wn">' + d.c[0] + '</b>' : '-') + '</td>' +
          E.map(function (x, i) { var c = d.res[i]; return !c ? '<td class="na">-</td>' : c.po ? '<td class="po">참가</td>' : '<td class="' + (d.used[i] ? 'u' : 'x') + (c.pos === 1 ? ' sr-w' : '') + (c.tq ? ' tp-tq' : '') + '"><b>' + c.pos + '등</b><small>' + c.pts + (c.tq ? ' <i>TQ</i>' : '') + '</small></td>'; }).join('') + '</tr>';
      };
      var T = tpAll ? L : L.filter(function (d, i) { return i < 20 || d.rk <= 20; }), mine = me && T.every(function (d) { return d.k !== mk; }) ? L.filter(function (d) { return d.k === mk; })[0] : null, nc = 6 + E.length + (pv.length ? 1 : 0);
      right = '<div class="rs-h"><b>' + tpYr + ' ' + esc(g.name) + ' TOP 20</b><span>득점 대회 ' + sc.length + '개 · 선수 ' + L.length + '명</span></div>' + (pit ? '' : mg) + opt +
        '<div class="vl-lxc"><div class="px-sw"><table class="vl-lt rs-t rs-m sr-t tp-t"><thead>' + th + '</thead><tbody>' + T.map(row).join('') + (mine ? '<tr class="sr-sep"><td colspan="' + nc + '">고른 선수</td></tr>' + row(mine) : '') + '</tbody></table></div>' +
        (L.length > 20 ? '<div class="sr-pkb"><button class="rs-p" data-tp="more">' + (tpAll ? '20등까지만 보기 ▴' : '전체 ' + L.length + '명 보기 ▾') + '</button></div>' : '') +
        '<div class="sr-lg">득점 = 1등부터 ' + TPP.join(' · ') + ', 11등부터 0점' + (N ? ' · 좋은 ' + N + '개만 합산' : ' · 전부 합산') + (cfg.tpAtt !== false ? ' · 참가한 대회마다 +1' : '') + (cfg.tpTq !== false ? ' · 예선 1등(TQ) +1' : '') + (pv.length ? ' · 변동 = 마지막 대회 전과 비교' : '') + '<br>동점 = ' + (cfg.tpTie === false ? '공동 순위' : '① 우승 → 2등 → 3등 횟수 ② ' + (N ? '합산에서 빠진 대회 중 높은 득점(' + (N + 1) + '번째부터)' : '빠진 대회 득점(좋은 대회만 합산할 때)') + ' ③ 마지막 대회 등수, 같으면 그 앞 대회 · 다 같으면 공동 순위') + ' · 대회 이름을 누르면 그 대회 결과</div></div>';
      right = pk + right;
    }
    box.innerHTML = top + '<div class="vl-res">' + left + '<div class="rs-r">' + right + '</div></div>';
    all.filter(function (e) { return !evGet(e.id, cache) && !ev.loading[e.id]; }).slice(0, Math.max(0, 4 - Object.keys(ev.loading).filter(function (k) { return /^\d+$/.test(k); }).length)).forEach(function (e) { evLoad(e.id, again); });
  }
  function tpClick(e) {
    var t = e.target.closest && e.target.closest('[data-tp]'); if (!t || t.disabled) return false;
    var k = t.getAttribute('data-tp'), v = t.getAttribute('data-v'), S = tpSet(), was = tpOpen;
    if (k === 'y') { cfg.tpY = +v; tpAll = false; } else if (k === 'cls') cfg.tpCls = v; else if (k === 'min') cfg.tpMin = Math.max(0, Math.min(99, (+cfg.tpMin || 0) + (+v)));
    else if (k === 'open') tpOpen = !tpOpen; else if (k === 'opt') tpOp = !tpOp; else if (k === 'more') tpAll = !tpAll; else if (k === 'n') cfg.tpN = +v;
    else if (k === 'att') cfg.tpAtt = cfg.tpAtt === false; else if (k === 'tq') cfg.tpTq = cfg.tpTq === false; else if (k === 'tie') cfg.tpTie = v === '1';
    else if (k === 'ev') { if (S.x[v]) delete S.x[v]; else S.x[v] = 1; }
    else if (k === 'full') { delete S.p[v]; delete S.x[v]; } else if (k === 'part') { S.p[v] = '1'; delete S.x[v]; }
    else if (k === 'all') { S.x = {}; if (v === '0') tpEvs(tpYr).forEach(function (q) { S.x[q.id] = 1; }); }
    save(); renderRes();
    if (was && !tpOpen && resPit()) { var b = $('vl_res').querySelector('.sr-pk'); if (b) b.scrollIntoView({ block: 'start' }); }
    return true;
  }
  function setRmin(v) { v = Math.round(+v); if (!(v >= 0 && v <= 99)) return; cfg.resMin = v; save(); renderRes(); }
  $('vl_res').addEventListener('change', function (e) {
    if (e.target.getAttribute && e.target.getAttribute('data-tpmg')) { if (e.target.value) { cfg.srMerge = cfg.srMerge || {}; cfg.srMerge[e.target.value] = tpCur; save(); renderRes(); } }
    else if (e.target.getAttribute && e.target.getAttribute('data-tpcl')) { cfg.tpCls = e.target.value; save(); renderRes(); }
    else if (e.target.getAttribute && e.target.getAttribute('data-tpad')) { tpSet().p[e.target.getAttribute('data-tpad')] = e.target.value; if (!e.target.value) delete tpSet().p[e.target.getAttribute('data-tpad')]; save(); renderRes(); }
    else if (e.target.classList && e.target.classList.contains('rminin')) setRmin(e.target.value);
    else if (e.target.getAttribute && e.target.getAttribute('data-srcl')) { cfg.srCls = e.target.value; save(); renderRes(); }
    else if (e.target.getAttribute && e.target.getAttribute('data-srmg') && e.target.value) { cfg.srMerge = cfg.srMerge || {}; cfg.srMerge[e.target.value] = srCur; save(); renderRes(); }
  });
  $('vl_res').addEventListener('click', function (e) {
    var pg = e.target.closest && e.target.closest('[data-mygo]'); if (pg) { if (/^(tp|res)$/.test(pg.getAttribute('data-mygo'))) { cfg.pitTp = pg.getAttribute('data-mygo') === 'tp'; setTab('res'); return; } setTab(pg.getAttribute('data-mygo')); return; }
    if (mrClick(e, renderRes)) return;
    if (tpClick(e)) return;
    var a = e.target.closest && e.target.closest('[data-ev]'), c = e.target.closest && e.target.closest('[data-cls]');
    var rp = e.target.closest && e.target.closest('[data-rper]'), rc = e.target.closest && e.target.closest('[data-rcar]'), rm = e.target.closest && e.target.closest('[data-rmin]');
    var sx = e.target.closest && e.target.closest('[data-rmode],[data-srcls],[data-srm],[data-srmin],[data-srn],[data-srun],[data-srgo],[data-srpk],[data-srall],[data-srfo],[data-srset],[data-srsdel],[data-srnew],[data-srsave]');
    if (sx) {
      var at = function (k) { return sx.getAttribute(k); }, wasOpen = srOpen;
      if (at('data-rmode') !== null) cfg.resMode = at('data-rmode');
      else if (at('data-srcls') !== null) cfg.srCls = at('data-srcls');
      else if (at('data-srm') !== null) cfg.srM = at('data-srm');
      else if (at('data-srmin') !== null) cfg.srMin = Math.max(1, Math.min(20, (+cfg.srMin || 2) + (+at('data-srmin'))));
      else if (at('data-srn') !== null) cfg.srN = Math.max(1, Math.min(30, (+cfg.srN || 5) + (+at('data-srn'))));
      else if (at('data-srpk') !== null) { var v = srSel(), id = at('data-srpk'); if (v.x[id]) delete v.x[id]; else v.x[id] = 1; }
      else if (at('data-srfo') !== null) { srOpen = !srOpen; srNew = false; }
      else if (at('data-srset') !== null) { var st = (cfg.srSets || [])[+at('data-srset')], sx2 = {}; if (st) { st.ids.forEach(function (q) { sx2[q] = 1; }); cfg.srSel = { b: 0, x: sx2 }; srOpen = srNew = false; } }
      else if (at('data-srsdel') !== null) cfg.srSets = (cfg.srSets || []).filter(function (t, i) { return i !== +at('data-srsdel'); });
      else if (at('data-srnew') !== null) { srNew = srNew ? false : 1; srNm = ''; }
      else if (at('data-srsave') !== null) { var nm = srNm.trim(); if (nm) { cfg.srSets = (cfg.srSets || []).filter(function (t) { return t.n !== nm; }).concat([{ n: nm, ids: resEvs().per.filter(function (e) { return srOn(e.id); }).map(function (e) { return e.id; }) }]); srNew = false; srNm = ''; } }
      else if (at('data-srall') === 'me') { var mx = {}, k0 = pKey(myName()), cc = evCacheGet(); resEvs().per.forEach(function (e) { var o = evGet(e.id, cc); if (o && srClassRows(o).some(function (c) { return c.rows.some(function (r) { return pKey(r.name) === k0; }); })) mx[e.id] = 1; }); cfg.srSel = { b: 0, x: mx }; srOpen = false; }
      else if (at('data-srall') !== null) { cfg.srSel = { b: +at('data-srall'), x: {} }; srOpen = at('data-srall') === '0'; }
      else if (at('data-srun') !== null) { delete (cfg.srMerge || {})[at('data-srun')]; }
      else if (at('data-srgo') !== null && resPit()) { if (!myName()) return; myDet = at('data-ev'); myDetCls = at('data-evc') || ''; myDetSr = true; setTab('my'); try { $('vl_body').scrollTop = 0; } catch (x) {} return; }
      else if (at('data-srgo') !== null) { if (resTp()) { var ty = +todayS().slice(0, 4) - tpYr; cfg.resPer = ty === 0 ? 'year' : ty === 1 ? 'last' : 'all'; }   /* TOP 20 of an earlier year: 대회별 must show that year */
        cfg.resMode = 'ev'; ev.picked = true; ev.sel = at('data-ev'); ev.cls = at('data-evc') || ''; ev.jump = true; }
      save(); renderRes();
      if (wasOpen && !srOpen && resPit()) { var pkb = $('vl_res').querySelector('.sr-pk'); if (pkb) pkb.scrollIntoView({ block: 'start' }); }   /* the list closed: back up to the ranking */
      return;
    }
    if (rm) setRmin((+cfg.resMin || 0) + (+rm.getAttribute('data-rmin')));
    else if (rp) { cfg.resPer = rp.getAttribute('data-rper'); save(); renderRes(); }
    else if (rc) setCar(rc.getAttribute('data-rcar'), rc.getAttribute('data-rcd') || '');
    else if (a) { var id = a.getAttribute('data-ev'); ev.picked = true; ev.clsPick = !!a.getAttribute('data-evc'); if (ev.sel === id && !a.hasAttribute('data-evc')) { ev.sel = ''; ev.cls = ''; } else { ev.sel = id; ev.cls = a.getAttribute('data-evc') || ''; ev.jump = true; } renderRes(); }   /* click the selected event again = back to the graph */
    else if (c) { ev.cls = c.getAttribute('data-cls'); ev.clsPick = true; renderRes(); }
  });
  $('vl_res').addEventListener('keydown', function (e) { if (e.target.id !== 'vl_srnm' || e.key !== 'Enter' || e.isComposing) return; e.preventDefault(); var b = $('vl_res').querySelector('[data-srsave]'); if (b) b.click(); });
  $('vl_res').addEventListener('input', function (e) { if (e.target.id === 'vl_srnm') srNm = e.target.value; if (e.target.id === 'vl_rsq') { ev.q = e.target.value; renderRes(); } });
  ['change', 'input'].forEach(function (evn) { $('vl_res').addEventListener(evn, function (e) { if (e.target.closest && e.target.closest('.vl-tblk,.vl-tnm')) tChange(e, renderRes); }); $('vl_my').addEventListener(evn, function (e) { if (e.target.closest && e.target.closest('.vl-tblk,.vl-tnm')) tChange(e, renderMy); }); });
  /* ---------- 🏆 내 대회 (phone): the picked driver's event now + earlier events ---------- */
  var myMore = 12;
  var myDet = '', myDetCls = '', myDetSr = false;   /* myDetSr: opened from 종합 순위, back goes there */
  function myLiveEv() { return ev.list ? ev.list.filter(evIsToday)[0] || null : null; }
  function renderMy() { keepScroll($('vl_my'), [myDet, myDetCls, myName()].join('|'), renderMy0); }
  function renderMy0() {
    var box = $('vl_my'); if (!box) return;
    var me = myName();
    if (!me) { box.innerHTML = pitTog(false) + '<div class="vl-pnone">라이브 탭에서 선수 이름을 눌러 선수를 고르면 그 선수의 대회 정보가 나와요.</div>'; return; }
    if (myDet) return renderMyDet(box, me);
    var k = pKey(me), dn = (SC() ? list(SC().driverData) : []).filter(function (x) { return pKey(nameOf(x)) === k; })[0], h = pitTog(false) + '<div class="my-who">' + MK() + (dn ? nmH(nameOf(dn)) : esc(me)) + '</div>', p = (qd && qd.pred || {})[dn ? nmKey(nameOf(dn)) : nmKey(me)];
    var live = '';
    if (p) live += '<div>예선 ' + (qualRound(SC()) || '') + '라운드 예상 <b>' + (p.rank ? p.rank + '등' : '대기') + '</b>' + (p.chg ? ' <span class="' + (p.chg > 0 ? 'up' : 'dn') + '">' + (p.chg > 0 ? '▲' : '▼') + Math.abs(p.chg) + '</span>' : '') + '</div>' + (p.rank === 1 ? '<div class="tqm">🏁 TQ 예상</div>' : qd.tq ? '<div>🏁 TQ 예상 ' + esc(qd.tq) + '</div>' : '');
    if (mainLive) { var sc = SC(), dd = sc ? list(sc.driverData) : [], d = dd.filter(function (x) { return pKey(nameOf(x)) === k; })[0]; if (d) { var mc = mainCard({ p: d.position, key: keyOf(d), nm: nameOf(d) }); if (mc) live += mc.replace('class="bc-q"', 'class="my-q"'); } }
    if (!ev.list) { box.innerHTML = h + (live ? '<div class="vl-lxc my-now"><h5>지금 대회<span class="lv">진행 중</span></h5>' + live + '</div>' : '') + '<div class="vl-pnone">대회 목록을 읽는 중…</div>'; evListLoad(renderMy); return; }
    /* today's event (the track's own day): 예선 → 메인 → 최종 per class, 오늘 메인 · 자세히 */
    var te = myLiveEv(), to = te ? ev.data[te.id] : null;
    if (te && (!to || (myRfWant && (myRfWant === 2 || Date.now() - (to.t || 0) >= 10000))) && !ev.loading[te.id]) evLoad(te.id, function () { if (cfg.tab === 'my') renderMy(); }, true);   /* v3.2.70: read again when something is pressed (≥ 10 s), not every 30 s */
    myRfWant = 0;
    if (te) {
      var lm = mainLive && mainLive.m ? (mainLive.m.cls || pageText('#class .value')) + ' ' + (/^\d/.test(mainLive.m.letter) ? mainLive.m.code : mainLive.m.code + ' 메인') : '';
      h += '<div class="vl-lxc my-live"><div class="my-lh"><b>' + esc(te.name) + '</b><span class="lv">● 진행 중</span></div><div class="my-lsub">' + esc(te.date.slice(5).replace('-', '/')) + (te.date.slice(0, 10) === todayS() ? '' : ' (현지)') + ' · ' + (ev.loading[te.id] ? '⟳ 새 결과 읽는 중…' : '🔄 새로 = 다시 읽기' + (to && to.t ? ' · 마지막 ' + new Date(to.t).toTimeString().slice(0, 5) : '')) + ' <button class="my-rf" data-myrf="1">🔄 새로</button></div>';
      if (live) h += '<div class="my-now">' + live + '</div>';
      if (!to) h += '<div class="vl-pnone">대회 결과를 읽는 중…</div>';
      else {
        var ms = evMineAll(to, me);
        ms.forEach(function (m) {
          var mains = evClassMains(to, m.cls); if (mains.length) evRacesLoad(te.id, to, mains, function () { if (cfg.tab === 'my') renderMy(); });
          var main = m.fin && /main/i.test(m.fin.race), rt = (to.ptsName || '').match(/\((\d+)\s*of\s*(\d+)\)/i);
          h += '<div class="my-ec">' + esc(m.cls) + (m.car ? ' (' + esc(m.car) + ')' : '') + '</div><div class="my-3">' +
            '<div class="q"><small>예선' + (rt ? ' ' + rt[1] + '/' + rt[2] : '') + '</small><b>' + (m.q ? m.q.pos + '등' : '-') + '</b><em>' + esc(m.q ? m.q.tot : '') + '</em></div>' +
            '<div class="m"><small>' + (m.mm ? 'A메인 ' + m.mm.legs.length + '레그' : m.mr ? esc(mainKo(m.mr.label)) : '메인') + '</small><b>' + (m.mm ? m.mm.pos + '등' : m.mr ? m.mr.pos + '등' : '-') + '</b><em>' + (m.mm ? m.mm.points + '점' : m.mr ? esc(m.mr.lt) : '대기') + '</em></div>' +
            '<div class="f"><small>최종</small><b>' + (m.fin && (main || m.mm || !mains.length) ? m.fin.pos + '등' : '-') + '</b><em>' + (m.fin && (main || m.mm || !mains.length) ? esc(resNoBr(m.fin.res)) : '대기') + '</em></div></div>';
        });
        if (!ms.length) h += '<div class="vl-pnone">이 대회 결과에 ' + esc(me) + ' 선수가 아직 없어요.</div>';
      }
      h += '<div class="my-btns">' + (md.ok ? '<button class="hot" data-mygo="main">🏆 오늘 메인' + (lm ? '<small>지금 ' + esc(lm) + '</small>' : '') + '</button>' : '') + '<button data-mydet="' + esc(te.id) + '"' + (md.ok ? '' : ' style="grid-column:1/-1"') + '>📋 대회 결과 자세히<small>예선 · 메인 표</small></button></div></div>';
    } else if (live) h += '<div class="vl-lxc my-now"><h5>지금 대회<span class="lv">진행 중</span></h5>' + live + '</div>';
    var cache = evCacheGet(), lst = ev.list.filter(function (e) { return e !== te; }).slice(0, myMore), found = 0, wait = 0;
    h += '<div class="my-sec">지난 대회</div>';
    lst.forEach(function (e) {
      var o = evGet(e.id, cache);
      if (!o) { wait++; return; }
      var ms = evMineAll(o, me); if (!ms.length) return; found++;
      h += '<div class="vl-lxc my-ev" data-mydet="' + esc(e.id) + '"><div class="my-eh"><b>' + esc(e.name) + '</b><span>' + esc(e.date.slice(5).replace('-', '/')) + '</span></div>' + ms.map(function (m) { return '<div class="my-ec">' + esc(m.cls) + (m.car ? ' (' + esc(m.car) + ')' : '') + '</div><div class="my-el">' + evLine(m) + (m.fin ? ' <small>' + esc(resNoBr(m.fin.res)) + '</small>' : '') + '</div>'; }).join('') + '</div>';
    });
    if (wait) h += '<div class="vl-pnone">대회 ' + wait + '개 읽는 중…</div>';
    else if (!found) h += '<div class="vl-pnone">최근 ' + lst.length + '개 대회에 ' + esc(me) + ' 선수 기록이 없어요.</div>';
    if (!wait && ev.list.length > myMore) h += '<button class="pb my-more" id="vl_mymore">더 찾아보기 (' + myMore + ' → ' + (myMore + 12) + '개 대회)</button>';
    box.innerHTML = h;
    var todo = lst.filter(function (e) { return !evGet(e.id, cache) && !ev.loading[e.id]; }).slice(0, 2);
    todo.forEach(function (e) { evLoad(e.id, function () { if (cfg.tab === 'my') renderMy(); }); });
  }
  /* one event at Pit size: class chips (mine first) · main results · 예선 순위 (or 최종 순위) */
  function renderMyDet(box, me) {
    var e = (ev.list || []).filter(function (x) { return x.id === myDet; })[0], o = evGet(myDet, evCacheGet()), k = pKey(me), lvE = e && evIsToday(e);
    var h = '<button class="my-back" data-myback="1">← ' + (myDetSr ? '종합 순위' : '결과') + '</button><div class="my-dh"><b>' + esc(e ? e.name : '대회') + '</b>' + (lvE ? '<span class="lv">● 진행 중</span>' : '<span style="color:#b8c0d0;font-size:13px">' + esc(e ? e.date.slice(5).replace('-', '/') : '') + '</span>') + '</div>';
    if (!o) { box.innerHTML = h + '<div class="vl-pnone">대회 결과를 읽는 중…</div>'; evLoad(myDet, function () { if (cfg.tab === 'my') renderMy(); }); return; }
    var mine = evMineAll(o, me).map(function (m) { return m.cls; }), all = [];
    mine.concat(o.classes.map(function (c) { return c.name; }), Object.keys(o.points || {}).map(function (x) { return o.points[x].name; })).forEach(function (c) { if (c && !all.some(function (x) { return nmKey(x) === nmKey(c); })) all.push(c); });
    var cls = all.filter(function (c) { return nmKey(c) === nmKey(myDetCls); })[0] || mine[0] || all[0] || '', ck = nmKey(cls);
    h += '<div class="my-cc">' + all.map(function (c) { var mi = mine.some(function (x) { return nmKey(x) === nmKey(c); }); return '<button data-mycls="' + esc(c) + '" class="' + (nmKey(c) === ck ? 'on' : '') + '">' + esc(c) + (mi ? ' 🔊' : '') + '</button>'; }).join('') + '</div>';
    var tr = function (rows, cols) { return '<table><tr>' + cols.map(function (c) { return '<th' + (c[2] ? ' class="r"' : '') + '>' + c[0] + '</th>'; }).join('') + '</tr>' + rows.map(function (r) { return '<tr' + (pKey(r.name) === k ? ' class="me"' : '') + '>' + cols.map(function (c) { return '<td' + (c[2] ? ' class="r"' : '') + '>' + esc(c[1](r)) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>'; };
    var againM = function () { if (cfg.tab === 'my') renderMy(); };
    var mu = (o.multi || {})[ck], muT = '', finT = '', ptsT = '';
    try { muFill(myDet, o, cls, againM); } catch (e) {}
    var MUp = muAll(o, cls), muLp = {};
    Object.keys(MUp).forEach(function (L) { var m = MUp[L]; muLp[L] = '<div class="vl-lxc my-tb"><div class="th"><span class="my-tg m">메인</span>' + L + '메인 합계</div>' + tr(m.rows, [['#', function (r) { return r.pos; }], ['선수', function (r) { return pName(r.name); }], ['레그', function (r) { return r.legs.map(function (l) { return l && l.L > 0 ? l.pos : '-'; }).join('·'); }, 1], ['점수', function (r) { return r.points; }, 1]]) + '</div>'; });
    if (mu) muT = muLp.A || '';
    var fc = o.classes.filter(function (c) { return nmKey(c.name) === ck; })[0], fMain = fc && fc.rows.some(function (r) { return /main/i.test(r.race); });
    if (fc && fMain) finT = '<div class="vl-lxc my-tb"><div class="th"><span class="my-tg f">최종</span>최종 순위</div>' + tr(fc.rows, [['#', function (x) { return x.pos; }], ['선수', function (x) { return pName(x.name); }], ['메인', function (x) { return mainKo(x.race); }], ['기록', function (x) { return resNoBr(x.res); }, 1]]) + '</div>';
    else if (mu) finT = muT;
    var pt = (o.points || {})[ck], rt = (o.ptsName || '').match(/\((\d+)\s*of\s*(\d+)\)/i);
    if (pt) ptsT = '<div class="vl-lxc my-tb"><div class="th"><span class="my-tg q">예선</span>예선 포인트' + (rt ? ' · ' + rt[1] + '/' + rt[2] : '') + '</div>' + tr(pt.rows, [['#', function (x) { return x.pos; }], ['선수', function (x) { return pName(x.name); }], ['기록', function (x) { return x.tot; }, 1]]) + '</div>';
    else if (fc && !fMain) ptsT = '<div class="vl-lxc my-tb"><div class="th"><span class="my-tg q">예선</span>예선 순위</div>' + tr(fc.rows, [['#', function (x) { return x.pos; }], ['선수', function (x) { return pName(x.name); }], ['기록', function (x) { return resNoBr(x.res); }, 1]]) + '</div>';
    h += resStages({ live: lvE, evId: myDet, o: o, cls: cls, me: me, clsAll: mine.length ? mine : [cls], pit: true, again: againM, finT: finT, mainT: '', ptsT: ptsT, mu: mu, muT: muT, muL: muLp, myL: (function () { var f0 = o.classes.filter(function (c) { return nmKey(c.name) === ck; })[0], x = f0 && f0.rows.filter(function (r) { return pKey(r.name) === k; })[0]; return x ? raceL(x.race) : ''; })() });
    box.innerHTML = h;
  }
  var myRfWant = 0;   /* v3.2.70: 1 = a tap on 결과 (read again if ≥ 10 s old) · 2 = 🔄 (now) — replaces the 30 s timer */
  $('vl_rb').addEventListener('click', function (e) { var x = e.target.closest && e.target.closest('[data-holdx]'); if (!x) return; hold.skip = sessId(SC()); renderRaceBoard(true); });
  ['vl_res', 'vl_my'].forEach(function (id) { $(id).addEventListener('click', function (e) {
    var cb = e.target.closest && e.target.closest('[data-carp],[data-cartb],[data-carsc],[data-unip]');
    if (cb && !cb.disabled) {
      if (cb.hasAttribute('data-unip')) uniPk[cb.getAttribute('data-unix')] = cb.getAttribute('data-unip');
      else if (cb.hasAttribute('data-carsc')) { cfg.carAll = cb.getAttribute('data-carsc') === '1'; save(); }
      else if (cb.hasAttribute('data-cartb')) { cfg.carTb = cb.getAttribute('data-cartb'); save(); }
      else { var px = cb.closest('[data-cpx]'); if (px) carSel[px.getAttribute('data-cpx')] = cb.getAttribute('data-carp'); }
      e.stopPropagation(); if (id === 'vl_res') renderRes(); else renderMy(); return;
    }
    var b = e.target.closest && e.target.closest('[data-stg],[data-stgs]'); if (!b || b.disabled) return;
    if (b.hasAttribute('data-stg')) stgPk = { k: b.getAttribute('data-stg'), ev: id === 'vl_res' ? ev.sel : myDet }; else stgSub[b.getAttribute('data-ctx')] = b.getAttribute('data-stgs');
    e.stopPropagation(); if (id === 'vl_res') renderRes(); else renderMy();
  }, true); });
  $('vl_my').addEventListener('click', function (e) {
    var t = e.target.closest ? e.target : null; if (!t) return;
    if (t.closest('[data-myrf]')) { setTimeout(function () { if (cfg.tab === 'my' && myLiveEv()) { myRfWant = 2; renderMy(); } }, 0); return; }   /* v3.2.71: only 🔄 새로 */
    if (mrClick(e, renderMy)) return;
    if (t.id === 'vl_mymore') { myMore += 12; renderMy(); return; }
    var g = t.closest('[data-mygo]'); if (g) { if (/^(tp|res)$/.test(g.getAttribute('data-mygo'))) { cfg.pitTp = g.getAttribute('data-mygo') === 'tp'; setTab('res'); return; } setTab(g.getAttribute('data-mygo')); return; }
    if (t.closest('[data-myback]')) { myDet = ''; if (myDetSr) { myDetSr = false; setTab('res'); } else renderMy(); try { $('vl_body').scrollTop = 0; } catch (x) {} return; }
    var c = t.closest('[data-mycls]'); if (c) { myDetCls = c.getAttribute('data-mycls'); renderMy(); return; }
    var dt = t.closest('[data-mydet]'); if (dt) { myDet = dt.getAttribute('data-mydet'); myDetCls = ''; myDetSr = false; renderMy(); try { $('vl_body').scrollTop = 0; } catch (x) {} }
  });
  /* phone: bottom tabs + track button */
  root.querySelectorAll('#vl_pitbar button').forEach(function (b) { b.onclick = function () { setTab(b.getAttribute('data-tab')); }; });
  $('vl_pittk').textContent = '📍 ' + ((location.hostname || '').split('.')[0] || '트랙') + ' ▾';
  $('vl_pittk').onclick = function () { setTab('trk'); };
  /* ---------- LAP X Pit (phone) live tab: like VoiceLab Lite — type a name (or 초성), pick, one driver ---------- */
  var piSel = 0, piList = [];
  function piDrivers() { var sc = SC(); return sc && sc.driverData ? list(sc.driverData).filter(function (d) { return nameOf(d); }).sort(function (a, b) { return (+a.position || 999) - (+b.position || 999); }) : []; }
  /* the same list as the PC picker: clear · on the course now (가나다) · everyone else (가나다), cars beside the names */
  var piOpen = false;
  function piSug() {
    var q = ($('vl_piq').value || '').trim(), box = $('vl_pisug');
    if (!q && !piOpen) { piList = []; box.innerHTML = ''; box.style.display = 'none'; return; }
    var me = myName(), mk = pKey(me);
    var ps = dpkPeople().filter(function (o) { return kmatch(o.p, q); }).sort(function (a, b) { return (b.live ? 1 : 0) - (a.live ? 1 : 0) || nmSort(a.p, b.p); }).slice(0, 80);
    piList = (me && !q ? [{ x: 1, p: '' }] : []).concat(ps);
    if (piSel >= piList.length) piSel = 0;
    var nLive = ps.filter(function (o) { return o.live; }).length, off = me && !q ? 1 : 0;
    box.innerHTML = piList.map(function (o, i) {
      var sec = (nLive && i === off ? '<div class="dp-sec">지금 코스</div>' : '') + (i === off + nLive && !o.x ? '<div class="dp-sec">전체</div>' : '');
      if (o.x) return '<div class="dp-r dp-x' + (i === piSel ? ' on' : '') + '" data-pn="">✕ 선택 해제 (' + esc(me) + ')</div>';
      var cs = Object.keys(o.cars).map(function (c) { return o.cars[c]; });
      return sec + '<div class="dp-r' + (o.k === mk ? ' me' : '') + (i === piSel ? ' on' : '') + '" data-pn="' + esc(o.p) + '"><b>' + esc(o.p) + '</b>' + (cs.length ? ' <span class="vl-car">(' + esc(cs.slice(0, 3).join(' · ')) + (cs.length > 3 ? ' …' : '') + ')</span>' : '') + (o.live ? '<em>코스</em>' : '') + '</div>';
    }).join('') + (q && !ps.length ? '<div class="dp-r" data-pn="' + esc(q) + '">“' + esc(q) + '” 으로 등록 — 코스에 나오면 안내</div>' : '');
    box.style.display = 'block';
    var on = box.querySelector('.dp-r.on'); if (on && on.scrollIntoView) try { on.scrollIntoView({ block: 'nearest' }); } catch (e) {}
  }
  /* Pit live: once a driver is picked, the picker · chip · fuel · tire rows fold into one line of chips (the card moves up); a chip opens its row */
  var piSec = '', piStripH = '';
  function piStrip() {
    var pin = $('vl_pitin'), bx = $('vl_pistrip'); if (!pin || !bx) return;
    var me = myName(), has = root.classList.contains('vl-pit') && !!me; pin.classList.toggle('vl-pihas', has);
    ['me', 'tire', 'fuel'].forEach(function (k) { pin.classList.toggle('ps-' + k, has && piSec === k); });
    if (!has) { if (piStripH) { bx.innerHTML = ''; piStripH = ''; } return; }
    var sc = SC(), d = sc ? list(sc.driverData).filter(function (x) { return match(x); })[0] : null;
    var h = '<button class="me' + (piSec === 'me' ? ' on' : '') + '" data-pis="me">🔊 <span class="v">' + esc(pName(me)) + '</span>' + (d && d.carNum ? ' <small>#' + esc(d.carNum) + '</small>' : '') + ' ▾</button>';
    var tb = $('vl_pitire'), tn = tb && tb.innerHTML ? tb.querySelector('.vl-tnow') : null, tsh = tn ? tn.getAttribute('data-tsh') : '';   /* v3.2.67: short name + count, so "N회" isn't cut off */
    if (tb && tb.innerHTML) h += '<button class="' + (piSec === 'tire' ? 'on' : '') + '" data-pis="tire">🛞 <span class="v">' + (tsh ? esc(tsh) : '없음') + '</span></button>';
    if (cfg.raceOn !== false) {
      var fc = cfg.fuelOn ? root.querySelector('#vl_fbox .fc') : null;
      h += '<button class="fu' + (fc && fc.classList.contains('neg') ? ' neg' : fc && fc.classList.contains('warn') ? ' warn' : '') + (piSec === 'fuel' ? ' on' : '') + '" data-pis="fuel">⛽ ' + (fc ? '<b>' + esc(fc.textContent) + '</b>' : '<span class="off">끔</span>') + '</button>';
    }
    if (h !== piStripH) { bx.innerHTML = h; piStripH = h; }
  }
  function piPick(n, clear) {
    n = String(n || '').trim(); if (!n && !clear) return;
    piSec = ''; setPerson(n); piOpen = false; $('vl_piq').value = ''; piSug(); count(); renderRaceBoard(true); try { $('vl_piq').blur(); } catch (e) {}
  }
  function piRender(rows) {
    if (!root.classList.contains('vl-pit')) return;
    var sc = SC(), rd = (sc && sc.raceData) || {}, rem = remSecs(), prc = isPractice(sc);
    var col = rd.raceClassColor || '#01B2F0'; if (col.charAt(0) !== '#') col = '#' + col;
    var cls = '<i style="background:' + esc(col) + '"></i>' + esc(pageText('#class .value') || rd.className || 'LIVE') + (pageText('#round .value') ? ' · ' + esc(pageText('#round .value')) : '') +
      (!prc && clChipTxt(true) ? '<span class="pi-cl" data-clp="1">' + clChipTxt(true) + '</span>' : '') + (!prc && rem > 0 ? '<span class="tm">남은 <b>' + esc(pageText('#time_remaining .value')) + '</b></span>' : pageText('#time_elapsed .value') ? '<span class="tm">경과 <b>' + esc(pageText('#time_elapsed .value')) + '</b></span>' : '');
    if ($('vl_picls').innerHTML !== cls) $('vl_picls').innerHTML = cls;
    var me = myName(), r = rows.filter(function (x) { return x.mine; })[0];
    var chip = !me && cfg.selQ ? '<span class="pc pq">🔊 ' + esc(cfg.selQ) + ' <small>코스에 나오면 자동 연결</small><button id="vl_pix" title="지우기">✕</button></span>' : me ? '<span class="pc">🔊 ' + (r ? nmH(r.nm) : esc(me)) + (r && r.car ? ' <small>#' + esc(r.car) + '</small>' : '') + (r ? '' : ' <small>· 코스에 없음</small>') + '<button id="vl_pix" title="지우기">✕</button></span>' : '';
    var cb = $('vl_pichip'); if (cb.innerHTML !== chip) { cb.innerHTML = chip; cb.classList.toggle('off', !!me && !r); }
    $('vl_piadd').textContent = me ? '바꾸기' : '등록';
    $('vl_piq').placeholder = me ? '선수 바꾸기 · 이름 또는 초성' : '선수 한 명 · 이름 또는 초성 (예: ㄴㅎ)';
    var sess = (sc ? list(sc.driverData) : []).filter(function (d) { return nameOf(d); }).sort(function (a, b) { var la = +a.laps > 0, lb = +b.laps > 0; if (la !== lb) return la ? -1 : 1; if (la) return (+a.position || 999) - (+b.position || 999); return nmSort(pName(nameOf(a)), pName(nameOf(b))); });
    var em = !me && !cfg.selQ && sess.length ? '<div class="pi-lh">지금 코스 ' + sess.length + '명 · 순위순 · 눌러서 선택</div>' + sess.map(function (d) { return '<div class="pi-lv" data-pn="' + esc(pName(nameOf(d))) + '"><span class="p">P' + esc(d.position || '-') + (!isPractice(sc) ? cnH(d.carNum) : '') + '</span><b>' + nmH(nameOf(d)) + '</b><span class="r">' + (+d.laps || 0) + '랩' + (secs(d.lapTime) > 0 ? ' · <i>' + esc(d.lapTime) + '</i>' : '') + '</span></div>'; }).join('') :
      !me ? '<div class="pi-e">위 칸에 선수 이름이나 초성을 입력해 등록하세요<small>예: 남호 · ㄴㅎ · NAMO — 대소문자 상관없음 · 코스에 나오면 자동 연결</small></div>' : !r ? '<div class="pi-e">' + esc(me) + ' 선수가 코스에 나오면 여기 크게 보여요</div>' : '';
    if ($('vl_piempty').innerHTML !== em) $('vl_piempty').innerHTML = em;
    if ($('vl_piq').value) piSug();
    piStrip();
  }
  $('vl_big').addEventListener('click', function (e) { if (!(e.target.closest && e.target.closest('[data-nbb]'))) return; e.stopPropagation(); cfg.nbBrief = !cfg.nbBrief; save(); try { renderRaceBoard(true); } catch (x) {} });
  $('vl_pistrip').addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-pis]'); if (!b) return; var k = b.getAttribute('data-pis'); piSec = piSec === k ? '' : k; piStripH = ''; piStrip(); if (piSec === 'me') try { $('vl_piq').focus(); } catch (x) {} });
  $('vl_piq').addEventListener('input', function () { piSel = 0; piSug(); });
  $('vl_piq').addEventListener('focus', function () { piOpen = true; piSel = 0; piSug(); });
  document.addEventListener('click', function (e) { if (piOpen && !(e.target.closest && e.target.closest('#vl_pitin .pi-row,#vl_pisug'))) { piOpen = false; piSug(); } }, true);
  $('vl_piq').addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (piList.length) { piSel = (piSel + (e.key === 'ArrowDown' ? 1 : piList.length - 1)) % piList.length; piSug(); } }
    else if (e.key === 'Enter') { e.preventDefault(); var o = piList[piSel]; if (o && o.x) piPick('', true); else piPick(o ? o.p : this.value); }
    else if (e.key === 'Escape') { piOpen = false; this.value = ''; piSug(); try { this.blur(); } catch (x) {} }
  });
  $('vl_piadd').onclick = function () { var q = ($('vl_piq').value || '').trim(), o = q ? piList[piSel] : null; piPick(o && !o.x ? o.p : q); };
  $('vl_pisug').addEventListener('click', function (e) { var t = e.target.closest && e.target.closest('[data-pn]'); if (t) piPick(t.getAttribute('data-pn'), true); });
  $('vl_pichip').addEventListener('click', function (e) { if (e.target.id === 'vl_pix') { setPerson(''); count(); renderRaceBoard(true); } });
  $('vl_piempty').addEventListener('click', function (e) { var t = e.target.closest && e.target.closest('[data-pn]'); if (t) piPick(t.getAttribute('data-pn'), true); });
  /* Pit practice records: the same one-driver picker as the live tab (drivers of the loaded period) */
  var ppOpen = false, ppSel = 0, ppList = [];
  function ppPeople() {
    var P = {}, order = [];
    (prac.rows || []).forEach(function (r) { var x = splitName(r[1]), k = pKey(x.p); if (!x.p) return; if (!P[k]) { P[k] = { p: x.p, k: k, n: 0, cars: {} }; order.push(k); } P[k].n++; if (x.c) P[k].cars[x.c.toLowerCase()] = P[k].cars[x.c.toLowerCase()] || x.c; });
    return order.map(function (k) { return P[k]; }).sort(function (a, b) { return nmSort(a.p, b.p); });
  }
  function ppRow(o, on) { var cs = Object.keys(o.cars).map(function (c) { return o.cars[c]; }); return '<div class="dp-r' + (on ? ' on' : '') + (o.k === pKey(myName()) ? ' me' : '') + '" data-pn="' + esc(o.p) + '"><b>' + esc(o.p) + '</b>' + (cs.length ? ' <span class="vl-car">(' + esc(cs.slice(0, 2).join(' · ')) + (cs.length > 2 ? ' …' : '') + ')</span>' : '') + '<em>세션 ' + o.n + '</em></div>'; }
  function ppSug() {
    var q = ($('vl_ppq').value || '').trim(), box = $('vl_ppsug');
    if (!q && !ppOpen) { ppList = []; box.innerHTML = ''; box.style.display = 'none'; return; }
    var me = myName(), ps = ppPeople().filter(function (o) { return kmatch(o.p, q); });
    ppList = (me && !q ? [{ x: 1, p: '' }] : []).concat(ps); if (ppSel >= ppList.length) ppSel = 0;
    box.innerHTML = (ps.length ? '' : '') + ppList.map(function (o, i) { return o.x ? '<div class="dp-r dp-x' + (i === ppSel ? ' on' : '') + '" data-pn="">✕ 선택 해제 (' + esc(me) + ')</div>' : (i === (me && !q ? 1 : 0) ? '<div class="dp-sec">이 기간 선수 · 가나다</div>' : '') + ppRow(o, i === ppSel); }).join('') +
      (!prac.rows.length ? '<div class="dp-r no">먼저 기간을 고르고 불러오기를 누르세요</div>' : q && !ps.length ? '<div class="dp-r" data-pn="' + esc(q) + '">“' + esc(q) + '” 으로 고르기</div>' : '');
    box.style.display = 'block';
    var on = box.querySelector('.dp-r.on'); if (on && on.scrollIntoView) try { on.scrollIntoView({ block: 'nearest' }); } catch (e) {}
  }
  function ppPick(n, clear) {
    n = String(n || '').trim(); if (!n && !clear) return;
    setPerson(n); ppOpen = false; $('vl_ppq').value = ''; ppSug(); ppChip(); try { $('vl_ppq').blur(); } catch (e) {}
    if (cfg.tab === 'prac') try { pracAnalyze(); } catch (e) {}
  }
  function ppChip() {
    var me = myName(), p = me ? ppPeople().filter(function (o) { return o.k === pKey(me); })[0] : null, cs = p ? Object.keys(p.cars).map(function (c) { return p.cars[c]; }) : [];
    var h = me ? '<span class="pc">🔊 ' + esc(pName(me)) + (cs.length ? ' <small>(' + esc(cs.slice(0, 2).join(' · ')) + ')</small>' : '') + '<button data-ppx="1" title="선택 해제">✕</button></span>' : '';
    if ($('vl_ppchip').innerHTML !== h) $('vl_ppchip').innerHTML = h;
    $('vl_ppadd').textContent = me ? '바꾸기' : '고르기';
  }
  $('vl_ppq').addEventListener('input', function () { ppSel = 0; ppSug(); });
  $('vl_ppq').addEventListener('focus', function () { ppOpen = true; ppSel = 0; ppSug(); });
  document.addEventListener('click', function (e) { if (ppOpen && !(e.target.closest && e.target.closest('#vl_ppk .pi-row,#vl_ppsug'))) { ppOpen = false; ppSug(); } }, true);
  $('vl_ppq').addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (ppList.length) { ppSel = (ppSel + (e.key === 'ArrowDown' ? 1 : ppList.length - 1)) % ppList.length; ppSug(); } }
    else if (e.key === 'Enter') { e.preventDefault(); var o = ppList[ppSel]; if (o && o.x) ppPick('', true); else ppPick(o ? o.p : this.value); }
    else if (e.key === 'Escape') { ppOpen = false; this.value = ''; ppSug(); try { this.blur(); } catch (x) {} }
  });
  $('vl_ppadd').onclick = function () { var q = ($('vl_ppq').value || '').trim(), o = q ? ppList[ppSel] : null; if (!q) { $('vl_ppq').focus(); return; } ppPick(o && !o.x ? o.p : q); };
  $('vl_ppsug').addEventListener('click', function (e) { var t = e.target.closest && e.target.closest('[data-pn]'); if (t) ppPick(t.getAttribute('data-pn'), true); });
  $('vl_ppchip').addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-ppx]')) ppPick('', true); });
  $('vl_pres').addEventListener('click', function (e) { var t = root.classList.contains('vl-pit') && e.target.closest && e.target.closest('.pp-list [data-pn]'); if (t) ppPick(t.getAttribute('data-pn'), true); }, true);
  /* ---------- LAP X practice records (wide screens): days · summary · trend · sessions · laps of one session ---------- */
  var pxs = { day: '', sid: '' }, pxTO = {}, pxLapGo = 0;
  function pchip(n) {
    var b = $('vl_pchip'); if (!b) return;
    b.innerHTML = (n ? MK() + esc(pName(n)) : '선수 고르기') + ' ▾';
    var x = $('vl_pchipx'); if (x) x.classList.toggle('on', !!n);
  }
  $('vl_pchip').onclick = function () { try { if (lxP()) renderDrivers(); } catch (e) {} $('vl_tab_prac').classList.toggle('vl-popen'); };
  $('vl_pchipx').onclick = function () { $('vl_tab_prac').classList.remove('vl-popen'); setPerson(''); try { pracAnalyze(); } catch (e) {} };
  function pxLapShow(n) {
    var tr = root.querySelector('.px-sel tr[data-lapn="' + n + '"]'); if (!tr) return;
    try { tr.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { tr.scrollIntoView(); }
    tr.classList.remove('px-flash'); void tr.offsetWidth; tr.classList.add('px-flash');
  }
  function pdate(d) { var t = new Date(d + 'T12:00:00'); return d.slice(5, 7) + '/' + d.slice(8, 10) + ' (' + '일월화수목금토'.charAt(t.getDay()) + ')'; }
  function pstats(rs) {
    var o = { best: NaN, bestId: '', laps: 0, time: 0, avg: NaN, t3: NaN, t3Id: '' }, aw = 0, as = 0;
    rs.forEach(function (r) {
      var f = secs(r[7]), a = secs(r[8]), t3 = secs(pc.t3[r[0]]);
      if (f > 0 && !(o.best <= f)) { o.best = f; o.bestId = r[0]; }
      if (t3 > 0 && !(o.t3 <= t3)) { o.t3 = t3; o.t3Id = r[0]; }
      o.laps += +r[5] || 0; o.time += secs(r[6]) || 0;
      if (a > 0 && +r[5] > 0) { as += a * r[5]; aw += +r[5]; }
    });
    if (aw) o.avg = as / aw;
    o.med = medOf(rs);
    return o;
  }
  /* ---------- 🏁 내 레이스: the picked driver's heats and mains in one event (laps + position per lap from LiveRC racerLaps), tires too ----------
     o.my[person key] = { race id: {nm, pos, grid, lt, fast, t3, laps:[], lp:[], at, date, sec, name, cls} | 0 (not in that race) } — kept with the event */
  var mrOpen = '', mrVer = 0, mrMemo = null;
  function mrRacesOf(o, cls) { var k = nmKey(cls); return (o.rows || []).filter(function (r) { return r.id && nmKey(r.name).indexOf(k) === 0; }); }
  function mrParse(doc, pk) {
    var tab = evParseRace(doc) || [], hit = tab.filter(function (x) { return pKey(x.name) === pk; })[0]; if (!hit) return 0;
    var d = { nm: hit.name, pos: hit.pos, lt: hit.lt, fast: hit.fast, t3: hit.t3, grid: 0, laps: [], lp: [] };
    var t = doc.querySelector('table.race_result');
    if (t) {
      var hr = [].filter.call(t.querySelectorAll('thead tr'), function (tr) { return /pos/i.test(tr.textContent) && /driver/i.test(tr.textContent); })[0];
      var hs = hr ? [].map.call(hr.children, function (c) { return c.textContent.replace(/\s+/g, ' ').trim().toLowerCase(); }) : [], iQ = hs.indexOf('qual');
      [].forEach.call(t.querySelectorAll('tbody tr'), function (tr) { var nm = tr.querySelector('.driver_name'); if (nm && pKey(nm.textContent.replace(/\s+/g, ' ').trim()) === pk && iQ >= 0 && tr.children[iQ]) d.grid = +tr.children[iQ].textContent.trim() || 0; });
    }
    var sc = [].map.call(doc.querySelectorAll('script'), function (s) { return s.textContent; }).join('\n');
    sc.split('racerLaps[').slice(1).forEach(function (ch) {
      var nm = (ch.match(/'driverName'\s*:\s*'([^']*)'/) || [])[1] || ''; if (pKey(nm) !== pk || d.laps.length) return;
      var re = /'lapNum'\s*:\s*'(\d+)'[\s\S]*?'pos'\s*:\s*'(\d+)'[\s\S]*?'time'\s*:\s*'([\d.]+)'/g, m;
      while ((m = re.exec(ch))) if (+m[1] > 0 && +m[3] > 0) { d.laps.push(Math.round(+m[3] * 1000) / 1000); d.lp.push(+m[2]); }
    });
    return d;
  }
  /* read the driver's races of these classes (4 at a time); cb when done */
  function mrLoad(evId, o, clss, me, cb) {
    var pk = pKey(me), M = (o.my = o.my || {})[pk] = (o.my || {})[pk] || {}, e = (ev.list || []).filter(function (x) { return x.id === evId; })[0] || {}, live = evIsToday(e);
    var need = []; clss.forEach(function (c) { mrRacesOf(o, c).forEach(function (r) { if ((M[r.id] === undefined || (live && M[r.id] === 0 && Date.now() - ((o.myT || {})[pk] || 0) > 30000)) && !ev.loading['m' + r.id]) need.push({ r: r, c: c }); }); });
    if (!need.length) return false;
    need.forEach(function (x) { ev.loading['m' + x.r.id] = 1; });
    pool(need, 4, function (x) {
      return getDoc('/results/?p=view_race_result&id=' + x.r.id).then(function (doc) {
        var d = mrParse(doc, pk); if (d) { d.at = x.r.at; d.date = (e.date || '').slice(0, 10); d.sec = x.r.sec; d.name = x.r.name; d.cls = x.c; d.ev = e.name || o.name || ''; }
        M[x.r.id] = d;
      }, function () {}).then(function () { delete ev.loading['m' + x.r.id]; });
    }).then(function () { (o.myT = o.myT || {})[pk] = Date.now(); mrVer++; if (evDone(evId)) evCachePut(evId, o); if (cb) cb(); });
    return true;
  }
  function mrLab(d) {
    var rest = String(d.name || '').slice(String(d.cls || '').length).replace(/^[\s\-:]+/, '').trim(), h = rest.match(/heat\s*(\d+\s*\/\s*\d+)/i);
    return /main/i.test(d.sec || '') || /main/i.test(rest) ? { k: '메인', t: rest.replace(/\s*-?\s*main$/i, '메인') || '메인' } : { k: rndKo(d.sec || '예선'), t: h ? '히트 ' + h[1].replace(/\s+/g, '') : rest };
  }
  function mrAt(d) { var m = String(d.at || '').match(/(\d+):(\d+)/); return (d.date || '0000-00-00') + ' ' + (m ? ('0' + m[1]).slice(-2) + ':' + m[2] : '00:00') + ':00'; }
  /* race rows like practice rows ([id, name, cls, 'race', time, laps, time, fast, avg, meta]) for the tire timeline · laps into pc.laps */
  function mrRow(rid, d) {
    var id = 'r' + rid, s = d.laps.reduce(function (a, v) { return a + v; }, 0), lab = mrLab(d);
    if (pc.laps[id] === undefined) pc.laps[id] = d.laps.slice();
    if (pc.t3[id] === undefined) { var b3 = 0; for (var i = 0; i + 2 < d.laps.length; i++) { var t3 = d.laps[i] + d.laps[i + 1] + d.laps[i + 2]; if (!b3 || t3 < b3) b3 = t3; } pc.t3[id] = b3 ? b3.toFixed(3) : ''; }
    return [id, d.nm, d.cls, 'race', mrAt(d), d.laps.length || +(String(d.lt).split('/')[0]) || 0, String(d.lt).split('/')[1] || '', d.fast, d.laps.length ? (s / d.laps.length).toFixed(3) : '', { ev: d.ev, k: lab.k, t: lab.t, pos: d.pos, grid: d.grid, rid: rid }];
  }
  function mrRows(me) {
    if (!me) return [];
    var pk = pKey(me);
    if (mrMemo && mrMemo.pk === pk && mrMemo.v === mrVer && Date.now() - mrMemo.at < 60000) return mrMemo.rows;
    var all = {}, c = evCacheGet(); Object.keys(c).forEach(function (k) { all[k] = c[k]; }); Object.keys(ev.data || {}).forEach(function (k) { all[k] = ev.data[k]; });
    var out = [];
    Object.keys(all).forEach(function (k) { var M = all[k] && all[k].my && all[k].my[pk]; if (!M) return; Object.keys(M).forEach(function (rid) { if (M[rid] && M[rid].nm) out.push(mrRow(rid, M[rid])); }); });
    out.sort(function (a, b) { return a[4] < b[4] ? -1 : 1; });
    mrMemo = { pk: pk, v: mrVer, at: Date.now(), rows: out };
    return out;
  }
  function isRace(r) { return r && r[3] === 'race'; }
  /* position per lap (top = 1st) */
  function mrPosSvg(lp, W, H) {
    if (!lp || lp.length < 2) return '';
    var mx = Math.max.apply(null, lp.concat([2])), L = 40, R = 10, T = 12, B = 22, X = function (i) { return L + i / (lp.length - 1) * (W - L - R); }, Y = function (p) { return T + (p - 1) / (mx - 1) * (H - T - B); }, g = '';
    for (var p = 1; p <= mx; p++) g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(p).toFixed(1) + '" y2="' + Y(p).toFixed(1) + '" stroke="#232b40"/><text x="' + (L - 6) + '" y="' + (Y(p) + 4).toFixed(1) + '" fill="#b8c0d0" font-size="12" text-anchor="end">' + p + '등</text>';
    var step = Math.max(1, Math.ceil(lp.length / 8)); for (var i = 0; i < lp.length; i += step) g += '<text x="' + X(i).toFixed(1) + '" y="' + (H - 5) + '" fill="#b8c0d0" font-size="12" text-anchor="middle">' + (i + 1) + '</text>';
    g += '<path d="' + lp.map(function (q, i) { return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(q).toFixed(1); }).join(' ') + '" fill="none" stroke="#ff7a1a" stroke-width="2.5"/>';
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%">' + g + '</svg>';
  }
  /* the 🏁 내 레이스 card (대회 결과 · Pit 결과 › 자세히) */
  function myRacesH(evId, o, cls, clsAll, me, pit, again, stg) {
    if (!me) return '';
    var pk = pKey(me), allMode = !!cfg.mrAll, clss = allMode ? clsAll : [cls], busy = mrLoad(evId, o, clss, me, again);
    var M = (o.my || {})[pk] || {}, list = [];
    clss.forEach(function (c) { mrRacesOf(o, c).forEach(function (r) { if (stg && stgOf(r.sec) !== stg) return; var d = M[r.id]; if (d && d.nm) list.push(mrRow(r.id, d)); }); });
    list.reverse().sort(function (a, b) { return a[4] < b[4] ? -1 : a[4] > b[4] ? 1 : 0; });   /* LiveRC lists the latest race first: same time → keep that order reversed */
    var tg = clsAll.length > 1 ? '<span class="vl-sg vl-mrt"><button data-mrall="0" class="' + (allMode ? '' : 'on') + '">이 종목</button><button data-mrall="1" class="' + (allMode ? 'on' : '') + '">모든 종목 시간순</button></span>' : '';
    var head = '<h5>🏁 내 레이스' + (allMode ? '' : ' · ' + esc(cls)) + '<small>' + (list.length ? list.length + '레이스 · ' : '') + '줄을 누르면 랩 · 그래프 · 타이어</small></h5>' + tg;
    if (!list.length && stg) return '';
    if (!list.length) return '<div class="vl-lxc vl-mr">' + head + '<div class="vl-pnone">' + (busy || Object.keys(ev.loading).some(function (k) { return k.charAt(0) === 'm'; }) ? '레이스 기록을 읽는 중…' : '이 종목에서 찾은 레이스가 없어요') + '</div></div>';
    /* tire timeline: practice of this person (if loaded) + every race we know */
    var prs = (prac.rows || []).filter(function (r) { return pKey(r[1]) === pk; }), rr = mrRows(me), TL = tAll(prs.concat(rr)), C = lapCols();
    tUseC = {}; prs.concat(rr).forEach(function (r) { var x = TL[r[0]]; if (x && x.t) tUseC[x.t] = (tUseC[x.t] || 0) + 1; });
    var bestAll = Math.min.apply(null, list.map(function (r) { return secs(r[7]) || 999; }));
    var rows = list.map(function (r) {
      var m = r[9], x = TL[r[0]], ls = lapStat(r[0]), on = mrOpen === r[0], f = secs(r[7]);
      var rk = '<b' + (m.pos === 1 ? ' style="color:#ffd54a"' : '') + '>' + m.pos + '등</b>' + (m.grid ? ' <span class="mut">' + (m.k === '메인' ? '그리드' : '출발') + ' ' + m.grid + '</span>' : '');
      var tag = '<span class="vl-rd ' + (m.k === '메인' ? 'mn' : 'q') + '">' + esc(m.k) + '</span>';
      var tl = '🛞 ' + tCell(x, true) + ' ' + prepChips(x, true) + (x && x.memo ? ' <span class="mut">📝 ' + esc(x.memo) + '</span>' : '');
      var hm = (allMode ? '<span class="mut">' + esc(r[2]) + '</span> ' : '');
      var l1 = pit ? '<tr class="mr1' + (on ? ' on' : '') + '" data-mrid="' + r[0] + '"><td>' + esc(r[4].slice(11, 16)) + '<br>' + tag + '</td><td>' + hm + esc(m.t) + '<br>' + rk + '</td><td class="r">' + fmtS(f) + '<br><b>' + (ls ? ls.med.toFixed(3) : '-') + '</b></td></tr><tr class="mr2' + (on ? ' on' : '') + '" data-mrid="' + r[0] + '"><td colspan="3">' + tl + '</td></tr>'
        : '<tr class="mr1' + (on ? ' on' : '') + '" data-mrid="' + r[0] + '"><td>' + esc(r[4].slice(11, 16)) + '</td><td>' + tag + ' ' + hm + esc(m.t) + '</td><td>' + rk + '</td><td class="r">' + esc((r[5] || '') + '/' + (r[6] || '')) + '</td><td class="r"' + (f > 0 && Math.abs(f - bestAll) < 0.0005 ? ' style="color:' + C.B + ';font-weight:800"' : '') + '>' + fmtS(f) + '</td><td class="r"><b>' + (ls ? ls.med.toFixed(3) : '-') + '</b></td><td class="r">' + (ls ? ls.f5.toFixed(3) : '-') + '</td><td class="r">' + (pc.t3[r[0]] ? fmtS(secs(pc.t3[r[0]])) : '-') + '</td><td class="r">' + (on ? '▾' : '▸') + '</td></tr><tr class="mr2' + (on ? ' on' : '') + '" data-mrid="' + r[0] + '"><td colspan="9">' + tl + '</td></tr>';
      if (on) {
        var d = M[m.rid], lst = d.laps.map(function (v, i) { return { n: i + 1, v: v, p: d.lp[i] }; }); lst.best = secs(r[7]);
        var info = esc(r[2]) + ' · ' + esc(m.t) + ' · ' + esc((r[5] || '') + '/' + (r[6] || '')) + ' · ' + m.pos + '등' + (m.grid ? '(' + (m.k === '메인' ? '그리드' : '출발') + ' ' + m.grid + ')' : '') + ' · 베스트 ' + fmtS(f) + (ls ? ' · 가운데값 ' + ls.med.toFixed(3) : '') + (pc.t3[r[0]] ? ' · Top 3 ' + fmtS(secs(pc.t3[r[0]])) : '');
        var gr = lst.length > 1 ? '<h6>⏱ 랩타임 · 베스트 차 <small>위 = 빠름</small></h6>' + lapGapSvg(lst, [], pit ? 340 : 520, 180) + '<h6>🏁 랩마다 순위 <small>위 = 1등</small></h6>' + mrPosSvg(d.lp, pit ? 340 : 520, 130) : '';
        var det = '<div class="vl-mrd"><div class="dh"><span>' + info + '</span><a href="/results/?p=view_race_result&id=' + esc(m.rid) + '" target="_blank" rel="noopener">LiveRC ↗</a></div>' + tireBlock(r, x) +
          (lst.length ? '<div class="vl-mrg"><div class="g">' + gr + '</div><div class="vl-lts">' + lapTbl(lst, true, false) + '</div></div>' : '<div class="vl-pnone">랩 기록이 없어요</div>') + '</div>';
        l1 += '<tr class="mrx"><td colspan="' + (pit ? 3 : 9) + '">' + det + '</td></tr>';
      }
      return l1;
    }).join('');
    return '<div class="vl-lxc vl-mr">' + head + '<div class="px-sw"><table class="vl-lt vl-mrt2">' + (pit ? '' : '<thead><tr><th>시각</th><th>라운드 · 히트</th><th>결과</th><th class="r">랩/시간</th><th class="r">베스트</th><th class="r">가운데값</th><th class="r">빠른 5랩</th><th class="r">Top 3</th><th></th></tr></thead>') + '<tbody>' + rows + '</tbody></table></div>' + (busy ? '<div class="mut" style="padding:6px 2px">더 읽는 중…</div>' : '') + '</div>';
  }
  function mrClick(e, rer) {
    var q = function (s) { return e.target.closest && e.target.closest(s); }, el;
    if ((el = q('[data-mrall]'))) { cfg.mrAll = el.getAttribute('data-mrall') === '1'; save(); rer(); return true; }
    var hadF = !!tForm;
    if (tClick(e, function () { rer(); })) { if (!hadF && tForm) setTab(lxTire() ? 'tire' : 'prac'); return true; }
    if (q('.vl-mrd')) return true;
    if ((el = q('[data-mrid]'))) { var id = el.getAttribute('data-mrid'); mrOpen = mrOpen === id ? '' : id; tPick = ''; rer(); return true; }
    return false;
  }
  /* ---------- 🛞 tires: kept in cfg (synced), matched to practice sessions ----------
     cfg.tires    [{id, mk, nm, no, cp, wh, ins, ax, col, grip, gripMin, warm, warmT, note, from, ret}]
     cfg.tireOf   {owner: {key: {t, at}}}   explicit tire from session time `at` on (key = session id, or 'n…' = "from the next session")
     cfg.tirePrep {owner: {sid: {g, gn, gm, w, wt, memo}}}   💧 grip = this session only · 🔥 warmer carries on
     owner = person key + '|' + car (lower case) */
  var TCOL = ['#ffb070', '#4fc3f7', '#3ddc84', '#9b8cff', '#ff6b9a', '#ffd54a', '#2ee6d6', '#c0c6d4'];
  var tUndo = null, tUndoT = 0, tForm = null, tPick = '', tNx = '';
  function tires() { if (!Array.isArray(cfg.tires)) cfg.tires = []; return cfg.tires; }
  function tireById(id) { return tires().filter(function (t) { return t.id === id; })[0] || null; }
  function tShort(t) { return t ? (t.nm || t.mk || '타이어') + ' #' + (t.no || 1) : '-'; }
  function tFull(t) { return t ? [t.mk, t.nm, t.cp].filter(Boolean).join(' ') + ' #' + (t.no || 1) : '-'; }
  function tOwner(rowName) { var x = splitName(rowName); return pKey(x.p) + '|' + (x.c || '').toLowerCase(); }
  function tChip(t, txt, inh) { var c = t && t.col || '#c0c6d4'; return '<span class="vl-tc' + (inh ? ' inh' : '') + '" style="--c:' + c + '">' + (inh ? '' : '<i></i>') + esc(txt) + '</span>'; }
  function tSnap() { tUndo = JSON.stringify({ a: cfg.tires || [], b: cfg.tireOf || {}, c: cfg.tirePrep || {} }); tUndoT = Date.now(); }
  function tSave() { save(); }
  /* ✕ delete a tire saved by mistake: gone from the list; sessions registered with it drop back to the tire before (↶ undo 5 s) */
  var tDelAsk = '';
  function tUsedN(id) { var n = 0; Object.keys(cfg.tireOf || {}).forEach(function (ow) { var m = cfg.tireOf[ow]; Object.keys(m).forEach(function (k) { if (m[k] && m[k].t === id) n++; }); }); return n; }
  function tUsedL(id) { var L = []; Object.keys(cfg.tireOf || {}).forEach(function (ow) { var m = cfg.tireOf[ow]; Object.keys(m).forEach(function (k) { if (m[k] && m[k].t === id) L.push(m[k].at || ''); }); }); return L.sort(); }
  function tDelete(id) {
    if (!id) return; tSnap();
    cfg.tires = tires().filter(function (t) { return t.id !== id; });
    Object.keys(cfg.tireOf || {}).forEach(function (ow) { var m = cfg.tireOf[ow]; Object.keys(m).forEach(function (k) { if (m[k] && m[k].t === id) delete m[k]; }); });
    if (cfg.tireSel === id) cfg.tireSel = ''; if (tForm && tForm.id === id) tForm = null; tSave();
  }
  function tDelAskH(pit) {
    var t = tDelAsk ? tireById(tDelAsk) : null; if (!t) return '';
    var L = tUsedL(t.id), sh = L.slice(0, 3).map(function (a) { return a.slice(5, 16).replace('-', '/'); }).join(' · ') + (L.length > 3 ? ' …' : '');
    return '<div class="vl-tdelask"><h4>✕ ' + esc(tFull(t)) + ' 삭제할까요?</h4><div>타이어와 정보가 <b>완전히 지워져요</b> (폐기는 목록에 남고 기록도 그대로).</div><div class="mut">이 타이어를 등록한 세션 <b>' + L.length + '개</b>' + (sh ? ' (' + esc(sh) + ')' : '') + '는 등록이 빠지고 <b>앞에 쓰던 타이어로 이어져요</b>. 번호 #' + esc(t.no || 1) + '는 다시 쓸 수 있어요.</div>' +
      '<div class="bt"><button class="tbtn r" data-tdelok="1">✕ 삭제</button><button class="tbtn o" data-tdelret="1">🗑 폐기로 (기록 남김)</button><button class="tbtn" data-tdelno="1">취소</button></div></div>';
  }
  /* the tire / prep timeline of one owner over the sessions we have (oldest → newest) */
  function tireTL(owner, rs) {
    var ex = (cfg.tireOf || {})[owner] || {}, pr = (cfg.tirePrep || {})[owner] || {};
    var E = Object.keys(ex).map(function (k) { return { k: k, t: ex[k].t, at: ex[k].at || '', o: ex[k] }; }).sort(function (a, b) { return a.at < b.at ? -1 : a.at > b.at ? 1 : 0; });
    var nmU = {};
    /* v3.2.68: every "from the next session" setting (the current one + older ones already used) — each lands on the first session after it was set */
    var NX = Object.keys(pr).filter(function (k) { return (k === 'next' || k.slice(0, 2) === 'n:') && pr[k] && pr[k].at; }).map(function (k) { return pr[k]; }).sort(function (a, b) { return a.at < b.at ? -1 : a.at > b.at ? 1 : 0; }), nxU = [];
    var cL = {}, cT = {};
    if (!cfg.tireSessFrom) { cfg.tireSessFrom = tNowS(); try { save(); } catch (e) {} }
    var out = {}, cnt = {}, w = null, wt = '', prevT = '', prevW = null, last = {};
    rs.slice().sort(function (a, b) { return a[4] < b[4] ? -1 : 1; }).forEach(function (r) {
      var at = r[4], cur = null, nmo = null; E.forEach(function (e) { if (e.at <= at && e.t !== '~') cur = e; });
      E.forEach(function (e) { if (e.t === '~' && (e.k === r[0] || (e.k.slice(0, 2) === 'n:' && !nmU[e.k] && e.at <= at && (!cur || e.at >= cur.at)))) nmo = e; });
      if (nmo) { if (nmo.k.slice(0, 2) === 'n:') nmU[nmo.k] = 1; }
      var tid = nmo ? '' : cur ? cur.t : '', exp = !nmo && !!(cur && (cur.k === r[0] || (cur.k.slice(0, 2) === 'n:' && !last[cur.k])));
      if (!nmo && cur && cur.k.slice(0, 2) === 'n:') last[cur.k] = 1;
      var t = tireById(tid), k = 0;
      if (tid) { cnt[tid] = (cnt[tid] || 0) + 1; k = cnt[tid]; cL[tid] = (cL[tid] || 0) + (+r[5] || 0); cT[tid] = (cT[tid] || 0) + (secs(r[6]) || 0); }
      var p = pr[r[0]];
      if (!p) { var pend = NX.filter(function (x) { return nxU.indexOf(x) < 0 && x.at <= at; }); if (pend.length) { p = {}; pend.forEach(function (x) { nxU.push(x); x.sid = r[0]; Object.keys(x).forEach(function (k) { if (k !== 'at' && k !== 'sid') p[k] = x[k]; }); }); } }
      p = p || {};
      /* v3.2.72: from cfg.tireSessFrom on, 💧 · 🔥 are only what was set for that session (else none) — earlier sessions keep the old rule (🔥 carried on, the tire's defaults) */
      var oldR = !cfg.tireSessFrom || at < cfg.tireSessFrom, hasW = p.w !== undefined && p.w !== null && p.w !== '';
      if (!oldR) { w = hasW ? +p.w : null; wt = hasW ? p.wt || '' : ''; }
      else if (hasW) { w = +p.w; wt = p.wt || ''; }
      else if (exp && t && t.warm !== undefined && t.warm !== '') { w = +t.warm || 0; wt = t.warmT || ''; }
      var g = p.g !== undefined ? +p.g : (oldR && exp && k === 1 && t && t.grip ? 1 : 0), gn = p.gn || (t && t.grip) || '', gm = p.gm !== undefined ? p.gm : (t && t.gripMin) || '';
      out[r[0]] = { nmo: nmo ? { k: nmo.k, mk: nmo.o.mk || '', nm: nmo.o.nm || '', cp: nmo.o.cp || '' } : null, t: tid, k: k, cl: tid ? cL[tid] : 0, ct: tid ? cT[tid] : 0, exp: exp, again: exp && k > 1, inh: !!tid && !exp, g: g, gn: g ? gn : '', gm: g ? gm : '', w: w, wt: wt, chW: prevW !== null && w !== prevW, memo: p.memo || '', prev: prevT };
      if (tid && tid !== prevT) out[r[0]].sw = 1;
      if (nmo) out[r[0]].prev = prevT;
      prevT = tid || prevT; prevW = w;
    });
    return out;
  }
  function tModel(x) { if (!x) return null; if (x.nmo) return x.nmo.nm ? { mk: x.nmo.mk, nm: x.nmo.nm, cp: x.nmo.cp, n: 1 } : null; var t = x.t ? tireById(x.t) : null; return t ? { mk: t.mk || '', nm: t.nm || '', cp: t.cp || '' } : null; }
  function tNmTxt(o) { return [o.mk, o.nm, o.cp].filter(Boolean).join(' '); }
  function tNmSet(owner, key, f, v) { tSnap(); var m = ((cfg.tireOf || {})[owner] || {})[key]; if (!m) return; m[f] = String(v || '').trim();
    if (f === 'nm') { var mks = {}; tires().forEach(function (t) { if (nmKey(t.nm) === nmKey(m.nm) && t.mk) mks[nmKey(t.mk)] = t.mk; }); var ks = Object.keys(mks); if (ks.length === 1) m.mk = mks[ks[0]]; else if (!ks.length) { } else if (ks.indexOf(nmKey(m.mk)) < 0) m.mk = ''; m.nm = tCanon('nm', m.nm, m.mk || undefined) || m.nm; }
    tSave(); }
  /* the name · compound fields of a "📝 이름만 기록" entry */
  function tNmFields(owner, key, o) {
    var nm = o.nm || '', mks = {}; tires().forEach(function (t) { if (nm && nmKey(t.nm) === nmKey(nm) && t.mk) mks[nmKey(t.mk)] = t.mk; });
    var mkL = Object.keys(mks).map(function (k) { return mks[k]; }), cps = nm ? tVals('cp', o.mk || undefined).filter(function (c) { return tires().some(function (t) { return nmKey(t.nm) === nmKey(nm) && nmKey(t.cp) === nmKey(c); }); }) : [];
    var names = tVals('nm');
    var h = '<div class="vl-tnm" data-tow="' + esc(owner) + '" data-tnk="' + esc(key) + '"><div class="tb2"><label class="vl-fi"><i>타이어 이름</i><input data-tnf="nm" value="' + esc(nm) + '" style="width:6em"></label><label class="vl-fi"><i>컴파운드</i><input data-tnf="cp" value="' + esc(o.cp || '') + '" style="width:4em"></label></div>';
    if (!nm && names.length) h += '<div class="tch"><span class="mut">내가 등록한 이름</span>' + names.slice(0, 10).map(function (v) { return '<button data-tnv="nm" data-v="' + esc(v) + '">' + esc(v) + '</button>'; }).join('') + '</div>';
    if (nm) h += mkL.length === 1 ? '<div class="mut">메이커 <b style="color:#fff">' + esc(mkL[0]) + '</b> · 자동 (내 타이어 "' + esc(nm) + '"와 같은 이름)</div>'
      : mkL.length > 1 ? '<div class="tch"><span class="mut">메이커 고르기</span>' + mkL.map(function (v) { return '<button data-tnv="mk" data-v="' + esc(v) + '" class="' + (nmKey(v) === nmKey(o.mk) ? 'on' : '') + '">' + esc(v) + '</button>'; }).join('') + '</div>'
      : '<div class="tb2"><label class="vl-fi"><i>메이커</i><input data-tnf="mk" value="' + esc(o.mk || '') + '" style="width:7em"></label><span class="mut">내 타이어에 없는 이름</span></div>';
    if (cps.length) h += '<div class="tch"><span class="mut">' + esc(nm) + '에 쓴 컴파운드</span>' + cps.map(function (v) { return '<button data-tnv="cp" data-v="' + esc(v) + '" class="' + (nmKey(v) === nmKey(o.cp) ? 'on' : '') + '">' + esc(v) + '</button>'; }).join('') + '</div>';
    return h + '</div>';
  }
  function tAll(rows) {   /* sid → timeline info, for every owner in these rows */
    var ps = {}; rows.forEach(function (r) { ps[pKey(r[1])] = 1; });
    var all = rows; try { Object.keys(ps).forEach(function (pk) { all = tMerge(all, tRecRows(pk)); }); } catch (e) {}   /* saved sessions too: counts don't depend on what is loaded */
    var by = {}, o = {}; all.forEach(function (r) { var ow = tOwner(r[1]); (by[ow] = by[ow] || []).push(r); });
    Object.keys(by).forEach(function (ow) { var tl = tireTL(ow, by[ow]); Object.keys(tl).forEach(function (s) { tl[s].ow = ow; o[s] = tl[s]; }); });
    /* one tire = one count: uses · laps · time over all cars of the driver (which tire a car runs stays per car) */
    var at = {}, pp = {}; all.forEach(function (r) { at[r[0]] = r[4]; });
    Object.keys(o).forEach(function (sid) { var p = o[sid].ow.split('|')[0]; (pp[p] = pp[p] || []).push(sid); });
    Object.keys(pp).forEach(function (p) {
      var c = {}, L = {}, T = {}, rw = {}; all.forEach(function (r) { rw[r[0]] = r; });
      pp[p].sort(function (a, b) { return at[a] < at[b] ? -1 : at[a] > at[b] ? 1 : 0; }).forEach(function (sid) {
        var x = o[sid], t = x.t, r = rw[sid]; if (!t) return;
        c[t] = (c[t] || 0) + 1; L[t] = (L[t] || 0) + (+r[5] || 0); T[t] = (T[t] || 0) + (secs(r[6]) || 0);
        x.k = c[t]; x.cl = L[t]; x.ct = T[t]; x.again = x.exp && x.k > 1;
      });
    });
    try { tRecSave(all, o); } catch (e) {}
    return o;
  }
  /* 💾 every session run on a tire is kept with its laps (cfg.tireSess, synced) — the 🛞 tab works without loading practice or results */
  var tRecT = 0;
  function tRecSave(rows, TL) {
    var ch = 0; cfg.tireSess = cfg.tireSess || {};
    rows.forEach(function (r) {
      var x = TL[r[0]], lp = pc.laps[r[0]]; if (!x || !(x.t || x.nmo) || !lp || !lp.length) return;
      var m = cfg.tireSess[x.ow] = cfg.tireSess[x.ow] || {}, old = m[r[0]], lps = lp.map(function (v) { return Math.round(v * 1000) / 1000; }).join(',');
      if (old && old.lp === lps && old.f === r[7]) return;
      m[r[0]] = { at: r[4], nm: r[1], cls: r[2], ty: r[3], l: r[5], tm: r[6], f: r[7], a: r[8], lp: lps, t3: pc.t3[r[0]] || '', m: isRace(r) ? r[9] : 0 }; ch = 1;
    });
    if (ch) { clearTimeout(tRecT); tRecT = setTimeout(function () { try { save(); } catch (e) {} }, 1500); }
  }
  function tRecRows(pk) {
    var out = []; Object.keys(cfg.tireSess || {}).forEach(function (ow) {
      if (pk && ow.split('|')[0] !== pk) return;
      var m = cfg.tireSess[ow]; Object.keys(m).forEach(function (sid) {
        var d = m[sid]; if (pc.laps[sid] === undefined && d.lp) pc.laps[sid] = d.lp.split(',').map(Number);
        if (pc.t3[sid] === undefined && d.t3) pc.t3[sid] = d.t3;
        out.push([sid, d.nm, d.cls || '', d.ty || '', d.at, d.l, d.tm, d.f, d.a, d.m || undefined]);
      });
    });
    return out;
  }
  function lxTire() { return root.classList.contains('vl-lx') && !root.classList.contains('vl-pit'); }
  /* fresh rows win over saved ones (same session id) */
  function tMerge(a, b) { var seen = {}, out = []; a.concat(b).forEach(function (r) { if (!seen[r[0]]) { seen[r[0]] = 1; out.push(r); } }); return out; }
  var tFetchAt = 0;
  function renderTireMain() {
    var box = $('vl_tire'); if (!box) return;
    var name = myName();
    if (!name) { box.innerHTML = '<div class="vl-ttop2"><b class="h">🛞 타이어</b><button class="pc" data-dpk="1">🏎 선수 고르기 ▾</button></div><div class="vl-pnone">선수를 고르면 그 선수의 타이어와 주행 기록이 보여요.</div>'; return; }
    var pk = pKey(name), fresh = (prac.rows || []).filter(function (r) { return pKey(r[1]) === pk && pc.laps[r[0]]; }).concat(mrRows(name).filter(function (r) { return pKey(r[1]) === pk; }));
    var all = tMerge(fresh, tRecRows(pk)), cars = {}, carN = {};
    all.forEach(function (r) { var c = splitName(r[1]).c, k = c.toLowerCase(); if (!c) return; cars[k] = cars[k] || c; carN[k] = (carN[k] || 0) + 1; });
    var CAR = cars[cfg.car] ? cfg.car : '', per = cfg.tirePer || 'all', lim = per === 'all' ? '' : addDays(todayS(), -(+per));
    var visF = function (r) { return (!CAR || splitName(r[1]).c.toLowerCase() === CAR) && (!lim || r[4].slice(0, 10) >= lim); };
    var rows = all.filter(visF);
    var saved = tRecRows(pk).filter(function (r) { return !CAR || splitName(r[1]).c.toLowerCase() === CAR; }), nR = saved.filter(isRace).length, last = saved.map(function (r) { return r[4]; }).sort().pop() || '';
    var busy = prac.busy || prac.aBusy || (tFetchAt && Date.now() - tFetchAt < 4000);
    var h = '<div class="vl-ttop2"><b class="h">🛞 타이어</b><span class="k">선수</span><button class="pc" data-dpk="1">🏎 ' + esc(name) + ' ▾</button>' +
      (Object.keys(cars).length ? '<span class="k">차</span>' + Object.keys(cars).map(function (k) { return '<button class="px-car' + (CAR === k ? ' on' : '') + '" data-tcar="' + esc(k) + '" data-pcd="' + esc(cars[k]) + '">' + esc(cars[k]) + ' <small>' + carN[k] + '</small></button>'; }).join('') : '') +
      '<span class="k">기간</span><span class="vl-sg">' + [['30', '30일'], ['90', '90일'], ['all', '전체']].map(function (x) { return '<button data-tper="' + x[0] + '" class="' + (per === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</span></div>' +
      '<div class="vl-tsave">💾 저장된 세션 기록 <b>' + saved.length + '개</b> (연습 ' + (saved.length - nR) + ' · 대회 ' + nR + ')' + (last ? ' · 마지막 <b>' + esc(last.slice(5, 16).replace('-', '/')) + '</b>' : '') + ' · ☁ 드라이브 동기화' +
      '<button class="tbtn" data-tfetch="1"' + (busy ? ' disabled' : '') + '>' + (busy ? '⏳ 가져오는 중…' : '🔄 새 세션 가져오기') + '</button></div>';
    if (!rows.length) { box.innerHTML = h + '<div class="vl-pnone">아직 타이어를 등록한 세션이 없어요. 연습 기록에서 세션에 타이어를 고르거나 🔄 새 세션 가져오기를 눌러 주세요.</div>'; return; }
    all.sort(function (a, b) { return a[4] < b[4] ? -1 : 1; });
    box.innerHTML = h + renderTireTab(name, all, false, CAR || lim ? visF : null) + tUndoH(); oneFit(box);
  }

  function tSet(owner, key, at, tid) { tSnap(); cfg.tireOf = cfg.tireOf || {}; var m = cfg.tireOf[owner] = cfg.tireOf[owner] || {}; if (tid) { var old = m[key]; m[key] = { t: tid, at: at }; if (tid === '~' && old && old.t === '~') { m[key].mk = old.mk; m[key].nm = old.nm; m[key].cp = old.cp; } } else delete m[key]; tSave(); }
  function tPrep(owner, sid, k, v) { tSnap(); cfg.tirePrep = cfg.tirePrep || {}; var m = cfg.tirePrep[owner] = cfg.tirePrep[owner] || {};
    if (!m[sid]) { var c = {}; if (sid !== 'next') Object.keys(m).filter(function (q) { return (q === 'next' || q.slice(0, 2) === 'n:') && m[q] && m[q].sid === sid; }).sort(function (a, b) { return m[a].at < m[b].at ? -1 : 1; }).forEach(function (q) { Object.keys(m[q]).forEach(function (f) { if (f !== 'at' && f !== 'sid') c[f] = m[q][f]; }); }); m[sid] = c; }
    var p = m[sid]; delete p.sid; p[k] = v; tSave(); }
  function wTxt(w, wt) { return w === null || w === undefined ? '' : +w > 0 ? '🔥 ' + w + '분' + (wt ? ' · ' + wt + '℃' : '') : '🔥 없음'; }
  function prepChips(x, short) {
    if (!x) return '';
    var g = '<span class="vl-pp ' + (x.g ? 'on' : 'off') + '" data-tgt="1" title="눌러서 바름 / 안 바름">💧 ' + (x.g ? (short ? '바름' : esc(x.gn || '바름')) : '안 바름') + '</span>';
    var w = x.w === null || x.w === undefined ? '' : '<span class="vl-pp' + (x.chW ? ' ch' : '') + '">' + (short ? (+x.w > 0 ? '🔥 ' + x.w : '🔥 없음') : esc(wTxt(x.w, x.wt))) + '</span>';
    return g + w;
  }
  function prepParts(x, short) { var h = prepChips(x, short), c = h.indexOf('</span>') + 7; return c > 6 ? [h.slice(0, c), h.slice(c)] : ['', '']; }
  /* PC: a table shown one line per session (tire cells left) falls back to two lines when it doesn't fit */
  function oneFit(box) { try { [].forEach.call(box.querySelectorAll('table.vl-one'), function (t) { t.classList.remove('vl-two'); var w = t.closest('.px-sw') || t.parentNode; if (t.scrollWidth > w.clientWidth + 1) t.classList.add('vl-two'); }); } catch (e) {} }
  function tCell(x, short) {
    if (x && x.nmo) return '<span class="vl-tc nmo">📝 ' + esc(tNmTxt(x.nmo) || '이름만 기록') + '</span>';
    if (!x || !x.t) return '<span class="vl-tc add">＋ 타이어</span>';
    var t = tireById(x.t);
    if (short === 'c') {   /* narrow table cell: name + number · use */
      var cn = (t ? (t.nm || t.mk ? (t.nm || t.mk) + ' ' : '') + '#' + (t.no || 1) : '#?') + '·' + x.k;
      return tChip(t, (x.inh ? '↓' : '') + cn, x.inh) + (x.again && !x.inh ? ' <small class="vl-tag">↩</small>' : '');
    }
    var nm = t ? tFull(t) : '#?';   /* maker · name · compound #no */
    var cl = x.cl ? ' · ' + x.cl + '랩' : '';
    return x.inh ? tChip(t, '↓ ' + nm + ' · ' + x.k + '회' + cl, true) : tChip(t, nm + ' · ' + x.k + '회' + cl) + (x.again ? ' <small class="vl-tag">↩' + (short ? '' : ' 다시') + '</small>' : '');
  }
  /* sessions of a tire across everything loaded (all cars of the person) */
  function tSessOf(tid, rows, TL) { return rows.filter(function (r) { return TL[r[0]] && TL[r[0]].t === tid; }).sort(function (a, b) { return a[4] < b[4] ? -1 : 1; }); }
  /* the session block: tire · 💧 · 🔥 · 📝 (PC: right panel, Pit: under the session) */
  function tireBlock(r, x, recId) {
    var ow = tOwner(r[1]), t = x && x.t ? tireById(x.t) : null, act = tires().filter(function (q) { return !q.ret; });
    var prev = x && x.prev && x.prev !== x.t ? tireById(x.prev) : null;
    var h = '<div class="vl-tblk" data-tow="' + esc(ow) + '" data-tsid="' + esc(r[0]) + '" data-tat="' + esc(r[4]) + '" data-tdt="' + esc(t ? t.id : '') + '">';
    h += '<div class="tb1">' + (x && (x.t || x.nmo) ? tCell(x) : '<span class="mut">타이어 없음</span>') + '<button class="tbtn" data-tpick="1">🛞 바꾸기</button></div>';
    if (x && x.nmo) h += tNmFields(ow, x.nmo.k, x.nmo);
    if (tPick === r[0]) {
      h += '<div class="tpk">' + (prev ? '<button data-tset="' + esc(prev.id) + '">' + tChip(prev, '⇄ 바로 전 ' + tShort(prev)) + '</button>' : '') +
        act.filter(function (q) { return q !== prev; }).map(function (q) { return '<button data-tset="' + esc(q.id) + '" class="' + (x && x.t === q.id ? 'on' : '') + '">' + tChip(q, tShort(q)) + '<small>' + (q.id === recId ? '💡 추천 · ' : '') + tUseN(q.id) + '</small></button>'; }).join('') +
        '<button data-tset="~" class="nmo' + (x && x.nmo ? ' on' : '') + '"><span class="vl-tc nmo">📝 이름만 기록</span><small>번호 없이 패턴 · 컴파운드만</small></button>' +
        (x && (x.exp || x.nmo) ? '<button data-tset="">↓ 등록 지우기 (앞 세션 타이어로)</button>' : '') + '<button data-tnew="1" class="o">＋ 새 타이어</button></div>';
    }
    var wv = x ? x.w : null;
    h += '<div class="tb2"><span>💧</span><div class="vl-sg"><button data-tg="0" class="' + (x && !x.g ? 'on' : '') + '">안 바름</button><button data-tg="1" class="' + (x && x.g ? 'on' : '') + '">바름</button></div>' + (x && x.g ? '<label class="vl-fi"><i>그립제</i><input data-tgn="1" value="' + esc(x.gn || '') + '" style="width:6em"></label><label class="vl-fi"><input data-tgm="1" inputmode="decimal" value="' + esc(x.gm || '') + '" style="width:2.6em"><i>분 전</i></label>' : '') + '</div>';
    h += '<div class="tb2"><span>🔥</span><div class="vl-sg">' + [0, 10, 15, 20, 30].map(function (m) { return '<button data-tw="' + m + '" class="' + (wv === m ? 'on' : '') + '">' + (m ? m + '분' : '없음') + '</button>'; }).join('') + '</div><label class="vl-fi"><i>워머</i><input data-twm="1" inputmode="decimal" style="width:2.6em" value="' + (wv !== null && wv !== undefined ? wv : '') + '"><i>분</i></label><label class="vl-fi"><i>온도</i><input data-twt="1" inputmode="decimal" style="width:2.6em" value="' + esc(x && x.wt || '') + '"><i>℃</i></label></div>';
    h += '<div class="tb2"><span>📝</span><label class="vl-fi" style="flex:1"><i>메모</i><input data-tmemo="1" style="flex:1;min-width:0" placeholder="예: 먼지 많음" value="' + esc(x && x.memo || '') + '"></label></div>';
    h += tDefBtn(t, 'data-tdef') + '<div class="tb3">바꾸면 바로 저장 · 💧 · 🔥 이 세션만(안 고르면 안 함) · 타이어는 다음 세션도 이어짐</div></div>';
    return h;
  }
  var tUseC = {};
  function tUseN(id) { var n = tUseC[id]; return n ? n + '세션' : '새 것'; }
  /* laps of a session without crash / pit laps hurting: middle lap (가운데값), the 5 fastest, slow laps = best + 2 s or more */
  function lapStat(id) {
    var l = pc.laps[id]; if (l === undefined) return undefined;
    var g = (l || []).filter(function (v) { return v > 0; }).sort(function (a, b) { return a - b; }), n = g.length; if (!n) return null;
    var f5 = g.slice(0, 5);
    return { med: n % 2 ? g[(n - 1) / 2] : (g[n / 2 - 1] + g[n / 2]) / 2, f5: f5.reduce(function (s, v) { return s + v; }, 0) / f5.length, slow: g.filter(function (v) { return v > g[0] + 2; }).length };
  }
  function medOf(rs) {   /* all laps of these sessions together */
    var g = []; rs.forEach(function (r) { (pc.laps[r[0]] || []).forEach(function (v) { if (v > 0) g.push(v); }); });
    g.sort(function (a, b) { return a - b; }); var n = g.length;
    return n ? (n % 2 ? g[(n - 1) / 2] : (g[n / 2 - 1] + g[n / 2]) / 2) : NaN;
  }
  function sMed(r) { var q = lapStat(r[0]); return q ? q.med : NaN; }
  function tMs(s) { var d = new Date(String(s).slice(0, 19).replace(' ', 'T')); return d.getTime(); }
  /* the other-tire session closest in time: same person + car, same day */
  function tNear(r, rows, TL) {
    var x = TL[r[0]], ow = tOwner(r[1]), day = r[4].slice(0, 10), t0 = tMs(r[4]), b = null;
    rows.forEach(function (q) { var y = TL[q[0]]; if (q === r || !y || !y.t || (x && y.t === x.t) || tOwner(q[1]) !== ow || q[4].slice(0, 10) !== day || !(sMed(q) > 0)) return; var d = Math.abs(tMs(q[4]) - t0); if (!b || d < b.d) b = { r: q, d: d, y: y }; });
    if (!b) return null;
    var m = Math.round(b.d / 60000), before = b.r[4] < r[4];
    b.gap = (m < 60 ? m + '분' : Math.round(m / 60) + '시간') + (before ? ' 전' : ' 뒤'); b.med = sMed(b.r);
    return b;
  }
  /* how much one session's 가운데값 wobbles: spread (IQR/1.349) and lap count */
  function lapSpread(id) { var g = (pc.laps[id] || []).filter(function (v) { return v > 0; }).sort(function (a, b) { return a - b; }), n = g.length; if (n < 4) return null; return { s: (g[Math.floor(n * 0.75)] - g[Math.floor(n * 0.25)]) / 1.349, n: n }; }
  /* session a vs session b (a − b; + = a slower): 가운데값 · 빠른 5랩 · how big a gap is just wobble */
  function tCmp(a, b) {
    var A = lapStat(a), B = lapStat(b); if (!A || !B || !(A.med > 0) || !(B.med > 0)) return null;
    var sa = lapSpread(a), sb = lapSpread(b), nz = sa && sb ? 1.25 * Math.sqrt(sa.s * sa.s / sa.n + sb.s * sb.s / sb.n) : 0.4;
    var d = A.med - B.med, ad = Math.abs(d), v = ad < 0.15 ? 0 : ad < nz ? 1 : 2;
    return { d: d, f: A.f5 - B.f5, nz: nz, v: v, a: A, b: B };
  }
  /* one word: ≈ 비슷함 · 조금 빠름/느림 0.22초 · 빠름/느림 0.50초 */
  function tVerd(c, noNum) {
    if (!c) return '';
    if (!c.v) return '<b class="vl-vd0">≈ 비슷함</b>';
    var sl = c.d > 0;
    return '<b class="vl-vd' + c.v + (sl ? 's' : 'f') + '">' + (c.v === 1 ? '조금 ' : '') + (sl ? '느림' : '빠름') + (noNum ? '' : ' ' + Math.abs(c.d).toFixed(2) + '초') + '</b>';
  }
  function tF5(c) { return Math.abs(c.f) < 0.05 ? '빠른 5랩 비슷' : '빠른 5랩 ' + Math.abs(c.f).toFixed(2) + '초 ' + (c.f > 0 ? '느림' : '빠름'); }
  function tNearH(r, rows, TL, me, short) {
    var b = tNear(r, rows, TL); if (!b || !(me > 0)) return '';
    var q = tireById(b.y.t), far = b.d > 2 * 3600000;
    return (short ? '⇆ ' : '') + tChip(q, tShort(q) + ' · ' + b.y.k + '회', true) + ' <span class="' + (far ? 'vl-tfar' : 'mut') + '">' + (far ? '⏱ ' : '') + b.gap + '</span> ' + tVerd(tCmp(r[0], b.r[0]));
  }
  /* the other tire's own trend at that time: its latest session up to r vs the one before (− = it got faster) */
  function tOtherTrend(r, rows, TL, tid) {
    var ow = tOwner(r[1]), day = r[4].slice(0, 10), os = rows.filter(function (q) { var y = TL[q[0]]; return y && y.t === tid && tOwner(q[1]) === ow && q[4].slice(0, 10) === day && q[4] <= r[4] && sMed(q) > 0; }).sort(function (a, b) { return a[4] < b[4] ? -1 : 1; });
    return os.length < 2 ? null : sMed(os[os.length - 1]) - sMed(os[os.length - 2]);
  }
  /* wear likely: slower than its previous use (가운데값 and 빠른 5랩 both) while the other tire did not get slower */
  function tWearLikely(r, prev, rows, TL) {
    var c = prev ? tCmp(r[0], prev[0]) : null; if (!c || c.d < 0.15 || c.f <= 0) return null;
    var nb = tNear(r, rows, TL), ot = nb ? tOtherTrend(r, rows, TL, nb.y.t) : null;
    if (ot === null || ot > 0.05) return null;
    return { c: c, q: tireById(nb.y.t), ot: ot };
  }
  /* the detail under a driven-session row (tap the row) */
  function tNearDet(r, prev, pk, rows, TL) {
    var h = '', b = tNear(r, rows, TL), c, me = TL[r[0]] ? ' → 이번 ' + TL[r[0]].k + '회 ' : ' → 이번 ';   /* v3.2.62: 이름표 + 양쪽 회차 */
    if (prev && (c = tCmp(r[0], prev[0]))) h += '<div><span class="vl-tng s">같은 타이어</span>' + pk + '회 ' + c.b.med.toFixed(3) + me + '<b>' + c.a.med.toFixed(3) + '</b> ' + tVerd(c) + ' · ' + tF5(c) + '</div>';
    if (b && (c = tCmp(r[0], b.r[0]))) h += '<div><span class="vl-tng o">다른 타이어</span><span class="vl-tnc">' + esc(tShort(tireById(b.y.t))) + '</span> ' + b.y.k + '회 ' + b.med.toFixed(3) + me + '<b>' + c.a.med.toFixed(3) + '</b> ' + tVerd(c) + ' · ' + tF5(c) + '</div>' + (b.d > 2 * 3600000 ? '<div><span class="vl-tfar">⏱ ' + Math.round(b.d / 3600000) + '시간 차이</span> <span class="mut">— 저녁일수록 트랙이 빨라져요</span></div>' : '');
    var wl = tWearLikely(r, prev, rows, TL);
    if (wl) h += '<div><b class="vl-twl">⚠ 마모 가능성 높음</b> <span class="mut">— 같은 시간 ' + esc(tShort(wl.q)) + (wl.ot < -0.05 ? '은 빨라짐' : '은 그대로') + '</span></div>';
    return h ? '<div class="vl-tnx">' + h + '<div class="mut">숫자 = 가운데값 · 한 세션끼리 ±' + (b ? Math.max(0.2, tCmp(r[0], b.r[0]) ? tCmp(r[0], b.r[0]).nz : 0.4).toFixed(1) : '0.4') + '초 안은 흔들림일 수 있어요 · 여러 세션 비교는 🧩 표</div></div>' : '';
  }
  /* wear: the tire's best session (가운데값) → its latest session */
  /* the tire axis: 회 (uses) · 누적 랩 · 누적 시간 — default 누적 랩 */
  function tAx() { return cfg.tireAx === 'n' || cfg.tireAx === 'ct' ? cfg.tireAx : 'cl'; }
  function tAxV(x) { var a = tAx(); return !x ? 0 : a === 'n' ? x.k : a === 'cl' ? x.cl : x.ct; }
  function tAxL(x) { var a = tAx(); return !x ? '' : a === 'n' ? x.k + '회' : a === 'cl' ? x.cl + '랩' : Math.round(x.ct / 60) + '분'; }
  function tWear(ss) {
    var m = ss.map(sMed), bi = -1; m.forEach(function (v, i) { if (v > 0 && (bi < 0 || v < m[bi])) bi = i; });
    var li = m.length - 1; while (li >= 0 && !(m[li] > 0)) li--;
    return bi < 0 || li < 1 ? null : { bi: bi, li: li, b: m[bi], l: m[li], d: m[li] - m[bi] };
  }
  /* 💡 recommendation from what was driven: same person, the sessions loaded, 1st–3rd use of each tire, compared by 가운데값 */
  function tRecommend(rows, TL) {
    var grp = function (keyF) { var g = {}; rows.forEach(function (r) { var x = TL[r[0]], f = sMed(r); if (!x || !x.t || !(f > 0)) return; if (tAx() === 'ct' ? x.ct - (secs(r[6]) || 0) >= 35 * 60 : tAx() === 'cl' ? x.cl - (+r[5] || 0) >= 75 : x.k > 3) return; var k = keyF(x, r); if (k === null) return; (g[k] = g[k] || []).push(f); }); return g; };
    var best = function (g, min) { var b = null; Object.keys(g).forEach(function (k) { var a = g[k]; if (a.length < min) return; var m = a.reduce(function (s, v) { return s + v; }, 0) / a.length; if (!b || m < b.m) b = { k: k, m: m, n: a.length }; }); return b; };
    var model = function (x) { var t = tireById(x.t); return t ? nmKey([t.mk, t.nm, t.cp].join('|')) : null; };
    var gM = grp(model), bM = best(gM, 3), gG = grp(function (x) { return x.g ? '1' : '0'; }), bG = best(gG, 3), gW = grp(function (x) { return x.w === null ? null : String(x.w); }), bW = best(gW, 3);
    var other = function (g, b) { var o = null; Object.keys(g).forEach(function (k) { if (k === b.k || g[k].length < 3) return; var m = g[k].reduce(function (s, v) { return s + v; }, 0) / g[k].length; if (!o || m < o) o = m; }); return o; };
    var few = function (g, b) { return Object.keys(g).filter(function (k) { return (!b || k !== b.k) && g[k].length < 3; }).length; };
    var n = rows.filter(function (r) { return TL[r[0]] && TL[r[0]].t; }).length, conf = n >= 15 ? 4 : n >= 8 ? 3 : n >= 4 ? 2 : 1;
    var mt = bM ? tires().filter(function (t) { return nmKey([t.mk, t.nm, t.cp].join('|')) === bM.k; }) : [], fresh = mt.filter(function (t) { return !t.ret; }).sort(function (a, b) { return (tUseC[a.id] || 0) - (tUseC[b.id] || 0); })[0];
    var alerts = tires().filter(function (t) { return !t.ret; }).map(function (t) {
      var ss = tSessOf(t.id, rows, TL); if (ss.length < 3) return null;
      var w = tWear(ss); if (!w || w.li === w.bi || w.d < 0.2) return null;
      var nb = tNear(ss[w.li], rows, TL), wl = tWearLikely(ss[w.li], ss[w.li - 1], rows, TL);
      return { wl: wl, t: t, d: w.d, bi: w.bi + 1, bl: tAxL(TL[ss[w.bi][0]]), nb: nb && w.l > nb.med ? { q: tireById(nb.y.t), d: w.l - nb.med } : null };
    }).filter(Boolean).sort(function (a, b) { return b.d - a.d; });
    var pg = {}; rows.forEach(function (r) { var x = TL[r[0]], md = tModel(x), f = sMed(r); if (!md || !md.nm || !(f > 0)) return; var k = nmKey(md.mk + '|' + md.nm + '|' + md.cp); (pg[k] = pg[k] || { md: md, v: [] }).v.push(f); });
    var pb = null; Object.keys(pg).forEach(function (k) { var a = pg[k].v; if (a.length < 3) return; var m = a.reduce(function (s2, v) { return s2 + v; }, 0) / a.length; if (!pb || m < pb.m) pb = { md: pg[k].md, m: m, n: a.length }; });
    return { pb: pb, n: n, conf: conf, m: bM, mt: fresh || mt[0] || null, mo: bM ? other(gM, bM) : null, mf: few(gM, bM), g: bG, go: bG ? other(gG, bG) : null, w: bW, wo: bW ? other(gW, bW) : null, alerts: alerts };
  }
  function tRecCard(R, pit) {
    var dots = '●●●●'.slice(0, R.conf) + '○○○○'.slice(0, 4 - R.conf), box = function (lab, val, sub, al) { return '<div' + (al ? ' class="al"' : '') + '><small>' + lab + '</small><b>' + val + '</b>' + (sub && (!pit || al) ? '<em>' + sub + '</em>' : '') + '</div>'; };
    if (!R.m && !R.g && !R.w && !R.alerts.length) return '<div class="vl-trec"><h5>💡 추천<small>' + R.n + '세션 · 자료 부족</small></h5><div class="tw">타이어 · 그립제 · 워머를 세션에 등록하면 조합마다 3세션 이상 모일 때 추천이 나와요.</div></div>';
    var al = R.alerts[0];
    return '<div class="vl-trec"><h5>💡 다음 연습 추천<small>이 기간 세션 ' + R.n + '개 · 믿을 만함 ' + dots + ' · 비교 = 가운데값</small></h5><div class="tg">' +
      box('타이어', R.m ? esc(R.mt ? [R.mt.mk, R.mt.nm, R.mt.cp].filter(Boolean).join(' ') : R.m.k) : '자료 부족', R.m ? (tAx() === 'ct' ? '처음 0~35분' : tAx() === 'cl' ? '처음 0~75랩' : '1~3회') + ' 가운데값 평균 ' + R.m.m.toFixed(2) + (R.mo ? ' · 다음보다 ' + (R.mo - R.m.m).toFixed(2) + '초 빠름' : R.mf ? ' · 다른 타이어는 자료 부족' : '') : '') +
      box('패턴 · 컴파운드 <small>(마모 상관없이)</small>', R.pb ? esc(tNmTxt(R.pb.md)) : '자료 부족', R.pb ? '가운데값 평균 ' + R.pb.m.toFixed(2) + ' · ' + R.pb.n + '세션' : '') +
      box('그립제', R.g ? (R.g.k === '1' ? '바름' : '안 바름') : '자료 부족', R.g && R.go ? (R.go - R.g.m).toFixed(2) + '초 빠름' : '') +
      box('워머', R.w ? (+R.w.k > 0 ? R.w.k + '분' : '없음') : '자료 부족', R.w && R.wo ? (R.wo - R.w.m).toFixed(2) + '초 빠름' : '') +
      (al ? box('교체 알림', '<span style="color:#ffd54a">' + esc(tShort(al.t)) + '</span>' + (al.wl ? ' <span class="vl-twl">⚠ 마모 가능성' + (pit ? '' : ' 높음') + '</span>' : ''), '<span style="color:#ff6b6b">' + esc(al.bl) + ' 뒤부터' + (pit ? '' : ' 느려짐 · 최고보다 +' + al.d.toFixed(2) + '초') + '</span>' + (al.wl ? ' · ' + esc(tShort(al.wl.q)) + (al.wl.ot < -0.05 ? '은 빨라짐' : '은 그대로') : ''), true) : '') + '</div>' +
      (pit ? '' : '<div class="tw">근거: 같은 선수의 이 기간 세션 · 조합마다 가운데값(사고 · 멈춤 랩 영향 없음) 평균 비교, 3세션 미만은 "자료 부족" · 마모를 맞추려고 각 타이어 ' + (tAx() === 'ct' ? '처음 0~35분' : tAx() === 'cl' ? '처음 0~75랩' : '1~3회') + '만 · 교체 알림 = 그 타이어 최고 세션보다 0.2초 넘게 느려짐</div>') + '</div>';
  }
  /* 🧩 pattern · compound — every session with a known pattern (my tires + 📝 이름만 기록), no matter the wear */
  function tPatTbl(rows, TL, pit) {
    var by = cfg.tpBy === 'nm' ? 'nm' : 'nc', g = {};
    rows.forEach(function (r) { var x = TL[r[0]], md = tModel(x), f = sMed(r); if (!md || !md.nm) return; var k = nmKey(md.mk + '|' + md.nm + (by === 'nc' ? '|' + md.cp : '')); var o = g[k] = g[k] || { md: md, rs: [], v: [], b: [], t3: [], my: {}, nmo: 0 }; o.rs.push(r); if (f > 0) o.v.push(f); var bb = secs(r[7]); if (bb > 0) o.b.push(bb); var t3 = secs(pc.t3[r[0]]); if (t3 > 0) o.t3.push(t3); if (x.nmo) o.nmo++; else o.my[x.t] = 1; });
    var ks = Object.keys(g); if (!ks.length) return '';
    var av = function (a) { return a.length ? a.reduce(function (s2, v) { return s2 + v; }, 0) / a.length : NaN; };
    ks.sort(function (a, b) { var A = g[a], B = g[b], fa = A.v.length < 3, fb = B.v.length < 3; return fa !== fb ? (fa ? 1 : -1) : (av(A.v) || 99) - (av(B.v) || 99); });
    var best = ks.filter(function (k) { return g[k].v.length >= 3; })[0];
    var seg = '<span class="vl-sg"><button data-tpby="nm" class="' + (by === 'nm' ? 'on' : '') + '">이름별</button><button data-tpby="nc" class="' + (by === 'nc' ? 'on' : '') + '">이름 + 컴파운드별</button></span>';
    var trs = ks.map(function (k) {
      var o = g[k], few = o.v.length < 3, n = Object.keys(o.my).length, src = (n ? Object.keys(o.my).map(function (id) { var t = tireById(id); return t ? '#' + (t.no || 1) : ''; }).join(' ') : '') + (o.nmo ? (n ? ' · ' : '') + '<span class="vl-tpn">📝 ' + o.nmo + '</span>' : ''), op = cfg.tpOpen === k;
      var row = '<tr class="' + (k === best ? 'best' : few ? 'few' : '') + '" data-tpk="' + esc(k) + '"><td>' + esc(o.md.mk || '') + '</td><td><b>' + esc(o.md.nm) + '</b></td>' + (by === 'nc' ? '<td><b>' + esc(o.md.cp || '-') + '</b></td>' : '') + (pit ? '' : '<td>' + src + '</td>') + '<td class="r">' + o.rs.length + '</td><td class="r"><b>' + (o.v.length ? av(o.v).toFixed(3) : '-') + '</b>' + (k === best ? ' ★' : few ? ' <small>자료 부족</small>' : '') + '</td>' + (pit ? '' : '<td class="r">' + (o.b.length ? Math.min.apply(null, o.b).toFixed(3) : '-') + '</td><td class="r">' + (o.t3.length ? fmtS(Math.min.apply(null, o.t3)) : '-') + '</td>') + '</tr>';
      if (op) row += '<tr class="tpx"><td colspan="' + (pit ? (by === 'nc' ? 5 : 4) : (by === 'nc' ? 8 : 7)) + '">' + o.rs.slice().sort(function (a, b) { return a[4] < b[4] ? -1 : 1; }).map(function (r) { var x = TL[r[0]]; return '<div>' + esc(r[4].slice(5, 16).replace('-', '/')) + ' ' + tCell(x, true) + ' <span class="mut">' + (+r[5] || 0) + '랩 · 가운데값</span> <b>' + (sMed(r) > 0 ? sMed(r).toFixed(3) : '-') + '</b>' + (isRace(r) ? ' <span class="vl-race">🏁 ' + esc(r[9].t) + '</span>' : '') + '</div>'; }).join('') + '</td></tr>';
      return row;
    }).join('');
    return '<div class="vl-lxc vl-tpat"><h5>🧩 패턴 · 컴파운드 비교<small>마모 상관없이 · 내 타이어 + 📝 이름만 기록 · 가운데값 평균 · 줄을 누르면 세션</small></h5>' + seg + '<div class="px-sw"><table class="vl-lt vl-tpt"><tr><th>메이커</th><th>이름(패턴)</th>' + (by === 'nc' ? '<th>컴파운드</th>' : '') + (pit ? '' : '<th>타이어</th>') + '<th class="r">세션</th><th class="r">가운데값</th>' + (pit ? '' : '<th class="r">베스트</th><th class="r">Top 3</th>') + '</tr>' + trs + '</table></div></div>';
  }
  /* 🕒 one day, every session of the person + car: 가운데값 in tire colours (the track and the weather change through the day) */
  function tDayFlow(rows, TL, owner, day, pit) {
    var rs = rows.filter(function (r) { return tOwner(r[1]) === owner && r[4].slice(0, 10) === day && sMed(r) > 0; }).sort(function (a, b) { return a[4] < b[4] ? -1 : 1; });
    if (rs.length < 2) return '';
    var W = pit ? 340 : 760, H = 180, L0 = 54, R0 = 16, T0 = 16, B0 = 26, ys = rs.map(sMed), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), pd = Math.max((y1 - y0) * 0.15, 0.05), g = '';
    y0 -= pd; y1 += pd;
    var X = function (i) { return L0 + i / (rs.length - 1) * (W - L0 - R0); }, Y = function (v) { return T0 + (v - y0) / (y1 - y0) * (H - T0 - B0); };
    for (var k = 0; k <= 3; k++) { var yv = y0 + (y1 - y0) * k / 3; g += '<line x1="' + L0 + '" x2="' + (W - R0) + '" y1="' + Y(yv) + '" y2="' + Y(yv) + '" stroke="#232b40"/><text x="' + (L0 - 6) + '" y="' + (Y(yv) + 4) + '" fill="#b8c0d0" font-size="12" text-anchor="end">' + yv.toFixed(2) + '</text>'; }
    var step = Math.max(1, Math.ceil(rs.length / Math.max(3, Math.floor(W / 70))));
    rs.forEach(function (r, i) {
      var x = TL[r[0]], c = x && x.t && tireById(x.t) ? tireById(x.t).col || '#c0c6d4' : '#c0c6d4';
      if (i && TL[rs[i - 1][0]] && x && TL[rs[i - 1][0]].t === x.t && x.t) g += '<line x1="' + X(i - 1).toFixed(1) + '" y1="' + Y(ys[i - 1]).toFixed(1) + '" x2="' + X(i).toFixed(1) + '" y2="' + Y(ys[i]).toFixed(1) + '" stroke="' + c + '" stroke-width="3"/>';
      if (i % step === 0 || i === rs.length - 1) g += '<text x="' + X(i).toFixed(1) + '" y="' + (H - 6) + '" fill="#b8c0d0" font-size="12" text-anchor="middle">' + esc(r[4].slice(11, 16)) + '</text>';
    });
    rs.forEach(function (r, i) { var x = TL[r[0]], c = x && x.t && tireById(x.t) ? tireById(x.t).col || '#c0c6d4' : '#c0c6d4'; g += (isRace(r) ? '<path d="M' + X(i).toFixed(1) + ' ' + (Y(ys[i]) - 7.5).toFixed(1) + ' l7.5 7.5 l-7.5 7.5 l-7.5 -7.5z" fill="' + c + '" stroke="#0b0f1a" stroke-width="1.5"/>' : '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(ys[i]).toFixed(1) + '" r="5.5" fill="' + (x && x.g ? c : '#0b0f1a') + '" stroke="' + c + '" stroke-width="2.5"/>') + (pit ? '' : '<text x="' + X(i).toFixed(1) + '" y="' + (Y(ys[i]) - 10).toFixed(1) + '" fill="#fff" font-size="12" font-weight="700" text-anchor="middle">' + ys[i].toFixed(2) + '</text>'); });
    return '<div class="vl-lxc"><h5>🕒 하루 흐름 · ' + pdate(day) + ' 모든 세션 가운데값<small>타이어 색 · 위 = 빠름</small></h5><svg viewBox="0 0 ' + W + ' ' + H + '">' + g + '</svg><div class="tw">트랙이 하루 동안 빨라지거나 느려지면 타이어 그래프도 같이 움직여요 — 마모는 같은 시간대 다른 타이어와 같이 보세요.</div></div>';
  }
  /* the 🛞 tire tab (PC · iPad and Pit) */
  function renderTireTab(name, rows, pit, vis) {
    var TL = tAll(rows); tUseC = {}; rows.forEach(function (r) { var x = TL[r[0]]; if (x && x.t) tUseC[x.t] = (tUseC[x.t] || 0) + 1; });
    var hasRace = rows.some(isRace), rowsA = rows; if (hasRace && cfg.tireRace === 'prac') rows = rows.filter(function (r) { return !isRace(r); });
    var R = tRecommend(rows, TL), C = lapCols(), F = cfg.tireF || 'use';
    var rTg = hasRace ? '<span class="vl-sg vl-trg"><button data-trace="all" class="' + (cfg.tireRace !== 'prac' ? 'on' : '') + '">🏁 대회 포함</button><button data-trace="prac" class="' + (cfg.tireRace === 'prac' ? 'on' : '') + '">연습만</button></span>' : '';
    if (tDelAsk && tireById(tDelAsk)) return tDelAskH(pit);
    if (tForm) return tFormH(pit);
    var list = tires().filter(function (t) { return F === 'all' || (F === 'ret' ? t.ret : !t.ret); });
    if (!cfg.tireSel || !tireById(cfg.tireSel)) cfg.tireSel = (list[0] || {}).id || '';
    var mk = {}; list.forEach(function (t) { var k = nmKey(t.mk) || '-'; (mk[k] = mk[k] || []).push(t); });
    var L = '<div class="vl-tlist"><div class="tlh"><div class="vl-sg">' + [['use', '사용 중'], ['all', '전체'], ['ret', '폐기']].map(function (q) { return '<button data-tf="' + q[0] + '" class="' + (F === q[0] ? 'on' : '') + '">' + q[1] + '</button>'; }).join('') + '</div><input data-tq="1" class="ti" placeholder="🔎 찾기" style="flex:1;min-width:0"></div>' +
      (list.length ? Object.keys(mk).sort().map(function (k) {
        return '<div class="tgrp">' + esc((mk[k][0].mk || '메이커 없음').toUpperCase()) + ' · ' + mk[k].length + '</div>' + mk[k].sort(function (a, b) { return nmKey(a.nm) < nmKey(b.nm) ? -1 : nmKey(a.nm) > nmKey(b.nm) ? 1 : (a.no || 0) - (b.no || 0); }).map(function (t) {
          var ss = tSessOf(t.id, rowsA, TL), st = pstats(ss);
          return '<div class="vl-tcard' + (t.id === cfg.tireSel ? ' on' : '') + (t.ret ? ' ret' : '') + '" data-tsel="' + esc(t.id) + '" data-tk="' + esc(nmKey(tFull(t))) + '" style="--c:' + (t.col || '#c0c6d4') + '"><div class="t1"><b>' + esc([t.nm, t.cp].filter(Boolean).join(' ')) + ' #' + (t.no || 1) + '</b><span>' + (t.ret ? '폐기' : ss.length ? esc(ss[0][4].slice(5, 10).replace('-', '/')) + '~' : '새 것') + '</span></div><div class="t3"><span>' + ss.length + '회</span><span>' + st.laps + '랩</span>' + (st.best > 0 ? '<span>베스트 ' + fmtS(st.best) + '</span>' : '') + '</div><div class="bb"><i style="width:' + Math.min(100, ss.length * 8) + '%"></i></div></div>';
        }).join('');
      }).join('') : '<div class="vl-pnone">' + (F === 'ret' ? '폐기한 타이어가 없어요' : '＋ 새 타이어로 등록하세요') + '</div>') + '</div>';
    var t = tireById(cfg.tireSel), D = '';
    if (t) {
      var ss = tSessOf(t.id, rows, TL), st = pstats(ss), f1 = ss[0], fl = ss[ss.length - 1], bi = 0; ss.forEach(function (r, i) { if (r[0] === st.bestId) bi = i + 1; });
      var wr = tWear(ss), wHot = wr && wr.li !== wr.bi && wr.d >= 0.2;
      var wBox = !wr ? '<div><small>가운데값 · 최고 → 지금</small><b>-</b><em>' + (ss.length < 2 ? '2회부터 보여요' : '랩타임 불러오는 중…') + '</em></div>'
        : wr.li === wr.bi ? '<div><small>가운데값 · 최고 → 지금</small><b style="color:#3ddc84">최고</b><em>지금(' + tAxL(TL[ss[wr.li][0]]) + ') ' + wr.l.toFixed(3) + '가 가장 빠름</em></div>'
        : (function () { var wc = tCmp(ss[wr.li][0], ss[wr.bi][0]), wl = tWearLikely(ss[wr.li], ss[wr.li - 1], rows, TL); return '<div' + (wHot || wl ? ' class="vl-twear"' : '') + '><small>가운데값 · 최고 → 지금</small><b>' + (wc ? tVerd(wc, true) : '+' + wr.d.toFixed(2) + '초') + '</b><em><span class="vl-vd' + (wc ? Math.max(1, wc.v) : 1) + 's" style="font-weight:700">+' + wr.d.toFixed(2) + '초</span> · 최고 ' + tAxL(TL[ss[wr.bi][0]]) + ' → 지금 ' + tAxL(TL[ss[wr.li][0]]) + (wl ? '<br><span class="vl-twl">⚠ 마모 가능성 높음</span> · ' + esc(tShort(wl.q)) + (wl.ot < -0.05 ? '은 빨라짐' : '은 그대로') : '') + '</em></div>'; })();
      var lx = fl ? TL[fl[0]] : null, bx = wr ? TL[ss[wr.bi][0]] : null;
      D += '<div class="vl-lxc"><h5>' + tChip(t, tFull(t)) + '<small><button class="tl" data-tedit="1">✏ 고치기</button> · <button class="tl" data-tdup="1">⧉ 복제</button> · <button class="tl" data-tret="1">' + (t.ret ? '↺ 되살리기' : '🗑 폐기') + '</button> · <button class="tl vl-tdel" data-tdel="1">✕ 삭제</button></small></h5>' +
        '<div class="px-kp"><div><small>쓴 횟수 · 누적</small><b>' + (lx ? lx.k + '회 · ' + lx.cl + '랩' : ss.length + '회') + '</b><em>' + (lx ? hms(lx.ct) + ' 주행' : '&nbsp;') + '</em></div><div><small>가장 좋았던 구간</small><b>' + (bx ? esc(tAxL(bx)) : '-') + '</b><em>' + (bx ? (tAx() === 'n' ? bx.cl + '랩' : bx.k + '회') + ' · 가운데값 ' + wr.b.toFixed(3) : '&nbsp;') + '</em></div><div><small>베스트' + (bi ? ' (' + bi + '회)' : '') + '</small><b style="color:' + C.B + '">' + fmtS(st.best) + '</b><em>&nbsp;</em></div>' + wBox + '</div>' +
        '<div class="tinfo">' + esc([t.wh && '휠 ' + t.wh, t.ins && '인서트 ' + t.ins, t.ax || '앞뒤 같은 세트', t.grip && '기본 💧 ' + t.grip + (t.gripMin ? ' ' + t.gripMin + '분 전' : ''), t.warm !== undefined && t.warm !== '' && '기본 🔥 ' + (+t.warm ? t.warm + '분' : '없음') + (t.warmT ? ' ' + t.warmT + '℃' : ''), t.note && '메모: ' + t.note].filter(Boolean).join(' · ')) + '</div></div>';
      /* graph: x = n-th use of the tire, one value at a time, other tires to compare */
      var TM = { best: ['베스트', C.B], t3: ['Top 3', '#ffd54a'], med: ['가운데값', '#2ee6d6'], f5: ['빠른 5랩', '#ff7a1a'], pj: ['예상', '#7fd4ff'] }, tm = TM[cfg.tgM] ? cfg.tgM : 'med', PJ = +cfg.projMin || 5;
      var val = function (r) { if (tm === 'pj') { var q = projOf(r[0]); return q && q.t > 0 ? q.n * PJ * 60 / q.t : NaN; } if (tm === 'med' || tm === 'f5') { var s = lapStat(r[0]); return s ? s[tm] : NaN; } return tm === 't3' ? secs(pc.t3[r[0]]) : secs(r[7]); };
      var cmp = (cfg.tireCmp || []).filter(function (id) { return id !== t.id && tireById(id); }).slice(0, 4), ser = [t.id].concat(cmp).map(function (id) { return { t: tireById(id), ss: tSessOf(id, rows, TL) }; });
      var N = Math.max.apply(null, ser.map(function (s) { return s.ss.length; }).concat([2])), ys = []; ser.forEach(function (s) { s.ss.forEach(function (r) { var v = val(r); if (v > 0) ys.push(v); }); });
      var W = pit ? 340 : 760, H = 200, L0 = tm === 't3' || tm === 'pj' ? 66 : 54, R0 = 16, T0 = 22, B0 = 28, g = '';
      if (ys.length) {
        var y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), pd = Math.max((y1 - y0) * 0.15, tm === 'pj' ? 0.1 : 0.05); y0 -= pd; y1 += pd;
        var AX = tAx(), xMax = 1; ser.forEach(function (s2) { s2.ss.forEach(function (r) { xMax = Math.max(xMax, tAxV(TL[r[0]])); }); });
        var X = function (i) { return L0 + (N > 1 ? i / (N - 1) : 0.5) * (W - L0 - R0); }, XV = function (v) { return L0 + v / (xMax * 1.04) * (W - L0 - R0); }, XR = function (r, i) { return AX === 'n' ? X(i) : XV(tAxV(TL[r[0]])); }, Y = function (v) { var f = (v - y0) / (y1 - y0); return T0 + (tm === 'pj' ? 1 - f : f) * (H - T0 - B0); };
        var fm = function (v) { return tm === 'pj' ? v.toFixed(1) + '랩' : tm === 't3' ? fmtS(v) : v.toFixed(2); };
        for (var k = 0; k <= 3; k++) { var yv = y0 + (y1 - y0) * k / 3; g += '<line x1="' + L0 + '" x2="' + (W - R0) + '" y1="' + Y(yv) + '" y2="' + Y(yv) + '" stroke="#232b40"/><text x="' + (L0 - 6) + '" y="' + (Y(yv) + 4) + '" fill="#b8c0d0" font-size="12" text-anchor="end">' + fm(yv) + '</text>'; }
        if (AX === 'n') { for (var i2 = 0; i2 < N; i2++) if (N <= 12 || i2 % Math.ceil(N / 12) === 0) { var rx = ss[i2], kx = rx && TL[rx[0]] ? TL[rx[0]].k : i2 + 1; g += '<text x="' + X(i2) + '" y="' + (H - 8) + '" fill="' + (isRace(rx) ? '#ffb070' : '#b8c0d0') + '" font-size="12" text-anchor="middle">' + kx + '회' + (isRace(rx) ? '🏁' : '') + '</text>'; } }
        else {   /* even ticks in laps or minutes */
          var unit = AX === 'cl' ? 1 : 60, mx = xMax / unit, stp = [5, 10, 20, 25, 50, 100, 200, 250, 500, 1000].filter(function (q) { return mx / q <= (pit ? 4 : 7); })[0] || 1000;
          for (var tk = 0; tk <= mx * 1.04; tk += stp) g += '<text x="' + XV(tk * unit).toFixed(1) + '" y="' + (H - 8) + '" fill="#b8c0d0" font-size="12" text-anchor="middle">' + tk + (AX === 'cl' ? '랩' : '분') + '</text>';
        }
        if (tm === 'med' && wHot) g += '<line x1="' + XR(ss[wr.bi], wr.bi).toFixed(1) + '" y1="' + Y(wr.b).toFixed(1) + '" x2="' + XR(ss[wr.li], wr.li).toFixed(1) + '" y2="' + Y(wr.l).toFixed(1) + '" stroke="#ff6b6b" stroke-width="7" opacity=".35"/><text x="' + ((XR(ss[wr.bi], wr.bi) + XR(ss[wr.li], wr.li)) / 2).toFixed(1) + '" y="' + ((Y(wr.b) + Y(wr.l)) / 2 + 20).toFixed(1) + '" fill="#ff6b6b" font-size="13" font-weight="800" text-anchor="middle">+' + wr.d.toFixed(2) + '초</text>';
        ser.slice().reverse().forEach(function (s) {
          var main = s.t.id === t.id, c = s.t.col || '#c0c6d4', pts = []; s.ss.forEach(function (r, i) { var v = val(r); if (v > 0) pts.push([XR(r, i), Y(v), TL[r[0]] && TL[r[0]].g, r[0], v]); });
          if (pts.length > 1) g += '<path d="' + pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ') + '" fill="none" stroke="' + c + '" stroke-width="' + (main ? 3.5 : 2.2) + '"' + (main ? '' : ' stroke-dasharray="6 5"') + '/>';
          if (main) pts.forEach(function (p) { g += (/^r/.test(p[3]) ? '<path d="M' + p[0].toFixed(1) + ' ' + (p[1] - 7.5).toFixed(1) + ' l7.5 7.5 l-7.5 7.5 l-7.5 -7.5z" fill="' + c + '" stroke="#0b0f1a" stroke-width="1.5"/>' : '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="5.5" fill="' + (p[2] ? c : '#0b0f1a') + '" stroke="' + c + '" stroke-width="2.5"/>') + (pit ? '' : '<text x="' + p[0].toFixed(1) + '" y="' + (p[1] - 10).toFixed(1) + '" fill="#fff" font-size="12" font-weight="700" text-anchor="middle">' + fm(p[4]) + '</text>'); });
        });
        if (tm === 'med' && wr && wr.li !== wr.bi) g += '<text x="' + XR(ss[wr.bi], wr.bi).toFixed(1) + '" y="' + (Y(wr.b) + 22).toFixed(1) + '" fill="#ffd54a" font-size="13" font-weight="800" text-anchor="middle">★ 최고</text>';
        g = '<svg viewBox="0 0 ' + W + ' ' + H + '">' + g + '</svg>';
      } else g = '<div class="vl-pnone">' + TM[tm][0] + ' 기록이 없어요' + (tm === 'med' || tm === 'f5' ? ' (랩타임 불러오는 중이면 잠시 뒤)' : '') + '</div>';
      var chipsT = '<div class="px-pgm">' + Object.keys(TM).map(function (k) { return k === 'pj' ? '<span class="vl-pjc' + (tm === 'pj' ? ' on' : '') + '"><button data-tgmm="pj">예상</button><button data-pjd="-1">−</button><b>' + PJ + '분</b><button data-pjd="1">+</button></span>' : '<button data-tgmm="' + k + '" class="' + (k === tm ? 'on' : '') + '" style="--c:' + TM[k][1] + '">' + TM[k][0] + '</button>'; }).join('') + '</div>';
      var others = tires().filter(function (q) { return q.id !== t.id && tUseC[q.id]; }).slice(0, 8);
      var axSg = '<span class="vl-sg vl-tax"><button data-tax="n" class="' + (tAx() === 'n' ? 'on' : '') + '">회</button><button data-tax="cl" class="' + (tAx() === 'cl' ? 'on' : '') + '">누적 랩</button><button data-tax="ct" class="' + (tAx() === 'ct' ? 'on' : '') + '">누적 시간</button></span>';
      D += '<div class="vl-lxc"><h5>📈 ' + (tAx() === 'n' ? '몇 회' : tAx() === 'cl' ? '누적 랩' : '누적 시간') + ' → ' + TM[tm][0] + '<small>' + (tm === 'pj' ? '위 = 랩 많음' : '위 = 빠름') + ' · ● 그립제 바름 ○ 안 바름' + (hasRace ? ' · ◆ 대회' : '') + '</small></h5><div class="vl-tbar"><span class="mut">가로축</span>' + axSg + rTg + '</div>' + chipsT + (others.length ? '<div class="tcmp">비교 ' + others.map(function (q) { return '<button data-tcmp="' + esc(q.id) + '">' + tChip(q, tShort(q), cmp.indexOf(q.id) < 0) + '</button>'; }).join('') + '</div>' : '') + g + '</div>';
      if (fl) D += tDayFlow(rowsA, TL, tOwner(fl[1]), fl[4].slice(0, 10), pit);
      /* sessions driven on this tire */
      var rowsAll = rows.slice().sort(function (a, b) { return a[4] < b[4] ? -1 : 1; });
      var betw = function (r0, r1) { if (!r0) return ''; var o = {}; rowsAll.forEach(function (q) { if (q[4] > r0[4] && q[4] < r1[4] && tOwner(q[1]) === tOwner(r1[1])) { var x = TL[q[0]]; var k = x && x.t ? x.t : x && x.nmo ? '~' : '-'; o[k] = (o[k] || 0) + 1; } }); return Object.keys(o).map(function (k) { var q = tireById(k); return q ? tChip(q, '#' + (q.no || 1) + ' ' + o[k] + '세션', true) : k === '~' ? '<span class="vl-tc nmo">📝 ' + o[k] + '세션</span>' : '<span class="mut">없음 ' + o[k] + '</span>'; }).join(' '); };
      var ssV = vis ? ss.filter(vis) : ss;
      var rowsH = ssV.map(function (r) { var i = ss.indexOf(r);
        var x = TL[r[0]], pj = projOf(r[0]), pjs = pj ? pj.n + '/' + Math.floor(pj.t / 60) + ':' + ('0' + (pj.t % 60).toFixed(1)).slice(-4) : '-', b = betw(ss[ss.indexOf(r) - 1], r), f = secs(r[7]), ls = lapStat(r[0]), me = ls ? ls.med : NaN;
        var bs = f > 0 && Math.abs(f - st.best) < 0.0005 ? ' style="color:' + C.B + ';font-weight:800"' : '', top = wr && wr.li !== wr.bi && i === wr.bi, nh = tNearH(r, rows, TL, me, pit);
        var op = tNx === r[0], det = op ? tNearDet(r, ss[ss.indexOf(r) - 1], ss[ss.indexOf(r) - 1] && TL[ss[ss.indexOf(r) - 1][0]] ? TL[ss[ss.indexOf(r) - 1][0]].k : i, rows, TL) : '', tnx = ' data-tnx="' + esc(r[0]) + '"';
        var medH = ls === undefined ? '…' : me > 0 ? '<b>' + me.toFixed(3) + '</b>' + (top ? ' ★' : '') : '-';
        var kk = x ? x.k : i + 1, rcH = isRace(r) ? '<div class="vl-race">🏁 ' + esc(r[9].ev) + ' · ' + esc(r[9].t) + ' · ' + r[9].pos + '등</div>' : '';
        var cuL = x ? x.cl : 0, cuT = x ? x.ct : 0;
        if (pit) return '<tr class="l1' + (top ? ' vl-ttop1' : '') + (op ? ' vl-tnxo' : '') + '"' + tnx + '><td>' + kk + '회<br><span class="mut">' + esc(r[4].slice(5, 10).replace('-', '/')) + ' ' + esc(r[4].slice(11, 16)) + '</span></td><td class="r"><b>' + cuL + '랩</b></td><td class="r">' + (+r[5] || 0) + '</td><td class="r">' + medH + '</td></tr><tr class="l2' + (op ? ' vl-tnxo' : '') + '"' + tnx + '><td colspan="4" class="vl-tl2">' + rcH + prepChips(x, false) + (b ? ' ' + b : '') + (nh ? '<br>' + nh : '') + det + '</td></tr>';
        var pp3 = prepParts(x, false);
        return (b ? '<tr class="l0"><td class="tz1" colspan="4"></td><td colspan="9">⇣ 사이에 쓴 타이어 ' + b + '</td></tr>' : '') + '<tr class="' + (top ? 'vl-ttop1' : '') + (op ? ' vl-tnxo' : '') + '"' + tnx + '><td class="tz"><b>' + kk + '회</b></td><td class="tz r"><b>' + cuL + '랩</b> <span class="mut">· ' + Math.round(cuT / 60) + '분</span></td><td class="tz tz1">' + pp3[0] + '</td><td class="tz tz1 tzl">' + pp3[1] + '</td><td>' + esc(r[4].slice(5, 16).replace('-', '/')) + rcH + '</td><td class="r">' + (+r[5] || 0) + '</td><td class="r"' + bs + '>' + fmtS(f) + '</td><td class="r">' + medH + '</td><td class="r">' + (ls ? ls.f5.toFixed(3) : ls === undefined ? '…' : '-') + '</td><td class="r">' + (secs(pc.t3[r[0]]) > 0 ? fmtS(secs(pc.t3[r[0]])) : '-') + '</td><td class="r">' + pjs + '</td><td class="r mut">' + (ls ? ls.slow : '') + '</td><td class="tz1 nb">' + nh + (x && x.memo ? ' <span class="mut">📝 ' + esc(x.memo) + '</span>' : '') + '</td></tr>' + '<tr class="l2"' + tnx + '><td></td><td colspan="9">' + prepChips(x, false) + (nh ? ' ⇆ ' + nh : '') + (x && x.memo ? ' <span class="mut">📝 ' + esc(x.memo) + '</span>' : '') + '</td></tr>' + (det ? '<tr class="l0 vl-tnxr"><td class="tz1" colspan="4"></td><td colspan="9">' + det + '</td></tr>' : '');
      }).join('');
      D += '<div class="vl-lxc"><h5>이 타이어로 주행한 세션<small>' + ss.length + '회' + (lx ? ' · 누적 ' + lx.cl + '랩' : '') + ' · 예상 ' + PJ + '분' + (pit ? '' : ' · 느린 랩 = 베스트 + 2초 넘는 랩') + '</small></h5>' + (ss.length ? '<div class="px-sw"><table class="vl-lt vl-ttb' + (pit ? '' : ' vl-one') + '">' + (pit ? '<tr><th>회</th><th class="r">누적</th><th class="r">랩</th><th class="r">가운데값</th></tr>' : '<tr><th class="tzh0">회</th><th class="r tzh0">누적</th><th class="tz1 tzh0" colspan="2">세션 준비</th><th>날짜 · 시각</th><th class="r">랩</th><th class="r">베스트</th><th class="r">가운데값</th><th class="r">빠른 5랩</th><th class="r">Top 3</th><th class="r">예상</th><th class="r">느린 랩</th><th class="tz1">⇆ 가까운 시간 다른 타이어</th></tr>') + rowsH + '</table></div>' : '<div class="vl-pnone">아직 이 타이어로 주행한 세션이 없어요. 📊 세션에서 타이어를 고르세요.</div>') + '</div>';
    }
    var PG = tPatTbl(rows, TL, pit);
    var top = '<div class="vl-ttop">' + (pit ? '' : '<button class="tbtn" data-tlib="1">📚 메이커 목록 · 합치기</button>') + '<button class="tbtn o" data-tnew="1">＋ 새 타이어</button></div>';
    var lib = cfg.tireLib && !pit ? tLibH() : '';
    if (pit) return tRecCard(R, true) + PG + top + lib + L + D;
    return tRecCard(R, false) + PG + top + lib + '<div class="vl-trow"><div class="vl-tl">' + L + '</div><div class="vl-td">' + (D || '<div class="vl-pnone">타이어를 고르거나 ＋ 새 타이어로 등록하세요</div>') + '</div></div>';
  }
  /* 📚 makers · names · compounds · wheels, with merge (letters alike) */
  function tLibH() {
    var by = {}; tires().forEach(function (t) { var k = nmKey(t.mk) || '-'; var o = by[k] = by[k] || { mk: t.mk || '-', nm: {}, cp: {}, wh: {}, n: 0 }; o.n++; if (t.nm) o.nm[nmKey(t.nm)] = t.nm; if (t.cp) o.cp[nmKey(t.cp)] = t.cp; if (t.wh) o.wh[nmKey(t.wh)] = t.wh; });
    var ks = Object.keys(by).sort(), vals = function (o) { return Object.keys(o).map(function (k) { return o[k]; }).join(' · ') || '-'; };
    var near = function (a, b) { a = a.replace(/[^a-z0-9가-힣]/g, ''); b = b.replace(/[^a-z0-9가-힣]/g, ''); if (!a || !b || a === b) return a === b && !!a; var m = a.length, n = b.length; if (Math.abs(m - n) > 2) return false; var d = []; for (var i = 0; i <= m; i++) { d[i] = [i]; } for (var j = 0; j <= n; j++) d[0][j] = j; for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[m][n] <= 2; };
    return '<div class="vl-lxc vl-tlib"><h5>📚 메이커 목록<small>⇄ = 합치기 (타이어 · 기록 그대로) · <button class="tl" data-tlib="0">닫기</button></small></h5><table class="vl-lt"><tr><th>메이커</th><th>타이어 이름</th><th>컴파운드</th><th>휠</th><th class="r">타이어</th><th>합치기</th></tr>' + ks.map(function (k) {
      var o = by[k], sug = ks.filter(function (k2) { return k2 !== k && near(k, k2) && by[k2].n >= o.n; });
      return '<tr><td><b>' + esc(o.mk) + '</b>' + (sug.length ? ' <span style="color:#ffd54a;font-size:12px">← "' + esc(by[sug[0]].mk) + '"와 비슷</span>' : '') + '</td><td>' + esc(vals(o.nm)) + '</td><td>' + esc(vals(o.cp)) + '</td><td>' + esc(vals(o.wh)) + '</td><td class="r">' + o.n + '</td><td><select data-tmerge="' + esc(k) + '" class="ti"><option value="">—</option>' + ks.filter(function (k2) { return k2 !== k; }).map(function (k2) { return '<option value="' + esc(k2) + '"' + (sug[0] === k2 ? ' selected' : '') + '>→ ' + esc(by[k2].mk) + '</option>'; }).join('') + '</select> <button class="tbtn" data-tmgo="' + esc(k) + '">⇄ 합치기</button></td></tr>';
    }).join('') + '</table></div>';
  }
  /* new / edit form: makers, names, compounds and wheels come from what was entered before (letters' case ignored) */
  function tVals(f, mk) { var o = {}; tires().forEach(function (t) { if (mk !== undefined && nmKey(t.mk) !== nmKey(mk)) return; var v = t[f]; if (v) { var k = nmKey(v); o[k] = o[k] || { v: v, n: 0 }; o[k].n++; } }); return Object.keys(o).map(function (k) { return o[k]; }).sort(function (a, b) { return b.n - a.n; }).map(function (x) { return x.v; }); }
  function tCanon(f, v, mk) { var k = nmKey(v); if (!k) return ''; var hit = tVals(f, mk).filter(function (x) { return nmKey(x) === k; })[0]; return hit || String(v).trim(); }
  function tNextNo(mk, nm, cp) { var n = 0; tires().forEach(function (t) { if (nmKey(t.mk) === nmKey(mk) && nmKey(t.nm) === nmKey(nm) && nmKey(t.cp) === nmKey(cp)) n = Math.max(n, +t.no || 0); }); return n + 1; }
  function tFormH(pit) {
    var f = tForm, chips = function (arr, fld, cur) { return arr.length ? '<div class="tch">' + arr.slice(0, 12).map(function (v) { return '<button data-tfv="' + fld + '" data-v="' + esc(v) + '" class="' + (nmKey(v) === nmKey(cur) ? 'on' : '') + '">' + esc(v) + '</button>'; }).join('') + '</div>' : ''; };
    var mkL = tVals('mk').filter(function (v) { return !f.mk || nmKey(v).indexOf(nmKey(f.mk)) >= 0; }), hasMk = !!tVals('mk').filter(function (v) { return nmKey(v) === nmKey(f.mk); })[0];
    var same = tires().filter(function (t) { return t.id !== f.id && nmKey(t.mk) === nmKey(f.mk) && nmKey(t.nm) === nmKey(f.nm) && nmKey(t.cp) === nmKey(f.cp) && f.nm; });
    var retNo = tires().filter(function (t) { return t.id !== f.id && t.ret && nmKey(t.mk) === nmKey(f.mk) && nmKey(t.nm) === nmKey(f.nm) && +t.no === +f.no; })[0];
    var inL = function (k, pre, suf, w, num) { return '<label class="vl-fi">' + (pre ? '<i>' + pre + '</i>' : '') + '<input data-tfi="' + k + '"' + (num ? ' inputmode="decimal"' : '') + ' value="' + esc(f[k] === undefined ? '' : f[k]) + '" style="width:' + (w || '6em') + '">' + (suf ? '<i>' + suf + '</i>' : '') + '</label>'; };
    var inp = function (k, ph, w) { return '<input data-tfi="' + k + '" class="ti" value="' + esc(f[k] === undefined ? '' : f[k]) + '" placeholder="' + ph + '"' + (w ? ' style="width:' + w + '"' : '') + '>'; };
    var used = {}; tires().forEach(function (t) { if (!t.ret && t.id !== f.id) used[t.col] = 1; });
    return '<div class="vl-lxc vl-tform"><h5>' + (f.id ? '✏ 타이어 고치기' : '＋ 새 타이어') + '<small><button class="tl" data-tfx="1">취소</button></small></h5><div class="tfg">' +
      '<span>메이커</span><div>' + inp('mk', '예: JConcepts') + chips(f.mk && hasMk ? [] : mkL, 'mk', f.mk) + (f.mk && !hasMk ? '<div class="tw">새 메이커로 저장</div>' : '') + '</div>' +
      '<span>타이어 이름</span><div>' + inp('nm', f.mk ? f.mk + ' 타이어 이름' : '메이커를 먼저') + chips(f.mk ? tVals('nm', f.mk) : [], 'nm', f.nm) + '</div>' +
      '<span>컴파운드</span><div>' + inp('cp', '예: Blue · Soft · M3') + chips(f.mk ? tVals('cp', f.mk) : [], 'cp', f.cp) + '</div>' +
      '<span>번호</span><div>' + inL('no', '#', '', '3em', 1) + (same.length ? '<div class="twarn">이미 있어요: ' + esc([f.mk, f.nm, f.cp].filter(Boolean).join(' ')) + ' ' + same.map(function (t) { return '#' + t.no + (t.ret ? '(폐기)' : ''); }).join(' · ') + ' → 이 타이어는 #' + f.no + '</div>' : '') + (retNo ? '<div class="twarn">폐기한 #' + f.no + '이 있어요 — 그래도 저장하면 날짜로 구분돼요</div>' : '') + '</div>' +
      '<span>휠 · 인서트</span><div style="display:flex;gap:6px;flex-wrap:wrap">' + inL('wh', '휠', '', '7em') + inL('ins', '인서트', '', '7em') + '</div><span></span><div>' + chips(f.mk ? tVals('wh', f.mk) : [], 'wh', f.wh) + '</div>' +
      '<span>앞 / 뒤</span><div class="vl-sg">' + ['앞뒤 같은 세트', '앞', '뒤'].map(function (v) { return '<button data-tfv="ax" data-v="' + v + '" class="' + ((f.ax || '앞뒤 같은 세트') === v ? 'on' : '') + '">' + v + '</button>'; }).join('') + '</div>' +
      '<span>기본 💧</span><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">' + inL('grip', '그립제', '', '7em') + inL('gripMin', '', '분 전', '2.6em', 1) + '<span class="mut">비우면 안 바름</span></div>' +
      '<span>기본 🔥</span><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><div class="vl-sg">' + [0, 10, 15, 20, 30].map(function (m) { return '<button data-tfv="warm" data-v="' + m + '" class="' + (f.warm !== '' && f.warm !== undefined && +f.warm === m ? 'on' : '') + '">' + (m ? m + '분' : '없음') + '</button>'; }).join('') + '</div>' + inL('warm', '워머', '분', '2.6em', 1) + inL('warmT', '온도', '℃', '2.6em', 1) + '</div>' +
      '<span>색</span><div class="tcols">' + TCOL.map(function (c) { return '<button data-tfv="col" data-v="' + c + '" class="' + (f.col === c ? 'on' : '') + (used[c] ? ' used' : '') + '" style="background:' + c + '"></button>'; }).join('') + '</div>' +
      '<span>메모</span><div>' + inp('note', '예: 글루 11/20') + '</div></div>' +
      '<div class="tfb">' + (f.id ? '<button class="tbtn vl-tdel" data-tdel="1" style="margin-right:auto">✕ 이 타이어 삭제</button>' : '') + '<button class="tbtn o" data-tfs="1">저장</button>' + (f.id ? '' : '<button class="tbtn" data-tfs="2">저장 + 하나 더 (#' + (+f.no + 1) + ')</button>') + '</div></div>';
  }
  function tFormNew(base) {
    var used = {}; tires().forEach(function (t) { if (!t.ret) used[t.col] = 1; });
    var f = base ? JSON.parse(JSON.stringify(base)) : { mk: '', nm: '', cp: '', wh: '', ins: '', ax: '앞뒤 같은 세트', grip: '', gripMin: '', warm: '', warmT: '', note: '' };
    delete f.id; delete f.ret; f.col = TCOL.filter(function (c) { return !used[c]; })[0] || TCOL[tires().length % 8]; f.no = tNextNo(f.mk, f.nm, f.cp); return f;
  }
  function tFormSave(more) {
    var f = tForm; if (!f || !(f.mk || f.nm)) return false;
    tSnap();
    ['mk'].forEach(function (k) { f[k] = tCanon(k, f[k]); }); ['nm', 'cp', 'wh'].forEach(function (k) { f[k] = tCanon(k, f[k], f.mk); });
    f.no = +f.no || tNextNo(f.mk, f.nm, f.cp);
    if (f.id) { var t = tireById(f.id); Object.keys(f).forEach(function (k) { t[k] = f[k]; }); }
    else { f.id = 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); f.from = todayS(); tires().push(f); cfg.tireSel = f.id; }
    save();
    tForm = more ? (function () { var n = tFormNew(f); n.no = tNextNo(f.mk, f.nm, f.cp); return n; })() : null;
    return f.id;
  }
  function tNowS() { var d = new Date(), p = function (n) { return ('0' + n).slice(-2); }; return ymd(d) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()); }
  /* the tire for the next session of an owner: latest assignment (incl. "from the next session") + what carries on */
  /* v3.2.72 (A): the tire's own 💧 · 🔥 defaults are one tap away — never put in by themselves */
  function tDefBtn(t, at) {
    if (!t || !(t.grip || (t.warm !== undefined && t.warm !== '' && +t.warm > 0))) return '';
    var w = t.warm !== undefined && t.warm !== '' && +t.warm > 0 ? '🔥 ' + (+t.warm) + '분' + (t.warmT ? ' ' + esc(t.warmT) + '℃' : '') : '', g = t.grip ? '💧 ' + esc(t.grip) + (t.gripMin ? ' ' + esc(t.gripMin) + '분 전' : '') : '';
    return '<div class="tb2"><span>⭐</span><button class="tbtn" ' + at + '="1" data-tdt="' + esc(t.id) + '" title="이 타이어에 적어 둔 기본값을 이 세션에만">이 타이어 기본 · ' + [g, w].filter(Boolean).join(' · ') + '</button></div>';
  }
  function tNext(owner, rs, TL) {
    var last = rs.filter(function (r) { return tOwner(r[1]) === owner; }).sort(function (a, b) { return a[4] < b[4] ? -1 : 1; }).pop(), lx = last ? TL[last[0]] : null;
    var ex = (cfg.tireOf || {})[owner] || {}, pend = null; Object.keys(ex).forEach(function (k) { if (k.slice(0, 2) === 'n:' && (!last || ex[k].at > last[4]) && (!pend || ex[k].at > pend.at)) pend = { k: k, t: ex[k].t, at: ex[k].at }; });
    var tid = pend ? (pend.t === '~' ? '' : pend.t) : lx && lx.t || '', k = 1; if (tid && lx && lx.t === tid) k = lx.k + 1; else if (tid) k = (tUseC[tid] || 0) + 1;
    var nx = ((cfg.tirePrep || {})[owner] || {}).next, nxOn = nx && (!last || nx.at > last[4]);
    var prev = ''; if (lx) { if (pend && lx.t && lx.t !== tid) prev = lx.t; else prev = lx.prev && lx.prev !== lx.t ? lx.prev : ''; }
    return { last: last, lx: lx, t: tid, k: k, pend: pend, prev: prev, g: nxOn && nx.g !== undefined ? +nx.g : 0, w: nxOn && nx.w !== undefined && nx.w !== '' ? +nx.w : null, wt: '' };   /* v3.2.72: 🔥 no longer carried to the next session */
  }
  function tNowLine(owner, rs, TL, pit) {
    var N = tNext(owner, rs, TL), t = tireById(N.t), pv = tireById(N.prev), act = tires().filter(function (q) { return !q.ret; });
    var nmP = N.pend && N.pend.t === '~' ? ((cfg.tireOf || {})[owner] || {})[N.pend.k] || {} : null;
    var h = '<div class="vl-tnow" data-tow="' + esc(owner) + '" data-tlast="' + esc(N.last ? N.last[4] : '') + '" data-tsh="' + esc(nmP ? '📝 ' + (nmP.nm || '이름만') : t ? tShort(t) + (rs.length ? ' · ' + N.k + '회' : '') : '') + '"><span class="tnl">🛞 ' + (N.pend ? '다음 세션 타이어' : '지금 타이어') + '</span>' + (nmP ? '<span class="vl-tc nmo">📝 ' + esc(tNmTxt(nmP) || '이름만 기록') + '</span>' : t ? tChip(t, tFull(t) + (rs.length ? ' · ' + N.k + '회' : '')) : '<span class="mut">없음</span>') +
      (N.lx || N.g || (N.w !== null && N.w !== undefined) ? prepChips({ g: N.g, gn: '', w: N.w, wt: N.wt }, pit) : '') +
      '<span class="tnb">' + (pv && !pit ? '<button class="tbtn" data-tnset="' + esc(pv.id) + '">⇄ 바로 전 ' + esc(tShort(pv)) + '</button>' : '') + '<button class="tbtn" data-tnext="1">' + (pit ? '🛞 바꾸기' : '다음 세션부터 바꾸기') + '</button>' + (pit ? '' : '<button class="tbtn" data-trec="1">💡 추천 보기</button>') + '</span></div>';
    if (tPick === 'next') h += '<div class="vl-tblk tnx" data-tow="' + esc(owner) + '" data-tlast="' + esc(N.last ? N.last[4] : '') + '"><div class="tpk">' + (t ? '<button data-tnset="' + esc(t.id) + '" class="on">' + tChip(t, '그대로 ' + tShort(t)) + '</button>' : '') + (pv ? '<button data-tnset="' + esc(pv.id) + '">' + tChip(pv, '⇄ 바로 전 ' + tShort(pv)) + '</button>' : '') +
      act.filter(function (q) { return q !== t && q !== pv; }).map(function (q) { return '<button data-tnset="' + esc(q.id) + '">' + tChip(q, tShort(q)) + '<small>' + tUseN(q.id) + '</small></button>'; }).join('') + '<button data-tnset="~"><span class="vl-tc nmo">📝 이름만 기록</span><small>번호 없이 패턴 · 컴파운드만</small></button><button data-tnew="1" class="o">＋ 새 타이어</button></div>' + (N.pend && N.pend.t === '~' ? tNmFields(owner, N.pend.k, ((cfg.tireOf || {})[owner] || {})[N.pend.k] || {}) : '') +
      '<div class="tb2"><span>💧</span><div class="vl-sg"><button data-tng="0" class="' + (!N.g ? 'on' : '') + '">안 바름</button><button data-tng="1" class="' + (N.g ? 'on' : '') + '">바름</button></div></div>' +
      '<div class="tb2"><span>🔥</span><div class="vl-sg">' + [0, 10, 15, 20, 30].map(function (m) { return '<button data-tnw="' + m + '" class="' + (N.w === m ? 'on' : '') + '">' + (m ? m + '분' : '없음') + '</button>'; }).join('') + '</div></div>' + tDefBtn(t, 'data-tndef') + '<div class="tb3">다음 세션에 적용 · 💧 · 🔥 그 세션만(안 고르면 안 함) · 타이어는 이어짐</div></div>';
    return h;
  }
  function tUndoH() { if (!tUndo || Date.now() - tUndoT > 5000) return ''; setTimeout(function () { var u = root.querySelectorAll('.vl-tundo'); for (var i = 0; i < u.length; i++) if (Date.now() - tUndoT >= 4900) u[i].parentNode.removeChild(u[i]); }, 5100); return '<div class="vl-tundo"><span>저장했어요</span><button data-tundo="1">↶ 되돌리기</button></div>'; }
  function tDoUndo() { if (!tUndo) return; var o = JSON.parse(tUndo); cfg.tires = o.a; cfg.tireOf = o.b; cfg.tirePrep = o.c; tUndo = null; save(); }
  /* tire actions shared by the practice records (#vl_pres) and the Pit live card (#vl_pitire); true = handled */
  function tClick(e, rer) {
    var q = function (s) { return e.target.closest && e.target.closest(s); }, a = function (el, k) { return el.getAttribute(k); }, el, blk = q('.vl-tblk'), nw = q('[data-tow]'), ow = nw ? a(nw, 'data-tow') : '';
    var tl0 = (q('[data-tlast]') || { getAttribute: function () { return ''; } }).getAttribute('data-tlast') || '', nAt = tNowS() > tl0 ? tNowS() : tl0 + '~';   /* "from the next session": after the last session we have, even if the clock says earlier */
    if ((el = q('[data-tgt]')) && q('tr[data-tow][data-psid]')) { tPrep(ow, q('tr[data-tow][data-psid]').getAttribute('data-psid'), 'g', el.classList.contains('on') ? 0 : 1); rer(); return true; }   /* 💧 in the session list: toggle right there */
    if ((el = q('[data-tundo]'))) { tDoUndo(); rer(); return true; }
    if ((el = q('[data-tnv]'))) { var nb = q('.vl-tnm'); tNmSet(nb.getAttribute('data-tow'), nb.getAttribute('data-tnk'), el.getAttribute('data-tnv'), el.getAttribute('data-v')); rer(); return true; }
    if (q('.vl-tnm')) return true;
    if ((el = q('[data-tpby]'))) { cfg.tpBy = el.getAttribute('data-tpby'); save(); rer(); return true; }
    if ((el = q('[data-tpk]'))) { var kk = el.getAttribute('data-tpk'); cfg.tpOpen = cfg.tpOpen === kk ? '' : kk; rer(); return true; }
    if ((el = q('[data-tax]'))) { cfg.tireAx = el.getAttribute('data-tax'); save(); rer(); return true; }
    if ((el = q('[data-trace]'))) { cfg.tireRace = el.getAttribute('data-trace'); save(); rer(); return true; }
    if ((el = q('[data-ptab]'))) { if (a(el, 'data-ptab') === 'tire' && lxTire()) { setTab('tire'); return true; } cfg.pxTab = a(el, 'data-ptab'); tPick = ''; save(); rer(); return true; }
    if ((el = q('[data-trec]'))) { if (lxTire()) { setTab('tire'); return true; } cfg.pxTab = 'tire'; save(); rer(); return true; }
    if ((el = q('[data-tnext]'))) { tPick = tPick === 'next' ? '' : 'next'; rer(); return true; }
    if ((el = q('[data-tnset]'))) { var nk = Object.keys(((cfg.tireOf || {})[ow]) || {}).filter(function (k) { return k.slice(0, 2) === 'n:' && cfg.tireOf[ow][k].at > tl0; }); tSnap(); cfg.tireOf = cfg.tireOf || {}; var om = cfg.tireOf[ow] = cfg.tireOf[ow] || {}; nk.forEach(function (k) { delete om[k]; }); om['n:' + Date.now().toString(36)] = { t: a(el, 'data-tnset'), at: nAt }; save(); tPick = ''; rer(); return true; }
    if ((el = q('[data-tndef]'))) { var tdn = tireById(a(el, 'data-tdt')) || {}; cfg.tirePrep = cfg.tirePrep || {}; var md = cfg.tirePrep[ow] = cfg.tirePrep[ow] || {}; tSnap(); var nd = md.next && md.next.at > tl0 && !md.next.sid ? md.next : null; if (!nd) { if (md.next && md.next.at) { var od = md.next; delete od.sid; md['n:' + od.at] = od; } nd = md.next = {}; } nd.at = nAt; if (tdn.grip) { nd.g = 1; nd.gn = tdn.grip; if (tdn.gripMin) nd.gm = tdn.gripMin; } if (+tdn.warm > 0) { nd.w = +tdn.warm; if (tdn.warmT) nd.wt = tdn.warmT; } save(); rer(); return true; }
    if ((el = q('[data-tng]')) || (el = q('[data-tnw]'))) { cfg.tirePrep = cfg.tirePrep || {}; var mm = cfg.tirePrep[ow] = cfg.tirePrep[ow] || {}; tSnap(); var nx = mm.next && mm.next.at > tl0 && !mm.next.sid ? mm.next : null; if (!nx) { if (mm.next && mm.next.at) { var old = mm.next; delete old.sid; mm['n:' + old.at] = old; } nx = mm.next = {}; } nx.at = nAt;   /* v3.2.68: the old setting already used by a session is kept (it was thrown away → past sessions changed) */ if (el.hasAttribute('data-tng')) nx.g = +a(el, 'data-tng'); else nx.w = +a(el, 'data-tnw'); save(); rer(); return true; }
    if ((el = q('[data-tnew]'))) { tForm = tFormNew(); if (blk && a(blk, 'data-tsid')) tForm.as = { ow: ow, sid: a(blk, 'data-tsid'), at: a(blk, 'data-tat') }; else if (ow) tForm.as = { ow: ow, sid: 'n:' + Date.now().toString(36), at: tNowS() }; cfg.pxTab = 'tire'; tPick = ''; save(); rer(); return true; }
    if (blk && a(blk, 'data-tsid')) {
      var sid = a(blk, 'data-tsid'), at = a(blk, 'data-tat');
      if ((el = q('[data-tpick]'))) { tPick = tPick === sid ? '' : sid; rer(); return true; }
      if ((el = q('[data-tset]'))) { tSet(ow, sid, at, a(el, 'data-tset')); tPick = ''; rer(); return true; }
      if ((el = q('[data-tdef]'))) { var tx = tireById(a(el, 'data-tdt')) || {}; if (tx.grip) tPrep(ow, sid, 'g', 1); else tPrep(ow, sid, 'w', +tx.warm); var pp = cfg.tirePrep[ow][sid]; if (tx.grip) { pp.gn = tx.grip; if (tx.gripMin) pp.gm = tx.gripMin; } if (+tx.warm > 0) { pp.w = +tx.warm; if (tx.warmT) pp.wt = tx.warmT; } tSave(); rer(); return true; }
      if ((el = q('[data-tg]'))) { tPrep(ow, sid, 'g', +a(el, 'data-tg')); rer(); return true; }
      if ((el = q('[data-tw]'))) { tPrep(ow, sid, 'w', +a(el, 'data-tw')); rer(); return true; }
      if (q('input')) return true;
      return true;
    }
    if ((el = q('[data-ttc]'))) { tPick = a(el, 'data-ttc'); return false; }   /* the tire cell of a session row: pick the row + open its picker */
    if ((el = q('[data-tf]'))) { cfg.tireF = a(el, 'data-tf'); save(); rer(); return true; }
    if ((el = q('[data-tsel]'))) { cfg.tireSel = a(el, 'data-tsel'); save(); rer(); return true; }
    if ((el = q('[data-tgmm]'))) { cfg.tgM = a(el, 'data-tgmm'); save(); rer(); return true; }
    if ((el = q('[data-pjd]'))) { cfg.projMin = Math.max(1, Math.min(60, (+cfg.projMin || 5) + +a(el, 'data-pjd'))); cfg.tgM = 'pj'; save(); rer(); return true; }
    if ((el = q('[data-tcmp]'))) { var c = cfg.tireCmp = (cfg.tireCmp || []).slice(), id = a(el, 'data-tcmp'), i = c.indexOf(id); if (i < 0) c.push(id); else c.splice(i, 1); save(); rer(); return true; }
    var T0 = tireById(cfg.tireSel);
    if ((el = q('[data-tdel]'))) { var did = (tForm && tForm.id) || (T0 && T0.id); if (!did) return true; if (!tUsedN(did)) { tDelete(did); } else tDelAsk = did; rer(); return true; }
    if ((el = q('[data-tdelok]'))) { tDelete(tDelAsk); tDelAsk = ''; rer(); return true; }
    if ((el = q('[data-tdelret]'))) { var tr0 = tireById(tDelAsk); if (tr0) { tSnap(); tr0.ret = todayS(); tSave(); } tDelAsk = ''; tForm = null; rer(); return true; }
    if ((el = q('[data-tdelno]'))) { tDelAsk = ''; rer(); return true; }
    if ((el = q('[data-tedit]')) && T0) { tForm = JSON.parse(JSON.stringify(T0)); rer(); return true; }
    if ((el = q('[data-tdup]')) && T0) { tForm = tFormNew(T0); rer(); return true; }
    if ((el = q('[data-tret]')) && T0) { tSnap(); T0.ret = T0.ret ? 0 : todayS(); save(); rer(); return true; }
    if ((el = q('[data-tlib]'))) { cfg.tireLib = a(el, 'data-tlib') !== '0'; save(); rer(); return true; }
    if ((el = q('[data-tmgo]'))) { var from = a(el, 'data-tmgo'), sel = root.querySelector('select[data-tmerge="' + from + '"]'), to = sel && sel.value; if (to) { var tm = tires().filter(function (t) { return nmKey(t.mk) === to; })[0]; tSnap(); tires().forEach(function (t) { if ((nmKey(t.mk) || '-') === from) t.mk = tm ? tm.mk : t.mk; }); save(); rer(); } return true; }
    if (tForm && (el = q('[data-tfv]'))) { var k2 = a(el, 'data-tfv'); tForm[k2] = a(el, 'data-v'); if (!tForm.id && /^(mk|nm|cp)$/.test(k2)) tForm.no = tNextNo(tForm.mk, tForm.nm, tForm.cp); rer(); return true; }
    if (tForm && (el = q('[data-tfx]'))) { tForm = null; rer(); return true; }
    if (!q('button,input,select,a,[data-tgt],[data-psid]') && (el = q('[data-tnx]'))) { var nx = a(el, 'data-tnx'); tNx = tNx === nx ? '' : nx; rer(); return true; }
    if (tForm && (el = q('[data-tfs]'))) { var as = tForm.as, more = a(el, 'data-tfs') === '2'; delete tForm.as; var nid = tFormSave(more); if (nid && as) tSet(as.ow, as.sid, as.at, nid); if (!nid) { tForm.as = as; var mi = root.querySelector('[data-tfi="mk"]'); if (mi) mi.focus(); } rer(); return true; }
    return false;
  }
  function tChange(e, rer) {
    var t = e.target, a = function (k) { return t.getAttribute(k); }, blk = t.closest && t.closest('.vl-tblk');
    if (t.hasAttribute && t.hasAttribute('data-tnf')) { if (e.type === 'change') { var nb = t.closest('.vl-tnm'); tNmSet(nb.getAttribute('data-tow'), nb.getAttribute('data-tnk'), a('data-tnf'), t.value); rer(); } return; }
    if (tForm && t.hasAttribute('data-tfi')) { var k = a('data-tfi'); tForm[k] = t.value; if (!tForm.id && /^(mk|nm|cp)$/.test(k)) tForm.no = tNextNo(tForm.mk, tForm.nm, tForm.cp); if (e.type === 'change') rer(); return; }
    if (e.type !== 'change' || !blk || !blk.getAttribute('data-tsid')) return;
    var ow = blk.getAttribute('data-tow'), sid = blk.getAttribute('data-tsid'), m = { 'data-tgn': 'gn', 'data-tgm': 'gm', 'data-twt': 'wt', 'data-tmemo': 'memo', 'data-twm': 'w' };
    Object.keys(m).forEach(function (k) { if (t.hasAttribute(k)) { var v = t.value.trim(); tPrep(ow, sid, m[k], m[k] === 'w' ? (v === '' ? null : +v || 0) : v); rer(); } });
  }
  /* Pit · practice live: the picked driver's tire, changed for the next session from here */
  var tLiveH = '';
  function updTireLive() {
    var bx = $('vl_pitire'); if (!bx) return;
    var me = myName(), on = root.classList.contains('vl-pit') && me && isPractice(SC()) && (tires().length || cfg.tireOf);
    if (!on) { if (tLiveH) { bx.innerHTML = ''; tLiveH = ''; } return; }
    var rs = tMerge((prac.rows || []).filter(function (r) { return pKey(r[1]) === pKey(me); }).concat(mrRows(me)), tRecRows(pKey(me))), TL = tAll(rs);   /* v3.2.67: saved sessions too (cfg.tireSess, synced) — same count as LAP X */ tUseC = {}; rs.forEach(function (r) { var x = TL[r[0]]; if (x && x.t) tUseC[x.t] = (tUseC[x.t] || 0) + 1; });
    var last = rs.slice().sort(function (a, b) { return a[4] < b[4] ? -1 : 1; }).pop(), ow = last ? tOwner(last[1]) : tOwner(me);
    var h = tNowLine(ow, rs, TL, true) + tUndoH();
    if (h !== tLiveH) { bx.innerHTML = h; tLiveH = h; }
  }
  /* PC · iPad: the live lap table fits under the cards on one screen and scrolls inside */
  function lxlFit() {
    try {
      var c = $('vl_lxl').firstElementChild, b = $('vl_body'); if (!c) return;
      if (!root.classList.contains('vl-lx') || root.classList.contains('vl-pit')) { c.style.maxHeight = ''; return; }
      var top = c.getBoundingClientRect().top - b.getBoundingClientRect().top + b.scrollTop;
      c.style.maxHeight = '';   /* 2026-11-27: back to the full list (no inner scroll) */
    } catch (e) {}
  }
  /* ---------- 👥 연습 기록 · 선수를 안 골랐을 때: 그날 모든 선수 베스트 · Top 3 · N분 예상, 제목 눌러 정렬 (v3.2.77) ---------- */
  var pall = { day: '', seq: 0, busy: '', done: 0, all: 0, t: 0 };
  function pallPjv(p) { return p ? p.n * 1e6 - p.t : -1e12; }
  function pallDays() { var D = {}; (prac.rows || []).forEach(function (r) { var d = String(r[4] || '').slice(0, 10); if (d) (D[d] = D[d] || []).push(r); }); return D; }
  function pallRows(dr) {
    var G = {}, order = [];
    dr.forEach(function (r) {
      var x = splitName(r[1]); if (!x.p) return;
      var k = pKey(x.p) + '|' + x.c.toLowerCase(), g = G[k];
      if (!g) { g = G[k] = { p: x.p, c: x.c, n: 0, l: 0, b: NaN, bt: '', t3: NaN, pj: null, wt: 0, wp: 0 }; order.push(k); }
      g.n++; g.l += +r[5] || 0;
      var f = secs(r[7]); if (f > 0 && !(g.b <= f)) { g.b = f; g.bt = String(r[4] || '').slice(11, 16); }
      var t = pc.t3[r[0]]; if (t === undefined) g.wt++; else { var tv = secs(t); if (tv > 0 && !(g.t3 <= tv)) g.t3 = tv; }
      var pj = projOf(r[0]); if (pj === undefined) g.wp++; else if (pj && pallPjv(pj) > pallPjv(g.pj)) g.pj = pj;
    });
    return order.map(function (k) { return G[k]; });
  }
  function pallPjS(p, short) { if (!p) return '-'; var m = Math.floor(p.t / 60), r = p.t - m * 60; return (p.est ? '≈' : '') + p.n + '/' + m + ':' + (r < 10 ? '0' : '') + (short ? r.toFixed(1) : r.toFixed(3)); }
  function pallHtml() {
    var pit = root.classList.contains('vl-pit'), D = pallDays(), dl = Object.keys(D).sort().reverse(); if (!dl.length) return '';
    if (dl.indexOf(pall.day) < 0) pall.day = dl[0];
    var G = pallRows(D[pall.day]), K = cfg.pallK || 'b', S = cfg.pallD === -1 ? -1 : 1, pm = +cfg.projMin || 5, today = pall.day === todayS();
    var val = { s: function (g) { return -g.n; }, l: function (g) { return -g.l; }, b: function (g) { return g.b > 0 ? g.b : null; }, t: function (g) { return g.t3 > 0 ? g.t3 : null; }, p: function (g) { return g.pj ? -pallPjv(g.pj) : null; } };
    if (!val[K] && K !== 'n') K = 'b';
    G.sort(function (a, b) {
      if (K === 'n') return S * nmSort(a.p, b.p) || nmSort(a.c, b.c);
      var x = val[K](a), y = val[K](b);
      if (x === null || y === null) return ((x === null) - (y === null)) || nmSort(a.p, b.p);
      return S * (x - y) || nmSort(a.p, b.p);
    });
    var mb = Infinity, mt = Infinity, mp = -1e12;
    G.forEach(function (g) { if (g.b > 0 && g.b < mb) mb = g.b; if (g.t3 > 0 && g.t3 < mt) mt = g.t3; if (g.pj && pallPjv(g.pj) > mp) mp = pallPjv(g.pj); });
    var th = function (k, t, c) { var on = K === k; return '<th data-pak="' + k + '" class="' + (c || '') + (on ? ' on' : '') + '">' + t + (on ? ' ' + (S > 0 ? '▲' : '▼') : '') + '</th>'; };
    var W = '<span class="vl-pw">…</span>';
    var rows = G.map(function (g, i) {
      return '<tr data-pan="' + esc(g.p) + '">' + (pit ? '' : '<td class="vl-prk">' + (i + 1) + '</td>') + '<td class="vl-pl vl-pnm"><b>' + (isFav(g.p) ? '<span class="vl-pst">★</span> ' : '') + esc(g.p) + '</b>' + (g.c ? (pit ? '<span class="vl-pcr">' + esc(g.c) + '</span>' : ' <span class="vl-pcr">(' + esc(g.c) + ')</span>') : '') + '</td>' +
        (pit ? '' : '<td class="vl-psc">' + g.n + '</td><td>' + g.l + '</td>') +
        '<td' + (g.b === mb ? ' class="vl-p1"' : '') + '>' + (g.b > 0 ? fmtS(g.b) : '-') + (pit || !g.bt ? '' : ' <span class="vl-pcr">' + esc(g.bt) + '</span>') + '</td>' +
        '<td' + (g.t3 === mt ? ' class="vl-p1"' : '') + '>' + (g.t3 > 0 ? fmtS(g.t3) : g.wt ? W : '-') + '</td>' +
        '<td class="vl-ppj' + (g.pj && pallPjv(g.pj) === mp ? ' vl-p1' : '') + '">' + (g.pj ? pallPjS(g.pj, pit) : g.wp ? W : '-') + '</td></tr>';
    }).join('');
    var days = '';
    if (dl.length > 1) {
      var near = dl.slice(0, pit ? 4 : 7), more = dl.slice(near.length);
      days = '<span class="vl-pady">' + near.map(function (d) { return '<button data-paday="' + d + '" class="' + (d === pall.day ? 'on' : '') + '">' + (d === todayS() ? '오늘' : pdate(d).slice(0, pit ? 5 : 9)) + '</button>'; }).join('') +
        (more.length ? '<select data-padsel="1"><option value="">더 앞 날짜 ' + more.length + '일</option>' + more.map(function (d) { return '<option value="' + d + '"' + (d === pall.day ? ' selected' : '') + '>' + pdate(d) + '</option>'; }).join('') + '</select>' : '') + '</span>';
    }
    var busy = pall.busy === pall.day && pall.all, pg = busy ? '<div class="vl-pall-pg"><i style="width:' + Math.round(pall.done / pall.all * 100) + '%"></i></div>' : '';
    return '<div class="vl-pall-c"><h5>👥 ' + (today ? '오늘 ' : '') + '모든 선수 · ' + G.length + '명' + (dl.length > 1 ? '' : ' <small>' + pdate(pall.day) + '</small>') + days +
      '<span class="pjc"><button data-pjm="-1">−</button><input type="number" class="pjin" min="1" max="60" step="1" value="' + pm + '">분<button data-pjm="1">+</button></span><small>' + (pit ? '제목을 눌러 정렬' : '제목을 눌러 정렬 · 줄을 누르면 그 선수') + '</small></h5>' + pg +
      '<div><table class="vl-pall"><thead><tr>' + (pit ? '' : '<th class="vl-prk">#</th>') + th('n', '선수', 'vl-pl') + (pit ? '' : th('s', '세션') + th('l', '랩')) + th('b', '베스트') + th('t', 'Top 3') + th('p', pm + '분 예상') + '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="vl-pnote">' + (busy ? 'Top 3 · 예상 불러오는 중… ' + pall.done + '/' + pall.all + ' 세션 (베스트는 바로)' : '보라 = 그 칸 1등 · Top 3 = 연속 3랩 합 · 예상 = 그날 세션 중 가장 좋은 ' + pm + '분 랩/시간(≈ = 세션이 ' + pm + '분보다 짧아 추정)' + ((cfg.favs || []).length ? ' · ★ 즐겨찾기' : '')) + '</div></div>';
  }
  function pallOn() { return lxP() && !myName() && cfg.tab === 'prac' && prac.rows.length; }
  function pallDraw(load) {
    var box = $('vl_pres'); if (!box || !lxP() || myName() || !prac.rows.length) return;
    box.innerHTML = pallHtml(); pall.t = Date.now();
    if (load) pallLoad();
  }
  function pallLoad() {
    var D = pallDays(), day = pall.day, dr = D[day] || []; if (pall.busy === day) return;
    var need = dr.filter(function (r) { return pc.t3[r[0]] === undefined || pc.laps[r[0]] === undefined; }).map(function (r) { return r[0]; });
    if (!need.length) return;
    var seq = ++pall.seq; pall.busy = day; pall.done = 0; pall.all = need.length; pallDraw();
    pool(need, 4, function (id) { if (seq !== pall.seq) return; return pcFetch(id); }, function (n) {
      if (seq !== pall.seq) return; pall.done = n;
      if (Date.now() - pall.t > 1200 && pallOn()) pallDraw();
    }).then(function () {
      if (seq !== pall.seq) return;
      pall.busy = ''; pall.all = 0; pcSave(); if (pallOn()) pallDraw();
    });
  }
  $('vl_pres').addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('.vl-pall-c')) return;
    var h = e.target.closest('[data-pak]'), d = e.target.closest('[data-paday]'), r = e.target.closest('tr[data-pan]');
    if (h) { var k = h.getAttribute('data-pak'); if ((cfg.pallK || 'b') === k) cfg.pallD = cfg.pallD === -1 ? 1 : -1; else { cfg.pallK = k; cfg.pallD = 1; } save(); pallDraw(); }
    else if (d) { pall.day = d.getAttribute('data-paday'); if (pall.busy && pall.busy !== pall.day) { pall.seq++; pall.busy = ''; } pallDraw(true); }
    else if (r) { var n = r.getAttribute('data-pan'); if (root.classList.contains('vl-pit')) ppPick(n, true); else { setPerson(n); try { pracAnalyze(); } catch (e2) {} } }
  });
  $('vl_pres').addEventListener('change', function (e) {
    var t = e.target; if (!t.getAttribute || !t.getAttribute('data-padsel') || !t.value) return;
    pall.day = t.value; if (pall.busy && pall.busy !== pall.day) { pall.seq++; pall.busy = ''; } pallDraw(true);
  });
  function renderPracLx(name, rows) {
    var box = $('vl_pres');
    if (!name) { prac.sum = ''; if (prac.rows.length) { pallDraw(true); return; } box.innerHTML = ''; return; }
    var pit = root.classList.contains('vl-pit'), pk0 = pKey(name);
    var mine0 = rows.filter(function (r) { return pKey(r[1]) === pk0; }), cars = {}, carN = {};
    mine0.forEach(function (r) { var c = splitName(r[1]).c, ck = c.toLowerCase(); if (!c) return; cars[ck] = cars[ck] || c; carN[ck] = (carN[ck] || 0) + 1; });
    var ckeys = Object.keys(cars), CAR = cars[cfg.car] ? cfg.car : '';   /* the car picked here or in 대회 결과 */
    var carBar = ckeys.length > 1 || (ckeys.length === 1 && CAR) ? '<div class="px-cars"><span>차</span><button class="px-car' + (!CAR ? ' on' : '') + '" data-pcar="">전체 <small>' + mine0.length + '</small></button>' + ckeys.map(function (k) { return '<button class="px-car' + (CAR === k ? ' on' : '') + '" data-pcar="' + esc(k) + '" data-pcd="' + esc(cars[k]) + '">' + esc(cars[k]) + ' <small>' + carN[k] + '</small></button>'; }).join('') + '</div>' : (ckeys.length === 1 ? '<div class="px-cars"><span>차</span><button class="px-car on" data-pcar="">' + esc(cars[ckeys[0]]) + ' <small>' + mine0.length + '</small></button></div>' : '');
    var showCar = ckeys.length > 1 && !CAR;
    var my = mine0.filter(function (r) { return !CAR || splitName(r[1]).c.toLowerCase() === CAR; }).sort(function (a, b) { return a[4] < b[4] ? -1 : 1; }), days = {};
    my.forEach(function (r) { var d = r[4].slice(0, 10); (days[d] = days[d] || []).push(r); });
    var dl = Object.keys(days).sort().reverse(); if (!dl.length) { box.innerHTML = '<div class="vl-pnone">이 기간에 ' + esc(name) + ' 선수의 연습 기록이 없어요.</div>'; return; }
    if (dl.indexOf(pxs.day) < 0) pxs.day = dl[0];
    var dr = days[pxs.day], S = pstats(dr), all = pstats(my), C = lapCols();
    var races0 = mrRows(name).filter(function (r) { return pKey(r[1]) === pk0; }), racesC = races0.filter(function (r) { return !CAR || splitName(r[1]).c.toLowerCase() === CAR; }), allT = mine0.concat(races0);
    var TL = tAll(allT); tUseC = {}; allT.forEach(function (r) { var x = TL[r[0]]; if (x && x.t) tUseC[x.t] = (tUseC[x.t] || 0) + 1; });
    var ptab = '<div class="px-seg vl-ptab"><button data-ptab="ses" class="' + (cfg.pxTab !== 'tire' ? 'on' : '') + '">📊 세션</button><button data-ptab="tire" class="' + (cfg.pxTab === 'tire' ? 'on' : '') + '">🛞 타이어 ' + tires().filter(function (t) { return !t.ret; }).length + '</button></div>';
    var tRows = tMerge(mine0.concat(races0), tRecRows(pk0)).sort(function (a, b) { return a[4] < b[4] ? -1 : 1; }), tVis = CAR ? function (r) { return splitName(r[1]).c.toLowerCase() === CAR; } : null;
    if (cfg.pxTab === 'tire' && lxTire()) cfg.pxTab = 'ses';
    if (cfg.pxTab === 'tire') { box.innerHTML = (pit ? '<div class="vl-plx pit">' + carBar + ptab + renderTireTab(name, tRows, true, tVis) + '</div>' : carBar + ptab + renderTireTab(name, tRows, false, tVis)) + tUndoH(); oneFit(box); return; }
    var nowL = tNowLine(tOwner(my[my.length - 1][1]), allT, TL, pit);
    prac.sum = name + (CAR ? ' (' + cars[CAR] + ')' : '') + ' · 연습한 날 ' + dl.length + '일 · 세션 ' + my.length + '개 · 총 ' + all.laps + '랩 · 총 ' + hms(all.time);
    if (prac.sum && !prac.aBusy) pstat(prac.sum);
    var older = dl.filter(function (d) { return d < pxs.day; }), prevS = older.length ? pstats(days[older[0]]) : null;
    var befBest = pstats([].concat.apply([], older.map(function (d) { return days[d]; }))).best;
    var bestEm = !(S.best > 0) ? '' : befBest > 0 ? (S.best < befBest - 0.0005 ? '<em class="up">▲ ' + (befBest - S.best).toFixed(3) + ' 기간 최고</em>' : '<em>기간 최고 ' + fmtS(all.best) + '</em>') : '<em>이 기간 첫 연습</em>';
    var avgEm = prevS && prevS.med > 0 && S.med > 0 ? (S.med < prevS.med ? '<em class="up">▲ ' + (prevS.med - S.med).toFixed(3) + ' 지난번보다</em>' : '<em class="dn">▼ ' + (S.med - prevS.med).toFixed(3) + ' 지난번보다</em>') : '<em>&nbsp;</em>';
    var idxOf = function (id) { for (var i = 0; i < dr.length; i++) if (dr[i][0] === id) return i + 1; return 0; };
    var kp = '<div class="px-kp">' +
      '<div><small>베스트 (' + pdate(pxs.day).slice(0, 5) + ')</small><b style="color:' + C.B + '">' + fmtS(S.best) + '</b>' + bestEm + '</div>' +
      '<div><small>Top 3 연속</small><b>' + (S.t3 > 0 ? fmtS(S.t3) : '-') + '</b><em>' + (S.t3Id ? '세션 ' + idxOf(S.t3Id) : '&nbsp;') + '</em></div>' +
      '<div><small>가운데값 랩</small><b>' + (S.med > 0 ? fmtS(S.med) : '-') + '</b>' + avgEm + '</div>' +
      '<div><small>총 랩 · 주행</small><b>' + S.laps + '</b><em>' + hms(S.time) + '</em></div></div>';
    /* best + average lines: days (oldest → newest) and, on wide screens, the sessions of the picked day next to it */
    var bavSvg = function (labs, ser, W2, mark, ids) {
      var H = half ? 170 : 180, L = 52, R = 14, T = 14, B = 26, ys = [], tr = '';
      ser.forEach(function (x) { if (x.best > 0) ys.push(x.best); if (x.avg > 0) ys.push(x.avg); });
      if (!ys.length) return '';
      var y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), pd = Math.max((y1 - y0) * 0.12, 0.05); y0 -= pd; y1 += pd;
      var X = function (i) { return labs.length > 1 ? L + i / (labs.length - 1) * (W2 - L - R) : (L + W2 - R) / 2; }, Y = function (v) { return T + (v - y0) / (y1 - y0) * (H - T - B); };
      for (var k = 0; k <= 3; k++) { var yv = y0 + (y1 - y0) * k / 3; tr += '<line x1="' + L + '" x2="' + (W2 - R) + '" y1="' + Y(yv) + '" y2="' + Y(yv) + '" stroke="#232b40"/><text x="' + (L - 6) + '" y="' + (Y(yv) + 4) + '" fill="#b8c0d0" font-size="12" text-anchor="end">' + yv.toFixed(2) + '</text>'; }
      var step = Math.max(1, Math.ceil(labs.length / Math.max(3, Math.floor(W2 / 95))));
      labs.forEach(function (d, i) { if (i % step === 0 || i === labs.length - 1) tr += '<text x="' + X(i) + '" y="' + (H - 6) + '" fill="#b8c0d0" font-size="12" text-anchor="middle">' + d + '</text>'; });
      [['best', C.B], ['avg', '#ff7a1a']].forEach(function (q) {
        var pts = []; ser.forEach(function (x, i) { if (x[q[0]] > 0) pts.push([X(i), Y(x[q[0]]), i]); });
        if (pts.length > 1) tr += '<path d="' + pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ') + '" fill="none" stroke="' + q[1] + '" stroke-width="3"/>';
        pts.forEach(function (p) { tr += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + (p[2] === mark ? 5.5 : 3.5) + '" fill="' + q[1] + '"' + (ids ? ' data-psid="' + ids[p[2]] + '" style="cursor:pointer"' : '') + '/>'; });
      });
      if (mark >= 0) tr = '<line x1="' + X(mark) + '" x2="' + X(mark) + '" y1="' + T + '" y2="' + (H - B) + '" stroke="#ff7a1a" stroke-dasharray="3 4" opacity=".6"/>' + tr;
      return '<svg viewBox="0 0 ' + W2 + ' ' + H + '">' + tr + '</svg>';
    };
    var keyH = '<small><span style="color:' + C.B + '">━ 베스트</span> · <span style="color:#ff7a1a">━ 평균</span> · 위로 갈수록 빠름</small>';
    var asc = dl.slice().reverse(), half = !pit, W2 = half ? (root.classList.contains('vl-lxmd') ? 440 : 560) : (root.classList.contains('vl-lxmd') ? 520 : 760);
    var trDay = bavSvg(asc.map(function (d) { return d.slice(5).replace('-', '/'); }), asc.map(function (d) { return pstats(days[d]); }), W2, asc.indexOf(pxs.day));
    if (half) keyH = '<small><span style="color:' + C.B + '">━ 베스트</span> · <span style="color:#ff7a1a">━ 평균</span> · 위 = 빠름</small>';
    var trend = '<div class="vl-lxc"><h5>📈 날짜별 베스트 · 평균' + keyH + '</h5>' + (trDay || '<div style="color:#999;padding:10px">기록이 없어요</div>') + '</div>';
    {   /* one value at a time (chips: 베스트 · Top 3 · 평균 · N분 예상). PC · iPad: days | the picked day's sessions side by side; Pit: one of them, picked like 랩 표 | 랩타임 그래프 */
      var GW = half ? W2 : 300;
      var PM = { best: ['베스트', C.B], t3: ['Top 3', '#ffd54a'], med: ['가운데값', '#2ee6d6'], pj: [(+cfg.projMin || 5) + '분 예상', '#7fd4ff'] }, pm = PM[cfg.pgM] ? cfg.pgM : 'best';
      var pjRate = function (r) { var q = projOf(r[0]), T = (+cfg.projMin || 5) * 60; return q && q.t > 0 ? q.n * T / q.t : NaN; };   /* laps in the set minutes (13/5:09.6 → 12.59) */
      var mVal = function (rs) {
        if (pm === 'pj') { var v = NaN; rs.forEach(function (r) { var x = pjRate(r); if (x > 0 && !(v >= x)) v = x; }); return v; }
        return pstats(rs)[pm];
      };
      var mFmt = function (v) { return pm === 'pj' ? v.toFixed(2) + '랩' : pm === 't3' ? fmtS(v) : v.toFixed(2); };
      var mSvg = function (labs, vals, W2, mark, ids) {
        var H = 170, L = pm === 't3' || pm === 'pj' ? 64 : 52, R = 14, T = 16, B = 26, ys = vals.filter(function (v) { return v > 0; }), tr = '';
        if (!ys.length) return '';
        var y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), pd = Math.max((y1 - y0) * 0.12, pm === 'pj' ? 0.1 : 0.05); y0 -= pd; y1 += pd;
        var X = function (i) { return labs.length > 1 ? L + i / (labs.length - 1) * (W2 - L - R) : (L + W2 - R) / 2; };
        var Y = function (v) { var f = (v - y0) / (y1 - y0); return T + (pm === 'pj' ? 1 - f : f) * (H - T - B); };   /* up = better: fewer seconds, more laps */
        for (var k = 0; k <= 3; k++) { var yv = y0 + (y1 - y0) * k / 3; tr += '<line x1="' + L + '" x2="' + (W2 - R) + '" y1="' + Y(yv) + '" y2="' + Y(yv) + '" stroke="#232b40"/><text x="' + (L - 6) + '" y="' + (Y(yv) + 4) + '" fill="#b8c0d0" font-size="12" text-anchor="end">' + mFmt(yv) + '</text>'; }
        var step = Math.max(1, Math.ceil(labs.length / Math.max(3, Math.floor(W2 / 95))));
        labs.forEach(function (d, i) { if (i % step === 0 || i === labs.length - 1) tr += '<text x="' + X(i) + '" y="' + (H - 6) + '" fill="#b8c0d0" font-size="12" text-anchor="middle">' + d + '</text>'; });
        var col = PM[pm][1], pts = []; vals.forEach(function (v, i) { if (v > 0) pts.push([X(i), Y(v), i]); });
        if (pts.length > 1) tr += '<path d="' + pts.map(function (q, i) { return (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join(' ') + '" fill="none" stroke="' + col + '" stroke-width="3"/>';
        pts.forEach(function (q) { tr += '<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="' + (q[2] === mark ? 5.5 : 3.5) + '" fill="' + col + '"' + (ids ? ' data-psid="' + ids[q[2]] + '" style="cursor:pointer"' : '') + '/>'; });
        if (mark >= 0) { tr = '<line x1="' + X(mark) + '" x2="' + X(mark) + '" y1="' + T + '" y2="' + (H - B) + '" stroke="#ff7a1a" stroke-dasharray="3 4" opacity=".6"/>' + tr; if (vals[mark] > 0) { var mx = X(mark), an = mx > W2 - R - 30 ? 'end' : mx < L + 30 ? 'start' : 'middle'; tr += '<text x="' + (an === 'end' ? mx + 4 : an === 'start' ? mx - 4 : mx) + '" y="' + (Y(vals[mark]) - 10) + '" fill="#fff" font-size="13" font-weight="700" text-anchor="' + an + '">' + mFmt(vals[mark]) + '</text>'; } }
        return '<svg viewBox="0 0 ' + W2 + ' ' + H + '">' + tr + '</svg>';
      };
      var chips = '<div class="px-pgm">' + Object.keys(PM).map(function (k) { return '<button data-pgm="' + k + '" class="' + (k === pm ? 'on' : '') + '" style="--c:' + PM[k][1] + '">' + PM[k][0] + '</button>'; }).join('') + '<small>위 = ' + (pm === 'pj' ? '랩 많음' : '빠름') + '</small></div>';
      var sesT = function (r) { return (r[4].match(/\d{1,2}:\d{2}/) || [''])[0]; };
      var sMark = (function () { var sid = dr.some(function (r) { return r[0] === pxs.sid; }) ? pxs.sid : (S.bestId || dr[dr.length - 1][0]); for (var q = 0; q < dr.length; q++) if (dr[q][0] === sid) return q; return -1; })();
      var pgv = cfg.pgV === 'ses' ? 'ses' : 'day';
      var gDay = half || pgv === 'day' ? mSvg(asc.map(function (d) { return d.slice(5).replace('-', '/'); }), asc.map(function (d) { return mVal(days[d]); }), GW, asc.indexOf(pxs.day)) : '';
      var gSes = half || pgv === 'ses' ? mSvg(dr.map(sesT), dr.map(function (r) { return mVal([r]); }), GW, sMark, dr.map(function (r) { return r[0]; })) : '';
      var none = '<div style="color:#999;padding:10px">' + PM[pm][0] + ' 기록이 없어요</div>';
      var cDay = '<div class="vl-lxc"><h5>📈 날짜별 ' + PM[pm][0] + '</h5>' + (gDay || none) + '</div>';
      var cSes = '<div class="vl-lxc"><h5>📈 ' + pdate(pxs.day).slice(0, 5) + ' 세션별 ' + PM[pm][0] + '</h5>' + (dr.length > 1 && gSes ? gSes : dr.length > 1 ? none : '<div style="color:#999;padding:10px">이날 세션이 1개라 선이 없어요</div>') + '</div>';
      if (half) trend = chips + '<div class="px-gr2">' + cDay + cSes + '</div>';
      else trend = '<div class="vl-lxc px-pgc"><div class="px-seg"><button data-pgv="day" class="' + (pgv === 'day' ? 'on' : '') + '">📅 날짜별</button><button data-pgv="ses" class="' + (pgv === 'ses' ? 'on' : '') + '">⏱ ' + pdate(pxs.day).slice(0, 5) + ' 세션별</button></div>' + chips + (pgv === 'day' ? (gDay || none) : dr.length > 1 && gSes ? gSes : dr.length > 1 ? none : '<div style="color:#999;padding:10px">이날 세션이 1개라 선이 없어요</div>') + '</div>';
      trend = '<div class="px-gwrap">' + trend + '</div>';
    }
    /* sessions of the day */
    if (!pit && !dr.some(function (r) { return r[0] === pxs.sid; })) pxs.sid = S.bestId || dr[dr.length - 1][0];
    if (pit && pxs.sid && !dr.some(function (r) { return r[0] === pxs.sid; })) pxs.sid = '';
    var lapList = function (id) { var lp = pc.laps[id]; return lp && lp.length ? lp.map(function (v, i) { return { n: i + 1, v: v }; }) : null; };
    var pitDet = function (id) {
      var l = lapList(id); if (pc.laps[id] === undefined) return '<div class="px-wait">랩타임 불러오는 중…</div>'; if (!l) return '<div class="px-wait">랩타임이 없어요</div>';
      var g = cfg.pitPv === 'svg';
      return '<div class="px-seg"><button data-pv="tbl" class="' + (g ? '' : 'on') + '">📋 랩 표</button><button data-pv="svg" class="' + (g ? 'on' : '') + '">📈 랩타임 그래프</button></div>' + (g ? lapSvg(l, 360, 230) + lapKey('') : lapSum(l, {}) + pracLapTbl(l));
    };
    var pm = +cfg.projMin || 5;
    var sess = '<div class="vl-lxc"><h5>세션별 요약<small>' + pdate(pxs.day) + (pit ? ' · 누르면 랩 표 / 그래프' : ' · 줄을 누르면 오른쪽에 랩') + '</small></h5><div class="px-sw"><table class="vl-lt px-st' + (pit ? '' : ' vl-one') + '"><thead><tr>' + (pit ? '' : '<th colspan="3" class="tzh">🛞 타이어 · 세션 준비</th>') + '<th>시각</th>' + (showCar ? '<th>차</th>' : '') + '<th class="px-n">랩</th>' + (pit ? '' : '<th>시간</th>') + '<th>베스트</th><th class="px-x">가운데값</th><th>Top 3</th><th class="px-x">' + pm + '분 예상</th><th class="px-x">Consistency</th></tr></thead><tbody>' +
      dr.map(function (r) {
        var f = secs(r[7]), t3 = secs(pc.t3[r[0]]), pj = projOf(r[0]), cs = pc.cons[r[0]];
        var top = function (v, b) { return v > 0 && Math.abs(v - b) < 0.0005 ? ' style="color:' + C.B + ';font-weight:800"' : ''; };
        var pp2 = prepParts(TL[r[0]], true), tzH = pit ? '' : '<td class="tz" data-ttc="' + esc(r[0]) + '">' + tCell(TL[r[0]], true) + '</td><td class="tz">' + pp2[0] + '</td><td class="tz tzl">' + pp2[1] + (TL[r[0]] && TL[r[0]].memo ? ' <span class="mut" title="' + esc(TL[r[0]].memo) + '">📝</span>' : '') + '</td>';
        return '<tr data-psid="' + esc(r[0]) + '" data-tow="' + esc(tOwner(r[1])) + '" class="' + (r[0] === pxs.sid ? 'on' : '') + '">' + tzH + '<td>' + esc(r[4].slice(11, 16)) + (pit && r[0] === pxs.sid ? ' ▾' : '') + '</td>' + (showCar ? '<td>' + esc(splitName(r[1]).c) + '</td>' : '') + '<td>' + (+r[5] || 0) + '</td>' + (pit ? '' : '<td>' + esc(r[6] || '-') + '</td>') + '<td' + top(f, S.best) + '>' + (f > 0 ? fmtS(f) : '-') + '</td><td class="px-x">' + (function () { var q = lapStat(r[0]); return q ? fmtS(q.med) : q === undefined ? '…' : '-'; })() + '</td>' +
          '<td' + top(t3, S.t3) + '>' + (t3 > 0 ? fmtS(t3) : pc.t3[r[0]] === undefined ? '…' : '-') + '</td><td class="px-x">' + (pj ? (pj.est ? '≈' : '') + pj.n + '/' + Math.floor(pj.t / 60) + ':' + ('0' + (pj.t % 60).toFixed(3)).slice(-6) : pj === undefined ? '…' : '-') + '</td><td class="px-x">' + (cs ? esc(cs) + '%' : cs === undefined ? '…' : '-') + '</td></tr>' + '<tr class="px-t2' + (r[0] === pxs.sid ? ' on' : '') + '" data-psid="' + esc(r[0]) + '" data-tow="' + esc(tOwner(r[1])) + '"' + (pit ? '' : ' data-ttc="' + esc(r[0]) + '"') + '><td colspan="' + (pit ? (showCar ? 5 : 4) : (showCar ? 13 : 12)) + '">🛞 ' + tCell(TL[r[0]], true) + ' ' + prepChips(TL[r[0]], true) + (TL[r[0]] && TL[r[0]].memo ? ' <span class="mut">📝 ' + esc(TL[r[0]].memo) + '</span>' : '') + '</td></tr>' + (pit && r[0] === pxs.sid ? '<tr class="px-det"><td colspan="' + (showCar ? 5 : 4) + '">' + tireBlock(r, TL[r[0]]) + pitDet(r[0]) + '</td></tr>' : '');
      }).join('') + '</tbody></table></div></div>';
    /* laps of the picked session: newest on top, like Live Race */
    var sr = dr.filter(function (r) { return r[0] === pxs.sid; })[0], lp = pc.laps[pxs.sid], lapsH;
    if (lp === undefined) lapsH = '<div style="color:#999;padding:10px 2px">랩타임 불러오는 중…</div>';
    else if (!lp || !lp.length) lapsH = '<div style="color:#999;padding:10px 2px">이 세션의 랩타임이 없어요</div>';
    else { var lst = lp.map(function (v, i) { return { n: i + 1, v: v }; }); lapsH = '<div class="px-g">' + lapSvg(lst, 320, 200) + lapKey('') + '</div>' + lapSum(lst, {}) + '<div class="vl-lts">' + pracLapTbl(lst) + '</div>'; }
    var right = '<div class="vl-lxc"><h5>' + (sr ? esc(sr[4].slice(11, 16)) + ' 세션' : '세션') + '<small>' + (lp ? lp.length + '랩 · ' : '') + '첫 랩 위 · <a href="/practice/?p=view_session&id=' + esc(pxs.sid) + '" target="_blank" rel="noopener" style="color:#8ab4ff">LiveRC ↗</a></small></h5>' + (sr ? tireBlock(sr, TL[sr[0]]) : '') + lapsH + '</div>';
    if (!pit) {   /* A: the picked session big — table of the day with the few columns that pick a session */
      sess = '<div class="vl-lxc"><h5>세션 · ' + pdate(pxs.day).slice(0, 5) + '<small>누르면 오른쪽</small></h5><div class="px-sw"><table class="vl-lt px-st px-sta"><thead><tr><th>시각</th><th>🛞</th><th class="px-n">랩</th><th>베스트</th><th>Top 3</th><th>' + pm + '분 예상</th></tr></thead><tbody>' +
        dr.map(function (r) {
          var f = secs(r[7]), t3 = secs(pc.t3[r[0]]), pj = projOf(r[0]), top = function (v, b) { return v > 0 && Math.abs(v - b) < 0.0005 ? ' style="color:' + C.B + ';font-weight:800"' : ''; };
          return '<tr data-psid="' + esc(r[0]) + '" data-tow="' + esc(tOwner(r[1])) + '" class="' + (r[0] === pxs.sid ? 'on' : '') + '"><td>' + esc(r[4].slice(11, 16)) + (showCar ? '<small class="px-car2">' + esc(splitName(r[1]).c) + '</small>' : '') + '</td><td class="tz" data-ttc="' + esc(r[0]) + '">' + tCell(TL[r[0]], 'c') + '</td><td>' + (+r[5] || 0) + '</td><td' + top(f, S.best) + '>' + (f > 0 ? fmtS(f) : '-') + '</td><td' + top(t3, S.t3) + '>' + (t3 > 0 ? fmtS(t3) : pc.t3[r[0]] === undefined ? '…' : '-') + '</td><td>' + (pj ? (pj.est ? '≈' : '') + pj.n + '/' + Math.floor(pj.t / 60) + ':' + ('0' + (pj.t % 60).toFixed(1)).slice(-4) : pj === undefined ? '…' : '-') + '</td></tr>';
        }).join('') + '</tbody></table></div></div>';
      var srq = sr ? lapStat(sr[0]) : null, scs = sr ? pc.cons[sr[0]] : null;
      var meta = sr ? [splitName(sr[1]).c, (+sr[5] || 0) + '랩', sr[6] ? '시간 ' + sr[6] : '', srq ? '가운데값 ' + fmtS(srq.med) : '', scs ? 'Consistency ' + scs + '%' : ''].filter(Boolean).join(' · ') : '';
      var lapsA = lp === undefined ? '<div style="color:#999;padding:10px 2px">랩타임 불러오는 중…</div>' : !lp || !lp.length ? '<div style="color:#999;padding:10px 2px">이 세션의 랩타임이 없어요</div>' :
        (function () { var l2 = lp.map(function (v, i) { return { n: i + 1, v: v }; }); pxGL = l2; setTimeout(pxGFit, 0); var gH = '<div class="px-g px-gbig"><h6>📈 랩타임 · 위 = 빠름 · 점선 = 베스트 + ' + lapCols().dev + '초</h6>' + lapSvg(l2, 380, 280) + lapKey('') + '</div>', tH = '<div class="vl-lts">' + pracLapTbl(l2) + '</div>';
          if (root.classList.contains('vl-lxmd')) { var g1 = cfg.pitPv === 'svg'; return lapSum(l2, {}) + '<div class="px-seg"><button data-pv="tbl" class="' + (g1 ? '' : 'on') + '">📋 랩 표</button><button data-pv="svg" class="' + (g1 ? 'on' : '') + '">📈 랩타임 그래프</button></div>' + (g1 ? gH : tH); }   /* iPad: one at a time, like Pit */
          return lapSum(l2, {}) + '<div class="px-split">' + gH + tH + '</div>'; })();
      var xT = sr ? TL[sr[0]] : null; if (sr && (tPick === sr[0] || (xT && xT.nmo && !xT.nmo.nm))) pxTO[sr[0]] = 1;   /* once opened to change it, stays open until ▴ 접기 */
      var tOpen = sr && pxTO[sr[0]];
      var tLine = sr ? (tOpen ? tireBlock(sr, xT) + '<button class="px-tfold" data-ptfold="' + esc(sr[0]) + '">▴ 접기</button>' :
        '<div class="px-tline" data-tow="' + esc(tOwner(sr[1])) + '" data-tsid="' + esc(sr[0]) + '" data-tat="' + esc(sr[4]) + '">🛞 ' + (xT && (xT.t || xT.nmo) ? tCell(xT) : '<span class="mut">타이어 없음</span>') + ' ' + prepChips(xT, true) + (xT && xT.memo ? ' <span class="mut">📝 ' + esc(xT.memo) + '</span>' : '') + '<button class="tbtn" data-ptopen="' + esc(sr[0]) + '">✏ 고치기</button></div>') : '';
      right = '<div class="vl-lxc px-sel"><h5>' + (sr ? esc(sr[4].slice(11, 16)) + ' 세션' : '세션') + '<small>' + esc(meta) + (meta ? ' · ' : '') + '<a href="/practice/?p=view_session&id=' + esc(pxs.sid) + '" target="_blank" rel="noopener" style="color:#8ab4ff">LiveRC ↗</a></small></h5>' + tLine + lapsA + '</div>';
      var trOpen = !!cfg.pxTrend;
      trend = '<div class="px-trf' + (trOpen ? ' open' : '') + '"><button class="px-trh" data-ptrf="1">📈 추세 <b>' + (trOpen ? '▾ 접기' : '▸ 펼치기') + '</b><small>날짜별 · ' + pdate(pxs.day).slice(0, 5) + ' 세션별 — 베스트 · Top 3 · 가운데값 · ' + pm + '분 예상</small></button>' + (trOpen ? trend : '') + '</div>';
    }
    var dayL = '<div class="vl-lxc px-days"><h5>날짜<small>세션 · 랩 · 베스트</small></h5>' + dl.map(function (d) {
      var x = pstats(days[d]);
      return '<div class="px-day' + (d === pxs.day ? ' on' : '') + '" data-pday="' + d + '"><span><b>' + pdate(d) + '</b><small>세션 ' + days[d].length + '개</small></span><span class="r">' + x.laps + '랩<b' + (x.best > 0 && Math.abs(x.best - all.best) < 0.0005 ? ' style="color:' + C.B + '"' : '') + '>' + fmtS(x.best) + '</b></span></div>';
    }).join('') + '</div>';
    if (pit) box.innerHTML = '<div class="vl-plx pit">' + carBar + ptab + dayL + '<div class="px-mid">' + nowL + kp + sess + trend + '</div></div>' + tUndoH();
    else { box.innerHTML = carBar + ptab + '<div class="px-kpt">' + kp + '</div>' + trend + '<div class="vl-plx lxa">' + dayL + '<div class="px-mid">' + nowL + sess + '</div><div class="px-right">' + right + '</div></div>' + tUndoH(); oneFit(box); if (pxLapGo) { var lg = pxLapGo; pxLapGo = 0; setTimeout(function () { pxLapShow(lg); }, 30); } }
  }
  $('vl_tire').addEventListener('click', function (e) {
    var q = function (s) { return e.target.closest && e.target.closest(s); }, el;
    if ((el = q('[data-tper]'))) { cfg.tirePer = el.getAttribute('data-tper'); save(); renderTireMain(); return; }
    if ((el = q('[data-tcar]'))) { var ck = el.getAttribute('data-tcar'); setCar(cfg.car === ck ? '' : ck, cfg.car === ck ? '' : el.getAttribute('data-pcd') || ''); renderTireMain(); return; }
    if ((el = q('[data-tfetch]'))) { tFetch(); return; }
    tClick(e, renderTireMain);
  });
  ['change', 'input'].forEach(function (ev) { $('vl_tire').addEventListener(ev, function (e) {
    if (ev === 'input' && e.target.hasAttribute('data-tq')) { var qv = nmKey(e.target.value); root.querySelectorAll('#vl_tire .vl-tcard').forEach(function (c) { c.style.display = !qv || (c.getAttribute('data-tk') || '').indexOf(qv) >= 0 ? '' : 'none'; }); return; }
    tChange(e, renderTireMain);
  }); });
  /* 🔄 new sessions: load practice from the last saved day (or the first tire) to today for this driver — practice analysis saves the records */
  function tFetch() {
    var name = myName(); if (!name) return;
    var pk = pKey(name), last = tRecRows(pk).map(function (r) { return r[4]; }).sort().pop() || '';
    var first = ''; Object.keys(cfg.tireOf || {}).forEach(function (ow) { if (ow.split('|')[0] !== pk) return; Object.keys(cfg.tireOf[ow]).forEach(function (k) { var a = cfg.tireOf[ow][k].at || ''; if (a && (!first || a < first)) first = a; }); });
    var f = (last || first || addDays(todayS(), -30)).slice(0, 10), t = todayS();
    if (f > t) f = t;
    $('vl_pf').value = f; $('vl_pt').value = t; tFetchAt = Date.now();
    try { pracLoad(); } catch (e) {}
    renderTireMain();
    var n = 0, iv = setInterval(function () { if (cfg.tab === 'tire') renderTireMain(); if (++n > 60 || (!prac.busy && !prac.aBusy && Date.now() - tFetchAt > 5000)) { clearInterval(iv); if (cfg.tab === 'tire') renderTireMain(); } }, 2000);
  }
  $('vl_pres').addEventListener('click', function (e) {
    if (!lxP() || !lastPrac) return;
    var tp0 = tPick; if (tClick(e, function () { renderPracLx(lastPrac[0][0], lastPrac[1]); })) return;
    var d = e.target.closest && e.target.closest('[data-pday]'), r = e.target.closest && e.target.closest('[data-psid]');
    if (d) { pxs.day = d.getAttribute('data-pday'); pxs.sid = ''; renderPracLx(lastPrac[0][0], lastPrac[1]); }
    else if (e.target.closest && e.target.closest('[data-ptopen]')) { pxTO[e.target.closest('[data-ptopen]').getAttribute('data-ptopen')] = 1; renderPracLx(lastPrac[0][0], lastPrac[1]); }
    else if (e.target.closest && e.target.closest('[data-ptfold]')) { delete pxTO[e.target.closest('[data-ptfold]').getAttribute('data-ptfold')]; tPick = ''; renderPracLx(lastPrac[0][0], lastPrac[1]); }
    else if (e.target.closest && e.target.closest('.px-sel svg [data-lapn]')) {   /* a point on the lap graph → that lap in the table */
      var ln = +e.target.closest('[data-lapn]').getAttribute('data-lapn');
      if (!root.querySelector('.px-sel tr[data-lapn]')) { cfg.pitPv = 'tbl'; save(); pxLapGo = ln; renderPracLx(lastPrac[0][0], lastPrac[1]); } else pxLapShow(ln);
    }
    else if (e.target.closest && e.target.closest('[data-ptrf]')) { cfg.pxTrend = !cfg.pxTrend; save(); renderPracLx(lastPrac[0][0], lastPrac[1]); }
    else if (e.target.closest && e.target.closest('[data-pgv]')) { cfg.pgV = e.target.closest('[data-pgv]').getAttribute('data-pgv'); save(); renderPracLx(lastPrac[0][0], lastPrac[1]); }
    else if (e.target.closest && e.target.closest('[data-pgm]')) { cfg.pgM = e.target.closest('[data-pgm]').getAttribute('data-pgm'); save(); renderPracLx(lastPrac[0][0], lastPrac[1]); }
    else if (r) { if (tPick === tp0) tPick = ''; var sid = r.getAttribute('data-psid'); pxs.sid = root.classList.contains('vl-pit') && pxs.sid === sid ? '' : sid; renderPracLx(lastPrac[0][0], lastPrac[1]); }
    else if (e.target.closest && e.target.closest('[data-pcar]')) { var ck = e.target.closest('[data-pcar]').getAttribute('data-pcar'); pxs.day = ''; pxs.sid = ''; setCar(ck, (e.target.closest('[data-pcar]').getAttribute('data-pcd') || '')); }
    else if (e.target.closest && e.target.closest('[data-pv]')) { cfg.pitPv = e.target.closest('[data-pv]').getAttribute('data-pv'); save(); renderPracLx(lastPrac[0][0], lastPrac[1]); }
  });
  ['change', 'input'].forEach(function (ev) { $('vl_pres').addEventListener(ev, function (e) {
    if (!lastPrac) return;
    if (ev === 'input' && e.target.hasAttribute('data-tq')) { var qv = nmKey(e.target.value); root.querySelectorAll('#vl_pres .vl-tcard').forEach(function (c) { c.style.display = !qv || (c.getAttribute('data-tk') || '').indexOf(qv) >= 0 ? '' : 'none'; }); return; }
    tChange(e, function () { renderPracLx(lastPrac[0][0], lastPrac[1]); });
  }); });
  $('vl_pitire').addEventListener('change', function (e) { tChange(e, function () { tLiveH = ''; updTireLive(); }); });
  $('vl_pitire').addEventListener('click', function (e) { var hadF = !!tForm; tClick(e, function () { tLiveH = ''; updTireLive(); if (lastPrac) renderPracLx(lastPrac[0][0], lastPrac[1]); }); if (!hadF && tForm && lxTire()) setTab('tire'); else if (!hadF && tForm) setTab('prac'); });
  /* ---------- watcher ---------- */
  var state = {}, hist = {};
  function keyOf(d) { return (d.driverID || '') + '|' + nameOf(d); }
  function secs(t) {
    if (t === undefined || t === null || t === '') return NaN;
    var p = String(t).split(':'), v = 0;
    for (var i = 0; i < p.length; i++) v = v * 60 + parseFloat(p[i]);
    return v;
  }
  /* fast lap = the site's own "F:" value (LiveRC already leaves out laps outside its valid lap range) */
  function siteFast(d) { var v = secs(d.fastLap); return v > 0 ? v : NaN; }
  function list(dd) { return Object.keys(dd).map(function (k) { return dd[k]; }).filter(function (d) { return d && typeof d === 'object'; }); }
  function record(d) {
    migrateName(d);
    var k = keyOf(d), L = +d.laps || 0, E = secs(d.elapsedTime);
    if (!hist[k] || (hist[k].maxLap || 0) > L) hist[k] = { maxLap: 0 };   /* new session: laps went down */
    if (L > 0 && !isNaN(E) && hist[k][L] === undefined) hist[k][L] = E;
    hist[k].maxLap = Math.max(hist[k].maxLap, L);
  }
  function seed() {
    state = {}; hist = {};
    list((SC() || {}).driverData || {}).forEach(function (d) { state[keyOf(d)] = { laps: +d.laps || 0, fast: siteFast(d) }; record(d); });
  }
  /* time gap of car B behind car A, measured when B last crossed the line */
  /* race time of the latest line crossing on the board (any car) */
  function raceClock(all) { var t = 0; (all || []).forEach(function (d) { var e = secs(d.elapsedTime); if (e > t) t = e; }); return t; }
  /* B's gap to A. Measured when B last crossed, then brought up to date whenever any car crosses (T = race time):
     if A has passed the line B hasn't reached yet, B is at least (T − that moment) behind, and a lap down for every further lap A completes */
  function gapInfo(B, A, T) {
    var g = gapAt(B, A);
    var Lb = +B.laps || 0, Eb = secs(B.elapsedTime), La = +A.laps || 0, hA = hist[keyOf(A)] || {}, nx = hA[Lb + 1];
    if (!(T > 0) || !Lb || isNaN(Eb) || nx === undefined || !(nx > Eb) || !(T > nx)) return g;
    var down = Math.max(0, La - Lb - 1), live = T - nx;
    if (!g) return { laps: down, time: live };
    return { laps: Math.max(g.laps, down), time: Math.max(g.time, live) };
  }
  function gapAt(B, A) {
    var Lb = +B.laps || 0, Eb = secs(B.elapsedTime), La = +A.laps || 0, Ea = secs(A.elapsedTime);
    if (!Lb || isNaN(Eb) || isNaN(Ea)) return null;
    var hA = hist[keyOf(A)] || {}, lapA = secs(A.lapTime) || +A.avgLap || NaN;
    var ref = hA[Lb];
    if (ref === undefined) {
      if (La === Lb) ref = Ea;
      else if (La === Lb + 1 && !isNaN(lapA)) ref = Ea - lapA;
      else if (La > Lb + 1) return { laps: La - Lb - 1, time: NaN };
      else return null;
    }
    var time = Eb - ref;
    if (!(time >= 0)) return null;
    var laps = 0;
    for (var k = Lb + 1; k <= La; k++) { if (hA[k] !== undefined) { if (hA[k] <= Eb) laps++; } else if (!isNaN(lapA) && ref + (k - Lb) * lapA <= Eb) laps++; }
    return { laps: laps, time: time };
  }
  function gapText(g, who) {
    if (g.laps > 0) return who + ' ' + g.laps + '랩 차이';
    return who + ' ' + g.time.toFixed(1) + '초 차이';
  }
  function gapFor(d, all) {
    var pos = +d.position || 0; if (!pos) return '';
    var byPos = function (p) { return all.filter(function (x) { return +x.position === p; })[0]; };
    var g = null, who = '', lim = 0;
    if (cfg.raceOn === false || isPractice(SC())) return '';   /* no gap talk in open practice */
    if (pos === 1) {
      if (!cfg.gapLead) return '';
      var p2 = byPos(2); if (!p2) return '';
      g = gapInfo(p2, d, raceClock(all)); who = '2등과'; lim = 0;
    } else {
      if (!cfg.gapAhead) return '';
      var a = byPos(pos - 1); if (!a) return '';
      g = gapInfo(d, a, raceClock(all)); who = '앞차와'; lim = 0;
    }
    if (!g || g.laps > lim || (g.laps === 0 && isNaN(g.time))) return '';
    return gapText(g, who);
  }
  function guard() {
    if (!root.isConnected) { stopAll(); return false; }
    var list2 = document.querySelectorAll('#vl_root');
    for (var gi = 0; gi < list2.length; gi++) {
      var r = list2[gi]; if (r === root) continue;
      var v = +r.getAttribute('data-vl-ver') || 0;
      if (v > VER) { root.remove(); stopAll(); return false; }   /* a newer copy took over */
      if (v === VER) { if (r.compareDocumentPosition(root) & 4) { root.remove(); stopAll(); return false; } continue; }   /* same version: the first one stays */
      r.remove(); if (!v) showWarn();   /* older copy: hide its panel and warn */
    }
    return true;
  }
  /* ---------- fuel timer + practice run time (for drivers that are being announced) ---------- */
  var fuel = {}, runDone = {};
  /* last ~3 laps of fuel (track average lap = the race's middle average lap, else this driver's typical lap) → red */
  function fuelWarn(left, key, d) { var a = 0; try { a = closeAvg(); } catch (e) {} if (!(a > 1)) a = normAvg(key, d); return a > 1 && left <= 3 * a; }
  function fuelT() { return Math.max(0, (+cfg.fuelMin || 0) * 60 + (+cfg.fuelSec || 0)); }
  function normAvg(key, d) {   /* typical lap of the last laps, pit / crash laps left out */
    var h = lapHist[key] || [], ts = h.slice(-12).map(function (e) { return e.t; }).filter(function (v) { return v > 0; });
    if (ts.length >= 2) { ts = dropOut(ts); var a = 0; ts.forEach(function (v) { a += v; }); return a / ts.length; }
    var v = secs(d.avgLap); return v > 0 ? v : (ts[0] || NaN);
  }
  /* run → (2 laps before the fuel runs out) 'called' → next line = into the pits 'pitting' → next line = out:
     pit time = that lap − typical lap, the timer restarts at fuel time − (that lap − pit time) */
  function fuelStep(d, key, crossed, reset, E, lapS) {
    var f = fuel[key];
    if (!f || reset) f = fuel[key] = { base: 0, phase: 'run', pit: NaN };
    if (!crossed) return '';
    var T = fuelT(); if (!(T > 0)) return '';
    var avg = normAvg(key, d), say = '';
    /* the lap that contains the stop: pit = that lap − typical lap. Line after the pits: the stop just ended → full fuel time now.
       Line before the pits: the car has already driven (that lap − pit) since leaving → subtract it */
    function out() {
      var pit = avg > 0 && lapS > 0 ? Math.max(0, lapS - avg) : 0;
      f.pit = pit; f.base = cfg.lineAfterPit ? E : E - (lapS > 0 ? lapS - pit : 0); f.phase = 'run';
    }
    if (f.phase === 'run') {
      if (avg > 0 && T - (E - f.base) - 2 * avg < 0) { f.phase = 'called'; say = (cfg.pitWord || '피트 인'); }
    } else if (f.phase === 'called') { if (cfg.lineAfterPit) out(); else f.phase = 'pitting'; }
    else if (f.phase === 'pitting' || f.phase === 'manual') out();
    return say;
  }
  /* ↺ manual reset = "refuelling now": full fuel time from this moment, the next line crossing gives the pit time */
  var fuelCur = null;
  function fuelReset() {
    if (!fuelCur) return;
    var f = fuel[fuelCur.key] || (fuel[fuelCur.key] = { base: 0, phase: 'run', pit: NaN });
    f.base = fuelCur.E; f.phase = 'manual';
    updFuel(list(((SC() || {}).driverData) || {}));
  }
  function t3Fmt(v) { var x = secs(v); return x >= 60 ? fmtS(x) : (v || '-'); }   /* 78.876 → 1:18.876 */
  function fmtClock(v) { var n = v < 0; v = Math.abs(v); var m = Math.floor(v / 60), sx = Math.floor(v % 60); return (n ? '-' : '') + m + ':' + (sx < 10 ? '0' : '') + sx; }
  function updFuel(all) { updFuel0(all); try { updTireLive(); } catch (e) {} try { piStrip(); } catch (e) {} }
  function updFuel0(all) {
    var b = $('vl_fbtn'); b.classList.toggle('on', !!cfg.fuelOn);
    $('vl_fuel').style.display = cfg.raceOn === false ? 'none' : '';
    var fOn = cfg.fuelOn && cfg.raceOn !== false;
    $('vl_freset').style.display = fOn ? '' : 'none';
    $('vl_fuel').classList.toggle('on', !!fOn);
    if (!fOn) { $('vl_fbox').innerHTML = ''; fuelCur = null; return; }
    var T = fuelT(), mine = all.filter(function (d) { return match(d); }).sort(function (a, c) { return (+a.position || 999) - (+c.position || 999); });
    var d = mine[0];
    var FL = root.classList.contains('vl-lx') ? '주유' : 'FUEL';
    if (!d) { fuelCur = null; var fme = myName(); $('vl_fbox').innerHTML = '<span class="fw"><span class="fl">' + FL + (fme ? '<small>' + esc(fme) + '</small>' : '') + '</span><span class="fc">' + fmtClock(T) + '</span></span>'; return; }
    var key = keyOf(d), f = fuel[key] || { base: 0, phase: 'run', pit: NaN }, E = secs(d.elapsedTime) || 0;
    /* a down timer: keeps running between line crossings. Open Practice always reports raceStatus 'complete' → count there too */
    var st = String(((SC() || {}).raceData || {}).raceStatus || ''), live = isPractice(SC()) || !/complete|finish|stop|ended/i.test(st);
    if (live && lastCross[key] && +d.laps > 0) E += Math.min(600, (Date.now() - lastCross[key]) / 1000);
    fuelCur = { key: key, E: E };
    var left = T - (E - f.base), t = match(d), name = (t && t.alias) || nameOf(d);
    var ph = f.phase === 'called' ? esc(cfg.pitWord || '피트 인') : f.phase === 'pitting' ? '주유 중' : f.phase === 'manual' ? '리셋됨' : '';
    $('vl_fbox').innerHTML = '<span class="fw"><span class="fl">' + FL + (myName() ? '<small>' + esc(myName()) + '</small>' : '') + '</span><span class="fc' + (left < 0 ? ' neg' : fuelWarn(left, key, d) ? ' warn' : '') + '">' + fmtClock(left) + '</span><span class="fsub">' +
      (ph ? '<span class="ftag"' + (f.phase === 'manual' ? ' title="다음 라인 통과 때 피트 타임 계산"' : '') + '>' + ph + '</span>' : '') +
      (f.pit === f.pit ? '<span class="fp"><small>PIT</small><b style="color:' + (f.pit <= (+cfg.pitTarget || 10) ? (cfg.pitFast || '#3ddc84') : (cfg.pitSlow || '#ff5252')) + '">' + f.pit.toFixed(1) + '초</b></span>' : '') + '</span></span>';
  }
  /* one heat at a time: finish flags, positions at the last crossing, remaining-time alerts all start over with each new heat */
  var rs = { id: '', fin: {}, pos: {}, rem: NaN, remMax: 0, remAnn: {} };
  function sessId(sc) {
    var rd = (sc && sc.raceData) || {};
    return [pageText('#class .value') || rd.className || '', pageText('#round .value') || rd.roundNumber || '', pageText('#race .value') || rd.raceNumber || ''].join('|');
  }
  /* LiveRC's "time remaining" in seconds, negative once the clock has run out (e.g. "-0:08") */
  function remSecs() {
    var t = pageText('#time_remaining .value');
    if (!t) { try { var c = (SC() || {}).clockData; if (c && c.timeRemaining !== undefined) t = String(c.timeRemaining); } catch (e) {} }
    var m = String(t || '').trim().match(/^(-)?\s*(?:(\d+):)?(?:(\d+):)?(\d+(?:\.\d+)?)$/); if (!m) return NaN;
    var v = m[3] !== undefined ? (+m[2] || 0) * 3600 + (+m[3]) * 60 + (+m[4]) : (+m[2] || 0) * 60 + (+m[4]);
    return m[1] ? -v : v;
  }
  /* 🏁 rolling start: every driver has his own clock — race time D minus his elapsed (LiveRC per driver) minus the time since his last crossing */
  function raceDNow() { var sc = SC(); return sc && !isPractice(sc) && rs && rs.id === sessId(sc) && rs.dur > 0 ? rs.dur : 0; }
  function drvRem(d, D) {
    D = D || raceDNow(); if (!(D > 0) || !d || !(+d.laps > 0)) return NaN;
    var k = keyOf(d), lc = lastCross[k], E = secs(d.elapsedTime) || 0;
    return D - E - (lc ? (Date.now() - lc) / 1000 : 0);
  }
  function remFmt(r) { r = Math.max(0, Math.ceil(r)); return Math.floor(r / 60) + ':' + ('0' + r % 60).slice(-2); }
  function updRem() {
    var els = root.querySelectorAll('[data-rm]'), cl = root.querySelectorAll('[data-rmc]'); if (!els.length && !cl.length) return;
    var sc = SC(), by = {}; if (sc && sc.driverData) list(sc.driverData).forEach(function (d) { by[keyOf(d)] = d; });
    var D = raceDNow();
    els.forEach(function (el) {
      var k = el.getAttribute('data-rm'), x = remTxt(by[k], k, D);
      if (el.textContent !== x.t) el.textContent = x.t;
      el.style.display = x.t ? '' : 'none'; el.classList.toggle('lo', x.lo);
    });
    [].forEach.call(cl, function (el) { var k = el.getAttribute('data-rmc'), x = remCol(by[k], k, D), c = 'vl-rmc ' + x.c; if (el.textContent !== x.t) el.textContent = x.t; if (el.className !== c) el.className = c; });
  }
  function remTxt(d, k, D) {
    D = D || raceDNow(); var fin = rs && rs.fin && rs.fin[k], r = drvRem(d, D), t;
    if (!(D > 0) || !d) t = ''; else if (fin) t = '🏁'; else if (!(+d.laps > 0)) t = '⏱ ' + remFmt(D); else t = '⏱ ' + (r > 0 ? remFmt(r) : '0:00') + (r > 0 ? ' ↓' : ' · 다음 통과 🏁');
    return { t: t, lo: r <= 30 && !fin };
  }
  /* 롤링 타임 칸: "⏱ 3:31 ↓" · 30초 안 빨강 · 첫 통과 전 "5:00 대기" · 완주 "-" (🏁는 진행 중 칸에만) */
  function remCol(d, k, D) {
    D = D || raceDNow(); var fin = rs && rs.fin && rs.fin[k];
    if (!(D > 0) || !d) return { t: '-', c: 'na' };
    if (fin) return { t: '-', c: 'na' };
    if (!(+d.laps > 0)) return { t: '대기', c: 'wait' };
    var r = drvRem(d, D); return { t: r > 0 ? remFmt(r) : '0:00', c: r <= 30 ? 'lo' : '' };
  }
  function remCellH(k) {
    var sc = SC(), d = sc ? list(sc.driverData).filter(function (x) { return keyOf(x) === k; })[0] : null, x = remCol(d, k);
    return '<span class="vl-rmc ' + x.c + '" data-rmc="' + esc(k) + '">' + esc(x.t) + '</span>';
  }
  function remChip(k) {
    var sc = SC(), d = sc ? list(sc.driverData).filter(function (x) { return keyOf(x) === k; })[0] : null, x = remTxt(d, k);
    return '<span class="bc-rm' + (x.lo ? ' lo' : '') + '" data-rm="' + esc(k) + '"' + (x.t ? '' : ' style="display:none"') + '>' + esc(x.t) + '</span>';
  }
  function passUnlock() {
    try {
      if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback';   /* iPadOS 17+: play even when the iPad is set to silent */
    } catch (e) {}
    if (medOn()) medUnlock();
    try {
      audioOn(); if (!actx) return;
      if (actx.state !== 'running') actx.resume();
      var b = actx.createBuffer(1, 1, 22050), s = actx.createBufferSource(); s.buffer = b; s.connect(actx.destination); s.start(0);   /* a silent sample inside the touch = audio unlocked */
    } catch (e) {}
    setTimeout(passSum, 150);
  }
  function passSum() {
    var lock = cfg.passOn && (medOn() ? !tMed.ok : (!actx || actx.state !== 'running'));
    var b = $('vl_passb'); if (b) { b.textContent = cfg.passOn ? (lock ? '🔔 소리 켜기 · 화면 누르기' : '🔔') : '🔕'; b.classList.toggle('on', !!cfg.passOn); b.classList.toggle('lock', !!lock); b.title = '통과 알림음 ' + (cfg.passOn ? '켜짐' : '꺼짐') + (lock ? ' · 브라우저가 소리를 막는 중 — 화면을 한 번 누르면 켜져요' : '') + ' · 누르면 ' + (cfg.passOn ? '끄기' : '켜기'); }
    var dg = $('vl_psdiag'); if (dg) dg.textContent = '소리 방식: ' + (medOn() ? '미디어(오디오 파일) · ' + (tMed.ok ? '켜짐' : '화면을 한 번 누르면 켜짐') : 'Web Audio · ' + (actx ? actx.state : '아직 없음')) + (tMed.last ? ' · 마지막 재생 ' + new Date(tMed.last).toTimeString().slice(0, 8) : '') + (tMed.err ? ' · ⚠ ' + tMed.err : '');
    var g = $('vl_gs_pass'); if (g) g.textContent = cfg.passOn ? '켬 · 1등 ' + TONE_NAMES[+cfg.passLead >= 0 ? +cfg.passLead : 5] + (+cfg.passOther >= 0 ? ' · 나머지 ' + TONE_NAMES[+cfg.passOther] : ' · 나머지 없음') : '끔';
  }
  /* one sound per 0.15 s burst: leader > picked driver > the rest */
  var passQ = null;
  function passHit(pri, tone) {
    if (!(tone >= 0)) return;
    if (passQ) { if (pri > passQ.pri) { passQ.pri = pri; passQ.tone = tone; } return; }
    passQ = { pri: pri, tone: tone };
    setTimeout(function () { var q = passQ; passQ = null; try { if (actx && actx.state !== 'running') { actx.resume(); passSum(); } playTone(q.tone, true); } catch (e) {} }, 150);
  }
  /* 🏆 predicted qualifying standing for the voice: 1st = “TQ 예상”, others “N등 예상” ('' when there is none yet) */
  function qPredWord(d) { var q = qd && qd.pred && qd.pred[nmKey(nameOf(d))]; if (!q || !(q.rank > 0)) return ''; return q.rank === 1 ? (cfg.tqWord || 'TQ 예상') : q.rank + '등 예상'; }
  /* 🏆 main on track: overall standing (points mains) or bump spot, for the remaining-time and finish calls ('' when none) */
  function mainWord(d) { try { return mainWord0(d); } catch (e) { return ''; } }
  function mainWord0(d) {
    if (!mainLive || cfg.mainSay === false) return '';
    var sc = SC(), all = sc ? list(sc.driverData) : [];
    if (mainLive.c.kind === 'pts') {
      var st = mainStand(mainLive.c, mainLiveLeg(sc)).list, i = -1;
      st.forEach(function (e, j) { if (i < 0 && nmKey(e.name) === nmKey(nameOf(d))) i = j; });
      return i >= 0 ? '종합 ' + (i + 1) + '등 예상' : '';
    }
    if (mainLive.c.kind === 'bump' && mainLive.E > 0 && +d.laps > 0) {
      var ord = all.slice().sort(function (a, b) { return (+a.position || 99) - (+b.position || 99); }), p = ord.indexOf(d);
      if (p < 0) ord.forEach(function (x, j) { if (keyOf(x) === keyOf(d)) p = j; });
      return p >= 0 ? (p < mainLive.E ? '범프권' : '범프권 밖') : '';
    }
    return '';
  }
  function remWord(T) { return T >= 60 ? (T % 60 ? Math.floor(T / 60) + '분 ' + (T % 60) + '초' : T / 60 + '분') : T + '초'; }
  function fixD(x) { return x.toFixed(Math.max(1, Math.min(2, +cfg.dec || 1))); }
  /* practice run summary: best (site F:), VoiceLab average, share of laps within the set seconds of the best */
  function runSummary(d, key) {
    var best = siteFast(d), av = avgOf(d), h = (lapHist[key] || []).filter(function (e) { return e.t > 0; }), dev = +cfg.lapDev || 0.5, out = [];
    if (best > 0) out.push('베스트 ' + sayTime(best.toFixed(3)));
    if (av > 0) out.push('평균 ' + sayTime(av.toFixed(3)));
    var ok = h.filter(function (e) { return !(best > 0) || e.t >= best - 0.0005; });
    if (best > 0 && ok.length) out.push(dev + '초 이내 ' + Math.round(ok.filter(function (e) { return e.t - best <= dev + 1e-9; }).length / ok.length * 100) + '퍼센트');
    return out.join(', ');
  }
  function tick() {
    if (!guard()) return;
    var sc = SC(); var dd = sc && sc.driverData; if (!dd) return;
    var all = list(dd);
    all.forEach(function (d) { try { record(d); } catch (e) {} });
    var aheadKeys = {}, dingNow = false;
    autoRun();
    var sid = sessId(sc), prcNow = isPractice(sc), remNow = remSecs();
    if (sid !== rs.id) rs = { id: sid, fin: {}, pos: {}, rem: NaN, remMax: 0, remAnn: {} };
    if (remNow > 0) rs.remMax = Math.max(rs.remMax, remNow);
    var over = !prcNow && rs.remMax > 0 && remNow <= 0;   /* the clock ran out in this heat */
    var nVoice = all.filter(function (d) { return match(d); }).length;   /* voice drivers out on track in this heat */
    var remMsg = '', Dr = !prcNow && rs.dur > 0 ? rs.dur : 0;
    if (Dr && running && cfg.voiceOn !== false && cfg.raceOn !== false && cfg.remOn !== false && nVoice) {   /* each voice driver's own clock (rolling start) */
      rs.rp = rs.rp || {}; rs.remAnnD = rs.remAnnD || {};
      all.filter(function (d) { return match(d); }).forEach(function (d) {
        var k = keyOf(d), r = drvRem(d, Dr), pr = rs.rp[k]; if (!(r === r)) return; rs.rp[k] = r; if (rs.fin[k] || pr === undefined) return;
        [180, 120, 60, 30, 10].forEach(function (T) { if ((cfg.remAt || {})[T] && !rs.remAnnD[k + '|' + T] && pr > T && r <= T) { rs.remAnnD[k + '|' + T] = 1; remMsg = remWord(T) + ' 남음'; } });
      });
    } else if (running && cfg.voiceOn !== false && cfg.raceOn !== false && cfg.remOn !== false && !prcNow && nVoice && remNow > 0 && rs.rem === rs.rem) {
      [180, 120, 60, 30, 10].forEach(function (T) { if ((cfg.remAt || {})[T] && !rs.remAnn[T] && rs.rem > T && remNow <= T) { rs.remAnn[T] = 1; remMsg = remWord(T) + ' 남음'; } });
    }
    var clkRun = remNow > 0 && rs.rem > 0 && remNow < rs.rem;   /* the race clock is counting down (before the start the elapsed time can still be the last race's) */
    if (clkRun) rs.clk = 1;
    rs.rem = remNow;
    var elaNow = secs(pageText('#time_elapsed .value'));
    if (!prcNow && clkRun && elaNow >= 0) { var dN = Math.round(elaNow + remNow); if (!(rs.dur > 0) || Math.abs(dN - rs.dur) > 3) rs.dur = dN; }
    /* another voice driver due at the line within 1.5 s → hold this call a moment so both are said together */
    var holdFor = function (k) {
      if (cfg.voiceMerge === false) return 0;
      var now = Date.now(), h = 0;
      all.forEach(function (d) {
        var k2 = keyOf(d); if (k2 === k || !match(d)) return;
        var lc = lastCross[k2], ls = secs(d.lapTime); if (!lc || !(ls > 0)) return;
        var due = lc + ls * 1000; if (due > now - 300 && due - now <= 1500) h = Math.max(h, Math.min(now + 1500, due + 400));
      });
      return h;
    };
    if (running && cfg.dingAhead && cfg.raceOn !== false) all.forEach(function (d) {
      var pos = +d.position || 0; if (pos < 2 || !match(d)) return;
      var a = all.filter(function (x) { return +x.position === pos - 1; })[0];
      if (a) aheadKeys[keyOf(a)] = 1;
    });
    all.forEach(function (d) {
      var key = keyOf(d); var laps = +d.laps || 0; var prev = state[key];
      var lapS = secs(d.lapTime);
      var prevFast = prev && laps >= prev.laps ? prev.fast : NaN, curFast = siteFast(d);
      state[key] = { laps: laps, fast: curFast };
      if (prev && laps > prev.laps) {
        lastCross[key] = Date.now(); if (aheadKeys[key]) dingNow = true;
        if (cfg.passOn && root.classList.contains('vl-lx') && !root.classList.contains('vl-pit') && (cfg.passWhen !== 'race' || !prcNow)) {
          var isMe = myName() && pKey(nameOf(d)) === pKey(myName());
          if (+d.position === 1) passHit(3, +cfg.passLead >= 0 ? +cfg.passLead : 5); else if (isMe && +cfg.passMe >= 0) passHit(2, +cfg.passMe); else passHit(1, cfg.passOther === undefined ? 2 : +cfg.passOther);
        }
      }
      try { trackPace(d, key, !!(prev && laps < prev.laps)); } catch (e) {}
      try { recLap(d, key, !!(prev && laps < prev.laps)); } catch (e) {}
      var t = match(d), crossed = !!(prev && laps > prev.laps), E = secs(d.elapsedTime) || 0, extra = [];
      if (prev && laps < prev.laps) { delete runDone[key]; delete rs.fin[key]; delete rs.pos[key]; }
      var pos = +d.position || 0, prevPos = rs.pos[key], finNow = false;
      if (crossed && (Dr ? E >= Dr - 0.05 : over) && !rs.fin[key]) { rs.fin[key] = pos || 1; finNow = true; }   /* 🏁 when his own time is up (rolling start: not the race clock) */
      if (pos && (crossed || prevPos === undefined)) rs.pos[key] = pos;
      if (t && cfg.fuelOn && cfg.raceOn !== false) try { var fw = fuelStep(d, key, crossed, !!(prev && laps < prev.laps), E, lapS); if (fw) extra.push(fw); } catch (e) {}
      /* practice run time: once, at the first line crossing after the set time — Open Practice only */
      if (t && crossed && cfg.runOn && cfg.voiceOn !== false && !runDone[key] && isPractice(sc)) {
        var RT = (+cfg.projMin || 5) * 60;   /* = the projection minutes of the lap table */
        if (RT > 0 && E >= RT) { runDone[key] = 1; extra.push(cfg.runWord || '주행 완료'); if (cfg.runSum !== false) try { var rsum = runSummary(d, key); if (rsum) extra.push(rsum); } catch (e) {} }
      }
      if (!running || !prev || laps === prev.laps || laps < 1) return;
      if (!t || cfg.voiceOn === false) return;
      if (rs.fin[key] && !finNow) return;   /* finished: no more lap calls (cool-down laps) */
      /* best lap = the site's F: got faster on this lap and it is this lap's time */
      var isBest = curFast > 0 && prevFast > 0 && curFast < prevFast - 0.0005 && lapS > 0 && Math.abs(lapS - curFast) < 0.0005;
      var name = t.alias || nameOf(d);
      var gap = ''; try { gap = gapFor(d, all); } catch (e) {}
      var parts = [];
      var race = cfg.raceOn !== false && !prcNow;
      var many = !cfg.nameMulti || nVoice > 1;   /* one voice driver on track: the name is obvious, leave it out */
      var moved = race && cfg.posChg && prevPos > 0 && pos > 0 && pos !== prevPos && !finNow ? pos + '등으로 ' + (pos < prevPos ? '올라감' : '내려감') : '';
      if (cfg.sayPos && !moved) parts.push(d.position + '등');
      if (cfg.sayLap) parts.push(laps + '랩');
      if (cfg.sayTime) parts.push(sayTime(d.lapTime));
      if (isBest && cfg.sayBest) parts.push('베스트 랩' + (cfg.sayDelta && prevFast > curFast ? ', ' + fixD(prevFast - curFast) + ' 단축' : ''));
      else if (cfg.sayDelta && cfg.sayTime && curFast > 0 && lapS - curFast >= 0.005) parts.push('플러스 ' + fixD(lapS - curFast));
      if (moved) parts.push(moved);
      if (gap) parts.push(gap);
      if (race && cfg.gapBehind && pos >= 2 && !finNow) try {   /* the car behind is close (pos 1 already hears the gap to 2nd) */
        var bc = all.filter(function (x) { return +x.position === pos + 1; })[0], bg = bc ? gapInfo(bc, d, raceClock(all)) : null;
        if (bg && bg.laps === 0 && bg.time >= 0 && bg.time <= closeSecNow() + 0.0005) parts.push('뒤차 ' + bg.time.toFixed(1) + '초');
      } catch (e) {}
      if (finNow && race && cfg.finSay !== false) {
        if (cfg.tqSay !== false && qualRound(sc)) try { renderQual(); } catch (e) {}   /* this last lap counted in the prediction */
        var fq = cfg.tqSay !== false && qualRound(sc) ? qPredWord(d) : '';   /* 🏆 + predicted qualifying standing: “예선 TQ 예상” / “예선 7등 예상” */
        var fm = !fq && cfg.ovWhen !== 'chg' && mainLive && mainLive.c.kind === 'pts' ? mainWord(d) : '';   /* bump mains: “A메인 진출, N번 그리드” follows from the main voice */
        extra.push((cfg.finWord || '레이스 종료') + (cfg.finPos !== false ? ', ' + (pos || rs.fin[key]) + '등' : '') + (fq ? ', 예선 ' + fq : '') + (fm ? ', ' + fm : ''));
      }
      extra.forEach(function (x) { parts.push(x); });
      if (extra.length && !(t.nm === undefined ? cfg.sayName : t.nm) && parts.indexOf(name) < 0 && nVoice > 1) parts.unshift(name);   /* several drivers: say whose pit / run it is */
      var msg = parts.filter(Boolean).join(', ');
      var hf = 0; try { hf = holdFor(key); } catch (e) {}
      vsaid[key] = laps; say(key, msg, t.tone ? +t.ti || 0 : -1, hf, true);   /* tone first, then the words — through the queue, ahead of extras */
    });
    if (dingNow) ding();
    if (remMsg && !prcNow) {   /* 🏆 “1분 남음, TQ 예상” / “7등 예상” (qualifier) · “종합 3등 예상” / “범프권” (main) — names when several voice drivers */
      var isQ = !!qualRound(sc);
      var qW = all.filter(function (d) { return match(d) && !rs.fin[keyOf(d)]; }).map(function (d) { var w = isQ ? (cfg.tqSay !== false && qd && qd.pred ? qPredWord(d) : '') : mainWord(d); return w ? { n: match(d).alias || nameOf(d), w: w } : null; }).filter(Boolean);
      if (qW.length === 1 && (cfg.nameMulti && nVoice < 2)) remMsg += ', ' + qW[0].w;
      else if (qW.length) remMsg += ', ' + qW.map(function (x) { return x.n + ' ' + x.w; }).join(', ');
    }
    /* 🏆 v3.2.83: the first estimate of this heat moved a voice driver's predicted standing → “예선 7등 예상” once */
    if (running && cfg.tqSay !== false && cfg.ovWhen === 'chg' && cfg.voiceOn !== false && cfg.raceOn !== false && !prcNow && qualRound(sc) && qd && qd.pred) try {
      rs.qpf = rs.qpf || {}; var qpRe = false;
      all.forEach(function (d) {
        var t = match(d), k = keyOf(d), st = rs.qpf[k]; if (!t || st === 2 || rs.fin[k]) return;
        var q = qd.pred[nmKey(nameOf(d))];
        if (!projLT(d)) { if (!liveLT(d)) rs.qpf[k] = { r0: q && q.rank || 0 }; return; }   /* waits for a real projection (not laps so far) */
        if (!st) { rs.qpf[k] = 2; return; }   /* opened mid-race: nothing to compare with */
        if (!qpRe) { qpRe = true; try { renderQual(); } catch (e) {} q = qd.pred[nmKey(nameOf(d))]; }
        rs.qpf[k] = 2;
        if (q && q.rank > 0 && st.r0 > 0 && q.rank !== st.r0) { var w = qPredWord(d); if (w) say(k + ':qp', ((!cfg.nameMulti || nVoice > 1) ? (t.alias || nameOf(d)) + ', ' : '') + '예선 ' + w, -1, holdFor(k)); }
      });
    } catch (e) {}
    if (remMsg) say('rem', remMsg, -1);
    try { teamTick(all, sc, sid, prcNow, over); } catch (e) {}
    if (Date.now() - md.at > 60000 && !md.busy) mainFetch();   /* also during Open Practice: the 🏆 tab shows as soon as the line-up is up */
    try { mainTick(sc, all, rs.fin); mainStrip(); if (cfg.tab === 'main') renderMain(); } catch (e) {}
    try { trackBhd(all); } catch (e) {}
    /* 💬 close battle: the gap to the car ahead / behind moved at the last crossing → a short call after the lap time */
    if (running && cfg.gcSay !== false && cfg.voiceOn !== false && cfg.raceOn !== false && cfg.closeOn && !prcNow) try {
      var gOrd = all.slice().sort(function (a, b) { return (+a.position || 999) - (+b.position || 999); }), gLead = gOrd.length ? (+gOrd[0].laps || 0) : 0;
      var gMin = Math.max(gcMinNow(), 0.0005), gSec = closeSecNow();
      var gTxt = function (v) { var t = Math.abs(v).toFixed(1); if (t === '0.0') t = '0.1'; return t.charAt(0) === '0' ? '영점' + '영일이삼사오육칠팔구'.charAt(+t.charAt(2)) + '초' : t + '초'; };   /* v3.2.61: 0.8 → 영점팔초 (iOS가 "영 팔"로 끊지 않게) */
      if (gLead > 0 && closeTimeOk()) gOrd.forEach(function (d, i) {
        if (!match(d)) return;
        var me = bhdSt[keyOf(d)], bk = gOrd[i + 1], bs = bk && bhdSt[keyOf(bk)];
        if (me && me.fr && i > 0 && me.v >= 0 && me.v <= gSec && me.dl === me.dl && Math.abs(me.dl) >= gMin) say(keyOf(d) + ':ga', '앞차와 ' + gTxt(me.dl) + (me.dl < 0 ? ' 줄임' : ' 벌어짐'), -1, holdFor(keyOf(d)));
        if (bs && bs.fr && bs.v >= 0 && bs.v <= gSec && bs.dl === bs.dl && Math.abs(bs.dl) >= gMin) say(keyOf(d) + ':gb', (bs.dl < 0 ? '뒤차가 ' + gTxt(bs.dl) + ' 다가옴' : '뒤차와 ' + gTxt(bs.dl) + ' 더 벌어짐'), -1);
      });
    } catch (e) {}
    Object.keys(bhdSt).forEach(function (k) { if (bhdSt[k]) bhdSt[k].fr = 0; });
    updFuel(all);
    backfill(); lhSave();
    renderRaceBoard();
  }
  seed();
  renderColList();
  setTab(trkOnly ? 'trk' : pracOnly ? 'prac' : (DESK && /\/live\//.test(location.pathname)) || cfg.tab === 'trk' ? 'board' : cfg.tab);   /* PC app: a live scoring page always opens on Live Race (not the last tab) */
  var vsaid = {}, vseen = {}, vsid = '';
  function voiceTick() {
    var sc = SC(); if (!sc || !sc.driverData) return;
    var all = list(sc.driverData), sid = sessId(sc), prc = isPractice(sc);
    if (sid !== vsid) { vsid = sid; vseen = {}; vsaid = {}; vstat = { sid: sid, loops: 0, ok: 0, miss: 0, why: {} }; vstatShow(); }
    /* registered by a few letters / 초성: the first driver on the course they fit becomes the driver */
    if (cfg.selQ && !myName()) { var hit = all.filter(function (d) { return kmatch(pName(nameOf(d)), cfg.selQ); })[0]; if (hit) { setPerson(nameOf(hit)); } }
    all.forEach(function (d) {
      if (!match(d)) return;
      var key = keyOf(d), L = +d.laps || 0, prev = vseen[key]; vseen[key] = L;
      if (prev === undefined) return;   /* first sight this session: nothing to say yet (LiveRC sends no lap-0 crossing, so no "스타트") */
      if (L < prev) { delete vsaid[key]; return; }
      if (L <= prev || L < 1) return;
      vstat.loops++; vstatShow();
      /* safety net: the main loop should have called this lap within 1.5 s — if it did not (an error, a stall), say the lap time itself */
      setTimeout(function () {
        try {
          if (vsaid[key] >= L || !running || muted || cfg.voiceOn === false || (rs.fin && rs.fin[key])) return;
          vsaid[key] = L;
          var parts = []; if (cfg.sayLap) parts.push(L + '랩'); if (cfg.sayTime) parts.push(sayTime(d.lapTime));
          say(key, parts.filter(Boolean).join(', ') || sayTime(d.lapTime), -1, 0, true); vstat.why['보완'] = (vstat.why['보완'] || 0) + 1;
        } catch (e) {}
      }, 1500);
    });
  }
  var timer = setInterval(tick, 250), timerL = setInterval(function () { updLive(); try { updRem(); } catch (e) {} }, 200), timerV = setInterval(function () { try { voiceTick(); } catch (e) {} }, 250);
  function stopAll() {
    clearInterval(timerV);
    clearInterval(timer); clearInterval(timer2); clearInterval(timerL); try { vq = []; clearTimeout(vqT); vqGen++; } catch (e) {}
    if (running) { running = false; try { if (NB) native({ type: 'stop' }); else if (hasSpeech) spCancel(); } catch (e) {} if (!wakeLx()) wakeOff(); audioOff(); }
    try { css.remove(); } catch (e) {}
    if (window.__voiceLap === api) delete window.__voiceLap;
  }
  var api = {
    ver: VER,
    toggle: function () { showPanel(panel.style.display === 'none'); },
    stop: function () { root.remove(); stopAll(); }
  };
  window.__voiceLap = api;
  if (cfg.syncUrl) syncStart();
  else gmGet(function (v) {   /* userscript: the Drive address is shared by every track's site */
    try { var a = v ? JSON.parse(v) : null; if (a && a[0]) { cfg.syncUrl = a[0]; cfg.syncKey = a[1] || ''; $('vl_surl').value = cfg.syncUrl; $('vl_skey').value = cfg.syncKey; } } catch (e) {}
    syncStart();
  });
  if (warnOld) showWarn();
  hint(SC() ? '선수를 체크하면 바로 안내가 시작돼요. 탭은 열어두세요.' : pracOnly ? '' : '⚠ 아직 스코어링 데이터를 찾지 못했습니다. LiveRC 트랙의 라이브 스코어링 화면(…liverc.com/live/scoring/)을 열어주세요.');
  if (window.__vlSyncNote) { hint(window.__vlSyncNote); delete window.__vlSyncNote; }
  }
})();
