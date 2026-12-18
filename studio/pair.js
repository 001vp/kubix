'use strict';
// File downloads never contact a server. Only the CLI-served copy opts into local pairing.
function pairStudio({read,receive,status,valid}) {
  if (document.body.dataset.paired!=='true') return;
  const headers = {'X-KUBIX':'studio','Content-Type':'application/json'};
  let base = read(), rev, conflict = false;
  async function sync() {
    try {
      if (conflict) return;
      const local = read();
      const dirty = local !== base;
      if (dirty && !valid()) {status('waiting');return;}
      const push = dirty && rev !== undefined;
      const response = await fetch('state', {headers,cache:'no-store',signal:AbortSignal.timeout(4000),
        ...(push?{method:'POST',body:JSON.stringify({rev,text:local})}:{})});
      if (response.status===409) {conflict=true;status('conflict');return;}
      if (!response.ok) throw Error();
      const state = await response.json();
      if (push) base = local;
      else if (state.rev!==rev && state.text!==base) {
        if (read()!==base && state.text!==read()) {conflict=true;status('conflict');return;}
        receive(state.text);
        base = state.text;
      }
      rev=state.rev;
      status('paired');
    } catch {status('offline');}
    finally {if (!conflict) setTimeout(sync,350);}
  }
  sync();
}
