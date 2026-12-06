(function () {
  'use strict';

  // ---------- Yardımcılar ----------
  var $ = function (id) { return document.getElementById(id); };
  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    });
    (kids || []).forEach(function (c) { if (c != null) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return el;
  }
  function get(o, path) { return path.split('.').reduce(function (a, k) { return a == null ? undefined : a[k]; }, o); }
  function set(o, path, v) {
    var ks = path.split('.'), last = ks.pop();
    var t = ks.reduce(function (a, k) { if (a[k] == null || typeof a[k] !== 'object') a[k] = {}; return a[k]; }, o);
    t[last] = v;
  }
  var uid = 0; function nextId() { uid += 1; return 'f' + uid; }

  async function api(path, opts) {
    opts = opts || {};
    var headers = Object.assign({ 'x-admin': '1' }, opts.headers || {});
    var res = await fetch(path, Object.assign({}, opts, { headers: headers, credentials: 'same-origin' }));
    var data = {};
    try { data = await res.json(); } catch (e) { /* boş */ }
    if (res.status === 401 && path !== '/api/login') { showLogin(); throw new Error(data.error || 'Oturum süresi doldu.'); }
    if (!res.ok) throw new Error(data.error || ('Hata: ' + res.status));
    return data;
  }

  var toastTimer;
  function toast(msg, isErr) {
    var t = $('toast');
    t.textContent = msg; t.className = 'toast' + (isErr ? ' err' : ''); t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.hidden = true; }, isErr ? 6000 : 3500);
  }

  // ---------- Durum ----------
  var state = null, icons = { menu: {}, games: [], themes: [] }, dirty = false, current = 'isletme';
  function markDirty() {
    dirty = true;
    $('save-btn').disabled = false;
    $('status').textContent = 'Kaydedilmemiş değişiklikler var';
    $('status').className = 'status dirty';
  }
  window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

  // ---------- Alan türleri ----------
  function fieldWrap(label, input, opts) {
    opts = opts || {};
    var id = input.id || (input.id = nextId());
    var kids = [h('label', { for: id, text: label }), input];
    if (opts.help) kids.push(h('span', { class: 'help', text: opts.help }));
    return h('div', { class: 'field' + (opts.full ? ' full' : '') }, kids);
  }

  function textField(obj, key, label, opts) {
    opts = opts || {};
    var v = get(obj, key);
    var input = opts.multiline
      ? h('textarea', { rows: opts.rows || 3 })
      : h('input', { type: opts.type || 'text', inputmode: opts.inputmode, placeholder: opts.placeholder || '' });
    input.value = v == null ? '' : v;
    input.addEventListener('input', function () {
      set(obj, key, opts.type === 'number' ? Number(input.value) : input.value);
      markDirty();
      if (opts.onchange) opts.onchange();
    });
    return fieldWrap(label, input, opts);
  }

  function checkField(obj, key, label, opts) {
    var input = h('input', { type: 'checkbox', id: nextId() });
    input.checked = !!get(obj, key);
    input.addEventListener('change', function () { set(obj, key, input.checked); markDirty(); if (opts && opts.onchange) opts.onchange(); });
    return h('div', { class: 'field check' + (opts && opts.full ? ' full' : '') }, [input, h('label', { for: input.id, text: label })]);
  }

  function selectField(obj, key, label, options, opts) {
    opts = opts || {};
    var sel = h('select');
    options.forEach(function (o) {
      var op = h('option', { value: o[0], text: o[1] });
      if (String(get(obj, key)) === String(o[0])) op.selected = true;
      sel.appendChild(op);
    });
    sel.addEventListener('change', function () { set(obj, key, sel.value); markDirty(); if (opts.onchange) opts.onchange(); });
    return fieldWrap(label, sel, opts);
  }

  function colorField(obj, key, label, opts) {
    var col = h('input', { type: 'color' });
    var txt = h('input', { type: 'text', placeholder: '#FF2B2B' });
    var v = get(obj, key) || '#FFFFFF';
    col.value = /^#[0-9a-f]{6}$/i.test(v) ? v : '#ffffff'; txt.value = v;
    col.addEventListener('input', function () { txt.value = col.value.toUpperCase(); set(obj, key, txt.value); markDirty(); if (opts && opts.onchange) opts.onchange(); });
    txt.addEventListener('input', function () { set(obj, key, txt.value); if (/^#[0-9a-f]{6}$/i.test(txt.value)) col.value = txt.value; markDirty(); if (opts && opts.onchange) opts.onchange(); });
    var row = h('div', { class: 'row' }, [col, txt]);
    row.id = nextId(); txt.id = row.id + 't';
    return h('div', { class: 'field' }, [h('label', { for: txt.id, text: label }), row]);
  }

  // Fotoğrafı tarayıcıda küçültüp yükler.
  function shrink(file, max) {
    return new Promise(function (resolve) {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return resolve(file);
      var img = new Image();
      img.onload = function () {
        var s = Math.min(1, max / Math.max(img.width, img.height));
        if (s === 1 && file.size < 900 * 1024) return resolve(file);
        var c = document.createElement('canvas');
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        c.toBlob(function (b) { resolve(b ? new File([b], 'foto.jpg', { type: 'image/jpeg' }) : file); }, 'image/jpeg', 0.86);
      };
      img.onerror = function () { resolve(file); };
      img.src = URL.createObjectURL(file);
    });
  }

  function imageField(obj, key, label, opts) {
    opts = opts || {};
    var prev = h('img', { alt: '' });
    var txt = h('input', { type: 'text', placeholder: 'images/... veya yüklenen fotoğraf' });
    var file = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp,image/gif', hidden: true });
    function show() { prev.src = get(obj, key) ? (String(get(obj, key)).charAt(0) === '/' || /^https?:/.test(get(obj, key)) ? get(obj, key) : '/' + get(obj, key)) : ''; prev.style.visibility = get(obj, key) ? 'visible' : 'hidden'; }
    txt.value = get(obj, key) || ''; show();
    txt.addEventListener('change', function () { set(obj, key, txt.value.trim()); show(); markDirty(); if (opts.onchange) opts.onchange(); });
    var up = h('button', { type: 'button', class: 'btn small', text: 'Fotoğraf yükle', onclick: function () { file.click(); } });
    var rm = opts.optional ? h('button', { type: 'button', class: 'btn small danger', text: 'Kaldır', onclick: function () { set(obj, key, ''); txt.value = ''; show(); markDirty(); if (opts.onchange) opts.onchange(); } }) : null;
    file.addEventListener('change', async function () {
      var f = file.files[0]; if (!f) return;
      up.disabled = true; up.textContent = 'Yükleniyor…';
      try {
        var small = await shrink(f, opts.max || 1600);
        var fd = new FormData(); fd.append('file', small);
        var r = await api('/api/upload', { method: 'POST', body: fd });
        set(obj, key, r.url); txt.value = r.url; show(); markDirty();
        if (opts.onchange) opts.onchange();
        toast('Fotoğraf yüklendi. Kaydetmeyi unutmayın.');
      } catch (e) { toast(e.message, true); }
      up.disabled = false; up.textContent = 'Fotoğraf yükle'; file.value = '';
    });
    txt.id = nextId();
    return h('div', { class: 'field full' }, [
      h('label', { for: txt.id, text: label }),
      h('div', { class: 'img-field' }, [prev, h('div', { class: 'col' }, [txt, h('div', { class: 'row' }, [up, rm, file])].concat(opts.help ? [h('span', { class: 'help', text: opts.help })] : []))]),
    ]);
  }

  // Sıralanabilir liste: her öğe açılır-kapanır bir kart.
  function listField(arr, opts) {
    var wrap = h('div', { class: 'list' });
    function draw(openIndex) {
      wrap.innerHTML = '';
      arr.forEach(function (item, i) {
        var tw = h('span', { class: 'tw' });
        var ttl = h('span', { class: 'ttl' });
        var refresh = function () {
          ttl.textContent = opts.title(item, i) || ('Öğe ' + (i + 1));
          tw.innerHTML = '';
          var t = opts.thumb ? opts.thumb(item) : null;
          if (t) tw.appendChild(t);
          tw.style.display = t ? '' : 'none';
        };
        refresh();
        var summary = h('summary', null, [tw, ttl, h('span', { class: 'chev', 'aria-hidden': 'true', text: '›' })]);
        var body = h('div', { class: 'body' });
        opts.fields(item, refresh).forEach(function (f) { body.appendChild(f); });
        body.appendChild(h('div', { class: 'item-actions' }, [
          h('button', { type: 'button', class: 'btn small', text: '↑ Yukarı', disabled: i === 0, onclick: function () { arr.splice(i - 1, 0, arr.splice(i, 1)[0]); markDirty(); draw(i - 1); } }),
          h('button', { type: 'button', class: 'btn small', text: '↓ Aşağı', disabled: i === arr.length - 1, onclick: function () { arr.splice(i + 1, 0, arr.splice(i, 1)[0]); markDirty(); draw(i + 1); } }),
          h('button', { type: 'button', class: 'btn small danger', text: 'Sil', onclick: function () { if (confirm('"' + (opts.title(item, i) || 'Bu öğe') + '" silinsin mi?')) { arr.splice(i, 1); markDirty(); draw(); } } }),
        ]));
        var det = h('details', { class: 'item' }, [summary, body]);
        if (openIndex === i) det.open = true;
        wrap.appendChild(det);
      });
      if (!opts.max || arr.length < opts.max) {
        wrap.appendChild(h('button', { type: 'button', class: 'btn add', text: '+ ' + opts.addLabel, onclick: function () { arr.push(opts.make()); markDirty(); draw(arr.length - 1); } }));
      }
    }
    draw();
    return wrap;
  }

  function card(title, kids) { return h('div', { class: 'card' }, (title ? [h('h3', { text: title })] : []).concat(kids)); }
  function secTitle(t, p) { return h('div', { class: 'sec-title' }, [h('h2', { text: t }), p ? h('p', { text: p }) : null]); }
  function svgIcon(svg, size) {
    var d = h('span', { class: 'icon-prev', 'aria-hidden': 'true' });
    d.innerHTML = '<svg width="' + (size || 34) + '" height="' + (size || 34) + '" viewBox="0 0 64 64" style="overflow:visible">' + svg + '</svg>';
    return d;
  }
  function thumbImg(src) { if (!src) return null; return h('img', { class: 'thumb', alt: '', src: src.charAt(0) === '/' || /^https?:/.test(src) ? src : '/' + src }); }
  function swatch(c) { var s = h('span', { class: 'swatch' }); s.style.background = c || '#fff'; return s; }

  // ---------- Bölümler ----------
  var SECTIONS = [
    ['isletme', 'İşletme bilgileri'],
    ['anasayfa', 'Ana ekran'],
    ['fiyatlar', 'Fiyatlar'],
    ['kiralama', 'PS5 kiralama'],
    ['alanlar', 'Alanlar'],
    ['oyunlar', 'Oyunlar'],
    ['galeri', 'Galeri'],
    ['yorumlar', 'Yorumlar'],
    ['menu', 'Menü'],
    ['gorunurluk', 'Bölümleri göster/gizle'],
    ['yedekler', 'Yedekler'],
  ];

  var VIEWS = {
    isletme: function () {
      var c = state;
      c.site = c.site || {}; c.contact = c.contact || {};
      return [
        secTitle('İşletme bilgileri', 'Bu bilgiler sitenin her yerinde (üst menü, iletişim, harita, WhatsApp butonları) kullanılır.'),
        card('Genel', [
          textField(c, 'site.name', 'İşletme adı'),
          textField(c, 'site.footer', 'Alt bilgi yazısı', { placeholder: '© 2026 İşletme Adı' }),
          imageField(c, 'site.logo', 'Logo', { help: 'Arka planı şeffaf PNG en iyisi. Logo sitedeki her yerde değişir.', max: 1000 }),
          textField(c, 'site.title', 'Google başlığı', { full: true, help: 'Google arama sonuçlarında görünen başlık.' }),
          textField(c, 'site.description', 'Google açıklaması', { full: true, multiline: true, help: 'Arama sonuçlarındaki kısa açıklama (150–160 karakter ideal).' }),
        ]),
        card('İletişim', [
          textField(c, 'contact.phoneDisplay', 'Telefon (görünen)', { placeholder: '0533 355 76 57' }),
          textField(c, 'contact.phone', 'Telefon (arama için)', { placeholder: '+905333557657', help: 'Başında +90 ile, boşluksuz.' }),
          textField(c, 'contact.whatsapp', 'WhatsApp numarası', { placeholder: '905333557657', help: 'Başında 90 ile, boşluksuz, + olmadan.' }),
          textField(c, 'contact.instagram', 'Instagram kullanıcı adı', { placeholder: 'tokyopscafe' }),
          textField(c, 'contact.whatsappMessage', 'WhatsApp hazır mesajı', { full: true, help: 'Müşteri rezervasyon butonuna basınca mesaj kutusunda hazır gelir.' }),
          textField(c, 'contact.address', 'Adres'),
          textField(c, 'contact.city', 'İlçe / şehir', { placeholder: 'Çekmeköy / İstanbul' }),
          textField(c, 'contact.hours', 'Çalışma saatleri', { placeholder: 'Her gün 12:00 – 03:00' }),
          textField(c, 'contact.openingHours', 'Çalışma saatleri (Google için)', { placeholder: 'Mo-Su 12:00-03:00', help: 'Google\'ın anladığı biçim. Mo=Pzt, Tu, We, Th, Fr, Sa, Su=Paz.' }),
          textField(c, 'contact.mapsUrl', 'Google Maps bağlantısı', { full: true, help: 'Google Maps\'te işletmenizi açıp "Paylaş" ile aldığınız bağlantı.' }),
          textField(c, 'contact.mapsQuery', 'Harita için açık adres', { full: true, help: 'Sitedeki haritada ve "Yol tarifi al" butonunda kullanılır.' }),
        ]),
      ];
    },
    anasayfa: function () {
      var c = state; c.hero = c.hero || {}; c.hero.stats = c.hero.stats || [];
      return [
        secTitle('Ana ekran', 'Siteye girince ilk görünen bölüm.'),
        card('Başlık ve yazılar', [
          textField(c, 'hero.badge', 'Üstteki küçük yazı', { full: true }),
          textField(c, 'hero.line1', 'Başlık 1. satır'),
          textField(c, 'hero.line2', 'Başlık 2. satır (küçük)'),
          textField(c, 'hero.line3', 'Başlık 3. satır (kırmızı)'),
          textField(c, 'hero.subtitle', 'Açıklama', { full: true, multiline: true }),
        ]),
        card('Öne çıkan bilgiler', [listField(c.hero.stats, {
          max: 6, addLabel: 'Bilgi ekle', make: function () { return { value: '', label: '' }; },
          title: function (s) { return [s.value, s.label].filter(Boolean).join(' · '); },
          fields: function (s, r) { return [textField(s, 'value', 'Büyük yazı', { onchange: r, placeholder: '65"' }), textField(s, 'label', 'Küçük yazı', { onchange: r, placeholder: 'VIP Loca TV' })]; },
        })]),
      ];
    },
    fiyatlar: function () {
      var c = state; c.prices = c.prices || []; c.extra = c.extra || {};
      var themes = [['gray', 'Gri'], ['red', 'Kırmızı'], ['green', 'Yeşil'], ['blue', 'Mavi']];
      return [
        secTitle('Fiyatlar', 'Fiyat kartları. Fiyatı sadece rakam olarak yazın, ₺ işareti kendiliğinden eklenir.'),
        card(null, [listField(c.prices, {
          max: 8, addLabel: 'Fiyat kartı ekle', make: function () { return { name: '', price: '', detail: '', theme: 'gray', badge: '' }; },
          title: function (p) { return p.name ? p.name + (p.price ? ' — ' + p.price + ' ₺' : '') : ''; },
          fields: function (p, r) { return [
            textField(p, 'name', 'Ad', { onchange: r }), textField(p, 'price', 'Fiyat (₺)', { onchange: r, inputmode: 'decimal', placeholder: '250' }),
            textField(p, 'detail', 'Açıklama', { full: true, placeholder: '1 saat · 2 kişi' }),
            selectField(p, 'theme', 'Renk', themes), textField(p, 'badge', 'Köşe etiketi (isteğe bağlı)', { placeholder: 'VIP' }),
          ]; },
        })]),
        card('Ek ücret kutusu', [
          checkField(c, 'extra.show', 'Ek ücret kutusunu göster', { full: true }),
          textField(c, 'extra.title', 'Başlık', { placeholder: 'Ek kol' }), textField(c, 'extra.price', 'Fiyat (₺)', { placeholder: '75' }),
          textField(c, 'extra.unit', 'Birim', { placeholder: '/ kişi' }), textField(c, 'extra.note', 'Not', { placeholder: "Masa ve VIP Loca'da 3. kişiden itibaren" }),
        ]),
      ];
    },
    kiralama: function () {
      var c = state; c.rental = c.rental || {}; c.rental.requirements = c.rental.requirements || [];
      return [
        secTitle('PS5 kiralama', 'Kiralama bölümündeki büyük fiyat kartı ve gerekli belgeler.'),
        card('Fiyat kartı', [
          textField(c, 'rental.price', 'Fiyat (₺)', { placeholder: '1.250' }), textField(c, 'rental.tag', 'Köşe şeridi', { placeholder: 'GÜNLÜK' }),
          textField(c, 'rental.label', 'Üst yazı', { full: true, placeholder: 'PS5 + 2 KOL · 1 GÜN' }),
          textField(c, 'rental.badgeNote', 'Alt yazı', { full: true }),
          textField(c, 'rental.step2', '"Teslim al" adımı yazısı', { full: true, multiline: true, rows: 2 }),
        ]),
        card('Kiralama için gerekenler', [listField(c.rental.requirements, {
          max: 8, addLabel: 'Belge / şart ekle', make: function () { return { title: '', note: '' }; },
          title: function (r) { return r.title; },
          fields: function (x, r) { return [textField(x, 'title', 'Başlık', { onchange: r }), textField(x, 'note', 'Açıklama')]; },
        })]),
      ];
    },
    alanlar: function () {
      var c = state; c.zones = c.zones || [];
      var opts = c.zones.map(function (z) { return [z.id, z.tab || z.id]; });
      return [
        secTitle('Alanlar', '"Alanlarımız" bölümündeki sekmeler (masa, VIP, simülasyon vb.).'),
        card(null, [
          selectField(c, 'defaultZone', 'İlk açık sekme', opts.length ? opts : [['', '—']]),
          listField(c.zones, {
            max: 6, addLabel: 'Alan ekle',
            make: function () { return { id: 'alan' + Date.now().toString(36).slice(-4), tab: 'Yeni alan', title: 'Yeni alan', jp: '', color: '#5B82FF', size: '', screenLabel: '', ratio: 55, wide: false, photo: '', photoPos: 'center', desc: '', specs: [] }; },
            title: function (z) { return z.tab; },
            thumb: function (z) { return thumbImg(z.photo); },
            fields: function (z, r) {
              z.specs = z.specs || [];
              return [
                textField(z, 'tab', 'Sekme adı', { onchange: r }), textField(z, 'title', 'Başlık'),
                colorField(z, 'color', 'Renk', { onchange: function () { delete z.glow; } }), textField(z, 'jp', 'Japonca küçük yazı (isteğe bağlı)'),
                textField(z, 'size', 'Ekrandaki büyük yazı', { placeholder: '65"' }), textField(z, 'screenLabel', 'Ekran altı yazı', { placeholder: '65 İNÇ TELEVİZYON' }),
                textField(z, 'ratio', 'Ekran genişliği (20–78)', { type: 'number', help: 'Büyük ekranlar için büyük sayı.' }), checkField(z, 'wide', 'Geniş (kavisli monitör) görünüm'),
                textField(z, 'desc', 'Açıklama', { full: true, multiline: true }),
                imageField(z, 'photo', 'Arka plan fotoğrafı', { onchange: r }),
                h('div', { class: 'full' }, [h('label', { text: 'Bilgi kutuları' }), listField(z.specs, {
                  max: 6, addLabel: 'Bilgi kutusu ekle', make: function () { return { k: '', v: '' }; },
                  title: function (s) { return [s.k, s.v].filter(Boolean).join(': '); },
                  fields: function (s, rr) { return [textField(s, 'k', 'Başlık', { onchange: rr, placeholder: 'Ekran' }), textField(s, 'v', 'Değer', { onchange: rr, placeholder: '65" TV' })]; },
                })]),
              ];
            },
          }),
        ]),
      ];
    },
    oyunlar: function () {
      var c = state; c.games = c.games || [];
      var iconOpts = [['ball', 'Top (futbol)'], ['star', 'Yıldız (aksiyon)'], ['wheel', 'Direksiyon (yarış)'], ['truck', 'Tır (simülasyon)'], ['pad', 'Oyun kolu'], ['sword', 'Kılıç (dövüş/macera)']];
      return [
        secTitle('Oyunlar', 'Ana ekranda logonun üstünde dönen oyun kartları (en fazla 8).'),
        card(null, [listField(c.games, {
          max: 8, addLabel: 'Oyun ekle', make: function () { return { name: '', genre: '', color: '#FF2B2B', icon: 'pad', cover: '' }; },
          title: function (g) { return g.name; },
          thumb: function (g) { return g.cover ? thumbImg(g.cover) : swatch(g.color); },
          fields: function (g, r) { return [
            textField(g, 'name', 'Oyun adı', { onchange: r }), textField(g, 'genre', 'Tür', { placeholder: 'FUTBOL' }),
            colorField(g, 'color', 'Renk', { onchange: r }), selectField(g, 'icon', 'Simge', iconOpts),
            imageField(g, 'cover', 'Kapak görseli (isteğe bağlı)', { optional: true, onchange: r, help: 'Yalnızca kullanma hakkınız olan görselleri yükleyin. Boş bırakılırsa renkli yazılı kart görünür.', max: 800 }),
          ]; },
        })]),
      ];
    },
    galeri: function () {
      var c = state; c.gallery = c.gallery || [];
      var sizes = [['big', 'Büyük (2×2)'], ['tall', 'Uzun (1×2)'], ['normal', 'Normal (1×1)']];
      return [
        secTitle('Galeri', '"İçeriden kareler" bölümü. En güzel görünüm: 1 büyük, 2 uzun, 4 normal fotoğraf.'),
        card(null, [listField(c.gallery, {
          max: 16, addLabel: 'Fotoğraf ekle', make: function () { return { img: '', title: '', caption: '', size: 'normal', pos: 'center' }; },
          title: function (g) { return g.title || 'Fotoğraf'; },
          thumb: function (g) { return thumbImg(g.img); },
          fields: function (g, r) { return [
            imageField(g, 'img', 'Fotoğraf', { onchange: r }),
            textField(g, 'title', 'Başlık', { onchange: r }), textField(g, 'caption', 'Alt yazı (isteğe bağlı)'),
            selectField(g, 'size', 'Boyut', sizes),
            selectField(g, 'pos', 'Kırpma odağı', [['center', 'Orta'], ['center 25%', 'Üst'], ['center 75%', 'Alt'], ['25% center', 'Sol'], ['75% center', 'Sağ']]),
          ]; },
        })]),
      ];
    },
    yorumlar: function () {
      var c = state; c.reviews = c.reviews || {}; c.reviews.items = c.reviews.items || [];
      return [
        secTitle('Yorumlar', 'Google yorumlarınızdan seçtikleriniz. Puan ve yorum sayısını Google\'dakiyle aynı tutun.'),
        card('Google puanı', [textField(c, 'reviews.rating', 'Puan', { placeholder: '5,0' }), textField(c, 'reviews.count', 'Yorum sayısı', { placeholder: '28' })]),
        card('Yorum kartları', [listField(c.reviews.items, {
          max: 9, addLabel: 'Yorum ekle', make: function () { return { name: '', text: '' }; },
          title: function (x) { return x.name; },
          fields: function (x, r) { return [textField(x, 'name', 'Ad (ör. Ahmet K.)', { onchange: r }), textField(x, 'text', 'Yorum', { full: true, multiline: true })]; },
        })]),
      ];
    },
    menu: function () {
      var c = state; c.menu = c.menu || [];
      var iconOpts = Object.keys(icons.menu).map(function (k) { return [k, icons.menu[k].label]; });
      return [
        secTitle('Menü', 'Menü sayfasındaki kategoriler ve ürünler. Fiyatı sadece rakam olarak yazın.'),
        card(null, [listField(c.menu, {
          max: 12, addLabel: 'Kategori ekle', make: function () { return { name: 'Yeni kategori', jp: '', color: '#FFC531', items: [] }; },
          title: function (k) { return k.name + ' (' + (k.items || []).length + ' ürün)'; },
          thumb: function (k) { return swatch(k.color); },
          fields: function (k, r) {
            k.items = k.items || [];
            return [
              textField(k, 'name', 'Kategori adı', { onchange: r }), colorField(k, 'color', 'Renk', { onchange: r }),
              textField(k, 'jp', 'Japonca küçük yazı (isteğe bağlı)'),
              h('div', { class: 'full' }, [h('label', { text: 'Ürünler' }), listField(k.items, {
                max: 60, addLabel: 'Ürün ekle', make: function () { return { name: '', price: '', icon: iconOpts.length ? iconOpts[0][0] : 'tabak', note: '', photo: '' }; },
                title: function (it) { return it.name ? it.name + (it.price ? ' — ' + it.price + ' ₺' : '') : ''; },
                thumb: function (it) { return it.photo ? thumbImg(it.photo) : (icons.menu[it.icon] ? svgIcon(icons.menu[it.icon].svg) : null); },
                fields: function (it, rr) { return [
                  textField(it, 'name', 'Ürün adı', { onchange: rr }), textField(it, 'price', 'Fiyat (₺)', { onchange: rr, inputmode: 'decimal' }),
                  selectField(it, 'icon', 'Çizim', iconOpts, { onchange: rr }), textField(it, 'note', 'Kısa açıklama (isteğe bağlı)', { placeholder: 'Kaşarlı, sucuklu' }),
                  imageField(it, 'photo', 'Ürün fotoğrafı (isteğe bağlı, çizimin yerine geçer)', { optional: true, onchange: rr, max: 600 }),
                ]; },
              })]),
            ];
          },
        })]),
      ];
    },
    gorunurluk: function () {
      var c = state; c.sections = c.sections || {};
      var names = [['kiralama', 'PS5 kiralama'], ['alanlar', 'Alanlarımız'], ['simulasyon', 'Simülasyon'], ['galeri', 'Galeri'], ['yorumlar', 'Yorumlar'], ['fiyatlar', 'Fiyatlar'], ['konum', 'Konum / harita'], ['menu', 'Menü sayfası']];
      names.forEach(function (n) { if (c.sections[n[0]] === undefined) c.sections[n[0]] = true; });
      return [
        secTitle('Bölümleri göster/gizle', 'Kapattığınız bölüm sitede ve üst menüde görünmez. İçeriği silinmez, istediğinizde tekrar açabilirsiniz.'),
        card(null, names.map(function (n) { return checkField(c, 'sections.' + n[0], n[1]); })),
      ];
    },
    yedekler: function () {
      var box = h('div', { class: 'list' }, [h('p', { class: 'muted', text: 'Yükleniyor…' })]);
      api('/api/backups').then(function (r) {
        box.innerHTML = '';
        if (!r.backups.length) box.appendChild(h('p', { class: 'muted', text: 'Henüz yedek yok. Her kaydedişte önceki hâl otomatik yedeklenir.' }));
        r.backups.forEach(function (b) {
          var d = new Date(b.at);
          box.appendChild(h('div', { class: 'backup' }, [
            h('span', { text: d.toLocaleString('tr-TR') }),
            h('button', { type: 'button', class: 'btn small', text: 'Bu hâle geri dön', onclick: async function () {
              if (!confirm('Site ' + d.toLocaleString('tr-TR') + ' tarihindeki hâline dönsün mü? Şu anki hâl de yedeklenir.')) return;
              try { await api('/api/backups', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key: b.key }) }); toast('Geri yüklendi.'); await load(); } catch (e) { toast(e.message, true); }
            } }),
          ]));
        });
      }).catch(function (e) { box.innerHTML = ''; box.appendChild(h('p', { class: 'error', text: e.message })); });
      return [secTitle('Yedekler', 'Her kaydedişte bir önceki hâl 60 gün saklanır. Yanlış bir değişiklikte geri dönebilirsiniz.'), card(null, [box])];
    },
  };

  function drawSidebar() {
    var sb = $('sidebar'); sb.innerHTML = '';
    SECTIONS.forEach(function (s) {
      sb.appendChild(h('button', { type: 'button', 'aria-current': s[0] === current ? 'true' : 'false', text: s[1], onclick: function () { current = s[0]; drawSidebar(); drawEditor(); window.scrollTo(0, 0); } }));
    });
  }
  function drawEditor() {
    var ed = $('editor'); ed.innerHTML = '';
    VIEWS[current]().forEach(function (n) { if (n) ed.appendChild(n); });
  }

  // ---------- Akış ----------
  function showLogin() { $('app').hidden = true; $('login').hidden = false; setTimeout(function () { $('username').focus(); }, 50); }
  async function load() {
    var data = await api('/api/content');
    state = data;
    try { icons = await api('/api/icons'); } catch (e) { /* çizim listesi yoksa da çalışır */ }
    dirty = false; $('save-btn').disabled = true; $('status').textContent = ''; $('status').className = 'status';
    if (state.site && state.site.logo) { var l = state.site.logo; $('top-logo').src = l.charAt(0) === '/' ? l : '/' + l; }
    $('top-name').textContent = (state.site && state.site.name ? state.site.name + ' · ' : '') + 'Yönetim';
    $('login').hidden = true; $('app').hidden = false;
    drawSidebar(); drawEditor();
  }

  $('login-form').addEventListener('submit', async function (e) {
    e.preventDefault();
    $('login-error').textContent = ''; $('login-btn').disabled = true; $('login-btn').textContent = 'Giriş yapılıyor…';
    try {
      await api('/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: $('username').value, password: $('password').value }) });
      $('password').value = '';
      await load();
    } catch (err) { $('login-error').textContent = err.message; }
    $('login-btn').disabled = false; $('login-btn').textContent = 'Giriş yap';
  });

  $('save-btn').addEventListener('click', async function () {
    var b = $('save-btn'); b.disabled = true; b.textContent = 'Kaydediliyor…';
    try {
      await api('/api/content', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(state) });
      dirty = false; $('status').textContent = 'Kaydedildi · ' + new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }); $('status').className = 'status';
      toast('Kaydedildi. Site en geç 30 saniye içinde güncellenir.');
    } catch (e) { toast(e.message, true); b.disabled = false; }
    b.textContent = 'Kaydet';
  });

  $('logout-btn').addEventListener('click', async function () {
    if (dirty && !confirm('Kaydedilmemiş değişiklikler var. Yine de çıkılsın mı?')) return;
    try { await api('/api/logout', { method: 'POST' }); } catch (e) { /* yine de çık */ }
    dirty = false; showLogin();
  });

  (async function start() {
    try {
      var s = await (await fetch('/api/session', { credentials: 'same-origin' })).json();
      if (s.ok) await load(); else showLogin();
    } catch (e) { showLogin(); }
  })();
})();
