/* ==========================================================
   TRSH — data layer
   Supabase (database + auth + realtime + storage) dengan cache
   localStorage. Bila assets/js/config.js kosong → mode lokal.
   Dipakai bersama oleh index.html (toko) dan admin.html (panel)
   ========================================================== */
(function (w) {
  'use strict';

  const KEY = 'trsh_db_v1';
  const OKEY = 'trsh_orders_v1';
  let bc = null;
  try { bc = new BroadcastChannel('trsh_sync'); } catch (e) {}

  const clone = (o) => JSON.parse(JSON.stringify(o));
  const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
  function merge(base, over) {
    const out = clone(base);
    (function m(a, b) {
      for (const k in b) {
        if (isObj(b[k]) && isObj(a[k])) m(a[k], b[k]);
        else a[k] = b[k];
      }
    })(out, over || {});
    return out;
  }
  const getPath = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
  function setPath(o, p, v) {
    const k = p.split('.');
    for (let i = 0; i < k.length - 1; i++) {
      if (o[k[i]] == null) o[k[i]] = {};
      o = o[k[i]];
    }
    o[k[k.length - 1]] = v;
  }

  /* ---------- Font library (admin bisa memilih) ---------- */
  const FONTS = [
    { n: 'Unbounded', w: '400;700;900' },
    { n: 'Space Grotesk', w: '400;500;700' },
    { n: 'Syne', w: '400;700;800' },
    { n: 'Archivo Black', w: '' },
    { n: 'Anton', w: '' },
    { n: 'Bebas Neue', w: '' },
    { n: 'Orbitron', w: '400;700;900' },
    { n: 'Michroma', w: '' },
    { n: 'Chakra Petch', w: '400;500;700' },
    { n: 'Oswald', w: '400;700' },
    { n: 'Inter', w: '400;500;700' },
    { n: 'Playfair Display', w: '400;700' },
    { n: 'Cormorant Garamond', w: '400;600' },
    { n: 'JetBrains Mono', w: '400;700' },
    { n: 'IBM Plex Mono', w: '400;500;700' },
    { n: 'Space Mono', w: '400;700' },
    { n: 'DM Mono', w: '400;500' },
    { n: 'Major Mono Display', w: '' },
    { n: 'Press Start 2P', w: '' },
    { n: 'VT323', w: '' },
  ];
  function fontUrl(names) {
    const seen = {};
    const fam = [];
    names.forEach((n) => {
      const f = FONTS.find((x) => x.n === n);
      if (!f || seen[n]) return;
      seen[n] = 1;
      fam.push('family=' + f.n.replace(/ /g, '+') + (f.w ? ':wght@' + f.w : ''));
    });
    return fam.length ? 'https://fonts.googleapis.com/css2?' + fam.join('&') + '&display=swap' : 'data:text/css,';
  }
  function fontStack(name, kind) {
    const tail = kind === 'mono' ? 'ui-monospace,Menlo,monospace' : 'system-ui,-apple-system,sans-serif';
    return "'" + String(name).replace(/[^\w \-]/g, '') + "'," + tail;
  }

  /* ---------- Default data ---------- */
  const inDays = (n) => new Date(Date.now() + n * 864e5).toISOString();

  const P = (id, name, price, category, stock, sizes, badge, desc, featured) => ({
    id, name, price, category, stock, sizes, badge: badge || '', desc,
    featured: !!featured, active: true, images: [], createdAt: Date.now() - Math.random() * 1e9,
    sku: '', sale: { on: false, type: 'percent', value: 0, start: '', end: '' }, preorder: { on: false, eta: '', limit: 5 },
  });
  const LABELS = {
    navShop: 'CATALOG', navDrop: 'DROP', navAbout: 'ABOUT', navJoin: 'JOIN',
    bag: 'BAG', search: 'SEARCH', searchPh: 'type…', all: 'ALL', saved: 'SAVED', sale: 'SALE',
    newest: 'NEWEST', priceLow: 'PRICE ↑', priceHigh: 'PRICE ↓', az: 'A — Z',
    addToBag: 'ADD TO BAG', soldOut: 'SOLD OUT', inStock: 'IN STOCK', onlyLeft: 'ONLY {n} LEFT',
    size: 'SIZE', qty: 'QTY', yourBag: 'YOUR BAG', bagEmpty: '— BAG IS EMPTY —', remove: 'REMOVE',
    subtotal: 'SUBTOTAL', total: 'TOTAL', shipping: 'ONGKIR', free: 'GRATIS', youSave: 'HEMAT',
    checkout: 'CHECKOUT VIA WHATSAPP', loadMore: 'LOAD MORE', noResult: '— NO RESULT. TRY ANOTHER SEARCH —',
    voucher: 'KODE VOUCHER', apply: 'PAKAI', subscribe: 'SUBSCRIBE →', emailPh: 'EMAIL@KAMU.COM',
    added: 'DITAMBAHKAN KE BAG ✦', preorderClosed: 'TOKO SEDANG TUTUP', menu: 'MENU',
    scroll: 'SCROLL ↓', backTop: 'BACK TO TOP ↑', days: 'DAYS', hrs: 'HRS', min: 'MIN', sec: 'SEC', usecode: 'PAKAI KODE',
    preorder: 'PRE-ORDER', share: 'SHARE', sizeGuide: 'SIZE GUIDE', related: 'KAMU MUNGKIN SUKA', recent: 'TERAKHIR DILIHAT',
    copied: 'LINK DISALIN ✦', checkoutVia: 'CHECKOUT VIA {ch}', chooseChannel: 'CHECKOUT VIA', name: 'NAMA', phone: 'NO. WA / HP',
    address: 'ALAMAT', note: 'CATATAN', theme: 'TEMA', zoom: 'KLIK UNTUK ZOOM', eta: 'ESTIMASI', fillName: 'ISI NAMA DULU', fillPhone: 'ISI NOMOR DULU', fillAddress: 'ISI ALAMAT DULU',
    email: 'EMAIL', fillEmail: 'ISI EMAIL YANG VALID', payment: 'PEMBAYARAN', payPick: 'PILIH METODE PEMBAYARAN', fillPay: 'PILIH METODE PEMBAYARAN DULU',
    unique: 'KODE UNIK', payFee: 'BIAYA {m}', optin: 'Kabari saya soal promo & drop baru', payTotal: 'TOTAL BAYAR', copyNominal: 'SALIN NOMINAL', copyNo: 'SALIN', downloadQris: 'UNDUH QRIS',
  };
  const CL = ['S', 'M', 'L', 'XL'];

  const DEFAULTS = {
    settings: {
      brand: { name: 'TRSH', fullName: 'RUDE TRASH', tagline: 'WEAR THE NOISE. KEEP IT RUDE.', logoImage: '', logoMode: 'text', logoHeight: 28 },
      theme: {
        bg: '#09090b', fg: '#ececf0', muted: '#8b8b95', card: '#101013', accent: '#c8ff2e', line: '#26262c',
        displayFont: 'Unbounded', bodyFont: 'Space Grotesk', monoFont: 'JetBrains Mono',
        radius: 2, gridCols: 4, ratio: '4/5', animSpeed: 1,
        maxWidth: 0, fontScale: 1, btnShape: 'sharp', cardStyle: 'default', imgFit: 'cover', navSticky: true,
        cardHover: 'lift', revealStyle: 'up',
        density: 'normal', shadow: 0.5, accent2: '#7a5cff', btnStyle: 'outline', chromeText: true, bgPattern: 'grid', loaderStyle: 'counter', cursorStyle: 'ring',
        alt: { bg: '#f3f1ec', fg: '#0c0c0e', muted: '#66666c', card: '#ffffff', line: '#d9d6cf', accent: '' },
        glass: { on: false, blur: 18, opacity: 0.5, border: 0.16, saturate: 1.4, nav: true, cards: true, panels: true, ui: true },
      },
      effects: {
        preloader: true, grain: true, cursor: true, scanlines: false,
        reveal: true, glitch: true, tilt: true, sparkles: true,
        progress: true, hoverSwap: true, smooth: true, backTop: true,
        aurora: false, parallax: true, heroIntro: true, imgFade: true, bump: true, marqueePause: true,
        flyToCart: true, heartBurst: true, magnetic: false, scramble: false, splitReveal: true, ripple: true, marqueeSkew: false,
      },
      hero: {
        eyebrow: '[ DROP 001 — UNDERGROUND SERIES ]',
        line1: 'RUDE', line2: 'TRASH',
        sub: 'Streetwear dari bawah tanah. Potongan boxy, cuci kasar, detail kromium. Diproduksi terbatas — tanpa restock.',
        cta: 'SHOP THE DROP', ctaLink: '#shop',
        showSticker: true, sticker: 'LIMITED EDITION',
        bgImage: '', bgOverlay: 0.55, showArt: true, showMeta: true, metaLeft: 'N°001', metaCenter: 'SCROLL ↓', metaRight: '',
        align: 'left', size: 'full',
      },
      marquee: { text: 'FREE ONGKIR > 500K ✦ LIMITED PIECES ✦ NO RESTOCK ✦ RUDE BY DESIGN', speed: 28 },
      announcement: { enabled: true, text: 'DROP 001 LIVE — STOK TERBATAS', link: '', style: 'accent', dismissible: false },
      promo: {
        enabled: false, label: 'FLASH SALE', type: 'percent', value: 10, scope: 'all', cats: [],
        start: '', end: '', banner: true, bannerText: 'DISKON OTOMATIS DI SEMUA PRODUK',
      },
      vouchers: [
        { id: 'v1', code: 'TRSH10', type: 'percent', value: 10, minSpend: 0, maxDiscount: 0, expires: '', active: false },
      ],
      ads: {
        enabled: true, label: 'IKLAN', showLabel: true, rotateSec: 6,
        items: [
          { id: 'ad1', name: 'Banner gratis ongkir', on: true, place: 'catalog', type: 'text', title: 'GRATIS ONGKIR ✦', text: 'Belanja min. Rp 500.000 — gratis ongkir se-Indonesia.', cta: 'BELANJA', link: '#shop', image: '', imageMobile: '', html: '', bg: '', color: '', ratio: 'auto', start: '', end: '', device: 'all', newTab: false, closable: true, gridPos: 4 },
          { id: 'ad2', name: 'Kartu promo di grid', on: false, place: 'grid', type: 'text', title: 'MEMBER BARU?', text: 'Dapatkan diskon 10% dengan kode TRSH10.', cta: 'PAKAI KODE', link: '#shop', image: '', imageMobile: '', html: '', bg: '', color: '', ratio: 'auto', start: '', end: '', device: 'all', newTab: false, closable: false, gridPos: 3 },
        ],
      },
      maint: {
        style: 'noise', title: '', text: '', subtitle: '', until: '', from: '', showCountdown: true, autoOpen: true, showSubscribe: true, showSocial: true,
        showLogo: true, bgImage: '', overlay: 0.65, bypassKey: '', progress: 0, customHtml: '',
      },
      fonts: [],
      popup: {
        enabled: false, title: 'WELCOME TO THE NOISE', text: 'Pakai kode TRSH10 untuk diskon 10% di order pertama.',
        cta: 'SHOP NOW', link: '#shop', delay: 4, frequency: 'session', code: 'TRSH10',
        trigger: 'delay', scrollPct: 40, position: 'center', image: '', mobile: true, closeText: 'NANTI SAJA',
      },
      drop: { title: 'NEXT DROP IN', kicker: '', note: 'Drop 002 — “NO SIGNAL” capsule. Set reminder.', date: inDays(14) },
      shop: { kicker: '[ 02 — CATALOG ]', title: 'THE CATALOG' },
      about: {
        kicker: '[ 03 — MANIFESTO ]', title: 'BORN IN THE\nBACKROOM.',
        text: 'TRSH lahir dari sisa kain, noise, dan malam yang terlalu panjang. Kami tidak mengejar tren — kami membuat pakaian untuk orang yang lebih nyaman di pinggir ruangan. Setiap drop diproduksi kecil, dicuci kasar, dan tidak pernah diulang.',
      },
      footer: {
        newsletterTitle: 'JOIN THE NOISE', newsletterText: 'Masukkan email untuk akses awal setiap drop.',
        text: '© 2026 RUDE TRASH. ALL RIGHTS RESERVED.',
        newsletterKicker: '[ 04 — NEWSLETTER ]', showWordmark: true, wordmark: '', showBackTop: true,
      },
      social: { instagram: 'https://instagram.com/', tiktok: 'https://tiktok.com/', email: 'hello@trsh.store' },
      socialOn: { instagram: true, tiktok: true, email: true },
      socialExtra: [],
      socialCfg: { footer: true, hero: false, newTab: true },
      order: ['hero', 'marquee', 'drop', 'shop', 'extra', 'about', 'newsletter'],
      seo: { title: '', description: '', image: '', favicon: '', lang: 'id' },
      tracking: { ga: '', pixel: '' },
      labels: LABELS,
      sections: { hero: true, marquee: true, drop: true, shop: true, extra: false, about: true, newsletter: true },
      store: {
        currency: 'Rp', whatsapp: '6281234567890',
        cart: true, wishlist: true, search: true, sort: true, showStock: true, lowStock: 5,
        showStrike: true, discountBadge: 'percent', showSavings: true, saleChip: true, roundTo: 0,
        soldOut: 'show', defaultSort: 'new', perPage: 0, maxPerItem: 0,
        ordering: true, closedText: 'TOKO SEDANG TUTUP — PESANAN DIBUKA KEMBALI SEGERA.',
        shipFee: 0, freeShipMin: 0, shipNote: '', minOrder: 0, voucherBox: true,
        waFloat: false, waFloatText: 'CHAT', waFloatPos: 'right', waFloatMsg: 'Halo, saya mau tanya produk.',
        themeToggle: false, share: true, recent: true, related: true, lightbox: true, deepLinks: true,
        payment: {
          enabled: true, required: false, uniqueCode: false, uniqueMax: 999,
          proofNote: 'Setelah membayar, kirim bukti transfer ke penjual lewat chat agar pesanan segera diproses.',
          qris: { on: false, label: 'QRIS', image: '', merchant: '', note: 'Scan dengan aplikasi e-wallet atau m-banking apa pun, lalu masukkan nominal sesuai total.', fee: 0 },
          bank: { on: false, label: 'Transfer Bank', note: '', fee: 0, accounts: [{ id: 'b1', bank: 'BCA', number: '', holder: '', on: true }] },
          ewallet: { on: false, label: 'E-Wallet', note: '', fee: 0, accounts: [{ id: 'e1', bank: 'DANA', number: '', holder: '', on: true }] },
          cod: { on: false, label: 'Bayar di Tempat (COD)', note: 'Bayar tunai saat barang diterima.', fee: 0 },
          other: { on: false, label: 'Metode Lain', note: '', fee: 0 },
        },
        checkout: {
          channels: { whatsapp: true, email: false, telegram: false, line: false, instagram: false, messenger: false, sms: false },
          email: '', emailSubject: 'Pesanan {orderId} — {brand}', telegram: '', line: '', instagram: '', messenger: '', sms: '',
          image: 'both', askName: true, askPhone: true, askEmail: true, askAddress: true, askNote: true, optin: true,
          requireName: false, requirePhone: false, requireEmail: false, requireAddress: false,
          successTitle: 'PESANAN SIAP DIKIRIM ✦', successText: 'Kirim pesan ini ke penjual untuk menyelesaikan order. Lampirkan gambar struk agar pesanan lebih cepat diproses.',
          confetti: true, receiptNote: 'Terima kasih sudah belanja!',
        },
        maintenance: false, maintenanceText: 'SEDANG MAINTENANCE. KAMI SEGERA KEMBALI.',
        template: 'Halo TRSH! Saya mau order:\n{items}\n\n{summary}\nTotal: {total}\n\n{customer}',
      },
      custom: { flags: [], css: '', extraHtml: '' },
      admin: { password: 'rude123' },
    },
    categories: [
      { id: 'tees', name: 'TEES', visible: true, sizeGuide: 'UKURAN | LEBAR DADA | PANJANG\nS | 52 | 68\nM | 55 | 70\nL | 58 | 72\nXL | 61 | 74' },
      { id: 'hoodies', name: 'HOODIES', visible: true, sizeGuide: 'UKURAN | LEBAR DADA | PANJANG\nM | 58 | 68\nL | 61 | 70\nXL | 64 | 72' },
      { id: 'bottoms', name: 'BOTTOMS', visible: true, sizeGuide: 'UKURAN | PINGGANG | PANJANG\n30 | 78 | 100\n32 | 82 | 102\n34 | 86 | 104' },
      { id: 'accessories', name: 'ACCESSORIES', visible: true },
    ],
    products: [
      P('p1', 'RUDE LOGO TEE', 189000, 'tees', 24, CL, 'NEW', 'Heavyweight 240gsm, boxy fit, sablon puff di dada. Cuci kasar untuk tekstur vintage.', true),
      P('p2', 'TRASH CLASSIC TEE — WASHED', 199000, 'tees', 18, CL, '', 'Washed black, graphic back print. Pewarnaan tidak merata adalah fitur, bukan cacat.'),
      P('p3', 'NO SIGNAL HOODIE', 449000, 'hoodies', 9, CL, 'LIMITED', 'Fleece 420gsm. Oversized, bordir 3D, kangaroo pocket tersembunyi.', true),
      P('p4', 'CHROME HEART ZIP', 499000, 'hoodies', 4, CL, 'LOW', 'Zip hoodie dengan hardware kromium dan lining mesh. Edisi sangat terbatas.', true),
      P('p5', 'CARGO VOID PANTS', 379000, 'bottoms', 12, ['28', '30', '32', '34'], '', 'Cargo parachute, adjustable hem, 6 kantong. Ripstop ringan.'),
      P('p6', 'DISTRESSED BAGGY DENIM', 429000, 'bottoms', 0, ['28', '30', '32', '34'], 'SOLD OUT', 'Baggy cut, distressed manual, wash abu gelap.'),
      P('p7', 'SPARKLE TRUCKER CAP', 149000, 'accessories', 30, ['ONE SIZE'], 'NEW', 'Trucker mesh, patch ✦ chrome, strap snapback.'),
      P('p8', 'BARCODE TOTE', 129000, 'accessories', 15, ['ONE SIZE'], '', 'Canvas tebal, resleting dalam, barcode print.'),
      P('p9', 'STICKER PACK — 10PCS', 49000, 'accessories', 80, ['ONE SIZE'], '', 'Vinyl waterproof, 10 desain rilis Drop 001.'),
    ],
    subscribers: [],
  };
  // contoh bawaan: dua produk berdiskon (dipakai agar fitur diskon langsung terlihat)
  DEFAULTS.products[1].sale = { on: true, type: 'percent', value: 20, start: '', end: '' };
  DEFAULTS.products[4].sale = { on: true, type: 'price', value: 299000, start: '', end: '' };

  /* ---------- Supabase (otomatis mode lokal bila config kosong) ---------- */
  const cfg = w.TRSH_CONFIG || {};
  const REMOTE = !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && w.supabase && w.supabase.createClient);
  const BUCKET = cfg.BUCKET || 'product-images';
  const sb = REMOTE
    ? w.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } })
    : null;
  if (!REMOTE) console.info('TRSH: mode LOKAL — isi assets/js/config.js untuk menghubungkan Supabase');
  if (REMOTE) delete DEFAULTS.settings.admin; // login admin memakai Supabase Auth, bukan password di data
  const KEYS = ['settings', 'categories', 'products'];
  const STATUSES = ['new', 'paid', 'shipped', 'done', 'cancel'];
  const MAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  // JSON dengan urutan key stabil (jsonb di Postgres tidak menjaga urutan key)
  const stable = (v) => JSON.stringify(v, (k, x) => (isObj(x) ? Object.keys(x).sort().reduce((o, kk) => { o[kk] = x[kk]; return o; }, {}) : x));

  /* ---------- State ---------- */
  const legacyOrders = () => { try { return JSON.parse(localStorage.getItem(OKEY)) || []; } catch (e) { return []; } };
  const legacy = { subs: [], orders: [] };
  let db = load();
  const subs = [];
  const saved = {}, pending = {};
  let isAdmin = false, timer = 0, inflight = false, remoteRows = -1, ordersCache = [], adminCh = null, adminEmail = '';
  if (REMOTE) { legacy.subs = (db.subscribers || []).slice(); legacy.orders = legacyOrders(); db.subscribers = []; }

  function load() {
    let raw = null, d = null;
    try { raw = localStorage.getItem(KEY); } catch (e) {}
    if (raw) { try { d = merge(DEFAULTS, JSON.parse(raw)); } catch (e) { console.warn('TRSH: data rusak, memakai default', e); } }
    if (!d) { d = clone(DEFAULTS); try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
    if (REMOTE && d.settings) delete d.settings.admin;
    return d;
  }
  // cache lokal: tampil instan saat dibuka & sinkron antar-tab; sumber kebenaran tetap Supabase
  function cache() {
    try {
      const c = clone(db);
      if (REMOTE) { delete c.subscribers; if (c.settings) delete c.settings.admin; }
      localStorage.setItem(KEY, JSON.stringify(c));
      return true;
    } catch (e) { if (!REMOTE && T.onError) T.onError(e); return REMOTE; }
  }
  function persist() {
    const ok = cache();
    if (ok && bc) { try { bc.postMessage({ t: Date.now() }); } catch (e) {} }
    if (REMOTE && isAdmin) queue();
    return ok;
  }
  function notify(src) {
    subs.forEach((f) => { try { f(db, src); } catch (e) { console.error(e); } });
  }
  function remote() {
    if (REMOTE && isAdmin) return; // tab admin adalah sumber kebenaran
    const keep = db.subscribers;
    db = load();
    if (REMOTE) db.subscribers = keep || [];
    notify('remote');
  }
  w.addEventListener('storage', (e) => { if (e.key === KEY || e.key === OKEY) remote(); });
  if (bc) bc.onmessage = () => remote();

  function status(state, err) {
    T.status = state;
    if (T.onStatus) { try { T.onStatus({ state, error: err }); } catch (e) {} }
  }

  /* ---------- Simpan ke Supabase (debounce) ---------- */
  const pubSettings = () => { const s = clone(db.settings); delete s.admin; return s; };
  function queue() { clearTimeout(timer); status('saving'); timer = setTimeout(flush, 500); }
  async function flush() {
    timer = 0;
    if (!REMOTE || !isAdmin) return;
    if (inflight) { timer = setTimeout(flush, 300); return; }
    const rows = [];
    KEYS.forEach((k) => {
      const v = k === 'settings' ? pubSettings() : db[k];
      const js = stable(v);
      if (js !== saved[k]) rows.push({ key: k, value: clone(v), js });
    });
    if (!rows.length) { if (!timer) status('saved'); return; }
    inflight = true;
    rows.forEach((r) => { pending[r.key] = r.js; });
    const now = new Date().toISOString();
    let error = null;
    try {
      ({ error } = await sb.from('store_data').upsert(rows.map((r) => ({ key: r.key, value: r.value, updated_at: now })), { onConflict: 'key' }));
    } catch (e) { error = e; }
    inflight = false;
    rows.forEach((r) => { delete pending[r.key]; });
    if (error) { status('error', error); if (T.onError) T.onError(error, 'remote'); return; }
    rows.forEach((r) => { saved[r.key] = r.js; });
    if (!timer) status('saved');
  }

  /* ---------- Muat dari Supabase + realtime ---------- */
  async function fetchRemote() {
    let res;
    try { res = await sb.from('store_data').select('key,value'); } catch (e) { res = { error: e }; }
    if (res.error) { console.warn('TRSH: gagal memuat dari Supabase —', res.error.message || res.error); return false; }
    remoteRows = res.data.length;
    if (res.data.length) {
      const o = {};
      res.data.forEach((r) => { if (KEYS.includes(r.key)) { o[r.key] = r.value; saved[r.key] = stable(r.value); } });
      const keep = db.subscribers;
      db = merge(DEFAULTS, o);
      db.subscribers = keep || [];
      cache();
      notify('remote');
    }
    return true;
  }
  function listen() {
    sb.channel('trsh-store')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'store_data' }, (p) => {
        const r = p.new;
        if (!r || !r.key || !KEYS.includes(r.key)) return;
        if (r.value === undefined) { fetchRemote(); return; }
        const js = stable(r.value);
        if (js === saved[r.key] || js === pending[r.key]) return;     // gema dari simpanan sendiri
        if (isAdmin && (timer || inflight)) return;                   // jangan timpa ketikan admin
        db[r.key] = r.key === 'settings' ? merge(DEFAULTS.settings, r.value) : r.value;
        saved[r.key] = js;
        cache();
        notify('remote');
      })
      .subscribe();
  }

  /* ---------- Pesanan & subscriber (admin) ---------- */
  const mapOrder = (r) => ({ id: r.id, time: Date.parse(r.created_at), status: r.status, total: Number(r.total), items: r.items || [], meta: r.meta || {} });
  const toRow = (o) => ({
    id: String(o.id), status: STATUSES.includes(o.status) ? o.status : 'new', total: Number(o.total) || 0,
    items: Array.isArray(o.items) ? o.items : [], meta: o.meta && typeof o.meta === 'object' ? o.meta : {},
    created_at: new Date(o.time || Date.now()).toISOString(),
  });
  // kolom `meta` baru ada setelah schema.sql dijalankan ulang; bila belum, coba lagi tanpa kolom itu
  const noMeta = (e) => e && (e.code === 'PGRST204' || /meta/i.test(e.message || ''));
  const dropMeta = (r) => { const c = Object.assign({}, r); delete c.meta; return c; }
  async function loadAdminData() {
    const [o, s] = await Promise.all([
      sb.from('orders').select('*').order('created_at', { ascending: false }).limit(1000),
      sb.from('subscribers').select('*').order('created_at', { ascending: false }).limit(5000),
    ]);
    if (!o.error) ordersCache = o.data.map(mapOrder);
    if (!s.error) db.subscribers = s.data.map((x) => ({ email: x.email, time: Date.parse(x.created_at) }));
  }
  function listenAdmin() {
    if (adminCh) return;
    let t = 0;
    const re = () => { clearTimeout(t); t = setTimeout(async () => { await loadAdminData(); notify('remote'); }, 250); };
    adminCh = sb.channel('trsh-admin')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, re)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'subscribers' }, re)
      .subscribe();
  }
  async function importOrders(arr) {
    const rows = arr.map(toRow);
    for (let i = 0; i < rows.length; i += 100) {
      const chunk = rows.slice(i, i + 100);
      let { error } = await sb.from('orders').upsert(chunk, { onConflict: 'id', ignoreDuplicates: true });
      if (noMeta(error)) ({ error } = await sb.from('orders').upsert(chunk.map(dropMeta), { onConflict: 'id', ignoreDuplicates: true }));
      if (error) throw error;
    }
  }

  /* ---------- Pesanan baru dari pembeli (dengan antrean ulang bila gagal) ---------- */
  const PKEY = 'trsh_orders_pending';
  const pend = () => { try { return JSON.parse(localStorage.getItem(PKEY)) || []; } catch (e) { return []; } };
  const setPend = (a) => { try { if (a.length) localStorage.setItem(PKEY, JSON.stringify(a)); else localStorage.removeItem(PKEY); } catch (e) {} };
  async function sendOrder(row) {
    let { error } = await sb.from('orders').insert(row);
    if (noMeta(error)) ({ error } = await sb.from('orders').insert(dropMeta(row)));
    if (error && error.code !== '23505') throw error;
  }
  async function flushPending() {
    const q = pend(); if (!q.length) return;
    const left = [];
    for (const r of q) { try { await sendOrder(r); } catch (e) { left.push(r); } }
    setPend(left);
  }

  /* ---------- Auth admin ---------- */
  async function checkAdmin() {
    const { data } = await sb.auth.getSession();
    const session = data && data.session;
    if (!session) { isAdmin = false; return false; }
    const r = await sb.rpc('is_admin');
    isAdmin = !r.error && r.data === true;
    adminEmail = isAdmin ? session.user.email : '';
    return isAdmin;
  }
  async function becameAdmin() {
    if (remoteRows < 0) await fetchRemote();
    if (remoteRows < 0) { isAdmin = false; throw new Error('OFFLINE'); } // jangan pernah menimpa data jarak jauh dengan cache basi
    await loadAdminData();
    listenAdmin();
    if (remoteRows === 0) { // database masih kosong → unggah data saat ini (config lama di browser / default)
      remoteRows = 1;
      status('saving');
      await flush();
      try {
        if (legacy.orders.length) await importOrders(legacy.orders);
        const ls = legacy.subs.filter((s) => s && MAIL.test(String(s.email)));
        if (ls.length) await sb.from('subscribers').upsert(ls.map((s) => ({ email: String(s.email).toLowerCase(), created_at: new Date(s.time || Date.now()).toISOString() })), { onConflict: 'email', ignoreDuplicates: true });
        await loadAdminData();
      } catch (e) { console.warn('TRSH: migrasi data lama gagal', e); }
    }
    notify('remote');
  }
  const auth = {
    enabled: REMOTE,
    isAdmin: () => isAdmin,
    get user() { return adminEmail; },
    async init() {
      if (!REMOTE) return false;
      await ready;
      try { if (await checkAdmin()) { await becameAdmin(); return true; } } catch (e) { console.warn('TRSH:', e.message || e); }
      return false;
    },
    async signIn(email, password) {
      await ready;
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw new Error('LOGIN');
      if (!(await checkAdmin())) { await sb.auth.signOut(); throw new Error('NOT_ADMIN'); }
      await becameAdmin();
      return true;
    },
    async signOut() {
      isAdmin = false;
      if (adminCh) { sb.removeChannel(adminCh); adminCh = null; }
      if (REMOTE) await sb.auth.signOut();
    },
    async changePassword(pw) {
      const { error } = await sb.auth.updateUser({ password: pw });
      if (error) throw error;
    },
  };
  if (REMOTE) sb.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_OUT') isAdmin = false; });

  /* ---------- Orders lokal (mode lokal saja) ---------- */
  const ol = () => legacyOrders();
  const os = (a) => {
    try { localStorage.setItem(OKEY, JSON.stringify(a)); } catch (e) {}
    if (bc) { try { bc.postMessage({ t: Date.now() }); } catch (e) {} }
  };

  /* ---------- Helpers ---------- */
  function hue(s) { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 360; }
  const xml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* Placeholder visual otomatis bila produk belum punya foto */
  function placeholder(p, v) {
    v = v || 0;
    const a = db.settings.theme.accent;
    const h = hue(p.id || p.name || 'x');
    const inv = v === 1;
    const c1 = inv ? '#ececf0' : '#1a1a20';
    const c2 = inv ? '#8f8f9b' : '#050506';
    const ink = inv ? '#09090b' : '#f2f2f5';
    const acc = inv ? '#09090b' : a;
    const shapes = [
      `<circle cx="300" cy="340" r="130" fill="none" stroke="${acc}" stroke-width="2"/><circle cx="300" cy="340" r="86" fill="none" stroke="${ink}" stroke-opacity=".45"/><circle cx="300" cy="340" r="5" fill="${acc}"/>`,
      `<path d="M300 170C308 290 340 322 450 340C340 358 308 390 300 510C292 390 260 358 150 340C260 322 292 290 300 170Z" fill="none" stroke="${acc}" stroke-width="2"/><circle cx="300" cy="340" r="150" fill="none" stroke="${ink}" stroke-opacity=".25"/>`,
      `<path d="M300 190V490M150 340H450" stroke="${acc}" stroke-width="2"/><rect x="235" y="275" width="130" height="130" fill="none" stroke="${ink}" stroke-opacity=".45"/>`,
      `<path d="M300 200L460 470H140Z" fill="none" stroke="${acc}" stroke-width="2"/><path d="M300 275L395 435H205Z" fill="none" stroke="${ink}" stroke-opacity=".4"/>`,
    ];
    let bars = '';
    let x = 430, seed = h;
    for (let i = 0; i < 18; i++) {
      seed = (seed * 9301 + 49297) % 233280;
      const wd = 1 + (seed % 4);
      bars += `<rect x="${x}" y="676" width="${wd}" height="34" fill="${ink}" fill-opacity=".8"/>`;
      x += wd + 3 + (seed % 3);
      if (x > 570) break;
    }
    const name = xml(String(p.name || '').slice(0, 24));
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 750">
<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>
<radialGradient id="r" cx=".5" cy=".42" r=".55"><stop offset="0" stop-color="hsl(${h},85%,58%)" stop-opacity="${inv ? '.18' : '.3'}"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
<pattern id="gr" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="${ink}" stroke-opacity=".07"/></pattern></defs>
<rect width="600" height="750" fill="url(#g)"/><rect width="600" height="750" fill="url(#gr)"/><rect width="600" height="750" fill="url(#r)"/>
${shapes[h % 4]}
<g font-family="monospace" font-size="16" fill="${ink}" letter-spacing="3"><text x="32" y="48">TRSH ✦ ${String(h).padStart(3, '0')}</text><text x="568" y="48" text-anchor="end">N°${(h % 90) + 10}</text><text x="32" y="700" font-size="17">${name}</text><text x="32" y="722" fill-opacity=".5" font-size="12">RUDE TRASH / DROP 001</text></g>
${bars}
<rect x="14" y="14" width="572" height="722" fill="none" stroke="${ink}" stroke-opacity=".14"/></svg>`;
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
  }

  function contrast(hex) {
    const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex || '');
    if (!m) return '#000000';
    const r = parseInt(m[1], 16), g = parseInt(m[2], 16), b = parseInt(m[3], 16);
    return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#09090b' : '#ffffff';
  }

  /* ---------- Harga, diskon & promo ---------- */
  const toTs = (v) => { if (!v) return null; const t = new Date(v).getTime(); return isNaN(t) ? null : t; };
  const inWindow = (o, now) => { const a = toTs(o.start), b = toTs(o.end); return (a == null || now >= a) && (b == null || now <= b); };
  // hasil harga setelah potongan, atau null bila potongan tidak valid / tidak menurunkan harga
  function cut(base, type, value, step) {
    value = Number(value) || 0;
    if (!(value > 0)) return null;
    let p = type === 'amount' ? base - value : type === 'price' ? value : base * (1 - Math.min(value, 100) / 100);
    if (step > 0 && type !== 'price') p = Math.round(p / step) * step;
    p = Math.max(0, Math.round(p));
    return p > 0 && p < base ? p : null; // potongan ≥ harga normal (jadi gratis/negatif) dianggap tidak valid
  }
  // harga efektif sebuah produk pada waktu tertentu (diskon produk vs promo global → ambil yang termurah)
  function pricing(p, now) {
    now = now || Date.now();
    const s = db.settings, base = Math.max(0, Number(p.price) || 0), step = Number(s.store.roundTo) || 0;
    const out = { price: base, orig: base, on: false, pct: 0, save: 0, src: '', end: null };
    if (!base) return out;
    const c = [], sl = p.sale, pr = s.promo;
    if (sl && sl.on && inWindow(sl, now)) { const v = cut(base, sl.type, sl.value, step); if (v != null) c.push({ v, src: 'product', end: toTs(sl.end) }); }
    if (pr && pr.enabled && inWindow(pr, now) && (pr.scope !== 'cats' || (pr.cats || []).indexOf(p.category) >= 0)) {
      const v = cut(base, pr.type, pr.value, step); if (v != null) c.push({ v, src: 'promo', end: toTs(pr.end) });
    }
    if (!c.length) return out;
    c.sort((a, b) => a.v - b.v);
    out.price = c[0].v; out.on = true; out.src = c[0].src; out.end = c[0].end;
    out.save = base - out.price; out.pct = Math.max(1, Math.round((1 - out.price / base) * 100));
    return out;
  }

  function promoState(now) {
    now = now || Date.now();
    const pr = db.settings.promo;
    const on = !!(pr && pr.enabled && inWindow(pr, now));
    return { on, end: on ? toTs(pr.end) : null, label: pr ? pr.label : '' };
  }

  /* ---------- Sosial media ---------- */
  const SOCIALS = [
    { k: 'instagram', n: 'Instagram', ph: 'https://instagram.com/akunkamu', base: 'https://instagram.com/' },
    { k: 'tiktok', n: 'TikTok', ph: 'https://tiktok.com/@akunkamu', base: 'https://tiktok.com/@' },
    { k: 'whatsapp', n: 'WhatsApp', ph: '6281234567890', wa: 1 },
    { k: 'email', n: 'Email', ph: 'hello@domain.com', mail: 1 },
    { k: 'facebook', n: 'Facebook', ph: 'https://facebook.com/halaman', base: 'https://facebook.com/' },
    { k: 'x', n: 'X / Twitter', ph: 'https://x.com/akunkamu', base: 'https://x.com/' },
    { k: 'youtube', n: 'YouTube', ph: 'https://youtube.com/@channel', base: 'https://youtube.com/@' },
    { k: 'threads', n: 'Threads', ph: 'https://threads.net/@akunkamu', base: 'https://threads.net/@' },
    { k: 'telegram', n: 'Telegram', ph: 'https://t.me/akunkamu', base: 'https://t.me/' },
    { k: 'discord', n: 'Discord', ph: 'https://discord.gg/undangan' },
    { k: 'line', n: 'LINE', ph: 'https://line.me/ti/p/…' },
    { k: 'pinterest', n: 'Pinterest', ph: 'https://pinterest.com/akunkamu', base: 'https://pinterest.com/' },
    { k: 'shopee', n: 'Shopee', ph: 'https://shopee.co.id/tokokamu' },
    { k: 'tokopedia', n: 'Tokopedia', ph: 'https://tokopedia.com/tokokamu' },
    { k: 'spotify', n: 'Spotify', ph: 'https://open.spotify.com/…' },
    { k: 'linkedin', n: 'LinkedIn', ph: 'https://linkedin.com/in/akunkamu', base: 'https://linkedin.com/in/' },
    { k: 'github', n: 'GitHub', ph: 'https://github.com/akunkamu', base: 'https://github.com/' },
  ];
  // hanya http(s), mailto, tel, anchor (#) dan path relatif — blokir javascript: dsb.
  function safeUrl(u) {
    u = String(u || '').trim();
    if (!u) return '';
    if (/^(https?:\/\/|mailto:|tel:|#|\/)/i.test(u)) return u;
    if (/^[\w-]+(\.[\w-]+)*\.[a-z]{2,}(\/|$)/i.test(u)) return 'https://' + u;
    return '';
  }
  // 0812… / 812… / +62812… → 62812… (format wa.me)
  function waNumber(v) {
    let n = String(v || '').replace(/\D/g, '');
    if (n.startsWith('0')) n = '62' + n.slice(1);
    else if (n.startsWith('8')) n = '62' + n;
    return n;
  }
  // alamat gambar: http(s), path relatif, atau data:image base64 (upload mode lokal)
  function safeImg(u) {
    u = String(u || '').trim();
    if (/^data:image\/(png|jpe?g|webp|gif|avif);base64,[a-z0-9+/=]+$/i.test(u)) return u;
    const x = safeUrl(u);
    return /^(mailto:|tel:|#)/i.test(x) ? '' : x;
  }
  function socialHref(k, v) {
    v = String(v || '').trim();
    if (!v) return '';
    const d = SOCIALS.find((x) => x.k === k) || {};
    if (d.mail) return /^mailto:/i.test(v) ? v : MAIL.test(v) ? 'mailto:' + v : '';
    if (d.wa) { if (/^https?:\/\//i.test(v)) return v; const n = waNumber(v); return n.length >= 8 ? 'https://wa.me/' + n : ''; }
    if (/^https?:\/\//i.test(v)) return v;
    if (d.base && /^@?[\w.\-]+$/.test(v)) return d.base + v.replace(/^@/, '');
    return safeUrl(v);
  }
  // daftar link sosial yang AKTIF (toggle on + URL valid)
  function socialLinks() {
    const s = db.settings, on = s.socialOn || {}, out = [];
    SOCIALS.forEach((d) => { const h = on[d.k] ? socialHref(d.k, (s.social || {})[d.k]) : ''; if (h) out.push({ k: d.k, label: d.n.toUpperCase(), href: h }); });
    (s.socialExtra || []).forEach((x) => { const h = x && x.on !== false ? safeUrl(x.url) : ''; if (h && x.label) out.push({ k: 'x-' + x.label, label: String(x.label).toUpperCase(), href: h }); });
    return out;
  }

  /* ---------- Font kustom (upload .ttf/.otf/.woff/.woff2) ---------- */
  const FONT_FMT = { ttf: 'truetype', otf: 'opentype', woff: 'woff', woff2: 'woff2' };
  function safeFont(u) {
    u = String(u || '').trim();
    if (/^data:(font\/[\w.+-]+|application\/[\w.+-]*font[\w.+-]*|application\/octet-stream);base64,[a-z0-9+/=]+$/i.test(u)) return u;
    const x = safeUrl(u);
    return /^(mailto:|tel:|#)/i.test(x) ? '' : x;
  }
  const famName = (n) => String(n || '').replace(/[^\w \-]/g, '').trim().slice(0, 40);
  function fontFaceCSS() {
    return (db.settings.fonts || []).map((f) => {
      const u = safeFont(f.url), fam = famName(f.name);
      if (!u || !fam) return '';
      return "@font-face{font-family:'" + fam + "';src:url('" + u.replace(/'/g, '%27') + "') format('" + (FONT_FMT[f.fmt] || 'truetype') + "');font-display:swap;font-weight:100 900}";
    }).filter(Boolean).join('\n');
  }
  const customFontNames = () => (db.settings.fonts || []).map((f) => famName(f.name)).filter(Boolean);

  /* ---------- Channel checkout (WhatsApp, email, dll) ---------- */
  const CHANNELS = [
    { k: 'whatsapp', n: 'WhatsApp', i: '✆', ph: '081234567890' },
    { k: 'email', n: 'Email', i: '✉', ph: 'toko@domain.com' },
    { k: 'telegram', n: 'Telegram', i: '➤', ph: '@username', copy: 1 },
    { k: 'line', n: 'LINE', i: 'L', ph: '@akunLINE (Official Account)' },
    { k: 'instagram', n: 'Instagram DM', i: '◎', ph: '@akuninstagram', copy: 1 },
    { k: 'messenger', n: 'Messenger', i: '✦', ph: 'namahalaman', copy: 1 },
    { k: 'sms', n: 'SMS', i: '✎', ph: '081234567890' },
  ];
  const chanVal = (k) => (k === 'whatsapp' ? db.settings.store.whatsapp : (db.settings.store.checkout || {})[k]) || '';
  const handle = (v) => String(v || '').trim().replace(/^https?:\/\/[^/]+\//i, '').replace(/^@/, '').replace(/[^\w.\-]/g, '');
  // true bila nilai channel cukup valid untuk dipakai
  function chanOk(k) {
    const v = String(chanVal(k)).trim();
    if (k === 'whatsapp' || k === 'sms') return waNumber(v).length >= 8;
    if (k === 'email') return MAIL.test(v);
    if (k === 'line') return /^@?[\w.\-]{2,}$/.test(v);
    return handle(v).length >= 2;
  }
  // daftar channel yang diaktifkan admin DAN terisi valid
  function channelList() {
    const on = (db.settings.store.checkout || {}).channels || {};
    return CHANNELS.filter((c) => on[c.k] && chanOk(c.k));
  }
  // URL tujuan untuk sebuah channel; channel tanpa prefill (copy:1) hanya membuka chat — pesan disalin ke clipboard
  function channelUrl(k, text, subject) {
    const v = String(chanVal(k)).trim(), q = encodeURIComponent(text || '');
    if (k === 'whatsapp') return 'https://wa.me/' + waNumber(v) + '?text=' + q;
    if (k === 'email') return 'mailto:' + v + '?subject=' + encodeURIComponent(subject || '') + '&body=' + q;
    if (k === 'telegram') return 'https://t.me/' + handle(v);
    if (k === 'line') return 'https://line.me/R/oaMessage/' + (v.startsWith('@') ? v : '@' + v) + '/?' + q;
    if (k === 'instagram') return 'https://ig.me/m/' + handle(v);
    if (k === 'messenger') return 'https://m.me/' + handle(v);
    if (k === 'sms') return 'sms:' + waNumber(v) + '?body=' + q;
    return '';
  }

  /* ---------- Iklan promosi ---------- */
  const AD_PLACES = [['top', 'Atas halaman (di bawah navbar)'], ['hero', 'Di bawah hero'], ['catalog', 'Atas katalog produk'], ['grid', 'Kartu di dalam grid produk'], ['footer', 'Di atas footer'], ['float', 'Melayang (pojok layar)']];
  // iklan yang sedang aktif untuk sebuah penempatan (jadwal, perangkat, tombol global)
  function activeAds(place, now, mobile) {
    const a = db.settings.ads;
    if (!a || !a.enabled) return [];
    now = now || Date.now();
    return (a.items || []).filter((x) => x && x.on !== false && x.place === place && inWindow(x, now)
      && (x.device === 'mobile' ? !!mobile : x.device === 'desktop' ? !mobile : true)
      && (x.type === 'image' ? !!safeImg(x.image) : x.type === 'html' ? !!String(x.html || '').trim() : !!(x.title || x.text)));
  }

  /* ---------- Metode pembayaran ---------- */
  const PAY_KINDS = [['qris', 'QRIS'], ['bank', 'Transfer Bank'], ['ewallet', 'E-Wallet'], ['cod', 'COD'], ['other', 'Lainnya']];
  const payAccounts = (m) => ((m && m.accounts) || []).filter((a) => a && a.on !== false && String(a.number || '').trim());
  function payOk(k) {
    const m = ((db.settings.store.payment || {})[k]) || {};
    if (k === 'qris') return !!safeImg(m.image);
    if (k === 'bank' || k === 'ewallet') return payAccounts(m).length > 0;
    return true;
  }
  // metode yang diaktifkan admin DAN lengkap datanya
  function payMethods() {
    const p = db.settings.store.payment || {};
    if (p.enabled === false) return [];
    return PAY_KINDS.filter((x) => (p[x[0]] || {}).on && payOk(x[0])).map((x) => {
      const m = p[x[0]];
      return { k: x[0], label: m.label || x[1], note: m.note || '', fee: Math.max(0, Number(m.fee) || 0), m };
    });
  }

  /* ---------- Label teks & urutan seksi ---------- */
  function L(k, vars) {
    let t = (db.settings.labels && db.settings.labels[k]) || LABELS[k] || '';
    if (vars) for (const x in vars) t = t.split('{' + x + '}').join(vars[x]);
    return t;
  }
  const SECTION_IDS = ['hero', 'marquee', 'drop', 'shop', 'extra', 'about', 'newsletter'];
  function sectionOrder() {
    const o = (db.settings.order || []).filter((k, i, a) => SECTION_IDS.indexOf(k) >= 0 && a.indexOf(k) === i);
    SECTION_IDS.forEach((k) => { if (o.indexOf(k) < 0) o.push(k); });
    return o;
  }

  /* ---------- Public API ---------- */
  const T = {
    FONTS, fontUrl, fontStack, contrast, placeholder, getPath,
    pricing, promoState, waNumber, SOCIALS, safeUrl, safeImg, safeFont, AD_PLACES, activeAds, PAY_KINDS, payMethods, payOk, payAccounts, fontFaceCSS, customFontNames, CHANNELS, channelList, channelUrl, chanOk, socialHref, socialLinks, L, LABELS, sectionOrder, SECTION_IDS,
    remote: REMOTE, auth, status: 'idle',
    get: () => db,
    update(fn) { fn(db); persist(); notify('local'); },
    set(path, val) { setPath(db, path, val); persist(); notify('local'); },
    on(fn) { subs.push(fn); },
    uid: (p) => (p || 'id') + Math.random().toString(36).slice(2, 8),
    money(n) { return (db.settings.store.currency || '') + ' ' + Math.round(n || 0).toLocaleString('id-ID'); },
    reset() {
      const keep = db.subscribers;
      db = clone(DEFAULTS); db.settings.drop.date = inDays(14);
      if (REMOTE) db.subscribers = keep || [];
      persist(); notify('local');
    },
    exportJSON() { return JSON.stringify({ v: 1, db, orders: T.orders.list() }, null, 2); },
    importJSON(str) {
      const o = JSON.parse(str);
      if (!o || !o.db) throw new Error('Format file tidak valid');
      const keep = db.subscribers;
      db = merge(DEFAULTS, o.db);
      if (REMOTE) { delete db.settings.admin; db.subscribers = keep || []; }
      if (Array.isArray(o.orders)) {
        if (REMOTE) importOrders(o.orders).then(loadAdminData).then(() => notify('remote')).catch((e) => { if (T.onError) T.onError(e, 'remote'); });
        else os(o.orders);
      }
      persist(); notify('local');
    },
    size() { try { return (localStorage.getItem(KEY) || '').length + (localStorage.getItem(OKEY) || '').length; } catch (e) { return 0; } },

    /* Upload foto ke Supabase Storage → URL publik (hanya admin) */
    async uploadImage(blob) {
      if (!REMOTE || !isAdmin) throw new Error('Bukan admin');
      const type = /^image\/(png|webp|gif)$/.test(blob.type) ? blob.type : 'image/jpeg';
      const ext = type === 'image/jpeg' ? 'jpg' : type.split('/')[1];
      const path = new Date().toISOString().slice(0, 7) + '/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) + '.' + ext;
      const { error } = await sb.storage.from(BUCKET).upload(path, blob, { contentType: type, cacheControl: '31536000', upsert: false });
      if (error) throw error;
      return sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
    },

    /* Upload font ke bucket Storage khusus (hanya admin) */
    async uploadFont(file, ext) {
      if (!REMOTE || !isAdmin) throw new Error('Bukan admin');
      const bucket = cfg.FONT_BUCKET || 'store-fonts';
      const type = { ttf: 'font/ttf', otf: 'font/otf', woff: 'font/woff', woff2: 'font/woff2' }[ext] || 'application/octet-stream';
      const path = Date.now().toString(36) + Math.random().toString(36).slice(2, 7) + '.' + ext;
      const { error } = await sb.storage.from(bucket).upload(path, file, { contentType: type, cacheControl: '31536000', upsert: false });
      if (error) throw error;
      return sb.storage.from(bucket).getPublicUrl(path).data.publicUrl;
    },

    /* Newsletter (boleh dipanggil pengunjung) */
    async subscribe(email) {
      email = String(email || '').trim().toLowerCase();
      if (!MAIL.test(email) || email.length > 254) throw new Error('Email tidak valid');
      if (!REMOTE) {
        T.update((d) => { if (d.subscribers.every((x) => x.email !== email)) d.subscribers.push({ email, time: Date.now() }); });
        return true;
      }
      const { error } = await sb.from('subscribers').insert({ email });
      if (error && error.code !== '23505') throw error; // 23505 = sudah terdaftar
      return true;
    },

    orders: {
      list: () => (REMOTE ? ordersCache : ol()),
      add(o) {
        if (!REMOTE) { const a = ol(); a.unshift(o); os(a); notify('local'); return Promise.resolve(); }
        const row = { id: String(o.id), status: 'new', total: Number(o.total) || 0, items: o.items || [], meta: o.meta || {} };
        return sendOrder(row).catch((e) => { console.warn('TRSH: pesanan ditunda, akan dicoba lagi', e); setPend(pend().concat([row])); });
      },
      update(id, patch) {
        if (!REMOTE) { const a = ol(); const o = a.find((x) => x.id === id); if (o) Object.assign(o, patch); os(a); notify('local'); return; }
        const o = ordersCache.find((x) => x.id === id); if (o) Object.assign(o, patch);
        const body = {};
        if (patch.status && STATUSES.includes(patch.status)) body.status = patch.status;
        if (patch.meta && typeof patch.meta === 'object') body.meta = patch.meta;
        if (Object.keys(body).length) sb.from('orders').update(body).eq('id', id).then(({ error }) => { if (error && T.onError) T.onError(error, 'remote'); });
        notify('local');
      },
      remove(id) {
        if (!REMOTE) { os(ol().filter((x) => x.id !== id)); notify('local'); return; }
        ordersCache = ordersCache.filter((x) => x.id !== id);
        sb.from('orders').delete().eq('id', id).then(({ error }) => { if (error && T.onError) T.onError(error, 'remote'); });
        notify('local');
      },
      clear() {
        if (!REMOTE) { os([]); notify('local'); return; }
        ordersCache = [];
        sb.from('orders').delete().neq('id', '').then(({ error }) => { if (error && T.onError) T.onError(error, 'remote'); });
        notify('local');
      },
    },
    onError: null,
    onStatus: null,
  };
  w.TRSH = T;

  /* ---------- Boot ---------- */
  const ready = REMOTE
    ? fetchRemote().then(() => { listen(); return flushPending(); }).catch((e) => console.warn('TRSH:', e))
    : Promise.resolve();
  T.ready = ready;
})(window);
