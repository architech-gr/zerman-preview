/* zerman.gr — μικρές λειτουργίες χωρίς βιβλιοθήκες και χωρίς cookies */
(function () {
  'use strict';
  var root = document.documentElement;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  /* Θέμα: ακολουθεί το σύστημα, εκτός αν ο επισκέπτης επιλέξει άλλο. Η επιλογή μένει μόνο στη συσκευή του. */
  function stored() { try { return localStorage.getItem('zerman-theme'); } catch (e) { return null; } }
  function isDark() { return root.getAttribute('data-theme') === 'dark' || (!root.getAttribute('data-theme') && matchMedia('(prefers-color-scheme: dark)').matches); }
  var t = stored();
  if (t === 'dark' || t === 'light') root.setAttribute('data-theme', t);
  var themeBtn = $('.theme-btn');
  if (themeBtn) themeBtn.addEventListener('click', function () {
    var next = isDark() ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('zerman-theme', next); } catch (e) {}
  });

  /* Λογότυπο: αν το αρχείο δεν φορτώσει, εμφανίζεται το όνομα ως κείμενο. */
  $$('.brand img').forEach(function (img) {
    function fail() { img.closest('.brand').classList.add('noimg'); }
    if (img.complete && img.naturalWidth === 0) fail();
    img.addEventListener('error', fail);
  });
  /* Φωτογραφίες έργων: αν λείπει το αρχείο, μένει το σχηματικό γραφικό. */
  $$('img[data-fallback]').forEach(function (img) {
    function fail() { img.hidden = true; var f = img.parentNode.querySelector('.fb'); if (f) f.hidden = false; }
    if (img.complete && img.naturalWidth === 0) fail();
    img.addEventListener('error', fail);
  });

  /* Μενού κινητού */
  var menuBtn = $('.menu-btn'), nav = $('.nav');
  if (menuBtn && nav) menuBtn.addEventListener('click', function () {
    var open = nav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  /* Ωράριο: Δευτέρα–Παρασκευή 08:00–19:30, ώρα Ελλάδας */
  var st = $('.status');
  if (st) {
    try {
      var p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Athens', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
      var o = {}; p.forEach(function (x) { o[x.type] = x.value; });
      var mins = parseInt(o.hour, 10) * 60 + parseInt(o.minute, 10);
      var weekday = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].indexOf(o.weekday) > -1;
      var open = weekday && mins >= 480 && mins < 1170;
      st.classList.add(open ? 'open' : 'closed');
      $('span', st).textContent = open ? 'Ανοιχτά τώρα · έως 19:30' : 'Κλειστά τώρα · Δευτέρα–Παρασκευή 8:00–19:30';
    } catch (e) {}
  }

  /* Αναζήτηση στα περιεχόμενα του site (ο κατάλογος βρίσκεται στο search-index.js) */
  var dlg = $('dialog.search');
  function norm(s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ς/g, 'σ'); }
  if (dlg && window.ZERMAN_INDEX) {
    var input = $('input', dlg), list = $('ol', dlg), empty = $('.empty', dlg);
    var render = function () {
      var q = norm(input.value.trim()).split(/\s+/).filter(Boolean);
      list.innerHTML = '';
      if (!q.length) { empty.hidden = false; empty.textContent = 'Γράψτε τι ψάχνετε, π.χ. «ταυτότητα κτιρίου» ή «προ του 1955».'; return; }
      var hits = window.ZERMAN_INDEX.map(function (d) {
        var hay = norm(d.t + ' ' + d.x), title = norm(d.t), score = 0;
        for (var i = 0; i < q.length; i++) { if (hay.indexOf(q[i]) < 0) return null; score += title.indexOf(q[i]) > -1 ? 3 : 1; }
        return { d: d, s: score };
      }).filter(Boolean).sort(function (a, b) { return b.s - a.s; }).slice(0, 12);
      empty.hidden = hits.length > 0;
      if (!hits.length) empty.textContent = 'Δεν βρέθηκε σελίδα με αυτούς τους όρους.';
      hits.forEach(function (h) {
        var li = document.createElement('li'), a = document.createElement('a'), sm = document.createElement('small');
        a.href = (dlg.getAttribute('data-base') || '') + h.d.u; a.textContent = h.d.t; sm.textContent = h.d.x.slice(0, 130) + '…';
        a.appendChild(sm); li.appendChild(a); list.appendChild(li);
      });
    };
    $$('.search-btn').forEach(function (b) { b.addEventListener('click', function () { dlg.showModal(); input.focus(); render(); }); });
    input.addEventListener('input', render);
    $('form', dlg).addEventListener('submit', function (e) { e.preventDefault(); var a = $('a', list); if (a) a.click(); });
    $('.close', dlg).addEventListener('click', function () { dlg.close(); });
    document.addEventListener('keydown', function (e) { if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); dlg.showModal(); input.focus(); render(); } });
  }

  /* Άρθρα: γραμμή προόδου ανάγνωσης και ενεργή ενότητα στα περιεχόμενα */
  var bar = $('.progress'), prose = $('article .prose');
  if (bar && prose) {
    var links = $$('.toc a'), heads = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
    var tick = function () {
      var r = prose.getBoundingClientRect(), total = r.height - innerHeight * 0.6;
      bar.style.width = Math.max(0, Math.min(1, -r.top / (total || 1))) * 100 + '%';
      var cur = -1; heads.forEach(function (h, i) { if (h && h.getBoundingClientRect().top < 130) cur = i; });
      links.forEach(function (a, i) { a.classList.toggle('on', i === cur); });
    };
    addEventListener('scroll', tick, { passive: true }); tick();
  }

  /* Έργα: φίλτρο κατηγορίας */
  var fl = $('.filters');
  if (fl) fl.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    $$('button', fl).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
    var c = b.getAttribute('data-cat');
    $$('[data-cat-item]').forEach(function (it) { it.hidden = !(c === 'all' || it.getAttribute('data-cat-item') === c); });
  });

  /* Αντιγραφή διεύθυνσης */
  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var txt = b.getAttribute('data-copy'), old = b.textContent;
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { b.textContent = 'Αντιγράφηκε'; }, function () { b.textContent = txt; });
      setTimeout(function () { b.textContent = old; }, 2500);
    });
  });

  /* Φόρμα επικοινωνίας: ανοίγει έτοιμο μήνυμα στο πρόγραμμα email του επισκέπτη. Δεν αποστέλλεται τίποτα από το site. */
  var f = $('#contact-form');
  if (f) f.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = function (id) { return (document.getElementById(id).value || '').trim(); };
    var body = v('cf-message') + '\n\n' + v('cf-name') + (v('cf-phone') ? '\nΤηλ.: ' + v('cf-phone') : '');
    var to = f.getAttribute('data-to'), tel = f.getAttribute('data-tel');
    if (!to) { var o2 = $('#cf-out'); o2.hidden = false; o2.textContent = 'Καλέστε μας στο ' + tel + '.'; return; }
    var href = 'mailto:' + to + '?subject=' + encodeURIComponent(v('cf-topic') || 'Επικοινωνία από το zerman.gr') + '&body=' + encodeURIComponent(body);
    var out = $('#cf-out'); out.hidden = false;
    out.innerHTML = 'Ανοίγει το πρόγραμμα email σας με έτοιμο το μήνυμα. Αν δεν ανοίξει, στείλτε το στο <a href="' + href + '">' + to + '</a> ή καλέστε στο ' + tel + '.';
    location.href = href;
  });
})();

/* Πλήρης στοίχιση χωρίς άνισα κενά: για κάθε παράγραφο δοκιμάζονται ανεπαίσθητες μεταβολές στο διάστιχο των γραμμάτων
   και κρατιέται αυτή με το μικρότερο μέγιστο κενό. Αν καμία δεν αρκεί, η παράγραφος μένει με αριστερή στοίχιση. */
(function(){
  var sel=".prose>p,.prose>ul>li,.prose>ol>li,.prose .ans p",LIMIT=.5,steps=[0,-.004,.004,-.008,.008,-.012,.012,.016];
  function worst(p,fs){
    var w=document.createTreeWalker(p,4),n,r=document.createRange(),m=0,i,b;
    while(n=w.nextNode())for(i=n.data.indexOf(" ");i>-1;i=n.data.indexOf(" ",i+1)){r.setStart(n,i);r.setEnd(n,i+1);b=r.getBoundingClientRect();if(b.width>m)m=b.width}
    return m/fs;
  }
  function fit(p){
    p.style.letterSpacing="";p.style.textAlign="";p.style.hyphens="";
    var cs=getComputedStyle(p);if(cs.textAlign!=="justify"||!p.offsetWidth)return;
    var fs=parseFloat(cs.fontSize),best=9,at=0,i,g;
    for(i=0;i<steps.length;i++){p.style.letterSpacing=steps[i]?steps[i]+"em":"";g=worst(p,fs);if(g<best-.01){best=g;at=steps[i]}if(best<.36)break}
    p.style.letterSpacing=at?at+"em":"";
    if(best>LIMIT){p.style.letterSpacing="";p.style.textAlign="left";p.style.hyphens="manual"}
  }
  function run(){document.querySelectorAll(sel).forEach(fit)}
  var t,W=innerWidth;
  (document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve()).then(run);
  addEventListener("resize",function(){if(innerWidth===W)return;W=innerWidth;clearTimeout(t);t=setTimeout(run,200)});
  document.addEventListener("toggle",function(e){if(e.target.querySelectorAll)e.target.querySelectorAll(".ans p").forEach(fit)},true);
})();
