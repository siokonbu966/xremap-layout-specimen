/*!
 * 配列データ — ~/nixos-config/modules/xremap からの写し
 *
 *   default.nix          … 対象デバイス名
 *   modmap.nix           … ベースレイヤー（物理キー → キー）とレイヤー起動キー
 *   keymap.nix           … L1 / L2 / IME の割り当て
 *   virtual_modifiers.nix … Insert / ScrollLock / Menu
 *
 * キー名は xremap（Linux input event）の名前をそのまま使う。
 * サイト側で一切の言い換えをしないため、写し間違い以外の解釈が入らない。
 */
(function (global) {
  "use strict";

  /* modmap / keymap の remap は YAML のマップなので、この順序が優先順位になる。 */
  var data = {
    meta: {
      title: "配列標本",
      subtitle: "xremap の設定から機械的に再現した打鍵結果",
      sourcePath: "~/nixos-config/modules/xremap",
      files: ["default.nix", "modmap.nix", "keymap.nix", "virtual_modifiers.nix"],
      upstream: "https://github.com/xremap/xremap"
    },

    virtualModifiers: ["Insert", "ScrollLock", "Menu"],

    ignoreApps: [
      "steam_app_2777057993",
      "steam_app_4274141638",
      "steam_app_3241660",
      "steam_app_438100"
    ],

    devices: {
      us: {
        id: "us",
        label: "US",
        note: "NuPhy Air60 V2 / Keychron B1 Pro など",
        names: [
          "Keychron Keychron Receiver Keyboard",
          "Keychron B1 Pro Keyboard",
          "NuPhy NuPhy Air60 V2 Keyboard",
          "Nordic Semiconductor NuPhy Air60 V2 Dongle Keyboard",
          "Nordic Semiconductor NuPhy Air60 V2 Dongle"
        ],
        extraKeys: [],
        labelOverrides: {}
      },
      jis: {
        id: "jis",
        label: "JIS",
        note: "Keychron K2",
        names: ["Keychron Keychron K2"],
        extraKeys: ["Muhenkan", "Henkan", "RO"],
        labelOverrides: { BackSlash: "¥" }
      }
    },

    /* ------------------------------------------------------------------ *
     * modmap.nix （定義順 = 優先順）
     * ------------------------------------------------------------------ */
    modmap: [
      {
        name: "default",
        device: null,
        remap: {
          Shift_L: "z",
          a: "e",
          w: "l",
          x: "c",
          e: "u",
          c: "v",
          r: "f",
          v: "Comma",
          g: "Minus",
          m: "g",
          i: "w",
          Comma: "d",
          o: "r",
          p: "y",
          Semicolon: "s",
          Apostrophe: "h",
          CapsLock: "q",
          Dot: "m",

          b: "Alt_R",
          n: "Ctrl_L",
          h: "Shift_L",
          t: "Kp0",

          f: "o",
          d: "a",
          s: "i",

          l: "n",
          k: "t",
          j: "k",

          Slash: { held: "Menu", alone: "j", free_hold: true },
          z: { held: "Menu", alone: "x", free_hold: true }
        }
      },
      {
        name: "JIS",
        device: "jis",
        remap: {
          RO: "b",
          Backslash: "p",
          Muhenkan: "Enter",

          Space: { held: "Insert", alone: "Backspace", free_hold: true },
          Henkan: { held: "ScrollLock", alone: "Space", free_hold: true }
        }
      },
      {
        name: "US",
        device: "us",
        remap: {
          Shift_R: "b",
          Enter: "p",
          Delete: "Print",

          Space: { held: "Insert", alone: "Backspace", free_hold: true },
          Alt_R: { held: "ScrollLock", alone: "Space", free_hold: true },
          Alt_L: { held: "Alt_L", alone: "Enter", free_hold: true }
        }
      }
    ],

    /* ------------------------------------------------------------------ *
     * keymap.nix （定義順 = 優先順）
     * ------------------------------------------------------------------ */
    keymap: [
      {
        name: "steam-mouse",
        layer: null,
        appOnly: ["steam_app_4274141638"],
        note: "マウスのサイドボタン。アプリ限定なのでこのサイトの打鍵再現には含めない。",
        remap: {
          BTN_SIDE: "l",
          BTN_EXTRA: "m",
          BTN_BACK: "l",
          BTN_FORWARD: "m"
        }
      },
      {
        name: "L1",
        layer: "Insert",
        label: "L1 数字・記号",
        remap: {
          "Insert-z": "SHIFT-4", // $
          "Insert-e": "0",
          "Insert-x": "7",
          "Insert-l": "1",
          "Insert-i": "4",
          "Insert-c": "8",
          "Insert-u": "2",
          "Insert-a": "5",
          "Insert-v": "9",
          "Insert-f": "3",
          "Insert-o": "6",
          "Insert-Comma": "Dot", // .
          "Insert-k": "Shift-6", // ^
          "Insert-g": "Shift-Minus", // _
          "Insert-w": "Shift-Comma", // <
          "Insert-t": "Shift-Equal", // +
          "Insert-d": "Shift-1", // !
          "Insert-r": "Equal", // =
          "Insert-n": "Minus", // -
          "Insert-m": "Shift-Slash", // ?
          "Insert-y": "Shift-dot", // >
          "Insert-s": "Kpasterisk", // *
          "Insert-j": "Shift-Semicolon", // ;
          "Insert-b": "Semicolon", // :
          "Insert-h": "Slash", // /
          "Insert-p": "Shift-5", // %
          "Insert-q": "Shift-Grave" // ~
        }
      },
      {
        name: "L2",
        layer: "ScrollLock",
        label: "L2 記号・操作",
        remap: {
          "ScrollLock-z": "BackSlash", // ¥ \
          "ScrollLock-e": "Shift-3", // #
          "ScrollLock-x": "Shift-LeftBrace", // {
          "ScrollLock-l": "LeftBrace", // [
          "ScrollLock-i": "Shift-9", // (
          "ScrollLock-c": "Grave", // `
          "ScrollLock-u": "Shift-Apostrophe", // "
          "ScrollLock-a": "Apostrophe", // '
          "ScrollLock-v": "Shift-RightBrace", // }
          "ScrollLock-f": "RightBrace", // ]
          "ScrollLock-o": "Shift-0", // )
          "ScrollLock-q": "Shift-2", // @
          "ScrollLock-Comma": "Shift-BackSlash", // |
          "ScrollLock-Minus": "Shift-7", // &
          "ScrollLock-k": "VolumeUp",
          "ScrollLock-g": "VolumeDown",
          "ScrollLock-w": "Esc",
          "ScrollLock-t": "Left",
          "ScrollLock-r": "Up",
          "ScrollLock-n": "Down",
          "ScrollLock-s": "Right",
          "ScrollLock-j": "NextSong", // 先送り
          "ScrollLock-m": "StopCD", // 停止
          "ScrollLock-d": "PreviousSong", // 一曲戻る
          "ScrollLock-LeftBrace": "CapsLock"
        }
      },
      {
        name: "other",
        layer: null,
        label: "その他",
        remap: {
          Kp0: "Shift-Equal", // +
          "Menu-c": "C-Space", // IME: us
          "Menu-m": "C-Hiragana" // IME: jp
        }
      }
    ],

    /* ------------------------------------------------------------------ *
     * 物理キーボード（60% / ANSI の並び。w はキー幅）
     * ------------------------------------------------------------------ */
    board: [
      [
        { k: "Grave", w: 1 },
        { k: "1", w: 1 },
        { k: "2", w: 1 },
        { k: "3", w: 1 },
        { k: "4", w: 1 },
        { k: "5", w: 1 },
        { k: "6", w: 1 },
        { k: "7", w: 1 },
        { k: "8", w: 1 },
        { k: "9", w: 1 },
        { k: "0", w: 1 },
        { k: "Minus", w: 1 },
        { k: "Equal", w: 1 },
        { k: "Backspace", w: 2 }
      ],
      [
        { k: "Tab", w: 1.5 },
        { k: "q", w: 1 },
        { k: "w", w: 1 },
        { k: "e", w: 1 },
        { k: "r", w: 1 },
        { k: "t", w: 1 },
        { k: "y", w: 1 },
        { k: "u", w: 1 },
        { k: "i", w: 1 },
        { k: "o", w: 1 },
        { k: "p", w: 1 },
        { k: "LeftBrace", w: 1 },
        { k: "RightBrace", w: 1 },
        { k: "BackSlash", w: 1.5 }
      ],
      [
        { k: "CapsLock", w: 1.75 },
        { k: "a", w: 1 },
        { k: "s", w: 1 },
        { k: "d", w: 1 },
        { k: "f", w: 1 },
        { k: "g", w: 1 },
        { k: "h", w: 1 },
        { k: "j", w: 1 },
        { k: "k", w: 1 },
        { k: "l", w: 1 },
        { k: "Semicolon", w: 1 },
        { k: "Apostrophe", w: 1 },
        { k: "Enter", w: 2.25 }
      ],
      [
        { k: "Shift_L", w: 2.25 },
        { k: "z", w: 1 },
        { k: "x", w: 1 },
        { k: "c", w: 1 },
        { k: "v", w: 1 },
        { k: "b", w: 1 },
        { k: "n", w: 1 },
        { k: "m", w: 1 },
        { k: "Comma", w: 1 },
        { k: "Dot", w: 1 },
        { k: "Slash", w: 1 },
        { k: "Shift_R", w: 2.75 }
      ],
      [
        { k: "Ctrl_L", w: 1.35 },
        { k: "Super_L", w: 1.35 },
        { k: "Alt_L", w: 1.35 },
        { k: "Space", w: 6.1 },
        { k: "Alt_R", w: 1.35 },
        { k: "Super_R", w: 1.35 },
        { k: "Menu", w: 1.35 }
      ]
    ],

    /* ------------------------------------------------------------------ *
     * キー名 → 表示
     *   char   … 打鍵で出る文字（US 配列の刻印）
     *   shift  … Shift 併用時の文字
     *   label  … 文字を持たないキーの表示
     *   wide   … キーキャップ上で小さめに出す
     * ------------------------------------------------------------------ */
    keys: {
      a: { char: "a", shift: "A" },
      b: { char: "b", shift: "B" },
      c: { char: "c", shift: "C" },
      d: { char: "d", shift: "D" },
      e: { char: "e", shift: "E" },
      f: { char: "f", shift: "F" },
      g: { char: "g", shift: "G" },
      h: { char: "h", shift: "H" },
      i: { char: "i", shift: "I" },
      j: { char: "j", shift: "J" },
      k: { char: "k", shift: "K" },
      l: { char: "l", shift: "L" },
      m: { char: "m", shift: "M" },
      n: { char: "n", shift: "N" },
      o: { char: "o", shift: "O" },
      p: { char: "p", shift: "P" },
      q: { char: "q", shift: "Q" },
      r: { char: "r", shift: "R" },
      s: { char: "s", shift: "S" },
      t: { char: "t", shift: "T" },
      u: { char: "u", shift: "U" },
      v: { char: "v", shift: "V" },
      w: { char: "w", shift: "W" },
      x: { char: "x", shift: "X" },
      y: { char: "y", shift: "Y" },
      z: { char: "z", shift: "Z" },
      "1": { char: "1", shift: "!" },
      "2": { char: "2", shift: "@" },
      "3": { char: "3", shift: "#" },
      "4": { char: "4", shift: "$" },
      "5": { char: "5", shift: "%" },
      "6": { char: "6", shift: "^" },
      "7": { char: "7", shift: "&" },
      "8": { char: "8", shift: "*" },
      "9": { char: "9", shift: "(" },
      "0": { char: "0", shift: ")" },
      Grave: { char: "`", shift: "~" },
      Minus: { char: "-", shift: "_" },
      Equal: { char: "=", shift: "+" },
      LeftBrace: { char: "[", shift: "{" },
      RightBrace: { char: "]", shift: "}" },
      BackSlash: { char: "\\", shift: "|" },
      Backslash: { char: "\\", shift: "|" },
      Semicolon: { char: ";", shift: ":" },
      Apostrophe: { char: "'", shift: '"' },
      Comma: { char: ",", shift: "<" },
      Dot: { char: ".", shift: ">" },
      Slash: { char: "/", shift: "?" },
      Space: { char: " ", label: "Space", wide: true },
      Tab: { label: "Tab", wide: true },
      Enter: { label: "Enter", wide: true },
      Esc: { label: "Esc", wide: true },
      Backspace: { label: "BS", wide: true },
      Delete: { label: "Del", wide: true },
      Insert: { label: "Ins", wide: true },
      Print: { label: "Print", wide: true },
      CapsLock: { label: "Caps", wide: true },
      ScrollLock: { label: "ScrLk", wide: true },
      Menu: { label: "Menu", wide: true },
      Left: { label: "←" },
      Right: { label: "→" },
      Up: { label: "↑" },
      Down: { label: "↓" },
      Home: { label: "Home", wide: true },
      End: { label: "End", wide: true },
      VolumeUp: { label: "Vol+", wide: true },
      VolumeDown: { label: "Vol−", wide: true },
      NextSong: { label: "Next", wide: true },
      PreviousSong: { label: "Prev", wide: true },
      StopCD: { label: "Stop", wide: true },
      Hiragana: { label: "かな", wide: true },
      Muhenkan: { label: "無変換", wide: true },
      Henkan: { label: "変換", wide: true },
      RO: { char: "ろ", shift: "ろ", wide: true },
      Kp0: { char: "0", shift: "0" },
      Kpasterisk: { char: "*", shift: "*" },
      Shift_L: { modifier: "Shift", label: "Shift", wide: true },
      Shift_R: { modifier: "Shift", label: "Shift", wide: true },
      Ctrl_L: { modifier: "Ctrl", label: "Ctrl", wide: true },
      Ctrl_R: { modifier: "Ctrl", label: "Ctrl", wide: true },
      Alt_L: { modifier: "Alt", label: "Alt", wide: true },
      Alt_R: { modifier: "Alt", label: "Alt", wide: true },
      Super_L: { modifier: "Super", label: "Super", wide: true },
      Super_R: { modifier: "Super", label: "Super", wide: true }
    },

    /* レイヤー表示（早見シート・状態ランプ）
       Shift と IME は配列の段ではなく修飾キーの扱いなので、一覧には出さない。 */
    layers: [
      { id: "base", label: "Base", detail: "そのまま", mods: [], release: "" },
      { id: "shift", label: "Shift", detail: "h を押しながら", mods: ["Shift"], release: "h", shown: false },
      { id: "l1", label: "L1", detail: "Space を押しながら", mods: ["Insert"], release: "Space" },
      { id: "l2", label: "L2", detail: "Alt を押しながら", mods: ["ScrollLock"], release: "Alt" },
      { id: "ime", label: "IME", detail: "z か / を押しながら", mods: ["Menu"], release: "z / /", shown: false }
    ],

    /* 長押しでレイヤーに入るキーの説明 */
    dualRoleNotes: {
      Insert: "数字と記号のレイヤー",
      ScrollLock: "記号と操作のレイヤー",
      Menu: "IME 切り替え（Menu 修飾）",
      Shift: "Shift（大文字と記号）",
      Alt: "Alt を押している間",
      Ctrl: "Ctrl を押している間"
    }
  };

  global.LAYOUT_DATA = data;
})(typeof globalThis !== "undefined" ? globalThis : this);
