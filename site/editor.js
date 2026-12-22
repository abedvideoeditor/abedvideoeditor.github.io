/* The built-in editor. It only appears when you open index.html from your own computer.
   Visitors of the online website never see it. */
(function () {
  if (location.protocol !== 'file:' && location.hash !== '#edit') return;

  var clean = document.documentElement.cloneNode(true);   // untouched copy of the page, used when saving
  var site = document.getElementById('site');
  var editing = false, changed = false, sel = null, undo = [];
  var NAMES = { video: 'Video card', tool: 'Tool', box: 'Box', job: 'Job' };

  /* ---------- look of the editor ---------- */
  var css = document.createElement('style');
  css.textContent =
    '#ed{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:99;font:500 15px Inter,system-ui,sans-serif;color:#fff;max-width:calc(100vw - 24px)}' +
    '#ed .bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;background:#1E1E22;border-radius:18px;padding:10px 12px;box-shadow:0 18px 50px -12px rgba(0,0,0,.55)}' +
    '#ed .bar+.bar{margin-top:8px}' +
    '#ed button{font:600 15px Inter,system-ui,sans-serif;color:#fff;background:#3A3A42;border:0;border-radius:11px;padding:10px 14px;cursor:pointer}' +
    '#ed button:hover{background:#50505B}#ed button:focus-visible{outline:3px solid #F0489C;outline-offset:2px}' +
    '#ed button.main{background:#C21A86}#ed button.main:hover{background:#A3156F}' +
    '#ed button[disabled]{opacity:.4;cursor:default}' +
    '#ed .msg{padding:0 6px;max-width:560px;line-height:1.4}#ed .warn{color:#FFC9DF}' +
    '#ed input{font:500 15px Inter,system-ui,sans-serif;padding:9px 12px;border-radius:11px;border:0;width:min(420px,60vw)}' +
    '#ed [hidden]{display:none!important}' +
    '.ed-on .bob,.ed-on .w{animation:none!important}.ed-on .lift:hover,.ed-on .card:hover{transform:none!important}' +
    '.ed-on #cursor{display:none}' +
    '.ed-on #site [contenteditable]{cursor:text;border-radius:6px}' +
    '.ed-on #site [contenteditable]:hover{outline:2px dashed rgba(194,26,134,.55);outline-offset:4px}' +
    '.ed-on #site [contenteditable]:focus{outline:2px solid #C21A86;outline-offset:4px}' +
    '.ed-on #site video,.ed-on #site img{cursor:pointer}' +
    '.ed-sel{outline:3px solid #C21A86!important;outline-offset:4px}';
  document.head.appendChild(css);

  var ui = document.createElement('div'); ui.id = 'ed';
  ui.innerHTML =
    '<div class="bar" data-r="item" hidden><span class="msg" data-r="name"></span>' +
      '<button data-a="video">Change video</button><button data-a="thumb">Change thumbnail</button><button data-a="image">Change picture</button><button data-a="link">Change link</button>' +
      '<button data-a="left">Move left</button><button data-a="right">Move right</button><button data-a="copy">Duplicate</button><button data-a="del">Delete</button></div>' +
    '<div class="bar" data-r="linkbar" hidden><span class="msg">Link opens:</span><input data-r="url" aria-label="Link address"><button data-a="linkok" class="main">Apply</button></div>' +
    '<div class="bar" data-r="note" hidden><span class="msg" data-r="text" role="status"></span><button data-a="ok">OK</button></div>' +
    '<div class="bar"><button data-a="edit" class="main">Edit this page</button>' +
      '<span class="msg" data-r="help" hidden>Click any text to type. Click a video or picture to change it.</span>' +
      '<button data-a="undo" hidden disabled>Undo</button><button data-a="save" class="main" hidden>Save</button><button data-a="done" hidden>Preview</button></div>';
  document.body.appendChild(ui);
  var R = {}, A = {};
  ui.querySelectorAll('[data-r]').forEach(function (e) { R[e.dataset.r] = e; });
  ui.querySelectorAll('[data-a]').forEach(function (e) { A[e.dataset.a] = e; });

  function note(t, warn) { R.text.textContent = t || ''; R.text.className = 'msg' + (warn ? ' warn' : ''); R.note.hidden = !t; }
  function touch(back) { changed = true; if (back) { undo.push(back); A.undo.disabled = false; } }

  /* ---------- text ---------- */
  function hasText(e) { return [].some.call(e.childNodes, function (n) { return n.nodeType === 3 && n.nodeValue.trim(); }); }
  function textOn() {
    site.querySelectorAll('h1,h2,h3,h4,p').forEach(function (e) { e.contentEditable = 'true'; });
    site.querySelectorAll('div,span,a').forEach(function (e) {
      if (hasText(e) && !e.closest('[contenteditable]')) e.contentEditable = 'true';
    });
  }
  function textOff(root) {
    root.querySelectorAll('[contenteditable]').forEach(function (e) { e.removeAttribute('contenteditable'); e.removeAttribute('spellcheck'); });
    root.querySelectorAll('.ed-sel').forEach(function (e) { e.classList.remove('ed-sel'); });
    root.querySelectorAll('[style=""]').forEach(function (e) { e.removeAttribute('style'); });
    root.querySelectorAll('[class=""]').forEach(function (e) { e.removeAttribute('class'); });
  }

  /* ---------- selecting things ---------- */
  function pick(target) {
    if (sel) (sel.item || sel.media || sel.link).classList.remove('ed-sel');
    sel = null; R.linkbar.hidden = true; note('');
    var item = target.closest('[data-item]'), media = target.closest('video,img'), link = target.closest('a[href]');
    if (item && !media) media = item.querySelector('video,img');
    if (link && link.getAttribute('href').charAt(0) === '#' && !item) link = null;
    if (!item && !media && !link) { R.item.hidden = true; return; }
    if (media && media.tagName === 'IMG' && link) { /* logo inside a button: allow both */ }
    sel = { item: item, media: media, link: link };
    (item || media || link).classList.add('ed-sel');
    var v = media && media.tagName === 'VIDEO', i = media && media.tagName === 'IMG';
    A.video.hidden = A.thumb.hidden = !v; A.image.hidden = !i; A.link.hidden = !link;
    A.left.hidden = A.right.hidden = A.copy.hidden = A.del.hidden = !item;
    if (item) {
      A.left.disabled = !item.previousElementSibling; A.right.disabled = !item.nextElementSibling;
      var job = item.dataset.item === 'job'; A.left.textContent = job ? 'Move up' : 'Move left'; A.right.textContent = job ? 'Move down' : 'Move right';
    }
    R.name.textContent = item ? NAMES[item.dataset.item] : v ? 'Showreel' : i ? 'Picture' : 'Button';
    R.item.hidden = false;
  }

  /* ---------- pictures and videos ---------- */
  function choose(accept, done) {
    var f = document.createElement('input'); f.type = 'file'; f.accept = accept;
    f.onchange = function () { if (f.files[0]) done(f.files[0]); }; f.click();
  }
  function shrink(src, w, h, max, type) {
    var k = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas');
    c.width = Math.round(w * k); c.height = Math.round(h * k);
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
    return c.toDataURL(type, 0.86);
  }
  function readImage(file, max, done) {
    var im = new Image(); im.onload = function () {
      var t = /png|webp|svg|gif/.test(file.type) ? 'image/webp' : 'image/jpeg';
      done(shrink(im, im.naturalWidth || max, im.naturalHeight || max, max, t)); URL.revokeObjectURL(im.src);
    };
    im.onerror = function () { note('This picture could not be opened. Please use a JPG or PNG.', true); };
    im.src = URL.createObjectURL(file);
  }
  function swapVideo(v, file) {
    var path = 'videos/' + encodeURIComponent(file.name), test = document.createElement('video');
    test.preload = 'metadata'; test.muted = true;
    test.onerror = function () {
      note('First copy "' + file.name + '" into the "videos" folder of this website, then click Change video again. If it is already there, export it as H.264 MP4, because browsers cannot play this format.', true);
    };
    test.onloadedmetadata = function () {
      var old = [v.getAttribute('src'), v.getAttribute('poster')];
      v.setAttribute('src', path); v.removeAttribute('poster'); v.load();
      touch(function () { v.setAttribute('src', old[0]); old[1] ? v.setAttribute('poster', old[1]) : v.removeAttribute('poster'); v.load(); });
      note('Video changed to "' + file.name + '".');
      // make a thumbnail from the new video
      var g = document.createElement('video'); g.muted = true; g.preload = 'auto'; g.src = URL.createObjectURL(file);
      g.onloadeddata = function () { g.currentTime = Math.min(1, (g.duration || 2) / 2); };
      g.onseeked = function () {
        try { if (v.getAttribute('src') === path) v.setAttribute('poster', shrink(g, g.videoWidth, g.videoHeight, 1280, 'image/jpeg')); } catch (e) {}
        URL.revokeObjectURL(g.src);
      };
    };
    test.src = path;
  }

  /* ---------- buttons ---------- */
  var act = {
    edit: function () {
      editing = window.__editing = true; document.documentElement.classList.add('ed-on'); textOn();
      if (window.videoBars) videoBars(false);
      document.querySelectorAll('video').forEach(function (v) { v.pause(); v.controls = false; });
      A.edit.hidden = true; R.help.hidden = A.undo.hidden = A.save.hidden = A.done.hidden = false;
    },
    done: function () {
      editing = window.__editing = false; document.documentElement.classList.remove('ed-on'); textOff(site); sel = null;
      document.querySelectorAll('video').forEach(function (v) { v.controls = true; });
      if (window.videoBars) videoBars(true);
      R.item.hidden = R.linkbar.hidden = true; note('');
      A.edit.hidden = false; R.help.hidden = A.undo.hidden = A.done.hidden = true; A.save.hidden = !changed;
    },
    ok: function () { note(''); },
    undo: function () { var f = undo.pop(); if (f) f(); A.undo.disabled = !undo.length; if (sel && !document.contains(sel.item || sel.media || sel.link)) { sel = null; R.item.hidden = true; } else if (sel) pick(sel.item || sel.media || sel.link); },
    video: function () { var v = sel.media; choose('video/*', function (f) { swapVideo(v, f); }); },
    thumb: function () { var v = sel.media; choose('image/*', function (f) { readImage(f, 1280, function (d) { var o = v.getAttribute('poster'); v.setAttribute('poster', d); v.load(); touch(function () { o ? v.setAttribute('poster', o) : v.removeAttribute('poster'); v.load(); }); }); }); },
    image: function () { var i = sel.media; choose('image/*', function (f) { readImage(f, i.closest('#about') ? 1400 : 400, function (d) { var o = i.getAttribute('src'); i.setAttribute('src', d); touch(function () { i.setAttribute('src', o); }); }); }); },
    link: function () { R.linkbar.hidden = !R.linkbar.hidden; R.url.value = sel.link.getAttribute('href'); if (!R.linkbar.hidden) R.url.focus(); },
    linkok: function () {
      var l = sel.link, o = l.getAttribute('href'), u = R.url.value.trim(); if (!u) return;
      if (/^[^\s@\/]+@[^\s@\/]+\.[^\s@\/]+$/.test(u)) u = 'https://mail.google.com/mail/?view=cm&fs=1&to=' + u;
      else if (!/^(#|https?:|mailto:|tel:)/i.test(u)) u = 'https://' + u;
      l.setAttribute('href', u); touch(function () { l.setAttribute('href', o); }); R.linkbar.hidden = true; note('Link changed to ' + u);
    },
    left: function () { move(-1); }, right: function () { move(1); },
    copy: function () {
      var n = sel.item.cloneNode(true); n.classList.remove('ed-sel'); sel.item.after('\n', n);
      touch(function () { n.remove(); }); pick(n); n.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    },
    del: function () {
      var n = sel.item, p = n.parentNode, next = n.nextSibling; pick(document.body); n.classList.remove('ed-sel'); n.remove();
      touch(function () { p.insertBefore(n, next && next.parentNode === p ? next : null); });
      note('Deleted. Click Undo to bring it back.');
    },
    save: save
  };
  function move(d) {
    var n = sel.item, o = d < 0 ? n.previousElementSibling : n.nextElementSibling; if (!o) return;
    d < 0 ? o.before(n) : o.after(n); touch(function () { d < 0 ? o.after(n) : o.before(n); }); pick(n);
    n.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  }

  function pageHtml() {
    var out = clean.cloneNode(true), copy = site.cloneNode(true);
    copy.querySelectorAll('.vbar,.vclose').forEach(function (e) { e.remove(); });
    copy.querySelectorAll('.vplaying,.vidle').forEach(function (e) { e.classList.remove('vplaying', 'vidle'); });
    textOff(copy); copy.querySelectorAll('video').forEach(function (v) { v.setAttribute('controls', ''); });
    out.querySelector('#site').innerHTML = copy.innerHTML;
    return '<!doctype html>\n' + out.outerHTML + '\n';
  }
  async function save() {
    var html = pageHtml();
    if (window.showSaveFilePicker) {
      try {
        var h = await window.showSaveFilePicker({ suggestedName: 'index.html', types: [{ description: 'Web page', accept: { 'text/html': ['.html'] } }] });
        var w = await h.createWritable(); await w.write(html); await w.close();
        changed = false; note('Saved. Your changes are now in ' + h.name + '.'); return;
      } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' })); a.download = 'index.html'; a.click();
    changed = false; note('A new index.html is in your Downloads folder. Move it into this website folder and replace the old one.');
  }

  ui.addEventListener('click', function (e) { var b = e.target.closest('[data-a]'); if (b && !b.disabled) act[b.dataset.a](); });
  R.url.addEventListener('keydown', function (e) { if (e.key === 'Enter') act.linkok(); });
  document.addEventListener('click', function (e) {
    if (!editing || ui.contains(e.target)) return;
    if (e.target.closest('a')) e.preventDefault();
    if (site.contains(e.target)) pick(e.target);
  }, true);
  site.addEventListener('input', function () { changed = true; });
  site.addEventListener('paste', function (e) {           // paste as plain text, so the design stays the same
    if (!editing) return; e.preventDefault();
    document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text/plain').replace(/\s*\n\s*/g, ' '));
  });
  site.addEventListener('keydown', function (e) { if (editing && e.key === 'Enter') { e.preventDefault(); e.target.blur && e.target.blur(); } });
  window.addEventListener('beforeunload', function (e) { if (changed) { e.preventDefault(); e.returnValue = ''; } });
})();
