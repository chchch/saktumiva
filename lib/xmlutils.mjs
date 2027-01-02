const loadDoc = async (fn,cache='no-cache') => {
    const res = await fetch(fn, {cache: cache});
    if(!res.ok) {
        console.log(fn + ': ' + res.statusText);
        return null;
    }
    const xmltext = await res.text();
    return (new DOMParser()).parseFromString(xmltext, 'text/xml');
};

const compileImports = async (xsltsheet,prefix='') => {
    const imports = xsltsheet.querySelectorAll('import');
    if(!imports) return xsltsheet;
    for(const x of imports) {
        const href = prefix + x.getAttribute('href');
        const split = href.split('/');
        split.pop();
        const newprefix = split.join('/') + '/';
        const i = await loadDoc(href,'default');
        for(const attr of i.documentElement.attributes) {
          if(!xsltsheet.documentElement.getAttributeNS(attr.namespaceURI,attr.localName))
            xsltsheet.documentElement.setAttributeNS(attr.namespaceURI,attr.name,attr.value);
        }
        while(i.documentElement.firstChild) {

            if(i.documentElement.firstChild.nodeName === 'xsl:param') {
                if(xsltsheet.querySelector(`variable[name="${i.documentElement.firstChild.getAttribute('name')}"]`)) { 
                    i.documentElement.firstChild.remove();
                    continue;
                }
            }
            if(i.documentElement.firstChild.nodeName === 'xsl:import') {
                const ii = await loadDoc(newprefix + i.documentElement.firstChild.getAttribute('href'),'default');
                const embed = await compileImports(ii,newprefix);
                while(embed.documentElement.firstChild)
                        x.before(embed.documentElement.firstChild);
                for(const attr of embed.documentElement.attributes) {
                  if(!xsltsheet.documentElement.getAttributeNS(attr.namespaceURI,attr.localName))
                    xsltsheet.documentElement.setAttributeNS(attr.namespaceURI,attr.name,attr.value);
                }
                i.documentElement.firstChild.remove();
                continue;
            }

            x.before(i.documentElement.firstChild);
        }
        x.remove();
    }
    return xsltsheet;
};

const XSLTransform = async (xsltsheet, doc) => {
    const xproc = new XSLTProcessor();
    const compiled = await compileImports(xsltsheet);
    xproc.importStylesheet(compiled);
    return xproc.transformToDocument(doc);
};

const handleToXML = async handle => {
  const file = await handle.getFile();
  if(!file) return false;
  const txt = await file.text();
  const parsed = (new DOMParser()).parseFromString(txt, 'text/xml');

  const parsererror = parsed.querySelector('parsererror');
  if(parsererror) {
    alert(parsererror.textContent);
    return;
  }

  return parsed;
};

const xmlString = (str,chars=['<','>','&']) => {
  const regex = new RegExp(`[${chars.join('')}]`,'g');
  const charmap = new Map([
    ['<','&lt;'],
    ['>','&gt;'],
    ['"','&quot;'],
    ["'",'&apos;'],
    ['&','&amp;']
  ]);
  return str.replace(regex,char => charmap.get(char));
};

const xmlAttribute = str => xmlString(str,['<','>','"',"'",'&']);

// the following is based on https://github.com/parshap/node-sanitize-filename
const illegalRe = /[\/\?<>\\:\*\|"]/g;
const controlRe = /[\x00-\x1f\x80-\x9f]/g;
const reservedRe = /^\.+$/;
const windowsReservedRe = /^(con|prn|aux|nul|com[0-9\u00b9\u00b2\u00b3]|lpt[0-9\u00b9\u00b2\u00b3])(\..*)?$/i;

const replaceTrailingDotsAndSpaces = (str, replacement='_') => {
  let end = str.length;
  while (end > 0 && (str[end - 1] === '.' || str[end - 1] === ' ')) end--;
  if(end === str.length) return str;
  if(typeof replacement === 'function') {
    return str.slice(0, end) + replacement(str.slice(end), end, str);
  }
  return str.slice(0, end) + replacement;
}

const sanitizeFilename = (input, replacement='_') => {
  if (typeof input !== 'string') {
    throw new Error('Input must be string');
  }
  let sanitized = input
    .replace(illegalRe, replacement)
    .replace(controlRe, replacement)
    .replace(reservedRe, replacement)
    .replace(windowsReservedRe, replacement);
  sanitized = replaceTrailingDotsAndSpaces(sanitized, replacement);
  // Stripping and truncating can expose a trailing dot/space or reserved name
  return replaceTrailingDotsAndSpaces(sanitized, '').replace(windowsReservedRe, '');
}

export { loadDoc, compileImports, XSLTransform, handleToXML, xmlString, xmlAttribute, sanitizeFilename };
