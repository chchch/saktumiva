// node_modules/on-change/source/constants.js
var e = Symbol("target"), t = Symbol("unsubscribe");
// node_modules/on-change/source/is-builtin.js
function n(e) {
	return e instanceof Date || e instanceof Set || e instanceof Map || e instanceof WeakSet || e instanceof WeakMap || ArrayBuffer.isView(e);
}
// node_modules/on-change/source/is-symbol.js
function r(e) {
	return typeof e == "symbol";
}
// node_modules/on-change/source/path.js
var i = {
	after(e, t) {
		return Array.isArray(e) ? e.slice(t.length) : t === "" ? e : e.slice(t.length + 1);
	},
	concat(e, t) {
		return Array.isArray(e) ? (e = [...e], t && e.push(t), e) : t && t.toString !== void 0 ? (e !== "" && (e += "."), r(t) ? e + t.toString() : e + t) : e;
	},
	initial(e) {
		if (Array.isArray(e)) return e.slice(0, -1);
		if (e === "") return e;
		let t = e.lastIndexOf(".");
		return t === -1 ? "" : e.slice(0, t);
	},
	last(e) {
		if (Array.isArray(e)) return e.at(-1) ?? "";
		if (e === "") return e;
		let t = e.lastIndexOf(".");
		return t === -1 ? e : e.slice(t + 1);
	},
	walk(e, t) {
		if (Array.isArray(e)) for (let n of e) t(n);
		else if (e !== "") {
			let n = 0, r = e.indexOf(".");
			if (r === -1) t(e);
			else for (; n < e.length;) r === -1 && (r = e.length), t(e.slice(n, r)), n = r + 1, r = e.indexOf(".", n);
		}
	},
	get(e, t) {
		return this.walk(t, (t) => {
			e &&= e[t];
		}), e;
	},
	isSubPath(e, t) {
		if (Array.isArray(e)) {
			if (e.length < t.length) return !1;
			for (let n = 0; n < t.length; n++) if (e[n] !== t[n]) return !1;
			return !0;
		}
		return e.length < t.length ? !1 : e === t ? !0 : e.startsWith(t) ? e[t.length] === "." : !1;
	},
	isRootPath(e) {
		return Array.isArray(e) ? e.length === 0 : e === "";
	}
};
// node_modules/on-change/source/is-object.js
function a(e) {
	return Object.prototype.toString.call(e) === "[object Object]";
}
// node_modules/on-change/source/ignore-property.js
function o(e, t, n) {
	if (e.isUnsubscribed || t.ignoreSymbols && r(n) || t.ignoreUnderscores && typeof n == "string" && n.charAt(0) === "_") return !0;
	let i = t.ignoreKeys;
	return i ? Array.isArray(i) ? i.includes(n) : i instanceof Set && i.has(n) : !1;
}
// node_modules/on-change/source/cache.js
var s = class {
	constructor(e) {
		this._equals = e, this._proxyCache = /* @__PURE__ */ new WeakMap(), this._pathCache = /* @__PURE__ */ new WeakMap(), this._allPathsCache = /* @__PURE__ */ new WeakMap(), this.isUnsubscribed = !1;
	}
	_pathsEqual(e, t) {
		return !Array.isArray(e) || !Array.isArray(t) ? e === t : e.length === t.length && e.every((e, n) => e === t[n]);
	}
	_getDescriptorCache() {
		return this._descriptorCache === void 0 && (this._descriptorCache = /* @__PURE__ */ new WeakMap()), this._descriptorCache;
	}
	_getProperties(e) {
		let t = this._getDescriptorCache(), n = t.get(e);
		return n === void 0 && (n = {}, t.set(e, n)), n;
	}
	_getOwnPropertyDescriptor(e, t) {
		if (this.isUnsubscribed) return Reflect.getOwnPropertyDescriptor(e, t);
		let n = this._getProperties(e), r = n[t];
		return r === void 0 && (r = Reflect.getOwnPropertyDescriptor(e, t), n[t] = r), r;
	}
	getProxy(e, t, n, r) {
		if (this.isUnsubscribed) return e;
		let i = r === void 0 ? void 0 : e[r], a = i ?? e;
		this._pathCache.set(a, t);
		let o = this._allPathsCache.get(a);
		o || (o = [], this._allPathsCache.set(a, o)), o.some((e) => this._pathsEqual(e, t)) || o.push(t);
		let s = this._proxyCache.get(a);
		return s === void 0 && (s = i === void 0 ? new Proxy(e, n) : e, this._proxyCache.set(a, s)), s;
	}
	getPath(e) {
		return this.isUnsubscribed ? void 0 : this._pathCache.get(e);
	}
	getAllPaths(e) {
		if (!this.isUnsubscribed) return this._allPathsCache.get(e);
	}
	isDetached(e, t) {
		return !Object.is(e, i.get(t, this.getPath(e)));
	}
	defineProperty(e, t, n) {
		return Reflect.defineProperty(e, t, n) ? (this.isUnsubscribed || (this._getProperties(e)[t] = n), !0) : !1;
	}
	setProperty(e, t, n, r, i) {
		if (!this._equals(i, n) || !(t in e)) {
			let i = !1, a = e;
			for (; a;) {
				let e = Reflect.getOwnPropertyDescriptor(a, t);
				if (e && "set" in e) {
					i = !0;
					break;
				}
				a = Object.getPrototypeOf(a);
			}
			return i ? Reflect.set(e, t, n, r) : Reflect.set(e, t, n);
		}
		return !0;
	}
	deleteProperty(e, t, n) {
		if (Reflect.deleteProperty(e, t)) {
			if (!this.isUnsubscribed) {
				let r = this._getDescriptorCache().get(e);
				r && (delete r[t], this._pathCache.delete(n));
			}
			return !0;
		}
		return !1;
	}
	isSameDescriptor(e, t, n) {
		let r = this._getOwnPropertyDescriptor(t, n);
		return e !== void 0 && r !== void 0 && Object.is(e.value, r.value) && (e.writable || !1) === (r.writable || !1) && (e.enumerable || !1) === (r.enumerable || !1) && (e.configurable || !1) === (r.configurable || !1) && e.get === r.get && e.set === r.set;
	}
	isGetInvariant(e, t) {
		let n = this._getOwnPropertyDescriptor(e, t);
		return n !== void 0 && n.configurable !== !0 && n.writable !== !0;
	}
	unsubscribe() {
		this._descriptorCache = null, this._pathCache = null, this._proxyCache = null, this._allPathsCache = null, this.isUnsubscribed = !0;
	}
}, 
// node_modules/on-change/source/is-array.js
c = Array.isArray;
// node_modules/on-change/source/smart-clone/diff/is-diff-certain.js
function l() {
	return !0;
}
// node_modules/on-change/source/smart-clone/diff/is-diff-arrays.js
function u(e, t) {
	return e === t ? !1 : e.length !== t.length || e.some((e, n) => t[n] !== e);
}
// node_modules/on-change/source/smart-clone/methods/object.js
var d = /* @__PURE__ */ new Set([
	"hasOwnProperty",
	"isPrototypeOf",
	"propertyIsEnumerable",
	"toLocaleString",
	"toString",
	"valueOf"
]), 
// node_modules/on-change/source/smart-clone/methods/array.js
f = /* @__PURE__ */ new Set([
	"concat",
	"includes",
	"indexOf",
	"join",
	"keys",
	"lastIndexOf"
]), p = {
	push: l,
	pop: l,
	shift: l,
	unshift: l,
	copyWithin: u,
	reverse: u,
	sort: u,
	splice: u,
	flat: u,
	fill: u
}, m = /* @__PURE__ */ new Set([
	...d,
	...f,
	...Object.keys(p)
]);
// node_modules/on-change/source/smart-clone/diff/is-diff-sets.js
function h(e, t) {
	if (e === t) return !1;
	if (e.size !== t.size) return !0;
	for (let n of e) if (!t.has(n)) return !0;
	return !1;
}
// node_modules/on-change/source/smart-clone/methods/set.js
var g = [
	"keys",
	"values",
	"entries"
], _ = /* @__PURE__ */ new Set(["has", "toString"]), v = {
	add: h,
	clear: h,
	delete: h,
	forEach: h
}, y = /* @__PURE__ */ new Set([
	..._,
	...Object.keys(v),
	...g
]);
// node_modules/on-change/source/smart-clone/diff/is-diff-maps.js
function b(e, t) {
	if (e === t) return !1;
	if (e.size !== t.size) return !0;
	for (let [n, r] of e) {
		let e = t.get(n);
		if (e !== r || e === void 0 && !t.has(n)) return !0;
	}
	return !1;
}
// node_modules/on-change/source/smart-clone/methods/map.js
var x = /* @__PURE__ */ new Set([..._, "get"]), S = {
	set: b,
	clear: b,
	delete: b,
	forEach: b
}, C = /* @__PURE__ */ new Set([
	...x,
	...Object.keys(S),
	...g
]), 
// node_modules/on-change/source/smart-clone/clone/clone-object.js
w = class {
	constructor(e, t, n, r) {
		this._path = t, this._isChanged = !1, this._clonedCache = /* @__PURE__ */ new Set(), this._hasOnValidate = r, this._changes = r ? [] : null, this.clone = t === void 0 ? e : this._shallowClone(e);
	}
	static isHandledMethod(e) {
		return d.has(e);
	}
	_shallowClone(e) {
		let t = e;
		if (a(e)) t = { ...e };
		else if (c(e) || ArrayBuffer.isView(e)) t = [...e];
		else if (e instanceof Date) t = new Date(e);
		else if (e instanceof Set) t = new Set([...e].map((e) => this._shallowClone(e)));
		else if (e instanceof Map) {
			t = /* @__PURE__ */ new Map();
			for (let [n, r] of e.entries()) t.set(n, this._shallowClone(r));
		}
		return this._clonedCache.add(t), t;
	}
	preferredThisArg(e, t, n, r) {
		return e ? (c(r) ? this._onIsChanged = p[t] : r instanceof Set ? this._onIsChanged = v[t] : r instanceof Map && (this._onIsChanged = S[t]), r) : n;
	}
	update(e, t, n) {
		let r = i.after(e, this._path);
		if (t !== "length") {
			let e = this.clone;
			i.walk(r, (t) => {
				e?.[t] && (this._clonedCache.has(e[t]) || (e[t] = this._shallowClone(e[t])), e = e[t]);
			}), this._hasOnValidate && this._changes.push({
				path: r,
				property: t,
				previous: n
			}), e?.[t] && (e[t] = n);
		}
		this._isChanged = !0;
	}
	undo(e) {
		let t;
		for (let n = this._changes.length - 1; n !== -1; n--) t = this._changes[n], i.get(e, t.path)[t.property] = t.previous;
	}
	isChanged(e, t) {
		return this._onIsChanged === void 0 ? this._isChanged : this._onIsChanged(this.clone, e);
	}
	isPathApplicable(e) {
		return i.isRootPath(this._path) || i.isSubPath(e, this._path);
	}
}, 
// node_modules/on-change/source/smart-clone/clone/clone-array.js
T = class extends w {
	static isHandledMethod(e) {
		return m.has(e);
	}
	undo(e) {
		super.undo(e), e.length = this.clone.length;
	}
}, 
// node_modules/on-change/source/smart-clone/clone/clone-date.js
E = class extends w {
	undo(e) {
		e.setTime(this.clone.getTime());
	}
	isChanged(e, t) {
		return !t(this.clone.valueOf(), e.valueOf());
	}
}, 
// node_modules/on-change/source/smart-clone/clone/clone-set.js
D = class extends w {
	static isHandledMethod(e) {
		return y.has(e);
	}
	undo(e) {
		for (let t of this.clone) e.add(t);
		for (let t of e) this.clone.has(t) || e.delete(t);
	}
}, 
// node_modules/on-change/source/smart-clone/clone/clone-map.js
O = class extends w {
	static isHandledMethod(e) {
		return C.has(e);
	}
	undo(e) {
		for (let [t, n] of this.clone.entries()) e.set(t, n);
		for (let t of e.keys()) this.clone.has(t) || e.delete(t);
	}
}, 
// node_modules/on-change/source/smart-clone/clone/clone-weakset.js
k = class extends w {
	constructor(e, t, n, r) {
		super(void 0, t, n, r), this._argument1 = n[0], this._weakValue = e.has(this._argument1);
	}
	isChanged(e, t) {
		return this._weakValue !== e.has(this._argument1);
	}
	undo(e) {
		this._weakValue && !e.has(this._argument1) ? e.add(this._argument1) : e.delete(this._argument1);
	}
}, 
// node_modules/on-change/source/smart-clone/clone/clone-weakmap.js
A = class extends w {
	constructor(e, t, n, r) {
		super(void 0, t, n, r), this._weakKey = n[0], this._weakHas = e.has(this._weakKey), this._weakValue = e.get(this._weakKey);
	}
	isChanged(e, t) {
		return this._weakValue !== e.get(this._weakKey);
	}
	undo(e) {
		let t = e.has(this._weakKey);
		this._weakHas && !t ? e.set(this._weakKey, this._weakValue) : !this._weakHas && t ? e.delete(this._weakKey) : this._weakValue !== e.get(this._weakKey) && e.set(this._weakKey, this._weakValue);
	}
}, 
// node_modules/on-change/source/smart-clone/smart-clone.js
j = class e {
	constructor(e) {
		this._stack = [], this._hasOnValidate = e;
	}
	static isHandledType(e) {
		return a(e) || c(e) || n(e);
	}
	static isHandledMethod(e, t) {
		return a(e) ? w.isHandledMethod(t) : c(e) ? T.isHandledMethod(t) : e instanceof Set ? D.isHandledMethod(t) : e instanceof Map ? O.isHandledMethod(t) : n(e);
	}
	get isCloning() {
		return this._stack.length > 0;
	}
	start(e, t, n) {
		let r = w;
		c(e) ? r = T : e instanceof Date ? r = E : e instanceof Set ? r = D : e instanceof Map ? r = O : e instanceof WeakSet ? r = k : e instanceof WeakMap && (r = A), this._stack.push(new r(e, t, n, this._hasOnValidate));
	}
	update(e, t, n) {
		this._stack.at(-1).update(e, t, n);
	}
	preferredThisArg(t, n, r) {
		let { name: i } = t, a = e.isHandledMethod(r, i);
		return this._stack.at(-1).preferredThisArg(a, i, n, r);
	}
	isChanged(e, t) {
		return this._stack.at(-1).isChanged(e, t);
	}
	isPartOfClone(e) {
		return this._stack.at(-1).isPathApplicable(e);
	}
	undo(e) {
		this._previousClone !== void 0 && this._previousClone.undo(e);
	}
	stop() {
		return this._previousClone = this._stack.pop(), this._previousClone.clone;
	}
}, 
// node_modules/on-change/source/index.js
M = /* @__PURE__ */ new Set([
	"values",
	"keys",
	"entries"
]), N = /* @__PURE__ */ new Set([
	"indexOf",
	"lastIndexOf",
	"includes"
]), P = {
	equals: Object.is,
	isShallow: !1,
	pathAsArray: !1,
	ignoreSymbols: !1,
	ignoreUnderscores: !1,
	ignoreDetached: !1,
	details: !1
}, F = (e, t) => e === !1 || e === !0 || Array.isArray(e) && e.includes(t), I = (c, l, u = {}) => {
	u = {
		...P,
		...u
	};
	let d = Symbol("ProxyTarget"), { equals: f, isShallow: p, ignoreDetached: m, details: h } = u, g = new s(f), _ = typeof u.onValidate == "function", v = new j(_), y = (e, t, n, r, a) => !_ || v.isCloning || u.onValidate(i.concat(g.getPath(e), t), n, r, a) === !0, b = (e, t, n, r, i) => {
		if (o(g, u, t) || m && g.isDetached(e, c)) return;
		let a = g.getAllPaths(e), s = !v.isCloning && a && a.length > 1 ? a : [g.getPath(e)];
		for (let e of s) x(e, t, n, r, i);
	}, x = (e, t, n, r, a) => {
		v.isCloning && v.isPartOfClone(e) ? v.update(e, t, r) : l(i.concat(e, t), n, r, a);
	}, S = (e) => e !== null && (typeof e == "object" || typeof e == "function") ? e[d] ?? e : e, C = (e, t, n, r) => {
		if (e === null || typeof e != "object" && typeof e != "function" || e instanceof RegExp || e instanceof ArrayBuffer || typeof SharedArrayBuffer < "u" && e instanceof SharedArrayBuffer || n === "constructor" || p && !j.isHandledMethod(t, n) || o(g, u, n) || g.isGetInvariant(t, n) || m && g.isDetached(t, c)) return e;
		r === void 0 && (r = g.getPath(t));
		let a = i.concat(r, n), s = g.getPath(e);
		return s && w(a, s) ? g.getProxy(e, s, E, d) : g.getProxy(e, a, E, d);
	}, w = (e, t) => {
		if (r(e) || e.length <= t.length || Array.isArray(t) && t.length === 0) return !1;
		let n = Array.isArray(e) ? e : e.split("."), i = Array.isArray(t) ? t : t.split(".");
		return n.length <= i.length ? !1 : !i.some((e, t) => e !== n[t]);
	}, T = (t, n, r, a) => {
		var o;
		let s = i.initial(g.getPath(t)), l = j.isHandledMethod(r, t.name), u;
		v.start(r, s, a), u = Array.isArray(r) && N.has(t.name) ? L({
			proxyArray: r,
			methodName: t.name,
			searchElement: a[0],
			fromIndex: a[1],
			getProxyTarget: S
		}) : Reflect.apply(t, v.preferredThisArg(t, n, r), l ? a.map((e) => S(e)) : a);
		let d = v.isChanged(r, f), p = v.stop();
		if (j.isHandledType(u) && l && (n instanceof Map && t.name === "get" && (s = i.concat(s, a[0])), u = g.getProxy(u, s, E)), d) {
			let e = F(h, t.name) ? {
				name: t.name,
				args: a,
				result: u
			} : void 0, n = v.isCloning ? i.initial(s) : s, o = v.isCloning ? i.last(s) : "";
			y(i.get(c, n), o, r, p, e) ? x(n, o, r, p, e) : v.undo(r);
		}
		return (n instanceof Map || n instanceof Set) && typeof (o = u) == "object" && o && typeof o.next == "function" ? (
		// node_modules/on-change/source/wrap-iterator.js
		function(t, n, r, i, a) {
			let o = t?.next;
			if (typeof o != "function") return t;
			if (n.name === "entries") t.next = function() {
				let e = o.call(this);
				return e && e.done === !1 && (e.value[0] = a(e.value[0], n, e.value[0], i), e.value[1] = a(e.value[1], n, e.value[0], i)), e;
			};
			else if (n.name === "values") {
				let s = r[e].keys();
				t.next = function() {
					let e = o.call(this);
					return e && e.done === !1 && (e.value = a(e.value, n, s.next().value, i)), e;
				};
			} else t.next = function() {
				let e = o.call(this);
				return e && e.done === !1 && (e.value = a(e.value, n, e.value, i)), e;
			};
			return t;
		})(u, t, n, s, C) : u;
	}, E = {
		get(i, a, o) {
			if (r(a)) {
				if (a === d || a === e) return i;
				if (a === t && !g.isUnsubscribed && g.getPath(i).length === 0) return g.unsubscribe(), i;
			}
			let s = n(i) ? Reflect.get(i, a) : Reflect.get(i, a, o);
			return C(s, i, a);
		},
		set(e, t, n, r) {
			n = S(n);
			let i = e[d] ?? e, a = i[t];
			if (f(a, n) && t in e) return !0;
			let o = y(e, t, n, a);
			return o && g.setProperty(i, t, n, r, a) ? (b(e, t, e[t], a), !0) : !o;
		},
		defineProperty(e, t, n) {
			if (!g.isSameDescriptor(n, e, t)) {
				let r = e[t];
				if (y(e, t, n.value, r) && g.defineProperty(e, t, n)) {
					let i = Object.hasOwn(n, "value") ? n.value : (() => {
						try {
							return e[t];
						} catch {}
					})();
					b(e, t, i, r);
				}
			}
			return !0;
		},
		deleteProperty(e, t) {
			if (!Reflect.has(e, t)) return !0;
			let n = Reflect.get(e, t), r = y(e, t, void 0, n);
			return r && g.deleteProperty(e, t, n) ? (b(e, t, void 0, n), !0) : !r;
		},
		apply(e, t, n) {
			let r = t?.[d] ?? t;
			if (g.isUnsubscribed) return Reflect.apply(e, r, n);
			if (j.isHandledType(r) && (!a(r) || j.isHandledMethod(r, e.name)) && (typeof e.name == "symbol" || M.has(e.name) || h === !1 || Array.isArray(h) && !h.includes(e.name))) return T(e, t, r, n);
			if (r instanceof Date && j.isHandledMethod(r, e.name)) {
				let t = r.getTime(), a = Reflect.apply(e, r, n), o = r.getTime();
				if (!f(t, o)) {
					let o = g.getPath(r);
					if (F(h, e.name)) {
						let s = {
							name: e.name,
							args: n,
							result: a
						}, l = new Date(t);
						y(i.get(c, o), "", r, l, s) ? x(o, "", r, l, s) : r.setTime(t);
					}
				}
				return a;
			}
			return Reflect.apply(e, t, n);
		}
	}, D = g.getProxy(c, u.pathAsArray ? [] : "", E);
	return l = l.bind(D), _ && (u.onValidate = u.onValidate.bind(D)), D;
}, L = (e) => {
	let { proxyArray: t, methodName: n, searchElement: r, fromIndex: i, getProxyTarget: a } = e, { length: o } = t;
	if (o === 0) return n !== "includes" && -1;
	let s = n === "lastIndexOf", c = i === void 0 ? s ? o - 1 : 0 : Math.trunc(Number(i)) || 0;
	c < 0 ? c = Math.max(0, o + c) : s && (c = Math.min(c, o - 1));
	let l = a(r), u = n === "lastIndexOf", d = u ? -1 : o, f = u ? -1 : 1;
	for (let e = c; u ? e > d : e < d; e += f) {
		let i = t[e];
		if (i === r || a(i) === l) return n === "includes" || e;
	}
	return n !== "includes" && -1;
};
I.target = (t) => t?.[e] ?? t, I.unsubscribe = (e) => e?.[t] ?? e;
// main.js
var R = I;
export { R as default };
