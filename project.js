(function (root) {
  'use strict';
  const K = typeof module !== 'undefined' ? require('./core') : root.KUBIX;
  const formats = ['KUBIX-STUDIO', 'MRX-KUBIX-STUDIO', 'MRX-LOGOS-STUDIO'];
  function clean(blocks) {
    if (!Array.isArray(blocks) || blocks.length > K.limits.blocks) throw Error('Invalid project');
    const result = blocks.map((b, i) => K.validateBlock(b, i + 1));
    K.compile(result);
    return result;
  }
  function decode(text) {
    if (typeof text !== 'string' || text.length > K.limits.input) throw Error('Project size limit');
    let data;
    try { data = JSON.parse(text.replace(/^\uFEFF/, '')); }
    catch { throw Error('Invalid project'); }
    if (!formats.includes(data?.format) || data.version !== 1) throw Error('Invalid project');
    return clean(data.blocks);
  }
  function encode(blocks) {
    const text = JSON.stringify({format: formats[0], version: 1, blocks: clean(blocks)}, null, 2);
    if (text.length > K.limits.input) throw Error('Project size limit');
    return text;
  }
  const api = Object.freeze({decode, encode});
  if (typeof module !== 'undefined') module.exports = api;
  else root.KUBIXProject = api;
})(globalThis);
