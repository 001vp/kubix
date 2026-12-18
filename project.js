(function(g){'use strict';
const ops=new Set(['START','END','SET','ADD','PRINT','IF','ELSE','ENDIF','LOOP','ENDLOOP','FUNC','ENDFUNC','CALL']);
function decode(text){if(typeof text!=='string'||text.length>350000)throw Error('Project size limit');const p=JSON.parse(text);if(!p||!['KUBIX-STUDIO','MRX-KUBIX-STUDIO','MRX-LOGOS-STUDIO'].includes(p.format)||p.version!==1||!Array.isArray(p.blocks)||p.blocks.length>256)throw Error('Invalid project');const blocks=p.blocks.map(b=>{if(!b||!ops.has(b.op))throw Error('Invalid block');return {op:b.op,...(['SET','ADD','PRINT','IF','FUNC','CALL'].includes(b.op)?{key:b.key}:{}),...(['SET','ADD','IF','LOOP'].includes(b.op)?{value:b.value}:{})}});g.KUBIX.compile(blocks);return blocks;}
function encode(blocks){const text=JSON.stringify({format:'KUBIX-STUDIO',version:1,blocks},null,2);decode(text);return text;}
g.KUBIXProject={decode,encode};if(typeof module!=='undefined')module.exports=g.KUBIXProject;
})(globalThis);
