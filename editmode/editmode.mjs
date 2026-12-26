import popupHTML from './editmode.html.mjs';
import { makeApp, addWitnesses, addApparatus, getWits } from '../lib/apparatus.mjs';
import { showSaveFilePicker } from '../lib/native-file-system-adapter/es6.js';
import { loadDoc } from '../lib/xmlutils.mjs';
import previewDoc from './preview.mjs';
import { exportLaTeX } from '../lib/export.mjs';
import { doCollate } from '../lib/collateui.mjs';

const _state = {
    curDoc: null,
    shadowRoot: null,
    alignments: new Map(),
    //doneFindAlignments: false
};
const _opts = {
    alignmentDir: 'alignments',
    witnessDir: 'witnesses'
};

const init = async () => {

    if(window.xsltPolyfillReady) await window.xsltPolyfillReady();

    const searchparams = new URLSearchParams(window.location.search);
    const islocal = ['localhost','[::1]','127.0.0.1','0.0.0.0'].includes(window.location.hostname) ||
                    window.isSecureContext && !['https:','wss:'].includes(location.protocol);
    if(searchparams.get('noedit') !== null) return;
    if(searchparams.get('edit') === null && !islocal) return;

    _state.curDoc = await loadDoc(window.location.pathname);

    injectCSS();
    injectHTML();
    
    const rc = document.getElementById('recordcontainer');

    const appchannel = new BroadcastChannel('apparatus');
    appchannel.addEventListener('message',e => {
      if(e.data.uuid) rc.dataset.appid = e.data.uuid;
    });
    appchannel.postMessage({uuid: null});

    const transchannel = new BroadcastChannel('transliterator');
    transchannel.addEventListener('message',e => {
      if(e.data.uuid) rc.dataset.transid = e.data.uuid;
    });
    transchannel.postMessage({uuid: null});
};

const injectCSS = () => {
    const style = document.createElement('style');
    style.append(
`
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
    margin: 0.3em 0 0.3em 0.5em;
    background-color: rgb(240,202,121);
    border-color: rgb(240,202,121);
    border-radius: 0.3rem;
    color: black;
    height: fit-content;
    font-size: 1.1rem;
    padding: 0.2rem 0.4rem 0.2rem 0.4rem;
}
button.important {
    background-color: rgb(255, 73, 73);
    color: white;
    font-weight: bold;
}
button:hover {
    background-color: #eeee99;
    border-color: #eeee00;
    color: black;
}
#topbar {
    background: linear-gradient(rgb(255,255,248) 60%, rgba(255,255,255,0));
    height: auto;
    top: 0;
    padding-top: 1em;
    padding-bottom: 2em;
    z-index: 3;
    backdrop-filter: blur(1px);
}
#buttoncontainer {
    top: auto;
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
.hidden {
  display: none !important;
}
`
    );
    document.head.appendChild(style);
};

const closePopup = () => {
    document.getElementById('editblackout').classList.add('hidden');
    for(const popup of _state.shadowRoot.querySelectorAll('.popup'))
        popup.classList.add('hidden');
};

const injectHTML = async () => {
    const blackout = document.createElement('div');
    blackout.id = 'editblackout';
    blackout.classList.add('hidden');
    const shadowRoot = blackout.attachShadow({mode: 'open'});
    shadowRoot.innerHTML = popupHTML;

    for(const closer of shadowRoot.querySelectorAll('.closeicon'))
        closer.addEventListener('click', closePopup);
    shadowRoot.getElementById('collatebutton').addEventListener('click',collate);
    shadowRoot.getElementById('exportbutton').addEventListener('click',exportFile);
    _state.shadowRoot = shadowRoot;

    document.body.appendChild(blackout);
    const blocks = _state.curDoc.querySelectorAll('text lg[*|id], text l[*|id], text p[*|id],text div[*|id]');
    fillBlocks(blocks);
    addEditButtons(blocks);

    const topbar = document.getElementById('topbar');
    const editbutton = document.createElement('button');
    editbutton.id = 'button_editbutton';
    editbutton.append('Add/edit apparatus');
    topbar.appendChild(editbutton);
    editbutton.addEventListener('click',editApp);
    const exportbutton = document.createElement('button');
    exportbutton.id = 'button_exportbutton';
    exportbutton.append('Export');
    topbar.appendChild(exportbutton);
    exportbutton.addEventListener('click',showExportOptions);
    const savebutton = document.createElement('button');
    savebutton.className = 'important';
    savebutton.id = 'button_savebutton';
    savebutton.append('Save as...');
    topbar.appendChild(savebutton);
    savebutton.addEventListener('click',saveAs);
};

const updateChecklist = e => {
    if(e.target.tagName !== 'INPUT') return;

    const par = e.target.closest('.checklist');
    const parbox = par.querySelector('input[name="selectall"]');
    if(e.target === parbox) {
        for(const box of par.querySelectorAll('input:not([disabled])'))
            box.checked = e.target.checked;
        return;
    }

    let checked = null;
    let unchecked = null;
    for(const box of par.querySelectorAll('input')) {
        if(box === parbox) continue;
        if(box.checked)
            checked = true;
        else unchecked = true;
        if(checked === true && unchecked === true) {
            parbox.indeterminate = true;
            return;
        }
    }
    if(checked) parbox.checked = true;
    else parbox.checked = false;
    parbox.indeterminate = false;

};

const addEditButtons = blocks => {for(const block of blocks) addEditButton(block);};

const addEditButton = blockel => {
  const xmlid = typeof blockel === 'string' ? blockel : blockel.getAttribute('xml:id');
  const block = document.getElementById(xmlid);
  const wideblock = block.closest('.wide');
  const minieditbutton = document.createElement('button');
  minieditbutton.className = 'editbutton';
  const appsvg = document.getElementById('apparatussvg').cloneNode(true);
  appsvg.style.display = 'block';
  //delete appsvg.dataset.anno;
  minieditbutton.appendChild(appsvg);
  minieditbutton.dataset.anno = `Edit apparatus for ${xmlid}`;
  minieditbutton.addEventListener('click',editApp.bind(null,{block: xmlid}));
  block.prepend(minieditbutton);

  const alignviewer = (wideblock || block).querySelector('.alignment-pointer');
  if(alignviewer) {
      const alignbutton = document.createElement('button');
      alignbutton.className = 'editbutton';
      alignbutton.dataset.anno = `Edit alignment for ${xmlid}`;
      alignbutton.addEventListener('click',editAlignment.bind(null,{href: alignviewer.href}));
      alignbutton.append('\u{1F589}');
      alignbutton.style.fontSize = '0.8rem';
      alignbutton.style.left = '0.1rem';
      alignbutton.style.top = '0.1rem';
      alignviewer.after(alignbutton);
  }
};

const editAlignment = /*async*/ obj => {
	const url = encodeURIComponent(obj.href);
  const libRoot = document.getElementById('injectedscript')?.dataset.root || 'saktumiva/';
    window.open(`${libRoot}matrix-editor/index.html?url=${url}`);
	/*
	const res = await fetch(obj.href);
	const data = await res.text();
    const bc = new BroadcastChannel('matrix-editor');
    bc.onmessage = e => {
        if(e.data === 'ready') {
            bc.postMessage({name: obj.href, data: data});
            bc.close();
        }
    };
	*/
};

const fillBlocks = (blocks) => {
    const blocklist = _state.shadowRoot.querySelector('#blocklist .checklist');
    blocklist.addEventListener('click',updateChecklist);
    const div1 = document.createElement('div');
    const input1 = document.createElement('input');
    input1.setAttribute('type','checkbox');
    input1.setAttribute('name','selectall');
    input1.id = `checkbox_${Date.now() + Math.random()}`;
    const label1 = document.createElement('label');
    label1.setAttribute('for',input1.id);
    label1.append('Select all');
    div1.appendChild(input1);
    div1.appendChild(label1);
    blocklist.appendChild(div1);
    for(const block of blocks) {
        const xmlid = block.getAttribute('xml:id');
        const corresp = block.getAttribute('corresp');
        const div = document.createElement('div');
        const input = document.createElement('input');
        input.setAttribute('type','checkbox');
        input.id = `checkbox_${Date.now() + Math.random()}`;
        input.value = xmlid;
        if(corresp) input.dataset.corresp = corresp.replaceAll(/#/g,'');
        input.disabled = true;
        const label = document.createElement('label');
        label.setAttribute('for',input.id);
        label.append(xmlid);
        const fileinput = document.createElement('input');
        fileinput.type = 'file';
        fileinput.autocomplete = 'off';
        fileinput.accept = '.xml';
        fileinput.addEventListener('change',getAlignmentFile);
        div.appendChild(input);
        div.appendChild(label);
        div.appendChild(fileinput);
        blocklist.appendChild(div);
    }
};

const readOne = async file => {
    const reader = new FileReader();
    return new Promise(res => {
        reader.onload = () => res(reader.result);
        reader.readAsText(file,'utf-8');
    });
};

const getAlignmentFile = async e => {
    const checkbox = e.target.parentNode.querySelector('input[type="checkbox"]');
    const fname = e.target.files[0].name;
    const text = await readOne(e.target.files[0]);
    const parser = new DOMParser();
    const newd = parser.parseFromString(text,'text/xml');
    if(newd.documentElement.nodeName === 'parsererror') {
        alert(`${fname} could not be parsed as valid XML.`);
        e.target.value = null;
        return;
    }
    const blockid = checkbox.value;
    _state.alignments.set(blockid, {filename: fname, doc: newd});
    checkbox.disabled = false;
    checkbox.parentNode.querySelector('.foundlabel')?.remove();
};

const parseScript = el => {
  const lang = el.getAttribute('xml:lang');
  if(lang === 'ta') return ['Tamil','ta','tamil'];
  else if(lang.endsWith('-Deva'))
      return ['Devanagari','sa','devanagari']; // TODO: other languages
  return null;
};

const showExportOptions = () => {
    const blackout = document.getElementById('editblackout');
    blackout.classList.remove('hidden');
    _state.shadowRoot.getElementById('export-popup').classList.remove('hidden');
    if(!_state.shadowRoot.getElementById('export-script')) {
      const script = parseScript(_state.curDoc.querySelector('text'));
      if(script) {
        const div = document.createElement('div');
        div.innerHTML = `<input id="export-script" type="checkbox" data-lang="${script[1]}" data-script="${script[2]}" checked="true" /><label for="export-script">Use ${script[0]} script</label>`;
        _state.shadowRoot.getElementById('export-options').appendChild(div);
      }
    }
};

const editApp = (opts,e) => {
    const blackout = document.getElementById('editblackout');
    blackout.classList.remove('hidden');
    _state.shadowRoot.querySelector('.popup').classList.remove('hidden');
    for(const foundlabel of _state.shadowRoot.querySelectorAll('.foundlabel'))
        foundlabel.remove();
    if(opts.block) {
      for(const input of _state.shadowRoot.querySelectorAll('#blocklist .checklist input[type="checkbox"][value]')) {
        input.checked = false;
        if(input.value === opts.block) {
          findAlignment(input,opts);
          input.scrollIntoView({block: 'center'});
        }
      }
      /*
      const input = _state.shadowRoot.querySelector(`#blocklist input[type="checkbox"][value="${opts.block}"]`);
      findAlignment(input,opts);
      input.scrollIntoView({block: 'center'});
      */
      return;
    }
    //if(!_state.doneFindAlignments) {
        findAlignments(opts);
    //    return;
    //}
    /*
    if(!opts.block)
        return;
    // else clear other checkboxes 
    for(const input of _state.shadowRoot.querySelectorAll('#blocklist input[type="checkbox"][value]')) {
        if(opts.block === input.value && !input.disabled)
           input.checked = true;
        else 
            input.checked = false;
    }
    */
};

const findAlignment = async (input, opts) => {
    const blockid = input.value;
    let srcname = `${_opts.alignmentDir}/${blockid}.xml`;
    let res = await fetch(srcname,{method: 'HEAD', cache: 'no-cache'});
    if(!res.ok) {
      if(input.dataset.hasOwnProperty('corresp')) {
        for(const corresp of input.dataset.corresp.split(' ')) {
          srcname = `${_opts.alignmentDir}/${corresp}.xml`;
          res = await fetch(srcname,{method: 'HEAD', cache: 'no-cache'});
          if(res.ok) break;
        }
      }
      if(!res.ok) return;
    }

    _state.alignments.set(blockid,{filename: srcname});
    const span = document.createElement('span');
    span.className = 'foundlabel';
    span.innerHTML = `Found <strong>${srcname}.</strong>`;
    input.parentNode.appendChild(span);
    input.disabled = false;
    if(opts?.block === blockid)
       input.checked = true;
};

const findAlignments = async opts => {
  for(const input of _state.shadowRoot.querySelectorAll('#blocklist .checklist input[type="checkbox"][value]')) {
    await findAlignment(input,opts);
    // clear other checkboxes if block is selected
    if(opts.block !== input.value)
      input.checked = false;
  }
  //_state.doneFindAlignments = true;
};

const collate = async e => {
    const popup = e.target.closest('#variants-popup');
    const opts = {
      witnessDir: _opts.witnessDir,
      mode: 'serverless'
    };
    const blocklist = await doCollate(_state.curDoc,document,_state.alignments,popup,opts);
    addEditButtons(blocklist);
};
/*
const collate = async (xmldoc,htmldoc,alignments,mode,e) => {
    const popup = e.target.closest('#variants-popup');
    const cachefunc = mode === 'serverless' ? cacheWitnesses : cacheWitnesses2;
    const checked = popup.querySelector('#blocklist input[value]:checked');
    if(!checked) {
        alert('No block selected.');
        return;
    }
    const button = popup.querySelector('#collatebutton');
    button.style.display = 'none';
    const spinner = popup.querySelector('.spinner');
    spinner.style.display = 'inline-block';
    const cachedwitnesses = new Map();
    const cachedfiles = new Map();
    await cachefunc(xmldoc,cachedwitnesses,cachedfiles);
    const siglum = xmldoc.querySelector('idno[type="siglum"]')?.textContent || xmldoc.documentElement.getAttribute('n');
    const blocklist = [];
    for(const block of popup.querySelectorAll('#blocklist input[value]')) {
        if(!block.checked) continue;
        blocklist.push(block.value);

        const base = xmldoc.querySelector(`[*|id='${block.value}']`).closest('text').getAttribute('corresp')?.replace(/^#/,'') || siglum;
        const alignobj = _state.alignments.get(block.value);
        if(!alignobj.doc)
            alignobj.doc = await loadDoc(alignobj.filename);
        await cachefunc(alignobj.doc,cachedwitnesses,cachedfiles);
        const app = makeApp(alignobj.doc, xmldoc, {
            base: base,
            normlem: popup.querySelector('#normlem').checked,
            mergerdgs: popup.querySelector('#mergerdgs').checked,
            maxomlength: popup.querySelector('#maxom').checked ?
              popup.querySelector('#maxomlen').value : null,
            blockid: block.value,
            witnesses: cachedwitnesses
        });
        if(app.error) {
          alert(app.error);
          button.style.display = 'unset';
          spinner.style.display = 'none';
          return;
        }
        addWitnesses(xmldoc,app.listwit);
        addApparatus(xmldoc,app.listapp,app.warnings,alignobj.doc,block.value,alignobj.filename);
        
    }
    // TODO: only preview selected blocks
    const newDoc = mode === 'serverless' ? 
        await previewDoc(xmldoc) :
        await shadowPreview(xmldoc);
    for(const id of blocklist) {
        const newblock = newDoc.getElementById(id);
        const newpar = newblock.closest('.wide');
        const newwide = newpar || newblock; // TODO: this is ugly

        const oldblock = htmldoc.querySelector(`#${id}`);
        const oldpar = oldblock.closest('.wide');
        const oldwide = oldpar || oldblock;

        oldwide.parentNode.replaceChild(newwide,oldwide);
        //newblock.style.border = '1px dashed red';
        newwide.classList.add('edited');
        if(!newwide.id) newwide.id = `edited_${crypto.randomUUID()}`;
        const rc = htmldoc.querySelector('#recordcontainer');
        (new BroadcastChannel('apparatus')).postMessage({id: newwide.id, uuid: rc.dataset.appid});
        (new BroadcastChannel('transliterator')).postMessage({id: newwide.id, uuid: rc.dataset.transid});
    }
    htmldoc.querySelector('#editblackout').style.display = 'none';
    htmldoc.querySelector(`#${blocklist[0]}`).scrollIntoView({behavior: 'smooth',block: 'center'}); 
    if(mode === 'serverless') addEditButtons(blocklist);

    // keep clicking until the apparatus appears... pretty hacky solution
    const appbutton = htmldoc.querySelector('#apparatusbutton');
    appbutton.click();
    if(htmldoc.querySelector('.apparatus-block.hidden'))  {
        appbutton.click();
    }
    button.style.display = 'unset';
    spinner.style.display = 'none';
};
const cacheWitnesses = async (doc, witmap, filemap) => {
  for(const wit of getWits(doc)) {
    if(!wit.filename) continue;
    if(!witmap.get(wit.name)) {
      let file = filemap.get(wit.filename);
      let newfilename;
      if(!file) {
        file = await loadDoc(wit.filename);
        if(!file) {
          newfilename = `${_opts.witnessDir}/${wit.filename}`;
          file = await loadDoc(newfilename);
        }
        if(file) filemap.set(wit.filename,file);
      }
      if(file) {
        witmap.set(wit.name, {
            name: wit.name,
            type: wit.type,
            select: wit.select,
            xml: file
        });
      if(newfilename)
        witmap.get(wit.name).updatedfilename = newfilename;
      }
    }
  }
};

const cacheWitnesses2 = async (doc, witmap, filemap) => {
  for(const wit of getWits(doc)) {
    if(!wit.filename) continue;
    if(!witmap.get(wit.name)) {
      let file = filemap.get(wit.filename);
      let newfilename;
      if(!file) {
        file = await loadDoc(wit.filename);
        if(!file) {
          newfilename = `${_opts.witnessDir}/${wit.filename}`;
          file = await loadDoc(newfilename);
        }
        if(file) filemap.set(wit.filename,file);
      }
      if(file) {
        witmap.set(wit.name, {
            name: wit.name,
            type: wit.type,
            select: wit.select,
            xml: file
        });
      if(newfilename)
        witmap.get(wit.name).updatedfilename = newfilename;
      }
    }
  }
};
*/
const exportFile = async () => {
    const libRoot = document.getElementById('injectedscript')?.dataset.root;
    const outdoc = await exportLaTeX(_state.curDoc,libRoot,_state.shadowRoot);
    const thisFilename = window.location.pathname.split('/').pop();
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

const saveAs = async () => {
    const thisFilename = window.location.pathname.split('/').pop();
    const fileHandle = await showSaveFilePicker({
        suggestedName: thisFilename,
        types: [
            { description: 'TEI XML', accept: { 'text/xml': [ '.xml'] } }
        ],
    });
    const serialized = (new XMLSerializer()).serializeToString(_state.curDoc);
    const file = new Blob([serialized], {type: 'text/xml;charset=utf-8'});
    const writer = await fileHandle.createWritable();
    writer.write(file);
    writer.close();
    
};

window.addEventListener('load',init);
