'use strict';
function setupBuild({$,download,get}) {
  const compiler=KUBIXCompiler;
  let app,js,units;
  const amount=cents=>'$'+(cents/100).toFixed(2);
  function estimate() {
    const fields=['rate','deploy','month'].map($);
    const entered=fields.some(f=>f.value) && fields.every(f=>f.validity.valid);
    const cost=entered && compiler.estimate(units,...fields.map(f=>f.value||0));
    $('subtotal').textContent=cost?amount(cost.code):'—';
    $('total').textContent=cost?amount(cost.first):'—';
  }
  function render() {
    const {draft,lang}=get();
    const page=$('kind').value==='page';
    $('webHint').hidden=!page;
    app=compiler.html(draft,{title:$('appName').value,language:lang,page});
    $('web').srcdoc=app;
  }
  function preview(website) {
    $('web').hidden=!website;
    $('jsPreview').hidden=website;
    $('seeWeb').setAttribute('aria-pressed',website);
    $('seeJs').setAttribute('aria-pressed',!website);
  }
  $('buildApp').onclick=()=>{
    const {draft,program,website}=get();
    if (!program) return;
    units=program.blocks.length-2; // START and END are inserted automatically.
    $('units').textContent=units;
    if (website) $('kind').value='page';
    js=compiler.javascript(draft);
    $('jsPreview').textContent=js;
    render();
    preview(true);
    estimate();
    $('builder').showModal();
  };
  for (const id of ['rate','deploy','month']) $(id).oninput=estimate;
  $('appName').oninput=render;
  $('kind').onchange=render;
  $('seeWeb').onclick=()=>preview(true);
  $('seeJs').onclick=()=>preview(false);
  $('dismiss').onclick=()=>$('builder').close();
  $('downloadWeb').onclick=()=>download('index.html',app);
  $('downloadJs').onclick=()=>download('program.js',js);
}
