var e = class {
	constructor(e = 16) {
		this.size = 0, this.ids = [], this.data = [], this.views = [], this.version = 0, this.idVersion = 0, this.capacity = Math.max(e, 1), this.parent = new Int32Array(this.capacity), this.firstChild = new Int32Array(this.capacity), this.lastChild = new Int32Array(this.capacity), this.nextSibling = new Int32Array(this.capacity), this.prevSibling = new Int32Array(this.capacity), this.length = new Float64Array(this.capacity), this.value = new Float64Array(this.capacity), this.depth = new Int32Array(this.capacity), this.height = new Int32Array(this.capacity), this.representing = new Int32Array(this.capacity);
	}
	grow() {
		let e = this.capacity * 2, t = (t) => {
			let n = new t.constructor(e);
			return n.set(t), n;
		};
		this.parent = t(this.parent), this.firstChild = t(this.firstChild), this.lastChild = t(this.lastChild), this.nextSibling = t(this.nextSibling), this.prevSibling = t(this.prevSibling), this.length = t(this.length), this.value = t(this.value), this.depth = t(this.depth), this.height = t(this.height), this.representing = t(this.representing), this.capacity = e;
	}
	add(e, t, n) {
		this.size === this.capacity && this.grow();
		let r = this.size++;
		return this.parent[r] = -1, this.firstChild[r] = -1, this.lastChild[r] = -1, this.nextSibling[r] = -1, this.prevSibling[r] = -1, this.length[r] = t, this.value[r] = 1, this.depth[r] = 0, this.height[r] = 0, this.representing[r] = 1, this.ids[r] = e, this.data[r] = n, this.views[r] = void 0, this.version++, r;
	}
	view(e) {
		let t = this.views[e];
		return t === void 0 && (t = Object.create(c.prototype), r(t, this, e)), t;
	}
	link(e, t, n) {
		let { firstChild: r, lastChild: i, nextSibling: a, prevSibling: o } = this;
		if (this.version++, this.parent[e] = t, n === -1) {
			let n = i[t];
			o[e] = n, a[e] = -1, n === -1 ? r[t] = e : a[n] = e, i[t] = e;
		} else {
			let i = o[n];
			o[e] = i, a[e] = n, o[n] = e, i === -1 ? r[t] = e : a[i] = e;
		}
	}
	unlink(e) {
		let t = this.parent[e];
		if (t < 0) return;
		this.version++;
		let { nextSibling: n, prevSibling: r } = this, i = r[e], a = n[e];
		i === -1 ? this.firstChild[t] = a : n[i] = a, a === -1 ? this.lastChild[t] = i : r[a] = i, this.parent[e] = -1, n[e] = -1, r[e] = -1;
	}
	children(e) {
		let t = [];
		for (let n = this.firstChild[e]; n !== -1; n = this.nextSibling[n]) t.push(n);
		return t;
	}
	preorder(e) {
		let t = [], n = [e], { lastChild: r, prevSibling: i } = this;
		for (; n.length;) {
			let e = n.pop();
			t.push(e);
			for (let t = r[e]; t !== -1; t = i[t]) n.push(t);
		}
		return t;
	}
	postorder(e) {
		let t = [], n = [e], { firstChild: r, nextSibling: i } = this;
		for (; n.length;) {
			let e = n.pop();
			t.push(e);
			for (let t = r[e]; t !== -1; t = i[t]) n.push(t);
		}
		return t.reverse();
	}
	reorder(e, t) {
		this.version++;
		let n = -1;
		for (let r of t) this.prevSibling[r] = n, n === -1 ? this.firstChild[e] = r : this.nextSibling[n] = r, n = r;
		n !== -1 && (this.nextSibling[n] = -1), this.lastChild[e] = n;
	}
	isAncestorOrSelf(e, t) {
		for (let n = t; n >= 0; n = this.parent[n]) if (n === e) return !0;
		return !1;
	}
	treeIndex(e) {
		let n = this.index;
		if (n && n.version === this.version && n.position[e] >= 0) return n;
		let r = e;
		for (; this.parent[r] >= 0;) r = this.parent[r];
		return this.index = new t(this, r);
	}
}, t = class {
	constructor(e, t) {
		this.idVersion = -1, this.idPositions = /* @__PURE__ */ new Map(), this.store = e, this.version = e.version;
		let n = this.order = e.preorder(t), r = this.position = new Int32Array(e.size).fill(-1), i = this.size = new Int32Array(e.size), a = this.level = new Int32Array(e.size), o = e.parent;
		for (let e = 0; e < n.length; e++) {
			let i = n[e];
			r[i] = e, i !== t && (a[i] = a[o[i]] + 1);
		}
		for (let e = n.length - 1; e >= 0; e--) {
			let r = n[e];
			i[r] += 1, r !== t && (i[o[r]] += i[r]);
		}
	}
	contains(e, t) {
		let n = this.position[e], r = this.position[t];
		return r >= n && r < n + this.size[e];
	}
	find(e, t, n, r) {
		let i = this.store;
		if (this.idVersion !== i.idVersion) {
			this.idPositions.clear();
			for (let e = 0; e < this.order.length; e++) {
				let t = i.ids[this.order[e]], n = this.idPositions.get(t);
				n ? n.push(e) : this.idPositions.set(t, [e]);
			}
			this.idVersion = i.idVersion;
		}
		let a = this.idPositions.get(t);
		if (!a) return -1;
		let o = this.position[e] + +!!n, s = this.position[e] + this.size[e], c = 0, l = a.length;
		for (; c < l;) {
			let e = c + l >> 1;
			a[e] < o ? c = e + 1 : l = e;
		}
		for (let e = c; e < a.length && a[e] < s; e++) {
			let t = this.order[a[e]];
			if (!r || r(t)) return t;
		}
		return -1;
	}
}, n = 0;
function r(e, t, r) {
	e._store = t, e._index = r, e._guid === void 0 && (e._guid = ++n), t.views[r] = e;
}
function i(e, t, n) {
	let i = e.preorder(t), a = /* @__PURE__ */ new Map();
	for (let o of i) {
		let i = n.add(e.ids[o], e.length[o], e.data[o]);
		n.value[i] = e.value[o], n.depth[i] = e.depth[o], n.height[i] = e.height[o], n.representing[i] = e.representing[o], a.set(o, i);
		let s = e.parent[o];
		o !== t && n.link(i, a.get(s), -1);
		let c = e.views[o];
		c !== void 0 && r(c, n, i);
	}
	e.version++;
	for (let t of i) e.parent[t] = -2, e.firstChild[t] = -1, e.lastChild[t] = -1, e.ids[t] = "", e.data[t] = void 0, e.views[t] = void 0;
	return a.get(t);
}
function a(e) {
	e._store.unlink(e._index);
}
function o(e, t) {
	let n = t._store;
	if (e._store === n && n.isAncestorOrSelf(e._index, t._index)) throw Error("Cannot make a Branch a descendant of itself.");
}
function s(e, t, n) {
	let r = t._store;
	o(e, t), a(e), e._store !== r && i(e._store, e._index, r), r.link(e._index, t._index, n ? n._index : -1);
}
var c = class t {
	constructor(t, n) {
		t ||= {};
		let i = new e(1), a = i.add(t.id ?? "", t.length ?? 0, t);
		i.depth[a] = t.depth ?? 0, i.height[a] = t.height ?? 0, i.value[a] = t.value ?? 1, r(this, i, a), ((n ? n(t) : t.children) || []).forEach((e) => this.addChild(e)), t.parent && s(this, t.parent);
	}
	get id() {
		return this._store.ids[this._index];
	}
	set id(e) {
		this._store.ids[this._index] = e, this._store.idVersion++;
	}
	get length() {
		return this._store.length[this._index];
	}
	set length(e) {
		this._store.length[this._index] = e;
	}
	get depth() {
		return this._store.depth[this._index];
	}
	set depth(e) {
		this._store.depth[this._index] = e;
	}
	get height() {
		return this._store.height[this._index];
	}
	set height(e) {
		this._store.height[this._index] = e;
	}
	get value() {
		return this._store.value[this._index];
	}
	set value(e) {
		this._store.value[this._index] = e;
	}
	get representing() {
		return this._store.representing[this._index];
	}
	set representing(e) {
		this._store.representing[this._index] = e;
	}
	get data() {
		var e, t;
		return (e = this._store.data)[t = this._index] ?? (e[t] = {});
	}
	set data(e) {
		this._store.data[this._index] = e;
	}
	get parent() {
		let e = this._store.parent[this._index];
		return e < 0 ? null : this._store.view(e);
	}
	set parent(e) {
		e !== this.parent && (e === null ? a(this) : s(this, e));
	}
	get children() {
		let e = this._store, t = e.firstChild[this._index];
		if (t === -1) return;
		let n = [];
		for (; t !== -1; t = e.nextSibling[t]) n.push(e.view(t));
		return n;
	}
	set children(e) {
		let t = this._store;
		e && e.forEach((e) => o(e, this));
		for (let e of t.children(this._index)) t.unlink(e);
		e && e.forEach((e) => s(e, this));
	}
	addChild(e) {
		if (e instanceof t) return s(e, this), e;
		if (!e) {
			let e = this._store, t = e.add("", 0);
			return e.link(t, this._index, -1), e.view(t);
		}
		let n = new t(e);
		return s(n, this), n;
	}
	addParent(e, n) {
		n ||= [];
		let r = e instanceof t ? e : new t(e ?? {});
		a(r);
		let o = this.parent;
		return o ? s(r, o, this) : r._store !== this._store && i(r._store, r._index, this._store), s(this, r), n.forEach((e) => s(e, r)), this;
	}
	ancestors() {
		return this.getAncestors(!0);
	}
	clone() {
		return l(this);
	}
	consolidate() {
		let e = [];
		return this.eachAfter((t) => e.push(t)), e.forEach((e) => {
			e === this || e.isRoot() || e.length >= 5e-4 || (e.parent.id = u(e.parent.id, e.id), e.excise());
		}), this.fixDistances();
	}
	copy() {
		return l(this);
	}
	count() {
		let e = this._store;
		for (let t of e.postorder(this._index)) {
			let n = 0;
			for (let r = e.firstChild[t]; r !== -1; r = e.nextSibling[r]) n += e.value[r];
			e.value[t] = e.firstChild[t] === -1 ? 1 : n;
		}
		return this;
	}
	descendants() {
		return this.getDescendants(!0);
	}
	depthOf(e) {
		let t = 0, n = typeof e == "string" ? this.getDescendant(e) : e;
		if (n === void 0) throw Error("Cannot compute depth of undefined descendant!");
		let r = n;
		for (; r != this;) t += r.length, r = r.parent;
		return t;
	}
	distanceBetween(e, t) {
		let [, n, r] = d(e, t);
		return n + r;
	}
	distanceTo(e) {
		let [, t, n] = d(this, e);
		return t + n;
	}
	each(e) {
		let t = this, n = [t], r;
		for (; n.length;) for (r = n.reverse(), n = []; t = r.pop();) e(t), t.eachChild((e) => n.push(e));
		return this;
	}
	eachAfter(e) {
		return p(this, null, e), this;
	}
	eachBefore(e) {
		return p(this, e, null), this;
	}
	eachChild(e) {
		return (this.children ?? []).forEach(e), this;
	}
	excise() {
		let e = this.children ?? [];
		if (this.isRoot()) {
			if (e.length > 1) throw Error("Cannot excise a root Branch with multiple children.");
			let t = e[0];
			if (!t) throw Error("Cannot excise a root Branch with no children.");
			return t.length += this.length, a(t), t;
		}
		let t = this.parent;
		return e.forEach((e) => {
			e.length += this.length, s(e, t, this);
		}), a(this), t.representing++, t;
	}
	fixDistances() {
		let e = this._store, { parent: t, depth: n, height: r, value: i, firstChild: a, nextSibling: o } = e;
		n[this.getRoot()._index] = 0;
		for (let r of e.preorder(this._index)) t[r] >= 0 && (n[r] = n[t[r]] + 1);
		for (let t of e.postorder(this._index)) {
			let e = 0, n = 1;
			for (let s = a[t]; s !== -1; s = o[s]) r[s] + 1 > e && (e = r[s] + 1), n += i[s];
			r[t] = e, i[t] = n;
		}
		return this;
	}
	fixParenthood(e) {
		return this;
	}
	flip() {
		return this.each((e) => e.rotate());
	}
	getAncestors(e) {
		let t = e ? [this] : [];
		for (let e = this.parent; e; e = e.parent) t.push(e);
		return t;
	}
	getChild(e) {
		return this.children?.find((t) => t.id === e);
	}
	getDescendant(e) {
		let t = this._store, n = t.treeIndex(this._index).find(this._index, e, !1);
		return n === -1 ? void 0 : t.view(n);
	}
	getDescendants(e) {
		let t = this._store, n = t.treeIndex(this._index), r = n.position[this._index], i = r + n.size[this._index], a = [];
		for (let o = e ? r : r + 1; o < i; o++) a.push(t.view(n.order[o]));
		return a;
	}
	getLeafs() {
		return this.getLeaves();
	}
	getLeaves() {
		let e = this._store, t = e.treeIndex(this._index), n = t.position[this._index], r = n + t.size[this._index], i = [];
		for (let a = n; a < r; a++) {
			let n = t.order[a];
			e.firstChild[n] === -1 && i.push(e.view(n));
		}
		return i;
	}
	getMRCA(e) {
		return this._store.view(f(this, e));
	}
	getRoot() {
		let e = this._store, t = this._index;
		for (; e.parent[t] >= 0;) t = e.parent[t];
		return e.view(t);
	}
	hasChild(e) {
		if (e instanceof t) return e.parent === this;
		if (typeof e == "string") return (this.children ?? []).some((t) => t.id === e);
		throw Error(`Unknown type of child (${typeof e}) passed to Branch.hasChild!`);
	}
	hasDescendant(e) {
		if (e instanceof t) return e.isDescendantOf(this);
		if (typeof e == "string") return this._store.treeIndex(this._index).find(this._index, e, !0) !== -1;
		throw Error("Unknown type of descendant passed to Branch.hasDescendant!");
	}
	hasLeaf(e) {
		if (e instanceof t) return e.isLeaf() && (e === this || e.isDescendantOf(this));
		if (typeof e == "string") {
			if (this.isLeaf()) return this.id === e;
			let t = this._store;
			return t.treeIndex(this._index).find(this._index, e, !0, (e) => t.firstChild[e] === -1) !== -1;
		}
		throw Error("Unknown type of leaf passed to Branch.hasLeaf.");
	}
	invert() {
		let e = this.parent;
		if (e) {
			let t = e.length;
			e.length = this.length, this.length = t;
			let n = e.parent;
			n ? s(this, n, e) : a(this), s(e, this);
		} else throw Error("Cannot invert root node!");
		return this;
	}
	isChildOf(e) {
		if (e instanceof t) return this.parent === e;
		if (typeof e == "string") return this.parent.id === e;
		throw Error("Unknown parent type passed to Branch.isChildOf");
	}
	isConsistent() {
		let e = this._store;
		for (let t of e.preorder(this._index)) for (let n = e.firstChild[t]; n !== -1; n = e.nextSibling[n]) if (e.parent[n] !== t) return !1;
		return !0;
	}
	isDescendantOf(e) {
		if (!e) return !1;
		let n = this._store;
		if (e instanceof t) return e._store !== n || e === this ? !1 : n.treeIndex(this._index).contains(e._index, this._index);
		let r = n.parent;
		for (let t = r[this._index]; t >= 0; t = r[t]) if (n.ids[t] === e) return !0;
		return !1;
	}
	isLeaf() {
		return this._store.firstChild[this._index] === -1;
	}
	isolate() {
		if (this.isRoot()) throw TypeError("Cannot isolate a root Branch.");
		return a(this), this;
	}
	isRoot() {
		return this._store.parent[this._index] < 0;
	}
	leafs() {
		return this.getLeaves();
	}
	leaves() {
		return this.getLeaves();
	}
	links() {
		let e = [];
		return this.each((t) => {
			t.isRoot() || e.push({
				source: t.parent,
				target: t
			});
		}), e;
	}
	normalize(e, t) {
		typeof t != "number" && (t = 1), typeof e != "number" && (e = 0);
		let n = 1e400, r = -1e400;
		this.each((e) => {
			e.value < n && (n = e.value), e.value > r && (r = e.value);
		});
		let i = (t - e) / (r - n);
		return this.each((t) => t.value = (t.value - n) * i + e);
	}
	path(e) {
		let t = this.getMRCA(e), n = [];
		for (let e = this; e !== t; e = e.parent) n.push(e);
		n.push(t);
		let r = [];
		for (let n = e; n !== t; n = n.parent) r.push(n);
		for (let e = r.length - 1; e >= 0; e--) n.push(r[e]);
		return n;
	}
	remove(e) {
		let t = this.getRoot(), n = this.parent;
		return this.isolate(), e && n?.removeIfNoChildren(), t;
	}
	removeIfNoChildren(e) {
		let t = this.getRoot(), n = this.parent;
		return this.isLeaf() && n && (this.remove(), e || n.removeIfNoChildren()), t;
	}
	replace(e) {
		let t = this.parent;
		if (!t) throw Error("Cannot replace a root Branch.");
		let n = this.getRoot();
		return s(e, t, this), a(this), n;
	}
	reroot() {
		let e = this, t = [];
		for (; !e.isRoot();) t.push(e), e = e.parent;
		return t.reverse().forEach((e) => e.invert()), this.fixDistances();
	}
	rotate(e) {
		let t = this._store;
		return t.reorder(this._index, t.children(this._index).reverse()), this;
	}
	setLength(e) {
		return this.length = e, this;
	}
	setParent(e) {
		if (!(e instanceof t) && e !== null) throw Error("Cannot set parent to non-Branch object!");
		return this.parent = e, this;
	}
	simplify() {
		return this.eachAfter((e) => {
			if (e === this) return;
			let t = e.children;
			if (t && t.length == 1) {
				let n = t[0];
				n.id = u(e.id, n.id), e.excise();
			}
		}), this.fixDistances();
	}
	sort(e) {
		e ||= (e, t) => e.value - t.value;
		let t = e;
		return this.eachBefore((e) => {
			let n = e.children;
			n && (n.sort(t), e._store.reorder(e._index, n.map((e) => e._index)));
		});
	}
	sources(e) {
		let [, t, n] = d(this, e);
		return t < n;
	}
	sum(e) {
		return e ||= (e) => e.value, this.eachAfter((t) => t.value = e(t) + (t.children ?? []).reduce((e, t) => e + t.value, 0));
	}
	targets(e) {
		return e.sources(this);
	}
	toJSON() {
		return this.toObject();
	}
	toMatrix() {
		let e = this._store, { firstChild: t, nextSibling: n, length: r } = e, i = e.postorder(this._index), a = [];
		for (let e of i) t[e] === -1 && a.push(e);
		let o = a.length, s = Array(o);
		for (let e = 0; e < o; e++) s[e] = Array(o).fill(0);
		let c = 0, l = [], u = [];
		for (let e of i) {
			if (t[e] === -1) {
				l.push([c++]), u.push([0]);
				continue;
			}
			let i = 0;
			for (let r = t[e]; r !== -1; r = n[r]) i++;
			let a = l.length - i, o, d, f = 0;
			for (let i = t[e]; i !== -1; i = n[i], f++) {
				let e = r[i], t = l[a + f], n = u[a + f];
				for (let t = 0; t < n.length; t++) n[t] += e;
				if (f === 0) o = t, d = n;
				else {
					for (let e = 0; e < o.length; e++) {
						let r = o[e], i = d[e], a = s[r];
						for (let e = 0; e < t.length; e++) {
							let o = t[e], c = i + n[e];
							a[o] = c, s[o][r] = c;
						}
					}
					for (let e = 0; e < t.length; e++) o.push(t[e]), d.push(n[e]);
				}
			}
			l.length = a, u.length = a, l.push(o), u.push(d);
		}
		return {
			matrix: s,
			ids: a.map((t) => e.ids[t])
		};
	}
	toNewick(e) {
		let t = this._store, { firstChild: n, lastChild: r, prevSibling: i } = t, a = [], o = [this._index];
		for (; o.length;) {
			let e = o.pop();
			if (typeof e == "string") a.push(e);
			else if (n[e] === -1) a.push(m(t, e));
			else {
				a.push("("), o.push(")" + m(t, e));
				for (let t = r[e]; t !== -1; t = i[t]) o.push(t), t !== n[e] && o.push(",");
			}
		}
		return e || a.push(";"), a.join("");
	}
	toObject() {
		let e = this._store, { firstChild: t, lastChild: n, prevSibling: r } = e, i, a = [[this._index, null]];
		for (; a.length;) {
			let [o, s] = a.pop(), c = {
				id: e.ids[o],
				length: e.length[o]
			};
			if (s ? s.push(c) : i = c, t[o] !== -1) {
				let e = c.children = [];
				for (let t = n[o]; t !== -1; t = r[t]) a.push([t, e]);
			}
		}
		return i;
	}
	toString(e, t) {
		return e ||= null, t ||= 0, JSON.stringify(this, e, t);
	}
};
function l(t) {
	let n = t._store, r = n.preorder(t._index), i = new e(r.length), a = /* @__PURE__ */ new Map();
	for (let e of r) {
		let r = i.add(n.ids[e], n.length[e]);
		a.set(e, r), e !== t._index && i.link(r, a.get(n.parent[e]), -1);
	}
	return i.view(0).fixDistances();
}
function u(e, t) {
	return e === "" ? t : t === "" ? e : e + "+" + t;
}
function d(e, t) {
	let n = f(e, t), { parent: r, length: i } = e._store, a = 0, o = 0;
	for (let t = e._index; t !== n; t = r[t]) a += i[t];
	for (let e = t._index; e !== n; e = r[e]) o += i[e];
	return [
		e._store.view(n),
		a,
		o
	];
}
function f(e, t) {
	let n = e._store;
	if (t._store !== n) throw Error("Branch and cousin do not appear to share a common ancestor!");
	let r = n.treeIndex(e._index);
	if (r.position[t._index] < 0) throw Error("Branch and cousin do not appear to share a common ancestor!");
	let { level: i } = r, a = n.parent, o = e._index, s = t._index;
	for (; i[o] > i[s];) o = a[o];
	for (; i[s] > i[o];) s = a[s];
	for (; o !== s;) o = a[o], s = a[s];
	return o;
}
function p(e, t, n) {
	let r = [e], i = [], a = [];
	for (t && t(e), i.push(e.children ?? []), a.push(0); r.length;) {
		let e = r.length - 1, o = a[e], s = i[e];
		if (o < s.length) {
			a[e] = o + 1;
			let n = s[o];
			t && t(n), r.push(n), i.push(n.children ?? []), a.push(0);
		} else {
			let e = r.pop();
			i.pop(), a.pop(), n && n(e);
		}
	}
}
function m(e, t) {
	var n = "" + e.ids[t];
	let r = h.test(n) ? "'" + n.replace(/'/g, "''") + "'" : n;
	e.length[t] && (r += ":" + g(e.length[t]));
	let i = e.data[t]?.nhx;
	if (i) {
		let e = Object.entries(i).map(([e, t]) => e + "=" + t);
		e.length && (r += "[&&NHX:" + e.join(":") + "]");
	}
	return r;
}
var h = /[\s(),:;[\]'"]/;
function g(e) {
	let t = String(e), n = t.match(/^(-?)(\d)(?:\.(\d+))?e([+-]\d+)$/);
	if (!n) return t;
	let [, r, i, a = "", o] = n, s = Number(o);
	return s < 0 ? r + "0." + "0".repeat(-s - 1) + i + a : r + i + a + "0".repeat(s - a.length);
}
var _ = class {
	constructor(e, t, n) {
		this.rowSumMax = 0;
		let r = this.N = this.cN = e.length, i = t ? Float32Array : Float64Array;
		this.rowStart = new Float64Array(r);
		for (let e = 0; e < r; e++) this.rowStart[e] = e * (e - 1) / 2;
		let a = this.D = new i(r * (r - 1) / 2);
		for (let t = 0; t < r; t++) {
			let n = e[t], r = this.rowStart[t];
			for (let e = 0; e < t; e++) a[r + e] = Number(n[e]);
		}
		this.V = n ? a.slice() : null, this.removed = new Uint8Array(r), this.newRow = new Float64Array(r), this.rowChange = new Float64Array(r), this.sorter = new y(r), this.sortedValues = Array(r), this.sortedColumns = Array(r), this.sortedLength = new Int32Array(r);
		for (let e = 0; e < r; e++) this.sortedValues[e] = new i(r - 1), this.sortedColumns[e] = new Int32Array(r - 1), this.sortRow(e);
		this.rowSums = new Float64Array(r);
		for (let e = 0; e < r; e++) {
			let t = 0;
			for (let n = 0; n < r; n++) n !== e && (t += this.distance(e, n));
			this.rowSums[e] = t, t > this.rowSumMax && (this.rowSumMax = t);
		}
	}
	distance(e, t) {
		return e > t ? this.D[this.rowStart[e] + t] : t > e ? this.D[this.rowStart[t] + e] : 0;
	}
	remaining() {
		let e = [];
		for (let t = 0; e.length < 2; t++) this.removed[t] || e.push(t);
		return [e[0], e[1]];
	}
	sortRow(e) {
		let { removed: t, sorter: n } = this, r = n.keys, i = n.items, a = 0;
		for (let n = 0; n < this.N; n++) t[n] || n === e || (i[a] = n, r[a++] = this.distance(e, n));
		n.sort(a), this.sortedValues[e].set(r.subarray(0, a)), this.sortedColumns[e].set(i.subarray(0, a)), this.sortedLength[e] = a;
	}
	search() {
		let e = 1e400, t = this.cN - 2, { removed: n, rowSums: r, sortedValues: i, sortedColumns: a, sortedLength: o } = this, s = this.rowSumMax, c, l = -1, u = -1, d;
		for (let i = 0; i < this.N; i++) n[i] || o[i] === 0 || (d = a[i][0], n[d] || (c = this.distance(i, d) * t - r[i] - r[d]) < e && (e = c, l = i, u = d));
		for (let f = 0; f < this.N; f++) {
			if (n[f]) continue;
			let p = i[f], m = a[f], h = o[f], g = r[f];
			for (let i = 0; i < h; i++) if (d = m[i], !n[d]) {
				if (p[i] * t - g - s > e) break;
				(c = this.distance(f, d) * t - g - r[d]) < e && (e = c, l = f, u = d);
			}
		}
		return [l, u];
	}
	join(e, t, n, r) {
		if (this.V) {
			this.joinBIONJ(e, t, n, r, this.V);
			return;
		}
		let { D: i, rowStart: a, removed: o, rowSums: s, newRow: c, rowChange: l } = this, u = this.N, d = 0, f, p = 0, m = this.distance(e, t);
		o[e] = 1;
		for (let n = 0; n < u; n++) o[n] || (f = this.distance(e, n) + this.distance(t, n), c[n] = .5 * (f - m), d += c[n], l[n] = -.5 * (f + m));
		for (let e = 0; e < u; e++) o[e] || (e !== t && (e > t ? i[a[e] + t] = c[e] : i[a[t] + e] = c[e]), s[e] += l[e], s[e] > p && (p = s[e]));
		s[e] = 0, s[t] = d, d > p && (p = d), this.rowSumMax = p, this.sortRow(t), this.sortedLength[e] = 0, this.cN--;
	}
	joinBIONJ(e, t, n, r, i) {
		let { D: a, rowStart: o, removed: s, rowSums: c, newRow: l, rowChange: u } = this, d = this.N, f = this.cN, p = (e, t) => e > t ? i[o[e] + t] : i[o[t] + e], m = p(e, t), h = .5;
		if (m !== 0) {
			let n = 0;
			for (let r = 0; r < d; r++) s[r] || r === e || r === t || (n += p(t, r) - p(e, r));
			h = Math.min(1, Math.max(0, .5 + n / (2 * (f - 2) * m)));
		}
		let g = new Float64Array(d), _ = 0, v = 0;
		s[e] = 1;
		for (let i = 0; i < d; i++) {
			if (s[i] || i === t) continue;
			let a = this.distance(e, i), o = this.distance(t, i);
			l[i] = h * (a - n) + (1 - h) * (o - r), g[i] = h * p(e, i) + (1 - h) * p(t, i) - h * (1 - h) * m, _ += l[i], u[i] = l[i] - a - o;
		}
		for (let e = 0; e < d; e++) {
			if (s[e] || e === t) continue;
			let n = e > t ? o[e] + t : o[t] + e;
			a[n] = l[e], i[n] = g[e], c[e] += u[e], c[e] > v && (v = c[e]);
		}
		c[e] = 0, c[t] = _, _ > v && (v = _), this.rowSumMax = v, this.sortRow(t), this.sortedLength[e] = 0, this.cN--;
	}
};
function v(t, n, r) {
	let i = t.length, a = new Float64Array(i);
	for (let e = 0; e < i; e++) a[e] = e * (e - 1) / 2;
	let o = new (r ? Float32Array : Float64Array)(i * (i - 1) / 2);
	for (let e = 0; e < i; e++) {
		let n = t[e];
		for (let t = 0; t < e; t++) o[a[e] + t] = Number(n[t]);
	}
	let s = (e, t) => e > t ? a[e] + t : a[t] + e, c = new e(2 * i), l = new Int32Array(i), u = new Int32Array(i).fill(1), d = new Float64Array(i), f = new Uint8Array(i), p = new Int32Array(i), m = new Float64Array(i);
	for (let e = 0; e < i; e++) l[e] = c.add(n[e], 0);
	function h(e) {
		let t = 1e400, n = -1;
		for (let r = 0; r < i; r++) {
			if (f[r] || r === e) continue;
			let i = o[s(e, r)];
			i < t && (t = i, n = r);
		}
		p[e] = n, m[e] = t;
	}
	for (let e = 0; e < i; e++) h(e);
	for (let e = i; e > 1; e--) {
		let e = -1;
		for (let t = 0; t < i; t++) f[t] || (e === -1 || m[t] < m[e]) && (e = t);
		let t = Math.min(e, p[e]), n = Math.max(e, p[e]), r = o[s(t, n)] / 2;
		c.length[l[t]] = r - d[t], c.length[l[n]] = r - d[n];
		let a = c.add("", 0);
		c.link(l[t], a, -1), c.link(l[n], a, -1);
		for (let e = 0; e < i; e++) f[e] || e === t || e === n || (o[s(t, e)] = (u[t] * o[s(t, e)] + u[n] * o[s(n, e)]) / (u[t] + u[n]));
		f[n] = 1, u[t] += u[n], d[t] = r, l[t] = a, h(t);
		for (let e = 0; e < i; e++) if (!(f[e] || e === t)) {
			if (p[e] === t || p[e] === n) h(e);
			else {
				let n = o[s(t, e)];
				(n < m[e] || n === m[e] && t < p[e]) && (p[e] = t, m[e] = n);
			}
		}
	}
	return c.view(l[0]).fixDistances();
}
var y = class {
	constructor(e) {
		this.keys = new Float64Array(e), this.items = new Int32Array(e), this.keyBuffer = new Float64Array(e), this.itemBuffer = new Int32Array(e);
	}
	sort(e) {
		let t = this.keys, n = this.items;
		for (let r = 0; r < e; r += 16) {
			let i = Math.min(r + 16, e);
			for (let e = r + 1; e < i; e++) {
				let i = t[e], a = n[e], o = e - 1;
				for (; o >= r && t[o] > i;) t[o + 1] = t[o], n[o + 1] = n[o], o--;
				t[o + 1] = i, n[o + 1] = a;
			}
		}
		let r = t, i = n, a = this.keyBuffer, o = this.itemBuffer;
		for (let t = 16; t < e; t *= 2) {
			for (let n = 0; n < e; n += 2 * t) {
				let s = Math.min(n + t, e), c = Math.min(n + 2 * t, e), l = n, u = s, d = n;
				for (; l < s && u < c;) r[u] < r[l] ? (a[d] = r[u], o[d++] = i[u++]) : (a[d] = r[l], o[d++] = i[l++]);
				for (; l < s;) a[d] = r[l], o[d++] = i[l++];
				for (; u < c;) a[d] = r[u], o[d++] = i[u++];
			}
			[r, a] = [a, r], [i, o] = [o, i];
		}
		r !== t && (t.set(r.subarray(0, e)), n.set(i.subarray(0, e)));
	}
}, b = /* @__PURE__ */ Object.freeze({
	__proto__: null,
	Branch: c,
	parseJSON: function(t, n, r, i) {
		n ||= "id", r ||= "length", i ||= "children", typeof t == "string" && (t = JSON.parse(t));
		let a = new e(), o = [[t, -1]];
		for (; o.length;) {
			let [e, t] = o.pop(), s = a.add(e[n] ?? "", e[r] ?? 0);
			t !== -1 && a.link(s, t, -1);
			let c = e[i];
			if (c instanceof Array) for (let e = c.length - 1; e >= 0; e--) e in c && o.push([c[e], s]);
		}
		return a.view(0).fixDistances();
	},
	parseMatrix: function(t, n, r) {
		let i = t.length;
		n ||= [...Array(i).keys()];
		let a = r?.method ?? "nj", o = r?.float32 ?? !1;
		if (i === 0) throw Error("parseMatrix needs at least one taxon.");
		if (a === "upgma") return v(t, n, o);
		if (a !== "nj" && a !== "bionj") throw Error(`Unknown parseMatrix method "${a}"; use "nj", "bionj" or "upgma".`);
		if (i === 1) {
			let t = new e(1);
			return t.add(n[0], 0), t.view(0);
		}
		let s = new _(t, o, a === "bionj"), c = new Int32Array(i);
		for (let e = 0; e < i; e++) c[e] = e;
		let l = new e(2 * i), u = new Int32Array(2 * i), d = i, f, p, m, h;
		function g(e, t) {
			let r;
			return e < i ? (r = l.add(n[e], t), u[e] = r) : (r = u[e], l.length[r] = t), r;
		}
		function y(e, t) {
			let n = l.add("", 0);
			return l.link(e, n, -1), l.link(t, n, -1), n;
		}
		for (; s.cN > 2;) {
			[f, p] = s.search();
			let e = s.distance(f, p);
			m = .5 * e + (s.rowSums[f] - s.rowSums[p]) / (2 * s.cN - 4), h = e - m;
			let t = g(c[f], m), n = g(c[p], h);
			s.join(f, p, m, h), u[d] = y(t, n), c[f] = -1, c[p] = d++;
		}
		[f, p] = s.remaining(), m = h = s.distance(f, p) / 2;
		let b = g(c[f], m), x = g(c[p], h);
		return l.view(y(b, x)).fixDistances();
	},
	parseNewick: function(t) {
		let n = new e(), r = [], i = n.add("", 0), a = t.length, o = 0;
		function s(e, t) {
			throw SyntaxError(`Invalid Newick: ${e} at position ${t}.`);
		}
		function c() {
			for (; o < a;) {
				let e = t.charCodeAt(o);
				if (e === 91) {
					let e = t.indexOf("]", o + 1);
					e === -1 && s("unterminated comment", o), t.startsWith("&&NHX", o + 1) && l(t.slice(o + 6, e)), o = e + 1;
				} else if (e <= 32) o++;
				else return;
			}
		}
		function l(e) {
			var t;
			let r = (t = n.data)[i] ?? (t[i] = {}), a = r.nhx ??= {};
			for (let t of e.split(":")) {
				if (!t) continue;
				let e = t.indexOf("=");
				e === -1 ? a[t] = "" : a[t.slice(0, e)] = t.slice(e + 1);
			}
		}
		function u() {
			let e = o;
			for (; o < a;) {
				let e = t.charCodeAt(o);
				if (e === 40 || e === 41 || e === 44 || e === 58 || e === 59 || e === 91) break;
				o++;
			}
			return t.slice(e, o).trim();
		}
		function d(e) {
			let n = o, r = "";
			for (o++;;) {
				let i = t.indexOf(e, o);
				if (i === -1 && s("unterminated quoted label", n), r += t.slice(o, i), o = i + 1, t[o] !== e) return r;
				r += e, o++;
			}
		}
		e: for (; c(), !(o >= a);) {
			let e = t[o];
			switch (e) {
				case "(": {
					let e = n.add("", 0);
					n.link(e, i, -1), r.push(i), i = e, o++;
					break;
				}
				case ",": {
					r.length || s("',' outside parentheses", o);
					let e = n.add("", 0);
					n.link(e, r[r.length - 1], -1), i = e, o++;
					break;
				}
				case ")":
					r.length || s("')' without a matching '('", o), i = r.pop(), o++;
					break;
				case ":":
					o++, c(), n.length[i] = parseFloat(u());
					break;
				case ";": break e;
				case "'":
				case "\"":
					n.ids[i] = d(e);
					break;
				default: n.ids[i] = u();
			}
		}
		return r.length && s("missing ')'", a), n.view(0).fixDistances();
	},
	version: "0.7.1"
});
export { b as default };
