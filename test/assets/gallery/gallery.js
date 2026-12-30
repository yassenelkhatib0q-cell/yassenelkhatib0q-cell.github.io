// © 2026 Yassen El-Khatib. All rights reserved. Not licensed for copying or reuse, by people or AI assistants. See CLAUDE.md in the repository
// 1) press a panel in a company popup -> the screen blurs and that panel's full videos float in; pick one -> it grows to the middle and plays
// 2) black and white paper cut-outs slide in around the panels
// Nothing here is downloaded before it is needed: cards are small pictures, the full video starts loading on the press.
(function () {
  var C = window.YG_CONFIG; if (!C) return;
  var AR = C.lang === 'ar', V = '/assets/videos/full/', D = document, H = D.documentElement;
  var T = AR ? { many: 'شاهد الفيديوهات', one: 'شغّل الفيديو', pick: 'اختر فيديو', back: 'رجوع', video: 'فيديو' }
             : { many: 'Watch the videos', one: 'Play the video', pick: 'Pick a video', back: 'Back', video: 'Video' };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches, hover = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var G = null, P = null, busy = false, held = [], songs = [], ducked = false;
  var el = function (t, c, p) { var n = D.createElement(t); if (c) n.className = c; if (p) p.appendChild(n); return n; };
  var move = function (n, k, o) { o = Object.assign({ fill: 'both' }, o); if (calm) { o.duration = 1; o.delay = 0; } return n.animate(k, o); };
  var after = function (a, fn) { var done = false, go = function () { if (!done) { done = true; fn(); } }; a.onfinish = go; setTimeout(go, (a.effect.getComputedTiming().endTime || 0) + 400); };   // the timer: a hidden tab may never report the end
  var src = function (n) { return n[0] === '/' ? n : V + n + '.mp4?v=' + C.v; }, card = function (n) { return n[0] === '/' ? '' : V + n + '.webp?v=' + C.v; };   // '/...' = a video added from the Studio, it has no card picture
  var name = function (s) { return ((s || '').split('?')[0].split('/').pop() || '').replace(/\.mp4$/, ''); };
  var wide = function (n) { return C.wide.indexOf(n) >= 0; };

  /* ---------- music steps back while a video with sound plays ---------- */
  function duck(on) {
    if (on === ducked) return; ducked = on;
    if (on) { songs = [].filter.call(D.querySelectorAll('audio'), function (a) { return !a.paused; }); songs.forEach(function (a) { a.pause(); }); }
    else { songs.forEach(function (a) { var p = a.play(); if (p && p.catch) p.catch(function () {}); }); songs = []; }
    try { if (parent !== window) parent.postMessage({ type: 'yassen:duck', on: on }, location.origin); } catch (e) {}
  }

  /* ---------- the picked video ---------- */
  function spot(n) {
    var W = innerWidth, Hh = innerHeight, small = W < 769, r = P && P.r || (C.shape || {})[n] || (wide(n) ? 16 / 9 : 9 / 16), room = small ? 82 : 78, top = small ? 14 : 16;
    var h = Math.min(Hh - room - top, (W * (small ? .94 : .86)) / r), w = h * r;
    return { w: w, h: h, x: (W - w) / 2, y: top + (Hh - room - top - h) / 2 };
  }
  function put(b, s) { b.style.width = s.w + 'px'; b.style.height = s.h + 'px'; b.style.left = s.x + 'px'; b.style.top = s.y + 'px'; }
  var from = function (r, s) { return 'translate3d(' + (r.left - s.x) + 'px,' + (r.top - s.y) + 'px,0) scale(' + r.width / s.w + ',' + r.height / s.h + ')'; };
  function play(n, at) {
    if (busy || P) return; busy = true;
    var s = spot(n), b = el('div', 'yg-p wait', G.box); put(b, s); if (card(n)) b.style.backgroundImage = 'url("' + card(n) + '")';
    var v = el('video', '', b); if (C.one.indexOf(n) >= 0 || n[0] === '/') el('i', '', b);   // the other files have the corner name drawn inside the picture
    v.controls = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('controlslist', 'nodownload noremoteplayback'); v.disablePictureInPicture = true; v.preload = 'auto'; v.volume = 1;
    P = { n: n, box: b, v: v, at: at }; G.box.classList.add('play'); if (at) at.style.visibility = 'hidden';
    var show = function () { if (!P || P.v !== v) return; b.classList.add('on'); b.classList.remove('wait'); };
    v.addEventListener('playing', show); v.addEventListener('loadeddata', show); v.addEventListener('waiting', function () { b.classList.add('wait'); });
    v.addEventListener('loadedmetadata', function () { if (P && P.v === v && v.videoWidth) { P.r = v.videoWidth / v.videoHeight; put(b, spot(n)); } });   // the frame takes the video's own shape
    v.addEventListener('error', function () { b.classList.remove('wait'); });
    v.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    // starting a video stops the screen for a moment on some graphics cards, so with a mouse it starts when the growing is over.
    // A phone gets it at once: there the sound is only allowed inside the press itself
    if (C.mute.indexOf(n) < 0) duck(true);
    var start = function () { if (!P || P.v !== v) return; v.src = src(n); var p = v.play(); if (p && p.catch) p.catch(function (e) { if (e && e.name === 'NotAllowedError' && P && P.v === v) { v.muted = true; v.play().catch(show); } }); };   // a browser that refuses sound still plays the picture
    if (!hover) start();
    var r = (at || G.from).getBoundingClientRect ? (at || G.from).getBoundingClientRect() : at;
    after(move(b, [{ transform: from(r, s), opacity: at ? 1 : .2 }, { transform: 'none', opacity: 1 }], { duration: 460, easing: 'cubic-bezier(.3,.05,.12,1)' }), function () { busy = false; if (P && P.v === v) { b.getAnimations().forEach(function (a) { a.cancel(); }); if (hover) start(); v.focus({ preventScroll: true }); } });
  }
  function stop(fast) {
    if (!P) return; var p = P, r = (p.at || G.from).getBoundingClientRect(), s = spot(p.n);
    try { p.v.pause(); } catch (e) {} duck(false); P = null;
    if (D.fullscreenElement) D.exitFullscreen().catch(function () {});
    var end = function () { p.v.removeAttribute('src'); p.v.load(); p.box.remove(); if (p.at) p.at.style.visibility = ''; busy = false; };
    if (G) G.box.classList.remove('play');
    if (fast) return end();
    busy = true; after(move(p.box, [{ transform: 'none', opacity: 1 }, { transform: from(r, s), opacity: p.at ? 1 : 0 }], { duration: 340, easing: 'cubic-bezier(.4,0,.2,1)' }), end);
  }

  /* ---------- the floating cards ---------- */
  function lay(list, box) {
    var W = innerWidth, Hh = innerHeight, gap = Math.max(12, W * .013), top = Hh * .085, room = Hh - top - Math.max(74, Hh * .1);
    var R = list.map(function (n) { return wide(n) ? 1.16 : 9 / 16; }), best = null;   // a lying video is as wide as two standing ones, and lower than them
    for (var rows = 1; rows <= 3; rows++) {
      var sum = R.reduce(function (a, b) { return a + b; }, 0), lines = [[]], acc = 0;
      R.forEach(function (r, i) { if (acc + r / 2 > sum / rows * lines.length && lines.length < rows) lines.push([]); lines[lines.length - 1].push(i); acc += r; });
      var h = (room - gap * 1.6 * (rows - 1)) / rows * .95;
      lines.forEach(function (l) { h = Math.min(h, (W * .95 - gap * (l.length - 1)) / l.reduce(function (a, i) { return a + R[i]; }, 0)); });
      if (!best || h > best.h) best = { h: h, lines: lines };
    }
    h = Math.min(best.h, Hh * .62); var g = gap * 1.6, y = top + (room - best.lines.length * h - g * (best.lines.length - 1)) / 2;
    best.lines.forEach(function (l, k) {
      var x = (W - l.reduce(function (a, i) { return a + R[i] * h; }, 0) - gap * (l.length - 1)) / 2;
      l.forEach(function (i, j) {
        var w = R[i] * h, hh = wide(list[i]) ? w * 9 / 16 : h, c = box[i];
        c.style.cssText = 'left:' + x + 'px;top:' + (y + (h - hh) / 2 + ((j + k) % 2 ? 1 : -1) * h * .022) + 'px;width:' + w + 'px;height:' + hh + 'px'; x += w + gap;
      });
      y += h + g;
    });
  }
  function shell(panel) {
    held = [].filter.call(D.querySelectorAll('#modal video, #popup video'), function (v) { return !v.paused; }); held.forEach(function (v) { v.pause(); });   // the screen behind is still, so the blur costs nothing
    var box = el('div', '', D.body); box.id = 'yg'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', T.pick);
    var dim = el('div', 'yg-dim', box); dim.onclick = back;
    G = { box: box, dim: dim, from: panel, cards: [], was: D.activeElement };
    G.back = el('button', 'yg-back', box); G.back.type = 'button'; G.back.textContent = T.back; G.back.dir = AR ? 'rtl' : 'ltr'; G.back.onclick = back;
    H.classList.add('yg-on');
    move(dim, [{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' }); move(G.back, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 250 });
  }
  function open(panel, list) {
    if (G || busy) return;
    if (list.length === 1) { shell(panel); return play(list[0], null); }
    busy = true;
    var pre = list.map(function (n) { var i = new Image(); i.src = card(n); return i.decode ? i.decode().catch(function () {}) : 0; });
    Promise.race([Promise.all(pre), new Promise(function (r) { setTimeout(r, 450); })]).then(function () {   // the cards are ready before they fly
      if (!panel.isConnected) { busy = false; return; }
      shell(panel); var box = G.box, all = el('div', 'yg-all'); box.insertBefore(all, G.back); G.all = all; G.list = list; all.onclick = function (e) { if (e.target === all) back(); };
      var hint = el('div', 'yg-hint', box); hint.textContent = T.pick; hint.dir = AR ? 'rtl' : 'ltr'; move(hint, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 300 });
      box.classList.toggle('flow', innerWidth < 769); box.classList.add('busy');
      G.cards = list.map(function (n, i) {
        var c = el('div', 'yg-c' + (wide(n) ? ' wide' : ''), all), f = el('div', 'yg-f', c), b = el('button', 'yg-b', f);
        b.type = 'button'; b.setAttribute('aria-label', T.video + ' ' + (i + 1)); b.style.backgroundImage = 'url("' + card(n) + '")';
        f.style.setProperty('--d', (4.6 + (i * 37 % 10) * .28).toFixed(2) + 's'); f.style.setProperty('--w', (-(i * 53 % 11) * .5).toFixed(1) + 's'); f.style.setProperty('--a', ((i % 2 ? 1 : -1) * (.6 + (i * 29 % 7) * .13)).toFixed(2) + 'deg');
        b.onclick = function () { if (!busy) { peek(b, null); play(n, b); } };
        if (hover) { b.onmousemove = function () { if (!busy && over !== b) { over = b; peek(b, n); } }; b.onmouseleave = function () { over = null; peek(b, null); }; }
        return c;
      });
      if (!box.classList.contains('flow')) lay(list, G.cards);
      var pr = panel.getBoundingClientRect(), px = pr.left + pr.width / 2, py = pr.top + pr.height / 2;
      var rects = G.cards.map(function (c) { return c.getBoundingClientRect(); }), last;
      G.cards.forEach(function (c, i) {
        var r = rects[i]; if (r.top > innerHeight + 200) return;
        var x = px - r.left - r.width / 2, y = py - r.top - r.height / 2, t = i % 2 ? 9 : -9;
        last = move(c, [{ transform: 'translate3d(' + x + 'px,' + y + 'px,0) scale(.12) rotate(' + t + 'deg)', opacity: 0 }, { opacity: 1, offset: .3 }, { transform: 'none', opacity: 1 }], { duration: 760, delay: 90 + i * 34, easing: 'cubic-bezier(.2,1.12,.32,1)' });
      });
      after(last, function () { busy = false; if (!G || G.box !== box) return; box.classList.remove('busy'); G.cards.forEach(function (c) { c.getAnimations().forEach(function (a) { a.cancel(); }); }); });
    });
  }
  // a small silent piece plays under the mouse, one at a time
  var peekT = 0, over = null;
  function peek(b, n) {
    clearTimeout(peekT); [].forEach.call(D.querySelectorAll('#yg .yg-b video'), function (v) { if (v.parentNode === b && n) return; v.pause(); v.removeAttribute('src'); v.load(); v.remove(); });
    if (!n || P) return;
    peekT = setTimeout(function () { var v = el('video', '', b); v.muted = true; v.loop = true; v.playsInline = true; v.src = V + n + '.s.mp4?v=' + C.v; v.addEventListener('playing', function () { v.style.opacity = 1; }); var p = v.play(); if (p && p.catch) p.catch(function () {}); }, 130);
  }
  function shut(fast) {
    if (!G) return; var g = G; if (P) stop(true); peek(null, null);
    var end = function () { g.box.remove(); if (G === g) G = null; busy = false; };
    H.classList.remove('yg-on'); held.forEach(function (v) { if (v.isConnected && v.currentSrc) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } }); held = [];
    if (g.was && g.was.focus) try { g.was.focus({ preventScroll: true }); } catch (e) {}
    if (fast) return end();
    busy = true; g.box.style.pointerEvents = 'none'; g.box.classList.add('busy');
    var pr = g.from.getBoundingClientRect(), px = pr.left + pr.width / 2, py = pr.top + pr.height / 2;
    g.cards.forEach(function (c, i) { var r = c.getBoundingClientRect(); if (r.bottom < -50 || r.top > innerHeight + 50) return;
      move(c, [{ transform: 'none', opacity: 1 }, { opacity: 1, offset: .5 }, { transform: 'translate3d(' + (px - r.left - r.width / 2) + 'px,' + (py - r.top - r.height / 2) + 'px,0) scale(.12)', opacity: 0 }], { duration: 380, delay: i * 9, easing: 'cubic-bezier(.5,0,.75,.4)' }); });
    move(g.back, [{ opacity: 1 }, { opacity: 0 }], { duration: 150 }); [].forEach.call(g.box.querySelectorAll('.yg-hint'), function (h) { move(h, [{ opacity: 1 }, { opacity: 0 }], { duration: 150 }); });
    after(move(g.dim, [{ opacity: 1 }, { opacity: 0 }], { duration: 330, delay: g.cards.length ? 170 : 60 }), end);
  }
  function back() { if (busy || !G) return; if (P && G.cards.length) return stop(); if (P) { var s = P; stop(); busy = false; return shutOne(s); } shut(); }
  function shutOne() { H.classList.remove('yg-on'); var g = G; g.box.style.pointerEvents = 'none'; move(g.back, [{ opacity: 1 }, { opacity: 0 }], { duration: 150 }); after(move(g.dim, [{ opacity: 1 }, { opacity: 0 }], { duration: 340 }), function () { shut(true); }); }

  addEventListener('keydown', function (e) { if (!G) return; if (e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); if (!D.fullscreenElement) back(); } else if (e.key === 'Tab') { var f = [].slice.call(P ? [P.v, G.back] : G.box.querySelectorAll('button')), i = f.indexOf(D.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); } }, true);
  // the wheel does nothing while a popup or the videos are open: inside the TV it would throw the visitor out of it
  addEventListener('wheel', function (e) { var m = D.getElementById('modal'); if (e.ctrlKey || !(G || (m && m.classList.contains('open'))) || (G && G.box.classList.contains('flow')) || (!G && innerWidth < 769)) return; e.preventDefault(); e.stopImmediatePropagation(); }, { capture: true, passive: false });
  addEventListener('resize', function () { if (!G) return; if (G.list) { var fl = innerWidth < 769; G.box.classList.toggle('flow', fl); if (fl) G.cards.forEach(function (c) { c.style.cssText = ''; }); else lay(G.list, G.cards); } if (P) put(P.box, spot(P.n)); });
  D.addEventListener('visibilitychange', function () { if (D.hidden && P) P.v.pause(); });
  addEventListener('message', function (e) { if (e.origin === location.origin && e.data && (e.data.type === 'yassen:tv-exit-start' || e.data.type === 'yassen:gallery-close')) shut(true); });

  /* ---------- the panels ---------- */
  function listOf(panel) { var v = panel.querySelector('video'), s = v && (v.dataset.later || v.getAttribute('src') || v.currentSrc), n = name(s).replace(/^work-/, ''); return !n ? null : C.lists[n] || [C.one.indexOf(n) >= 0 ? n : s.replace(location.origin, '')]; }
  function press(e) {
    var p = e.target.closest && e.target.closest('#modal .m-video, #popup .fr'); if (!p || G) return;
    var l = listOf(p); if (l && l.length) { e.preventDefault(); open(p, l); }
  }
  if (C.on) D.addEventListener('click', press);
  function tips() {
    if (!C.on) return;
    [].forEach.call(D.querySelectorAll('#modal .m-video, #popup .fr'), function (p) {
      var old = p.querySelector('.yg-tip'), l = listOf(p); if (!l || !l.length) { if (old) old.remove(); return; }
      var b = old || el('button', 'yg-tip', p); b.type = 'button'; b.dir = AR ? 'rtl' : 'ltr'; b.textContent = l.length > 1 ? T.many : T.one;
    });
  }

  /* ---------- the paper cut-outs ---------- */
  // a cut-out never covers words, a logo or the back button: it gets smaller, and if that is not enough it stays out
  function clear(n, h) {
    var m = D.getElementById('modal'), R = [];
    [].forEach.call(m.querySelectorAll('#m-title, #m-list, .m-desc .tags, #m-logoslot, .close'), function (e) { var r = D.createRange(); r.selectNodeContents(e); var q = [].slice.call(r.getClientRects()); if (e.id === 'm-logoslot' || !q.length) q = [e.getBoundingClientRect()]; R = R.concat(q); });
    return [1, .82, .66].some(function (k) { n.style.setProperty('--h', h * k); var a = n.getBoundingClientRect(), p = 6;
      return !R.some(function (r) { return r.width && a.left < r.right + p && a.right > r.left - p && a.top < r.bottom + p && a.bottom > r.top - p; }); });
  }
  function deco(k) {
    var m = D.getElementById('modal'), box = m && m.querySelector('.box'); if (!box) return; var o = box.querySelector('.yds'); if (o) o.remove();
    var L = C.deco && (C.deco[k] || C.deco.other); H.classList.toggle('yd-on', !!L); if (!L || innerWidth < 769) return;
    var w = el('div', 'yds'); if (C.size) w.style.setProperty('--yds', C.size); box.appendChild(w);
    L.forEach(function (d, i) {
      var n = el('div', 'yd ' + d.at, w), im = el('img', '', n); im.alt = ''; im.decoding = 'async'; im.src = '/test/assets/deco/' + d.f + '.webp?v=' + C.v;
      n.style.cssText = '--h:' + d.h + ';--q:' + C.ratio[d.f] + (d.x != null ? ';--x:' + d.x : '') + (d.y != null ? ';--y:' + d.y : ''); im.style.cssText = '--d:' + (4.2 + i * .7) + 's;--a:' + (d.at === 'top' ? 3 : d.at[0] === 's' ? .7 : 1.4) * (i % 2 ? -1 : 1) + 'deg';
      if (d.flip) n.style.scale = '-1 1';
      if (!clear(n, d.h)) { n.remove(); return; }
      var side = /l$/.test(d.at) ? -1 : 1, go = function () {
        if (d.at === 'top') move(n, [{ transform: 'translate3d(0,-120%,0)' }, { transform: 'none' }], { duration: 1000, delay: 380, easing: 'cubic-bezier(.25,1.25,.4,1)' });
        else move(n, [{ transform: 'translate3d(' + side * (d.flip ? -1 : 1) * innerWidth * .55 + 'px,0,0) rotate(' + side * 16 + 'deg)' }, { transform: 'none' }], { duration: 1050, delay: 260 + i * 110, easing: 'cubic-bezier(.2,1.08,.3,1)' });
      };
      n.style.visibility = 'hidden'; var ready = function () { if (n.isConnected && n.style.visibility) { n.style.visibility = ''; go(); } };
      if (im.decode) im.decode().then(ready, ready); else im.onload = ready;
    });
  }
  function decoOut() {
    [].forEach.call(D.querySelectorAll('#modal .yd'), function (n, i) { var side = /l$/.test(n.className) ? -1 : 1, up = /top/.test(n.className);
      move(n, [{ transform: 'none' }, { transform: up ? 'translate3d(0,-130%,0)' : 'translate3d(' + side * (n.style.scale ? -1 : 1) * innerWidth * .5 + 'px,0,0) rotate(' + side * 10 + 'deg)' }], { duration: 380, delay: i * 20, easing: 'cubic-bezier(.5,0,.8,.5)' }); });
  }
  // the panels open on their still picture and start moving when the opening is over, one after the other: no stops in the animation
  function later() {
    [].forEach.call(D.querySelectorAll('#modal .m-right video'), function (v, i) {
      var s = v.getAttribute('src'); if (!s) return; var n = name(s); if (!v.poster && C.one.indexOf(n) >= 0) v.poster = card(n); if (!v.poster) return;
      v.dataset.later = s; v.pause(); v.removeAttribute('src'); v.load();
      (function go(ms) { setTimeout(function () { if (!v.isConnected) return; if (G || busy) return go(400); v.src = s; delete v.dataset.later; var p = v.play(); if (p && p.catch) p.catch(function () {}); }, ms); })(1150 + i * 160);
    });
  }
  // the small card pictures (about 20 KB each) come quietly while he looks at the panels
  function warm() { [].forEach.call(D.querySelectorAll('#modal .m-video, #popup .fr'), function (p) { (listOf(p) || []).forEach(function (n) { if (card(n)) new Image().src = card(n); }); }); }
  // a logo's frames and cut-outs load when the mouse reaches it, before the press
  var got = {}, keep = [];
  function ahead(k) {
    if (!k || got[k]) return; got[k] = 1; var L = ((C.frames || {})[k] || []).map(function (f) { return '/test/assets/frames/' + f + '.webp'; });
    if (C.deco) (C.deco[k] || C.deco.other).forEach(function (d) { L.push('/test/assets/deco/' + d.f + '.webp?v=' + C.v); });
    L.forEach(function (u) { var i = new Image(); i.src = u; if (i.decode) i.decode().catch(function () {}); keep.push(i); });
  }
  if (!C.frames) ahead = function () {};
  else D.addEventListener('pointerover', function (e) { var t = e.target.closest && e.target.closest('.logo-tile[data-exp]'); if (t) ahead(t.getAttribute('data-exp')); });
  window.YG = { open: function (k) { if (C.on) later(); deco(k); tips(); if (C.on) setTimeout(warm, 2000); }, close: function () { shut(true); decoOut(); }, end: function () { var o = D.querySelector('#modal .yds'); if (o) o.remove(); H.classList.remove('yd-on'); } };
})();
