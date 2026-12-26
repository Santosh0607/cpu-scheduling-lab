'use strict'

const $ = id => document.getElementById(id)
const colors = ['#b7c1d2','#a1baff','#a9edbd','#fece87','#e6acfa','#ff9b95','#80e2ed','#d1e38b','#f4aad2','#c2aaff','#f5d875']
const presets = {mixed:[[0,6],[1,4],[3,2],[5,3]], convoy:[[0,12],[0,2],[0,1],[0,3]], idle:[[2,3],[7,2],[12,1]]}
const policies = {
  fcfs:['FCFS','First come, first served. Run each process to completion in arrival order.'],
  sjf:['SJF','Shortest job first. Pick the shortest waiting job when the CPU becomes free.'],
  srtf:['SRTF','Shortest remaining time first. A shorter arriving job can interrupt the current one.'],
  rr:['Round robin','Give each ready process one time slice, then move it to the back of the queue.']
}
let mode = 'rr', result, resultQuantum, index = 0
for (const [key,[label]] of Object.entries(policies)) {
  const button = document.createElement('button')
  button.textContent = label
  button.dataset.mode = key
  button.onclick = () => { mode = key; render() }
  $('modes').append(button)
}
function nameOf(id) { return id ? 'P' + id : 'Idle' }
function badge(id) { return '<span class="id" style="--c:'+colors[id]+'">'+nameOf(id)+'</span>' }
function values() {
  return [...$('jobs').rows].map(row => [...row.querySelectorAll('input')].map(item=>item.valueAsNumber))
}
function edit(rows) {
  $('jobs').replaceChildren()
  rows.forEach(([arrival, burst], i) => {
    const row = $('jobs').insertRow()
    row.insertCell().innerHTML = badge(i+1)
    for (const [label, val] of [['arrival',arrival],['burst',burst]]) {
      const field = document.createElement('input')
      field.type = 'number'
      field.min = label === 'arrival' ? 0 : 1
      field.max = 99
      field.setAttribute('aria-label', nameOf(i+1) + ' ' + label)
      field.value = Number.isFinite(val) ? val : ''
      row.insertCell().append(field)
    }
    const remove = document.createElement('button')
    remove.textContent = '×'
    remove.disabled = rows.length === 1
    remove.setAttribute('aria-label','Remove '+nameOf(i+1))
    remove.onclick = () => {
      $('example').value = 'custom'
      edit(values().filter((_,n)=>n!==i))
      $('jobs').rows[Math.min(rows.length-2,i)].querySelector('input').focus()
    }
    row.insertCell().append(remove)
  })
  $('add').disabled = rows.length === 10
  return render()
}
function selectSlice(n) {
  const blocks = $('chart').children
  blocks[index]?.removeAttribute('aria-current')
  if (blocks[index]) blocks[index].tabIndex = -1
  index = n
  const block = blocks[n], slice = result.slices[n]
  block.tabIndex = 0
  block.setAttribute('aria-current','true')
  const box = block.getBoundingClientRect(), viewport = $('chart').getBoundingClientRect()
  if (box.left < viewport.left || box.right > viewport.right) {
    $('chart').scrollLeft += box.left - viewport.left - 6
  }
  $('prev').disabled = n === 0
  $('next').disabled = n === blocks.length - 1
  $('detail').textContent = nameOf(slice.id)+' · '+slice.start+'–'+slice.end+' · '+(n+1)+' of '+blocks.length
}
function render() {
  for (const b of $('modes').children) b.setAttribute('aria-pressed',b.dataset.mode === mode)
  $('rule').textContent = policies[mode][1]
  $('quantumLabel').hidden = mode !== 'rr'
  try {
    const quantum = mode === 'rr' ? $('quantum').valueAsNumber : 1
    result = schedule(values().map(([arrival,burst])=>({arrival,burst})),mode,quantum)
    resultQuantum = quantum
  } catch (err) {
    $('err').textContent = err.message
    $('output').hidden = $('stats').hidden = true
    return false
  }
  $('output').hidden = $('stats').hidden = false
  $('err').textContent = ''
  $('chart').replaceChildren()
  result.slices.forEach(({id,start,end},n) => {
    const item = document.createElement('button')
    item.style.setProperty('--c',colors[id])
    item.style.flex = (end-start)+' 0 0'
    item.setAttribute('aria-label',nameOf(id)+' from '+start+' to '+end)
    const last = n === result.slices.length - 1
    // Both boundary labels sit underneath the final block.
    if (last) item.style.setProperty('--tick-room', (String(start).length + String(end).length + 1) + 'ch')
    item.innerHTML = nameOf(id)+'<span>'+start+'</span>' +
      (last ? '<span class="end">'+end+'</span>' : '')
    item.tabIndex = -1
    item.onclick = () => selectSlice(n)
    $('chart').append(item)
  })
  selectSlice(0)
  $('metrics').innerHTML = result.results.map(j => '<tr><td>'+badge(j.id)+'</td>'+
    [j.finish,j.turnaround,j.wait,j.response].map(n=>'<td>'+n+'</td>').join('')+'</tr>').join('')
  $('averages').innerHTML = [['Avg. wait',result.wait],['Avg. turnaround',result.turnaround],
    ['Avg. response',result.response],['CPU use',result.usage * 100]].map(([label,val])=>
    '<div>'+label+'<b>'+val.toFixed(2)+(label === 'CPU use' ? '%' : '')+'</b></div>').join('')
  return true
}
$('save').onclick = () => {
  const csv = ['process,arrival,burst,start,finish,turnaround,wait,response',
    ...result.results.map(j=>[nameOf(j.id),j.arrival,j.burst,j.start,j.finish,j.turnaround,j.wait,j.response].join(','))]
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([csv.join('\r\n')],{type:'text/csv'}))
  a.download = mode === 'rr' ? 'schedule-rr-q'+resultQuantum+'.csv' : 'schedule-'+mode+'.csv'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
$('example').onchange = () => edit(presets[$('example').value])
$('jobs').oninput = () => { $('example').value='custom'; render() }
$('quantum').oninput = render
$('add').onclick = () => {
  $('example').value = 'custom'
  edit([...values(),[0,2]])
  $('jobs').lastElementChild.querySelector('input').focus()
}
$('reset').onclick = () => {
  $('example').value='mixed'
  $('quantum').value=2
  mode='rr'
  edit(presets.mixed)
}
$('chart').onkeydown = event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  const last = result.slices.length - 1
  let target
  switch (event.key) {
    case 'ArrowLeft': target = Math.max(0, index-1); break
    case 'ArrowRight': target = Math.min(last, index+1); break
    case 'Home': target = 0; break
    case 'End': target = last; break
    default: return
  }
  event.preventDefault()
  selectSlice(target)
  $('chart').children[target].focus()
}
$('next').onclick = () => selectSlice(index+1)
$('prev').onclick = () => selectSlice(index-1)
// Reveal controls only after the first schedule rendered successfully.
if (edit(presets.mixed)) {
  $('static-lab').hidden = true
  $('interactive-lab').hidden = false
}
