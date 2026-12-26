'use strict'
// Run the real app in a temporary directory. Exercise its controls without a server.
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const {execFileSync} = require('node:child_process')
const root = path.join(__dirname, '..')
const temp = fs.mkdtempSync(path.join(os.tmpdir(),'ui-check-'))
const injected = `
<script>
addEventListener('load', () => {
  function check(value, label) { if (!value) throw new Error(label) }
  const find = id => document.getElementById(id)
  const click = id => find(id).click()
  function change(item, value) {
    item.value = value
    item.dispatchEvent(new Event('input',{bubbles:true}))
  }
  function select(id, value) {
    find(id).value = value
    find(id).dispatchEvent(new Event('change',{bubbles:true}))
  }
  let savedFile, bytes
  URL.createObjectURL = blob => { bytes = blob.size; return 'blob:fixture' }
  HTMLAnchorElement.prototype.click = function() { savedFile = this.download }
  const fits = () => check(document.documentElement.scrollWidth <= window.innerWidth,
    'Document overflow at ' + window.innerWidth)
  try {
    fits()
    check(find('static-lab').hidden && !find('interactive-lab').hidden,
      'A working app should show controls instead of the static example')
    check(find('metrics').rows.length === 4, 'Initial process rows')
    const chart = find('chart')
    const key = key => document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}))
    const stops = () => [chart,...chart.children].filter(item=>item.tabIndex === 0)
    check(stops().length === 1 && stops()[0] === chart.firstElementChild, 'One timeline Tab stop')
    chart.firstElementChild.focus()
    key('End')
    check(document.activeElement === chart.lastElementChild && find('next').disabled, 'End focuses final slice')
    key('ArrowLeft')
    check(document.activeElement === chart.lastElementChild.previousElementSibling, 'Step left')
    key('Home')
    key('ArrowRight')
    check(document.activeElement === chart.children[1] && find('detail').textContent.includes('2 of'), 'Step right')
    key('Home')
    click('next')
    check(stops().length === 1 && stops()[0] === chart.children[1], 'Next moves the Tab stop')
    check(find('detail').textContent.includes('2 of'), 'Step the timeline')
    click('prev')
    click('add')
    check(find('jobs').rows.length === 5, 'Process added')
    change(find('jobs').rows[4].querySelectorAll('input')[1], '0')
    check(find('output').hidden && find('err').textContent.includes('P5'), 'Reject a zero burst')
    click('reset')
    change(find('quantum'),'0')
    check(find('stats').hidden, 'Reject zero quantum')
    change(find('quantum'),'1')
    check(!find('stats').hidden, 'Recover after correction')
    click('save')
    check(savedFile === 'schedule-rr-q1.csv' && bytes > 70, 'RR quantum 1 CSV export')
    change(find('quantum'),'4')
    click('save')
    check(savedFile === 'schedule-rr-q4.csv' && bytes > 70, 'RR quantum 4 CSV export')
    select('example','idle')
    document.querySelector('[data-mode=fcfs]').click()
    check(find('chart').textContent.includes('Idle'), 'Show idle interval')
    click('save')
    check(savedFile === 'schedule-fcfs.csv' && bytes > 70, 'CSV export')

    // At the documented workload limit both final tick labels have four digits.
    click('reset')
    while (find('jobs').rows.length < 10) click('add')
    for (const input of find('jobs').querySelectorAll('input')) input.value = '99'
    change(find('quantum'),'1')
    const last = find('chart').lastElementChild
    last.click()
    const [start, end] = last.querySelectorAll('span')
    check(start.textContent === '1088' && end.textContent === '1089', 'Final ticks')
    check(end.getBoundingClientRect().left - start.getBoundingClientRect().right >= 4,
      'Final tick labels need a readable gap')
    fits()
    document.body.dataset.check = 'passed'
  } catch (error) {
    document.body.dataset.error = error.message
  }
})
</script>`
// Also run startup without one or both scripts, or with a scheduler that
// fails the very first calculation. The static example must remain usable.
const fallbackCheck = `
<script>
addEventListener('load', () => {
  const fallback = document.getElementById('static-lab')
  const controls = document.getElementById('interactive-lab')
  if (fallback && controls && !fallback.hidden && controls.hidden &&
      fallback.getBoundingClientRect().height > 0 &&
      controls.getBoundingClientRect().height === 0) {
    document.body.dataset.check = 'passed'
  } else {
    document.body.dataset.error = 'Failed startup must retain the static example'
  }
})
</script>`
try {
  for (const file of ['style.css','app.js','scheduler.js']) {
    fs.copyFileSync(path.join(root,file), path.join(temp,file))
  }
  const page = fs.readFileSync(path.join(root,'index.html'),'utf8')
  fs.writeFileSync(path.join(temp,'failing-scheduler.js'),
    "function schedule() { throw new Error('Synthetic startup failure') }")
  const missingScheduler = page.replace('src="scheduler.js"', 'src="missing-scheduler.js"')
  const missingApp = page.replace('src="app.js"', 'src="missing-app.js"')
  const cases = [
    ['normal',page,injected],
    ['missing-scheduler',missingScheduler,fallbackCheck],
    ['missing-app',missingApp,fallbackCheck],
    ['missing-both',missingScheduler.replace('src="app.js"', 'src="missing-app.js"'),fallbackCheck],
    ['initial-failure',page.replace('src="scheduler.js"', 'src="failing-scheduler.js"'),fallbackCheck]
  ]
  for (const [name,markup,checkScript] of cases) {
    const filename = path.join(temp,name+'.html')
    fs.writeFileSync(filename, markup.replace('</body>',checkScript+'</body>'))
    for (const width of [390,1280]) {
      const html = execFileSync(process.env.CHROME_BIN || 'google-chrome', [
        '--headless','--disable-background-networking','--no-first-run','--disable-dev-shm-usage',
        '--user-data-dir='+path.join(temp,'profile-'+name+'-'+width),'--window-size='+width+',900',
        '--dump-dom',require('node:url').pathToFileURL(filename).href
      ], {timeout:30000,encoding:'utf8',stdio:['ignore','pipe','pipe']})
      if (!html.includes('data-check="passed"')) {
        throw new Error(name+' '+width+'px failed. '+(html.match(/data-error="([^"]+)"/)?.[1] || 'Page did not initialize.'))
      }
      console.log('Browser checks passed: '+name+' at '+width+'px')
    }
  }
} finally {
  fs.rmSync(temp,{recursive:true,force:true})
}
