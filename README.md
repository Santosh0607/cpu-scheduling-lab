# QueueLab

A small CPU scheduling simulator for operating systems classes. Edit arrival and burst times, compare four scheduling policies, and step through the Gantt chart. Export process metrics as CSV for your lab notes.

![Round robin with 2-tick slices for the default four-process example](example.svg)

**[Get the one-file classroom handout](classroom/QueueLab.html)** · [Download all source files](https://github.com/Santosh0607/cpu-scheduling-lab/archive/refs/heads/main.zip) · [Contribute](CONTRIBUTING.md)

### Open QueueLab offline

1. Follow the classroom handout link above. On the GitHub file page, select **Download raw file** (the download icon) and save it as `QueueLab.html`.
2. Open the saved file in a JavaScript-enabled desktop browser. You don't need to sign in to GitHub, install anything else, extract a ZIP or run a server.
3. Choose a workload, compare policies and export CSV results. You can share the same HTML file with a class.

If the controls don't load, the [handout](classroom/QueueLab.html) shows a worked Convoy example and opening instructions. If a phone or email preview shows raw HTML instead, save the file and open it directly in a desktop browser.

Prefer the separate source files? Extract the source ZIP and open `index.html` alongside its CSS and JavaScript files.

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

- After editing the UI, scheduler, styles or license, run `python3 scripts/build_offline.py` and commit the regenerated `classroom/QueueLab.html`. `python3 scripts/build_offline.py --check` verifies that the checked-in copy matches the source byte for byte. Run the packaging tests with `python3 -B scripts/test_offline.py`.
- `scheduler.js` contains the calculation logic. `app.js` connects it to `index.html` and `style.css`.
- With Node.js 22 or newer, run `node --test scheduler.test.js`.
- With Chrome installed, run `node scripts/browser-check.js`. Set `CHROME_BIN` if the executable is not named `google-chrome`.

[MIT license](LICENSE)
