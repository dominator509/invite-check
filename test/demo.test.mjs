import test from 'node:test';
import assert from 'node:assert/strict';

test('editing either input immediately invalidates a previous ready verdict', async () => {
  const node = () => ({value:'',textContent:'',dataset:{},handlers:{},children:[],
    addEventListener(k,fn){this.handlers[k]=fn},setAttribute(){},replaceChildren(...children){this.children=children}});
  const els=Object.fromEntries(['proposal','busy','check','verdict','output','reasons'].map(id=>[id,node()]));
  const toggle={...node(),dataset:{case:'adjacent'}};
  globalThis.document={getElementById:id=>els[id],querySelectorAll:()=>[toggle],createElement:node};
  try {
    await import('../demo.mjs');
    for (const field of ['proposal','busy']) {
      toggle.handlers.click(); assert.equal(els.verdict.dataset.state,'ready'); assert.ok(els.output.textContent);
      els[field].handlers.input();
      assert.equal(els.verdict.dataset.state,undefined); assert.match(els.verdict.textContent,/Validate again/);
      assert.equal(els.output.textContent,''); assert.deepEqual(els.reasons.children,[]);
    }
  } finally { delete globalThis.document; }
});
