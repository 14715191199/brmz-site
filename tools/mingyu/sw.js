// 本站部署：离线 PWA 功能未启用（原 sw.js 假设根路径部署），此为空操作 service worker，避免注册到站点根路径。
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
