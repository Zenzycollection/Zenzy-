/* Zenzy Admin: ek page, ek menu. Purane buttons aur features isi ke peeche kaam karte hain. */
(() => {
if (window.top !== window) return; // frame ke andar dobara menu nahi

const I = {
  home:'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10', bag:'M5 8h14l-1 13H6zM9 8V6a3 3 0 016 0v2',
  tag:'M3 12V3h9l9 9-9 9zM7.5 7.5h.01', gift:'M4 11h16v10H4zM2 7h20v4H2zM12 7v14M12 7S10 2 7 4s2 3 5 3zm0 0s2-5 5-3-2 3-5 3z',
  cal:'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4', pen:'M4 20h4L20 8l-4-4L4 16zM14 6l4 4',
  image:'M3 4h18v16H3zM3 17l5-5 4 4 3-3 6 6M8 9h.01', folder:'M3 6h6l2 2h10v11H3z',
  hash:'M9 3L7 21M17 3l-2 18M4 9h17M3 15h17', user:'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0',
  search:'M11 18a7 7 0 100-14 7 7 0 000 14zM16 16l5 5', chart:'M4 20V10M10 20V4M16 20v-7M22 20H2',
  line:'M3 17l6-6 4 4 8-9M15 6h6v6', mail:'M3 5h18v14H3zM3 7l9 6 9-6',
  brief:'M3 8h18v12H3zM8 8V5h8v3M3 13h18', film:'M4 4h16v16H4zM10 9l5 3-5 3z',
  gear:'M12 15a3 3 0 100-6 3 3 0 000 6zM12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3',
  out:'M10 4H4v16h6M15 8l4 4-4 4M19 12H9'
};
const icon = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${I[n]}"/></svg>`;

// [id, naam, icon, sirf admin, alag page ka URL]
const GROUPS = [
  ['Dukaan', [['orders','Orders','bag',1,'/admin/orders'], ['products','Products','tag',1,'/admin/products'], ['loyalty','Loyalty Rewards','gift',1], ['bookings','Bookings','cal',1], ['business','Business Manager','brief',1,'/business.html']]],
  ['Content', [['articles','Blog Articles','pen'], ['media','Media Library','image'], ['categories','Categories','folder'], ['tags','Tags','hash'], ['authors','Authors','user'], ['seo','SEO Manager','search'], ['reel','AI Reel Studio','film',1,'/ai-studio.html']]],
  ['Reports', [['overview','Overview','chart'], ['analytics','Analytics','line'], ['subscribers','Newsletter','mail',1]]],
  ['System', [['settings','Settings','gear',1]]]
];
const ALL = GROUPS.flatMap(g => g[1]);
const $ = s => document.querySelector(s);
const link = ([id, name, ic, adm]) => `<a href="#${id}" data-go="${id}" class="${adm ? 'zx-adm' : ''}">${icon(ic)}<span>${name}</span></a>`;

document.head.insertAdjacentHTML('beforeend', `<style>
body.zx{background:#f4f2ee}
body.zx .top,body.zx #dashboard>.panel:first-child{display:none}
body.zx main.wrap{max-width:none;margin:0 0 0 236px;padding:20px}
body.zx .panel{border-radius:16px;box-shadow:0 4px 18px #0000000a}
body.zx.is-editor .zx-adm{display:none}
#zxSide,#zxBar{display:none}
body.zx #zxSide{display:flex;flex-direction:column;position:fixed;inset:0 auto 0 0;width:236px;background:#17151d;color:#cfcbd6;overflow-y:auto;z-index:40;padding:14px 10px;transition:transform .25s}
#zxSide h1{font:600 17px Georgia,serif;letter-spacing:4px;color:#fff;margin:6px 10px 10px}
#zxSide small{font:700 10px Arial;letter-spacing:2px;text-transform:uppercase;color:#77717f;margin:16px 10px 6px}
#zxSide a,#zxSide button{display:flex;align-items:center;gap:11px;padding:10px;margin:0;border:0;border-radius:10px;background:none;color:inherit;font:500 14px Arial;text-decoration:none;cursor:pointer;width:100%;text-align:left}
#zxSide a:hover{background:#ffffff10;color:#fff}
#zxSide a.on{background:#b78b4b;color:#fff}
#zxSide svg{width:19px;height:19px;flex:none}
#zxSide button{margin-top:18px;color:#ef9a9a}
#zxHome{display:none}
body.zx-home #zxHome{display:block}
body.zx-home #dashboard,body.zx-frame #dashboard{display:none}
.zx-hero{background:linear-gradient(120deg,#17151d,#4a3566 60%,#b78b4b);color:#fff;border-radius:20px;padding:26px 24px}
.zx-hero h2{margin:0;font:500 28px Georgia,serif}.zx-hero p{margin:6px 0 0;opacity:.8}
.zx-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:14px 0}
.zx-stats div{background:#fff;border-radius:16px;padding:16px;box-shadow:0 4px 18px #0000000a}
.zx-stats b{display:block;font:600 30px Georgia,serif;color:#4a3566}.zx-stats span{font-size:12px;color:#777}
.zx-group{font:700 11px Arial;letter-spacing:2px;text-transform:uppercase;color:#8a8590;margin:22px 0 10px}
.zx-tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:12px}
.zx-tiles a{background:#fff;border-radius:16px;padding:18px 14px;text-decoration:none;color:#242424;font:600 14px Arial;box-shadow:0 4px 18px #0000000a;border:1px solid transparent}
.zx-tiles a:hover,.zx-tiles a:active{border-color:#b78b4b}
.zx-tiles svg{display:block;width:42px;height:42px;padding:9px;margin-bottom:12px;border-radius:12px;background:#f4ecdf;color:#8a6228}
#zxFrame iframe{display:block;width:100%;height:calc(100vh - 40px);border:0;border-radius:16px;background:#fff}
#zxFrame{display:none}body.zx-frame #zxFrame{display:block}
@media(max-width:1250px){body.zx .grid2{grid-template-columns:minmax(0,1fr)}}
@media(max-width:860px){
 body.zx main.wrap{margin-left:0;padding:66px 10px 16px}
 body.zx #zxSide{transform:translateX(-100%)}
 body.zx.zx-open #zxSide{transform:none;box-shadow:0 0 0 100vmax #0007}
 body.zx #zxBar{display:flex;align-items:center;gap:12px;position:fixed;inset:0 0 auto 0;height:54px;padding:0 12px;background:#17151d;color:#fff;z-index:30;font:600 15px Arial}
 #zxBar button{margin:0;background:none;border:0;color:#fff;font-size:24px;padding:4px 8px}
 #zxFrame iframe{height:calc(100vh - 82px)}
}
</style>`);

document.body.insertAdjacentHTML('beforeend',
  `<nav id="zxSide"><h1>ZENZY</h1>${link(['home','Home','home'])}${GROUPS.map(([g, items]) => `<small>${g}</small>${items.map(link).join('')}`).join('')}<button type="button" id="zxOut">${icon('out')}<span>Log out</span></button></nav>
   <div id="zxBar"><button type="button" id="zxMenu" aria-label="Menu">☰</button><span id="zxTitle">Home</span></div>`);

$('main.wrap').insertAdjacentHTML('afterbegin',
  `<div id="zxHome"><div class="zx-hero"><h2>Namaste, Admin</h2><p>ZENZY COLLECTION ka poora management, ek hi jagah.</p></div>
   <div class="zx-stats zx-adm">${[['zxOrders','Naye orders'],['zxCust','Reward customers'],['zxBook','Nayi bookings'],['zxSubs','Subscribers']].map(([id, t]) => `<div><b id="${id}">–</b><span>${t}</span></div>`).join('')}</div>
   ${GROUPS.map(([g, items]) => `<div class="zx-group">${g}</div><div class="zx-tiles">${items.map(link).join('')}</div>`).join('')}</div><div id="zxFrame"></div>`);

async function stats() {
  if (roleOf() !== 'admin') return;
  const get = url => fetch(url, { headers: auth() }).then(r => r.ok ? r.json() : null).catch(() => null);
  const [inbox, loy, st] = await Promise.all([get('/api/inbox'), get('/api/loyalty/admin/customers'), get('/api/articles/admin/stats')]);
  if (inbox) $('#zxOrders').textContent = inbox.orders.filter(o => o.status === 'NEW').length;
  if (loy) $('#zxCust').textContent = loy.items.length >= 100 ? '100+' : loy.items.length;
  if (st) { $('#zxBook').textContent = st.newBookings; $('#zxSubs').textContent = st.subscribers; }
}

function show() {
  if (!document.body.classList.contains('zx')) return;
  let item = ALL.find(x => x[0] === location.hash.slice(1));
  if (item && item[3] && roleOf() !== 'admin') item = null;
  const id = item ? item[0] : 'home', url = item && item[4];
  document.body.classList.remove('zx-open', 'zx-home', 'zx-frame');
  document.querySelectorAll('[data-go]').forEach(a => a.classList.toggle('on', a.dataset.go === id));
  $('#zxTitle').textContent = item ? item[1] : 'Home';
  $('#zxFrame').textContent = '';
  if (!item) { document.body.classList.add('zx-home'); stats(); }
  else if (url) {
    document.body.classList.add('zx-frame');
    const f = document.createElement('iframe');
    f.title = item[1];
    f.onload = () => { // andar wale page ka apna header chhupao
      try { f.contentDocument.head.insertAdjacentHTML('beforeend', '<style>header.top,body>p:first-child{display:none}</style>'); } catch (e) {}
    };
    f.src = url;
    $('#zxFrame').append(f);
  } else $(`[data-tab="${id}"]`).click();
  scrollTo(0, 0);
}

function sync() {
  const on = !$('#dashboard').classList.contains('hidden');
  if (on === document.body.classList.contains('zx')) return;
  document.body.classList.toggle('zx', on);
  if (on) show(); else document.body.classList.remove('zx-home', 'zx-frame', 'zx-open');
}

addEventListener('hashchange', show);
$('#zxMenu').onclick = e => { e.stopPropagation(); document.body.classList.toggle('zx-open'); };
document.addEventListener('click', e => {
  if (!e.target.closest('#zxSide')) document.body.classList.remove('zx-open');
  const a = e.target.closest('[data-go]');
  if (a && location.hash === '#' + a.dataset.go) show();
});
$('#zxOut').onclick = () => $('#logout').click();
// Media library ka "Use as cover" article tab kholta hai: menu bhi saath badle
$('#mediaTab').addEventListener('click', e => { if (e.target.dataset.cover) location.hash = 'articles'; });
new MutationObserver(sync).observe($('#dashboard'), { attributes: true, attributeFilter: ['class'] });
sync();
})();
