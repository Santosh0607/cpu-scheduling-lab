'use strict'
const {test} = require('node:test')
const assert = require('node:assert/strict')
const {schedule} = require('./scheduler')
const jobs = (...pairs) => pairs.map(([arrival, burst]) => ({arrival, burst}))
const order = result => result.slices.map(s => s.id)

test('FCFS includes initial and internal idle intervals', () => {
  const s = schedule(jobs([7,1],[2,3]), 'fcfs')
  assert.deepEqual(order(s), [0,2,0,1])
  assert.equal(s.usage, 0.5)
  assert.equal(s.wait, 0)
})
test('SJF lets a running process finish', () => {
  const s = schedule(jobs([0,6],[1,3],[2,1]), 'sjf')
  assert.deepEqual(order(s), [1,3,2])
  assert.deepEqual(s.results.map(j => j.wait), [0,6,4])
})
test('SRTF preempts only for a shorter remaining job', () => {
  const s = schedule(jobs([0,6],[1,2],[2,1]), 'srtf')
  assert.deepEqual(order(s), [1,2,3,1])
  assert.deepEqual(s.results.map(j => j.finish), [9,3,4])
})
test('Round robin queues simultaneous arrivals before a requeued job', () => {
  const s = schedule(jobs([0,5],[2,1]), 'rr', 2)
  assert.deepEqual(order(s), [1,2,1,1])
  assert.deepEqual(s.results.map(j => j.wait), [1,0])
  assert.equal(s.response,0)
})
test('Input ties are stable and running the simulation leaves input unchanged', () => {
  const list = jobs([2,3],[2,3])
  for (const mode of ['sjf','fcfs','srtf']) assert.deepEqual(order(schedule(list,mode)), [0,1,2])
  assert.deepEqual(list,jobs([2,3],[2,3]))
})
test('Rejects empty, non-integer, negative or unbounded work', () => {
  for (const list of [[],jobs([1,0]),jobs([1.1,5]),jobs([-1,3]),jobs([0,100])]) {
    assert.throws(() => schedule(list, 'rr'), RangeError)
  }
  assert.throws(() => schedule(jobs([0,1]),'rr',0), RangeError)
  assert.throws(() => schedule(jobs([0,1]),'unknown'))
})
test('A deterministic workload sweep conserves all CPU time', () => {
  for (let n=1; n<=40; n++) {
    const input = Array.from({length: 1+n%10}, (_,i) => ({
      arrival: (i*7+n)%17, burst: 1+(n*(i+2))%13
    }))
    for (const policy of ['rr','fcfs','sjf','srtf']) {
      const s = schedule(input,policy,1+n%4)
      let clock = 0
      for (const b of s.slices) {
        assert.equal(b.start,clock)
        assert.ok(b.end > clock)
        if (b.id) assert.ok(b.start >= input[b.id-1].arrival)
        clock = b.end
      }
      for (const job of s.results) {
        assert.equal(s.slices.filter(b=>b.id===job.id).reduce((v,b)=>v+b.end-b.start,0),job.burst)
        assert.ok(job.wait >= job.response && job.response >= 0)
        assert.equal(job.turnaround,job.wait+job.burst)
      }
    }
  }
})
