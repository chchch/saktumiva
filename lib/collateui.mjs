import { makeApp, addWitnesses, addApparatus, getWits } from './apparatus.mjs';
import { loadDoc, handleToXML } from '../editmode/utils.mjs';
import previewDoc from '../editmode/preview.mjs';

const doCollate = async (xmldoc,htmldoc,alignments,popup,opts) => {
    //const cachefunc = opts.mode === 'serverless' ? cacheWitnesses : cacheWitnesses2;
    const checked = popup.querySelector('#blocklist .checklist input[value]:checked');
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
    //await cachefunc(xmldoc,cachedwitnesses,cachedfiles,opts);
    await cacheWitnesses(xmldoc,cachedwitnesses,cachedfiles,opts);
    const siglum = xmldoc.querySelector('idno[type="siglum"]')?.textContent || xmldoc.documentElement.getAttribute('n');
    const blocklist = [];
    for(const block of popup.querySelectorAll('#blocklist .checklist input[value]')) {
        if(!block.checked) continue;
        blocklist.push(block.value);

        const base = xmldoc.querySelector(`[*|id='${block.value}']`).closest('text').getAttribute('corresp')?.replace(/^#/,'') || siglum;
        const alignobj = alignments.get(block.value);
        if(!alignobj.doc) {
            if(opts.mode === 'serverless')
              alignobj.doc = await loadDoc(alignobj.filename);
            else
              alignobj.doc = await handleToXML(alignobj.handle);
        }
        //await cachefunc(alignobj.doc,cachedwitnesses,cachedfiles,opts);
        await cacheWitnesses(alignobj.doc,cachedwitnesses,cachedfiles,opts);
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
          popup.classList.add('hidden');
          return;
        }
        addWitnesses(xmldoc,app.listwit);
        addApparatus(xmldoc,app.listapp,app.warnings,alignobj.doc,block.value,alignobj.path || alignobj.filename);
        
    }
    await previewBlocks(htmldoc,xmldoc,blocklist,opts);
    button.style.display = 'unset';
    spinner.style.display = 'none';
    popup.classList.add('hidden');
    return blocklist;
};

const previewBlocks = async (htmldoc,xmldoc,blocklist,opts) => {
  let docclone = xmldoc;
  const ownerdoc = htmldoc instanceof Document ? htmldoc : htmldoc.ownerDocument;
  if(blocklist.length === 1) {
    // TODO: more than just one?
    docclone = docclone.cloneNode(true);
    const text = docclone.querySelector('text');
    // TODO: if there is more than one text element
    const blockel = text.querySelector(`[*|id="${blocklist[0]}"]`);
    const parallel = blockel.closest('div[rend="parallel"]');
    if(parallel)
      text.replaceChildren(parallel);
    else
      text.replaceChildren(blockel);
  }
  const newDoc = opts.mode === 'serverless' ? 
      await previewDoc(docclone) :
      await previewDoc(docclone,'./edition.xsl');
  for(const id of blocklist) {
      const newblock = newDoc.getElementById(id);
      const newpar = newblock.closest('.wide');
      const newwide = ownerdoc.importNode(newpar || newblock,true); // TODO: this is ugly
      const oldblock = htmldoc.querySelector(`*[id="${id}"]`);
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
  const newlistwit = newDoc.querySelector('div.listWit');
  if(newlistwit) {
    const listwitimport = ownerdoc.importNode(newlistwit,true);
    const oldlistwit = htmldoc.querySelector('div.listWit');
    if(oldlistwit)
      oldlistwit.replaceWith(listwitimport);
    else
      htmldoc.querySelector('article section').appendChild(listwitimport);
  }
  // witnesses have no editblackout
  htmldoc.querySelector('#editblackout')?.classList.add('hidden');
  htmldoc.querySelector(`*[id="${blocklist[0]}"]`).scrollIntoView({behavior: 'smooth',block: 'center'}); 

  // keep clicking until the apparatus appears... pretty hacky solution
  const appbutton = htmldoc.querySelector('#apparatusbutton');
  appbutton.click();
  if(htmldoc.querySelector('.apparatus-block.hidden'))
    appbutton.click();
};

const previewHeader = async (htmldoc,xmldoc,opts) => {
  const docclone = xmldoc.cloneNode(true);
  const ownerdoc = htmldoc instanceof Document ? htmldoc : htmldoc.host.getRootNode();
  const text = docclone.querySelector('text');
  if(text) text.remove();

  const newDoc = opts.mode === 'serverless' ? 
      await previewDoc(docclone) :
      await previewDoc(docclone,'./edition.xsl');
  const newheader = newDoc.querySelector('section[data-teiname="teiHeader"]');
  newheader.classList.add('edited');
  const oldheader = ownerdoc.querySelector('section[data-teiname="teiHeader"]');
  oldheader.replaceWith(newheader);
};

const getFile = async (wit,opts) => {
    if(opts.witnesses) {
      const handle = opts.witnesses.get(wit.filename)?.handle;
      if(handle)
        return {file: await handleToXML(handle), newfilename: null};
      return {file: null, newfilename: null};
    }

    let file = await loadDoc(wit.filename);
    let newfilename;
    if(!file) {
      newfilename = `${opts.witnessDir}/${wit.filename}`;
      file = await loadDoc(newfilename);
    }
    return {file: file, newfilename: newfilename};
};

const cacheWitnesses = async (doc, witmap, filemap, opts) => {
  for(const wit of getWits(doc)) {
    if(!wit.filename) continue;
    if(!witmap.get(wit.name)) {
      let file = filemap.get(wit.filename);
      let newfilename;
      if(!file) {
        ({file: file, newfilename: newfilename} = await getFile(wit,opts));
        /*
        file = await loadDoc(wit.filename);
        if(!file) {
          newfilename = `${opts.witnessDir}/${wit.filename}`;
          file = await loadDoc(newfilename);
        }
        */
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
/*
const cacheWitnesses2 = async (doc, witmap, filemap, optWitnesses => {
  for(const wit of getWits(doc)) {
    if(!wit.filename) continue;
    if(!witmap.get(wit.name)) {
      let file = filemap.get(wit.filename);
      let newfilename;
      if(!file) {
        const handle = opts.witnesses.get(wit.filename)?.handle;
        if(handle)
          file = await handleToXML(handle);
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
export { doCollate, previewBlocks, previewHeader };
