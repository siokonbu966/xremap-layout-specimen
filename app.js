/*!
 * 画面まわり。エンジン（engine.js）は DOM を知らないので、ここだけで描画する。
 */
(function () {
  "use strict";

  var D = window.LAYOUT_DATA;
  var engine = new window.LayoutEngine(D);

  var PHYS = {
    Space: "Space",
    Alt_R: "右Alt",
    Alt_L: "左Alt",
    Shift_L: "左Shift",
    Shift_R: "右Shift",
    Ctrl_L: "左Ctrl",
    Ctrl_R: "右Ctrl",
    Super_L: "左Super",
    Super_R: "右Super",
    Enter: "Enter",
    Tab: "Tab",
    Backspace: "Backspace",
    CapsLock: "Caps",
    Menu: "Menu",
    Muhenkan: "無変換",
    Henkan: "変換",
    RO: "ろ"
  };

  var CODE_TO_KEY = {
    KeyA: "a", KeyB: "b", KeyC: "c", KeyD: "d", KeyE: "e", KeyF: "f", KeyG: "g",
    KeyH: "h", KeyI: "i", KeyJ: "j", KeyK: "k", KeyL: "l", KeyM: "m", KeyN: "n",
    KeyO: "o", KeyP: "p", KeyQ: "q", KeyR: "r", KeyS: "s", KeyT: "t", KeyU: "u",
    KeyV: "v", KeyW: "w", KeyX: "x", KeyY: "y", KeyZ: "z",
    Digit1: "1", Digit2: "2", Digit3: "3", Digit4: "4", Digit5: "5",
    Digit6: "6", Digit7: "7", Digit8: "8", Digit9: "9", Digit0: "0",
    Backquote: "Grave", Minus: "Minus", Equal: "Equal",
    BracketLeft: "LeftBrace", BracketRight: "RightBrace", Backslash: "BackSlash",
    Semicolon: "Semicolon", Quote: "Apostrophe", Comma: "Comma", Period: "Dot", Slash: "Slash",
    Space: "Space", Tab: "Tab", CapsLock: "CapsLock", Enter: "Enter",
    Backspace: "Backspace", Delete: "Delete", Insert: "Insert",
    ShiftLeft: "Shift_L", ShiftRight: "Shift_R",
    ControlLeft: "Ctrl_L", ControlRight: "Ctrl_R",
    AltLeft: "Alt_L", AltRight: "Alt_R",
    MetaLeft: "Super_L", MetaRight: "Super_R",
    Escape: "Esc", ArrowLeft: "Left", ArrowRight: "Right", ArrowUp: "Up", ArrowDown: "Down",
    ScrollLock: "ScrollLock", PrintScreen: "Print", ContextMenu: "Menu",
    IntlRo: "RO", IntlYen: "BackSlash", Convert: "Henkan", NonConvert: "Muhenkan"
  };

  var PRACTICE_TARGETS = [
    { label: "英文", text: "The quick brown fox jumps over the lazy dog." },
    { label: "数字", text: "2026 12 16 09 45 78 96 30" },
    { label: "記号", text: "! ? ; : @ # $ % ^ & * ( ) [ ] { } < >" },
    { label: "ローマ字", text: "kore wa tesuto desu" }
  ];

  var state = {
    device: "us",
    buffer: [],
    last: null,
    practice: {
      active: false,
      index: 0,
      target: PRACTICE_TARGETS[0].text,
      started: 0,
      elapsed: 0
    }
  };

  var sim = new window.LayoutSim(engine, state.device);

  /* ------------------------------------------------------------------ 要素 */

  function $(id) {
    return document.getElementById(id);
  }

  var el = {
    output: $("output"),
    lastRule: $("last-rule"),
    lights: $("lights"),
    board: $("board"),
    boardJis: $("board-jis"),
    sheets: $("sheets"),
    dual: $("dual-table").querySelector("tbody"),
    modifier: $("modifier-table").querySelector("tbody"),
    files: $("file-list"),
    apps: $("app-list"),
    devices: $("stat-devices"),
    layers: $("stat-layers"),
    rules: $("stat-rules"),
    deviceSwitch: $("device-switch"),
    practice: $("practice"),
    practiceToggle: $("practice-toggle"),
    practiceText: $("practice-text"),
    practiceHint: $("practice-hint"),
    practiceScore: $("practice-score"),
    practiceTargets: $("practice-targets"),
    practiceReset: $("practice-reset")
  };

  /* ------------------------------------------------------------- 小物関数 */

  function deviceInfo() {
    return D.devices[state.device];
  }

  function physicalLabel(key) {
    var override = (deviceInfo().labelOverrides || {})[key];
    if (override) return override;
    if (PHYS[key]) return PHYS[key];
    var meta = D.keys[key];
    if (!meta) return key;
    if (meta.modifier) return meta.label || meta.modifier;
    return meta.char || meta.label || key;
  }

  function legendText(res) {
    if (!res) return "";
    if (res.kind === "char" && res.text === " ") return "␣";
    return res.text;
  }

  function layerById(id) {
    return D.layers.filter(function (l) {
      return l.id === id;
    })[0];
  }

  /* 早見シートとランプに出すレイヤー（Shift / IME は出さない） */
  function shownLayers() {
    return D.layers.filter(function (l) {
      return l.shown !== false;
    });
  }

  function releaseLabel(layerId) {
    if (layerId === "shift") return "h";
    if (layerId === "l1") return "Space";
    if (layerId === "l2") return state.device === "jis" ? "変換" : "右Alt";
    if (layerId === "ime") return "z / /";
    return "";
  }

  function activatorsFor(layerId) {
    if (layerId === "shift") return ["h"];
    if (layerId === "l1") return ["Space"];
    if (layerId === "l2") return [state.device === "jis" ? "Henkan" : "Alt_R"];
    if (layerId === "ime") return ["z", "Slash"];
    return [];
  }

  function chipClass(modifier) {
    if (modifier === "Insert") return "l1";
    if (modifier === "ScrollLock") return "l2";
    if (modifier === "Menu") return "ime";
    return "mod";
  }

  function bufferText() {
    return state.buffer
      .map(function (t) {
        return t.kind === "text" ? t.text : "";
      })
      .join("");
  }

  /* ------------------------------------------------------------- ボード生成 */

  var keyEls = {};

  function makeKey(key, w) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "key";
    btn.tabIndex = -1;
    btn.dataset.key = key;
    btn.style.setProperty("--w", w);
    btn.innerHTML =
      '<span class="lg tl"></span>' +
      '<span class="lg tr"></span>' +
      '<span class="lg main"></span>' +
      '<span class="lg bl"></span>' +
      '<span class="lg br"></span>';

    btn.addEventListener("pointerdown", function (event) {
      if (event.pointerType !== "touch") event.preventDefault();
      if (btn.setPointerCapture) {
        try {
          btn.setPointerCapture(event.pointerId);
        } catch (err) {
          /* 取れなくても実害なし */
        }
      }
      press(key);
    });

    function release() {
      releaseKey(key);
    }

    btn.addEventListener("pointerup", release);
    btn.addEventListener("pointercancel", release);
    btn.addEventListener("lostpointercapture", release);
    btn.addEventListener("contextmenu", function (event) {
      event.preventDefault();
    });

    keyEls[key] = btn;
    return btn;
  }

  function buildBoard() {
    keyEls = {};
    el.board.textContent = "";
    D.board.forEach(function (row) {
      el.board.appendChild(makeRow(row));
    });

    el.boardJis.textContent = "";
    if (deviceInfo().extraKeys.length) {
      var label = document.createElement("div");
      label.className = "brow-label";
      label.textContent = "JIS 配列にだけあるキー";
      el.boardJis.appendChild(label);
      el.boardJis.appendChild(
        makeRow(
          deviceInfo().extraKeys.map(function (k) {
            return { k: k, w: 1.9 };
          })
        )
      );
    }
    el.boardJis.hidden = deviceInfo().extraKeys.length === 0;
  }

  function makeRow(row) {
    var brow = document.createElement("div");
    brow.className = "brow";
    row.forEach(function (item) {
      brow.appendChild(makeKey(item.k, item.w));
    });
    return brow;
  }

  /* ---------------------------------------------------------------- 描画 */

  function render() {
    renderKeys();
    renderLights();
    renderReceipt();
    renderLast();
    renderPractice();
  }

  function renderKeys() {
    var snapshot = sim.state();
    var mods = sim.previewMods();
    var layers = snapshot.layers;

    Object.keys(keyEls).forEach(function (key) {
      var btn = keyEls[key];
      var base = engine.inspect(state.device, key, []);
      var l1 = engine.inspect(state.device, key, engine.layerMods("l1"));
      var l2 = engine.inspect(state.device, key, engine.layerMods("l2"));

      var mainEl = btn.querySelector(".main");
      var tlEl = btn.querySelector(".tl");
      var trEl = btn.querySelector(".tr");
      var blEl = btn.querySelector(".bl");
      var brEl = btn.querySelector(".br");

      /* 動く刻印: いま押されている修飾キーを反映する */
      var live = engine.inspect(state.device, key, mods);
      var mainText;
      mainEl.className = "lg main";

      if (base.kind === "modifier") {
        mainText = base.text;
        mainEl.className = "lg main modifier";
        btn.classList.add("is-blank");
      } else if (base.dual) {
        mainText = physicalLabel(key);
        btn.classList.remove("is-blank");
        btn.classList.add("is-dual");
      } else {
        mainText = legendText(live) || "·";
        btn.classList.remove("is-blank", "is-dual");
        if (mainText.length > 5) mainEl.classList.add("tiny");
        else if (mainText.length > 2) mainEl.classList.add("small");
      }

      mainEl.textContent = mainText;
      mainEl.title = legendText(live) || "";

      /* 左上 = L1, 右下 = L2（変化があるときだけ） */
      var showCorners = !base.dual;
      tlEl.textContent =
        showCorners && legendText(l1) && legendText(l1) !== legendText(base) ? legendText(l1) : "";
      brEl.textContent =
        showCorners && legendText(l2) && legendText(l2) !== legendText(base) ? legendText(l2) : "";
      blEl.textContent = base.dual ? legendText(base) : "";

      /* 右上 = 押し続けの行き先 */
      trEl.style.display = base.holdLabel ? "" : "none";
      if (base.holdLabel) {
        trEl.textContent = base.holdLabel;
        trEl.className = "lg tr chip-" + chipClass(base.holdModifier || base.hold);
        trEl.classList.toggle("on", layers.indexOf(layerIdForModifier(base.holdModifier)) !== -1);
        trEl.title = "押し続けると " + base.holdLabel;
      } else {
        trEl.textContent = "";
        trEl.className = "lg tr";
        trEl.title = "";
      }

      btn.classList.toggle("pressed", snapshot.pressed.indexOf(key) !== -1);
      btn.classList.remove("target", "activator");
    });

    /* 練習中は、次に押すキーを指す */
    var guide = practiceGuide();
    if (guide) {
      activatorsFor(guide.layer).forEach(function (key) {
        if (keyEls[key]) keyEls[key].classList.add("activator");
      });
      if (keyEls[guide.key]) keyEls[guide.key].classList.add("target");
    }
  }

  function layerIdForModifier(modifier) {
    if (modifier === "Insert") return "l1";
    if (modifier === "ScrollLock") return "l2";
    if (modifier === "Menu") return "ime";
    if (modifier === "Shift") return "shift";
    return "";
  }

  function renderLights() {
    var active = sim.state().layers;
    var layers = shownLayers();
    var ids = layers.map(function (l) {
      return l.id;
    });
    /* 一覧に無いレイヤー（Shift / IME）だけが効いているときは Base を点けたままにする */
    var baseOn =
      active.filter(function (id) {
        return ids.indexOf(id) !== -1;
      }).length === 0;

    el.lights.textContent = "";
    layers.forEach(function (layer) {
      var span = document.createElement("span");
      span.className = "light";
      span.dataset.layer = layer.id;
      span.textContent = layer.label;
      var on = layer.id === "base" ? baseOn : active.indexOf(layer.id) !== -1;
      if (on) span.classList.add("on");
      el.lights.appendChild(span);
    });
  }

  function renderReceipt() {
    el.output.textContent = "";
    if (!state.buffer.length) {
      var ghost = document.createElement("span");
      ghost.className = "ghost";
      ghost.textContent = "ここに打った文字が出ます";
      el.output.appendChild(ghost);
    } else {
      state.buffer.forEach(function (token) {
        if (token.kind === "text") {
          el.output.appendChild(document.createTextNode(token.text));
        } else {
          var chip = document.createElement("span");
          chip.className = "tok";
          chip.textContent = token.text;
          el.output.appendChild(chip);
        }
      });
    }
    var caret = document.createElement("span");
    caret.className = "caret";
    caret.setAttribute("aria-hidden", "true");
    el.output.appendChild(caret);
  }

  function renderLast() {
    var res = state.last;
    if (!res) {
      el.lastRule.textContent = "キーを押すと、ここに理由が出ます";
      return;
    }
    var bits = [];
    if (res.kind === "hold") {
      el.lastRule.textContent = "押し続け → " + res.text;
      return;
    }
    if (res.tap) bits.push("単独打鍵");
    if (res.rule) {
      bits.push("keymap " + res.rule.combo + " → " + res.rule.target);
    } else if (res.mappedKey && res.physical && res.mappedKey.toLowerCase() !== String(res.physical).toLowerCase()) {
      bits.push("modmap " + res.physical + " → " + res.mappedKey);
    } else {
      bits.push("modmap で変更なし");
    }
    var caretBilled = res.kind === "char" ? legendText(res) : res.text;
    if (caretBilled) bits.push("出る文字 " + caretBilled);
    el.lastRule.textContent = bits.join(" ・ ");
  }

  function renderPractice() {
    if (!state.practice.active) return;
    var target = state.practice.target;
    var typed = bufferText();

    el.practiceText.textContent = "";
    var guide = practiceGuide();
    var mismatches = 0;
    var limit = Math.max(target.length, typed.length);

    for (var i = 0; i < limit; i++) {
      var span = document.createElement("span");
      var ch = target[i] || "";
      span.textContent = ch === " " ? "\u00a0" : ch;
      if (i < typed.length) {
        if (typed[i] === target[i]) {
          span.className = "ok";
        } else {
          span.className = "bad";
          mismatches += 1;
        }
      } else if (i === typed.length) {
        span.className = "current";
      }
      el.practiceText.appendChild(span);
    }

    var done = typed.length >= target.length && matchesPrefix(typed, target);

    if (done) {
      if (!state.practice.elapsed) state.practice.elapsed = (Date.now() - state.practice.started) / 1000;
      el.practiceHint.textContent = "完了しました。";
      el.practiceScore.textContent =
        target.length + " 文字 ・ " + state.practice.elapsed.toFixed(1) + " 秒 ・ ミス " + mismatches;
      return;
    }

    if (!guide || !guide.key) {
      el.practiceHint.textContent = "この文字はこの配列では出せません。";
    } else if (guide.layer === "base") {
      el.practiceHint.textContent = "「" + guide.char + "」→ " + physicalLabel(guide.key) + " を押す";
    } else {
      el.practiceHint.textContent =
        "「" + guide.char + "」→ " + releaseLabel(guide.layer) + " を押しながら " + physicalLabel(guide.key);
    }

    el.practiceScore.textContent =
      Math.min(typed.length, target.length) + " / " + target.length + " 文字" + (mismatches ? " ・ ミス " + mismatches : "");
  }

  function matchesPrefix(typed, target) {
    return typed.slice(0, target.length) === target;
  }

  function practiceGuide() {
    if (!state.practice.active) return null;
    var target = state.practice.target;
    var typed = bufferText();
    if (typed.length >= target.length) return null;
    var ch = target[typed.length];
    var found = engine.findChar(state.device, ch);
    if (!found) return { char: ch, key: null, layer: null };
    return { char: ch, key: found.key, layer: found.layer };
  }

  /* ------------------------------------------------------------ 入力の処理 */

  function handleEvents(events) {
    (events || []).forEach(function (res) {
      state.last = res;
      if (res.kind === "hold" || res.kind === "modifier") return;
      if (res.kind === "char") {
        pushText(res.text);
      } else if (res.kind === "combo") {
        pushToken(res.text);
      } else if (res.kind === "special") {
        var name = String(res.key || "").toLowerCase();
        if (name === "backspace") {
          backspace();
        } else if (
          name === "enter" ||
          name === "kpenter"
        ) {
          pushText("\n");
        } else if (name === "tab") {
          pushText("\t");
        } else if (name === "space") {
          pushText(" ");
        } else {
          pushToken(res.text);
        }
      }
    });
    if (state.practice.active && !state.practice.started) {
      state.practice.started = Date.now();
    }
  }

  function pushText(text) {
    if (!text) return;
    var last = state.buffer[state.buffer.length - 1];
    if (last && last.kind === "text") last.text += text;
    else state.buffer.push({ kind: "text", text: text });
    trimBuffer();
  }

  function pushToken(text) {
    state.buffer.push({ kind: "special", text: text });
    trimBuffer();
  }

  function trimBuffer() {
    var total = bufferText().length;
    while (total > 480 && state.buffer.length) {
      var token = state.buffer.shift();
      total -= token.kind === "text" ? token.text.length : 0;
    }
    if (state.buffer.length > 240) state.buffer = state.buffer.slice(-240);
  }

  function backspace() {
    var last = state.buffer[state.buffer.length - 1];
    if (!last) return;
    if (last.kind === "text") {
      last.text = last.text.slice(0, -1);
      if (!last.text) state.buffer.pop();
    } else {
      state.buffer.pop();
    }
  }

  function press(key) {
    var res = sim.down(key);
    handleEvents(res.events);
    render();
  }

  function releaseKey(key) {
    var res = sim.up(key);
    handleEvents(res.events);
    render();
  }

  /* --------------------------------------------------------- ブラウザ入力 */

  var MODIFIER_CODES = {
    ControlLeft: 1, ControlRight: 1, MetaLeft: 1, MetaRight: 1,
    AltLeft: 1, AltRight: 1, ShiftLeft: 1, ShiftRight: 1, CapsLock: 1
  };

  window.addEventListener("keydown", function (event) {
    if ((event.metaKey || event.ctrlKey) && !MODIFIER_CODES[event.code]) return;
    if (event.isComposing) return;
    var key = CODE_TO_KEY[event.code];
    if (!key) return;
    event.preventDefault();
    if (event.repeat) return;
    press(key);
  });

  window.addEventListener("keyup", function (event) {
    var key = CODE_TO_KEY[event.code];
    if (!key) return;
    if (sim.pressed.has(key) || sim.pending.has(key) || event.metaKey) {
      releaseKey(key);
    }
  });

  window.addEventListener("blur", function () {
    sim.releaseAll();
    render();
  });

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      sim.releaseAll();
      render();
    }
  });

  /* --------------------------------------------------------------- 切り替え */

  function setDevice(id) {
    if (!D.devices[id] || id === state.device) return;
    state.device = id;
    sim.setDevice(id);
    state.buffer = [];
    state.last = null;
    clearPractice();
    buildBoard();
    renderDeviceSwitch();
    renderSheets();
    renderDualTable();
    render();
  }

  function renderDeviceSwitch() {
    el.deviceSwitch.textContent = "";
    Object.keys(D.devices).forEach(function (id) {
      var device = D.devices[id];
      var btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = device.label;
      btn.setAttribute("aria-pressed", String(id === state.device));
      btn.title = device.note;
      btn.addEventListener("click", function () {
        setDevice(id);
      });
      el.deviceSwitch.appendChild(btn);
    });
  }

  /* --------------------------------------------------------------- シート */

  function renderSheets() {
    el.sheets.textContent = "";
    var baseLayout = engine.layout(state.device, "base");
    shownLayers().forEach(function (layer) {
      var section = document.createElement("div");
      section.className = "sheet";
      section.dataset.layer = layer.id;

      var head = document.createElement("div");
      head.className = "sheet-head";

      var title = document.createElement("span");
      title.className = "sheet-title";
      title.textContent = layer.label;

      var detail = document.createElement("div");
      detail.className = "sheet-detail";
      detail.textContent =
        layer.id === "base" ? "そのまま" : releaseLabel(layer.id) + " を押しながら";

      head.appendChild(title);
      head.appendChild(detail);

      var scroll = document.createElement("div");
      scroll.className = "sheet-scroll";
      var rows = document.createElement("div");
      rows.className = "sheet-rows";

      engine.layout(state.device, layer.id).forEach(function (row, r) {
        var srow = document.createElement("div");
        srow.className = "srow";
        row.forEach(function (res, c) {
          var cell = document.createElement("div");
          cell.className = "skey";
          cell.style.setProperty("--w", res.w);
          var text = legendText(res);
          cell.textContent = text;
          if (res.kind === "special") cell.classList.add("special");
          if (res.kind === "modifier") cell.classList.add("modifier");
          if (text.length > 4) cell.classList.add("tiny");
          if (layer.id !== "base" && r < baseLayout.length && c < baseLayout[r].length) {
            var baseText = legendText(baseLayout[r][c]);
            if (baseText === text) cell.classList.add("same");
          }
          srow.appendChild(cell);
        });
        rows.appendChild(srow);
      });

      scroll.appendChild(rows);
      section.appendChild(head);
      section.appendChild(scroll);
      el.sheets.appendChild(section);
    });
  }

  /* ------------------------------------------------------- 押し続けるキー表 */

  function renderDualTable() {
    el.dual.textContent = "";
    var rows = [];
    D.board.forEach(function (row) {
      row.forEach(function (item) {
        var entry = engine.modmapEntry(state.device, item.k);
        if (!entry || !entry.value || typeof entry.value !== "object") return;
        rows.push({ key: item.k, entry: entry.value });
      });
    });
    deviceInfo().extraKeys.forEach(function (k) {
      var entry = engine.modmapEntry(state.device, k);
      if (!entry || !entry.value || typeof entry.value !== "object") return;
      rows.push({ key: k, entry: entry.value });
    });

    rows.forEach(function (row) {
      var tr = document.createElement("tr");

      var c1 = document.createElement("td");
      var kbd = document.createElement("span");
      kbd.className = "kbd";
      kbd.textContent = physicalLabel(row.key);
      c1.appendChild(kbd);
      if (physicalLabel(row.key) !== row.key) {
        var raw = document.createElement("span");
        raw.className = "mono-mini";
        raw.textContent = row.key;
        c1.appendChild(raw);
      }

      var c2 = document.createElement("td");
      var tap = engine.charFor(row.entry.alone, engine.layerMods("base"));
      c2.textContent = legendText(tap);

      var c3 = document.createElement("td");
      var holdMod = engine.charFor(row.entry.held, new Set());
      var chip = document.createElement("span");
      var modifier = holdMod.kind === "modifier" ? holdMod.modifier : row.entry.held;
      chip.className = "chip " + chipClass(modifier);
      chip.textContent = window.modifierLabel(modifier);
      c3.appendChild(chip);

      var c4 = document.createElement("td");
      c4.textContent = D.dualRoleNotes[modifier] || "";

      tr.appendChild(c1);
      tr.appendChild(c2);
      tr.appendChild(c3);
      tr.appendChild(c4);
      el.dual.appendChild(tr);
    });
  }

  /* ----------------------------------------------------------- 修飾キーの表 */

  function renderModifierTable() {
    el.modifier.textContent = "";
    var rows = [
      { modifier: "Shift", key: "h", note: "左 Shift の位置は z を出し、右 Shift は b を出します。" },
      { modifier: "Alt", key: "b", note: "右 Alt は押し続けると L2、単独で押すと space。" },
      { modifier: "Ctrl", key: "n", note: "" }
    ];

    rows.forEach(function (row) {
      var tr = document.createElement("tr");
      var c1 = document.createElement("td");
      var chip = document.createElement("span");
      chip.className = "chip mod";
      chip.textContent = row.modifier;
      c1.appendChild(chip);

      var c2 = document.createElement("td");
      var kbd = document.createElement("span");
      kbd.className = "kbd";
      kbd.textContent = physicalLabel(row.key);
      c2.appendChild(kbd);
      var raw = document.createElement("span");
      raw.className = "mono-mini";
      raw.textContent = row.key;
      c2.appendChild(raw);

      var c3 = document.createElement("td");
      c3.textContent = row.note;

      tr.appendChild(c1);
      tr.appendChild(c2);
      tr.appendChild(c3);
      el.modifier.appendChild(tr);
    });
  }

  /* ---------------------------------------------------------------- 出典 */

  function renderMeta() {
    var usCount = D.devices.us.names.length;
    var jisCount = D.devices.jis.names.length;
    el.devices.textContent = "US " + usCount + " 台 / JIS " + jisCount + " 台";
    el.layers.textContent =
      shownLayers()
        .map(function (l) {
          return l.label;
        })
        .join(" / ") +
      "（" +
      shownLayers().length +
      " 段）";
    el.rules.textContent = engine.entries.length + " 行";

    el.files.classList.add("mono");
    el.files.textContent = "";
    D.meta.files.forEach(function (file) {
      var li = document.createElement("li");
      li.textContent = file;
      li.className = "mono";
      el.files.appendChild(li);
    });

    el.apps.textContent = "";
    D.ignoreApps.forEach(function (app) {
      var li = document.createElement("li");
      li.textContent = app;
      el.apps.appendChild(li);
    });
  }

  /* --------------------------------------------------------------- 練習 */

  function renderPracticeTargets() {
    el.practiceTargets.textContent = "";
    PRACTICE_TARGETS.forEach(function (target, index) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tab";
      btn.textContent = target.label;
      btn.setAttribute("aria-pressed", String(index === state.practice.index));
      btn.addEventListener("click", function () {
        state.practice.index = index;
        state.practice.target = target.text;
        state.practice.started = 0;
        state.practice.elapsed = 0;
        state.buffer = [];
        state.last = null;
        renderPracticeTargets();
        render();
      });
      el.practiceTargets.appendChild(btn);
    });
  }

  function clearPractice() {
    state.practice.started = 0;
    state.practice.elapsed = 0;
  }

  function setPractice(on) {
    state.practice.active = on;
    el.practice.hidden = !on;
    el.practiceToggle.setAttribute("aria-expanded", String(on));
    el.practiceToggle.textContent = on ? "練習をやめる" : "練習する";
    if (on) {
      state.practice.target = PRACTICE_TARGETS[state.practice.index].text;
      state.buffer = [];
      state.last = null;
      clearPractice();
    }
    render();
  }

  el.practiceToggle.addEventListener("click", function () {
    setPractice(!state.practice.active);
  });

  el.practiceReset.addEventListener("click", function () {
    state.buffer = [];
    state.last = null;
    clearPractice();
    render();
  });

  /* ---------------------------------------------------------------- 起動 */

  renderDeviceSwitch();
  buildBoard();
  renderSheets();
  renderDualTable();
  renderModifierTable();
  renderMeta();
  renderPracticeTargets();
  render();
})();
