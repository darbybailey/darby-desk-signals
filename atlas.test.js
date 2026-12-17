const test = require('node:test')
const assert = require('node:assert/strict')
const a = require('./atlas')
const input = 'id,event,recorded,title,source,tags,note\r\n1,2024-01-03,2024-04-01,"Facts, figures",Office,x|X|Y,"line 1\nline 2"\r\n2,2024-02-01,2024-02-02,Notes,Office,y,\r\n3,2024-05-01,2024-03-01,Future,Lab,x,'
const rows = a.load(input)
test('CSV quoting and JSON interchange', () => {
  assert.equal(rows[0].title, 'Facts, figures')
  assert.equal(rows[0].note, 'line 1\nline 2')
  assert.deepEqual(a.load(JSON.stringify(rows)),rows)
})
test('replay excludes late reports and future events', () => {
  assert.deepEqual(a.byCutoff(rows,'2024-03-20').map(r => r.id),['2'])
  assert.equal(a.byCutoff(rows,'2024-04-01','FACTS').length,1)
})
test('connection explanations', () => {
  const links = a.links(rows,rows[0])
  assert.deepEqual(links.map(x=>x.weight),[2,1])
  assert.deepEqual(links[0].tags,['y'])
})
test('bins count each event once', () => {
  for (const data of [rows,[],rows.slice(0,1)])
    assert.equal(a.timeline(data,'2025-01-01').reduce((n,b)=>n+b.count,0), data.length)
})
test('bad inputs fail before state changes', () => {
  for (const s of [input.replace('2024-01-03','2024-02-31'),input+'\n1,2024-01-01,2024-01-02,B,C,,',input+'"','[]','{}',input.replace('title','id')]) assert.throws(()=>a.load(s))
})
