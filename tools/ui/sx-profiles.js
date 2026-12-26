/* Sanitized build: profiles. Switching the keyboard's onboard profiles and the profiles saved on
 * the computer (sx-library.js) from the tray menu or global hotkeys, an on-screen notice, and the
 * "Profiles and shortcuts" window (keyboard page, "More" page or tray). The app must be open or in
 * the tray. */
(() => {
  "use strict";
  const doc = document;
  const S = () => window.__sx || {};
  const L = () => window.__sxLib;
  const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  const lang = () => lsGet("currentLanguage") || "en";
  const T = () => ({
    pt: { profile: "Perfil", active: "Perfil ativo", menu: "Perfis internos do teclado", savedMenu: "Meus perfis", next: "Próximo perfil interno", config: "Configurar perfis e atalhos…", row: "Perfis e atalhos", open: "Configurar", button: "Meus perfis",
      title: "Perfis e atalhos", mine: "Meus perfis (salvos no computador)",
      mineHint: "Guarde quantos perfis quiser: teclas, camada Fn, switches magnéticos, taxa de resposta e efeito de luz. Aplicar grava o perfil no {slot} do teclado. Na primeira vez, o conteúdo anterior é guardado como “Backup”.",
      empty: "Nenhum perfil salvo ainda.", add: "+ Salvar configuração atual como novo perfil", newName: "Meu perfil", apply: "Aplicar", saveHere: "Salvar", saveTip: "Substitui este perfil pela configuração atual do teclado", del: "Excluir", sure: "Confirmar?", inUse: "Em uso",
      other: "Salvo em outro modelo de teclado", applying: "Gravando no teclado… aguarde.", saving: "Lendo a configuração…", applied: "Perfil aplicado", saved: "Perfil salvo", removed: "Perfil excluído", backupName: "Backup do {slot}",
      onboard: "Perfis internos do teclado", shortcuts: "Atalhos e aviso na tela", overlay: "Mostrar aviso na tela ao trocar de perfil", seconds: "Duração (segundos)", position: "Posição do aviso", hotkeys: "Ativar atalhos de teclado",
      name: "Nome", shortcut: "Atalho", press: "Pressione as teclas…", none: "Sem atalho", test: "Testar aviso", close: "Fechar", hint: "Os atalhos funcionam com o app aberto ou na bandeja. Clique no campo e pressione a combinação (Ctrl ou Alt + tecla). Backspace limpa.",
      busyKey: "Atalho em uso por outro programa", needMod: "Use Ctrl, Alt ou Win junto da tecla", dupKey: "Esse atalho já está em outro perfil",
      backup: "Backup", backupHint: "Exporta os perfis salvos, a configuração atual do teclado, as macros e as preferências para um arquivo. Importar adiciona o conteúdo sem apagar o que já existe.", export: "Exportar…", import: "Importar…", exported: "Arquivo salvo: ", imported: "Importado: {p} perfil(is) e {m} macro(s). Tema e idioma valem na próxima abertura.", importedName: "Teclado (importado)", importApplied: "Aplicado ao teclado: {n}.", importNotApplied: "Não foi possível gravar no teclado; o perfil ficou na lista.",
      errors: { device: "Conecte o teclado e tente de novo.", busy: "O teclado está ocupado. Tente de novo em instantes.", notread: "A configuração do teclado ainda não foi lida. Aguarde o carregamento.", save: "Não foi possível preparar a gravação (serviço do app indisponível).", write: "O app não conseguiu gravar o perfil.", model: "Este perfil é de outro modelo de teclado.", missing: "Perfil não encontrado.", storage: "Não foi possível ler o arquivo de perfis. Nada foi alterado.", format: "Arquivo de backup inválido.", other: "Algo deu errado." },
      pos: { "bottom-center": "Embaixo, ao centro", "bottom-right": "Embaixo, à direita", "bottom-left": "Embaixo, à esquerda", "top-center": "Em cima, ao centro", "top-right": "Em cima, à direita", "top-left": "Em cima, à esquerda" } },
    en: { profile: "Profile", active: "Active profile", menu: "Onboard keyboard profiles", savedMenu: "My profiles", next: "Next onboard profile", config: "Profiles and shortcuts…", row: "Profiles and shortcuts", open: "Configure", button: "My profiles",
      title: "Profiles and shortcuts", mine: "My profiles (saved on this computer)",
      mineHint: "Keep as many profiles as you like: keys, Fn layer, magnetic switches, report rate and light effect. Apply writes the profile into the keyboard's {slot}. The first time, the previous content is kept as “Backup”.",
      empty: "No saved profiles yet.", add: "+ Save current setup as a new profile", newName: "My profile", apply: "Apply", saveHere: "Save", saveTip: "Replace this profile with the keyboard's current setup", del: "Delete", sure: "Confirm?", inUse: "In use",
      other: "Saved on another keyboard model", applying: "Writing to the keyboard… please wait.", saving: "Reading the setup…", applied: "Profile applied", saved: "Profile saved", removed: "Profile deleted", backupName: "Backup of {slot}",
      onboard: "Onboard keyboard profiles", shortcuts: "Shortcuts and on-screen notice", overlay: "Show an on-screen notice when the profile changes", seconds: "Duration (seconds)", position: "Notice position", hotkeys: "Enable keyboard shortcuts",
      name: "Name", shortcut: "Shortcut", press: "Press the keys…", none: "No shortcut", test: "Test notice", close: "Close", hint: "Shortcuts work while the app is open or in the tray. Click a field and press the combination (Ctrl or Alt + key). Backspace clears it.",
      busyKey: "Shortcut already used by another program", needMod: "Hold Ctrl, Alt or Win with the key", dupKey: "That shortcut is already used by another profile",
      backup: "Backup", backupHint: "Exports saved profiles, the keyboard's current setup, macros and preferences to a file. Importing adds the content without removing anything.", export: "Export…", import: "Import…", exported: "File saved: ", imported: "Imported {p} profile(s) and {m} macro(s). Theme and language apply on the next start.", importedName: "Keyboard (imported)", importApplied: "Applied to the keyboard: {n}.", importNotApplied: "Could not write to the keyboard; the profile stays in the list.",
      errors: { device: "Connect the keyboard and try again.", busy: "The keyboard is busy. Try again in a moment.", notread: "The keyboard setup has not been read yet. Wait for it to load.", save: "Could not prepare the write (app service unavailable).", write: "The app could not write the profile.", model: "This profile belongs to another keyboard model.", missing: "Profile not found.", storage: "The profiles file could not be read. Nothing was changed.", format: "Invalid backup file.", other: "Something went wrong." },
      pos: { "bottom-center": "Bottom center", "bottom-right": "Bottom right", "bottom-left": "Bottom left", "top-center": "Top center", "top-right": "Top right", "top-left": "Top left" } },
  }[lang() === "pt" ? "pt" : "en"]);
  const message = (e) => T().errors[e?.code] || T().errors.other;

  const DEFAULTS = { overlay: true, seconds: 3, position: "bottom-center", hotkeys: true, autosave: true, next: "Control+Alt+PageDown", keys: ["Control+Alt+1", "Control+Alt+2", "Control+Alt+3", "Control+Alt+4"], names: {}, knobDbl: "next", knobOne: {}, gamesOn: true, games: [], gameDefault: "prev" };
  function cfg() {
    let c = {}; try { c = JSON.parse(lsGet("sx-profile-settings") || "{}"); } catch {}
    return { ...DEFAULTS, ...c, keys: Array.isArray(c.keys) ? c.keys : [...DEFAULTS.keys], names: c.names || {}, knobOne: c.knobOne || {}, games: Array.isArray(c.games) ? c.games : [] };
  }
  const save = (c) => { lsSet("sx-profile-settings", JSON.stringify(c)); lastSent = ""; };

  function device() {
    const g = S().g; if (!g) return null;
    let d; try { d = g.getCurrentDevice(); } catch { return null; }
    if (!d || d.deviceType?.type !== "keyboard" || !d.deviceType.layer || d.isOnline === false) return null;
    return { g, id: String(d.deviceType.id), count: d.deviceType.layer, current: g.板载 };
  }
  const nameOf = (c, id, i) => (c.names[id] && c.names[id][i]) || `${T().profile} ${i + 1}`;
  // the saved profile that sits in a keyboard place, and the name shown for the place: that profile's, or the place's own nickname when it has none
  const occupant = (id, i) => { const p = (L()?.occupants() || {})[id + ":" + i]; return p ? (L()?.list() || []).find((x) => x.id === p) : undefined; };
  const shownName = (c, id, i) => occupant(id, i)?.name || nameOf(c, id, i);
  const mine = (id) => (L() ? L().list().filter((p) => p.deviceId === id) : []);

  function notify(c, title, subtitle, icon = "profile") {
    window.require("electron").ipcRenderer.send("sx-osd", {
      title, subtitle, icon, duration: c.seconds * 1000, position: c.position,
      theme: doc.documentElement.getAttribute("data-sx-theme") || "dark",
    });
  }
  async function applySaved(id, replacedName) {
    const d = device(); if (!d || !L()) throw Object.assign(new Error("device"), { code: "device" });
    const c = cfg();
    const p = await L().apply(id, replacedName || T().backupName.replace("{slot}", nameOf(c, d.id, d.current)));
    lastSent = "";
    if (p.knobOne) { // the saved profile carries its own 1-click function: it becomes the one of the keyboard profile it was written to
      const n = device(), k = cfg(); if (n) { k.knobOne[n.id] = k.knobOne[n.id] || {}; k.knobOne[n.id][n.current] = p.knobOne; save(k); }
    }
    if (c.overlay) notify(c, p.name, T().applied);
    return p;
  }
  // moves the keyboard to another of its own profiles and waits until it has been switched and read
  async function goTo(i) {
    const d = device(); if (!d) throw Object.assign(new Error("device"), { code: "device" });
    if (d.current === i) return;
    switchTo(i);
    for (const end = Date.now() + 15000; ; await new Promise((r) => setTimeout(r, 200))) {
      const n = device(); if (n && n.current === i) break;
      if (Date.now() > end) throw Object.assign(new Error("busy"), { code: "busy" });
    }
    await new Promise((r) => setTimeout(r, 1500));
  }
  function switchTo(target) {
    if (typeof target === "string" && target.startsWith("saved:")) {
      applySaved(target.slice(6)).catch((e) => { lastSent = ""; console.warn("sx profile", e); if (e?.code !== "busy") notify(cfg(), message(e), T().savedMenu, "info"); });
      return;
    }
    const d = device(); if (!d || L()?.working || (L() && !L().ready)) return;
    const next = target === "next" ? (d.current + 1) % d.count : Number(target);
    if (Number.isInteger(next) && next >= 0 && next < d.count && next !== d.current) { L()?.flush(); d.g.板载 = next; } // the app writes it to the keyboard
  }

  /* Function "Switch keyboard profile" (vendor function list, e.g. on the knob click). The keyboard reports each press and the vendor
   * code calls window.__sxProfileKey, so the app decides what the presses mean:
   *   - one press: the action chosen for the ACTIVE profile (default: show the profile in the on-screen notice);
   *   - two quick presses: one action for ALL profiles (default: switch to the next onboard profile).
   * A single press waits a moment to know whether a second one follows. */
  const PRESS_GAP = 400;
  const KNOB_ACTIONS = ["show", "next", "mic", "discord-mic", "discord-audio", "mute", "playpause", "next-track", "prev-track", "stop", "none"];
  const KNOB_KEYS = { mute: "mute", playpause: "playpause", "next-track": "next", "prev-track": "prev", stop: "stop" }; // -> sx-mic.exe key <name>
  const KT = () => ({
    pt: { title: "Botão giratório: função “Trocar perfil do teclado”", hint: "O clique do knob avisa o app, e o app decide pelo número de cliques. O 1 clique e os 2 cliques valem para todos os perfis de uma vez (os do teclado e os salvos no computador). Ao escolher uma função nova, ela passa a valer em todos.",
      dbl: "2 cliques (todos os perfis)", one: "1 clique (todos os perfis)", mixed: "Diferente em cada perfil (mantém o de cada um)", acts: { show: "Mostrar o perfil atual", next: "Trocar para o próximo perfil", mic: "Microfone: mutar / ativar", "discord-mic": "Discord: microfone", "discord-audio": "Discord: áudio", mute: "Volume: mudo", playpause: "Mídia: play / pausa", "next-track": "Mídia: próxima faixa", "prev-track": "Mídia: faixa anterior", stop: "Mídia: parar", none: "Nenhuma ação" } },
    en: { title: "Knob: “Switch keyboard profile” function", hint: "The knob click tells the app and the app decides by the number of clicks. One click and two clicks apply to all profiles at once (the keyboard's and the ones saved on the computer). A new choice is used by all of them.",
      dbl: "2 clicks (all profiles)", one: "1 click (all profiles)", mixed: "Different in each profile (keeps each one's)", acts: { show: "Show the current profile", next: "Switch to the next profile", mic: "Microphone: mute / unmute", "discord-mic": "Discord: microphone", "discord-audio": "Discord: audio", mute: "Volume: mute", playpause: "Media: play / pause", "next-track": "Media: next track", "prev-track": "Media: previous track", stop: "Media: stop", none: "No action" } },
  }[lang() === "pt" ? "pt" : "en"]);
  /* Profiles made before the function existed: it is added to their Click, and what the Click did before (mute, microphone, Discord...)
   * becomes that profile's 1-click action, so nothing has to be set up again. Saved profiles only; the keyboard's own slots get it
   * when the profile is applied or assigned in the function list. */
  const OLD_CLICK = { "麦克风开关": "mic", "Discord麦克风": "discord-mic", "Discord音频": "discord-audio", "静音": "mute", "播放暂停": "playpause", "下一曲": "next-track", "上一曲": "prev-track", "停止": "stop", "": "mute" };
  let knobMigrated = "";
  function migrateKnob(d) {
    if (!L() || knobMigrated === d.id + "|" + L().revision) return; knobMigrated = d.id + "|" + L().revision;
    try {
      const codes = d.g.getCurrentDevice()?.deviceType?.other?.knobKeyCodes || [];
      if (!codes.some((x) => /VolumeMute$/.test(x))) return;
      const n = L().migrateKnob(d.id, 50389504, "切换键盘档案", (old) => OLD_CLICK[old]); // 50389504 = hid code of the Mute (knob click) key
      if (n) console.info("sx knob: migrated", n, "saved profiles");
    } catch (e) { console.warn("sx knob migrate", e); }
  }
  let presses = 0, pressTimer = 0, pressBusy = false;
  window.__sxProfileKey = () => {
    window.__sxProfileKeyAt = Date.now(); // the keyboard also reports a "microphone" key a moment after this press (see __sxMicToggle)
    presses++; clearTimeout(pressTimer);
    pressTimer = setTimeout(() => { const n = presses; presses = 0; knobPress(n >= 2).catch((x) => console.warn("sx profile key", x)); }, PRESS_GAP);
  };
  function pressMediaKey(name) {
    try {
      const path = window.require("path"), { execFile } = window.require("child_process");
      const root = window.require("@electron/remote").app.getAppPath();
      execFile(path.join(root, "sx", "sx-mic.exe"), ["key", name], { windowsHide: true, timeout: 5000 }, () => {});
    } catch (x) { console.warn("sx media key", x); }
  }
  async function knobPress(double) {
    const d = device(); if (!d || pressBusy) return;
    const c = cfg(), action = double ? c.knobDbl : (c.knobOne[d.id] && c.knobOne[d.id][d.current]) || "show";
    if (action === "mic") window.__sxMicToggle?.();
    else if (action === "discord-mic") window.__sxDiscord?.(1);
    else if (action === "discord-audio") window.__sxDiscord?.(2);
    else if (KNOB_KEYS[action]) pressMediaKey(KNOB_KEYS[action]);
    else if (action === "show" || action === "next") await knobProfile(action === "show", d);
  }
  async function knobProfile(onlyShow, d) {
    pressBusy = true;
    try {
      const c = cfg(), t = T();
      const show = (i) => notify(c, shownName(c, d.id, i), `${t.active} · ${i + 1}/${d.count}`);
      if (onlyShow || d.count < 2 || L()?.working) { show(d.current); return; }
      const next = (d.current + 1) % d.count;
      if (seen) seen.current = next; // sync() must not show a second notice for this change
      switchTo(next);
      for (const end = Date.now() + 5000; Date.now() < end; await new Promise((r) => setTimeout(r, 120))) {
        const n = device(); if (n && n.current === next) { show(next); return; }
      }
      const n = device(), now = n ? n.current : d.current; // the keyboard did not switch: say which profile is really active
      if (seen) seen.current = now;
      show(now);
    } finally { pressBusy = false; }
  }
  // settings section of the "Profiles and shortcuts" window
  // the two selects (1 click / 2 clicks), used in the profiles window and in the knob card of the keyboard page
  function knobPickers(c, d, layout) {
    const k = KT();
    const pick = (value, onChange, extra) => {
      const s = el("select"); if (extra) s.append(el("option", { value: "mixed", textContent: extra, selected: value === "mixed" }));
      for (const a of KNOB_ACTIONS) s.append(el("option", { value: a, textContent: k.acts[a], selected: a === value }));
      s.addEventListener("change", () => { if (s.value !== "mixed") onChange(s.value); }); return s;
    };
    const slots = Array.from({ length: d.count }, (_, i) => (c.knobOne[d.id] && c.knobOne[d.id][i]) || "show");
    const all = [...slots, ...mine(d.id).map((p) => p.knobOne || "show")], same = all.every((v) => v === all[0]);
    const row = (label, select) => el("label", { className: layout === "card" ? "sx-kc-row" : "sx-line" }, el("span", { textContent: label }), select);
    return el("div", { className: "sx-knob-rows" },
      row(k.one, pick(same ? all[0] : "mixed", (v) => { c.knobOne[d.id] = Object.fromEntries(slots.map((_, i) => [i, v])); L()?.setKnobOne(d.id, v); save(c); }, same ? "" : k.mixed)),
      row(k.dbl, pick(c.knobDbl, (v) => { c.knobDbl = v; save(c); })));
  }
  window.__sxKnobClick = () => { const d = device(); return d ? knobPickers(cfg(), d, "card") : null; };
  function knobSection(c, d) {
    const k = KT();
    return el("div", {}, el("h4", { textContent: k.title }), el("p", { textContent: k.hint }), knobPickers(c, d, "dialog"));
  }

  /* ------------------------------------------------ profile per game
   * The user ticks the games they want and picks a profile for each. While one of them is running the keyboard uses that profile;
   * when it closes the keyboard goes back to the default profile (by default: the one that was active before the game).
   * Running programs are read by sx\sx-procs.exe (names only), every few seconds, and only while there is a ticked game. */
  const GAME_POLL = 5000, GAME_GRACE = 2; // a game has to be missing for 2 checks in a row (launchers restart processes)
  const GT = () => ({
    pt: { title: "Perfil por jogo", hint: "Marque os jogos que quer usar e escolha o perfil de cada um. Enquanto o jogo estiver aberto, o teclado usa esse perfil. Ao fechar, volta para o perfil padrão.",
      enable: "Trocar de perfil automaticamente ao abrir um jogo", dflt: "Perfil padrão (ao fechar o jogo)", prev: "O que estava ativo antes do jogo", name: "Nome do jogo", exe: "programa.exe",
      open: "Programas abertos agora", pick: "Escolha um programa aberto…", add: "Adicionar", addBlank: "Adicionar outro", remove: "Remover", on: "Ativar este jogo", started: "Jogo aberto: {g}", ended: "Jogo fechado: {g}",
      empty: "Nenhum jogo na lista ainda.", saved: "salvo", refresh: "Atualizar lista", browse: "Escolher o .exe do jogo…", exeFilter: "Programas (.exe)",
      hint2: "Se o jogo não aparecer na lista de programas abertos, escolha o arquivo .exe dele ou digite o nome do programa." },
    en: { title: "Profile per game", hint: "Tick the games you want and choose a profile for each. While the game is running the keyboard uses that profile. When it closes it goes back to the default profile.",
      enable: "Switch profile automatically when a game opens", dflt: "Default profile (when the game closes)", prev: "The one that was active before the game", name: "Game name", exe: "program.exe",
      open: "Programs running now", pick: "Pick a running program…", add: "Add", addBlank: "Add another", remove: "Remove", on: "Use this game", started: "Game opened: {g}", ended: "Game closed: {g}",
      empty: "No games in the list yet.", saved: "saved", refresh: "Refresh list", browse: "Choose the game's .exe…", exeFilter: "Programs (.exe)",
      hint2: "If the game is not in the list of running programs, choose its .exe file or type the program name." },
  }[lang() === "pt" ? "pt" : "en"]);
  function procList(mode) {
    return new Promise((resolve) => {
      try {
        const path = window.require("path"), { execFile } = window.require("child_process");
        const root = window.require("@electron/remote").app.getAppPath();
        execFile(path.join(root, "sx", "sx-procs.exe"), [mode], { windowsHide: true, timeout: 6000, maxBuffer: 1 << 20, encoding: "utf8" },
          (err, out) => resolve(err ? null : String(out).split(/\r?\n/).filter(Boolean)));
      } catch { resolve(null); }
    });
  }
  const isSaved = (t) => typeof t === "string" && t.startsWith("saved:");
  const targetOk = (d, t) => (isSaved(t) ? mine(d.id).some((p) => "saved:" + p.id === t) : Number.isInteger(Number(t)) && Number(t) >= 0 && Number(t) < d.count && t !== "" && t !== null);
  function goTarget(c, d, target, game, kind) {
    if (!targetOk(d, target)) return;
    if (isSaved(target)) {
      if (L()?.activeId() !== target.slice(6)) { switchTo(target); return; } // applying shows its own notice
      const p = mine(d.id).find((x) => "saved:" + x.id === target); // already the active one: nothing to write, only the notice
      if (c.overlay && p) notify(c, p.name, (kind === "start" ? GT().started : GT().ended).replace("{g}", game));
      return;
    }
    const i = Number(target), k = GT();
    if (i !== d.current) { if (seen) seen.current = i; switchTo(i); }
    if (c.overlay) notify(c, shownName(c, d.id, i), (kind === "start" ? k.started : k.ended).replace("{g}", game));
  }
  // Back to what was there before the game. A rule for a keyboard profile only moved the keyboard to another place, so going back only moves it again:
  // writing the old saved profile here would replace the game's own profile. It is written only when a saved profile was written for the game.
  async function goBack(c, d, before, game) {
    if (!before) return;
    if (!before.wrote || !before.id) { goTarget(c, d, before.place, game, "end"); return; }
    await goTo(before.place); goTarget(c, device(), "saved:" + before.id, game, "end");
  }
  // One sx-procs.exe stays open ("watch") and sends the list of running programs every 3 s. Starting a program from the page freezes it
  // for a moment on Windows, so it is started once, and only while a game is ticked.
  let procWatch = null, procBuf = "", procSnap = null, procLines = [];
  function stopProcWatch() { if (procWatch) { try { procWatch.stdin.end(); procWatch.kill(); } catch {} procWatch = null; procSnap = null; procBuf = ""; procLines = []; } }
  function startProcWatch() {
    if (procWatch) return;
    try {
      const path = window.require("path"), { spawn } = window.require("child_process");
      const root = window.require("@electron/remote").app.getAppPath();
      const ch = spawn(path.join(root, "sx", "sx-procs.exe"), ["watch"], { windowsHide: true, stdio: ["pipe", "pipe", "ignore"] });
      procWatch = ch; ch.stdout.setEncoding("utf8");
      ch.stdout.on("data", (s) => {
        procBuf += s; let i;
        while ((i = procBuf.indexOf("\n")) >= 0) {
          const line = procBuf.slice(0, i).replace(/\r$/, ""); procBuf = procBuf.slice(i + 1);
          if (line) procLines.push(line.trim().toLowerCase());
          else { procSnap = new Set(procLines); procLines = []; gameTick().catch((e) => console.warn("sx game", e)); } // an empty line ends one list
        }
      });
      ch.on("exit", () => { if (procWatch === ch) { procWatch = null; procSnap = null; } });
      ch.on("error", () => { if (procWatch === ch) procWatch = null; });
      window.addEventListener("beforeunload", stopProcWatch);
    } catch (e) { console.warn("sx procs", e); procWatch = null; }
  }
  let gameRule = null, gameBefore = null, gameMissing = 0, gameBusy = false;
  async function gameTick() {
    if (gameBusy) return;
    const c = cfg(), d = device();
    const rules = c.gamesOn ? c.games.filter((g) => g && g.on && g.exe) : [];
    if (!d || (!rules.length && !gameRule) || L()?.working || (L() && !L().ready) || pressBusy || !procSnap) return; // (not before the keyboard has been read)
    gameBusy = true;
    try {
      const running = procSnap;
      const rule = rules.find((g) => running.has(String(g.exe).trim().toLowerCase()));
      if (rule) {
        gameMissing = 0;
        if (!gameRule || gameRule.exe !== rule.exe || gameRule.target !== rule.target) {
          if (!gameRule) gameBefore = { place: d.current, id: L()?.activeId() || "", wrote: false }; // what to come back to
          if (isSaved(rule.target)) gameBefore.wrote = true;
          gameRule = rule; goTarget(c, d, rule.target, rule.name || rule.exe, "start");
        }
      } else if (gameRule && ++gameMissing >= GAME_GRACE) {
        const prev = c.gameDefault === "prev" || c.gameDefault === undefined || c.gameDefault === null, before = gameBefore, done = gameRule, name = done.name || done.exe;
        gameRule = null; gameBefore = null; gameMissing = 0;
        if (prev) await goBack(c, d, before, name); else goTarget(c, d, c.gameDefault, name, "end");
      }
    } finally { gameBusy = false; }
  }
  setInterval(() => { // starts or stops the watcher; no program is started while no game is ticked
    const c = cfg(); const need = c.gamesOn && c.games.some((g) => g && g.on && g.exe);
    if (need) startProcWatch(); else if (!gameRule) stopProcWatch();
  }, GAME_POLL);

  // settings section of the "Profiles and shortcuts" window
  function gamesSection(c, d) {
    const k = GT();
    const targets = () => [...Array.from({ length: d.count }, (_, i) => [String(i), shownName(c, d.id, i)]), ...mine(d.id).map((p) => ["saved:" + p.id, `${p.name} (${k.saved})`])];
    const select = (opts, value, onChange) => {
      const s = el("select"); for (const [v, label] of opts) s.append(el("option", { value: v, textContent: label, selected: String(v) === String(value) }));
      s.addEventListener("change", () => onChange(s.value)); return s;
    };
    const enable = el("input", { type: "checkbox", checked: c.gamesOn });
    enable.addEventListener("change", () => { c.gamesOn = enable.checked; save(c); });
    const dflt = select([["prev", k.prev], ...targets()], c.gameDefault ?? "prev", (v) => { c.gameDefault = v; save(c); });
    const list = el("div", { className: "sx-games" });
    const draw = () => {
      list.replaceChildren();
      if (!c.games.length) list.append(el("p", { className: "sx-empty", textContent: k.empty }));
      c.games.forEach((g, i) => {
        const on = el("input", { type: "checkbox", checked: !!g.on, title: k.on });
        on.addEventListener("change", () => { g.on = on.checked; save(c); });
        const name = el("input", { type: "text", maxLength: 40, value: g.name || "", placeholder: k.name });
        name.addEventListener("change", () => { g.name = name.value.trim(); save(c); });
        const exe = el("input", { type: "text", maxLength: 80, value: g.exe || "", placeholder: k.exe, spellcheck: false });
        exe.addEventListener("change", () => { g.exe = exe.value.trim().toLowerCase(); if (g.exe && !/\.exe$/.test(g.exe)) g.exe += ".exe"; exe.value = g.exe; save(c); });
        const target = select(targets(), targetOk(d, g.target) ? g.target : String(d.current), (v) => { g.target = v; save(c); });
        const del = el("button", { type: "button", textContent: "×", title: k.remove, className: "sx-x" });
        del.addEventListener("click", () => { c.games.splice(i, 1); save(c); draw(); });
        list.append(el("div", { className: "sx-grow" }, on, name, exe, target, del));
      });
    };
    const add = (exe, name) => {
      const other = Array.from({ length: d.count }, (_, i) => i).find((i) => i !== d.current);
      c.games.push({ on: true, name: name || "", exe: exe || "", target: String(other === undefined ? d.current : other) }); save(c); draw();
    };
    const open = el("select"); open.append(el("option", { value: "", textContent: k.pick }));
    const fill = async () => {
      const rows = await procList("windows"); open.replaceChildren(el("option", { value: "", textContent: k.pick }));
      for (const line of (rows || []).sort()) { const [exe, ...t] = line.split("|"); open.append(el("option", { value: exe, textContent: `${t.join("|").slice(0, 60)} (${exe})` })); }
    };
    open.addEventListener("change", () => { if (!open.value) return; const o = open.selectedOptions[0].textContent.replace(/ \(.*\)$/, ""); add(open.value, o); open.value = ""; });
    fill();
    const refresh = el("button", { type: "button", textContent: k.refresh }); refresh.addEventListener("click", fill);
    const blank = el("button", { type: "button", textContent: k.addBlank }); blank.addEventListener("click", () => add("", ""));
    // the game is not in the list (not running, or no window): the user points to its .exe
    const browse = el("button", { type: "button", textContent: k.browse });
    browse.addEventListener("click", async () => {
      try {
        const { dialog, getCurrentWindow } = window.require("@electron/remote");
        const r = await dialog.showOpenDialog(getCurrentWindow(), { title: k.browse, properties: ["openFile"], filters: [{ name: k.exeFilter, extensions: ["exe"] }] });
        if (r.canceled || !r.filePaths || !r.filePaths[0]) return;
        const file = window.require("path").basename(r.filePaths[0]);
        add(file.toLowerCase(), file.replace(/\.exe$/i, ""));
      } catch (e) { console.warn("sx game exe", e); }
    });
    draw();
    return el("div", {}, el("h4", { textContent: k.title }), el("p", { textContent: k.hint }),
      el("label", { className: "sx-line" }, enable, el("span", { textContent: k.enable })),
      el("label", { className: "sx-line" }, el("span", { textContent: k.dflt }), dflt),
      list, el("div", { className: "sx-line" }, open, refresh, browse, blank), el("p", { textContent: k.hint2 }));
  }

  /* ------------------------------------------------ tab "Profile per game" inside "Keyboard settings"
   * The vendor draws its tab row itself, so the extra tab is a fixed button placed right after the last one and its panel a fixed
   * layer over the content area (the vendor nodes are not touched; the vendor's own selected tab is only dimmed with a CSS rule while
   * this tab is open). Colours and font come from the vendor's tabs, so it follows the light and dark themes. */
  let gtTab = null, gtPanel = null, gtOpen = false, gtColors = null;
  function gtHide() {
    if (gtTab) gtTab.style.display = "none";
    if (gtPanel) gtPanel.style.display = "none";
    doc.body.removeAttribute("data-sx-gametab"); gtOpen = false;
  }
  function gtSelect(on) {
    gtOpen = on;
    if (on) { const d = device(); if (d && gtPanel) gtPanel.replaceChildren(gamesSection(cfg(), d)); }
    gtTick();
  }
  function gtTick() {
    const w = doc.getElementById("bottom-wrapper-container"), bar = w && w.children[0], content = w && w.children[1], d = device();
    if (!w || !bar || !content || bar.children.length < 2 || !w.getClientRects().length || !d || doc.hidden) { if (gtTab) gtHide(); return; }
    const kids = [...bar.children], last = kids[kids.length - 1], lr = last.getBoundingClientRect(), cr = content.getBoundingClientRect();
    const textOf = (n) => [...n.querySelectorAll("[id='#text']")].find((x) => x.getClientRects().length) || n; // each tab holds hidden copies of its caption with other values
    const cur = [...bar.querySelectorAll("#current")].find((n) => n.getClientRects().length), other = kids.find((k) => !k.contains(cur)) || last; // every tab holds a hidden "current" copy
    if (!cur || !lr.width) { if (gtTab) gtHide(); return; }
    if (!gtTab) {
      gtTab = el("div", { id: "sx-gametab", role: "tab" });
      gtTab.addEventListener("click", () => gtSelect(true));
      gtPanel = el("div", { id: "sx-gamepanel" });
      doc.body.append(gtTab, gtPanel);
      // a click on one of the vendor's own tabs closes this one (the vendor then switches its tab as usual)
      doc.addEventListener("mousedown", (e) => { if (gtOpen && e.target.closest && !e.target.closest("#sx-gametab")) { const b = doc.getElementById("bottom-wrapper-container"); if (b && b.children[0] && b.children[0].contains(e.target)) gtSelect(false); } }, true);
      window.addEventListener("resize", () => setTimeout(gtTick, 120));
    }
    const label = GT().title; if (gtTab.textContent !== label) gtTab.textContent = label;
    const font = getComputedStyle(textOf(last)), box = getComputedStyle(cur);
    // colours are read while this tab is closed: when it is open the CSS rule dims the vendor's selected tab
    if (!gtOpen || !gtColors) gtColors = { bg: box.backgroundColor, fg: getComputedStyle(textOf(cur)).color, dim: getComputedStyle(textOf(other)).color, pad: parseFloat(box.paddingLeft) || 14 };
    const { bg: selBg, fg: selFg, dim, pad: padX } = gtColors;
    doc.documentElement.style.setProperty("--sx-gt-dim", dim);
    Object.assign(gtTab.style, { display: "flex", left: lr.right + "px", top: lr.top + "px", height: lr.height + "px", padding: `0 ${padX}px 5px`, // the vendor's captions sit above their 5px underline
     
      fontFamily: font.fontFamily, fontSize: font.fontSize, fontWeight: font.fontWeight, lineHeight: font.lineHeight,
      color: gtOpen ? selFg : dim, background: gtOpen ? selBg : "transparent", borderRadius: "12px 12px 0 0" });
    if (gtOpen) {
      Object.assign(gtPanel.style, { display: "block", left: cr.left + "px", top: cr.top + "px", width: cr.width + "px", height: cr.height + "px", background: selBg, color: selFg });
      doc.body.setAttribute("data-sx-gametab", "1");
      if (!gtPanel.firstChild) gtPanel.replaceChildren(gamesSection(cfg(), d));
    } else { gtPanel.style.display = "none"; doc.body.removeAttribute("data-sx-gametab"); }
  }
  setInterval(gtTick, 400);

  let lastSent = "", seen = null, paused = false, failed = [];
  function sync() {
    const d = device(); if (!d) return;
    migrateKnob(d);
    const c = cfg(), t = T();
    // notice on any change of the active onboard profile (tray, hotkey, app dropdown or keyboard key)
    if (!seen || seen.id !== d.id) seen = { id: d.id, current: d.current, since: Date.now() };
    else if (seen.current !== d.current) {
      const settled = Date.now() - seen.since > 8000; // ignore the changes made while the device loads
      seen.current = d.current;
      if (settled && c.overlay) notify(c, shownName(c, d.id, d.current), t.active);
    }
    const list = mine(d.id), activeId = L()?.activeId() || "";
    const hotkeys = [];
    if (c.hotkeys && !paused) {
      for (let i = 0; i < d.count; i++) if (c.keys[i]) hotkeys.push({ accelerator: c.keys[i], target: i });
      if (c.next) hotkeys.push({ accelerator: c.next, target: "next" });
      for (const p of list) if (p.shortcut) hotkeys.push({ accelerator: p.shortcut, target: "saved:" + p.id });
    }
    const data = {
      menu: t.menu, next: t.next, config: t.config, savedMenu: t.savedMenu, hotkeys,
      items: Array.from({ length: d.count }, (_, i) => ({ target: i, label: shownName(c, d.id, i), checked: i === d.current, accelerator: c.hotkeys ? c.keys[i] || "" : "" })),
      saved: list.map((p) => ({ target: "saved:" + p.id, label: p.name, checked: p.id === activeId, accelerator: c.hotkeys ? p.shortcut || "" : "" })),
    };
    const text = JSON.stringify(data);
    if (text !== lastSent) { lastSent = text; window.require("electron").ipcRenderer.send("sx-profiles", data); }
  }

  /* ------------------------------------------------ "Profiles and shortcuts" window */
  const KEYMAP = { PageUp: "PageUp", PageDown: "PageDown", Home: "Home", End: "End", Insert: "Insert", Delete: "Delete", Space: "Space", ArrowUp: "Up", ArrowDown: "Down", ArrowLeft: "Left", ArrowRight: "Right", Minus: "-", Equal: "=", Comma: ",", Period: ".", Slash: "/" };
  function accelerator(e) {
    let key = null; const c = e.code;
    if (/^Key[A-Z]$/.test(c)) key = c.slice(3); else if (/^Digit\d$/.test(c)) key = c.slice(5);
    else if (/^Numpad\d$/.test(c)) key = "num" + c.slice(6); else if (/^F\d{1,2}$/.test(c)) key = c; else key = KEYMAP[c] || null;
    if (!key) return null;
    const mods = [e.ctrlKey && "Control", e.altKey && "Alt", e.shiftKey && "Shift", e.metaKey && "Super"].filter(Boolean);
    const fkey = /^F(1[3-9]|2[0-4])$/.test(key);
    if (!fkey && !mods.some((m) => m !== "Shift")) return "";
    return [...mods, key].join("+");
  }
  const pretty = (a) => (a ? a.replace("Control", "Ctrl").replace("Super", "Win").replace(/\+/g, " + ") : "");
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(doc.createElement(tag), props); n.append(...kids); return n; };
  const LIST_TXT = {
    pt: { secActive: "Perfis Ativos", secReserve: "Perfis Reservas", auto: "Salvar automaticamente no perfil selecionado ao configurar o teclado", upd: "Atualizar", updTip: "Atualiza a cópia salva deste perfil com as configurações atuais do teclado (cria a cópia se ainda não existir)", updOther: "Troca o teclado para este perfil e atualiza a cópia dele", restoreOther: "Troca o teclado para este perfil e grava a cópia salva dele", restoreTip: "Gravar um perfil salvo neste lugar do teclado", pickHead: "Substituir qual perfil do teclado por \"{name}\"?", pickNone: "Nenhum perfil salvo ainda", restoreNone: "Ainda não há cópia salva: use Atualizar primeiro", title: "Perfis", onboard: "No teclado", sw: "No software", send: "Enviar ao teclado", help: "O ícone de teclado marca os perfis gravados na memória do próprio teclado (funcionam em qualquer computador). Os demais ficam só no software. Clique no ícone de enviar ao lado de um perfil do software para gravá-lo no teclado: ele substitui o perfil em uso e o perfil que estava lá vai para a fila (a lista do software), sem se perder.", sendTip: "Enviar ao teclado: substitui o perfil em uso ({slot}); o atual vai para a lista" },
    es: { secActive: "Perfiles Activos", secReserve: "Perfiles de Reserva", auto: "Guardar automáticamente los cambios en el perfil seleccionado", upd: "Actualizar", updTip: "Actualiza la copia guardada de este perfil con la configuración actual del teclado (la crea si no existe)", updOther: "Cambia el teclado a este perfil y actualiza su copia", restoreOther: "Cambia el teclado a este perfil y graba su copia guardada", restoreTip: "Grabar un perfil guardado en este lugar del teclado", pickHead: "¿Qué perfil del teclado reemplaza \"{name}\"?", pickNone: "Aún no hay perfiles guardados", restoreNone: "Aún no hay copia guardada: usa Actualizar primero", title: "Perfiles", onboard: "En el teclado", sw: "En el software", send: "Enviar al teclado", help: "El icono de teclado marca los perfiles guardados en la memoria del propio teclado. Los demás están solo en el software. Pulsa el icono de enviar junto a un perfil del software para grabarlo en el teclado: sustituye al perfil en uso y el que estaba pasa a la lista.", sendTip: "Enviar al teclado: sustituye al perfil en uso ({slot}); el actual pasa a la lista" },
    cn: { secActive: "活动配置", secReserve: "备用配置", auto: "更改键盘设置时自动保存到所选配置", upd: "更新", updTip: "用键盘当前设置更新此配置的已保存副本（不存在则创建）", updOther: "切换键盘到此配置并更新其副本", restoreOther: "切换键盘到此配置并写入其已保存副本", restoreTip: "将已保存配置写入键盘此位置", pickHead: "\"{name}\" 要替换键盘中的哪个配置？", pickNone: "暂无已保存配置", restoreNone: "还没有已保存副本：请先点击更新", title: "配置", onboard: "键盘内", sw: "软件内", send: "发送到键盘", help: "键盘图标表示保存在键盘自身存储中的配置；其余配置仅保存在软件中。点击软件配置旁的发送图标可写入键盘：它会替换当前使用的配置，原配置进入列表。", sendTip: "发送到键盘：替换当前配置（{slot}），原配置进入列表" },
    en: { secActive: "Active Profiles", secReserve: "Reserve Profiles", auto: "Automatically save changes into the selected profile", upd: "Update", updTip: "Update the saved copy of this profile with the keyboard's current settings (creates the copy if there is none yet)", updOther: "Switches the keyboard to this profile and updates its copy", restoreOther: "Switches the keyboard to this profile and writes its saved copy", restoreTip: "Write a saved profile into this place of the keyboard", pickHead: "Which keyboard profile should \"{name}\" replace?", pickNone: "No saved profiles yet", restoreNone: "No saved copy yet: use Update first", title: "Profiles", onboard: "On the keyboard", sw: "In the software", send: "Send to keyboard", help: "The keyboard icon marks the profiles stored in the keyboard's own memory (they work on any computer). The others live only in the software. Click the send icon beside a software profile to write it to the keyboard: it replaces the profile in use and the one that was there moves to the list (the queue), so nothing is lost.", sendTip: "Send to keyboard: replaces the profile in use ({slot}); the current one moves to the list" },
  };
  const LT = () => LIST_TXT[lang()] || LIST_TXT.en;
  const KB_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/></svg>';
  const SEND_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg>';
  const button = (text, onClick, className = "") => { const b = el("button", { type: "button", textContent: text, className }); b.addEventListener("click", onClick); return b; };
  // destructive buttons ask for a second click
  function confirmButton(text, onConfirm, className = "") {
    let armed = 0;
    const b = button(text, () => {
      if (armed) { clearTimeout(armed); armed = 0; b.textContent = text; b.classList.remove("armed"); onConfirm(); return; }
      b.textContent = T().sure; b.classList.add("armed");
      armed = setTimeout(() => { armed = 0; b.textContent = text; b.classList.remove("armed"); }, 3000);
    }, className);
    return b;
  }

  function openDialog() {
    doc.getElementById("sx-dialog")?.remove();
    let d = device(); if (!d) return;
    const t = T(); let c = cfg();
    // name of the profile that is in a place of the keyboard (the place's own fixed name only when nothing is saved there)
    const activeName = (i) => shownName(c, d.id, i);
    const warn = el("div", { className: "sx-warn" });
    const status = el("div", { className: "sx-status" });
    const say = (text, bad = false) => { status.textContent = text; status.classList.toggle("bad", bad); };
    const close = () => { if (L()?.working) return; paused = false; lastSent = ""; wrap.remove(); };
    const usedElsewhere = (a, own) => [...c.keys.map((k, i) => ["slot" + i, k]), ["next", c.next], ...mine(d.id).map((p) => [p.id, p.shortcut])].some(([id, k]) => id !== own && k === a);
    const shortcut = (own, get, set) => {
      const input = el("input", { type: "text", readOnly: true, className: "sx-key", placeholder: t.none, value: pretty(get()) });
      if (get() && failed.includes(get())) { input.classList.add("bad"); input.title = t.busyKey; }
      input.addEventListener("focus", () => { paused = true; lastSent = ""; input.placeholder = t.press; });
      input.addEventListener("blur", () => { paused = false; lastSent = ""; input.placeholder = t.none; });
      input.addEventListener("keydown", (e) => {
        if (e.key === "Tab") return; e.preventDefault(); e.stopPropagation();
        if (e.key === "Escape") { input.blur(); return; }
        if (e.key === "Backspace") { set(""); input.value = ""; input.blur(); return; }
        const a = accelerator(e);
        if (a === null) return; if (a === "") { warn.textContent = t.needMod; return; }
        if (usedElsewhere(a, own)) { warn.textContent = t.dupKey; return; }
        warn.textContent = ""; set(a); input.value = pretty(a); input.classList.remove("bad"); input.blur();
      });
      return input;
    };

    /* saved profiles */
    const list = el("div", { className: "sx-saved" });
    const controls = () => box.querySelectorAll("button, input, select");
    async function run(text, task, done) {
      say(text); for (const n of controls()) n.disabled = true;
      try { const r = await task(); render(); say(done(r)); }
      catch (e) { console.warn("sx profiles", e); render(); say(message(e), true); }
      finally { for (const n of controls()) n.disabled = !!n.dataset.off; lastSent = ""; }
    }
    function render() {
      d = device() || d; // which keyboard profile is in use may have changed since the window was opened
      list.textContent = "";
      const error = L()?.error();
      if (error) { list.append(el("div", { className: "sx-empty", textContent: message({ code: error }) })); return; }
      const profiles = L()?.list() || [], activeId = L()?.activeId(), lt = LT();
      // a profile that sits in one of the keyboard's places is an active profile; every other one is a reserve
      const act = L()?.occupants() || {}, taken = new Set(Object.values(act)), occ = (i) => profiles.find((p) => p.id === act[d.id + ":" + i]);
      // header with the "?" that explains the icons
      const tip = el("div", { className: "sx-tip", textContent: lt.help }); tip.style.display = "none";
      const help = el("button", { type: "button", className: "sx-help", textContent: "?", title: lt.help });
      help.addEventListener("click", () => { tip.style.display = tip.style.display === "none" ? "" : "none"; });
      list.append(el("div", { className: "sx-listhead" }, el("b", { textContent: lt.title }), help), tip);
      // the profiles inside the keyboard (keyboard icon)
      // the profile in use comes first, the others follow
      list.append(el("div", { className: "sx-sec", textContent: lt.secActive }));
      const order = Array.from({ length: d.count }, (_, k) => k);
      for (const i of order) {
        const icon = el("span", { className: "sx-kbicon", title: lt.onboard }); icon.innerHTML = KB_ICON;
        const row = el("div", { className: "sx-item sx-onboard active" }, icon, el("span", { className: "sx-oname", textContent: (occ(i) || {}).name || nameOf(c, d.id, i) }), el("span", { className: "sx-where", textContent: lt.onboard }));
        // saved copy of this keyboard profile: "Update" keeps it in step with the settings made on the keyboard, the arrow writes it back
        const mine = occ(i), isNow = i === d.current;
        const upd = confirmButton(lt.upd, () => run(t.saving, async () => {
          await goTo(i);
          if (mine) return L().overwrite(mine.id);
          return L().saveNew(nameOf(c, d.id, i));
        }, (r) => `${t.saved}: ${r.name}`));
        upd.title = lt.updTip;
        if (!isNow) upd.title = lt.updOther;
        row.append(upd);
        row.append(el("i", { className: "sx-badge", textContent: t.inUse })); // both keyboard profiles are always the "in use" ones
        list.append(row);
      }
      list.append(el("div", { className: "sx-sec", textContent: lt.secReserve }));
      const reserve = profiles.filter((p) => !taken.has(p.id));
      if (!reserve.length) list.append(el("div", { className: "sx-empty", textContent: t.empty }));
      for (const p of reserve) {
        const here = p.deviceId === d.id;
        const name = el("input", { type: "text", maxLength: 40, value: p.name, className: "sx-name" });
        name.addEventListener("change", () => { try { name.value = L().rename(p.id, name.value); lastSent = ""; } catch (e) { say(message(e), true); } });
        const key = shortcut(p.id, () => p.shortcut || "", (a) => { L().setShortcut(p.id, a); lastSent = ""; });
        const apply = button("", () => {
          // which of the keyboard's profiles does this one replace? the replaced one goes back to the list below
          const old = list.querySelector(".sx-pick"); if (old) { const same = old.dataset.for === p.id; old.remove(); if (same) return; }
          const menu = el("div", { className: "sx-pick" }); menu.dataset.for = p.id;
          menu.append(el("b", { textContent: lt.pickHead.replace("{name}", p.name) }));
          for (let k = 0; k < d.count; k++) {
            const slotName = nameOf(c, d.id, k);
            const b = el("button", { type: "button", textContent: (occ(k) || {}).name || slotName }); // the name of the profile that is there, not the fixed place name
            b.addEventListener("click", () => { menu.remove(); run(t.applying, async () => { await goTo(k); return applySaved(p.id, (occ(k) || {}).name || slotName); }, (r) => `${t.applied}: ${r.name}`); });
            menu.append(b);
          }
          row.after(menu);
        }, "primary sx-send");
        apply.innerHTML = SEND_ICON; apply.title = lt.sendTip.replace("{slot}", activeName(d.current)); apply.setAttribute("aria-label", lt.send);
        const over = confirmButton(t.saveHere, () => run(t.saving, () => L().overwrite(p.id), (r) => `${t.saved}: ${r.name}`));
        over.title = t.saveTip;
        if (!here) for (const n of [apply, over]) { n.disabled = true; n.dataset.off = "1"; n.title = t.other; }
        const del = confirmButton(t.del, () => { try { L().remove(p.id); lastSent = ""; render(); say(`${t.removed}: ${p.name}`); } catch (e) { say(message(e), true); } }, "danger");
        const row = el("div", { className: "sx-item" }, name, key, apply, over, del); // "in use" is only shown on the active profiles above
        list.append(row);
      }
    }
    const add = button(t.add, () => run(t.saving, () => L().saveNew(t.newName), (r) => `${t.saved}: ${r.name}`), "wide");

    /* onboard profiles, shortcuts, notice */
    const rows = el("div", { className: "sx-rows" }, el("b", { textContent: t.name }), el("b", { textContent: t.shortcut }));
    for (let i = 0; i < d.count; i++) {
      const name = el("input", { type: "text", maxLength: 28, value: nameOf(c, d.id, i) });
      name.addEventListener("change", () => { c.names[d.id] = c.names[d.id] || {}; c.names[d.id][i] = name.value.trim(); save(c); name.value = nameOf(c, d.id, i); });
      rows.append(name, shortcut("slot" + i, () => c.keys[i] || "", (a) => { c.keys[i] = a; save(c); }));
    }
    rows.append(el("span", { textContent: t.next }), shortcut("next", () => c.next, (a) => { c.next = a; save(c); }));
    const check = (key, label) => {
      const box = el("input", { type: "checkbox", checked: c[key] });
      box.addEventListener("change", () => { c[key] = box.checked; save(c); });
      return el("label", { className: "sx-line" }, box, el("span", { textContent: label }));
    };
    const seconds = el("input", { type: "number", min: 1, max: 10, step: 1, value: c.seconds });
    seconds.addEventListener("change", () => { c.seconds = Math.min(10, Math.max(1, Number(seconds.value) || 3)); seconds.value = c.seconds; save(c); });
    const position = el("select");
    for (const [value, label] of Object.entries(t.pos)) position.append(el("option", { value, textContent: label, selected: value === c.position }));
    position.addEventListener("change", () => { c.position = position.value; save(c); });
    const test = button(t.test, () => notify(cfg(), shownName(cfg(), d.id, d.g.板载), t.active));

    /* backup */
    const doExport = button(t.export, () => run(t.saving, () => L().exportToFile(t.backup, (i) => nameOf(cfg(), (device() || {}).id, i)), (file) => (file ? t.exported + file : "")));
    const doImport = button(t.import, () => run("", () => L().importFromFile(t.backup, t.importedName, T().backupName.replace("{slot}", nameOf(cfg(), (device() || {}).id, (device() || {}).current))), (r) => {
      if (!r) return "";
      c = cfg(); setTimeout(openDialogKeeping, 0, t.imported.replace("{p}", r.profiles).replace("{m}", r.macros) + (r.applied ? " " + (t.importApplied || "Applied to the keyboard: {n}.").replace("{n}", r.applied) : r.applyError ? " " + (t.importNotApplied || "Could not write to the keyboard; the profile stays in the list.") : ""));
      return "";
    }));

    const box = el("div", { className: "sx-box" },
      el("h3", { textContent: t.title }),
      el("h4", { textContent: t.mine }), el("p", { textContent: t.mineHint.replace("{slot}", activeName(d.current)) }),
      list, add, check("autosave", LT().auto),
      el("h4", { textContent: t.onboard }), el("p", { textContent: t.hint }), rows, warn,
      el("h4", { textContent: t.shortcuts }), check("hotkeys", t.hotkeys), check("overlay", t.overlay),
      el("label", { className: "sx-line" }, el("span", { textContent: t.seconds }), seconds),
      el("label", { className: "sx-line" }, el("span", { textContent: t.position }), position, test),
      knobSection(c, d),
      el("h4", { textContent: t.backup }), el("p", { textContent: t.backupHint }), el("div", { className: "sx-line" }, doExport, doImport),
      el("div", { className: "sx-foot" }, status, button(t.close, close, "primary")));
    const wrap = el("div", { id: "sx-dialog" }, box);
    wrap.addEventListener("mousedown", (e) => { if (e.target === wrap) close(); });
    render();
    doc.body.appendChild(wrap);
    // keep the "in use" marks right when the profile is switched from the keyboard, the tray or the app menu while the window is open
    let shown = d.current + "|" + JSON.stringify(L()?.occupants() || {});
    const timer = setInterval(() => {
      if (!wrap.isConnected) { clearInterval(timer); return; }
      const n = device(); if (!n || L()?.working) return;
      const now = n.current + "|" + JSON.stringify(L()?.occupants() || {});
      if (now !== shown && !wrap.querySelector("input:focus, .sx-pick")) { shown = now; render(); }
    }, 700);
  }
  /* ---- "Restore factory settings" asks first (a single click used to erase the keyboard) ---- */
  const RESET_TXT = {
    pt: { title: "Restaurar configurações de fábrica?", text: "Isto apaga do teclado as teclas personalizadas, a camada Fn, as luzes e o curso dos switches de todos os perfis internos.", keep: "Os perfis salvos no computador não mudam. Depois, escolha um deles em “Meus perfis” para colocá-lo de volta no teclado.", go: "Restaurar", no: "Cancelar", held: "Teclado zerado: perfil salvo mantido" },
    es: { title: "¿Restaurar la configuración de fábrica?", text: "Esto borra del teclado las teclas personalizadas, la capa Fn, las luces y el recorrido de los switches de todos los perfiles internos.", keep: "Los perfiles guardados en el ordenador no cambian. Después, elige uno en “Mis perfiles” para volver a ponerlo en el teclado.", go: "Restaurar", no: "Cancelar", held: "Teclado restablecido: perfil guardado conservado" },
    cn: { title: "恢复出厂设置？", text: "这将清除键盘所有板载配置中的自定义按键、Fn 层、灯光和轴体行程。", keep: "保存在电脑上的配置不会改变。之后可在“我的配置”中选择一个写回键盘。", go: "恢复", no: "取消", held: "键盘已重置：已保留保存的配置" },
    en: { title: "Restore factory settings?", text: "This erases the custom keys, the Fn layer, the lighting and the switch travel of every onboard profile.", keep: "The profiles saved on the computer do not change. Afterwards, pick one in “My profiles” to put it back on the keyboard.", go: "Restore", no: "Cancel", held: "Keyboard was reset: saved profile kept" },
  };
  const RT = () => RESET_TXT[lang()] || RESET_TXT.en;
  window.__sxResetAsk = (go) => {
    if (L()?.working) return;
    doc.getElementById("sx-dialog")?.remove();
    const t = RT(), close = () => { doc.removeEventListener("keydown", onKey, true); wrap.remove(); };
    const onKey = (e) => { if (!wrap.isConnected) doc.removeEventListener("keydown", onKey, true); else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); } };
    const no = button(t.no, close, "primary");
    const box = el("div", { className: "sx-box sx-ask" }, el("h3", { textContent: t.title }), el("div", { className: "sx-ask-text", textContent: t.text }), el("div", { className: "sx-ask-text", textContent: t.keep }),
      el("div", { className: "sx-actions" }, button(t.go, () => { close(); go(); }, "sx-danger"), no));
    const wrap = el("div", { id: "sx-dialog" }, box);
    wrap.addEventListener("mousedown", (e) => { if (e.target === wrap) close(); });
    doc.addEventListener("keydown", onKey, true);
    doc.body.appendChild(wrap); no.focus();
  };
  // a reset made while the app was closed: say that the saved profile was kept
  const heldTimer = setInterval(() => { if (!L()) return; clearInterval(heldTimer); L().onHeld = (name) => notify(cfg(), name, RT().held); }, 500);

  // rebuild the window after an import (names and shortcuts may have changed), keeping the result visible
  function openDialogKeeping(text) {
    openDialog();
    const status = doc.querySelector("#sx-dialog .sx-status"); if (status) status.textContent = text;
  }

  /* ------------------------------------------------ entry points */
  function injectRow() {
    const ai = doc.querySelector(".sx-ai-row:not(.sx-profiles-row)");
    if (!ai || ai.parentElement.querySelector(".sx-profiles-row")) return;
    const row = ai.cloneNode(false); row.classList.add("sx-profiles-row");
    row.append(el("span", { textContent: T().row }), button(T().open, openDialog)); ai.after(row);
  }
  // keyboard page: a button under the onboard profile selector
  function injectButton() {
    if (doc.querySelector(".sx-open-profiles")) return;
    const d = device(); if (!d) return;
    const t = S().dt?.() || {};
    const labels = [t.恢复按键, t.重置按键, "Redefinir tecla", "Reset key", "重置按键"].filter(Boolean);
    let leaf = null;
    for (const n of doc.querySelectorAll("#app div")) if (!n.children.length && labels.includes(n.textContent.trim()) && n.getClientRects().length) { leaf = n; break; }
    // walk up to the column that also holds the profile selector
    let column = leaf;
    for (let i = 0; i < 6 && column; i++, column = column.parentElement) {
      const first = column.firstElementChild;
      if (first && column.children.length >= 3 && first.textContent.includes(nameOfVendor(d.current))) break;
    }
    if (!column) return;
    column.append(button(T().button, openDialog, "sx-open-profiles"));
  }
  const nameOfVendor = (i) => String(i + 1);

  // export / import of the whole setup in one click (same file as in the profiles window); buttons live on the home page
  {
    const osd = (title) => { try { window.require("electron").ipcRenderer.send("sx-osd", { theme: doc.documentElement.getAttribute("data-sx-theme") || "dark", title, icon: "info" }); } catch { /* ignore */ } };
    let busy = false;
    const go = async (fn, done) => {
      if (busy) return; busy = true;
      try { const r = await fn(); const m = r && done(r); if (m) osd(m); } catch (e) { osd(String(e && e.message || e)); } finally { busy = false; }
    };
    window.__sxQuickBackup = {
      export: () => { const bt = T(); return go(() => L().exportToFile(bt.backup, (i) => nameOf(cfg(), (device() || {}).id, i)), (file) => bt.exported + file); },
      import: () => { const bt = T(); return go(() => L().importFromFile(bt.backup, bt.importedName, T().backupName.replace("{slot}", nameOf(cfg(), (device() || {}).id, (device() || {}).current))), (r) => bt.imported.replace("{p}", r.profiles).replace("{m}", r.macros) + (r.applied ? " " + b(t.importApplied || "Applied to the keyboard: {n}.").replace("{n}", r.applied) : r.applyError ? " " + (bt.importNotApplied || "Could not write to the keyboard; the profile stays in the list.") : "")); },
    };
  }


  /* ------------------------------------------------ onboard profile selector (right column): keyboard icon, rename, help
   * The vendor dropdown lists "Profile 1..n" (the profiles stored in the keyboard). Each row gets the keyboard icon (stored in the
   * firmware), the names the user chose are drawn over the vendor text (the vendor text stays, hidden, so its own rendering is not
   * touched), "Rename" is added next to the vendor's "Save" bubble, and a "?" explains it all. */
  const SEL_TXT = {
    pt: { rename: "Renomear", help: "Perfis do teclado", tip: "Estes perfis ficam gravados na memória do teclado (ícone de teclado) e continuam valendo em qualquer computador. Clique nos três pontinhos de um perfil para salvar ou renomear. O nome é só um apelido guardado neste software. Para guardar mais perfis, use Meus perfis: eles ficam no computador e podem ser enviados ao teclado quando você quiser.", fw: "Gravado no teclado", },
    en: { rename: "Rename", help: "Keyboard profiles", tip: "These profiles are stored in the keyboard's own memory (keyboard icon) and work on any computer. Use the three dots on a profile to save or rename it. The name is only a nickname kept in this app. To keep more profiles use My profiles: they live on the computer and can be sent to the keyboard whenever you want.", fw: "Stored in the keyboard", },
  };
  const LIB_TXT = {
    pt: { clone: "Clonar perfil", cloneName: "{n} (cópia)", cloned: "Perfil clonado", confirm: "Confirmar", cancel: "Cancelar", toFw: "Gravar no teclado (memória do firmware)", inFw: "Já está gravado no teclado", rename: "Renomear", del: "Excluir perfil", delSure: "Clique de novo para excluir", head: "Meus perfis", tip: "Perfis guardados no computador. Ao escolher um, ele é gravado no teclado no lugar do perfil em uso, e o que estava lá é salvo de volta no seu próprio perfil.", inUse: "em uso", writing: "Gravando no teclado…", add: "Novo perfil", addTip: "Salva a configuração atual do teclado como um novo perfil", ph: "Nome do perfil", def: "Perfil {n}", created: "Perfil criado" },
    en: { clone: "Clone profile", cloneName: "{n} (copy)", cloned: "Profile cloned", confirm: "Confirm", cancel: "Cancel", toFw: "Write to the keyboard (firmware memory)", inFw: "Already stored in the keyboard", rename: "Rename", del: "Delete profile", delSure: "Click again to delete", head: "My profiles", tip: "Profiles kept on the computer. Picking one writes it to the keyboard in place of the profile in use, and the one that was there is saved back to its own profile.", inUse: "in use", writing: "Writing to the keyboard…", add: "New profile", addTip: "Saves the keyboard's current setup as a new profile", ph: "Profile name", def: "Profile {n}", created: "Profile created" },
    es: { clone: "Clonar perfil", cloneName: "{n} (copia)", cloned: "Perfil clonado", confirm: "Confirmar", cancel: "Cancelar", toFw: "Grabar en el teclado (memoria del firmware)", inFw: "Ya está grabado en el teclado", rename: "Renombrar", del: "Eliminar perfil", delSure: "Pulsa de nuevo para eliminar", head: "Mis perfiles", tip: "Perfiles guardados en el ordenador. Al elegir uno se graba en el teclado en lugar del perfil en uso, y el que estaba se guarda de nuevo en su propio perfil.", inUse: "en uso", writing: "Grabando en el teclado…", add: "Nuevo perfil", addTip: "Guarda la configuración actual del teclado como un nuevo perfil", ph: "Nombre del perfil", def: "Perfil {n}", created: "Perfil creado" },
    cn: { clone: "克隆配置", cloneName: "{n}（副本）", cloned: "配置已克隆", confirm: "确认", cancel: "取消", toFw: "写入键盘（固件存储）", inFw: "已写入键盘", rename: "重命名", del: "删除配置", delSure: "再次点击以删除", head: "我的配置", tip: "保存在电脑上的配置。选择后会写入键盘，替换当前使用的配置，原配置会保存回它自己的配置中。", inUse: "使用中", writing: "正在写入键盘…", add: "新建配置", addTip: "将键盘当前设置保存为新配置", ph: "配置名称", def: "配置 {n}", created: "配置已创建" },
  };
  // small caption for the icon buttons of the profile list: appears after the pointer rests on the icon for 1 second
  let tipEl = null, tipTimer = 0;
  function hideTip() { clearTimeout(tipTimer); tipTimer = 0; if (tipEl) { tipEl.remove(); tipEl = null; } }
  function showTipNow(b) {
    if (tipEl) tipEl.remove();
    tipEl = doc.createElement("div"); tipEl.className = "sx-icontip"; tipEl.textContent = b.dataset.tip || ""; doc.body.appendChild(tipEl);
    const r = b.getBoundingClientRect(), w = tipEl.offsetWidth;
    tipEl.style.left = Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2)) + "px"; tipEl.style.top = r.bottom + 8 + "px";
  }
  function showTipLater(b) { hideTip(); tipTimer = setTimeout(() => showTipNow(b), 1000); }
  const selT = () => SEL_TXT[lang() === "pt" ? "pt" : "en"];
  const KB_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6 10h.01M9.5 10h.01M13 10h.01M16.5 10h.01M7 14h10"/></svg>';
  let menuIndex = -1, menuAt = 0, selTip = null;
  // the vendor's "Save" bubble opens to the right of the three dots, which is outside the window when the list is close to its edge: moved below the row
  function keepMenuInside() {
    const box = doc.querySelector("body .more-menu")?.parentElement; if (!box || box.style.position !== "fixed") return;
    const r = box.getBoundingClientRect(); if (!r.width || r.right <= innerWidth - 4) return;
    const lab = [...doc.querySelectorAll(".sx-pname:not(.sx-pname-c)")][menuIndex], row = lab && rowOf(lab);
    box.style.left = Math.round(innerWidth - r.width - 12) + "px"; if (row) box.style.top = Math.round(row.getBoundingClientRect().bottom + 2) + "px";
  }
  const rowOf = (span) => span.closest('div[style*="padding: 8px 12px"]');
  function showName(host, text, cls) { // host = the vendor element whose text is hidden; my label sits over it
    const sel = ":scope > ." + cls.trim().split(/\s+/).join("."); // "a b" must become ".a.b": the class list as it is never matched, so a new copy was added on every pass
    const all = host.querySelectorAll(sel); for (let i = 1; i < all.length; i++) all[i].remove(); // copies left by older builds
    let lab = all[0];
    if (!lab) { lab = doc.createElement("span"); lab.className = cls; host.appendChild(lab); }
    if (lab.textContent !== text) lab.textContent = text; return lab;
  }
  // the vendor's profile list only exists while it is open: looking for it every 0.5 s with attribute selectors over the whole page was
  // what made navigation slow. It now runs after a click or key press (that is what opens the list), after a page change, and while the list is open.
  let selDirty = true, selActive = false, selAt = 0, selState = "";
  const markSel = () => { selDirty = true; setTimeout(() => { selDirty = true; }, 300); setTimeout(() => { selDirty = true; }, 900); };
  for (const ev of ["pointerdown", "click", "keydown"]) doc.addEventListener(ev, markSel, true);
  function enhanceSelector() {
    const nowMs = Date.now(), dv0 = device(), state = dv0 ? [dv0.current, dv0.count, lang(), L() ? L().revision : 0, JSON.stringify(cfg().names)].join("|") : "";
    if (state !== selState) { selState = state; selDirty = true; } // profile switched, renamed, language changed...
    if (!selDirty && !(selActive && nowMs - selAt > 1500)) return; selDirty = false; selAt = nowMs;
    const dv = device(); if (!dv) return; const c = cfg();
    // rows of the open list: vendor span with the default or custom label, rows share one container
    const rows = [...doc.querySelectorAll('div[style*="padding: 8px 12px"] > span[style*="text-align: center"]')].filter((sp) => /^(Perfil|Profile|Perfil)\s?\d$/i.test(sp.textContent.trim()) || sp.parentElement.querySelector(":scope > .sx-pname"));
    rows.forEach((sp) => {
      const row = rowOf(sp), list = row.parentElement?.parentElement; if (!list) return;
      const i = [...list.children].indexOf(row.parentElement); if (i < 0) return;
      if (!row.dataset.sxRow) {
        row.dataset.sxRow = "1";
        const ic = doc.createElement("span"); ic.className = "sx-rowicon"; ic.title = selT().fw; ic.innerHTML = KB_SVG; row.appendChild(ic);
        row.addEventListener("pointerdown", (e) => { if (e.target.closest('div[style*="border-radius: 50%"]')) { menuIndex = [...row.parentElement.parentElement.children].indexOf(row.parentElement); menuAt = Date.now(); } }, true);
        row.addEventListener("click", (e) => { if (e.target.closest('div[style*="border-radius: 50%"]')) for (const ms of [0, 60, 250]) setTimeout(keepMenuInside, ms); }, true);
      }
      sp.classList.add("sx-vhide"); const lab = row.querySelector(":scope > .sx-pname") || row.appendChild(Object.assign(doc.createElement("span"), { className: "sx-pname" }));
      const nm = shownName(c, dv.id, i); if (lab.textContent !== nm && !lab.querySelector("input")) lab.textContent = nm;
    });
    // under the keyboard's own profiles: every profile saved on the computer (click = it is written to the keyboard's current slot,
    // the setup that was there is saved back to its own profile first) and "+ New profile"
    selActive = rows.length > 0;
    const first = rows[0], lst = first && rowOf(first)?.parentElement?.parentElement;
    if (lst) {
      let wrap = lst.querySelector(":scope > .sx-lib");
      if (!wrap) { wrap = doc.createElement("div"); wrap.className = "sx-lib"; wrap.addEventListener("click", (e) => e.stopPropagation()); lst.appendChild(wrap); }
      const mineList = mine(dv.id), activeId = L() ? L().activeId() : "", busy = !!(L() && L().working);
      const sig = JSON.stringify([mineList.map((p) => [p.id, p.name]), activeId, busy, lang()]);
      if (wrap.dataset.sig !== sig && !wrap.querySelector("input")) {
        wrap.dataset.sig = sig; wrap.textContent = "";
        const lt = LIB_TXT[lang()] || LIB_TXT.en;
        const head = doc.createElement("div"); head.className = "sx-libhead"; head.textContent = lt.head; head.title = lt.tip; wrap.appendChild(head);
        for (const p of mineList) {
          const r = doc.createElement("div"); r.className = "sx-libitem" + (p.id === activeId ? " active" : "") + (busy ? " off" : "");
          const nm = doc.createElement("span"); nm.textContent = p.name; r.appendChild(nm);
          if (p.id === activeId) { const k = doc.createElement("i"); k.title = lt.inUse; k.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg>'; r.appendChild(k); }
          const send = () => {
            if (busy || p.id === activeId) return;
            doc.body.click(); notify(cfg(), p.name, lt.writing, "info");
            applySaved(p.id).catch((er) => { console.warn("sx profile", er); if (er?.code !== "busy") notify(cfg(), message(er), lt.head, "info"); });
          };
          // hover actions: write to the keyboard (firmware), rename, delete; each shows its name after 1 s
          const acts = doc.createElement("span"); acts.className = "sx-libact";
          const act = (cls, icon, tip, fn) => {
            const b = doc.createElement("button"); b.type = "button"; b.className = "sx-libbtn " + cls; b.innerHTML = icon; b.setAttribute("aria-label", tip); b.dataset.tip = tip;
            b.addEventListener("click", (e) => { e.stopPropagation(); hideTip(); fn(b); });
            b.addEventListener("mouseenter", () => showTipLater(b)); b.addEventListener("mouseleave", hideTip);
            acts.appendChild(b); return b;
          };
          const ico = (d) => '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + d + "</svg>";
          act("kb" + (p.id === activeId ? " here" : ""), KB_SVG.replace('width="16" height="16"', 'width="16" height="16"'), p.id === activeId ? lt.inFw : lt.toFw, send);
          act("ren", ico('<path d="M4 20h4L19 9a2.1 2.1 0 0 0-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>'), lt.rename, () => {
            const input = doc.createElement("input"); input.type = "text"; input.maxLength = 28; input.className = "sx-libname"; input.value = p.name;
            nm.replaceChildren(input); acts.style.display = "none"; input.focus(); input.select();
            let done = false;
            const finish = (ok) => { if (done) return; done = true; if (ok && input.value.trim()) { try { L().rename(p.id, input.value); } catch (er) { console.warn("sx profile", er); } } wrap.dataset.sig = ""; };
            input.addEventListener("keydown", (e2) => { e2.stopPropagation(); if (e2.key === "Enter") finish(true); else if (e2.key === "Escape") finish(false); });
            input.addEventListener("blur", () => finish(true)); input.addEventListener("click", (e2) => e2.stopPropagation());
          });
          act("clone", ico('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>'), lt.clone || "Clone", () => {
            try { const np = L().clone(p.id, (lt.cloneName || "{n} (copy)").replace("{n}", p.name)); notify(cfg(), np.name, lt.cloned || "Profile cloned", "info"); } catch (er) { console.warn("sx profile", er); }
            wrap.dataset.sig = "";
          });
          let armed = 0;
          act("del", ico('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>'), lt.del, (b) => {
            if (!armed) { b.classList.add("armed"); b.dataset.tip = lt.delSure; armed = setTimeout(() => { armed = 0; b.classList.remove("armed"); b.dataset.tip = lt.del; }, 3000); showTipNow(b); return; }
            clearTimeout(armed); try { L().remove(p.id); } catch (er) { console.warn("sx profile", er); } wrap.dataset.sig = "";
          });
          r.appendChild(acts);
          r.addEventListener("click", (e) => { e.stopPropagation(); send(); });
          wrap.appendChild(r);
        }
        const add = doc.createElement("div"); add.className = "sx-libadd" + (busy ? " off" : "");
        add.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg><span></span>'; add.lastChild.textContent = lt.add; add.title = lt.addTip;
        add.addEventListener("click", (e) => {
          e.stopPropagation(); if (busy) return;
          const input = doc.createElement("input"); input.type = "text"; input.maxLength = 28; input.className = "sx-libname"; input.placeholder = lt.ph; input.value = lt.def.replace("{n}", mineList.length + 1);
          const mk = (cls, d, tip, ok) => { // confirm / cancel buttons beside the name box (mousedown held back so the box keeps focus)
            const b = doc.createElement("button"); b.type = "button"; b.className = "sx-libgo " + cls; b.title = tip; b.setAttribute("aria-label", tip);
            b.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">' + d + "</svg>";
            b.addEventListener("mousedown", (e2) => e2.preventDefault()); b.addEventListener("click", (e2) => { e2.stopPropagation(); finish(ok); }); return b;
          };
          add.classList.add("editing"); add.replaceChildren(input, mk("ok", '<path d="M5 12.5l4.5 4.5L19 7"/>', lt.confirm || "OK", true), mk("no", '<path d="M6 6l12 12M18 6L6 18"/>', lt.cancel || "Cancel", false)); input.focus(); input.select();
          let done = false;
          const finish = (ok) => {
            if (done) return; done = true;
            if (!ok) { wrap.dataset.sig = ""; return; }
            const name = input.value.trim() || lt.def.replace("{n}", mineList.length + 1);
            L().createBlank(name, T().backupName.replace("{slot}", nameOf(cfg(), (device() || {}).id, (device() || {}).current))).then((np) => { wrap.dataset.sig = ""; notify(cfg(), np.name, lt.created, "info"); }).catch((er) => { wrap.dataset.sig = ""; if (er?.code !== "busy") notify(cfg(), message(er), lt.head, "info"); });
          };
          input.addEventListener("keydown", (e2) => { e2.stopPropagation(); if (e2.key === "Enter") finish(true); else if (e2.key === "Escape") finish(false); });
          input.addEventListener("blur", () => finish(false)); input.addEventListener("click", (e2) => e2.stopPropagation());
        });
        wrap.appendChild(add);
      }
    }
    // closed selector: show the current profile's name (found by its size: the data-sx-t mark only exists in the dark theme)
    const sel = doc.querySelector("[data-sx-profsel] div[style*=\"width: 130px\"] > span");
    if (sel && /^(Perfil|Profile)\s?\d$/i.test(sel.textContent.trim()) || sel?.parentElement.querySelector(":scope > .sx-pname-c")) {
      const cur = Number.isInteger(dv.current) ? dv.current : 0;
      sel.classList.add("sx-vhide"); showName(sel.parentElement, shownName(c, dv.id, cur), "sx-pname sx-pname-c");
    }
    // "Rename" next to the vendor "Save" bubble
    // (searching every element of the page for the "Save" bubble took over a second per pass: only while a row's menu was just opened)
    if (menuIndex >= 0 && Date.now() - menuAt > 20000) menuIndex = -1;
    const save = menuIndex >= 0 ? [...doc.querySelectorAll("body div, body button")].find((e) => e.children.length === 0 && /^(Salvar|Save)$/i.test(e.textContent.trim()) && e.getBoundingClientRect().width > 0) : null;
    if (save && menuIndex >= 0) {
      const holder = save.parentElement;
      if (!holder.querySelector(":scope > .sx-rename")) {
        const b = save.cloneNode(false); b.className = (save.className || "") + " sx-rename"; b.textContent = selT().rename;
        b.style.marginTop = "6px"; b.style.display = "block";
        b.addEventListener("click", (e) => { e.stopPropagation(); startRename(menuIndex); });
        save.after(b); keepMenuInside();
      }
    }
    // the "?" help beside the selector
    const box = doc.querySelector("[data-sx-profsel]");
    if (box && !box.querySelector(".sx-selhelp")) {
      box.style.position = "relative";
      const h = doc.createElement("button"); h.type = "button"; h.className = "sx-selhelp"; h.textContent = "?"; h.title = selT().help;
      h.addEventListener("click", (e) => {
        e.stopPropagation();
        if (selTip && selTip.isConnected) { selTip.remove(); selTip = null; return; }
        selTip = doc.createElement("div"); selTip.className = "sx-seltip"; selTip.textContent = selT().tip; box.appendChild(selTip);
      });
      box.appendChild(h);
    }
    if (box) {
      let t = box.querySelector(":scope > .sx-selttl"); if (!t) { t = doc.createElement("div"); t.className = "sx-selttl"; box.appendChild(t); }
      const help = selT().help; if (t.textContent !== help) t.textContent = help;
      // reading offsetLeft/offsetTop forces a full layout of the page (about 300 ms here): only when the window size or the profile state changed
      const posKey = innerWidth + "x" + innerHeight + "|" + selState;
      if (t.dataset.sxPos !== posKey) { const inner = box.querySelector("div[style*=\"width: 130px\"]"); if (inner) { t.dataset.sxPos = posKey; t.style.left = inner.offsetLeft + "px"; t.style.top = (inner.offsetTop - 17) + "px"; } }
    }
  }
  function startRename(i) {
    const dv = device(); if (!dv || i < 0) return;
    const lists = [...doc.querySelectorAll(".sx-pname")].filter((l) => !l.classList.contains("sx-pname-c")), lab = lists[i]; if (!lab) return;
    const c = cfg(), input = doc.createElement("input"); input.className = "sx-pname-edit"; const held = occupant(dv.id, i); input.value = shownName(c, dv.id, i); input.maxLength = 24;
    lab.textContent = ""; lab.appendChild(input); input.focus(); input.select();
    let over = false; // taking the box away also sends "blur", which must not save after Esc
    const done = (ok) => {
      if (over) return; over = true;
      if (ok && held) { if (input.value.trim() && input.value.trim() !== held.name) { try { L().rename(held.id, input.value); } catch (er) { console.warn("sx profile", er); } } } // the name shown is the saved profile's
      else if (ok) { const cc = cfg(); cc.names[dv.id] = cc.names[dv.id] || {}; const v = input.value.trim(); cc.names[dv.id][i] = v === `${T().profile} ${i + 1}` ? "" : v; save(cc); }
      lab.textContent = shownName(cfg(), dv.id, i);
    };
    input.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") done(true); else if (e.key === "Escape") done(false); });
    input.addEventListener("blur", () => done(true)); input.addEventListener("click", (e) => e.stopPropagation());
  }

  // lighting page: the active-profile selector floats under the keyboard-look button (an extra node: the keyboard drawing is not moved)
  let lightSel = null, lightSig = "";
  function lightSelector() {
    const fl = doc.querySelector(".sx-kb-look.sx-kb-float"), dv = device();
    const on = !!fl && fl.style.display !== "none" && !!dv && dv.count > 1 && !doc.querySelector(".sx-open-profiles");
    if (!on) { if (lightSel) lightSel.style.display = "none"; return; }
    if (!lightSel || !lightSel.isConnected) {
      lightSel = doc.createElement("div"); lightSel.id = "sx-lightsel";
      lightSel.innerHTML = '<div class="ttl"></div><button type="button" class="cur"><span></span><i></i></button><div class="menu"></div>';
      lightSel.querySelector(".cur").addEventListener("click", (e) => { e.stopPropagation(); lightSel.classList.toggle("open"); });
      doc.addEventListener("click", () => lightSel && lightSel.classList.remove("open"));
      doc.body.appendChild(lightSel);
    }
    const c = cfg();
    const nm = (i) => shownName(c, dv.id, i);
    const names = Array.from({ length: dv.count }, (_, i) => nm(i)), sig = dv.current + "|" + names.join("\u0001");
    if (sig !== lightSig) {
      lightSig = sig; lightSel.querySelector(".cur span").textContent = names[dv.current] || "";
      const menu = lightSel.querySelector(".menu"); menu.textContent = "";
      names.forEach((n, i) => {
        const it = doc.createElement("div"); it.className = "it" + (i === dv.current ? " on" : ""); it.textContent = n;
        it.addEventListener("click", (e) => { e.stopPropagation(); lightSel.classList.remove("open"); switchTo(i); });
        menu.appendChild(it);
      });
    }
    lightSel.querySelector(".ttl").textContent = selT().help;
    const r = fl.getBoundingClientRect();
    lightSel.style.display = ""; lightSel.style.left = Math.round(r.left) + "px"; lightSel.style.top = Math.round(r.bottom + 10) + "px";
  }

  // run by sx-features right when the page changes (before it is painted), so the column is arranged at once
  window.__sxProfLayout = { inject() { injectRow(); injectButton(); }, enhance() { selDirty = true; enhanceSelector(); } };
  function start() {
    let ipc; try { ipc = window.require("electron").ipcRenderer; } catch { return; }
    ipc.on("sx-switch-profile", (_e, target) => switchTo(target));
    ipc.on("sx-open-profile-settings", () => openDialog());
    ipc.on("sx-hotkeys-failed", (_e, list) => { failed = list || []; });
    setInterval(() => { try { sync(); injectRow(); injectButton(); enhanceSelector(); lightSelector(); } catch (e) { console.warn("sx profiles", e); } }, 500);
  }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", start); else start();
})();
