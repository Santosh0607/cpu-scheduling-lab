# QueueLab

See exactly when a job gets the CPU and how long it waits. Change a burst time or time quantum, switch between four scheduling policies, and step through a Gantt chart. Download the metrics as CSV for your lab notes.

![Round robin with 2-tick slices for the default four-process example](example.svg)

**[Download the project](https://github.com/Santosh0607/cpu-scheduling-lab/archive/refs/heads/main.zip)** · [Open issues](https://github.com/Santosh0607/cpu-scheduling-lab/issues) · [Contribute](CONTRIBUTING.md)

Extract the archive and open `index.html` in a modern browser. No package installation, server, sign-in or external data service is required.

## Try an experiment

1. Select **Convoy effect** and **FCFS**. The four jobs arrive together. Their bursts are 12, 2, 1 and 3 ticks. Their average wait is **10.25 ticks**.
2. Switch to **SJF**. The average wait drops to **2.50 ticks**, but the longest job now waits 6 ticks to start.
3. Choose **Round robin**, set **Quantum** to 1 and select **Export CSV**. Change only the quantum to 4 and export again. Compare `schedule-rr-q1.csv` and `schedule-rr-q4.csv` to see how the response times change.

In the default mixed example, round robin finishes at tick 15 with a mean wait of 5.75 and a mean response of 2.25 ticks.

## Model and assumptions

- Single core, one CPU burst per process, no I/O, no switching cost. Use 1–10 processes.
- Arrival times use whole ticks from 0 to 99. Bursts and quantum use 1 to 99.
- FCFS and SJF run the selected process to completion. SRTF can interrupt it for a shorter remaining job.
- Ties use arrival time then input order. In round robin, arrivals at the end of a slice enter the queue before the unfinished process returns.
- Turnaround = finish − arrival. Waiting = turnaround − burst. Response = first start − arrival. Utilization includes idle time from tick zero.

For background see [Scheduling introduction in Operating Systems: Three Easy Pieces](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-sched.pdf).

## Contributions welcome

Worked examples where policies behave differently, more accessible timelines and additional scheduling policies are especially useful. Include the workload, the expected execution order and the tie rule.

[Browse open issues](https://github.com/Santosh0607/cpu-scheduling-lab/issues?q=is%3Aissue+is%3Aopen) and [check open pull requests](https://github.com/Santosh0607/cpu-scheduling-lab/pulls) before starting. If you found a new problem, [report it with steps to reproduce](https://github.com/Santosh0607/cpu-scheduling-lab/issues/new).

## Development

- `scheduler.js` contains the calculation logic. `app.js` connects it to `index.html` and `style.css`.
- With Node.js 22 or newer, run `node --test scheduler.test.js`.
- With Chrome installed, run `node scripts/browser-check.js`. Set `CHROME_BIN` if the executable is not named `google-chrome`.

[MIT license](LICENSE)
