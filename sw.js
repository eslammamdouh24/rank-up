/* Offline support + speed: everything is saved on the phone and opens from there instantly.
   Each new version (new CACHE name) downloads the whole app fresh in the background,
   then takes over on the next open. */
const CACHE = 'gym-v40';
importScripts('data.js', 'config.js');
// warm-up, cool-down and treadmill pictures (start + end), plus every exercise in the library
const IMGS = new Set();
['Bicycling_Stationary', 'Cat_Stretch', 'Shoulder_Circles', 'Walking_Treadmill', 'Kneeling_Hip_Flexor', 'Hamstring_Stretch',
  'Dynamic_Chest_Stretch', 'Side_Neck_Stretch', 'Arm_Circles', 'Standing_Hip_Circles', 'Torso_Rotation', 'Bodyweight_Squat',
  'Butt_Lift_Bridge', 'On_Your_Side_Quad_Stretch', 'Calf_Stretch_Hands_Against_Wall', 'One_Knee_To_Chest', 'Childs_Pose', 'Upper_Back_Stretch',
  'Isometric_Neck_Exercise_-_Front_And_Back', 'Isometric_Neck_Exercise_-_Sides', 'Chin_To_Chest_Stretch', 'Band_Pull_Apart', 'Superman',
  'External_Rotation_with_Band', 'Back_Flyes_-_With_Bands', 'Worlds_Greatest_Stretch', 'Chest_And_Front_Of_Shoulder_Stretch', 'One_Arm_Against_Wall', 'Bodyweight_Walking_Lunge', 'Inchworm', 'Kneeling_Hip_Flexor'].forEach(n => { IMGS.add(n + '_0.webp'); IMGS.add(n + '_1.webp'); });
Object.values(DATA.EX).forEach(e => { IMGS.add(e.img + '_0.webp'); IMGS.add(e.img + '_1.webp'); });
IMGS.add('chin_tuck_0.svg'); IMGS.add('chin_tuck_1.svg'); IMGS.add('wall_angel_0.svg'); IMGS.add('wall_angel_1.svg');
const ASSETS = ['./', 'index.html', 'app.js', 'data.js', 'config.js', 'i18n.js', 'fonts/readex-arabic.woff2', 'fonts/readex-latin.woff2', 'fonts/readex-latin-ext.woff2', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png',
  ...[...IMGS].map(n => 'img/' + n), ...[0, 1, 2, 3, 4, 5, 6, 7].map(k => `img/hero/${k}.webp`), ...[0, 1, 2, 3, 4, 5].map(k => `img/boss/${k}.webp`), ...[0, 1, 2, 3, 4, 5].map(k => `img/scene/${k}.webp`), ...[0, 1, 2, 3, 4, 5].map(k => `img/outfit/${k}.webp`)];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE), olds = (await caches.keys()).filter(k => k !== CACHE);
    await c.addAll(ASSETS.filter(u => !u.startsWith('img/')).map(u => new Request(u, { cache: 'reload' })));   // code, fonts, icons: always fresh
    await Promise.all(ASSETS.filter(u => u.startsWith('img/')).map(async u => {   // pictures never change: reuse the saved ones
      for (const k of olds) { const hit = await (await caches.open(k)).match(u); if (hit) return c.put(u, hit); }
      try { const r = await fetch(u); if (r.ok) await c.put(u, r); } catch (err) { /* fetched later when shown */ }
    }));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(res => {
    if (res.ok && res.type === 'basic') c.put(req, res.clone());
    return res;
  }))));
});
// ---------------------------------------------------------------- push notifications
// The push carries no text; we ask the push server what this reminder is.
self.addEventListener('push', e => {
  e.waitUntil((async () => {
    let m = { title: 'RANK UP', body: 'افتح التطبيق 💪', url: './', tag: 'rankup' };
    try {
      const sub = await self.registration.pushManager.getSubscription();
      if (self.PUSH_URL && sub) {
        const r = await fetch(self.PUSH_URL + '/msg', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }) });
        if (r.ok) m = Object.assign(m, await r.json());
      }
    } catch (err) { /* show the default text */ }
    await self.registration.showNotification(m.title, { body: m.body, icon: 'icon-192.png', badge: 'icon-192.png', tag: m.tag, data: { url: m.url } });
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) if ('focus' in c) { c.postMessage({ open: url }); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
