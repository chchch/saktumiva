import DomParser from './domparser.mjs';

const AMBIGUOUS = '‡';
const SIGGAP = Symbol('siggap');
const UNINFORMATIVE = Symbol('uninformative');

const parseString = txt => DomParser().parseFromString(txt).root;

const setDiff = (setA,setB)  => {
  const ret = new Set(setA);
  for(const el of setB) ret.delete(el);
  return ret;
};
const setIntersection = (a,b) => {
  const ret = new Set();
  for(const el of a)
  if(b.has(el)) ret.add(el);
  return ret;
};

const findWitness = (listWit, siglum) => {
  for(const wit of listWit.children) {
    if(wit.tagName === 'witness') {
      if(wit.getAttribute('xml:id') === siglum)
        return wit;
      const listWit = wit.querySelector('listWit');
      if(listWit) {
        const res = findWitness(listWit,siglum);
        if(res !== undefined) return res;
      }
    }
  }
  return undefined;
};

const findPar = (wit,id='true') => {
  if(!wit) return undefined;
  let par = wit.parentNode;
  while(par) {
    if(par.tagName === 'witness') {
      if(id === false) return par;
      if(par.hasAttribute('xml:id')) return par;
    }
    par = par.parentNode;
  }
  return undefined;
};

const findIdWitnesses = par => {
  const ret = [];
  for(const wit of par.children) {
    if(wit.tagName === 'witness') {
      if(wit.hasAttribute('xml:id')) ret.push(wit);
      const listWit = wit.querySelector('listWit');
      if(listWit) {
        const res = findIdWitnesses(listWit);
        ret.push(...res);
      }
    }
  }
  return ret;
};

const addWitnesses = (listWit, newxml) => {
outerloop: for(const witness of findIdWitnesses(newxml.querySelector('listWit'))) {
    const siglum = witness.getAttribute('xml:id');
    const oldwit = findWitness(listWit, siglum);
    if(oldwit) continue outerloop;
    let par = findPar(witness);
    while(par) {
      const parsiglum = par.getAttribute('xml:id');
      const oldpar = findWitness(listWit,parsiglum);
      if(oldpar) {
        oldpar.appendChild(witness);
        continue outerloop;
      }
      par = findPar(par);
    }
    if(!par) {
      listWit.appendChild(witness);
    }
  }
};
const loadAlignment = (listWit, oldseqs, txt) => {
  const newseqs = new Map();
  const xml = parseString(txt);
  addWitnesses(listWit, xml);

  for(const tei of xml.querySelectorAll('TEI')) {
    const siglum = tei.getAttribute('n');
    const tokens = tei.querySelector('text').querySelectorAll('w').map(
      w => w.getAttribute('lemma') || w.textContent
    );
    if(oldseqs.size === 0 || oldseqs.has(siglum)) {
      newseqs.set(siglum,tokens);
      continue;
    }

    // if oldseqs has XXac/XXpc and new xml has XX
    const parwit = findWitness(listWit,siglum);
    const oldac = parwit?.querySelector('[n="ac"]');
    if(oldac && oldseqs.has(oldac.getAttribute('xml:id'))) {
      newseqs.set(siglum + 'ac',tokens);
      const pcrow = [...tokens];
      newseqs.set(siglum + 'pc',pcrow);
      continue;
    }

    // if oldseqs has XX and new xml has XXac/XXpc
    const wit = findWitness(xml,siglum);
    const acpc = wit?.getAttribute('n');
    const par = findPar(wit,false);
    const parid = par?.getAttribute('xml:id'); 
    if(acpc !== null && oldseqs.has(parid)) {
      const oldrow = oldseqs.get(parid);
      const pcrow = [...oldrow];
      oldseqs.set(parid + 'ac',oldrow);
      oldseqs.set(parid + 'pc',pcrow);
      oldseqs.delete(parid);
    }

    // if oldseqs has XX and new xml has XX-A, XX-B, etc.
    else if(parid && oldseqs.has(parid)) {
      const oldrow = oldseqs.get(parid);
      const newrow = [...oldrow];
      oldseqs.set(siglum,newrow);
    }
    newseqs.set(siglum,tokens);
  }

  for(const siglum of setDiff(oldseqs.keys(),newseqs.keys())) {
    // if oldseqs has XX-A, XX-B, etc. and new xml has only XX
    const thiswit = findWitness(listWit, siglum);
    let par = findPar(thiswit);
    while(par) {
      const parsiglum = par.getAttribute('xml:id');
      const tokens = newseqs.get(parsiglum);
      if(tokens) {
        const newrow = [...tokens];
        newseqs.set(siglum,newrow);
      }
      par = findPar(par);
    }
  }

  const oldsigla = new Set(oldseqs.keys());
  const newsigla = new Set(newseqs.keys());

  const tofill = setDiff(oldsigla,newsigla);
  const toadd  = setDiff(newsigla,oldsigla);
  const toappend = setIntersection(newsigla,oldsigla);

  if(toadd.size > 0) {
    const oldlen = oldseqs.size !== 0 ? [...oldseqs][0][1].length : 0;
    for(const key of toadd) {
      const newseq = [...new Array(oldlen).fill(''),...newseqs.get(key)];
      oldseqs.set(key,newseq);
    }
  }

  if(tofill.size > 0) {
  const newlen = [...newseqs][0][1].length;
  for(const key of tofill) {
    const newseq = [...oldseqs.get(key),...new Array(newlen).fill('')];
    oldseqs.set(key,newseq); 
    }
  }

  for(const key of toappend) {
    const oldseq = oldseqs.get(key);
    const newseq = newseqs.get(key);
    oldseqs.set(key,[...oldseq,...newseq]);
  }
};

const loadAlignments = (alignments,sigla) => {
  const listWit = parseString(`<?xml version="1.0" encoding="UTF-8"?><listWit xmlns="http://www.tei-c.org/ns/1.0" />`).querySelector('listWit');
  const seqs = new Map();
  for(const str of alignments)
    loadAlignment(listWit,seqs,str);
  const retseqs = [];
  const retsigla = [];
  for(const siglum of sigla) {
    const seq = seqs.get(siglum);
    if(seq) {
      retseqs.push(seq);
      retsigla.push(siglum);
    }
  }
  /*
  const labeldeets = retsigla.map(s => {
    const wit = findWitness(listWit,s);
    const abbr = wit.querySelector('abbr')?.outerHTML;
    const expan = wit.querySelector('expan')?.outerHTML;
    return [s,abbr + expan];
  });
  */
  return {seqs: retseqs, labels: retsigla/*, labeldeets: labeldeets*/};
};

const expandAmbiguous = arr => {
  // stretch instances of AMBIGUOUS to fill empty cells to the left and right
  let startcell = null;
  let gapstarted = false;
  for(let n=0;n<arr.length;n++) {
    if(arr[n] === '') {
      if(!gapstarted)
        startcell = n;
      else
        arr[n] = AMBIGUOUS;
    }
    if(arr[n] === AMBIGUOUS) {
      if(startcell !== null) {
        for(let m=startcell;m<n;m++) {
          arr[m] = AMBIGUOUS;
        }
      }
      gapstarted = true;
      if(arr[n+1] === '')
        startcell = n+1;
      else
        startcell = null;
    }
    else {
      gapstarted = false;
      startcell = null;
    }
  }
  //return arr;
};
const fillShortGaps = (arr,max) => {
  // make short gaps significant
  let count = 0;
  let gapstart = null;
  for(let n=0;n<arr.length;n++) {
    if(arr[n] === '') {
      if(gapstart === null) gapstart = n;
      count = count + 1;
    }
    else {
      if(count > 0 && count <= max) {
        for(let m=gapstart;m<n;m++) {
          arr[m] = SIGGAP;
        }
      }
      gapstart = null;
      count = 0;
    }
  }
  //return arr;
};

const hammingDistance = (s1, s2) => {
  let score = 0;
  let subtract = 0;
  for(let n=0;n<s1.length;n++) {
    if(s1[n] === UNINFORMATIVE ||
       s1[n] === AMBIGUOUS || s2[n] === AMBIGUOUS ||
       s1[n] === '' || s2[n] === ''
      ) {
      subtract = subtract + 1;
      continue;
    }

    if(s1[n] !== s2[n]) score = score + 1;
  }
  const den = s1.length - subtract;
  return den === 0 ? 1 : score / den; // 0 denominator means no data
};

const setToUninformative = (arrs, n) => {
  for(const arr of arrs)
    arr[n] = UNINFORMATIVE;
};

const parsimonyOnly = arrs => {
  outerloop: for(let n=0;n<arrs[0].length;n++) {
    const variants = new Map();

    for(const arr of arrs) {
      if(arr[n] === AMBIGUOUS || arr[n] === '') continue;

      const existing = variants.get(arr[n]) || 0;
      variants.set(arr[n],existing + 1);

      if(variants.size > 2) continue outerloop;
    }

    if(variants.size === 1) setToUninformative(arrs,n);
    if(variants.size === 2) {
      for(const [key, val] of variants) {
        if(val === 1) {
          setToUninformative(arrs,n);
          break;
        }
      }
    }
  }
};

const distMatrix = (arrs,options) => {
  for(const arr of arrs) {
    expandAmbiguous(arr);
    fillShortGaps(arr,options.maxgapsize);
  }
  if(options.parsimonyonly) parsimonyOnly(arrs);
  const ret = new Array(arrs.length);
  for(let n=0;n<arrs.length;n++) ret[n] = new Array(arrs.length);

  for(const [n,arr1] of arrs.entries()) {
    for(const [m,arr2] of arrs.entries()) {
      if(m > n) break;
      if(n === m) ret[n][m] = 0;
      else {
        let dist = hammingDistance(arr1,arr2);
        ret[n][m] = dist;
        ret[m][n] = dist;
      }
    }
  }
  return ret;
};

onmessage = function(e) {
  postMessage({message: 'Combining alignments...'});
  const {seqs: seqs, labels: labels, labeldeets: labeldeets} = loadAlignments(e.data.alignments, e.data.sigla);
  postMessage({message: 'Computing distance matrix...'});
  const matrix = distMatrix(seqs, e.data.options);
  postMessage({matrix: matrix, labels: labels, labeldeets: labeldeets});
};
