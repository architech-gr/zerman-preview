/* zerman.gr — μικρές λειτουργίες χωρίς βιβλιοθήκες και χωρίς cookies */
(function () {
  'use strict';
  var root = document.documentElement;
  var en = root.lang === 'en', L = function (g, e) { return en ? e : g; };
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
  var expBtns = $$('.exp-btn');
  function expand(btn) { expBtns.forEach(function (b) { var on = b === btn; b.setAttribute('aria-expanded', on ? 'true' : 'false'); b.parentNode.classList.toggle('exp', on); }); }
  expBtns.forEach(function (b) { b.addEventListener('click', function () { expand(b.getAttribute('aria-expanded') === 'true' ? null : b); }); });
  function closeMenu() { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); expand(null); }
  if (menuBtn && nav) {
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('open')) { closeMenu(); menuBtn.focus(); } });
    nav.addEventListener('click', function (e) { var a = e.target.closest('a'); if (a && a.hash && a.pathname === location.pathname) closeMenu(); });
  }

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
      $('span', st).textContent = open ? L('Ανοιχτά τώρα · έως 19:30', 'Open now · until 19:30') : L('Κλειστά τώρα · Δευτέρα–Παρασκευή 8:00–19:30', 'Closed now · Monday–Friday 8:00–19:30 (Greek time)');
    } catch (e) {}
  }

  /* Αναζήτηση στα περιεχόμενα του site (ο κατάλογος βρίσκεται στο search-index.js) */
  var dlg = $('dialog.search');
  function norm(s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ς/g, 'σ'); }
  /* Θέμα λέξης: αφαιρείται η κατάληξη, ώστε «άδειες», «αδειών» και «άδεια» να βρίσκουν τις ίδιες σελίδες */
  var ENDS = (en ? 'ations ation ings ing ies ied ed es s y e' : 'ματων ματοσ ματα εισ εων εωσ ουσ ων οσ ου οι εσ ησ ασ μα ισ ο α η ε ι υ').split(' ');
  function stem(w) {
    for (var i = 0; i < ENDS.length; i++) { var n = w.length - ENDS[i].length; if (n >= 4 && w.slice(n) === ENDS[i]) return w.slice(0, n); }
    return w;
  }
  /* « λέξη λέξη …»: κάθε λέξη με κενό μπροστά, και τα αρκτικόλεξα χωρίς τελείες (Π.Ε.Α. → πεα) */
  function words(s) { s = norm(s); return ' ' + (s + ' ' + s.replace(/\./g, '')).replace(/[^a-z0-9\u0370-\u03ff]+/g, ' ') + ' '; }
  if (dlg && window.ZERMAN_INDEX) {
    var input = $('input', dlg), list = $('ol', dlg), empty = $('.empty', dlg);
    var render = function () {
      var q = norm(input.value).replace(/\./g, '').split(/[^a-z0-9\u0370-\u03ff]+/).filter(Boolean);
      list.innerHTML = '';
      if (!q.length) { empty.hidden = false; empty.textContent = L('Γράψτε τι ψάχνετε, π.χ. «ταυτότητα κτιρίου» ή «προ του 1955».', 'Type what you are looking for, e.g. “building identity” or “appeal”.'); return; }
      var hits = window.ZERMAN_INDEX.map(function (d) {
        if (!d.w) { d.w = words(d.t + ' ' + d.x); d.v = words(d.t); }
        var score = 0;
        for (var i = 0; i < q.length; i++) {
          if (d.w.indexOf(' ' + q[i]) > -1) score += d.v.indexOf(' ' + q[i]) > -1 ? 4 : 2;
          else { var r = ' ' + stem(q[i]); if (d.w.indexOf(r) < 0) return null; score += d.v.indexOf(r) > -1 ? 3 : 1; }
        }
        return { d: d, s: score };
      }).filter(Boolean).sort(function (a, b) { return b.s - a.s; }).slice(0, 12);
      empty.hidden = hits.length > 0;
      if (!hits.length) empty.textContent = L('Δεν βρέθηκε σελίδα με αυτούς τους όρους.', 'No page was found with these terms.');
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

  /* Σύνδεσμος προς ενότητα από άλλη σελίδα: η θέση ξαναβρίσκεται αφού στοιχηθεί το κείμενο και αλλάξουν τα ύψη */
  if (location.hash.length > 1) addEventListener('load', function () { setTimeout(function () {
    var t = null; try { t = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (e) {}
    if (t && Math.abs(t.getBoundingClientRect().top) < innerHeight) t.scrollIntoView();
  }, 350); });

  /* Άρθρα: γραμμή προόδου ανάγνωσης και ενεργή ενότητα στα περιεχόμενα */
  var bar = $('.progress'), prose = $('article .prose');
  if (bar && prose) {
    var links = $$('.toc a[href^="#"]'), heads = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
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
    $$('[data-cat-item]').forEach(function (it) { it.hidden = !(c === 'all' || it.getAttribute('data-cat-item').split('|').indexOf(c) >= 0); });
  });

  /* Φωτογραφίες έργων: προβολή σε πλήρη οθόνη με επόμενη και προηγούμενη (κουμπιά, βέλη πληκτρολογίου, σύρσιμο) */
  var shots = $$('.gallery a');
  if (shots.length && window.HTMLDialogElement) {
    var lb = document.createElement('dialog'), at = 0, x0 = null, svg = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>'; };
    lb.className = 'lb'; lb.setAttribute('aria-label', L('Φωτογραφίες έργου', 'Project photographs'));
    lb.innerHTML = '<figure><img alt=""><figcaption aria-live="polite"></figcaption></figure>' +
      '<button type="button" class="pv" aria-label="' + L('Προηγούμενη φωτογραφία', 'Previous photograph') + '">' + svg('M15 5l-7 7 7 7') + '</button>' +
      '<button type="button" class="nx" aria-label="' + L('Επόμενη φωτογραφία', 'Next photograph') + '">' + svg('M9 5l7 7-7 7') + '</button>' +
      '<button type="button" class="x" aria-label="' + L('Κλείσιμο', 'Close') + '">' + svg('M6 6l12 12M18 6L6 18') + '</button>';
    document.body.appendChild(lb);
    var big = $('img', lb), cap = $('figcaption', lb);
    var show = function (i) {
      at = (i + shots.length) % shots.length;
      var th = $('img', shots[at]);
      big.src = shots[at].href; big.alt = th ? th.alt : '';
      cap.textContent = (at + 1) + ' / ' + shots.length;
      if (shots.length > 1) new Image().src = shots[(at + 1) % shots.length].href;
    };
    if (shots.length < 2) $('.pv', lb).hidden = $('.nx', lb).hidden = true;
    shots.forEach(function (a, i) { a.addEventListener('click', function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault(); show(i); lb.showModal(); root.style.overflow = 'hidden';
    }); });
    $('.pv', lb).addEventListener('click', function () { show(at - 1); });
    $('.nx', lb).addEventListener('click', function () { show(at + 1); });
    $('.x', lb).addEventListener('click', function () { lb.close(); });
    $('figure', lb).addEventListener('click', function (e) { if (e.target !== big) lb.close(); });
    lb.addEventListener('close', function () { root.style.overflow = ''; shots[at].focus(); });
    lb.addEventListener('keydown', function (e) { if (shots.length > 1 && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); show(at + (e.key === 'ArrowLeft' ? -1 : 1)); } });
    lb.addEventListener('touchstart', function (e) { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
    lb.addEventListener('touchend', function (e) { if (x0 === null || shots.length < 2) return; var dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 45) show(at + (dx > 0 ? -1 : 1)); });
  }

  /* Αντιγραφή διεύθυνσης */
  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var txt = b.getAttribute('data-copy'), old = b.textContent;
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { b.textContent = L('Αντιγράφηκε', 'Copied'); }, function () { b.textContent = txt; });
      setTimeout(function () { b.textContent = old; }, 2500);
    });
  });

  /* Φόρμα επικοινωνίας: στέλνει στο /minima.php. Αν αποτύχει, δίνει έτοιμο μήνυμα για το πρόγραμμα email και το τηλέφωνο. */
  var f = $('#contact-form');
  if (f) f.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = function (id) { return (document.getElementById(id).value || '').trim(); };
    var out = $('#cf-out'), btn = $('button[type=submit]', f) || f.querySelector('button'), to = f.getAttribute('data-to'), tel = f.getAttribute('data-tel');
    var show = function (cls, txt) { out.hidden = false; out.className = 'note ' + cls; out.textContent = txt; };
    var fail = function () {
      if (!to) { show('cf-bad', L('Το μήνυμα δεν στάλθηκε. Καλέστε μας στο ', 'The message was not sent. Call us on ') + tel + '.'); return; }
      show('cf-bad', L('Το μήνυμα δεν στάλθηκε. Στείλτε το από το δικό σας email στο ', 'The message was not sent. Send it from your own email to '));
      var a = document.createElement('a');
      a.href = 'mailto:' + to + '?subject=' + encodeURIComponent(v('cf-topic')) + '&body=' + encodeURIComponent(v('cf-message') + '\n\n' + v('cf-name') + (v('cf-phone') ? L('\nΤηλ.: ', '\nTel.: ') + v('cf-phone') : ''));
      a.textContent = to; out.appendChild(a); out.appendChild(document.createTextNode(L(' ή καλέστε στο ', ' or call ') + tel + '.'));
    };
    if (f.getAttribute('data-demo')) { show('cf-ok', L('Δοκιμαστικό site: η φόρμα είναι σωστά συμπληρωμένη, αλλά από εδώ δεν στέλνεται μήνυμα.', 'Test site: the form is filled in correctly, but no message is sent from here.')); return; }
    var data = new FormData(f); data.append('lang', document.documentElement.lang);
    btn.disabled = true; show('', L('Αποστολή…', 'Sending…'));
    fetch(f.getAttribute('action'), { method: 'POST', body: data }).then(function (r) { return r.text().then(function (t) {
      if (r.ok && t.trim() === 'ok') { show('cf-ok', L('Το μήνυμα στάλθηκε. Θα σας απαντήσουμε στο ', 'Your message has been sent. We will reply to ') + v('cf-email') + '.'); f.reset(); }
      else if (r.status === 422) show('cf-bad', t);
      else fail();
    }); }).catch(fail).then(function () { btn.disabled = false; });
  });
})();

/* Πλήρης στοίχιση με ομοιόμορφα κενά. Οι αλλαγές γραμμής επιλέγονται για ολόκληρη την παράγραφο μαζί (όχι γραμμή-γραμμή,
   όπως κάνει ο browser), με ελληνικό συλλαβισμό και ανεπαίσθητη προσαρμογή στο διάστιχο των γραμμάτων.
   Το κείμενο δεν αλλάζει: η παύλα συλλαβισμού είναι μόνο οπτική και δεν αντιγράφεται. */
(function(){
  var SEL="main p,main blockquote,main dd,.prose li",SKIP=".team article:not(.lead-eng),.eyebrow,.crumbs,.meta,.filters,.figures,.site-foot,.site-head,.search,form,.btn,.adr,.logos,table",
      LS=.014,EN={experience:[2,4,6],communication:[3,5,7],maximum:[4],knowledge:[5],engineering:[2,5,8],together:[2,4]},V="αεηιουωάέήίόύώϊϋΐΰ",
      ON=" βγ βδ βλ βρ γδ γκ γλ γν γρ δρ θλ θν θρ κβ κλ κν κρ κτ μν μπ ντ πλ πν πρ πτ σβ σγ σθ σκ σλ σμ σν σπ στ σφ σχ τζ τμ τρ τσ φθ φκ φλ φρ φτ χθ χλ χν χρ χτ ";
  var HY=null;
  function hyph(w){ /* αγγλικές σελίδες: έτοιμος κατάλογος λέξεων (hyph-en.js) */
    if(!HY){HY={};String(window.HYPH_EN||"").split(" ").forEach(function(x){HY[x.replace(/-/g,"")]=x})}
    var x=HY[w.toLowerCase()],o=[],i,n=0;if(!x)return o;for(i=0;i<x.length;i++)if(x[i]==="-")o.push(n);else n++;return o;
  }
  function syl(w){ /* θέσεις συλλαβισμού */
    if(window.HYPH_EN&&/^[A-Za-z]+$/.test(w))return /^[A-Za-z][a-z]+$/.test(w)&&!/^zerman$/i.test(w)?hyph(w):[];
    var o=[],i,j,l=w.length;if(EN[w.toLowerCase()])return EN[w.toLowerCase()];if(l<6||!/^[Α-ΩΆ-Ώα-ωά-ώϊϋΐΰ][α-ωά-ώϊϋΐΰ]+$/.test(w))return o;
    w=w.toLowerCase();
    for(i=0;i<l;i++){if(V.indexOf(w[i])<0)continue;for(j=i+1;j<l&&V.indexOf(w[j])<0;)j++;
      if(j>=l)break;if(j===i+1)continue;
      var c=w.slice(i+1,j),k=c.length===1||ON.indexOf(" "+c.slice(0,2)+" ")>-1?i+1:i+2;
      if(k>=2&&l-k>=3)o.push(k)}
    return o;
  }
  /* Μερικοί browsers δεν αλλάζουν γραμμή στο <wbr> όταν ισχύει nowrap και το κείμενο βγαίνει έξω από το πλαίσιο (28.12.2026).
     Εκεί μπαίνει <br> και τα κενά ορίζονται ρητά. */
  var WBR=null;
  function wbrOk(){
    if(WBR===null){var d=document.createElement("div");d.style.cssText="position:absolute;visibility:hidden;width:1px;white-space:nowrap;font:16px/20px sans-serif";
      d.innerHTML='<span>aa</span><wbr class="jb"><span>bb</span>';document.body.appendChild(d);WBR=d.offsetHeight>30;d.remove()}
    return WBR;
  }
  function undo(p){
    if(!p._j)return;p._j=0;p.style.whiteSpace=p.style.textAlign=p.style.hyphens="";
    p.querySelectorAll("wbr.jb,br.jb,i.jh").forEach(function(e){e.remove()});
    p.querySelectorAll("span.jl").forEach(function(e){while(e.firstChild)e.parentNode.insertBefore(e.firstChild,e);e.remove()});
    p.normalize();
  }
  function fit(p){
    undo(p);
    if(!p.offsetWidth||p.closest(SKIP)||p.querySelector("br,img,svg,p,ul,ol,div,button,.btn"))return;
    var cs=getComputedStyle(p);if(/center|right|end/.test(cs.textAlign)||/flex|grid/.test(cs.display))return;
    var fs=parseFloat(cs.fontSize),W=p.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight)-.6,
        r=document.createRange(),w=document.createTreeWalker(p,4),n,nodes=[],txt="",map=[],i,j;
    while(n=w.nextNode()){nodes.push(n);for(i=0;i<n.data.length;i++)map.push([n,i]);txt+=n.data}
    if(txt.trim().length<40)return;
    p._j=1;p.style.whiteSpace="nowrap";p.style.textAlign="left";p.style.hyphens="manual";
    function X(k,right){r.setStart(map[k][0],map[k][1]);r.setEnd(map[k][0],map[k][1]+1);var b=r.getBoundingClientRect();return right?b.right:b.left}
    var a=txt.search(/\S/),e=txt.search(/\s*$/),x0=X(a),full=X(e-1,1)-x0;
    if(full<=W){undo(p);return}
    /* υποψήφιες αλλαγές: {t: τέλος γραμμής, s: αρχή επόμενης, h: με παύλα} */
    var B=[{s:a,x:x0,g:0}],g=0,re=/[ \n\t\r]+|[^ \n\t\r]+/g,m;re.lastIndex=a;
    while((m=re.exec(txt))&&m.index<e){
      var q=m.index,t=m[0];
      if(/^[ \n\t\r]/.test(t)){B.push({t:q,s:q+t.length,h:0,g:g});g++;continue}
      var wr=/[Α-ΩΆ-Ώα-ωά-ώϊϋΐΰA-Za-z]+/g,v,cuts={};
      if(!/[@.:]\S/.test(t))while(v=wr.exec(t)){(v[0].length===t.length||/^[^\wΑ-Ωα-ω]*$/.test(t.replace(v[0],""))?syl(v[0]):[]).forEach(function(k){cuts[v.index+k]=k<3?2:1})}
      for(j=2;j<t.length-1;j++)if(/[-–\/]/.test(t[j-1])&&/[^\W\d]|[Α-ώ]/.test(t[j])&&/[Α-ώA-Za-z]/.test(t[j-2])&&/[Α-ώA-Za-z]/.test(t[j+1]||""))cuts[j]=0;
      Object.keys(cuts).map(Number).sort(function(a,b){return a-b}).forEach(function(k){B.push({t:q+k,s:q+k,h:cuts[k],g:g})});
    }
    B.push({t:e,s:e,h:0,g:g,end:1});
    var c=document.createElement("i");c.className="jh";p.appendChild(c);var hw=c.getBoundingClientRect().width;c.remove();
    B.forEach(function(b,k){if(k)b.r=X(b.t-1,1);if(!b.end&&k)b.x=X(b.s)});
    var N=B.length,C=[0],P=[-1],L=[0],G=[0],S=[0],sp=.23*fs;
    for(j=1;j<N;j++){C[j]=1e12;P[j]=-1;
      for(i=j-1;i>=0;i--){
        var nat=B[j].r-B[i].x+(B[j].h?hw:0),ch=B[j].t-B[i].s,free=W-nat;if(free<-LS*fs*ch)break;if(C[i]>=1e12)continue;
        var gp=0,ws=0,gaps=B[j].g-B[i].g-(B[i].h||B[i].t===B[i].s||!i?0:1),ls=0,cost;
        if(B[j].end){ls=free<0?free/ch/fs:0;cost=free>W*.8?60:0;if(free>W*.88)cost=400}
        else{ls=Math.max(-LS,Math.min(LS,free/ch/fs*(free<0?1:.45)));var ex=gaps>0?(free-ls*fs*ch)/gaps/sp:99;
          if(ex>.75&&gaps>0){ls=Math.min(.03,(free-.75*sp*gaps)/ch/fs);ex=(free-ls*fs*ch)/gaps/sp}
          gp=gaps>0?.23+ex*.23+ls:9;ws=gaps>0?ex*sp:0;cost=Math.pow(Math.abs(ex)*3+1,4)+Math.pow(ls*60,4)+(B[j].h>1?90:B[j].h?25:0)+(B[j].h&&B[i].h?120:0)}
        cost+=C[i];if(cost<C[j]){C[j]=cost;P[j]=i;L[j]=ls;G[j]=gp;S[j]=ws}
      }}
    if(P[N-1]<0){undo(p);return}
    var mx=0;for(j=N-1;j>0;j=P[j])mx=Math.max(mx,G[j]);if(mx>.6){undo(p);p._j=1;p.style.textAlign="left";return} /* πολύ σύντομο ή στενό κείμενο: καλύτερα αριστερά παρά με κενά */
    var lines=[];for(j=N-1;j>0;j=P[j])lines.unshift({a:B[P[j]].s,b:B[j].s,h:B[j].h,ls:L[j],ws:S[j],end:B[j].end});
    /* εφαρμογή */
    var ok=wbrOk(),off=0;nodes.forEach(function(n){
      var len=n.data.length,f=document.createDocumentFragment();
      lines.forEach(function(l){
        var u=Math.max(l.a,off),z=Math.min(l.end?1e9:l.b,off+len);if(l===lines[0])u=off;if(u>=z)return;
        var s=document.createElement("span");s.className="jl";if(l.ls)s.style.letterSpacing=l.ls.toFixed(4)+"em";if(!ok&&l.ws>0)s.style.wordSpacing=l.ws.toFixed(3)+"px";s.textContent=n.data.slice(u-off,z-off);
        f.appendChild(s);
        if(!l.end&&l.b<=off+len&&l.b>off){if(l.h){var y=document.createElement("i");y.className="jh";y.setAttribute("aria-hidden","true");f.appendChild(y)}
          var k=document.createElement(ok?"wbr":"br");k.className="jb";f.appendChild(k)}
      });
      n.parentNode.replaceChild(f,n);off+=len});
    if(ok)p.style.textAlign="justify";
    if(p.scrollWidth>p.clientWidth+1){undo(p);p.style.textAlign="left"}      /* δικλίδα: ποτέ κείμενο έξω από το πλαίσιο */
  }
  function run(root){(root||document).querySelectorAll(SEL).forEach(fit)}
  var t,W=innerWidth;
  (document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve()).then(function(){run()});
  addEventListener("resize",function(){if(innerWidth===W)return;W=innerWidth;clearTimeout(t);t=setTimeout(run,150,null)});
  addEventListener("beforeprint",function(){document.querySelectorAll(SEL).forEach(undo)});addEventListener("afterprint",function(){run()});
  document.addEventListener("toggle",function(e){if(e.target.querySelectorAll)run(e.target)},true);
  document.addEventListener("click",function(e){if(e.target.closest&&e.target.closest(".filters"))setTimeout(run,0,null)});
})();

/* Κίνηση των γραφικών μόνο όσο φαίνονται στην οθόνη */
(function(){
  if(!("IntersectionObserver" in window)||matchMedia("(prefers-reduced-motion:reduce)").matches)return;
  var io=new IntersectionObserver(function(es){es.forEach(function(e){e.target.classList.toggle("run",e.isIntersecting)})},{threshold:.2});
  document.querySelectorAll("svg.art").forEach(function(s){if(s.querySelector(".mv"))io.observe(s)});
})();
