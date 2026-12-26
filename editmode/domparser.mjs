// node_modules/@thednp/domparser/dist/util-DAXAxFUn.js
var e = Object.assign(Object.create(null), {
	amp: "&",
	apos: "'",
	gt: ">",
	lt: "<",
	quot: "\""
}), t = /^#(?:[0-9]+|[xX][0-9a-fA-F]+)$/, n = (n) => {
	if (!n.includes("&")) return n;
	let r = "", i = 0, a = n.indexOf("&");
	for (; a >= 0;) {
		let o = n.indexOf(";", a + 1);
		if (o < 0 || o - a > 32) {
			a = n.indexOf("&", a + 1);
			continue;
		}
		let s = n.slice(a + 1, o), c;
		if (s.charCodeAt(0) === 35) {
			if (!t.test(s)) {
				a = n.indexOf("&", a + 1);
				continue;
			}
			let e = s[1] === "x" || s[1] === "X" ? Number.parseInt(s.slice(2), 16) : Number.parseInt(s.slice(1), 10);
			c = e === 0 || e >= 55296 && e <= 57343 || e > 1114111 ? "�" : String.fromCodePoint(e);
		} else c = e[s];
		c === void 0 ? a = n.indexOf("&", a + 1) : (r += n.slice(i, a) + c, i = o + 1, a = n.indexOf("&", i));
	}
	return i === 0 ? n : r + n.slice(i);
}, r = /* @__PURE__ */ new Uint8Array(256);
for (let e of [
	9,
	10,
	11,
	12,
	13,
	32,
	160
]) r[e] = 1;
var i = (e) => e < 256 ? r[e] === 1 : e === 5760 || e >= 8192 && e <= 8202 || e === 8232 || e === 8233 || e === 8239 || e === 8287 || e === 12288 || e === 65279, a = (e, t = !1) => {
	let r = {}, a = e.length, o = 0;
	for (; o < a && !i(e.charCodeAt(o));) o++;
	if (o >= a) return r;
	for (; o < a;) {
		for (; o < a && i(e.charCodeAt(o));) o++;
		if (o >= a) break;
		let s = o;
		for (; o < a;) {
			let t = e.charCodeAt(o);
			if (i(t) || t === 61) break;
			o++;
		}
		if (o === s) {
			o++;
			continue;
		}
		let c = e.slice(s, o), l = "";
		if (o < a && e.charCodeAt(o) === 61) {
			let t = o + 1;
			if (t < a) {
				let n = e.charCodeAt(t);
				if (n === 34 || n === 39) {
					let r = t + 1;
					for (; r < a && e.charCodeAt(r) !== n;) r++;
					r < a && (l = e.slice(t + 1, r), o = r + 1);
				} else if (!i(n)) {
					let n = t;
					for (; n < a;) {
						let t = e.charCodeAt(n);
						if (i(t) || t === 34 || t === 39) break;
						n++;
					}
					l = e.slice(t, n), o = n;
				}
			}
		}
		c !== "/" && (r[c] = t ? n(l) : l);
	}
	return r;
}, o = (e, t) => {
	let { unsafeAttrs: n, decodeEntities: r } = t || {};
	if (!n || n.size === 0) return a(e, r);
	let i = a(e, r), o = {};
	for (let e in i) n.has(s(e)) || (o[e] = i[e]);
	return o;
}, s = (e) => e.toLowerCase(), c = (e) => e.toUpperCase(), l = /* @__PURE__ */ new Map(), u = 512, d = (e) => {
	let t = l.get(e);
	return t || (t = {
		lower: s(e),
		upper: c(e),
		component: e.length > 0 && (e[0] === c(e[0]) || e.includes("-"))
	}, l.size >= u && l.clear(), l.set(e, t)), t;
}, f = (e, t, n) => e.startsWith(t, n), p = (e, t, n) => e.endsWith(t, n), m = (e, t, n) => Object.defineProperty(e, t, n), h = (e, t) => Object.defineProperties(e, t), g = (e) => typeof e == "object" && !!e, _ = (e) => g(e) && "tagName" in e, v = (e) => g(e) && "nodeName" in e, y = (e) => typeof e == "string" || typeof e == "number", b = (e) => e.trim(), x = /* @__PURE__ */ new Set([
	"?xml",
	"area",
	"base",
	"br",
	"col",
	"embed",
	"hr",
	"img",
	"input",
	"link",
	"meta",
	"param",
	"source",
	"track",
	"wbr",
	"path",
	"circle",
	"ellipse",
	"line",
	"rect",
	"use",
	"stop",
	"polygon",
	"polyline"
]), S = {
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	"\"": "&quot;",
	"'": "&#039;"
}, C = (e) => e ? e.replace(/[&<>"']/g, (e) => S[e]) : "", w = "DomParserError:", T = 65536, E = 131072, D = "!doctype", O = /* @__PURE__ */ new Uint8Array(63);
O[34] = 1, O[39] = 1, O[60] = 1, O[61] = 1, O[62] = 1;
var k = /* @__PURE__ */ new Uint8Array(256);
k[9] = 1, k[10] = 1, k[12] = 1, k[13] = 1, k[32] = 1;
var A = (e) => e < 256 && k[e] === 1, j = "script", M = "style", ee = "pre", N = (e, t) => e === t || t >= 97 && t <= 122 && e === t - 32, te = (e, t, n) => {
	if (e.charCodeAt(t + 1) !== 47) return !1;
	for (let r = 0; r < n.length; r++) if (!N(e.charCodeAt(t + 2 + r), n.charCodeAt(r))) return !1;
	let r = t + 2 + n.length;
	if (r >= e.length) return !1;
	let i = e.charCodeAt(r);
	return A(i) || i === 47 || i === 62;
}, ne = (e, t) => {
	let n = 0, r = !1;
	for (let i = t; i < e.length; i++) {
		let t = e.charCodeAt(i);
		if (n) t === n && (n = 0);
		else {
			if (t === 62) return i;
			t === 61 ? r = !0 : t === 34 || t === 39 ? r &&= (n = t, !1) : A(t) || (r = !1);
		}
	}
	return -1;
}, P = (e, t, n = 0) => {
	let r = n + t.length;
	if (e.length < r) return !1;
	for (let r = 0; r < t.length; r++) if (!N(e.charCodeAt(n + r), t.charCodeAt(r))) return !1;
	if (e.length === r) return !0;
	let a = e.charCodeAt(r);
	return i(a) || a === 47 || a === 62;
}, re = (e) => {
	if (e.length < 8) return !1;
	for (let t = 0; t < 8; t++) {
		let n = e.charCodeAt(t), r = D.charCodeAt(t);
		if (n !== r && n !== r - 32) return !1;
	}
	return !0;
}, ie = (e, t = !1) => {
	for (let n = 0; n < e.length; n++) {
		let r = e.charCodeAt(n);
		if (i(r) || t && (r === 47 || r === 62)) return e.slice(0, n);
	}
	return e;
}, ae = (e, t = {}) => {
	let { maxScriptSize: r = E, chunkSize: i = T, preserveWhitespace: a = !1, decodeEntities: o = !1 } = t, s = (e) => o ? n(e) : e, c = [], l = e.length, u = 0, d = 0, f = 0, p = !1, m = !1, h = 0, g = !1, _ = !1, v = !1, y = "", x = 0, S = !1, w = !1;
	for (; x < l && !w;) {
		let t = Math.min(x + i, l), n = t;
		for (let i = x; i < t; i++) {
			let o = e.charCodeAt(i);
			if (v) {
				if (o === 60 && te(e, i, y)) {
					if (i - f < r) {
						let t = e.slice(f, i);
						c.push({
							tokenType: "text",
							value: a ? t : t.trim(),
							isSC: !1
						});
					}
					c.push({
						tokenType: "tag",
						value: e.slice(i + 1, i + y.length + 2),
						isSC: !1
					}), v = !1;
					let t = ne(e, i + y.length + 2);
					if (t < 0) {
						d = l, w = !0;
						break;
					}
					d = t + 1, i = t, n = Math.max(n, t + 1);
				}
			} else if (_) {
				if ((u === 1 ? o === 93 && e.charCodeAt(i - 1) === 93 : o === 45 && e.charCodeAt(i - 1) === 45) && e.charCodeAt(i + 1) === 62) {
					let t = e.slice(d, i + 1), n = u === 1 ? C(t) : t;
					c.push({
						tokenType: "comment",
						value: `<${n.trim()}>`,
						isSC: !1
					}), _ = !1, d = i + 2, i += 1;
				}
			} else {
				if (p) {
					if (m) {
						o === h && (m = !1);
						continue;
					}
					if (o === 61) {
						S = !0;
						continue;
					}
					if (S && (o === 34 || o === 39)) {
						h = o, m = !0, S = !1;
						continue;
					}
					if (o > 62 || !O[o]) {
						A(o) || (S = !1);
						continue;
					}
				}
				if (o === 60 && !m) {
					let t = e.slice(d, i), n = t.trim();
					(n || a) && c.push({
						tokenType: "text",
						value: s(g || a ? t : n),
						isSC: !1
					});
					let r = e.startsWith("!--", i + 1) ? "!--" : e.startsWith("![CDATA[", i + 1) ? "![CDATA[" : "";
					if (r) {
						u = +(r === "![CDATA["), _ = !0, d = i + 1, i += r.length;
						continue;
					}
					p = !0, S = !1, d = i + 1;
				} else if (o === 62 && p) {
					let t = e.slice(d, i), n = t.charCodeAt(0);
					n === 47 ? P(t, ee, 1) && (g = !1) : (n === 112 || n === 80) && P(t, ee) && (g = !0);
					let r = "";
					(n === 115 || n === 83) && (P(t, j) ? r = j : P(t, M) && (r = M)), r && !t.endsWith("/") && (v = !0, y = r, f = i + 1);
					let a = n === 33 && re(t);
					if (t) {
						let e = t.endsWith("/");
						c.push({
							tokenType: a ? "doctype" : "tag",
							value: e ? t.slice(0, -1).trim() : t.trim(),
							isSC: e
						});
					}
					d = i + 1, S = m = p = !1;
				} else if (!p) {
					let n = e.indexOf("<", i);
					if (n < 0) {
						w = !0;
						break;
					}
					if (n >= t) break;
					i = n - 1;
				}
			}
		}
		x = n;
	}
	let D = v ? l - f < r ? e.slice(f) : "" : p && m ? "" : e.slice(d), k = a ? D : b(D);
	return k && c.push({
		tokenType: "text",
		value: v ? k : s(k),
		isSC: !1
	}), c;
}, oe = (() => {
	let e = /* @__PURE__ */ new Map(), t = 0, n = 0, r = () => {
		t += 1;
	}, i = () => {
		n += 1;
	};
	return Object.assign(e, {
		hit: r,
		miss: i,
		getMatchFunction: (t, n = 100) => {
			let a = e.get(t);
			if (a) r();
			else {
				if (i(), e.size >= n) {
					let t = e.keys().next().value;
					e.delete(t);
				}
				let r = t.split(",").map((e) => ce(e.trim()));
				a = (e) => r.some((t) => t.length > 0 && le(e, t)), e.set(t, a);
			}
			return a;
		},
		clear: () => {
			Map.prototype.clear.call(e), n = 0, t = 0;
		},
		getStats: () => ({
			size: e.size,
			hits: t,
			misses: n,
			hitRate: t / (t + n || 1)
		})
	});
})(), se = /(\*|[.#]?[\w-]+|\[[\w-]+(?:[*^$~|]?=[^\]]+)?\])/g, ce = (e) => {
	let t = [], n = e.match(se) ?? [];
	for (let e of n) if (f(e, "#")) t.push({
		type: "#",
		name: "id",
		value: e.slice(1)
	});
	else if (f(e, ".")) t.push({
		type: ".",
		name: "class",
		value: e.slice(1)
	});
	else if (f(e, "[")) {
		let n = e.slice(1, -1), r = n.indexOf("=");
		if (r < 0) t.push({
			type: "[",
			name: n
		});
		else {
			let e = n.slice(0, r), i = "=", a = e.charAt(e.length - 1);
			(a === "*" || a === "^" || a === "$" || a === "~" || a === "|") && (i = a + "=", e = e.slice(0, -1)), t.push({
				type: "[",
				name: e,
				value: n.slice(r + 1).replace(/['"]/g, ""),
				op: i
			});
		}
	} else t.push({
		type: "",
		name: s(e),
		value: e.toUpperCase()
	});
	return t;
}, le = (e, t) => t.every((t) => {
	switch (t.type) {
		case "#": return e.attributes.get("id") === t.value;
		case ".": {
			let n = e.attributes.get("class");
			return n ? (" " + n + " ").includes(" " + t.value + " ") : !1;
		}
		case "[": {
			let n = e.attributes.get(t.name);
			if (n === void 0) return !1;
			if (t.value === void 0) return !0;
			switch (t.op) {
				case "*=": return n.includes(t.value);
				case "^=": return f(n, t.value);
				case "$=": return p(n, t.value);
				case "~=": return (" " + n + " ").includes(" " + t.value + " ");
				case "|=": return n === t.value || f(n, t.value + "-");
				default: return n === t.value;
			}
		}
		default: return t.value === "*" ? e.nodeName.charCodeAt(0) !== 35 : e.nodeName === t.value;
	}
}), ue = (e, t) => oe.getMatchFunction(t)(e), de = /* @__PURE__ */ new Set(/* @__PURE__ */ "ADDRESS.ARTICLE.ASIDE.BLOCKQUOTE.BODY.CAPTION.CENTER.COLGROUP.DETAILS.DIALOG.DD.DIR.DIV.DL.DT.FIELDSET.FIGCAPTION.FIGURE.FOOTER.FORM.FRAMESET.H1.H2.H3.H4.H5.H6.HEAD.HEADER.HGROUP.HR.HTML.LEGEND.LI.LISTING.MAIN.MENU.NAV.NOFRAMES.OL.P.PLAINTEXT.PRE.SEARCH.SECTION.SUMMARY.SCRIPT.STYLE.TABLE.TBODY.TD.TEMPLATE.TFOOT.TH.THEAD.TR.UL".split(".")), F = (e) => _(e) && de.has(e.nodeName), et = (e) => {
	let t = e;
	for (; t;) {
		if (_(t) && (t.nodeName === "PRE" || t.nodeName === "TEXTAREA")) return !0;
		t = t.parentNode;
	}
	return !1;
}, I = (e, t) => {
	let n = [], { children: r } = e;
	for (let e = r.length - 1; e >= 0; e--) n.push(r[e]);
	for (; n.length;) {
		let e = n.pop();
		t.push(e);
		let r = e.children;
		for (let e = r.length - 1; e >= 0; e--) n.push(r[e]);
	}
}, L = Symbol("parent"), R = Symbol("owner"), z = Symbol("registry"), B = Symbol("root"), V = Symbol("tagName"), H = Symbol("attributes"), U = {
	enumerable: !1,
	configurable: !1,
	get() {
		return this[L];
	}
}, tt = {
	enumerable: !1,
	configurable: !1,
	get() {
		return this[R];
	}
}, nt = {
	enumerable: !1,
	configurable: !1,
	get() {
		return rr(this);
	},
	set(e) {
		_(this) ? (this.replaceChildren(), this.appendChild(Y("#text", e))) : this.nodeValue = e;
	}
}, rt = {
	enumerable: !0,
	configurable: !1,
	get() {
		return this.attributes.get("id") ?? "";
	}
}, it = {
	enumerable: !0,
	configurable: !1,
	get() {
		return this.attributes.get("class") ?? "";
	}
}, at = {
	enumerable: !0,
	configurable: !1,
	get() {
		return this[V];
	}
}, ot = {
	enumerable: !0,
	configurable: !1,
	get() {
		return this[H];
	}
}, st = {
	enumerable: !1,
	configurable: !1,
	get() {
		return lr(this);
	}
}, ct = {
	enumerable: !1,
	configurable: !1,
	get() {
		return ar(this, et(this));
	}
}, lt = {
	enumerable: !1,
	configurable: !1,
	get() {
		return et(this);
	}
}, ut = {
	enumerable: !1,
	configurable: !1,
	get() {
		return ur(this);
	}
};
function dt() {
	this.parentNode.removeChild(this);
}
function W(...e) {
	let t = this.parentNode, n = K(this), r = e.map(Z).filter(v), i = t.childNodes.indexOf(this);
	i > -1 && (t.childNodes.splice(i, 0, ...r), r.forEach((e, r) => {
		if (_(e)) {
			let i = t.children.indexOf(this);
			t.children.splice(i + r, 0, e), n?.register(e);
		}
		X(e, t, n);
	}));
}
function en(...e) {
	let t = this.parentNode, n = K(this), r = e.map(Z).filter(v), i = t.childNodes.indexOf(this);
	i > -1 && (t.childNodes.splice(i + 1, 0, ...r), r.forEach((e, r) => {
		if (_(e)) {
			let i = t.children.indexOf(this);
			t.children.splice(i + 1 + r, 0, e), n?.register(e);
		}
		X(e, t, n);
	}));
}
var G = (e) => e[B] === !0, K = (e) => G(e) ? e : e[z], q = (e) => {
	if (G(e)) return e.all;
	let t = [];
	return I(e, t), t;
};
function tn(e, t, n, ...r) {
	return Q.call(this, t, n, ...r);
}
function nn(e) {
	return Y("#comment", e);
}
function rn(e) {
	return Y("#text", e);
}
function an(e) {
	return this.all.find((t) => t.attributes.get("id") === e) ?? null;
}
function on(e) {
	this.all.push(e);
}
function sn(e) {
	let t = this.all.indexOf(e);
	t > -1 && this.all.splice(t, 1);
}
var cn = {
	appendChild: function(e) {
		if (!v(e)) throw Error(`${w} Invalid node.`);
		let t = K(this), n = G(this) ? void 0 : t;
		this.childNodes.push(e), _(e) && (this.children.push(e), t?.register(e)), X(e, this, n);
	},
	append: function(...e) {
		for (let t = 0; t < e.length; t++) this.appendChild(e[t]);
	},
	cleanup: function() {
		this.children.length = 0, this.childNodes.length = 0;
	},
	contains: function(e) {
		if (!e || !_(e)) throw Error("DomError: the childNode parameter must be a valid DOMNode");
		if (this.children.includes(e)) return !0;
		let t = e.parentNode;
		for (; t;) {
			if (t === this) return !0;
			t = t.parentNode;
		}
		return !1;
	},
	removeChild: function(e) {
		if (!e || !v(e)) throw Error("DomError: the childNode parameter must be a valid ChildNode");
		if (_(e)) {
			let t = this.children.indexOf(e);
			t > -1 && this.children.splice(t, 1), nr(e, K(this));
		}
		let t = this.childNodes.indexOf(e);
		t > -1 && this.childNodes.splice(t, 1);
	},
	replaceChildren: function(...e) {
		let t = K(this);
		for (let e = 0; e < this.childNodes.length; e++) nr(this.childNodes[e], t);
		this.childNodes.length = 0, this.children.length = 0, this.append(...e);
	},
	querySelector: function(e) {
		return q(this).find((t) => t.matches(e)) ?? null;
	},
	querySelectorAll: function(e) {
		return q(this).filter((t) => t.matches(e));
	},
	getElementsByTagName: function(e) {
		let t = q(this);
		if (e === "*") return t;
		let n = c(e);
		return t.filter((e) => e.nodeName === n);
	},
	getElementsByClassName: function(e) {
		let t = " " + e + " ";
		return q(this).filter((e) => {
			let n = e.attributes.get("class");
			return n ? (" " + n + " ").includes(t) : !1;
		});
	}
}, ln = Object.assign(Object.create(cn), {
	matches: function(e) {
		return ue(this, e);
	},
	hasAttribute: function(e) {
		return this.attributes.has(e);
	},
	getAttribute: function(e) {
		return this.attributes.get(e) ?? null;
	},
	setAttribute: function(e, t) {
		this.attributes.set(e, t);
	},
	removeAttribute: function(e) {
		this.attributes.delete(e);
	},
	hasAttributeNS: function(e, t) {
		return this.attributes.has(t);
	},
	getAttributeNS: function(e, t) {
		return this.attributes.get(t) ?? null;
	},
	setAttributeNS: function(e, t, n) {
		this.attributes.set(t, n);
	},
	removeAttributeNS: function(e, t) {
		this.attributes.delete(t);
	},
	closest: function(e) {
		if (!e) throw Error("DomError: selector must be a string");
		if (this.matches(e)) return this;
		let t = this.parentNode;
		for (; t && t.nodeName !== "#document";) {
			if (t.matches(e)) return t;
			t = t.parentNode;
		}
		return null;
	},
	remove: dt,
	before: W,
	after: en
});
Object.defineProperties(ln, {
	textContent: nt,
	parentNode: U,
	parentElement: U,
	ownerDocument: tt,
	innerHTML: st,
	innerText: ct,
	outerHTML: ut,
	preformatted: lt
});
var un = Object.assign(Object.create(null), {
	remove: dt,
	before: W,
	after: en
});
Object.defineProperties(un, {
	textContent: nt,
	parentNode: U,
	parentElement: U,
	ownerDocument: tt,
	preformatted: lt
});
var dn = {
	enumerable: !0,
	configurable: !1,
	get() {
		return this.children.find((e) => e.nodeName === "HTML");
	}
}, er = {
	enumerable: !0,
	configurable: !1,
	get() {
		return this.children.find((e) => e.nodeName === "HTML")?.children.find((e) => e.nodeName === "HEAD");
	}
}, tr = {
	enumerable: !0,
	configurable: !1,
	get() {
		return this.children.find((e) => e.nodeName === "HTML")?.children.find((e) => e.nodeName === "BODY");
	}
}, nr = (e, t) => {
	if (!_(e) || !t) return;
	let n = [e];
	I(e, n);
	for (let e = 0; e < n.length; e++) n[e].cleanup(), t.deregister(n[e]);
}, rr = (e) => {
	let t = [], n = [{
		kind: "node",
		node: e
	}];
	for (; n.length;) {
		let e = n.pop();
		if (e.kind === "raw") {
			t.push(e.value);
			continue;
		}
		let r = e.node;
		if (!_(r)) {
			t.push(r.nodeValue);
			continue;
		}
		if (r.nodeName === "BR") {
			t.push("\n");
			continue;
		}
		let { childNodes: i } = r;
		if (!i.length) continue;
		let a = [], o = !1, s = !0;
		for (let e = 0; e < i.length; e++) {
			let t = i[e];
			if (t.nodeName === "#comment") continue;
			let n = F(t);
			!s && (o || n) && a.push({
				kind: "raw",
				value: "\n"
			}), a.push({
				kind: "node",
				node: t
			}), o = n, s = !1;
		}
		for (let e = a.length - 1; e >= 0; e--) n.push(a[e]);
	}
	return t.join("");
}, ir = (e) => e.replace(/\s+/g, " "), J = (e) => e.replace(/[^\S\n]+$/, ""), ar = (e, t) => {
	let n = t || e.nodeName === "PRE" || e.nodeName === "TEXTAREA", r = "", i = [{
		kind: "node",
		node: e,
		preserve: t
	}];
	for (; i.length;) {
		let e = i.pop();
		if (e.kind === "sep") {
			(r = J(r)) && !r.endsWith("\n") && (r += "\n");
			continue;
		}
		if (e.kind === "trim") {
			r = J(r);
			continue;
		}
		if (e.kind === "text") {
			let t = e.keep ? e.value : ir(e.value);
			r += !e.keep && (!r || r.endsWith("\n")) ? t.replace(/^\s+/, "") : t;
			continue;
		}
		let { childNodes: t, nodeName: n } = e.node;
		if (n === "SCRIPT" || n === "STYLE") continue;
		if (n === "BR") {
			r += "\n";
			continue;
		}
		if (!t.length) continue;
		let a = e.preserve || n === "PRE" || n === "TEXTAREA", o = [], s = !1, c = !0;
		for (let e = 0; e < t.length; e++) {
			let n = t[e];
			if (n.nodeName === "#comment" || _(n) && (n.nodeName === "SCRIPT" || n.nodeName === "STYLE")) continue;
			let r = F(n);
			!a && !c && (s || r) && o.push({ kind: "sep" }), _(n) ? o.push({
				kind: "node",
				node: n,
				preserve: a
			}) : o.push({
				kind: "text",
				value: n.nodeValue,
				keep: a
			}), s = r, c = !1;
		}
		a || o.push({ kind: "trim" });
		for (let e = o.length - 1; e >= 0; e--) i.push(o[e]);
	}
	return n ? r : J(r);
}, or = (e) => e.includes("\"") ? e.replace(/"/g, "&quot;") : e, sr = (e) => e.includes("<") ? e.replace(/</g, "&lt;") : e, cr = (e) => {
	let t = [], n = [e];
	for (; n.length;) {
		let e = n.pop();
		if (e.kind === "raw") {
			t.push(e.value);
			continue;
		}
		if (e.kind === "children") {
			let { node: t, depth: r } = e, { childNodes: i } = t, a = t.nodeName === "SCRIPT" || t.nodeName === "STYLE", o = [], s = !1, c = !0;
			for (let e = 0; e < i.length; e++) {
				let t = i[e];
				if (t.nodeName === "#comment") continue;
				let n = F(t);
				!c && (s || n) && o.push({
					kind: "raw",
					value: "\n"
				}), _(t) ? o.push({
					kind: "node",
					node: t,
					depth: r,
					indented: n
				}) : o.push({
					kind: "raw",
					value: a ? t.nodeValue : sr(t.nodeValue)
				}), s = n, c = !1;
			}
			for (let e = o.length - 1; e >= 0; e--) n.push(o[e]);
			continue;
		}
		let { node: r, depth: i, indented: a } = e, { attributes: o, tagName: s, childNodes: c } = r, l = a && i ? "  ".repeat(i) : "", u = x.has(s), d = 0, f = !1;
		for (let e = 0; e < c.length; e++) {
			let t = c[e];
			t.nodeName !== "#comment" && (d++, F(t) && (f = !0));
		}
		let p = "";
		for (let [e, t] of o) p += ` ${e}="${or(b(t))}"`;
		let m = [{
			kind: "raw",
			value: `${l}<${s}${p}${u ? " /" : ""}>`
		}];
		d && (f && m.push({
			kind: "raw",
			value: "\n"
		}), m.push({
			kind: "children",
			node: r,
			depth: i + 1
		}), f && m.push({
			kind: "raw",
			value: `
${l}`
		})), m.push({
			kind: "raw",
			value: u ? "" : `</${s}>`
		});
		for (let e = m.length - 1; e >= 0; e--) n.push(m[e]);
	}
	return t.join("");
}, lr = (e, t = 0) => cr({
	kind: "children",
	node: e,
	depth: t
}), ur = (e, t = 0, n = !0) => cr({
	kind: "node",
	node: e,
	depth: t,
	indented: n
});
function Y(e, t) {
	let n = Object.create(un);
	return n.nodeName = e, n.nodeValue = t, n;
}
function X(e, t, n) {
	let r = e;
	r[L] = t, r[R] = n, r[z] === void 0 && n && (r[z] = n);
}
function dr(e, ...t) {
	let n = e === "#document", r = this && this.nodeName === "#document" ? this : void 0, i = Object.create(n ? cn : ln);
	if (i.nodeName = e, i.childNodes = [], i.children = [], i[B] = n, i[R] = r, i[z] = n ? i : r, n) {
		let e = i;
		e.all = [], e.createElement = Q, e.createElementNS = tn, e.createComment = nn, e.createTextNode = rn, e.getElementById = an, h(e, {
			documentElement: dn,
			head: er,
			body: tr,
			register: {
				enumerable: !1,
				value: on
			},
			deregister: {
				enumerable: !1,
				value: sn
			}
		});
	}
	return t?.length && i.append(...t), i;
}
var Z = (e) => {
	if (y(e)) {
		let t = String(e);
		return t.startsWith("<!--") ? Y("#comment", t) : Y("#text", t);
	}
	return e;
};
function Q(e, t, ...n) {
	let r = [], i = /* @__PURE__ */ new Map();
	if (t) {
		if (g(t) && !v(t)) {
			let e = t, n = Object.keys(e);
			for (let t = 0; t < n.length; t++) i.set(n[t], e[n[t]]);
		} else r.push(Z(t));
	}
	for (let e = 0; e < n.length; e++) {
		let t = Z(n[e]);
		v(t) && r.push(t);
	}
	let a = dr.call(this, c(e), ...r);
	a[V] = e, a[H] = i;
	let o = i.get("charset");
	return e === "meta" && o && (this.charset = c(o)), m(a, "tagName", at), m(a, "attributes", ot), m(a, "id", rt), m(a, "className", it), a;
}
var ei = () => dr.call(null, "#document"), $ = 10, ti = (e) => {
	switch (e.type) {
		case "implicit-close": return `Implicitly closed <${e.tag}>.`;
		case "discard-closer": return `Discarded closing tag </${e.tag}>.`;
		case "unclosed-eof": return `Implicitly closed <${e.tag}> at the end of the document.`;
		default: return "Discarded a tag without a name.";
	}
}, ni = (e) => {
	if (e && !g(e)) throw Error(`${w} 1st parameter is not an object.`);
	let t = /* @__PURE__ */ new Set(), n = 0, r = /* @__PURE__ */ new Set(), { filterTags: i, filterAttrs: a, onNodeCallback: l, lenient: u, onRepair: p, preserveWhitespace: m, decodeEntities: h } = e || {};
	i?.length && (t = new Set(i.map(s))), a?.length && (r = new Set(a.map(s)));
	let _ = {
		unsafeAttrs: r,
		decodeEntities: h
	};
	return { parseFromString(e) {
		if (e && typeof e != "string") throw Error(`${w} 1st parameter is not a string.`);
		let r = ei(), i = [];
		if (n = 0, !e) return {
			root: r,
			components: [],
			tags: [],
			repairs: i
		};
		let a = [r], g = [], v = [], y = /* @__PURE__ */ new Set(), b = /* @__PURE__ */ new Set(), S = ae(e, {
			preserveWhitespace: m,
			decodeEntities: h
		}), C = S.length, T, E = 0, D = (e) => {
			let r = v[e];
			for (; a.length > r;) a.pop();
			for (let r = g.length - 1; r >= e; --r) t.has(g[r]) && --n;
			g.length = e, v.length = e;
		}, O = (e, t) => {
			let n = {
				type: e,
				tag: s(t)
			};
			i.push(n), p ? p(n) : E < $ && (E++, console.warn(`[domparser] ${ti(n)}`));
		};
		for (let e = 0; e < C; e += 1) {
			let { tokenType: i, value: s, isSC: p } = S[e];
			if (i === "doctype") {
				r.doctype = `<${s}>`;
				continue;
			}
			if (!s && (i === "text" || i === "comment")) continue;
			let m = a[a.length - 1], h = i === "tag", C = h && f(s, "/"), E = h ? ie(C ? s.slice(1) : s, !0) : "";
			if (h && !E) {
				if (!u) throw Error(`${w} Invalid tag name.`);
				O("invalid-tag", s);
				continue;
			}
			let { lower: k, component: A } = d(E), j = p || x.has(k), M = t.has(k);
			if (i === "tag" && !j) {
				if (!C) g.push(k), v.push(a.length), M && (n += 1);
				else {
					let e = g[g.length - 1];
					if (e === k) D(g.length - 1);
					else if (u) {
						let e = g.lastIndexOf(k);
						if (e === -1) {
							O("discard-closer", k);
							continue;
						}
						for (let t = g.length - 1; t > e; --t) O("implicit-close", g[t]);
						D(e);
					} else if (e === void 0) throw Error(`${w} Mismatched closing tag: </${E}>. No open tag found.`);
					else throw Error(`${w} Mismatched closing tag: </${E}>. Expected closing tag for <${e}>.`);
				}
			}
			if (!M && !(n > 0)) {
				if (i === "text" || i === "comment") T = Y(`#${i}`, s), m.append(T);
				else if ((A ? y : b).add(E), !C) {
					let e = o(s, _);
					T = Q.call(r, E, e), m.append(T), l && l(T, m, r);
					let t = e?.charset;
					E === "meta" && t && (r.charset = c(t)), j || a.push(T);
				}
			}
		}
		if (g.length > 0) {
			if (!u) {
				let e = g[g.length - 1];
				throw Error(`${w} Unclosed tag: <${e}>.`);
			}
			for (let e = g.length - 1; e >= 0; --e) O("unclosed-eof", g[e]);
			g.length = 0, v.length = 0;
		}
		return !p && i.length > $ && console.warn(`[domparser] ${i.length - $} further repair(s) were suppressed.`), {
			root: r,
			components: Array.from(y),
			tags: Array.from(b),
			repairs: i
		};
	} };
};
export { ni as default };
