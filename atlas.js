'use strict'
// A signal is immutable evidence. "recorded" is the earliest day it was known.
const Atlas = (() => {
  const day = 86400000
  function instant(value) {
    const time = typeof value === 'string' && /^\d{4}-\d\d-\d\d$/.test(value)
      ? Date.parse(value + 'T00:00:00Z') : NaN
    if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== value)
      throw Error('Use real calendar dates in YYYY-MM-DD format.')
    return time
  }
  function csv(text) {
    const table = []
    let row = [], field = '', quoted = false, closed = false
    for (let i = 0; i <= text.length; i++) {
      const ch = i === text.length ? '\n' : text[i]
      if (quoted) {
        if (ch !== '"') field += ch
        else if (text[i + 1] === '"') { field += '"'; i++ }
        else { quoted = false; closed = true }
      } else if (ch === ',' || ch === '\n' || ch === '\r') {
        row.push(field.trim()); field = ''; closed = false
        if (row.length > 8) throw Error('Too many columns. Quote text containing commas.')
        if (ch !== ',') {
          if (row.length !== 1 || row[0]) table.push(row)
          if (table.length > 5001) throw Error('Use up to 5,000 rows.')
          row = []
          if (ch === '\r' && text[i + 1] === '\n') i++
        }
      } else if (ch === '"' && !field && !closed) quoted = true
      else if (ch === '"' || closed) throw Error('Check the quotation marks in the CSV.')
      else field += ch
    }
    if (quoted) throw Error('Unclosed CSV field.')
    const headers = table.shift() || []
    if (new Set(headers).size !== headers.length) throw Error('Duplicate column heading.')
    return table.map((values, i) => {
      if (values.length !== headers.length) throw Error('Check column count in record ' + (i + 1) + '.')
      return Object.fromEntries(headers.map((key, j) => [key, values[j]]))
    })
  }
  function load(text) {
    const body = text.replace(/^\uFEFF/, '').trim()
    const raw = /^[\[{]/.test(body) ? JSON.parse(body) : csv(body)
    if (!Array.isArray(raw) || !raw.length || raw.length > 5000)
      throw Error('Supply an array or CSV with 1 to 5,000 observations.')
    const ids = new Set()
    const records = raw.map((r, i) => {
      const fail = message => { throw Error('Record ' + (i + 1) + ' · ' + message) }
      if (!r || typeof r !== 'object' || Array.isArray(r)) fail('Expected an object.')
      if (Object.keys(r).some(k => !['id','event','recorded','title','source','tags','note'].includes(k)))
        fail('Unexpected field. Match the example headings.')
      const pick = (key, max, fallback) => {
        const value = Object.hasOwn(r,key) ? r[key] : fallback
        if (typeof value !== 'string' || (!value.trim() && fallback === undefined) || value.length > max)
          fail('Check ' + key + ' (text up to ' + max + ' characters).')
        return value.trim()
      }
      const id = pick('id', 64)
      if (ids.has(id)) fail('Duplicate ID.')
      ids.add(id)
      const event = pick('event',10), recorded = pick('recorded',10)
      try { instant(event); instant(recorded) } catch(e) { fail(e.message) }
      const tagList = Array.isArray(r.tags) ? r.tags : pick('tags', 1000, '').split('|')
      if (tagList.length > 16 || tagList.some(t => typeof t !== 'string' || t.length > 60))
        fail('Use up to 16 tags of at most 60 characters each.')
      const tags = [...new Set(tagList.map(t => t.trim().toLowerCase()).filter(Boolean))]
      return {id,event,recorded,title:pick('title',240),source:pick('source',160),tags,note:pick('note',2000,'')}
    })
    return records.sort((a,b) => a.event.localeCompare(b.event) || a.id.localeCompare(b.id))
  }
  function byCutoff(data, date, query = '') {
    instant(date)
    const q = query.trim().toLowerCase()
    return data.filter(r => r.event <= date && r.recorded <= date &&
      (!q || [r.id, r.title, r.source, ...r.tags, r.note].join(' ').toLowerCase().includes(q)))
  }
  function links(data, focus) {
    return data.filter(r => r.id !== focus.id).map(r => {
      const tags = r.tags.filter(tag => focus.tags.includes(tag))
      const source = focus.source === r.source
      return {row:r, tags, source, weight:tags.length + Number(source)}
    }).filter(a => a.weight).sort((a,b) => b.weight - a.weight || b.row.event.localeCompare(a.row.event))
  }
  function timeline(rows, end, slots=12) {
    const last = instant(end)
    const start = rows.length ? instant(rows[0].event) : last
    const size = Math.max(1,Math.ceil(((last - start)/day + 1)/slots))
    const bins = []
    const fmt = t => new Date(t).toISOString().slice(0,10)
    for (let p = start; p <= last; p += size * day)
      bins.push({first:fmt(p),last:fmt(Math.min(last,p+(size-1)*day)),count:0})
    for (const r of rows) bins[Math.floor((instant(r.event)-start)/(day * size))].count++
    return bins
  }
  return {load,byCutoff,links,timeline}
})()
if (typeof module !== 'undefined') module.exports = Atlas
