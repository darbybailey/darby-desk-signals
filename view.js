'use strict'
const example = `id,event,recorded,title,source,tags,note
A1,2024-01-03,2024-01-03,Library opens a repair bench,West Quay Library,repair|workshop,One afternoon each week.
A2,2024-01-19,2024-01-23,Two more buildings request tool lockers,Civic Ledger,tools|access,Requests only.
A3,2024-02-21,2024-04-03,Local supply contract signed,Workshop Journal,tools|procurement,This earlier event was first reported in April.
A4,2024-03-17,2024-03-18,Volunteers teach basic repairs,West Quay Library,repair|training,Four demonstration tables.
A5,2024-04-01,2024-04-02,School lends its workshop on Saturdays,School Circular,workshop|access,Trial period.
A6,2024-04-12,2024-04-20,First ten kits issued,Civic Ledger,tools|repair,Initial allocation.
A7,2024-05-05,2024-05-05,New evening class announced,School Circular,training|repair,Attendance unknown.
A8,2024-06-15,2024-06-17,Repair bench expands tool lending,West Quay Library,tools|repair|access,All entries in this example are fictional.`
const $ = id => document.getElementById(id)
function node(el, text, css) {
  const n = document.createElement(el)
  n.textContent = text
  if (css) n.className = css
  return n
}
let data, dates, cutoff, focus, interval, available, shown
function start(records, label) {
  data = records
  dates = [...new Set(data.map(r => r.event > r.recorded ? r.event : r.recorded))].sort()
  $('cut').max = dates.length - 1
  $('cut').disabled = dates.length === 1
  $('origin').textContent = label
  $('start').textContent = dates[0]
  $('end').textContent = dates.at(-1)
  $('message').textContent = ''
  $('find').value = ''
  focus = null
  setDate(dates.at(-1))
}
function setDate(value) {
  cutoff = value
  $('date').value = value
  $('cut').value = Math.max(0,dates.filter(t => t <= cutoff).length - 1)
  $('cut').setAttribute('aria-valuetext',cutoff)
  interval = null
  render()
}
function render() {
  available = Atlas.byCutoff(data,cutoff,$('find').value)
  shown = interval ? available.filter(r => r.event >= interval.first && r.event <= interval.last) : available
  if (!shown.includes(focus)) focus = shown.at(-1)
  $('save').disabled = !shown.length
  $('summary').textContent = available.length + ' matching events · ' + new Set(available.map(r => r.source)).size + ' sources'
  $('scope').textContent = shown.length + ' of ' + data.length + ' observations' + (interval ? ' · ' + interval.first + ' through ' + interval.last : '')
  const bins = Atlas.timeline(available,cutoff,innerWidth < 600 ? 6 : 12)
  const high = Math.max(...bins.map(b => b.count),1)
  $('first').textContent = bins[0].first
  $('last').textContent = cutoff
  $('bars').replaceChildren()
  for (const b of bins) {
    const button = node('button','')
    button.title = b.first + ' through ' + b.last + ' · ' + b.count + ' events'
    button.setAttribute('aria-label',button.title)
    const active = b.first === interval?.first
    button.setAttribute('aria-pressed',String(active))
    button.style.height = (b.count ? 8 + 68*b.count/high : 2) + '%'
    button.append(node('span',b.count))
    button.onclick = () => { interval = active ? null : b; render(); $('bars').children[bins.indexOf(b)].focus() }
    $('bars').append(button)
  }
  if (!shown.length) {
    $('list').replaceChildren(node('p','No matches in this period.'))
    $('focus').replaceChildren(node('p','Advance the cutoff or reset the filters.'))
    return
  }
  showSelection()
}
function showSelection() {
  const list = $('list'), detail = $('focus')
  const ordered = [...shown].reverse()
  const selected = ordered.indexOf(focus)
  function rowButton(r, meta) {
    const b = node('button','','item')
    b.append(node('span',meta,'meta'),document.createTextNode(r.title))
    b.onclick = () => {
      focus = r
      showSelection()
      detail.querySelector('h3').focus({preventScroll:true})
      if (innerWidth < 700) detail.scrollIntoView({block:'nearest'})
    }
    return b
  }
  function page(offset) {
    list.replaceChildren()
    for (const r of ordered.slice(offset,offset+40)) {
      const b = rowButton(r,r.event+' · '+r.id)
      b.setAttribute('aria-pressed',String(r === focus))
      list.append(b)
    }
    if (offset > 0 || offset + 40 < ordered.length) {
      for (const [name,delta] of [['Newer',-40],['Older',40]]) {
        const b = node('button',name)
        b.disabled = offset+delta < 0 || offset+delta >= ordered.length
        b.onclick = () => { page(offset+delta); list.firstChild.focus() }
        list.append(b)
      }
    }
    list.scrollTop = 0
    const current = list.querySelector('[aria-pressed=true]')
    if (current) list.scrollTop = current.getBoundingClientRect().top-list.getBoundingClientRect().top-65
  }
  page(Math.floor(selected/40)*40)
  const card = node('div','','detail'), heading = node('h3',focus.title)
  heading.tabIndex = -1
  card.append(node('div',focus.source+' · '+focus.id,'meta'),heading,node('p','Event '+focus.event+' · Recorded '+focus.recorded))
  if (focus.note) card.append(node('p',focus.note))
  focus.tags.forEach(t => card.append(node('span',t,'tag')))
  const linked = Atlas.links(shown,focus)
  detail.replaceChildren(card,node('div','Related in this view · '+linked.length,'link'))
  if (!linked.length) detail.append(node('p','No shared source or tag in the current selection.'))
  function add(offset) {
    for (const edge of linked.slice(offset,offset+8)) {
      const reasons = [...edge.tags]
      if (edge.source) reasons.push('same source')
      detail.append(rowButton(edge.row,edge.row.event+' · '+reasons.join(' · ')))
    }
    if (linked.length > offset+8) {
      const b = node('button','More connections','more')
      b.onclick = () => { b.remove(); add(offset+8) }
      detail.append(b)
    }
  }
  add(0)
}
$('cut').oninput = () => setDate(dates[+$('cut').value])
$('date').onchange = () => {
  const v = $('date').value
  if (/^\d{4}-/.test(v)) setDate(v)
  else $('date').value = cutoff
}
$('find').oninput = () => { interval = null; render() }
$('reset').onclick = () => { $('find').value = ''; setDate(dates.at(-1)) }
$('example').onclick = () => start(Atlas.load(example),'Synthetic example · West Quay')
$('open').onclick = () => $('file').click()
$('file').onchange = async e => {
  const file = e.target.files[0]
  e.target.value = ''
  if (!file) return
  $('open').disabled = $('example').disabled = true
  try {
    if (file.size > 2*1024*1024) throw Error('File exceeds 2 MiB.')
    const input = new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer())
    start(Atlas.load(input), 'Local file · '+file.name)
  } catch(err) { $('message').textContent = 'Import stopped. '+err.message }
  finally { $('open').disabled = $('example').disabled = false }
}
$('save').onclick = () => {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([JSON.stringify(shown)],{type:'application/json'}))
  a.download = 'signals-through-'+cutoff+'.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href),30000)
}
$('example').click()
