const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');

// The search loop lives in a patch string inside tubi-production-v3, so check the
// text that wrapper actually injects.
const source = fs.readFileSync(path.join(__dirname, '..', 'custom/providers/tubi-production-v3.js'), 'utf8');

test('title searches are issued together and merged in request order', async () => {
  const body = source.match(/const replies=await Promise\.all\(searchTerms\.map\(.*?seenItems\.add\(id\);items\.push\(x\);\}\}/);
  assert.ok(body, 'concurrent search block not found');
  const code = JSON.parse('"' + body[0].replace(/\\\\n/g, ' ').replace(/(?<!\\)"/g, '\\"') + '"').replace(/\\n/g, ' ');
  let open = 0, peak = 0;
  const request = async url => {
    peak = Math.max(peak, ++open);
    const term = url.split('=')[1];
    await new Promise(resolve => setTimeout(resolve, term === 'first' ? 30 : 5));
    open--;
    return { status: 200, data: [{ id: term }, { id: 'shared' }] };
  };
  const run = new Function('searchTerms', 'SEARCH', 'qs', 'request', 'sh', 'orderedSearch', 'itemId', 'itemTitle', 'typeOkay', 'type',
    `return (async()=>{const items=[],seenItems=new Set();let lastStatus,hadJson=false;${code}return items.map(x=>x.id);})()`);
  const ids = await run(['first', 'second', 'third'], '', o => 'q=' + o.search, request, {}, d => d, x => x.id, x => x.id, () => true, 'tv');
  assert.equal(peak, 3);
  assert.deepEqual(ids, ['first', 'shared', 'second', 'third']);
});
