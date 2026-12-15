var M = typeof globalThis < "u" ? globalThis : typeof window < "u" ? window : typeof global < "u" ? global : typeof self < "u" ? self : {};
function j(p) {
  return p && p.__esModule && Object.prototype.hasOwnProperty.call(p, "default") ? p.default : p;
}
var O = { exports: {} }, S = { exports: {} };
(function(p, m) {
  Object.defineProperty(m, "__esModule", { value: !0 }), m.ParsingError = void 0;
  class h extends Error {
    constructor(o, l) {
      super(o), this.cause = l;
    }
  }
  m.ParsingError = h;
  let r;
  function g() {
    return E(!1) || P() || b() || T() || x();
  }
  function y() {
    return e(/\s*/), E(!0) || b() || C() || x();
  }
  function s() {
    const t = x(), o = [];
    let l, u = y();
    for (; u; ) {
      if (u.node.type === "Element") {
        if (l)
          throw new Error("Found multiple root nodes");
        l = u.node;
      }
      u.excluded || o.push(u.node), u = y();
    }
    if (!l)
      throw new h("Failed to parse XML", "Root Element not found");
    if (r.xml.length !== 0)
      throw new h("Failed to parse XML", "Not Well-Formed XML");
    return {
      declaration: t ? t.node : null,
      root: l,
      children: o
    };
  }
  function x() {
    const t = e(/^<\?([\w-:.]+)\s*/);
    if (!t)
      return;
    const o = {
      name: t[1],
      type: "ProcessingInstruction",
      content: ""
    }, l = r.xml.indexOf("?>");
    if (l > -1)
      o.content = r.xml.substring(0, l).trim(), r.xml = r.xml.slice(l);
    else
      throw new h("Failed to parse XML", "ProcessingInstruction closing tag not found");
    return e(/\?>/), {
      excluded: r.options.filter(o) === !1,
      node: o
    };
  }
  function E(t) {
    const o = e(/^<([^?!</>\s]+)\s*/);
    if (!o)
      return;
    const l = {
      type: "Element",
      name: o[1],
      attributes: {},
      children: []
    }, u = t ? !1 : r.options.filter(l) === !1;
    for (; !(i() || c(">") || c("?>") || c("/>")); ) {
      const d = w();
      if (d)
        l.attributes[d.name] = d.value;
      else
        return;
    }
    if (e(/^\s*\/>/))
      return l.children = null, {
        excluded: u,
        node: l
      };
    e(/\??>/);
    let f = g();
    for (; f; )
      f.excluded || l.children.push(f.node), f = g();
    if (r.options.strictMode) {
      const d = `</${l.name}>`;
      if (r.xml.startsWith(d))
        r.xml = r.xml.slice(d.length);
      else
        throw new h("Failed to parse XML", `Closing tag not matching "${d}"`);
    } else
      e(/^<\/[\p{L}\p{M}\w\-:.]+\s*>/u);
    return {
      excluded: u,
      node: l
    };
  }
  function C() {
    const t = e(/^<!DOCTYPE\s+\S+\s+SYSTEM[^>]*>/) || e(/^<!DOCTYPE\s+\S+\s+PUBLIC[^>]*>/) || e(/^<!DOCTYPE\s+\S+\s*\[[^\]]*]>/) || e(/^<!DOCTYPE\s+\S+\s*>/);
    if (t) {
      const o = {
        type: "DocumentType",
        content: t[0]
      };
      return {
        excluded: r.options.filter(o) === !1,
        node: o
      };
    }
  }
  function T() {
    if (r.xml.startsWith("<![CDATA[")) {
      const t = r.xml.indexOf("]]>");
      if (t > -1) {
        const o = t + 3, l = {
          type: "CDATA",
          content: r.xml.substring(0, o)
        };
        return r.xml = r.xml.slice(o), {
          excluded: r.options.filter(l) === !1,
          node: l
        };
      }
    }
  }
  function b() {
    const t = e(/^<!--[\s\S]*?-->/);
    if (t) {
      const o = {
        type: "Comment",
        content: t[0]
      };
      return {
        excluded: r.options.filter(o) === !1,
        node: o
      };
    }
  }
  function P() {
    const t = e(/^([^<]+)/);
    if (t) {
      const o = {
        type: "Text",
        content: t[1]
      };
      return {
        excluded: r.options.filter(o) === !1,
        node: o
      };
    }
  }
  function w() {
    const t = e(/([^=]+)\s*=\s*("[^"]*"|'[^']*'|[^>\s]+)\s*/);
    if (t)
      return {
        name: t[1].trim(),
        value: n(t[2].trim())
      };
  }
  function n(t) {
    return t.replace(/^['"]|['"]$/g, "");
  }
  function e(t) {
    const o = r.xml.match(t);
    if (o)
      return r.xml = r.xml.slice(o[0].length), o;
  }
  function i() {
    return r.xml.length === 0;
  }
  function c(t) {
    return r.xml.startsWith(t);
  }
  function a(t, o = {}) {
    t = t.trim();
    const l = o.filter || (() => !0);
    return r = {
      xml: t,
      options: Object.assign(Object.assign({}, o), { filter: l, strictMode: o.strictMode === !0 })
    }, s();
  }
  p.exports = a, m.default = a;
})(S, S.exports);
var _ = S.exports;
(function(p, m) {
  var h = M && M.__importDefault || function(n) {
    return n && n.__esModule ? n : { default: n };
  };
  Object.defineProperty(m, "__esModule", { value: !0 });
  const r = h(_);
  function g(n) {
    if (!n.options.indentation && !n.options.lineSeparator)
      return;
    n.content += n.options.lineSeparator;
    let e;
    for (e = 0; e < n.level; e++)
      n.content += n.options.indentation;
  }
  function y(n) {
    n.content = n.content.replace(/ +$/, "");
    let e;
    for (e = 0; e < n.level; e++)
      n.content += n.options.indentation;
  }
  function s(n, e) {
    n.content += e;
  }
  function x(n, e, i) {
    if (n.type === "Element")
      T(n, e, i);
    else if (n.type === "ProcessingInstruction")
      P(n, e, i);
    else if (typeof n.content == "string")
      E(n.content, e, i);
    else
      throw new Error("Unknown node type: " + n.type);
  }
  function E(n, e, i) {
    if (!i) {
      const c = n.trim();
      (e.options.lineSeparator || c.length === 0) && (n = c);
    }
    n.length > 0 && (!i && e.content.length > 0 && g(e), s(e, n));
  }
  function C(n, e) {
    const i = "/" + n.join("/"), c = n[n.length - 1];
    return e.includes(c) || e.includes(i);
  }
  function T(n, e, i) {
    if (e.path.push(n.name), !i && e.content.length > 0 && g(e), s(e, "<" + n.name), b(e, n.attributes), n.children === null || e.options.forceSelfClosingEmptyTag && n.children.length === 0) {
      const c = e.options.whiteSpaceAtEndOfSelfclosingTag ? " />" : "/>";
      s(e, c);
    } else if (n.children.length === 0)
      s(e, "></" + n.name + ">");
    else {
      const c = n.children;
      s(e, ">"), e.level++;
      let a = n.attributes["xml:space"] === "preserve" || i, t = !1;
      if (!a && e.options.ignoredPaths && (t = C(e.path, e.options.ignoredPaths), a = t), !a && e.options.collapseContent) {
        let o = !1, l = !1, u = !1;
        c.forEach(function(f, d) {
          f.type === "Text" ? (f.content.includes(`
`) ? (l = !0, f.content = f.content.trim()) : (d === 0 || d === c.length - 1) && !i && f.content.trim().length === 0 && (f.content = ""), (f.content.trim().length > 0 || c.length === 1) && (o = !0)) : f.type === "CDATA" ? o = !0 : u = !0;
        }), o && (!u || !l) && (a = !0);
      }
      c.forEach(function(o) {
        x(o, e, i || a);
      }), e.level--, !i && !a && g(e), t && y(e), s(e, "</" + n.name + ">");
    }
    e.path.pop();
  }
  function b(n, e) {
    Object.keys(e).forEach(function(i) {
      if (n.options.attributeQuotes === "single") {
        const c = e[i].replace(/'/g, "&apos;");
        s(n, " " + i + "='" + c + "'");
      } else {
        const c = e[i].replace(/"/g, "&quot;");
        s(n, " " + i + '="' + c + '"');
      }
    });
  }
  function P(n, e, i) {
    !i && e.content.length > 0 && g(e), s(e, "<?" + n.name), s(e, " " + n.content.trim()), s(e, "?>");
  }
  function w(n, e = {}) {
    e.indentation = "indentation" in e ? e.indentation : "    ", e.collapseContent = e.collapseContent === !0, e.lineSeparator = "lineSeparator" in e ? e.lineSeparator : `\r
`, e.whiteSpaceAtEndOfSelfclosingTag = e.whiteSpaceAtEndOfSelfclosingTag === !0, e.throwOnFailure = e.throwOnFailure !== !1, e.attributeQuotes = "attributeQuotes" in e ? e.attributeQuotes : "double";
    try {
      const i = (0, r.default)(n, { filter: e.filter, strictMode: e.strictMode }), c = { content: "", level: 0, options: e, path: [] };
      return i.declaration && P(i.declaration, c, !1), i.children.forEach(function(a) {
        x(a, c, !1);
      }), e.lineSeparator ? c.content.replace(/\r\n/g, `
`).replace(/\n/g, e.lineSeparator) : c.content;
    } catch (i) {
      if (e.throwOnFailure)
        throw i;
      return n;
    }
  }
  w.minify = (n, e = {}) => w(n, Object.assign(Object.assign({}, e), { indentation: "", lineSeparator: "" })), p.exports = w, m.default = w;
})(O, O.exports);
var D = O.exports;
const F = /* @__PURE__ */ j(D);
export {
  F as default
};
