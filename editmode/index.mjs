import popupHTML from './editmode.html.mjs';
import { TSTViewer } from '../tst/js/tst.mjs';
import AlignmentViewer from '../tst/js/alignment.mjs';
import { shadowpreview } from './shadowpreview.mjs';
import { processFile, findSplitfunc, filterTexts, postProcess, findBlocks, pickBlockReading } from '../lib/collate.mjs';
import { handleToXML } from './utils.mjs';
import { appendList, acPcButtons, updateCheckboxes, uncheckType, populateFilters, languageSpecificOptions } from '../lib/uiutils.mjs';
import { alignPreflight } from '../lib/alignui.mjs';
import {doCollate, previewBlocks, previewHeader} from '../lib/collateui.mjs';
import Sanscript from '../lib/sanscript.mjs';
import Realigner from '../matrix-editor/lib/realign.mjs';
import { exportLaTeX } from '../lib/export.mjs';
import newMirror from './cmwrapper.mjs';
import { renumberNotes } from '../tst/js/apparatus.mjs';
import xmlFormat from '../lib/xml-formatter.mjs';

const _state = {
  dirHandle: null,
  configHandle: null,
  editions: new Map(),
  editionfiles: [],
  witnesses: new Map(),
  witnessesdirs: ['witnesses'],
  witnessesdirHandles: [],
  alignments: new Map(),
  alignmentsdir: 'alignments',
  alignmentsdirHandle: null,
  //alltexts: null
};

const serializer = new XMLSerializer();

const natSort = (new Intl.Collator(undefined, {numeric: true, sensitivity: 'base'})).compare;

const sidebar = {};

sidebar.click = (e,params) => {
  const targ = e.target;

  if(targ.closest('#filelist-toggler')) {
    sidebar.toggle();
    return;
  }

  const li = targ.closest('[data-path]');

  if(targ.closest('.closeicon')) {
    const list = targ.closest('ul');
    //if(list.id === 'alignlist' || list.id === 'edlist')
      warnUnsaved(li);
    //else
    //  closeBox(li);
    return;
  }

  if(li) {
    if(li.classList.contains('active') || li.classList.contains('loading')) return;
    document.querySelector('li[data-path].active')?.classList.remove('active');
    for(const box of document.querySelectorAll('.shadowbox'))
      box.classList.add('hidden');

    if(li.classList.contains('modified')) {
      li.classList.add('active');
      warnModified(li.dataset.path);
    }
    else {
      openBox(li,params);
      li.scrollIntoView({behavior: 'smooth', block: 'center'});
    }
  }

  if(e.target.closest('.addnew')) // TODO: also for witnesses
    newEditionPopup();
};

const findListType = li => {
  const maplist = new Map([ ['edlist',_state.editions],['witlist',_state.witnesses],['alignlist',_state.alignments] ]);
  const listname = li.closest('[id]').id;
  return maplist.get(listname);
};

const openBox = async (li,params) => {
  const type = findListType(li);

  if(li.classList.contains('loaded')) {
    const box = document.querySelector(`.shadowbox[data-path="${li.dataset.path}"]`);
    //box.style.display = 'flex';
    box.classList.remove('hidden');
    if(params) {
      const [facs, scrollel] = TSTViewer.checkParams(box.shadowRoot,params);
      const osd = await type.get(li.dataset.path).osd;
      if(osd && facs !== undefined && facs !== osd.currentPage()) osd.goToPage(facs);
      if(scrollel) scrollTo(scrollel);
    }
  }
  else {
    li.classList.add('loading');
    const loader = document.createElement('span');
    loader.className = 'loadingloader';
    li.prepend(loader);
    if(type === _state.alignments)
      startMatrixEditor(li.dataset.path);
    else
      await displayFile(type,li.dataset.path,params);
    li.classList.remove('loading');
    loader.remove();
    li.classList.add('loaded');
    const template = document.querySelector('#closeicon');
    const clone = document.importNode(template.content,true);
    li.appendChild(clone);
  }
  li.classList.add('active');
};

const closeBox = (li,loadnext=true) => {
  const type = findListType(li);
  const box = document.querySelector(`.shadowbox[data-path="${li.dataset.path}"]`);
  const appid = box.shadowRoot?.firstChild.dataset.appid;
  const transid = box.shadowRoot?.firstChild.dataset.transid;
  if(appid) {
    const bc = new BroadcastChannel('apparatus');
    bc.postMessage({uuid: appid, shutdown: true});
    bc.close();
  }
  if(transid) {
    const bc = new BroadcastChannel('transliterator');
    bc.postMessage({uuid: transid, shutdown: true});
    bc.close();
  }
  box.remove();
  li.classList.remove('loaded','modified');
  li.querySelector('.closeicon').remove();
  if(li.classList.contains('active')) {
    li.classList.remove('active');
    if(loadnext) {
      const firstLoaded = document.querySelector('#filelist-content .loaded');
      if(firstLoaded) {
        firstLoaded.click();
        firstLoaded.scrollIntoView({behaviour: 'smooth', block: 'center'});
      }
    }
  }
};

const startMatrixEditor = path => {
  const handle = _state.alignments.get(path).handle;
  const host = document.createElement('article');
  host.className = 'shadowbox';
  host.dataset.path = path;
  const iframe = document.createElement('iframe');
  const uuid = crypto.randomUUID();
  const bc = new BroadcastChannel('matrix-editor');
  bc.onmessage = e => {
    if(e.data.uuid === uuid && e.data.state === 'ready') {
      bc.postMessage({uuid: uuid, handle: handle});
      bc.close();
    }
  };
  iframe.src = `../matrix-editor/index.html?uuid=${uuid}`; 
  host.appendChild(iframe);
  document.querySelector('article').appendChild(host);
  //host.style.display = 'flex';
  host.classList.remove('hidden');
};

sidebar.show = () => sidebar.el.classList.remove('hidden');  

sidebar.hide = () => sidebar.el.classList.add('hidden');

sidebar.toggle = () => {
  if(sidebar.el.classList.contains('hidden'))
    sidebar.show();
  else
    sidebar.hide();
};

sidebar.makeListItem = (path, obj) => {
    const li = document.createElement('li');
    li.dataset.path = path;
    const span = document.createElement('span');
    if(obj.blockid) {
      span.append(obj.blockid);
      li.dataset.blockid = obj.blockid;
    }
    else
      span.append(obj.filename.replace(/\.xml$/,''));
    li.appendChild(span);
    if(obj.title) {
      li.append(': ');
      const small = document.createElement('small');
      small.append(obj.title);
      li.append(small);
    }
    return li;
};

sidebar.update = (type=null) => {
  if(!type || type === 'editions') {
    const edlist = document.getElementById('edlist');
    edlist.replaceChildren();
    const sortededs = [..._state.editions].sort((a, b) => natSort(a[1].filename,b[1].filename)); 
    for(const [path,obj] of sortededs) {
      const li = sidebar.makeListItem(path,obj);
      edlist.appendChild(li);
    }
  }
  if(!type || type === 'witnesses') {
    const witlist = document.getElementById('witlist');
    witlist.replaceChildren();
    const sortedwits = [..._state.witnesses].sort((a, b) => natSort(a[1].filename,b[1].filename)); 
    for(const [path,obj] of sortedwits) {
      const li = sidebar.makeListItem(path,obj);
      witlist.appendChild(li);
    }
  }
  if(!type || type === 'alignments') {
    const alignlist = document.getElementById('alignlist');
    alignlist.replaceChildren();
    const sortedaligns = [..._state.alignments].sort((a, b) => natSort(a[1].filename,b[1].filename)); 
    for(const [path,obj] of sortedaligns) {
      const li = sidebar.makeListItem(path,obj);
      alignlist.appendChild(li);
    }
  }
};

const displayFile = async (objmap, path, params) => {
  const obj = objmap.get(path);
  const doc = await handleToXML(obj.handle);
  const {shadow: shadow, scrollel: scrollel, osd: osd} = await shadowpreview(path, doc, params);
  // TODO: make this a worker
  if(osd) obj.osd = osd;
  hijackLinks(shadow);
  //shadow.host.style.display = 'flex';
  shadow.host.classList.remove('hidden');
  if(scrollel) scrollTo(scrollel);
  if(objmap === _state.editions)
    startEditMode(shadow,doc,path);
  else if(objmap === _state.witnesses)
    startWitnessMode(shadow,doc,path);
};

const scrollTo = el => {
  el.scrollIntoView({behaviour: 'smooth', block: 'center'});
  const doc = el.getRootNode();
  for(const highlit of doc.querySelectorAll('.highlit'))
    highlit.classList.remove('highlit');
  el.classList.add('highlit');
  doc.addEventListener('click',() => {
    el.classList.remove('highlit');
  },{once: true});
};

const injectHTML = (root,xmlDoc) => {
  const blackout = document.createElement('div');
  blackout.id = 'editblackout';
  blackout.classList.add('hidden');
  const shadowRoot = blackout.attachShadow({mode: 'open'});
  shadowRoot.innerHTML = popupHTML;
  root.appendChild(blackout);
  for(const closeicon of shadowRoot.querySelectorAll('.closeicon'))
    closeicon.addEventListener('click',closePopup.bind(null,blackout));
  for(const box of shadowRoot.querySelectorAll('.checklist'))
    box.addEventListener('click',updateCheckboxes);
  shadowRoot.querySelector('#collatebutton').addEventListener('click',collate.bind(null,xmlDoc));
  shadowRoot.getElementById('exportbutton').addEventListener('click',exportFile.bind(null,{root: root, doc: xmlDoc}));
  const blocks = xmlDoc.querySelectorAll('text lg[*|id], text l[*|id], text p[*|id], text div[*|id]'); // TODO: add 'text head[*|id]'
  addEditButtons(root,[...blocks].map(b => b.getAttribute('xml:id')),xmlDoc);
};

const addEditButtons = (root,ids,xmlDoc,buttons=['edittext','editnotes','editalign','updatealign','updateapp']) => { for(const id of ids) addEditButton(root,id,xmlDoc,buttons); };

const addEditButton = (root,id,xmlDoc,buttons=['edittext','editnotes','editalign','updatealign','updateapp']) => {
  const block = root.querySelector(`[id = "${id}"]`); 
  const alignmentexists = buttons.length > 1 ? document.querySelector(`#alignlist li[data-blockid="${id}"]`) : undefined; // don't bother if not needed 
  const wideblock = block.closest('.wide');
  const editbar = document.createElement('div');
  editbar.className = 'editbuttons';
  const iddiv = document.createElement('div');
  iddiv.textContent = id;
  iddiv.className = 'editid';
  editbar.append(iddiv);
  if(buttons.includes('edittext')) {
    const edittext = document.createElement('button');
    edittext.textContent = 'edit text';
    edittext.className = 'edittext';
    editbar.append(edittext);
  }
  if(buttons.includes('editnotes')) {
    const edittext = document.createElement('button');
    edittext.textContent = 'edit notes';
    edittext.className = 'editnotes';
    editbar.append(edittext);
  }
  if(buttons.includes('editalign')) {
    const editalign = document.createElement('button');
    editalign.textContent = 'edit alignment';
    editalign.className = alignmentexists ? 'editalign' : 'editalign hidden';
    editbar.append(editalign);
  }
  if(buttons.includes('updatealign')) {
    const updatealign = document.createElement('button');
    updatealign.className = 'updatealign';
    updatealign.textContent = alignmentexists ? 'update alignment' : 'create alignment';
    editbar.append(updatealign);
  }
  if(buttons.includes('updateapp')) {
    const updateapp = document.createElement('button');
    updateapp.className = alignmentexists ? 'updateapp' : 'updateapp hidden';
    updateapp.textContent = 'update apparatus';
    editbar.append(updateapp);
  }
  (wideblock || block).append(editbar);
  editbar.addEventListener('click',editbarClick.bind(null,root,id,xmlDoc));
};

const updateEditButtons = (li,blocks) => {
  const shadow = document.querySelector(`article.shadowbox[data-path="${li.dataset.path}"]`).shadowRoot;
  for(const block of blocks) {
    const lg = shadow.querySelector(`.text-block[id="${block}"]`);
    const editbuttons = lg.querySelector('.editbuttons') || lg.parentNode.querySelector('.editbuttons');
    editbuttons.querySelector('.editalign').classList.remove('hidden');
    editbuttons.querySelector('.updateapp').classList.remove('hidden');
    editbuttons.querySelector('.updatealign').textContent = 'update alignment';
  }
};

const editbarClick = (root,id,xmlDoc,e) => {
  const edittext = e.target.closest('.edittext');
  if(edittext) {
    startEditor(id,xmlDoc,e);
    return;
  }

  const editnotes = e.target.closest('.editnotes');
  if(editnotes) {
    startNoteEditor(id,xmlDoc,e);
    return;
  }

  const editalign = e.target.closest('.editalign');
  if(editalign) {
    const alignlist = document.querySelector('#alignlist');
    const li = alignlist.querySelector(`li[data-blockid="${id}"]`);
    if(li) {
      alignlist.parentNode.open = true;
      li.click();
      setTimeout(() => li.scrollIntoView({behavior: 'smooth', block: 'center'}),300);
    }
    else alert('No alignment created yet.');
    return;
  }

  const par = e.target.getRootNode();

  const updatealign = e.target.closest('.updatealign');
  if(updatealign) {
    const path = root.host.dataset.path;
    alignPopup({par: par, doc: xmlDoc, path: path, block: id});
    return;
  }

  const updateapp = e.target.closest('.updateapp');
  if(updateapp) {
    editApp({par: par, doc: xmlDoc, block: id});
    return;
  }
};
/*
const NSCleaner = (() => {
  const Sheet = (new DOMParser()).parseFromString(`
<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform" xmlns:tei="http://www.tei-c.org/ns/1.0" xmlns:xhtml="http://www.w3.org/1999/xhtml" exclude-result-prefixes="tei xhtml">
  <xsl:output method="xml" version="1.0" encoding="UTF-8" indent="yes"/>

  <xsl:template match="*">
    <xsl:element name="{local-name()}">
      <xsl:copy-of select="@*"/>
      <xsl:apply-templates/>
    </xsl:element>
  </xsl:template>
</xsl:stylesheet>
  `,'text/xml');
  const xproc = new XSLTProcessor();
  xproc.importStylesheet(Sheet);
  return xproc;
})();
*/
const cleanSerialize = el => {
  //const newdoc = NSCleaner.transformToFragment(el,el.ownerDocument);
  //return serializer.serializeToString(newdoc);
  // the above code unfortunately now adds the xhtml namespace
  const txt = serializer.serializeToString(el);
  return txt.replace(' xmlns="http://www.tei-c.org/ns/1.0"','');
  // TODO: is there a better way?
};

const startEditor = (id,xmlDoc,e) => {
  let p = e.target.closest('.lg, p');
  let tb = p.querySelector('.text-block') || p;
  const rootnode = e.target.getRootNode().querySelector('#recordcontainer');
  rootnode.classList.add('editing');
  //editbuttons.classList.add('disabled');

  const editdiv = document.createElement(tb.tagName.toLowerCase());
  editdiv.className = tb.className;
  editdiv.setAttribute('lang','en');
  tb.classList.add('hidden');
  tb.after(editdiv);

  const editbuttons = e.target.closest('.editbuttons');
  const block = xmlDoc.querySelector(`[*|id="${id}"]`);
  const xmltext = cleanSerialize(block);
  const cm = newMirror(editdiv,xmltext);
  const buttondiv = document.createElement('div');
  buttondiv.className = 'cmbuttons';
  const savebutton = document.createElement('button');
  savebutton.append('preview');
  savebutton.addEventListener('click',saveEditor.bind(null,cm,block,editdiv,editbuttons));
  const cancelbutton = document.createElement('button');
  cancelbutton.append('cancel');
  cancelbutton.addEventListener('click',cancelEditor.bind(null,cm,tb,editdiv));
  buttondiv.append(savebutton, cancelbutton);
  editdiv.appendChild(buttondiv);
};

const saveEditor = async (cm,block,editdiv,editbuttons,e) => {
  const str = `<TEI xmlns="http://www.tei-c.org/ns/1.0">${cm.state.doc.toString()}</TEI>`;
  const blockid = block.getAttribute('xml:id');
  const xmlDoc = block.ownerDocument; 
  const shadow = e.target.getRootNode();
  const parser = new DOMParser();
  const parsed = parser.parseFromString(str,'text/xml');
  const parsererror = parsed.querySelector('parsererror');
  if(parsererror) {
    alert(parsererror.textContent);
    return;
  }
  const newel = parsed.documentElement.firstElementChild;
  if(newel !== parsed.documentElement.lastElementChild) {
    alert('Only one root element is allowed.');
    return;
  }
  const newid = newel.getAttribute('xml:id');
  if(!newid) {
    alert('Root element must have an xml:id.');
    return;
  }
  if(newid !== blockid) {
    if(xmlDoc.querySelector(`[*|id="${newid}"]`)) {
      alert(`The xml:id was changed to "${newid}", but that is already in use elsewhere.`);
      return;
    }
    alert(`Warning: the xml:id was changed from "${blockid}" to "${newid}".`);
    block.setAttributeNS('http://www.w3.org/XML/1998/namespace','xml:id',newid);
    for(const standOff of xmlDoc.querySelectorAll(`standOff[corresp="#${blockid}"]`))
      standOff.setAttribute('corresp',`#${newid}`);
    shadow.querySelector(`#${blockid}`).setAttribute('id',newid);
  }
  const buttonnames = [...editbuttons.querySelectorAll('button')].map(b => b.className);
  block.after(xmlDoc.adoptNode(newel));
  block.remove();
  editdiv.remove();
  cm.destroy();
  await previewBlocks(shadow,xmlDoc,[newid],{mode: null});
  renumberNotes(shadow);
  const newblock = shadow.querySelector(`[id = "${newid}"]`); 
  for(const b of newblock.querySelectorAll('.diplo'))
    b.classList.remove('diplo');
  addEditButton(shadow,newid,xmlDoc,buttonnames);
  const rootnode = shadow.querySelector('#recordcontainer');
  TSTViewer.processMarkers(rootnode);
  rootnode.classList.remove('editing');
};

const cancelEditor = (cm,tb,editdiv,e) => {
  const rootnode = editdiv.getRootNode().querySelector('#recordcontainer');
  cm.destroy();
  editdiv.remove();
  tb.classList.remove('hidden');
  for(const anchor of tb.querySelectorAll('span.anchor'))
    delete anchor.dataset.anno;
  tb.removeEventListener('mouseup',copyAnchorDeets);
  const notes = tb.parentNode.querySelector('.apparatus-block .hiddennotes');
  if(notes) {
    while(notes.lastChild)
      notes.after(notes.lastChild);
    notes.remove();
  }
  //editbuttons.classList.remove('disabled');
  rootnode.classList.remove('editing');
};

const startNoteEditor = (id,xmlDoc,e) => {
  const rootnode = e.target.getRootNode().querySelector('#recordcontainer');
  rootnode.classList.add('editing');

  const editbuttons = e.target.closest('.editbuttons');
  const p = e.target.closest('.lg');
  let ab = p.querySelector('.apparatus-block');
  if(ab) {
    const divider = ab.querySelector('hr.apparatus-divider');
    if(divider) {
      const hiddennotes = document.createElement('div');
      hiddennotes.className = 'hiddennotes hidden';
      while(divider.nextSibling)
        hiddennotes.appendChild(divider.nextSibling);
      divider.after(hiddennotes);
    }
  }

  const tb = p.querySelector('.text-block');
  const editdiv = document.createElement('div');
  editdiv.setAttribute('lang','en');
  editdiv.appendChild(document.createElement('hr'));
  tb.appendChild(editdiv);
  for(const anchor of tb.querySelectorAll('span.anchor'))
    anchor.dataset.anno = anchor.id;
  tb.addEventListener('mouseup',copyAnchorDeets);

  const oldnotes = [1,2,3,4].map(n => xmlDoc.querySelector(`standOff[corresp="#${id}"][type="notes${n}"]`)).filter(n => n);
  let xmltext = oldnotes.reduce((acc, cur) =>  acc + cleanSerialize(cur) + '\n','');
  if(xmltext === '')
    xmltext = `<standOff corresp="#${id}" type="notes1">\n\n</standOff>`;

  const cm = newMirror(editdiv,xmltext,'notes');
  const buttondiv = document.createElement('div');
  buttondiv.className = 'cmbuttons';
  const savebutton = document.createElement('button');
  savebutton.append('preview');
  savebutton.addEventListener('click',saveNoteEditor.bind(null,cm,oldnotes,id,xmlDoc,editdiv,editbuttons));
  const cancelbutton = document.createElement('button');
  cancelbutton.append('cancel');
  cancelbutton.addEventListener('click',cancelEditor.bind(null,cm,tb,editdiv));
  buttondiv.append(savebutton, cancelbutton);
  editdiv.appendChild(buttondiv);
};

const copyAnchorDeets = async e => {
  const anchor = e.target.closest('span.anchor');
  if(!anchor) return;
  
  const tBox = document.createElement('div');
  tBox.id = 'tooltip';
  e.target.getRootNode().appendChild(tBox);
  const yCoord = e.clientY || e.changedTouches[0].clientY;
  const xCoord = e.clientX || e.changedTouches[0].clientX;
  tBox.style.top = (yCoord + 10) + 'px';
  tBox.style.left = (xCoord + 1) + 'px';
  const lang = anchor.getRootNode().querySelector('section[data-teiname="teiHeader"]')?.lang || 'en';
  const notexml = `<note xml:lang="${lang}" target="#${anchor.id}"> </note>`;
  try {
    await navigator.clipboard.writeText(notexml);
    tBox.append('Copied!');
  } catch {
    tBox.append('Couldn\'t copy to clipboard.');
  }
  setTimeout(() => tBox.remove(),300);
};

const saveNoteEditor = async (cm,oldnotes,id,xmlDoc,editdiv,editbuttons,e) => {
  const str = `<TEI xmlns="http://www.tei-c.org/ns/1.0">${cm.state.doc.toString()}</TEI>`;
  const shadow = e.target.getRootNode();
  const parser = new DOMParser();
  const parsed = parser.parseFromString(str,'text/xml');
  const parsererror = parsed.querySelector('parsererror');
  if(parsererror) {
    alert(parsererror.textContent);
    return;
  }
  for(const el of parsed.documentElement.children) {
    if(el.nodeName !== 'standOff') {
      alert(`<${el.nodeName}> is not allowed here. Only <standOff> elements can be used.`);
      return;
    }
    const corresp = el.getAttribute('corresp') || 'empty';
    if(corresp !== `#${id}`) {
      alert(`The corresp attribute should be #${id}, not ${corresp}.`);
      return;
    }
    const type = el.getAttribute('type') || 'empty';
    if(!['notes1','notes2','notes3','notes4'].includes(type)) {
      alert(`The type attribute must be notes1, notes2, notes3, or notes4 (not ${type}).`);
      return;
    }
  }
  const buttonnames = [...editbuttons.querySelectorAll('button')].map(b => b.className);
  for(const newel of parsed.querySelectorAll(':scope > standOff')) {
    if(newel.textContent.trim() === '') continue;
    const adopted = xmlDoc.adoptNode(newel);
    if(oldnotes.length > 0)
      oldnotes[0].after(adopted);
    else
      xmlDoc.documentElement.appendChild(adopted);
  }
  for(const oldnote of oldnotes)
    oldnote.remove();
  editdiv.remove();
  cm.destroy();
  await previewBlocks(shadow,xmlDoc,[id],{mode: null});
  renumberNotes(shadow);
  const newblock = shadow.querySelector(`[id = "${id}"]`); 
  for(const b of newblock.querySelectorAll('.diplo'))
    b.classList.remove('diplo');
  addEditButton(shadow,id,xmlDoc,buttonnames);
  const rootnode = shadow.querySelector('#recordcontainer');
  rootnode.classList.remove('editing');
};

const closePopup = (blackout,e) => {
  blackout.classList.add('hidden');
  for(const popup of blackout.shadowRoot.querySelectorAll('.popup'))
    popup.classList.add('hidden');
};

const injectCSS = root => {
    const style = new CSSStyleSheet;
    style.replaceSync(
`
@font-face {
  'Alegreya Sans';
  src: url('../fonts/AlegreyaSans-Regular.ttf');
  font-weight: normal;
  font-style: normal;
}
@font-face {
  'Alegreya Sans';
  src: url('../fonts/AlegreyaSans-Bold.ttf');
  font-weight: bold;
  font-style: normal;
}

#editbar {
  position: sticky;
  top: 0;
  z-index: 10;
  background: rgb(232,232,231);
  display: flex;
  font-family: 'Alegreya Sans';
}
#editblackout {
    z-index: 10;
    position: fixed;
    display: flex;
    align-items: center;
    justify-content: center;
    left: 0;
    top: 0;
    width: 100vw;
    height: 100vh;
    background: none;
    backdrop-filter: blur(5px) brightness(60%) saturate(150%);
}
button {
    margin: 0 0.3rem 0 0.3em;
    padding: 0.3rem;
    font-size: 1.3rem;
    border-radius: 2px 2px 0 0;
    border: none;
    background: none;
    color: black;
    height: fit-content;
    font-size: 1.1rem;
    cursor: pointer;
}
button.important {
    font-weight: bold;
}
button.disabled {
    font-weight: normal;
    opacity: 0.5;
    cursor: default;
}
#topbar_messages {
  font-size: 1.1rem;
  padding: 0.35rem 0 0 0.3rem;
}

button:not(.disabled):hover {
  background-color: rgba(68,24,155,0.9);
  color: white;
}
#buttoncontainer {
    top: 1.4rem;
}

#button_savebutton {
  /*display: none;*/
}

.editbutton {
    height: 1.4rem;
    width: 1.4rem;
    background-color: rgb(249,202,121);
    border-color: rgb(240,202,121);
    border-radius: 0.3rem;
    padding: 0;
    margin: 0;
    position: relative;
    left: -1rem;
    top: 0;
    flex-shrink: 0;
}
.editbutton svg {
    height: 0.7rem;
    width: 0.7rem;
    position: relative;
    top: 0;
    left: 0.2rem;
}
.editbutton:hover {
    background-color: #eeee99;
    border-color: #eeee00;
}
.edited {
    border: 1px dashed red;
    border-radius: 10px;
    margin-bottom: 5px;
    margin-left: -5px;
    padding-left: 5px;
}

*:not(.diplo):has(> .editbuttons), div.lg:not(.diplo):has(> .editbuttons) {
  position: relative;
  padding-bottom: 1.5rem;
  margin-bottom: 1.5rem;
}

*:not(.diplo):has(>.editbuttons):hover {
  background: rgb(245,245,238);
}

*:not(.diplo):has(>.editbuttons):hover > .editbuttons {
  visibility: visible;
}

.editbuttons {
  font-family: 'Alegreya Sans';
  font-size: 1rem;
  display: flex;
  flex-direction: row;
  gap: 1rem;
  position: absolute;
  bottom: -1.5rem;
  width: 100%;
  visibility: hidden;
  background: rgb(245,245,238);
}

/*.editbuttons.disabled*/ .editing .editbuttons {
  display: none;
}

.editbuttons button, .cmbuttons button {
  font-size: 1rem;
  border-radius: 2px;
  background: rgb(226,226,223);
  border: 1px solid black;
}
.cm-editor {
  font-size: 1.1rem;
}

.cmbuttons {
  display: flex;
  justify-content: center;
  gap: 0.5rem;
  margin-top: 1rem;
}

.hidden {
  display: none !important;
}
`
    );
    root.adoptedStyleSheets.push(style);
};

const fillBlocks = (par,blocks) => {
    const els = [...blocks].map(block => {
      const xmlid = block.getAttribute('xml:id');
      const obj = {textContent: xmlid, value: xmlid, dataset: {} };
      const corresp = block.getAttribute('corresp');
      if(corresp) obj.dataset.corresp = corresp.replaceAll(/#/g,'');
      /*
      const alignlist = document.getElementById('alignlist');
      const path = alignlist.querySelector(`[data-blockid="${xmlid}"]`)?.dataset.path;
      if(path && _state.alignments.has(path))
        obj.dataset.path = path;
      else 
        obj.disabled = true; 
      */
      return obj;
    });
    const blocklist = par.querySelector('#editblackout').shadowRoot.querySelector('#blocklist .checklist');
    //blocklist.replaceChildren();
    appendList(blocklist,els);
};

const addSaveButton = (topbar,xmlDoc,path) => {
  const savebutton = document.createElement('button');
  savebutton.className = 'important disabled';
  savebutton.id = 'button_savebutton';
  savebutton.append('Save');
  savebutton.addEventListener('click',saveDoc.bind(null,{doc: xmlDoc, path: path}));
  //savebutton.addEventListener('click',saveAs);
  topbar.appendChild(savebutton);

  const messagediv = document.createElement('div');
  messagediv.id = 'topbar_messages';
  topbar.appendChild(messagediv);

  const allchanges = {attributes: true, childList: true, subtree: true, characterData: true};
  const observer = new MutationObserver(() => {
    //if(topbar.classList.contains('hidden'))
      topbar.classList.remove('hidden');
    savebutton.classList.remove('disabled');
    // catch the first mutation event, then sleep for 1 second
    observer.disconnect();
    setTimeout(() => observer.observe(xmlDoc.documentElement,allchanges), 1000);
  });
  observer.observe(xmlDoc.documentElement,allchanges);
};

const startWitnessMode = (par,xmlDoc,path) => {
  injectCSS(par);
  /* // Not yet needed
  const blackout = document.createElement('div');
  blackout.id = 'editblackout';
  blackout.classList.add('hidden');
  */
  const topbar = document.createElement('nav');
  topbar.id = 'editbar';
  topbar.className = 'hidden';
  addSaveButton(topbar,xmlDoc,path);

  par.firstChild.insertBefore(topbar, par.firstChild.firstChild);

  const blocks = xmlDoc.querySelectorAll('text lg[*|id], text l[*|id], text p[*|id], text div[*|id]'); // TODO: add 'text head[*|id]'
  addEditButtons(par,[...blocks].map(b => b.getAttribute('xml:id')),xmlDoc,['edittext']);
}

const startEditMode = (par,xmlDoc,path) => {
  injectCSS(par);
  injectHTML(par,xmlDoc);
  const blocks = xmlDoc.querySelectorAll('text lg[*|id], text l[*|id], text p[*|id],text div[*|id]');
  fillBlocks(par,blocks);
  const topbar = document.createElement('nav');
  topbar.id = 'editbar';

  const alignbutton = document.createElement('button');
  alignbutton.id = 'button_alignbutton';
  alignbutton.append('Update alignments');
  topbar.appendChild(alignbutton);
  alignbutton.addEventListener('click',alignPopup.bind(null,{par: par, doc: xmlDoc, path: path}));

  const editbutton = document.createElement('button');
  editbutton.id = 'button_editbutton';
  editbutton.append('Update apparatus');
  topbar.appendChild(editbutton);
  editbutton.addEventListener('click',editApp.bind(null,{par: par, doc: xmlDoc}));

  const headerbutton = document.createElement('button');
  headerbutton.id = 'button_headerbutton';
  headerbutton.append('Edit metadata');
  topbar.appendChild(headerbutton);
  headerbutton.addEventListener('click',editHeader.bind(null,{par: par, doc: xmlDoc}));

  const exportbutton = document.createElement('button');
  exportbutton.id = 'button_exportbutton';
  exportbutton.append('Export');
  topbar.appendChild(exportbutton);
  exportbutton.addEventListener('click',showExportOptions.bind(null,{par: par, doc: xmlDoc}));
  /*
  const savebutton = document.createElement('button');
  savebutton.className = 'important disabled';
  savebutton.id = 'button_savebutton';
  savebutton.append('Save');
  savebutton.addEventListener('click',saveDoc.bind(null,{doc: xmlDoc, path: path}));
  //savebutton.addEventListener('click',saveAs);
  topbar.appendChild(savebutton);
  */
  addSaveButton(topbar,xmlDoc,path);

  par.firstChild.insertBefore(topbar, par.firstChild.firstChild);
  /*
  const allchanges = {attributes: true, childList: true, subtree: true, characterData: true};
  const observer = new MutationObserver(() => {
    savebutton.classList.remove('disabled');
    // catch the first mutation event, then sleep for 1 second
    observer.disconnect();
    setTimeout(() => observer.observe(xmlDoc.documentElement,allchanges), 1000);
  });
  observer.observe(xmlDoc.documentElement,allchanges);
  */
};

const parseScript = el => {
  const lang = el.getAttribute('xml:lang');
  if(lang === 'ta') return ['Tamil','ta','tamil'];
  else if(lang.endsWith('-Deva'))
      return ['Devanagari','sa','devanagari']; // TODO: other languages
  return null;
};

const showExportOptions = (opts,e) => {
    const blackout = opts.par.querySelector('#editblackout');
    blackout.classList.remove('hidden');
    blackout.shadowRoot.querySelector('#export-popup').classList.remove('hidden');
    if(!blackout.shadowRoot.querySelector('#export-script')) {
      const script = parseScript(opts.doc.querySelector('text'));
      if(script) {
        const div = document.createElement('div');
        div.innerHTML = `<input id="export-script" type="checkbox" data-lang="${script[1]}" data-script="${script[2]}" checked="true" /><label for="export-script">Use ${script[0]} script</label>`;
        blackout.shadowRoot.querySelector('#export-options').appendChild(div);
      }
    }
};

const exportFile = async opts => {
    const outdoc = await exportLaTeX(opts.doc,'../',opts.root.querySelector('#editblackout').shadowRoot);
    const thisFilename = opts.root.host.dataset.path.split('/').pop();
    const basename = thisFilename.substring(0,thisFilename.lastIndexOf('.'));
    const fileHandle = await showSaveFilePicker({
        suggestedName: `${basename}.tex`,
        types: [
            { description: 'LaTeX', accept: { 'application/x-latex': [ '.tex'] } }
        ],
    });
    const file = new Blob([outdoc], {type: 'text/x-tex;charset=utf-8'});
    const writer = await fileHandle.createWritable();
    writer.write(file);
    writer.close();
};
const saveDoc = async (opts, e) => {
  const button = e.target.closest('button');
  if(button.classList.contains('disabled')) return;
  
  fsObserver.epause(true);
  fsObserver.wpause(true);
  const out = serializer.serializeToString(opts.doc);
  const handle = _state.editions.get(opts.path)?.handle || _state.witnesses.get(opts.path)?.handle;
  const writable = await handle.createWritable();
  await writable.write(out);
  await writable.close();
  
  fsObserver.epause(false);
  fsObserver.wpause(false);

  for(const edited of button.getRootNode().querySelectorAll('.edited'))
    edited.classList.remove('edited');

  const msgbox = button.parentNode.querySelector('#topbar_messages');
  msgbox.textContent = `Saved to ${opts.path}.`;
  setTimeout(() => {
    msgbox.textContent = '';
    const topbar = msgbox.parentNode;
    if(topbar.children.length === 2) // only save button is present
      topbar.classList.add('hidden');
  },1000);

  button.classList.add('disabled');
};

const alignPopup = async (opts,e) => {
  const blackout = opts.par.querySelector('#editblackout');
  blackout.classList.remove('hidden');
  const shadow = blackout.shadowRoot;
  const popup = shadow.querySelector('#aligner-popup');
  popup.classList.remove('hidden');
  const res = {alltexts: new Map(), allblocks: new Set()};
  const warnings = [];
 
  // do edition first
  warnings.push(...processFile(opts.doc, opts.path, res));
  const edsiglamap = new Map(res.alltexts);
  const edsiglaarr = [...edsiglamap];
  const first = edsiglaarr[0][0];
  shadow.querySelector('#targetedition').innerHTML = `<option value="${first}"></option>`;
  shadow.querySelector('#targetedition').value = first;
  res.alltexts = new Map();

  // do witnesses
  for(const [path, obj] of _state.witnesses) {
    // TODO: use Promise.all()?
    const witdoc = await handleToXML(obj.handle);
    warnings.push(...processFile(witdoc, path, res));
  }

  const sigla = [...edsiglamap.keys(), ...[...res.alltexts.keys()].sort(natSort)];
  const fib = popup.querySelector('#file-input-box .checklist');
  appendList(fib, sigla);
  acPcButtons(fib,res.alltexts);

  if(!popup.querySelector('#xmltags div')) {
    populateFilters(popup);
    // TODO: ignore next line if there are saved preferences
    languageSpecificOptions(opts.doc.querySelector('text'),popup);
  }

  const xmlidsbox = popup.querySelector('#xml-ids-box');
  const singleblock = popup.querySelector('#align-singleblock');
  if(opts.block) {
    xmlidsbox.classList.add('hidden');
    singleblock.classList.remove('hidden');
    singleblock.textContent = opts.block;
    appendList(xmlidsbox.querySelector('.checklist'), [{textContent: opts.block, value: opts.block, checked: true}]);
  }
  else {
    singleblock.classList.add('hidden');
    xmlidsbox.classList.remove('hidden');
    const textblocklist = new Set(
      [...shadow.querySelectorAll('#blocklist .checklist input[value]')].map(i => i.value)
    );
    // TODO: fill xml-ids-box in fillBlocks()
    const blocks = [...res.allblocks].sort(natSort).map(b => {
      const obj = { textContent: b, value: b };
      if(!textblocklist.has(b)) obj.disabled = true; // TODO: Why is this needed?
      return obj;
    });;
    appendList(xmlidsbox.querySelector('.checklist'), blocks);
  }
  if(warnings.length > 0)
    alert(warnings.join('\n'));

  for(const [key, val] of edsiglaarr)
    res.alltexts.set(key,val);

  const hostshadow = popup.getRootNode().host.getRootNode();
  const filename = hostshadow.host.dataset.path;
  Prefs.align.load(filename,popup);

  const button = document.createElement('button');
  button.textContent = 'Align';
  button.id = 'alignsubmit';
  shadow.querySelector('#submitdiv').replaceChildren(button);
  button.addEventListener('click',align.bind(null, shadow, res.alltexts));
  /*
  if(opts.block) {
    const checkbox = xmlidsbox.querySelector(`input[value="${opts.block}"]`);
    if(!checkbox) return;

    checkbox.checked = true;
    checkbox.scrollIntoView({behavior: 'smooth', block: 'center'});
    // TODO: only select texts already aligned (if exists)?
    popup.querySelector('#file-input-box input[name="selectall"]').click();
  }
  */
};

const updateAlignment = async (alignment, newdata) => {
  const alignobj = _state.alignments.get(alignment.path);
  const alignxml = alignment.xml;
  const NS = alignment.xml.documentElement.namespaceURI;
  for(const row of newdata.rows) {
    const existing = alignment.xml.querySelector(`TEI[n="${row.siglum}"]`);
    if(existing)
      existing.replaceChildren(row.text);
    else {
      const TEI = alignment.xml.createElementNS(NS,'TEI');
      TEI.setAttribute('n',row.siglum);
      TEI.appendChild(row.text);
      alignment.xml.documentElement.appendChild(TEI);
    }
  }
  
  const listWit = alignment.xml.querySelector('listWit');
  const tempel = alignment.xml.createElementNS(NS,'TEI');
  tempel.innerHTML = newdata.witnesses;
  for(const witness of tempel.firstChild.childNodes) {
    if(witness.nodeType !== 1) continue;
    const xmlid = witness.getAttribute('xml:id');
    const existingwit = listWit.querySelector(`[*|id="${xmlid}"]`);
    if(existingwit)
      listWit.replaceChild(witness.cloneNode(true),existingwit);
    else
      listWit.appendChild(witness.cloneNode(true));
  }

  const nexml = (new DOMParser()).parseFromString(newdata.tree, 'text/xml');
  const tree = nexml.querySelector('tree');
  const thisid = tree.getAttribute('id');
  if(alignment.xml.querySelector(`tree[id="${thisid}"]`)) {
    let n = 1;
    let newid = `${thisid}(${n})`;
    n = n + 1;
    while(alignment.xml.querySelector(`tree[id="${newid}"]`)) {
      newid = `${thisid}(${n})`;
      n = n + 1;
    }
    tree.setAttribute('id',newid);
    tree.setAttribute('label',`${tree.getAttribute('label')}(${n-1})`);
  }
  const xenoData = alignment.xml.querySelector('teiHeader > xenoData') || (() => {
    const header = alignment.xml.querySelector('teiHeader') || (() => {
      const h = alignment.xml.createElementNS(NS,'teiHeader');
      alignment.xml.documentElement.appendChild(h);
      return h;
    })();
    const newel = alignment.xml.createElementNS(NS,'xenoData');
    header.appendChild(newel);
    return newel;
  })();
  const stemmael = alignment.xml.createElementNS(NS,'stemma');
  stemmael.setAttribute('format','nexml');
  stemmael.id = 'stemma' + [...xenoData.querySelectorAll('stemma')].length;
  stemmael.appendChild(nexml.firstChild.cloneNode(true));
  xenoData.appendChild(stemmael);

  const out = serializer.serializeToString(alignment.xml);
  const handle = _state.alignments.get(alignment.path).handle;
  const writable = await handle.createWritable();
  await writable.write(out);
  await writable.close();
};

const toIsh = (arr,lang) => {
  for(const text of arr) {
    if(text.remove) continue;
    const transliterated = lang === 'bo' ? 
      Sanscript.t(text.text,'wylie','wylish') :
      Sanscript.t(text.text,'iast','slpish');
    text.text = transliterated.replaceAll(/\s+/g,' ');
  }
};

const preProcess = async (shadow,alltexts) => {
  const res = alignPreflight(shadow, alltexts, true);
  const lang = res.meta.lang.split('-')[0];
  const splitfunc = findSplitfunc(res.meta.tokenization);

  for(const todo of res.todo) {
    const filepath = document.querySelector(`#alignlist li[data-blockid='${todo.block}']`)?.dataset.path;
    const alignfile = _state.alignments.get(filepath);
    if(alignfile) {
      const xml = await handleToXML(alignfile.handle);
      checkAlignment(xml,todo); // mutates workerdata
      if(todo.skip) {
        todo.workerdata[0] = [];
        continue;
      }
      todo.alignment = {path: filepath, xml: xml};
      todo.workerdata[0] = todo.workerdata[0].filter(el => !el.skip);
    }

    toIsh(todo.workerdata[0],lang);
    filterTexts(todo.workerdata[0],splitfunc,res.meta.filtersindices);
  }
  return res;
};

const align = async (shadow, alltexts, e) =>  {
  const hostshadow = shadow.getRootNode().host.getRootNode();
  const filename = hostshadow.host.dataset.path;
  Prefs.align.save(filename,shadow.querySelector('#aligner-popup'));  

  const res = await preProcess(shadow,alltexts);

  const alignworker = new Worker('../lib/multialignworker.mjs',{type: 'module'});

  const messagediv = document.createElement('div');
  messagediv.id = 'alignmessage';
  const spinnerdiv = document.createElement('div');
  spinnerdiv.dataset.max = res.todo.length;
  spinnerdiv.dataset.cur = 0;
  spinnerdiv.id = 'alignspinner';
  spinnerdiv.className = 'spinner';
  spinnerdiv.style.display = 'block';
  shadow.querySelector('#alignsubmit').replaceWith(spinnerdiv, messagediv);

  const doOne = async (arr, num) => {
    if(num === arr.length) {
      // TODO: close popup, open alignments sidebar
      spinnerdiv.classList.add('hidden');
      messagediv.textContent = `Done.`;
      sidebar.update('alignments');
      const blocks = arr.map(o => o.block);
      const loadededs = document.querySelectorAll('#edlist li.loaded');
      for(const ed of loadededs)
        updateEditButtons(ed,blocks);
      fsObserver.apause(false);
      setTimeout(() => shadow.querySelector('#aligner-popup .closeicon').click(),300);
      return;
    }

    const obj = arr[num];

    if(obj.skip === true) {
      messagediv.textContent = `Skipping ${obj.block}...`;
      doOne(arr, num + 1);
    }

    else if(obj.hasOwnProperty('alignment')) {

      messagediv.textContent = `Updating ${obj.block}...`;

      if(obj.workerdata[0].length === 0) {
        if(obj.remove.length === 0) console.log('something went wrong here');
        for(const id of obj.remove) {
          obj.alignment.xml.querySelector(`TEI[n="${id}"]`).remove();
        }
        const out = serializer.serializeToString(obj.alignment.xml);
        const handle = _state.alignments.get(obj.alignment.path).handle;
        const writable = await handle.createWritable();
        await writable.write(out);
        await writable.close();

        doOne(arr, num + 1);
        return;
      }

      Realigner.init({xml: obj.alignment.xml, textsinfo: res.meta.alltexts});
      const bc = new BroadcastChannel('realigner');
      let ret;
      bc.onmessage = async e => { 
        if(e.data !== 'done') return;
        await updateAlignment(obj.alignment, ret);
        messagediv.textContent = `Wrote to ${obj.alignment.path}.`;
        doOne(arr,num + 1);
        bc.close();
      };
      const opts = {
        tokenization: res.meta.tokenization,
        recursive: res.meta.scoring.recursive, 
        targeted: res.meta.targetedition, 
        scores: {...res.meta.scoring, prop: 'norm' },
        lang: obj.workerdata[0][0].lang.split('-')[0]
      };
      const toremove = new Set(obj.toremove || []);
      ret = Realigner.realign(obj.workerdata[0],toremove,opts);
    }

    else {
      messagediv.textContent = `Aligning ${obj.block}...`;
      alignworker.onmessage = async e => {
        if(e.data.hasOwnProperty('progress')) {
          if(e.data.hasOwnProperty('message')) messagediv.textContent = e.data.message;
          return;
        }
        const filtersmap = new Map(obj.workerdata[0].map(t => [t.siglum,t.filters]));
        const newmeta = {block: obj.block};
        Object.assign(newmeta,res.meta);
        const finished = postProcess(e.data,filtersmap,newmeta);
        const fname = obj.block + '.xml';
        const handle = await _state.alignmentsdirHandle.getFileHandle(fname, {create: true});
        const writable = await handle.createWritable();
        await writable.write(finished);
        await writable.close();
        await maybeAddTo(handle,_state.alignmentsdir + '/',_state.alignments,'teiCorpus');
        doOne(arr, num + 1);
      }
      alignworker.postMessage(obj.workerdata);
    }
  };
  fsObserver.apause(true);
  doOne(res.todo,0);
};

const collate = async (xmlDoc,e) => {
  const popup = e.target.closest('#variants-popup');
  const shadow = popup.getRootNode().host.getRootNode();
  const filename = shadow.host.dataset.path;
  //const doc = await handleToXML(_state.editions.get(filename).handle);
  const alignments = new Map([..._state.alignments].map(el => {
      return [el[1].blockid, {
        filename: el[1].filename,
        path: el[0],
        handle: el[1].handle
      }];
    })
  );
  const opts = {
    mode: 'filesystem',
    witnesses: new Map([..._state.witnesses,..._state.editions])
  };
  Prefs.collate.save(filename,popup);
  const blocklist = await doCollate(xmlDoc,shadow,alignments,popup,opts);
  renumberNotes(shadow);
  addEditButtons(shadow,blocklist,xmlDoc);
};

const checkAlignment = (alignfile, todo) => {
  let skipall = true;
  const toremove = [];
  for(const text of todo.workerdata[0]) {
    const alignblock = alignfile.querySelector(`TEI[n='${text.siglum}']`);
    if(!alignblock) {
      skipall = false;
      continue;
    }
    const ws = [...alignblock.querySelectorAll('w')];
    const aligntext = ws.reduce((a,c) => a + c.textContent,'');
    if(aligntext === text.text) text.skip = true;
    else skipall = false;
  }
  for(const block of alignfile.querySelectorAll('TEI')) {
    const siglum = block.getAttribute('n');
    const text = todo.workerdata[0].find(el => el.siglum === siglum);
    if(!text) {
      toremove.push(siglum);
      skipall = false;
    }
  }
  if(skipall) todo.skip = true;
  if(toremove.length > 0) todo.remove = toremove;
};

const editHeader = (opts,e) => {
  const blackout = opts.par.querySelector('#editblackout');
  blackout.classList.remove('hidden');
  const popup = blackout.shadowRoot.querySelector('#header-popup');
  popup.classList.remove('hidden');
  const headerxml = xmlFormat(cleanSerialize(opts.doc.querySelector('teiHeader')),{indentation: '  ',collapseContent: true, lineSeparator: '\n'});
  const editbox = popup.querySelector('#headereditbox');
  editbox.replaceChildren();
  const cm = newMirror(editbox,headerxml);
  const updatebutton = document.createElement('button');
  updatebutton.textContent = 'Update';
  updatebutton.id = 'updateheaderbutton';
  popup.querySelector('#updateheaderbutton').replaceWith(updatebutton);
  updatebutton.addEventListener('click',updateHeader.bind(null,cm,opts.doc));
};

const updateHeader = async (cm,xmlDoc,e) => {
  const str = `<TEI xmlns="http://www.tei-c.org/ns/1.0">${cm.state.doc.toString()}</TEI>`;
  const shadow = e.target.getRootNode();
  const parser = new DOMParser();
  const parsed = parser.parseFromString(str,'text/xml');
  const parsererror = parsed.querySelector('parsererror');
  if(parsererror) {
    alert(parsererror.textContent);
    return;
  }
  const newel = parsed.documentElement.firstElementChild;
  if(newel !== parsed.documentElement.lastElementChild) {
    alert('Only one root element is allowed.');
    return;
  }
  if(newel.nodeName !== 'teiHeader') {
    alert('Root element must be <teiHeader>.');
    return;
  }
  xmlDoc.querySelector('teiHeader').replaceWith(xmlDoc.adoptNode(newel));
  cm.destroy();
  const popup = e.target.closest('.popup'); // e.target changes after previewHeader somehow
  await previewHeader(shadow,xmlDoc,{mode: null});
  popup.querySelector('.closeicon').click();
};

const editApp = (opts,e) => {
  const blackout = opts.par.querySelector('#editblackout');
  blackout.classList.remove('hidden');
  const popup = blackout.shadowRoot.querySelector('#variants-popup');
  popup.classList.remove('hidden');
  const alignlist = document.getElementById('alignlist');
  const fieldset = popup.querySelector('#blocklist');
  const singleblock = popup.querySelector('#app-singleblock');
  const collatebutton = popup.querySelector('#collatebutton');
  fieldset.querySelector('.checklist input[name="selectall"]').checked = false;
  if(opts.block) {
    fieldset.classList.add('hidden');
    singleblock.classList.remove('hidden');
    singleblock.textContent = 'Update the alignment first.';
    for(const input of fieldset.querySelectorAll('.checklist input[type="checkbox"][value]')) {
      if(input.value === opts.block) {
        const path = alignlist.querySelector(`[data-blockid="${input.value}"]`)?.dataset.path;
        if(path && _state.alignments.has(path)) {
          input.dataset.path = path;
          input.disabled = false;
          input.checked = true;
          singleblock.textContent = opts.block;
          collatebutton.disabled = false;
        }
        else { 
          input.disabled = true; 
          input.checked = false; 
          collatebutton.disabled = true;
        }
        continue;
      }
      input.checked = false;
      input.disabled = true;
    }
  }
  else {
    fieldset.classList.remove('hidden');
    singleblock.classList.add('hidden');
    singleblock.textContent = '';
    let oneenabled = false;
    for(const input of fieldset.querySelectorAll('.checklist input[type="checkbox"][value]')) {
      if(input.value === opts.block) continue;
      input.checked = false;
      const path = alignlist.querySelector(`[data-blockid="${input.value}"]`)?.dataset.path;
      if(path && _state.alignments.has(path)) {
        input.dataset.path = path;
        input.disabled = false;
        oneenabled = true;
      }
      else 
        input.disabled = true; 
    }
    if(oneenabled) collatebutton.disabled = false;
    else collatebutton.disabled = true;
  }
  Prefs.collate.load(opts.par.host.dataset.path,popup);
};

const hijackLinks = par => {
  const aViewer = new AlignmentViewer(par);

  par.addEventListener('click', async e => {
    const msid = e.target.closest('a.msid');
    if(msid) {
      e.preventDefault();
      const url = new URL(msid.href,'http://localhost');
      const path = url.pathname.replace(/^\//,'');
      const lis = [...document.querySelectorAll('#filelist-content li[data-path]')].sort((a,b) => b.dataset.path.length - a.dataset.path.length);
      for(const li of lis) {
        if(path.endsWith(li.dataset.path)) {
            const search = new URLSearchParams(url.search);
            sidebar.click({target: li},search);
            return;
        }
      }
    }
    const apointer = e.target.closest('.alignment-pointer');
    if(apointer) {
      e.preventDefault();
      const url = new URL(apointer.href,'http://localhost');
      const path = url.pathname.replace(/^\//,'');
      const lis = [...document.querySelectorAll('#alignlist li[data-path]')].sort((a,b) => b.dataset.path.length - a.dataset.path.length);
      for(const li of lis) {
        if(path.endsWith(li.dataset.path)) {
            const handle = _state.alignments.get(li.dataset.path).handle;
            const xml = await handleToXML(handle);
            aViewer.showXML(xml);
            return;
        }
      }
    }
  });
};

const isXML = async (handle,opts) => {
  const parel = opts.type || 'TEI';
  if(!handle.name.endsWith('.xml')) return false;

  const xml = await handleToXML(handle);
  if(xml.documentElement.nodeName === parel)
    return xml;
  else return false;
};

const maybeAddTo = async (entry, path, filemap, type = 'TEI') => {
  if(entry.kind === 'file') {
    const teiFile = await isXML(entry,{type: type});
    if(teiFile) {
      const obj = {
        filename: entry.name,
        handle: entry
      };
      const title = teiFile.querySelector('titleStmt > title')?.textContent;
      if(title) obj.title = title;
      if(type === 'teiCorpus') {
        const blockid = teiFile.querySelector('ab[type="blockid"]')?.textContent || 
          entry.name.replace(/\.xml$/,'');
        obj.blockid = blockid;
      }
      filemap.set(path + entry.name,obj);
      return obj;
    }
  }
};

const insertListItem = (path, li, listid, objmap) => {
  const keys = [...objmap].sort((a, b) => natSort(a[1].filename,b[1].filename)).map(e => e[0]); 
  const index = keys.indexOf(path);
  const list = document.getElementById(listid);
  if(index === 0)
    list.prepend(li);
  else {
    const prepath = keys[index - 1];
    list.querySelector(`li[data-path="${prepath}"]`).insertAdjacentElement('afterend',li);
  }
};

const newEditionPopup = async () => {
  const blackout = document.querySelector('#blackout');
  const popup = blackout.querySelector('#new_edition');

  const res = {alltexts: new Map(), allblocks: new Set()};
  const warnings = [];
  for(const [path, obj] of _state.witnesses) {
    // TODO: use Promise.all()?
    const witdoc = await handleToXML(obj.handle);
    warnings.push(...processFile(witdoc, path, res));
  }
  const selectdiv = popup.querySelector('#edition-base-text');
  const selectbox = document.createElement('select')
  selectbox.id = 'edition-select';
  const selectlabel = document.createElement('label');
  selectlabel.setAttribute('for','edition-select');
  selectlabel.textContent = 'Base text';
  const sigla = [...res.alltexts.keys()].sort(natSort);
  for(const siglum of sigla) {
    const opt = document.createElement('option');
    opt.value = siglum;
    opt.textContent = siglum;
    selectbox.appendChild(opt);
  }
  selectdiv.replaceChildren(selectlabel,selectbox);  
  selectbox.addEventListener('change',updateEditionBlocks.bind(null,popup,res.alltexts));

  const button = document.createElement('button');
  button.textContent = 'Create';
  button.id = 'new-edition-create';
  popup.querySelector('#new-edition-button').replaceChildren(button);
  updateEditionBlocks(popup,res.alltexts,{target: selectbox});
  button.addEventListener('click',addNewEdition.bind(null, popup, res.alltexts));
  // findBlocks event for each siglum
  popup.classList.remove('hidden');
  blackout.classList.remove('hidden');
};

const updateEditionBlocks = (popup, alltexts, e) => {
  const obj = alltexts.get(e.target.value);
  const blocks = [...findBlocks(obj.textel)];
  const blocklist = popup.querySelector('#edition-blocks-box .checklist');
  appendList(blocklist,blocks.map(b => { return {textContent: b, value: b};}));
};

const addNewEdition = async (popup, alltexts, e) => {
  const res = await fetch('./editiontemplate.xml');
  const data = await res.text();
  const xmlDoc = (new DOMParser()).parseFromString(data, 'text/xml');
  const newsiglum = popup.querySelector('#edition-siglum').value.trim();
  xmlDoc.documentElement.setAttribute('n',newsiglum);
  xmlDoc.querySelector('titleStmt title').textContent = popup.querySelector('#edition-title').value.trim();

  const obj = alltexts.get(popup.querySelector('#edition-select').value);

  const lang = obj.textel.getAttribute('xml:lang');
  if(lang) xmlDoc.querySelector('text').setAttribute('xml:lang',lang);
  
  const edbody = xmlDoc.querySelector('text body');

  const blocks = [...popup.querySelector('#edition-blocks-box .checklist').querySelectorAll('input[value]')].map(i => i.value);
  for(const block of blocks) {
    const xmlblock = obj.textel.querySelector(`[*|id="${block}"]`);
    const newblock = pickBlockReading(xmlblock, obj.type);
    for(const toremove of newblock.querySelectorAll('pb, cb, lb, milestone'))
      toremove.remove();
    for(const tounwrap of newblock.querySelectorAll('app, lem, rdg')) {
      while(tounwrap.firstChild)
        tounwrap.after(tounwrap.firstChild);
      tounwrap.remove();
    }
    edbody.appendChild(xmlDoc.adoptNode(newblock));
  }
  const txt = serializer.serializeToString(xmlDoc);

  let filename = popup.querySelector('#edition-filename').value.trim();
  let existing = await _state.dirHandle.getFileHandle(`${filename}.xml`).catch(() => null);
  let n = 0;
  while(existing !== null) {
    n = n + 1;
    existing = await _state.dirHandle.getFileHandle(`${filename + n}.xml`).catch(() => null);
  }
  if(n > 0) filename = filename + n;

  //fsObserver.openNewEdition = true;
  fsObserver.epause(true);
  const handle = await _state.dirHandle.getFileHandle(`${filename}.xml`, {create: true});
  const writable = await handle.createWritable();
  await writable.write(txt);
  await writable.close();
  const addobj = await maybeAddTo(handle,'',_state.editions);
  const li = sidebar.makeListItem(`${filename}.xml`,addobj);
  insertListItem(`${filename}.xml`, li, 'edlist', _state.editions);
  li.click();
  fsObserver.epause(false);

  popup.querySelector('.closeicon').click();
};

const fsObserver = {
  aobserver: null,
  apause: state => state === true ? 
    fsObserver.aobserver.disconnect(): 
    fsObserver.aobserver.observe(_state.alignmentsdirHandle),
  eobserver: null,
  //openNewEdition: false,
  epause: state => state === true ?
    fsObserver.eobserver.disconnect(): 
    fsObserver.eobserver.observe(_state.dirHandle),
  wobservers: [],
  wpause: state => {
    if(state === true)
      for(const obs of fsObserver.wobservers)
        obs[0].disconnect();
    else
      for(const obs of fsObserver.wobservers)
        obs[0].observe(obs[1]);
  }
};
fsObserver.editions = async (records, _) => {
  for(const record of records) {
    if(!record.relativePathComponents[0]?.endsWith('.xml')) continue;

    if(record.type === 'modified') {
      if(_state.editionfiles.length > 0 && !_state.editionfiles.includes(record.changedHandle.name))
        continue;
      const path = record.changedHandle.name;
      const existing = _state.editions.get(path);
      if(existing) {
        const li = document.querySelector(`#edlist li[data-path="${path}"]`);
        if(li) {
          if(li.classList.contains('loaded'))
            li.classList.add('modified'); 
          if(li.classList.contains('active')) {
            warnModified(path);
          }
        }
      }
      else { // make new item
        const obj = await maybeAddTo(record.changedHandle,'',_state.editions);
        const li = sidebar.makeListItem(path,obj);
        insertListItem(path, li, 'edlist', _state.editions);
        /*
        if(fsObserver.openNewEdition === true) {
          li.click();
          fsObserver.openNewEdition = false;
        }
        */
      }
    }
    if(record.type === 'disappeared') {
      //if(!record.relativePathComponents[0].endsWith('.xml')) continue;
      if(_state.editionfiles.length > 0 && !_state.editionfiles.includes(record.relativePathComponents[0]))
        continue;
      const key = record.relativePathComponents[0];
      _state.editions.delete(key);
      document.querySelector(`#edlist > li[data-path="${key}"]`).remove();
      // TODO: warn about deletion
    }
  }
};
fsObserver.witnesses = async (records, _) => {
  for(const record of records) {
    if(!record.relativePathComponents[0].endsWith('.xml')) continue;

    const dirname = record.root.name + '/';

    if(record.type === 'modified') {
      if(_state.editionfiles.length > 0 && _state.editionfiles.includes(record.changedHandle.name))
        continue;
      const path = dirname + record.changedHandle.name;
      const existing = _state.witnesses.get(path);
      if(existing) {
        const li = document.querySelector(`#witlist li[data-path="${path}"]`);
        if(li) {
          if(li.classList.contains('loaded'))
            li.classList.add('modified'); 
          if(li.classList.contains('active')) {
            warnModified(path);
          }
        }
      }
      else { // maye new item
        const obj = await maybeAddTo(record.changedHandle,dirname,_state.witnesses);
        const li = sidebar.makeListItem(path,obj);
        insertListItem(path, li, 'witlist', _state.witnesses);
      }
    }

    if(record.type === 'disappeared') {
      if(_state.editionfiles.length > 0 && _state.editionfiles.includes(record.relativePathComponents[0]))
        continue;
      const key = dirname + record.relativePathComponents[0];
      _state.witnesses.delete(key);
      document.querySelector(`#witlist > li[data-path="${key}"]`).remove();
      // TODO: warn about deletion
    }
  }
};
fsObserver.alignments = async (records, _) => {
  for(const record of records) {
    if(!record.relativePathComponents[0].endsWith('.xml')) continue;

    if(record.type === 'modified') {
      //if(!record.changedHandle.name.endsWith('.xml')) continue;

      const path = _state.alignmentsdir + '/' + record.changedHandle.name;
      const existing = _state.alignments.get(path);
      if(existing) {
        const li = document.querySelector(`#alignlist li[data-path="${path}"]`);
        if(li) {
          if(li.classList.contains('loaded'))
            li.classList.add('modified'); 
          if(li.classList.contains('active')) {
            warnModified(path);
          }
        }
      }
      else { // make new item
        const obj = await maybeAddTo(record.changedHandle,_state.alignmentsdir + '/',_state.alignments,'teiCorpus');
        const li = sidebar.makeListItem(path,obj);
        insertListItem(path, li, 'alignlist', _state.alignments);
      }
    }
    if(record.type === 'disappeared') {
      //if(!record.relativePathComponents[0].endsWith('.xml')) continue;
      const key = _state.alignmentsdir + '/' + record.relativePathComponents[0];
      _state.alignments.delete(key);
      document.querySelector(`#alignlist > li[data-path="${key}"]`).remove();
    }
  }
};

const warnModified = filename => {
  document.getElementById('blackout').classList.remove('hidden');
  document.getElementById('modified_warning').classList.remove('hidden');
  if(!filename) filename = document.querySelector('li.active').dataset.path;
  document.getElementById('modified_filename').textContent = filename;
};

const warnModifiedActions = async e => {
  const ignore = e.target.closest('#modified_ignore');
  const reload = e.target.closest('#modified_reload');
  if(!reload && !ignore) return;

  const blackout = document.getElementById('blackout');
  const dialog = document.getElementById('modified_warning');
  if(reload) {
    const filename = blackout.querySelector('#modified_filename').textContent;
    const li =  document.querySelector('li.active');
    closeBox(li,false);
    openBox(li);
    li.classList.remove('modified');
  }
  blackout.classList.add('hidden');
  dialog.classList.add('hidden');
};

const checkUnsaved = shadowbox => {
  const iframe = shadowbox.querySelector('iframe');
  if(iframe) {
    const savebutton = iframe.contentWindow.document.querySelector('#menubox_save');
    if(savebutton.style.display !== 'none') return true;
  }
  else {
    const savebutton = shadowbox.shadowRoot.querySelector('#button_savebutton');
    if(!savebutton.classList.contains('disabled')) return true;
  }
  return false;
};

const warnUnsaved = li => {
  const path = li.dataset.path;
  const shadowbox = document.querySelector(`.shadowbox[data-path="${path}"]`);
  const unsaved = checkUnsaved(shadowbox);
  if(!unsaved) {
    closeBox(li);
    return;
  }
  document.getElementById('blackout').classList.remove('hidden');
  document.getElementById('unsaved_warning').classList.remove('hidden');
  document.getElementById('unsaved_filename').textContent = path;
};

const warnUnsavedActions = async e => {
  const cancel = e.target.closest('#unsaved_cancel');
  const ignore = e.target.closest('#unsaved_ignore');
  if(!cancel && !ignore) return;

  const blackout = document.getElementById('blackout');
  const dialog = document.getElementById('unsaved_warning');
  if(!cancel) {
    const filename = blackout.querySelector('#unsaved_filename').textContent;
    const li =  document.querySelector(`li[data-path="${filename}"]`);
    closeBox(li);
  }
  blackout.classList.add('hidden');
  dialog.classList.add('hidden');
};

const Prefs = {};

Prefs.open = async handle => {
  const file = await handle.getFile();
  const text = await file.text();
  return parseJson(text);
};

Prefs.load = async handle => {
  const json = await Prefs.open(handle);
  if(!json) {
    // save default prefs
    const prefsobj = {};
    prefsobj.editionfiles = _state.editionfiles;
    prefsobj.witnessesdirs = _state.witnessesdirs;
    prefsobj.alignmentsdir = _state.alignmentsdir;
    Prefs.write(handle,prefsobj);
  }
  else {
    if(json.editionfiles) _state.editionfiles = json.editionfiles;
    if(json.witnessesdirs) _state.witnessesdirs = json.witnessesdirs;
    if(json.alignmentsdir) _state.alignmentsdir = json.alignmentsdir;
  }
};

Prefs.write = async (handle,prefsobj) => {
  const writable = await handle.createWritable();
  await writable.write(JSON.stringify(prefsobj));
  await writable.close();
};

Prefs.collate = {};

Prefs.collate.save = async (filename,popup) => {
  const json = await Prefs.open(_state.configHandle);
  if(!json.preferences) json.preferences = {collate: {}};
  if(!json.preferences.collate) json.preferences.collate = {};
  if(!json.preferences.collate.hasOwnProperty(filename)) 
    json.preferences.collate[filename] = {blocks: [], options: []};
  if(popup.querySelector('#app-singleblock').classList.contains('hidden')) {
    const blocks = [...popup.querySelectorAll('#blocklist .checklist input[value]:checked')].map(b => b.value);
    json.preferences.collate[filename].blocks = blocks;
  }
  const options = [...popup.querySelectorAll('#variantsfileselect input:checked')].map(b => b.id);
  json.preferences.collate[filename].options = options;
  Prefs.write(_state.configHandle,json);
};

Prefs.collate.load = async (filename,popup) => {
  const json = await Prefs.open(_state.configHandle);
  if(!json?.preferences?.collate) return;
  if(!json.preferences.collate.hasOwnProperty(filename)) return;

  if(popup.querySelector('#app-singleblock').classList.contains('hidden')) {
    for(const block of popup.querySelectorAll('#blocklist .checklist input[value]:enabled')) {
      if(json.preferences.collate[filename].blocks.includes(block.value))
        block.checked = true;
    }
  }
  for(const option of popup.querySelectorAll('#variantsfileselect input')) {
    if(json.preferences.collate[filename].options.includes(option.id))
      option.checked = true;
  }
};

Prefs.align = {};

Prefs.align.save = async (filename,popup) => {
  const json = await Prefs.open(_state.configHandle);
  if(!json.preferences) json.preferences = {align: {}};
  if(!json.preferences.align) json.preferences.align = {};
  if(!json.preferences.align.hasOwnProperty(filename)) 
    json.preferences.align[filename] = {};

  const sigla = [...popup.querySelector('#file-input-box .checklist').querySelectorAll('input[value]:checked')].map(b => b.value);
  json.preferences.align[filename].sigla = sigla;

  if(popup.querySelector('#align-singleblock').classList.contains('hidden')) {
    const blocks = [...popup.querySelector('#xml-ids-box .checklist').querySelectorAll('input[value]:checked')].map(b => b.value);
    json.preferences.align[filename].blocks = blocks;
  }

  const options = [...popup.querySelectorAll('.options input')].map(i => {
    if(i.type === 'number') return [i.id, {value: i.value}];
    else if(i.checked) return [i.id, {checked: true}];
    else return null;
  }).filter(i => i);
  json.preferences.align[filename].options = options;
  Prefs.write(_state.configHandle,json);
};

Prefs.align.load = async (filename,popup) => {
  const json = await Prefs.open(_state.configHandle);
  if(!json?.preferences?.align) return;
  if(!json.preferences.align.hasOwnProperty(filename)) return;

  if(popup.querySelector('#align-singleblock').classList.contains('hidden')) {
    for(const block of popup.querySelectorAll('#xml-ids-box .checklist input[value]:enabled')) {
      if(json.preferences.align[filename].blocks.includes(block.value))
        block.checked = true;
    }
  }
  for(const siglum of popup.querySelectorAll('#file-input-box input')) {
    if(json.preferences.align[filename].sigla.includes(siglum.value))
      siglum.checked = true;
  }
  const optionsmap = new Map(json.preferences.align[filename].options);
  for(const option of popup.querySelectorAll('.options input')) {
    const savedval = optionsmap.get(option.id);
    if(savedval === undefined) continue;
    if(savedval.value)
      option.value = savedval.value;
    else
      option.checked = true;
  }
};

const parseJson = str => {
  let ret;
  try {
    ret = JSON.parse(str);
  }
  catch(e) {
    return null;
  }
  return ret;
};

const loadDir = async () => {
  _state.dirHandle = await window.showDirectoryPicker({mode: 'readwrite'});

  document.querySelector('#startbutton').classList.add('hidden');
  document.querySelector('#initialspinner').classList.remove('hidden');

  _state.configHandle = await _state.dirHandle.getFileHandle('saktumiva.config.json',{create: true});
  await Prefs.load(_state.configHandle);

  if(_state.witnessesdirs.includes('.')) _state.witnessesdirHandles.push(_state.dirHandle);
  // TODO: switch to Promise.all

  for await(const entry of _state.dirHandle.values()) {

    if(entry.kind === 'file') {
      if(_state.editionfiles.length > 0) {
        if(_state.editionfiles.includes(entry.name))
          await maybeAddTo(entry,'',_state.editions);
        else if(_state.witnessesdirs.includes('.')) {
          await maybeAddTo(entry,'',_state.witnesses);
        }
      }
      else
        await maybeAddTo(entry,'',_state.editions);
    }

    if(entry.kind === 'directory' && _state.witnessesdirs.includes(entry.name)) {
      _state.witnessesdirHandles.push(entry);
      for await(const witness of entry.values())
        await maybeAddTo(witness,entry.name + '/',_state.witnesses);
    }
    if(entry.kind === 'directory' && entry.name === _state.alignmentsdir) {
      _state.alignmentsdirHandle = entry;
      for await(const alignment of entry.values())
        await maybeAddTo(alignment,_state.alignmentsdir + '/',_state.alignments,'teiCorpus');
    }
  }
  sidebar.update();
  sidebar.show();

  fsObserver.eobserver = new FileSystemObserver(fsObserver.editions);
  fsObserver.eobserver.observe(_state.dirHandle).catch(err => console.log(err));
  for(const handle of _state.witnessesdirHandles) {
    const obs = new FileSystemObserver(fsObserver.witnesses);
    obs.observe(handle).catch(err => console.log(err));
    fsObserver.wobservers.push([obs,handle]);
  }

  if(!_state.alignmentsdirHandle)
    _state.alignmentsdirHandle = await _state.dirHandle.getDirectoryHandle('alignments', {create: true});
  fsObserver.aobserver = new FileSystemObserver(fsObserver.alignments);
  fsObserver.aobserver.observe(_state.alignmentsdirHandle).catch(err => console.log(err));

  const bc = new BroadcastChannel('matrix-editor');
  bc.onmessage = e => {
    if(e.data.state === 'saving')  {
      fsObserver.apause(true);
    }
    if(e.data.state === 'saved') {
      fsObserver.apause(false);
    }
  }

  document.getElementById('loader').classList.add('hidden');

  if(window.xsltPolyfillReady) await window.xsltPolyfillReady();

    const firsted = document.querySelector('#edlist li');
    if(firsted)
      openBox(firsted);

  window.addEventListener('beforeunload',e => e.preventDefault());
};
const closeBlackout = e => {
  const bl = document.querySelector('#blackout');
  for(const kid of bl.children)
    kid.classList.add('hidden');
  bl.classList.add('hidden');
};

const init = () => {
  document.getElementById('startbutton').addEventListener('click', loadDir);
  sidebar.el = document.getElementById('filelist-content');
  document.getElementById('filelist').addEventListener('click',sidebar.click);
  document.getElementById('modified_warning').addEventListener('click',warnModifiedActions);
  document.getElementById('unsaved_warning').addEventListener('click',warnUnsavedActions);
  const newedpopup = document.getElementById('new_edition');
  newedpopup.querySelector('.closeicon').addEventListener('click',closeBlackout);
  newedpopup.querySelector('.checklist').addEventListener('click',updateCheckboxes);
};

window.addEventListener('load',init);
