/* Small browser runtime for this site's .dc.html pages (written for this project, not Anthropic's canvas runtime).
   Supports what the pages use: {{ holes }}, <sc-if>, <sc-for>, <dc-import>, onClick/onChange/onKeyDown/onSubmit,
   DCLogic with setState(update, callback), componentDidMount and componentWillUnmount.
   Each render builds a light virtual tree and patches the real DOM in place, so focus, scroll and
   elements added by other scripts (the YouGlish player lives on <body>) are left alone. */
(function () {
  'use strict';
  var SRC = 'src/';
  var SVG = 'http://www.w3.org/2000/svg';
  var HOLE = /\{\{\s*([^}]+?)\s*\}\}/g;
  var defs = {};
  var helmetsDone = {};

  function lookup(scope, path) {
    path = path.trim();
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    if (/^'.*'$/.test(path)) return path.slice(1, -1);
    return path.split('.').reduce(function (o, k) { return o == null ? undefined : o[k]; }, scope);
  }
  function interp(str, scope) { return str.replace(HOLE, function (m, p) { var v = lookup(scope, p); return v == null ? '' : String(v); }); }
  function whole(str) { var m = /^\s*\{\{\s*([^}]+?)\s*\}\}\s*$/.exec(str || ''); return m ? m[1] : null; }

  // ── loading page definitions ──
  function loadDef(name) {
    if (defs[name]) return defs[name];
    defs[name] = fetch(SRC + name, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('Could not load ' + name + ' (' + r.status + ')');
      return r.text();
    }).then(function (txt) {
      var doc = new DOMParser().parseFromString(txt, 'text/html');
      var xdc = doc.querySelector('x-dc');
      var helmet = xdc.querySelector('helmet');
      var scriptEl = Array.prototype.find.call(doc.querySelectorAll('script'), function (s) { return s.type === 'text/x-dc'; });
      var Comp = new Function('DCLogic', scriptEl.textContent + '\n;return Component;')(DCLogic);
      var tpl = Array.prototype.filter.call(xdc.childNodes, function (n) { return n !== helmet; });
      var imports = [];
      txt.replace(/<dc-import[^>]*\sname="([^"]+)"/g, function (m, n) { if (imports.indexOf(n) < 0) imports.push(n); return m; });
      var def = { name: name, Comp: Comp, tpl: tpl, helmet: helmet ? helmet.innerHTML : '' };
      return Promise.all(imports.map(function (n) { return loadDef(n + '.dc.html'); })).then(function (sub) {
        def.subs = sub; defs[name] = def; return def;
      });
    });
    return defs[name];
  }
  function addHelmets(def) {
    (def.subs || []).forEach(addHelmets);
    if (helmetsDone[def.name]) return;
    helmetsDone[def.name] = true;
    var box = document.createElement('div'); box.innerHTML = def.helmet;
    Array.prototype.slice.call(box.childNodes).forEach(function (n) {
      if (n.nodeType !== 1) return;
      if (n.tagName === 'LINK' && document.querySelector('link[href="' + n.getAttribute('href') + '"]')) return;
      document.head.appendChild(n);
    });
  }

  // ── components ──
  var instances = {};       // key → instance
  var fresh = [];           // created during the current render, mounted after the patch
  var afterRender = [];
  var pending = false;

  function DCLogic(props) { this.props = props || {}; this.state = {}; }
  DCLogic.prototype.setState = function (u, cb) {
    var p = typeof u === 'function' ? u(this.state, this.props) : u;
    this.state = Object.assign({}, this.state, p);
    if (typeof cb === 'function') afterRender.push(cb.bind(this));
    schedule();
  };
  DCLogic.prototype.forceUpdate = function (cb) { if (typeof cb === 'function') afterRender.push(cb.bind(this)); schedule(); };

  function schedule() { if (pending) return; pending = true; (window.requestAnimationFrame || setTimeout)(function () { pending = false; render(); }); }

  // ── building the virtual tree ──
  function build(nodes, scope, key, out, seen) {
    for (var i = 0; i < nodes.length; i++) node(nodes[i], scope, key + '.' + i, out, seen);
  }
  function node(n, scope, key, out, seen) {
    if (n.nodeType === 3) { out.push({ text: interp(n.nodeValue, scope) }); return; }
    if (n.nodeType !== 1) return;
    var tag = n.tagName.toLowerCase();
    if (tag === 'sc-for') {
      var list = lookup(scope, whole(n.getAttribute('list'))) || [];
      var as = n.getAttribute('as') || 'item';
      for (var k = 0; k < list.length; k++) {
        var sc = Object.create(scope); sc[as] = list[k]; sc.$index = k;
        build(n.childNodes, sc, key + '[' + k + ']', out, seen);
      }
      return;
    }
    if (tag === 'sc-if') { if (lookup(scope, whole(n.getAttribute('value')))) build(n.childNodes, scope, key, out, seen); return; }
    if (tag === 'dc-import') {
      var name = n.getAttribute('name') + '.dc.html';
      var def = defs[name];
      if (!def || typeof def.then === 'function') return;
      var props = {};
      Array.prototype.forEach.call(n.attributes, function (a) {
        if (a.name === 'name' || a.name.indexOf('hint-') === 0) return;
        var camel = a.name.replace(/-([a-z])/g, function (m, c) { return c.toUpperCase(); });
        var w = whole(a.value); props[camel] = w ? lookup(scope, w) : interp(a.value, scope);
      });
      var ikey = key + '>' + name;
      var inst = instances[ikey];
      if (!inst) { inst = new def.Comp(props); instances[ikey] = inst; fresh.push(inst); }
      inst.props = props;
      seen[ikey] = true;
      build(def.tpl, inst.renderVals(), ikey, out, seen);
      return;
    }
    var v = { tag: tag, ns: n.namespaceURI === SVG ? SVG : null, name: n.tagName, attrs: {}, on: {}, kids: [] };
    Array.prototype.forEach.call(n.attributes, function (a) {
      var w = whole(a.value);
      if (/^on[A-Z]/.test(a.name) || (/^on[a-z]+$/.test(a.name) && w)) {
        var fn = w ? lookup(scope, w) : null;
        var ev = a.name.slice(2).toLowerCase();
        if (ev === 'change' && (tag === 'input' || tag === 'textarea')) ev = 'input';
        if (typeof fn === 'function') v.on[ev] = fn;
        return;
      }
      var val = w ? lookup(scope, w) : interp(a.value, scope);
      if (val === false || val == null) return;
      v.attrs[a.name] = val === true ? '' : String(val);
    });
    build(n.childNodes, scope, key, v.kids, seen);
    out.push(v);
  }

  // ── patching the real DOM ──
  function create(v) {
    if (v.text !== undefined) return document.createTextNode(v.text);
    var el = v.ns ? document.createElementNS(v.ns, v.name) : document.createElement(v.tag);
    update(el, v);
    return el;
  }
  function same(el, v) {
    if (v.text !== undefined) return el.nodeType === 3;
    return el.nodeType === 1 && (v.ns ? el.namespaceURI === SVG && el.tagName === v.name : el.tagName.toLowerCase() === v.tag && el.namespaceURI !== SVG);
  }
  function update(el, v) {
    if (v.text !== undefined) { if (el.nodeValue !== v.text) el.nodeValue = v.text; return; }
    var old = el.__attrs || {};
    Object.keys(old).forEach(function (k) { if (!(k in v.attrs)) el.removeAttribute(k); });
    Object.keys(v.attrs).forEach(function (k) {
      var val = v.attrs[k];
      if (old[k] !== val || !el.hasAttribute(k)) { try { el.setAttribute(k, val); } catch (e) {} }
    });
    el.__attrs = v.attrs;
    if ((v.tag === 'input' || v.tag === 'textarea' || v.tag === 'select') && 'value' in v.attrs && el.value !== v.attrs.value) el.value = v.attrs.value;
    if (v.tag === 'input' && (el.type === 'checkbox' || el.type === 'radio')) el.checked = 'checked' in v.attrs;
    el.__on = v.on;
    el.__bound = el.__bound || {};
    Object.keys(v.on).forEach(function (ev) {
      if (el.__bound[ev]) return;
      el.__bound[ev] = true;
      el.addEventListener(ev, function (e) { var f = el.__on && el.__on[ev]; if (f) f(e); });
    });
    patch(el, v.kids);
  }
  function patch(parent, kids) {
    var cur = parent.firstChild;
    for (var i = 0; i < kids.length; i++) {
      var v = kids[i];
      if (cur && same(cur, v)) { update(cur, v); cur = cur.nextSibling; }
      else { var el = create(v); parent.insertBefore(el, cur); }
    }
    while (cur) { var nx = cur.nextSibling; parent.removeChild(cur); cur = nx; }
  }

  // ── the page ──
  var rootDef = null, rootInst = null, rootEl = null;
  function render() {
    var seen = {};
    var vk = [];
    build(rootDef.tpl, rootInst.renderVals(), 'r', vk, seen);
    patch(rootEl, vk);
    Object.keys(instances).forEach(function (k) {
      if (seen[k]) return;
      var inst = instances[k]; delete instances[k];
      try { if (inst.componentWillUnmount) inst.componentWillUnmount(); } catch (e) { console.error(e); }
    });
    var mount = fresh; fresh = [];
    mount.forEach(function (inst) { try { if (inst.componentDidMount) inst.componentDidMount(); } catch (e) { console.error(e); } });
    var cbs = afterRender; afterRender = [];
    cbs.forEach(function (f) { try { f(); } catch (e) { console.error(e); } });
  }

  function start() {
    var me = document.currentScript || document.querySelector('script[data-page]');
    var page = me.getAttribute('data-page');
    rootEl = document.getElementById('root');
    loadDef(page).then(function (def) {
      rootDef = def;
      addHelmets(def);
      rootInst = new def.Comp({});
      fresh = [rootInst];
      render();
      document.documentElement.classList.add('dc-ready');
    }).catch(function (err) {
      console.error(err);
      rootEl.textContent = 'تعذّر تحميل الصفحة. حدّث الصفحة وحاول مرة ثانية. · The page could not load. Please refresh.';
    });
  }
  window.DCLogic = DCLogic;
  start();
})();
