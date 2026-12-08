/* i18n:start — generated from project/i18n/i18n-core.js; edit there, then run the build. */
const HSK_I18N = (function () {
  var LANG_KEY = 'hsk.lang';
  var CACHE_KEY = 'hsk.i18n.v1.';
  var DEFAULT_LANG = 'ar';
  var LANGS = {
    ar: { dir: 'rtl', files: ['./i18n/ar.json', '__AR_ASSET__'], start: 'right', end: 'left' },
    en: { dir: 'ltr', files: ['./i18n/en.json', '__EN_ASSET__'], start: 'left', end: 'right' }
  };
  var SKELETON = {}; // every section/key with '' values, written by the build so a first render never breaks
  var mem = {};
  var merged = {};
  function read(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function write(k, v) { try { window.localStorage.setItem(k, v); } catch (e) {} }
  function saved() { var l = read(LANG_KEY); return LANGS[l] ? l : DEFAULT_LANG; }
  function other(l) { return l === 'ar' ? 'en' : 'ar'; }
  function dict(l) {
    if (!mem[l]) { var c = read(CACHE_KEY + l); if (c) { try { mem[l] = JSON.parse(c); } catch (e) {} } }
    return mem[l] || {};
  }
  // project file first, then the uploaded copy of the same file
  function load(l) {
    var urls = LANGS[l].files.filter(function (u) { return u && u.indexOf('__') !== 0; });
    var tryAt = function (k) {
      return fetch(urls[k], { cache: 'no-cache' })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .catch(function (e) { if (k + 1 < urls.length) return tryAt(k + 1); throw e; });
    };
    return tryAt(0).then(function (d) { mem[l] = d; merged = {}; write(CACHE_KEY + l, JSON.stringify(d)); return d; });
  }
  function deepMerge(a, b) {
    var out = {}, k;
    for (k in a) out[k] = a[k];
    for (k in b) out[k] = (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') ? deepMerge(a[k], b[k]) : b[k];
    return out;
  }
  // The language's strings, with the other language filling any missing key.
  function strings(l) { if (!merged[l]) merged[l] = deepMerge(deepMerge(SKELETON, dict(other(l))), dict(l)); return merged[l]; }
  function lookup(l, key) {
    var v = key.split('.').reduce(function (o, k) { return o && o[k] !== undefined ? o[k] : undefined; }, strings(l));
    return typeof v === 'string' ? v : '';
  }
  function fmt(str, vars) {
    return String(str).replace(/\{(\w+)\}/g, function (m, k) { return vars && vars[k] !== undefined ? vars[k] : m; });
  }
  function digits(l, n) { return l === 'ar' ? String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; }) : String(n); }
  return {
    // call in constructor: adds `lang` to state (from props.lang for child components, else the saved choice)
    init: function (c, propLang) { c.state = Object.assign({ lang: LANGS[propLang] ? propLang : saved(), i18nRev: 0 }, c.state || {}); },
    // call in componentDidMount: loads both dictionaries, follows language changes made in other pages/tabs
    mount: function (c) {
      var l = c.state.lang;
      Promise.all([load(l), load(other(l))]).then(function () { c.setState({ i18nRev: c.state.i18nRev + 1 }); }).catch(function () {});
      c.__i18nStorage = function (e) { if (e.key === LANG_KEY && LANGS[e.newValue] && e.newValue !== c.state.lang) c.setState({ lang: e.newValue }); };
      try { window.addEventListener('storage', c.__i18nStorage); } catch (e) {}
    },
    unmount: function (c) { try { window.removeEventListener('storage', c.__i18nStorage); } catch (e) {} },
    setLang: function (c, l) { if (!LANGS[l]) return; write(LANG_KEY, l); c.setState({ lang: l }); try { document.documentElement.lang = l; document.documentElement.dir = LANGS[l].dir; } catch (e) {} },
    // everything a template needs: s (strings), dir, lang
    ctx: function (c, langOverride) {
      var l = langOverride && LANGS[langOverride] ? langOverride : c.state.lang;
      var self = this;
      try { document.documentElement.lang = l; document.documentElement.dir = LANGS[l].dir; } catch (e) {}
      return {
        lang: l, dir: LANGS[l].dir, isAr: l === 'ar', start: LANGS[l].start, end: LANGS[l].end,
        s: strings(l),
        t: function (key, vars) { return fmt(lookup(l, key), vars); },
        num: function (n) { return digits(l, n); },
        pick: function (pair) { return pair ? (pair[l] !== undefined ? pair[l] : pair[other(l)]) : ''; },
        toggleLang: function () { self.setLang(c, other(l)); }
      };
    }
  };
})();
// ── Shared saves: words, story marks, video clips. One place, every page; per-browser until accounts exist. ──
var HSK_SAVED = (function () {
  var KEYS = { words: 'hsk.words.saved', marks: 'hsk.stories.marks', clips: 'hsk.clips.saved' };
  function get(k, d) { try { var v = JSON.parse(window.localStorage.getItem(KEYS[k]) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function put(k, v) { try { window.localStorage.setItem(KEYS[k], JSON.stringify(v)); } catch (e) {} }
  return {
    // words: { 你好: { py, ar, en, from: 'l1' | 'story' | ..., at } }
    words: function () { return get('words', {}); },
    hasWord: function (zh) { return !!get('words', {})[zh]; },
    toggleWord: function (zh, info) { var w = get('words', {}); if (w[zh]) delete w[zh]; else w[zh] = Object.assign({ at: Date.now() }, info || {}); put('words', w); return !!w[zh]; },
    // story marks: { bm: { id: true }, fav: { id: true } }
    marks: function (dflt) { return get('marks', dflt || { bm: {}, fav: {} }); },
    toggleMark: function (kind, id, dflt) { var m = get('marks', dflt || { bm: {}, fav: {} }); m[kind] = m[kind] || {}; if (m[kind][id]) delete m[kind][id]; else m[kind][id] = true; put('marks', m); return m; },
    // clips: [{ id, q, py, tr, audio, channel, t, pre, post, bg }]
    clips: function () { return get('clips', []); },
    setClips: function (list) { put('clips', list); },
    // re-render a component when saves change in another page or tab
    watch: function (c) { c.__savedWatch = function (e) { for (var k in KEYS) if (e.key === KEYS[k]) { c.setState({ savedRev: (c.state.savedRev || 0) + 1 }); return; } }; try { window.addEventListener('storage', c.__savedWatch); } catch (e) {} },
    unwatch: function (c) { try { window.removeEventListener('storage', c.__savedWatch); } catch (e) {} },
    bump: function (c) { c.setState({ savedRev: (c.state.savedRev || 0) + 1 }); }
  };
})();
/* i18n:end */
