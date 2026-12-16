/*!
 * xremap 互換のキー解決エンジン
 *
 * xremap は「物理キー → modmap → keymap → 出力」の順に評価する。
 *   ・modmap の出力が keymap の入力になる（README: "The output of modmap goes through keymap"）
 *   ・keymap は修飾キーが完全一致するものを先に、次に不足修飾キーの少ないものを探す
 *   ・modmap の held / alone（free_hold）は、押し続けか単独打鍵かで分岐する
 *   ・キー名は大文字小文字・区切りを区別しない（設定中に Backslash / BackSlash, dot / Dot が混在）
 * この 4 点を実装すれば、設定ファイル上の全ルールが同じ形で再現できる。
 */
(function (global) {
  "use strict";

  var MODIFIER_NAMES = {
    Shift_L: "Shift",
    Shift_R: "Shift",
    Ctrl_L: "Ctrl",
    Ctrl_R: "Ctrl",
    Alt_L: "Alt",
    Alt_R: "Alt",
    Super_L: "Super",
    Super_R: "Super",
    Insert: "Insert",
    ScrollLock: "ScrollLock",
    Menu: "Menu"
  };

  var COMBO_PREFIXES = {
    shift: "Shift",
    s: "Shift",
    ctrl: "Ctrl",
    c: "Ctrl",
    control: "Ctrl",
    alt: "Alt",
    m: "Alt",
    super: "Super",
    insert: "Insert",
    scrolllock: "ScrollLock",
    menu: "Menu"
  };

  /** キー名の正規化。xremap は名前の大小・アンダースコアを区別しない。 */
  function norm(name) {
    return String(name)
      .toLowerCase()
      .replace(/[\s_\-]/g, "");
  }

  function modifierLabel(name) {
    if (name === "Insert") return "L1";
    if (name === "ScrollLock") return "L2";
    if (name === "Menu") return "IME";
    return name;
  }

  function modifierFor(keyName) {
    return MODIFIER_NAMES[keyName] || null;
  }

  function toSet(list) {
    var s = new Set();
    (list || []).forEach(function (m) {
      s.add(m);
    });
    return s;
  }

  function parseCombo(combo) {
    var parts = String(combo).split("-");
    var key = parts.pop();
    var mods = [];
    parts.forEach(function (p) {
      var m = COMBO_PREFIXES[norm(p)];
      if (m && mods.indexOf(m) === -1) mods.push(m);
    });
    return { mods: mods, key: key };
  }

  /* ------------------------------------------------------------------ */

  function Engine(data) {
    this.data = data;
    this._modmaps = {};
    this._keys = {};

    Object.keys(data.keys).forEach(function (name) {
      this._keys[norm(name)] = { name: name, meta: data.keys[name] };
    }, this);

    this.entries = [];
    (data.keymap || []).forEach(function (rule) {
      if (rule.appOnly) return; // アプリ限定ルールは打鍵全体の再現には含めない
      Object.keys(rule.remap).forEach(function (combo) {
        var parsed = parseCombo(combo);
        this.entries.push({
          ruleName: rule.name,
          layer: rule.layer,
          layerLabel: rule.label || rule.name,
          combo: combo,
          mods: parsed.mods,
          key: norm(parsed.key),
          target: rule.remap[combo]
        });
      }, this);
    }, this);
  }

  /* ---------------- modmap ---------------- */

  Engine.prototype.modmap = function (deviceId) {
    if (this._modmaps[deviceId]) return this._modmaps[deviceId];
    var map = {};
    (this.data.modmap || []).forEach(function (rule) {
      if (rule.device && rule.device !== deviceId) return;
      Object.keys(rule.remap).forEach(function (key) {
        var n = norm(key);
        if (Object.prototype.hasOwnProperty.call(map, n)) return; // 先に書かれたものが優先
        map[n] = { rule: rule.name, value: rule.remap[key] };
      });
    });
    this._modmaps[deviceId] = map;
    return map;
  };

  Engine.prototype.modmapEntry = function (deviceId, physicalKey) {
    return this.modmap(deviceId)[norm(physicalKey)] || null;
  };

  Engine.prototype.keyMeta = function (name) {
    var found = this._keys[norm(name)];
    return found ? found.meta : null;
  };

  /* ---------------- キー名 → 出力 ---------------- */

  Engine.prototype.charFor = function (key, modsSet) {
    var meta = this.keyMeta(key);
    var label = meta && (meta.label || meta.char);

    if (!meta) return { kind: "unknown", text: String(key), key: key };

    if (meta.modifier) {
      return { kind: "modifier", text: modifierLabel(meta.modifier), modifier: meta.modifier, key: key };
    }

    if (typeof meta.char === "string") {
      var shift = modsSet.has("Shift");
      var text = shift && meta.shift ? meta.shift : meta.char;
      var combos = [];
      if (modsSet.has("Ctrl")) combos.push("Ctrl");
      if (modsSet.has("Alt")) combos.push("Alt");
      if (modsSet.has("Super")) combos.push("Super");
      if (combos.length) {
        var base = text === " " ? meta.label || "Space" : text;
        return { kind: "combo", text: combos.join("+") + "+" + base, char: text, key: key };
      }
      return { kind: "char", text: text, char: text, key: key };
    }

    return { kind: "special", text: label || String(key), key: key };
  };

  /* ---------------- keymap ---------------- */

  Engine.prototype.resolveMapped = function (deviceId, mappedKey, modsSet) {
    var key = norm(mappedKey);
    var candidates = this.entries.filter(function (e) {
      return e.key === key;
    });

    var exact = null;
    for (var i = 0; i < candidates.length; i++) {
      var c = candidates[i];
      if (c.mods.length !== modsSet.size) continue;
      if (
        c.mods.every(function (m) {
          return modsSet.has(m);
        })
      ) {
        exact = c;
        break;
      }
    }

    if (exact) return this.applyTarget(exact, modsSet);

    var inexact = candidates
      .filter(function (c) {
        return c.mods.every(function (m) {
          return modsSet.has(m);
        });
      })
      .sort(function (a, b) {
        return b.mods.length - a.mods.length;
      });

    if (inexact.length) return this.applyTarget(inexact[0], modsSet);

    var pass = this.charFor(mappedKey, modsSet);
    pass.rule = null;
    pass.mappedKey = mappedKey;
    return pass;
  };

  Engine.prototype.applyTarget = function (entry, modsSet) {
    var parsed = parseCombo(entry.target);
    var effective = new Set(modsSet);
    parsed.mods.forEach(function (m) {
      effective.add(m);
    });
    var res = this.charFor(parsed.key, effective);
    res.rule = entry;
    res.mappedKey = entry.key;
    return res;
  };

  /* ---------------- 表示用の解決 ---------------- */

  /**
   * 物理キー + 修飾キー集合 → そのキーを押したときに何が出るか。
   * 押し続け（held）の情報も併せて返す。
   */
  Engine.prototype.inspect = function (deviceId, physicalKey, mods) {
    var modsSet = mods instanceof Set ? mods : toSet(mods);
    var entry = this.modmapEntry(deviceId, physicalKey);
    var hold = null;
    var alone = null;
    var mapped;

    if (entry && entry.value && typeof entry.value === "object") {
      hold = entry.value.held;
      alone = entry.value.alone;
      mapped = alone;
    } else if (entry) {
      mapped = entry.value;
    } else {
      mapped = physicalKey;
    }

    if (!hold && modifierFor(mapped)) {
      var mod = modifierFor(mapped);
      return {
        kind: "modifier",
        text: modifierLabel(mod),
        modifier: mod,
        hold: null,
        holdLabel: null,
        holdModifier: null,
        mappedKey: mapped,
        rule: null,
        source: entry ? "modmap" : "raw"
      };
    }

    var res = this.resolveMapped(deviceId, mapped, modsSet);
    res.hold = hold;
    res.holdModifier = hold ? modifierFor(hold) : null;
    res.holdLabel = hold ? modifierLabel(modifierFor(hold) || hold) : null;
    res.source = entry ? "modmap" : "raw";
    res.dual = !!(entry && entry.value && typeof entry.value === "object");
    if (res.dual) res.tapKey = alone;
    return res;
  };

  Engine.prototype.layerMods = function (layerId) {
    var layer = (this.data.layers || []).filter(function (l) {
      return l.id === layerId;
    })[0];
    return toSet(layer ? layer.mods : []);
  };

  Engine.prototype.layer = function (layerId) {
    return (this.data.layers || []).filter(function (l) {
      return l.id === layerId;
    })[0];
  };

  /** 1 レイヤー分の全物理キーを解決した行配列（早見シート用）。 */
  Engine.prototype.layout = function (deviceId, layerId) {
    var mods = this.layerMods(layerId);
    var self = this;
    return (this.data.board || []).map(function (row) {
      return row.map(function (item) {
        var res = self.inspect(deviceId, item.k, mods);
        res.physical = item.k;
        res.w = item.w;
        return res;
      });
    });
  };

  /** ある文字を出す物理キーを探す（練習モードのガイド用）。 */
  Engine.prototype.findChar = function (deviceId, ch) {
    var order = ["base", "shift", "l1", "l2", "ime"];
    for (var i = 0; i < order.length; i++) {
      var mods = this.layerMods(order[i]);
      for (var r = 0; r < this.data.board.length; r++) {
        for (var c = 0; c < this.data.board[r].length; c++) {
          var item = this.data.board[r][c];
          var res = this.inspect(deviceId, item.k, mods);
          if (res.kind === "char" && res.text === ch) {
            return { key: item.k, layer: order[i], result: res };
          }
        }
      }
    }
    return null;
  };

  /* ---------------- 押下状態のステートマシン ---------------- */

  function Sim(engine, deviceId) {
    this.engine = engine;
    this.device = deviceId;
    this.realMods = new Map(); // 物理キー → 修飾キー名
    this.holds = new Map(); // 修飾キー名 → 押されている数（held 由来）
    this.pending = new Map(); // 物理キー → { held, alone, active }
    this.pressed = new Set();
  }

  Sim.prototype.setDevice = function (deviceId) {
    this.device = deviceId;
    this.releaseAll();
  };

  Sim.prototype.releaseAll = function () {
    this.realMods.clear();
    this.holds.clear();
    this.pending.clear();
    this.pressed.clear();
  };

  Sim.prototype.mods = function () {
    var s = new Set();
    this.realMods.forEach(function (v) {
      s.add(v);
    });
    this.holds.forEach(function (_count, name) {
      s.add(name);
    });
    return s;
  };

  /**
   * 表示専用。押し続けている複合キーが「次に確定するレイヤー」も含めた修飾キー集合。
   * free_hold は他のキーを押した時点で確定するが、刻印はその場で先に見せておく。
   */
  Sim.prototype.previewMods = function () {
    var s = this.mods();
    this.pending.forEach(function (p) {
      var mod = modifierFor(p.held);
      if (mod && !p.active) s.add(mod);
    });
    return s;
  };

  Sim.prototype.state = function () {
    var mods = this.previewMods();
    var layers = [];
    if (mods.has("Insert")) layers.push("l1");
    if (mods.has("ScrollLock")) layers.push("l2");
    if (mods.has("Menu")) layers.push("ime");
    if (mods.has("Shift")) layers.push("shift");
    return {
      mods: Array.from(mods),
      layers: layers,
      pressed: Array.from(this.pressed),
      pending: Array.from(this.pending.keys())
    };
  };

  Sim.prototype.activatePending = function () {
    var events = [];
    var self = this;
    this.pending.forEach(function (p, physical) {
      if (p.active) return;
      p.active = true;
      var mod = modifierFor(p.held);
      if (mod) {
        self.holds.set(mod, (self.holds.get(mod) || 0) + 1);
        events.push({ kind: "hold", text: modifierLabel(mod), physical: physical, modifier: mod });
      } else {
        var heldRes = self.engine.resolveMapped(self.device, p.held, self.mods());
        heldRes.physical = physical;
        events.push(heldRes);
      }
    });
    return events;
  };

  Sim.prototype.releaseHold = function (name) {
    var mod = modifierFor(name) || name;
    var n = this.holds.get(mod);
    if (!n) return;
    if (n <= 1) this.holds.delete(mod);
    else this.holds.set(mod, n - 1);
  };

  Sim.prototype.down = function (physicalKey) {
    if (this.pressed.has(physicalKey)) return { state: this.state(), events: [] };
    this.pressed.add(physicalKey);

    var entry = this.engine.modmapEntry(this.device, physicalKey);

    if (entry && entry.value && typeof entry.value === "object") {
      // 複合キー同士も互いを中断させる（例: Alt を押しながら / を押す）。
      // 自分の held は、他のキーが来るまで確定させない。
      var pendingEvents = this.activatePending();
      this.pending.set(physicalKey, { held: entry.value.held, alone: entry.value.alone, active: false });
      return { state: this.state(), events: pendingEvents };
    }

    var events = this.activatePending();

    if (entry && modifierFor(entry.value)) {
      this.realMods.set(physicalKey, modifierFor(entry.value));
      return { state: this.state(), events: events };
    }

    if (!entry && modifierFor(physicalKey)) {
      this.realMods.set(physicalKey, modifierFor(physicalKey));
      return { state: this.state(), events: events };
    }

    var mapped = entry ? entry.value : physicalKey;
    var res = this.engine.resolveMapped(this.device, mapped, this.mods());
    res.physical = physicalKey;
    events.push(res);
    return { state: this.state(), events: events };
  };

  Sim.prototype.up = function (physicalKey) {
    this.pressed.delete(physicalKey);

    var p = this.pending.get(physicalKey);
    if (p) {
      this.pending.delete(physicalKey);
      if (p.active) {
        this.releaseHold(p.held);
        return { state: this.state(), events: [] };
      }
      var res = this.engine.resolveMapped(this.device, p.alone, this.mods());
      res.tap = true;
      res.physical = physicalKey;
      return { state: this.state(), events: [res] };
    }

    if (this.realMods.has(physicalKey)) this.realMods.delete(physicalKey);
    return { state: this.state(), events: [] };
  };

  global.LayoutEngine = Engine;
  global.LayoutSim = Sim;
  global.modifierLabel = modifierLabel;
})(typeof globalThis !== "undefined" ? globalThis : this);
