import Patristic from './patristic.mjs';
import xmlFormat from './xml-formatter.mjs';
import { distanceMatrix as ngramMatrix } from './ngrams.mjs';
import { distanceMatrix as NCDMatrix } from './ncd.mjs';
import bpe from './bpe.mjs';
import { xmlString, xmlAttribute } from './xmlutils.mjs';

const fixNegativeLengths = root => {
  const go = par => { 
    let addon = 0;
    let addto = null;
    if(!par.children) return;
    for(const child of par.children) {
      if(child.length < 0) {
        addon = 0 - child.length;
        child.length = 0;
      }
      else addto = child;
      if(child.children?.length !== 0)
        go(child);
    }
    if(addto) // if addto is null, both children had negative lengths (now zeroed)
      addto.length = addto.length + addon;
  };
  go(root);
};

const weightLeaves = tree => {
  let all = [];
  for(const leaf of tree.leaves()) {
    let par = leaf.parent;
    let weight = 0;
    while(par) {
      weight = weight + par.length/par.leaves().length;
      all.push(weight);
      par = par.parent;
    }
    leaf.data.weight = weight;
  }
  // softmax
  const den = all.map(w => Math.exp(w)).reduce((acc,cur) => acc + cur);
  for(const leaf of tree.leaves()) {// normalize between 1 and 0.8
    leaf.data.weight = Math.exp(leaf.data.weight)/den;
  }
  /*
  const norm = 1/all.reduce((acc,cur) => acc + cur);
  for(const leaf of tree.leaves()) {
    leaf.data.weight = norm * leaf.data.weight;
  }
  */
};

const parseMeta = el => {
  if(typeof el === 'string') return xmlString(el);
  if(typeof el === 'boolean') return el.toString();
  if(Array.isArray(el))
    return el.reduce((acc,cur) => acc + `<meta xsi:type="nex:LiteralMeta">${parseMeta(cur)}</meta>`,'');
  if(typeof el === 'object')
    return Object.keys(el).reduce((str,key) => {
      const metatype = typeof el[key] === 'string' ? 'Literal' : 'Resource';
      return str + `<meta xsi:type="nex:${metatype}Meta" id="${key}">${parseMeta(el[key])}</meta>`
    },'');
};

const toNeXML = (tree,meta={name: 'guidetree', rooted: true}) => {
    const label = meta.name;
    const rooted = meta.rooted;
    delete meta.name;
    delete meta.rooted;
    const metadata = parseMeta(meta);
    const otus = tree.leaves().map((o,i) => `<nex:otu id="otu${i}" label="${xmlAttribute(o.id)}"/>`).join('');
    const nodes = tree.descendants().map((o,i) => 
    `<nex:node id="${o._guid}"${o.id ? ` label="${xmlAttribute(o.id)}" otu="otu${i}"` : ''}${rooted && (i === 0) ? ` root="true"` : ''}/>`).join('');
    const edges = tree.links().map((l,i) => `<nex:edge source="${l.source._guid}" target="${l.target._guid}" id="edge${i}" length="${l.target.length}"/>`).join('');
    const out = `<nex:nexml xmlns:nex="http://www.nexml.org/2009" xmlns:xsi="http://w3.org/2001/XMLSchema-instance" version="0.9"><nex:otus id="otus1">${otus}</nex:otus><nex:trees otus="otus1" id="trees1"><nex:tree id="${xmlAttribute(label)}" label="${xmlAttribute(label)}" xsi:type="nex:FloatTree">${metadata}${nodes}${edges}</nex:tree></nex:trees></nex:nexml>`;
    return xmlFormat(out,{indentation: '  ',collapseContent: true, lineSeparator: '\n'});
};

const bpeMatrix = texts => {
  const sigla = texts.map(t => t[0]);
  const arrs = texts.map(t => t[1]);
  const newarr = bpe(arrs).map((a,n) => [sigla[n],a]);
  return ngramMatrix(newarr,1);
};

const guideTree = (texts,distancefunc,ngramsize,bpeiters) => {
    const matrix = distancefunc === 'ncd' ?
      NCDMatrix(texts) : 
        distancefunc === 'bpe' ?
        bpeMatrix(texts,bpeiters) :
        ngramMatrix(texts,ngramsize);
    const guidetree = Patristic.parseMatrix(matrix,texts.map(t => t[0]));
    fixNegativeLengths(guidetree);
    //weightLeaves(guidetree);
    guidetree.toNeXML = () => toNeXML(guidetree);

    return guidetree;
};

export { guideTree, fixNegativeLengths, toNeXML };
