/* Sanitized build: keyboard profiles saved on the computer (add, rename, save, delete, apply) and
 * export / import of everything to a file. A saved profile is written into the keyboard's current
 * onboard slot through the same code the app uses for "Local configuration". */
(() => {
  "use strict";
  const S = () => window.__sx || {};
  const req = (m) => window.require(m);
  const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  const ADVANCED = ["dks", "mt", "tgl_hold", "tgl_dots"];
  const LIGHT_FIELDS = ["亮度_value", "速度_value", "color_value", "color_type", "option_value"];
  // every other setting the app keeps locally (theme, language, lighting effects, side light, stabilisation, auto-hide...): all of localStorage except the
  // per-keyboard cache, which the profiles already carry
  const isCache = (k) => /^DeviceTest_/.test(k);
  const allSettings = () => { const o = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!isCache(k)) o[k] = localStorage.getItem(k); } } catch {} return o; };
  const SETTINGS = ["sx-profile-settings", "sx-keep-login", "sx-theme", "sx-keyboard-look", "currentLanguage"];
  const MAX_NAME = 40;
  const fail = (code) => { const e = new Error(code); e.code = code; throw e; };

  /* ------------------------------------------------ settings must survive a shutdown
   * Chromium writes localStorage to disk lazily, so a computer switched off (or a process ended)
   * shortly after a change would lose it. Ask for a flush right after every change. */
  let flushing = 0;
  function flushSoon() {
    if (flushing) return;
    flushing = setTimeout(() => {
      flushing = 0;
      try { req("@electron/remote").getCurrentWebContents().session.flushStorageData(); } catch {}
    }, 400);
  }
  for (const name of ["setItem", "removeItem"]) {
    const original = Storage.prototype[name];
    Storage.prototype[name] = function (...args) { original.apply(this, args); flushSoon(); };
  }

  /* ------------------------------------------------ storage: <userData>\sx-perfis.json */
  let data = null;
  const file = () => req("path").join(req("@electron/remote").app.getPath("userData"), "sx-perfis.json");
  const valid = (p) => !!p && typeof p === "object" && typeof p.id === "string" && typeof p.name === "string" && typeof p.deviceId === "string"
    && Array.isArray(p.layers) && p.layers.every((l) => l && Number.isInteger(l.sonProfile) && Array.isArray(l.configs))
    && p.layers.some((l) => l.sonProfile === 0) && Array.isArray(p.modes);
  const empty = () => ({ version: 1, profiles: [], active: {}, backedUp: {} });
  function read(path) {
    const d = JSON.parse(req("fs").readFileSync(path, "utf8"));
    return { ...empty(), ...d, profiles: (d.profiles || []).filter(valid) };
  }
  function load() {
    if (data) return data;
    const fs = req("fs"), f = file();
    if (!fs.existsSync(f) && !fs.existsSync(f + ".bak")) return (data = empty());
    try { data = read(f); } catch { try { data = read(f + ".bak"); } catch { fail("storage"); } } // never overwrite a file we cannot read
    return data;
  }
  function store() {
    const fs = req("fs"), f = file();
    fs.writeFileSync(f + ".tmp", JSON.stringify(data));
    if (fs.existsSync(f)) fs.copyFileSync(f, f + ".bak");
    fs.renameSync(f + ".tmp", f);
    api.revision++;
  }
  const newId = () => "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  function uniqueName(name, skipId) {
    const base = String(name || "").trim().slice(0, MAX_NAME) || "Perfil";
    const used = new Set(load().profiles.filter((p) => p.id !== skipId).map((p) => p.name.toLowerCase()));
    if (!used.has(base.toLowerCase())) return base;
    for (let i = 2; ; i++) if (!used.has(`${base} (${i})`.toLowerCase())) return `${base} (${i})`;
  }

  /* ------------------------------------------------ reading the keyboard's current configuration */
  function device() {
    let d; try { d = S().g.getCurrentDevice(); } catch { return null; }
    return d && d.deviceType?.type === "keyboard" && d.isOnline !== false ? d : null;
  }
  const busyState = (v) => typeof v === "string" && /^(start|ing)_/.test(v);
  // the app is still reading the keyboard for the first time (start-up, reconnection): what it shows is not the keyboard's setup yet, and the lighting is read last
  const reading = (d) => { const { g } = S(), id = d.deviceType.id + "_" + d.deviceType.devAddr; return !!g._isInitializingDevice || !!g.初始化设备列表?.includes?.(id); };
  const lightRead = (d) => { const v = d.light?.data?.[d.light.lightType]; return !d.light || !v || v.isInitialized !== false; };
  const idle = (d) => !reading(d) && d.按键修改动作 === undefined && !busyState(d.按键层切换事件) && !busyState(d.fn层切换事件) && !busyState(d.读取设备状态事件) && !busyState(d.恢复默认状态事件);
  async function waitIdle(timeout = 30000) {
    for (const end = Date.now() + timeout; ; await sleep(150)) {
      const d = device(); if (!d) fail("device");
      if (idle(d)) return d;
      if (Date.now() > end) fail("busy");
    }
  }
  function capture(d, only, left) { // `only`: another slot than the active one, read from the vendor cache (lighting is only known for the active slot)
    // `left`: that slot was active until a moment ago, so what the keyboard has only one of (lighting, Fn layer, report rate...) is still its own
    const { pt, Ea } = S(), id = String(d.deviceType.id);
    const cache = JSON.parse(lsGet(pt + "_" + id) || "null");
    const cur = d.KB改键设置.当前按键层, slot = only === undefined ? cur : only, fnSlot = only === undefined || left ? d.KB改键设置.当前Fn按键层 : only;
    const layers = (cache?.configs || []).filter((c) => c.profile === slot).sort((a, b) => a.sonProfile - b.sonProfile)
      .map((c) => ({ sonProfile: c.sonProfile, configs: c.configs || [] }));
    if (!layers.some((l) => l.sonProfile === 0)) fail("notread");
    let modes = cache.磁轴?.find((m) => m.profile === slot)?.modes;
    if (!modes?.length) modes = slot !== cur ? [] : d.磁轴?.所有按键?.length && Ea ? Ea.dj按键磁轴数组类型转换MagnetismModes(d.磁轴.所有按键, d.磁轴.snapKeys || []) : [];
    const fn = {};
    for (const c of cache.fnConfigs || []) if (c.profile === fnSlot && c.sonProfile === 0) fn[c.fnSys] = c.configs || [];
    let light = null;
    const type = slot !== cur && !left ? null : d.light?.lightType, values = type && d.light.data?.[type];
    if (values) light = { type, values: Object.fromEntries(LIGHT_FIELDS.filter((k) => values[k] !== undefined).map((k) => [k, values[k]])) };
    return clone({ deviceId: id, deviceName: d.deviceType.displayName || d.deviceType.name || id, layers, modes, fn, light, reportRate: d.其他设置?.reportRate, ...(slot === cur || left ? { extra: extraNow(d) } : {}) });
  }
  /* the rest of the active setup, kept with the profile as well: light bar, rapid-trigger stabilisation, accidental-touch protection and the
   * WASD/arrows swap. Profiles saved before this existed have no `extra`: selecting one leaves these settings as they are. */
  const pick = (v) => Object.fromEntries(LIGHT_FIELDS.filter((k) => v[k] !== undefined).map((k) => [k, v[k]]));
  function extraNow(d) {
    const id = String(d.deviceType.id), m = d.磁轴 || {}, side = d.sideLight, type = side?.lightType, v = type && side.data?.[type];
    const on = lsGet(id + "_RTStab_open") === "true";
    return { side: v ? { type, values: pick(v) } : null, stab: { on, value: on ? Number(m.RTStab_value) || 0 : 0 }, guard: !!m.防误触模式, wasd: !!m.WASDSwap };
  }
  // hands the values to the app, which sends the ones that changed to the keyboard
  function applyExtra(d, x) {
    if (!x) return;
    const { g } = S(), id = String(d.deviceType.id), v = x.side && d.sideLight?.data?.[x.side.type];
    if (v) { for (const k of LIGHT_FIELDS) if (x.side.values?.[k] !== undefined) v[k] = x.side.values[k]; v.isInitialized = true; d.sideLight.lightType = x.side.type; }
    if (!d.磁轴) return;
    if (x.stab) {
      if (g.state_行程设置) g.state_行程设置.isRTStab启用 = !!x.stab.on; else lsSet(id + "_RTStab_open", String(!!x.stab.on));
      g.设置RTStab(x.stab.on ? Number(x.stab.value) || 0 : 0);
    }
    if (typeof x.guard === "boolean") d.磁轴.防误触模式 = x.guard;
    if (typeof x.wasd === "boolean") d.磁轴.WASDSwap = x.wasd;
  }

  /* ------------------------------------------------ writing a saved profile to the keyboard */
  let counter = 0;
  async function vendorWrite(config) {
    const { js, ji, Ve } = S();
    const id = `sx-tmp-${Date.now()}-${++counter}`;
    if (!(await js.saveConfig({ ...config, localId: id, name: "sx-tmp" }))) fail("save");
    try {
      const r = await js.writeConfig(id);
      if (r?.errCode !== 0) fail("write");
    } finally {
      await ji.deleteItem({ id }, Ve.DBPATH.CONFIG_NEW, Ve.DBPATH.CONFIG_NEW_BUFFER);
    }
    await sleep(300);
    await waitIdle();
  }
  async function writeProfile(p) {
    let d = await waitIdle();
    const now = capture(d);
    const sys = d.KB改键设置.当前Fn系统;
    // Fn layer first: the vendor routine clears the SOCD pairs, the main write below restores them.
    if (p.fn?.[sys] && JSON.stringify(p.fn[sys]) !== JSON.stringify(now.fn[sys])) {
      await vendorWrite({ fn: true, value: clone(p.fn[sys]), configValuesForAllSonProfiles: [], magnetismModes: [] });
    }
    // keys with advanced actions are added again by the app from the magnetic settings
    const advanced = new Set(p.modes.filter((m) => ADVANCED.includes(m.option)).map((m) => `${m.original}:${m.index}`));
    const base = p.layers.find((l) => l.sonProfile === 0).configs.filter((c) => c && !advanced.has(`${c.original}:${c.index}`));
    await vendorWrite({ fn: false, value: clone(base), configValuesForAllSonProfiles: clone(p.layers.map((l) => l.configs)), magnetismModes: clone(p.modes), reportRate: p.reportRate });
    d = await waitIdle();
    applyLight(d, p.light); applyExtra(d, p.extra);
  }
  // the lighting belongs to the profile: hand it to the app, which sends it to the keyboard
  function applyLight(d, light) {
    if (!light || !d.light?.data?.[light.type]) return false;
    const values = d.light.data[light.type];
    for (const k of LIGHT_FIELDS) if (light.values?.[k] !== undefined) values[k] = light.values[k];
    values.isInitialized = true; // otherwise the app replaces brightness and speed with its defaults
    d.light.lightType = light.type;
    return true;
  }
  const lightNow = (d) => { const type = d.light?.lightType, v = type && d.light.data?.[type]; return v ? { type, values: Object.fromEntries(LIGHT_FIELDS.filter((k) => v[k] !== undefined).map((k) => [k, v[k]])) } : null; };

  /* The keyboard has one Fn layer and one report rate for all its places (like the lighting), but each profile keeps its own. When another place
   * becomes active they are brought along; without this the previous profile's values would be saved into the new one. Only what differs is written. */
  const fnDiff = (d, p) => {
    const cur = capture(d).fn[d.KB改键设置.当前Fn系统] || [], want = p.fn?.[d.KB改键设置.当前Fn系统] || [];
    const id = (c) => c.original + ":" + (c.index || 0), text = (c) => canon({ ...c, macroIndex: undefined }), has = new Map(cur.filter(Boolean).map((c) => [id(c), text(c)]));
    return want.filter((c) => c && has.has(id(c)) && has.get(id(c)) !== text(c));
  };
  async function applyFn(d, p, diff) {
    if (diff.length > 8) { await writeProfile(p); return; } // one key takes about a second: a very different layer is written in one go
    const { g, se } = S();
    for (const c of diff) {
      const list = d.KB改键设置.所有Fn改键信息.find((x) => x.profile === d.KB改键设置.当前Fn按键层), key = se.hidCodeMapHtmlCode(c.original, c.index ? c.index : undefined);
      if (!list || !key) continue;
      const at = list.configs.findIndex((x) => x.original === c.original && (x.index || 0) === (c.index || 0));
      if (at < 0) list.configs.push(clone(c)); else list.configs[at] = clone(c);
      d.按键修改动作 = { type: "fn键", keys: [key] };
      await waitIdle();
    }
  }

  /* ------------------------------------------------ public actions */
  let working = false;
  let lastWrite = 0;
  async function exclusive(task) {
    if (working) fail("busy");
    working = true; settled = ""; api.revision++; // a write changes what the keyboard has only one of: it no longer tells about the place left before
    try { return await task(); } finally { working = false; lastWrite = Date.now(); api.revision++; }
  }
  const find = (id) => load().profiles.find((p) => p.id === id) || fail("missing");
  const slotKey = (d) => `${d.deviceType.id}:${d.KB改键设置.当前按键层}`;
  // comparable form of a saved setup: key order, the order of the lists and the empty placeholder entries the vendor keeps do not matter
  const canon = (v) => JSON.stringify(v, (k, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((q) => [q, x[q]])) : x));
  const same = (p, extra = true) => canon([p.deviceId, (p.layers || []).map((l) => [l.sonProfile, [...(l.configs || [])].map(canon).sort()]), [...(p.modes || [])].filter((m) => m && m.original).map(canon).sort(), p.fn, p.light, p.reportRate, ...(extra && p.extra ? [p.extra] : [])]);
  /* ---- factory reset: the saved profiles are not touched ----
   * A reset empties the keyboard, and the automatic save must not take that for the user's edit. The keyboard places are detached from their saved
   * profiles ("held") until a profile is selected or saved again. A reset made while the app was closed is recognised by its result: every
   * customised key and switch of the profile is gone at once. That is only looked at in the first comparison after the app starts or the keyboard
   * comes back; later the user may really have cleared everything by hand, and a reset is announced (onReset). */
  const trusted = new Set(); // keyboard places already compared
  const KNOB_FN = "切换键盘档案"; // the app's own function on the knob click does not count as a customisation; neither do the empty places ("forbidden") the keyboard always lists
  const custom = (p) => (p.layers || []).reduce((n, l) => n + (l.configs || []).filter((c) => c && c.original && c.type !== "forbidden" && c.key !== KNOB_FN).length, 0)
    + (p.modes || []).filter((m) => m && m.original && ((m.option && m.option !== "normal") || m.fire || (m.travel && m.travel !== 2))).length;
  const wiped = (key, saved, now) => !trusted.has(key) && custom(saved) >= 2 && custom(now) === 0 && !(saved.modes?.length && !now.modes?.length);
  function hold(keys) {
    const lib = load(); lib.held = lib.held || {};
    for (const k of keys) { delete lib.active[k]; lib.held[k] = true; }
    if (keys.length) store();
  }
  const attach = (key, id) => { trusted.add(key); const lib = load(); lib.active[key] = id; if (lib.held) delete lib.held[key]; };
  // everything in `now` is already in the saved profile p (a keyboard place that was not active is read without its lighting and `extra`)
  const covers = (p, now) => same({ ...now, light: now.light ? now.light : p.light }, false) === same(p, false) && (!now.extra || canon(p.extra ?? null) === canon(now.extra));
  function add(name, content) {
    const now = new Date().toISOString();
    const p = { ...content, id: newId(), name: uniqueName(name), shortcut: "", createdAt: now, updatedAt: now };
    load().profiles.push(p); return p;
  }
  async function doApply(p, backupName) {
    const d = await waitIdle(), key = slotKey(d);
    if (String(d.deviceType.id) !== p.deviceId) fail("model");
    const lib = load();
    // whatever is in the slot now goes back to its own saved profile (or, if it belongs to none, to a backup entry) before it is replaced
    const now = capture(d), cur = lib.profiles.find((x) => x.id === lib.active[key]);
    const keep = same;
    const reset = cur ? wiped(key, cur, now) : !!lib.held?.[key] && custom(now) === 0; // an emptied keyboard has nothing to keep
    if (!reset && p.id !== lib.active[key] && !(cur && keep(cur) === keep(now))) { if (cur && cur.deviceId === now.deviceId) Object.assign(cur, now, { updatedAt: new Date().toISOString() }); else if (!lib.profiles.some((x) => covers(x, now))) add(backupName || "Backup", now); store(); }
    await writeProfile(p);
    attach(key, p.id); store(); return p;
  }
  const api = {
    revision: 0,
    get working() { return working; },
    list() { try { return load().profiles; } catch { return []; } },
    error() { try { load(); return ""; } catch (e) { return e.code || "storage"; } },
    activeId() { const d = device(); try { return d ? load().active[slotKey(d)] || "" : ""; } catch { return ""; } },
    deviceId() { const d = device(); return d ? String(d.deviceType.id) : ""; },
    saveNew(name) {
      return exclusive(async () => {
        const d = await waitIdle(); const p = add(name, capture(d));
        attach(slotKey(d), p.id); store(); return p;
      });
    },
    overwrite(id) {
      return exclusive(async () => {
        const p = find(id), d = await waitIdle(), content = capture(d);
        if (content.deviceId !== p.deviceId) fail("model");
        Object.assign(p, content, { updatedAt: new Date().toISOString() });
        attach(slotKey(d), p.id); store(); return p;
      });
    },
    // copy of a saved profile under a new name; stays in the library only (selecting it writes it to the keyboard)
    clone(id, name) {
      const src = find(id), { id: _i, name: _n, shortcut: _s, createdAt: _c, updatedAt: _u, ...content } = src;
      const p = add(name || src.name, JSON.parse(JSON.stringify(content))); store(); return p;
    },
    // "Configurações dos switches magnéticos" back to the factory values for every key (2.00 mm travel, no rapid trigger, default dead zone);
    // keys that carry an advanced action keep it, that belongs to the advanced tab
    resetSwitches() {
      return exclusive(async () => {
        const d = await waitIdle(), c = capture(d);
        const modes = c.modes.map((m) => (!m || !m.original || ADVANCED.includes(m.option) ? m : { ...m, travel: 2, liftTravel: 2, deadZoneTravel: 0.3, topDeadZoneTravel: 0, fire: false, firePressTravel: 0, fireLiftTravel: 0 }));
        await writeProfile({ ...c, modes }); return modes.length;
      });
    },
    // which saved profile sits in each keyboard place: { "<model>:<place>": id }
    occupants() { try { return { ...load().active }; } catch { return {}; } },
    tag(id, key) { find(id).slotKey = key; store(); }, // marks the saved copy that belongs to a keyboard profile
    // Knob click function "Switch keyboard profile": gives it to profiles saved before it existed. The click's old function moves to
    // p.knobOne (the app runs it on one click); what cannot be reproduced by the app (key combos, macros...) is left untouched.
    // `code`: the click key; `fn`: the new function; `actionOf(oldFunction | "")`: the action name or undefined. Returns how many were changed.
    // sets the 1-click action of every saved profile of a model (the knob settings are one for all profiles)
    setKnobOne(deviceId, action) {
      const lib = load(); let n = 0;
      for (const p of lib.profiles) if (p.deviceId === String(deviceId) && p.knobOne !== action) { p.knobOne = action; n++; }
      if (n) store();
      return n;
    },
    migrateKnob(deviceId, code, fn, actionOf) {
      const lib = load(); let n = 0;
      for (const p of lib.profiles) {
        if (p.deviceId !== String(deviceId)) continue;
        const base = p.layers.find((l) => l.sonProfile === 0); if (!base) continue;
        const own = base.configs.find((c) => c && c.original === code && (c.index || 0) === 0);
        if (own && own.key === fn) continue; // already has it
        if (own && own.type !== "ConfigFunction") continue; // a key, combo or macro on the click: left as it is
        const action = actionOf(own ? own.key : "");
        if (!action) continue;
        for (const l of p.layers) {
          const e = l.configs.find((c) => c && c.original === code && (c.index || 0) === 0 && c.type === "ConfigFunction");
          if (e) e.key = fn;
        }
        if (!own) base.configs.push({ type: "ConfigFunction", original: code, index: 0, key: fn });
        p.knobOne = action; n++;
      }
      if (n) store();
      return n;
    },
    rename(id, name) { const p = find(id); p.name = uniqueName(name || p.name, id); store(); return p.name; },
    setShortcut(id, shortcut) { find(id).shortcut = shortcut || ""; store(); },
    remove(id) {
      const lib = load(); lib.profiles = lib.profiles.filter((p) => p.id !== id);
      for (const [k, v] of Object.entries(lib.active)) if (v === id) delete lib.active[k];
      store();
    },
    // called right before the keyboard is reset (sidebar button, or the reset keys of the keyboard itself)
    onReset() {
      try {
        const d = device(); if (!d) return;
        const lib = load(), key = slotKey(d), p = lib.profiles.find((x) => x.id === lib.active[key]);
        if (p && autoOn()) { // the last change may not have been saved yet
          let now = pend && pend.key === key ? pend.now : null;
          if (idle(d) && Date.now() - lastWrite > 6000) { try { now = capture(d); } catch {} }
          if (now && !wiped(key, p, now) && same(now) !== same(p)) Object.assign(p, now, { updatedAt: new Date().toISOString() });
        }
        pend = null; seen = ""; settled = ""; lastWrite = Date.now(); trusted.clear();
        hold(Object.keys(lib.active).filter((k) => k.startsWith(d.deviceType.id + ":")));
      } catch (e) { console.warn("sx reset", e); }
    },
    // the keyboard has been read completely: only then may a profile be selected or saved
    get ready() { const d = device(); return !!d && !reading(d) && lightRead(d); },
    // saves a change made a moment ago without waiting for the automatic save (called before another profile is selected and when the app closes)
    flush() {
      try {
        if (working || !autoOn()) return false;
        const d = device(); if (!d || !idle(d) || !lightRead(d) || slotKey(d) !== lastKey || Date.now() - lastWrite < 3000) return false;
        const lib = load(), p = lib.profiles.find((x) => x.id === lib.active[lastKey]); if (!p || p.deviceId !== String(d.deviceType.id)) return false;
        const now = capture(d); if (same(now) === same(p) || wiped(lastKey, p, now)) return false;
        Object.assign(p, now, { updatedAt: new Date().toISOString() }); store(); trusted.add(lastKey); seen = ""; pend = null; return true;
      } catch (e) { console.warn("sx flush", e); return false; }
    },
    apply(id, backupName) { return exclusive(() => doApply(find(id), backupName)); },
    // a new profile starts from the factory state: no remapped keys, no advanced key modes, nothing on the Fn layer (lighting and the
    // report rate are left as they are); it is written to the keyboard at once, the setup that was there is saved back to its own profile
    createBlank(name, backupName) {
      return exclusive(async () => {
        const d = await waitIdle(), c = capture(d);
        const p = add(name, { deviceId: c.deviceId, deviceName: c.deviceName, layers: c.layers.map((l) => ({ sonProfile: l.sonProfile, configs: [] })), modes: [], fn: {}, light: null, reportRate: c.reportRate });
        store(); return p; // library only: nothing is written to the keyboard until the profile is selected
      });
    },

    /* ---------------- export / import */
    async buildExport(slotName) {
      const d = device(), { g, pt } = S();
      let keyboard = null, firmware = [];
      if (d) {
        try {
          const dd = await waitIdle(5000); keyboard = capture(dd); keyboard.slot = dd.KB改键设置.当前按键层;
          // every profile stored in the keyboard, not only the active one
          const cache = JSON.parse(lsGet(pt + "_" + String(dd.deviceType.id)) || "null");
          const slots = [...new Set((cache?.configs || []).map((c) => c.profile))].sort((a, b) => a - b);
          for (const sl of slots) {
            // the vendor cache only keeps the advanced key modes of profiles that were read from the keyboard; an inactive profile without them would be exported incomplete, so it is left out
            if (sl !== keyboard.slot && !(cache.磁轴 || []).some((m) => m.profile === sl && m.modes?.length)) continue;
            try { const c = sl === keyboard.slot ? clone(keyboard) : capture(dd, sl); c.slot = sl; c.name = (slotName && slotName(sl)) || "Perfil " + (sl + 1); firmware.push(c); } catch {}
          }
        } catch {}
      }
      return {
        format: "attackshark-sx-backup", version: 1, exportedAt: new Date().toISOString(),
        keyboard, firmware, profiles: load().profiles,
        settings: Object.fromEntries(SETTINGS.map((k) => [k, lsGet(k)]).filter(([, v]) => v !== null)), storage: allSettings(),
        macros: clone(g?.宏列表 || []),
      };
    },
    mergeImport(backup, keyboardName) {
      if (backup?.format !== "attackshark-sx-backup" || backup.version !== 1 || !Array.isArray(backup.profiles)) fail("format");
      const lib = load(), result = { profiles: 0, macros: 0, skipped: 0 };
      const signature = (x) => same(x, false); // without `extra`: a backup made before it existed still matches
      const known = new Map(lib.profiles.map((x) => [signature(x), x.id]));
      const incoming = [...backup.profiles]; let applyId = "";
      if (backup.keyboard) incoming.push({ ...backup.keyboard, id: "keyboard", name: keyboardName || "Importado" });
      for (const f of Array.isArray(backup.firmware) ? backup.firmware : []) if (f && f.slot !== backup.keyboard?.slot) incoming.push({ ...f, id: "fw" + f.slot, name: f.name || "Perfil " + (Number(f.slot) + 1) });
      for (const raw of incoming) {
        if (!valid(raw)) { result.skipped++; continue; }
        if (known.has(signature(raw))) { if (raw.id === "keyboard") applyId = known.get(signature(raw)); continue; } // already in the library
        const twin = lib.profiles.find((x) => covers(x, raw)); if (twin) { if (raw.id === "keyboard") applyId = twin.id; continue; }
        const { id, name, shortcut, slot, ...content } = clone(raw);
        const p = add(name, content);
        if (typeof shortcut === "string" && !lib.profiles.some((o) => o !== p && o.shortcut === shortcut)) p.shortcut = shortcut;
        known.set(signature(p), p.id); result.profiles++; if (raw.id === "keyboard" || (!applyId && incoming.length === 1)) applyId = p.id;
      }
      result.applyId = applyId; store();
      for (const k of SETTINGS) if (typeof backup.settings?.[k] === "string") lsSet(k, backup.settings[k]);
      if (backup.storage && typeof backup.storage === "object") { let n = 0; for (const [k, v] of Object.entries(backup.storage)) { if (n++ > 200) break; if (typeof v === "string" && v.length < 2e6 && !isCache(k) && !(k in Object.prototype)) lsSet(k, v); } }
      const { g, Te } = S();
      if (g && Array.isArray(backup.macros)) {
        const list = g.宏列表 || [], ids = new Set(list.map((m) => String(m.id)));
        const extra = backup.macros.filter((m) => m && m.id !== undefined && typeof m.name === "string" && Array.isArray(m.event) && !ids.has(String(m.id)));
        if (extra.length) { g.宏列表 = [...list, ...clone(extra)]; Te.setLocalStorage(Te.WebLoaclKey.ALL_MACROS, g.宏列表); result.macros = extra.length; }
      }
      return result;
    },
    async exportToFile(title, slotName) {
      const { dialog, getCurrentWindow, app } = req("@electron/remote");
      const day = new Date().toISOString().slice(0, 10);
      const r = await dialog.showSaveDialog(getCurrentWindow(), { title, defaultPath: req("path").join(app.getPath("documents"), `attackshark-backup-${day}.json`), filters: [{ name: "Backup (.json)", extensions: ["json"] }] });
      if (r.canceled || !r.filePath) return null;
      req("fs").writeFileSync(r.filePath, JSON.stringify(await this.buildExport(slotName), null, 1));
      return r.filePath;
    },
    async importFromFile(title, keyboardName, backupName) {
      const { dialog, getCurrentWindow } = req("@electron/remote");
      const r = await dialog.showOpenDialog(getCurrentWindow(), { title, properties: ["openFile"], filters: [{ name: "Backup (.json)", extensions: ["json"] }] });
      if (r.canceled || !r.filePaths?.[0]) return null;
      const fs = req("fs");
      if (fs.statSync(r.filePaths[0]).size > 20 * 1024 * 1024) fail("format");
      let backup; try { backup = JSON.parse(fs.readFileSync(r.filePaths[0], "utf8")); } catch { fail("format"); }
      const result = this.mergeImport(backup, keyboardName);
      // the imported setup is written to the keyboard (the one that was exported, or the only profile in the file)
      if (result.applyId && device()) { try { const p = await this.apply(result.applyId, backupName); result.applied = p.name; } catch (e) { result.applyError = e.code || "write"; } }
      // imported settings (theme, language, lighting effects...) are read by the app at start-up: reload so they take effect right away
      if (backup.storage && typeof backup.storage === "object") { result.reload = true; setTimeout(() => { try { location.reload(); } catch {} }, 3500); }
      return result;
    },
  };
  /* ------------------------------------------------ automatic save
   * Whatever is changed on the keyboard while a saved profile is selected is copied into that profile in the background (nothing is written to the
   * keyboard). A change has to stay the same for two checks in a row and no profile may have been written or switched a moment ago, so a
   * setup that is still being read or written is never taken for the user's edit. */
  let resting = 0, fnTries = 0, seen = "", lastKey = "", pend = null, settled = ""; // pend: a change seen once but not yet saved; settled: the place whose own setup is known to be the one in the keyboard
  /* The place was changed with the keyboard's own keys: the setup of the place just left, as it was at that moment. Its keys and switches are in the
   * vendor cache; the rest is still in the keyboard, because nothing of the new place's profile has been applied yet. */
  function leftNow(d, saved) {
    const [model, place] = lastKey.split(":");
    if (settled !== lastKey || model !== String(d.deviceType.id) || saved.deviceId !== model) return null;
    try {
      const now = capture(d, Number(place), true);
      if (saved.modes?.length && !now.modes?.length) return null;
      return custom(saved) >= 2 && custom(now) === 0 ? null : now; // everything gone at once is a reset, not an edit
    } catch { return null; }
  }
  const autoOn = () => { try { return JSON.parse(lsGet("sx-profile-settings") || "{}").autosave !== false; } catch { return true; } };
  setInterval(() => {
    try {
      if (working || !autoOn()) return;
      const d = device(); if (!d) { trusted.clear(); settled = ""; return; }
      if (reading(d)) settled = "";
      if (!idle(d) || !lightRead(d)) return;
      const key = slotKey(d);
      if (key !== lastKey) { // another keyboard profile became active (or the app has just started): its own lighting comes with it
        // a change made just before switching is kept for the profile it was made on
        const lib0 = load();
        const q = lastKey && lib0.profiles.find((x) => x.id === lib0.active[lastKey]);
        if (q) {
          const last = leftNow(d, q) || (pend && pend.key === lastKey ? pend.now : null);
          if (last && !wiped(lastKey, q, last) && same(last) !== same(q)) { Object.assign(q, last, { updatedAt: new Date().toISOString() }); store(); }
        }
        pend = null; settled = ""; lastKey = key; seen = ""; lastWrite = Date.now();
        const o = lib0.profiles.find((x) => x.id === lib0.active[key]);
        if (o?.light && canon(lightNow(d)) !== canon(o.light)) applyLight(d, o.light);
        if (o?.extra && canon(extraNow(d)) !== canon(o.extra)) applyExtra(d, o.extra);
        if (o?.reportRate && d.其他设置 && d.其他设置.reportRate !== o.reportRate) d.其他设置.reportRate = o.reportRate;
        const diff = o ? fnDiff(d, o) : [];
        if (diff.length) exclusive(() => applyFn(d, o, diff)).then(() => { fnTries = 0; }, (e) => { console.warn("sx fn", e); if (++fnTries < 3) lastKey = ""; }); // tried again at the next check
        return;
      }
      if (Date.now() - lastWrite >= 3000) settled = key;
      if (Date.now() - lastWrite < 6000) { seen = ""; return; }
      if (document.hidden && !seen && ++resting % 5) return; // in the tray: the full comparison every 10 s is enough
      const lib = load(), p = lib.profiles.find((x) => x.id === lib.active[key]);
      if (!p || p.deviceId !== String(d.deviceType.id)) { seen = ""; return; }
      let now; try { now = capture(d); } catch { seen = ""; return; }
      const sig = same(now);
      if (sig === same(p)) { trusted.add(key); seen = ""; pend = null; return; }
      if (wiped(key, p, now)) { hold([key]); seen = ""; pend = null; try { api.onHeld?.(p.name); } catch {} return; }
      trusted.add(key);
      if (sig !== seen) { seen = sig; pend = { key, now }; return; }
      Object.assign(p, now, { updatedAt: new Date().toISOString() }); store(); seen = ""; pend = null;
    } catch {}
  }, 2000);
  // closing the app ("exit" from the tray or the window) ends the page at once: save first. Reloads and a normal close send "beforeunload".
  try { req("electron").ipcRenderer.prependListener("exit", () => api.flush()); } catch {}
  window.addEventListener("beforeunload", () => api.flush());
  window.__sxLib = api;
})();
