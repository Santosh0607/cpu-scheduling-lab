'use strict'

// One CPU. Arrival ties use input order. Time is measured in whole ticks.
function schedule(input, policy, quantum = 2) {
  if (!Array.isArray(input) || input.length < 1 || input.length > 10) {
    throw new RangeError('Use 1 to 10 processes.')
  }
  if (!['fcfs', 'sjf', 'rr', 'srtf'].includes(policy)) throw new Error('Unknown policy.')
  if (!Number.isInteger(quantum) || quantum < 1 || quantum > 99) {
    throw new RangeError('Quantum must be a whole number from 1 to 99.')
  }
  const jobs = input.map(({arrival, burst}, index) => {
    if (!Number.isInteger(arrival) || arrival < 0 || arrival > 99 ||
        !Number.isInteger(burst) || burst < 1 || burst > 99) {
      throw new RangeError('P' + (index + 1) + ' needs whole ticks. Arrival 0–99, burst 1–99.')
    }
    return {id: index + 1, arrival, burst, remaining: burst, start: null, finish: null}
  })
  const pending = jobs.slice().sort((a,b) => a.arrival - b.arrival || a.id - b.id)
  const ready = []
  const slices = []
  let time = 0
  function admit() {
    while (pending.length && pending[0].arrival <= time) ready.push(pending.shift())
  }
  while (pending.length || ready.length) {
    if (!ready.length && pending[0].arrival > time) {
      slices.push({id: 0, start: time, end: pending[0].arrival})
      time = pending[0].arrival
    }
    admit()
    if (policy === 'sjf' || policy === 'srtf') {
      ready.sort((a,b) => a.remaining - b.remaining || a.arrival - b.arrival || a.id - b.id)
    }
    const job = ready.shift()
    job.start ??= time
    let run = job.remaining
    if (policy === 'rr') run = Math.min(run, quantum)
    if (policy === 'srtf' && pending.length) run = Math.min(run, pending[0].arrival - time)
    const previous = slices.at(-1)
    if (policy === 'srtf' && previous?.id === job.id) previous.end += run
    else slices.push({id: job.id, start: time, end: time + run})
    time += run
    job.remaining -= run
    // At a quantum boundary, new arrivals join before the expired job.
    admit()
    if (job.remaining) ready.push(job)
    else job.finish = time
  }
  const results = jobs.map(({id,arrival,burst,start,finish}) => ({
    id, arrival, burst, start, finish,
    turnaround: finish - arrival,
    wait: finish - arrival - burst,
    response: start - arrival
  }))
  const mean = key => results.reduce((sum, row) => sum + row[key], 0) / results.length
  return {slices, results, time, wait: mean('wait'), response: mean('response'),
    turnaround: mean('turnaround'), usage: mean('burst') * results.length / time}
}
if (typeof module !== 'undefined') module.exports = {schedule}
