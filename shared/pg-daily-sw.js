// ============ Готовые задания дня и недели без интернета (общая часть служебных файлов игр) ============
// Задания лежат в своём постоянном хранилище «pep-daily», которое не зависит от версии игры: обновление его не очищает.
// Скачанный файл заменяется только исправным новым; если скачать не вышло, остаётся прежний, а недостающее докачивается позже.
(function () {
  const STORE = 'pep-daily', DIR = '/data/daily/', pad = (n) => String(n).padStart(2, '0'), ym = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1);
  const BASE = new URL('../data/daily/', self.registration ? self.registration.scope : self.location.href).href, FROM = '2026-12', TO = '2028-12';
  // какие файлы нужны сейчас: этот и следующий месяц, а для кроссвордов — и месяц, в котором началась неделя (суперкроссворд лежит в нём)
  function need(cross, now) {
    const d = now || new Date(), y = d.getFullYear(), m = d.getMonth(), days = [new Date(y, m, 1), new Date(y, m + 1, 1)]; if (cross) days.unshift(new Date(y, m, d.getDate() - ((d.getDay() + 6) % 7)));
    return [...new Set(days.map(ym))].filter((k) => k >= FROM && k <= TO).map((k) => BASE + k + (cross ? '-cross' : '') + '.json');
  }
  // страница-заглушка провайдера или оборванный файл заданиями не считаются
  const good = async (r) => { if (!r || !r.ok) return false; try { const o = await r.clone().json(); return !!(o && (o.cd || o.fw)); } catch (e) { return false; } };
  const keep = async (url, r) => { try { await (await caches.open(STORE)).put(url, r.clone()); return true; } catch (e) { return false; } };      // места может не быть
  const save = async (url, r) => (await good(r)) && keep(url, r);
  const plain = (u) => u.split(/[?#]/)[0];
  // задания, скачанные прежними версиями, лежат в кэшах игр — забираем их до того, как старые кэши удалят
  async function adopt() {
    const to = await caches.open(STORE);
    for (const k of await caches.keys()) { if (k === STORE || !k.startsWith('pep-')) continue; try { const c = await caches.open(k); for (const q of await c.keys()) if (new URL(q.url).pathname.includes(DIR) && !(await to.match(plain(q.url)))) await save(plain(q.url), await c.match(q)); } catch (e) {} }
  }
  // all — обновить и то, что уже есть; иначе скачать только недостающее. Ошибки не мешают ни установке, ни игре
  async function ensure(cross, all) {
    const c = await caches.open(STORE); let ok = true;
    await Promise.all(need(cross).map(async (u) => { const have = await c.match(u); if (have && !all) return; let r = null; try { r = await fetch(u, { cache: 'no-cache' }); } catch (e) {} if (!(await save(u, r)) && !have) ok = false; }));
    if (ok) { const n = new Date(), old = ym(new Date(n.getFullYear(), n.getMonth() - 1, 1)); for (const q of await c.keys()) if (q.url.slice(BASE.length, BASE.length + 7) < old) await c.delete(q); }      // давно прошедшие месяцы не храним
    return ok;
  }
  // сначала сеть, а без неё — сохранённая копия
  async function answer(req) {
    const u = plain(req.url); let bad = null;
    try { const r = await fetch(req, { cache: 'no-cache' }); if (await good(r)) { await keep(u, r); return r; } bad = r; }      // не удалось сохранить — задание всё равно отдаём
    catch (e) {}
    let hit = null; try { hit = await (await caches.open(STORE)).match(u) || await caches.match(u, { ignoreSearch: true }); } catch (e) {} return hit || (bad && !bad.ok ? bad : Response.error());
  }
  self.PGDailySW = { STORE, need, adopt, ensure, answer, mine: (url) => new URL(url).pathname.includes(DIR) };
})();
