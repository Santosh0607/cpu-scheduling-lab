# Contribute to QueueLab

Worked examples where policies behave differently, more accessible timelines and additional scheduling policies are especially useful. Include the workload, the expected execution order and the tie rule.

1. Check [issues](https://github.com/Santosh0607/cpu-scheduling-lab/issues) and [open pull requests](https://github.com/Santosh0607/cpu-scheduling-lab/pulls) for related work. If you want to work on an issue, a short note on your approach helps others avoid duplicate effort.
2. Fork the repository, create a branch from main and open `index.html` in a browser. No build step is required to run the source app.
3. Keep the patch focused on one user problem. Keep the scheduler pure. Check for idle gaps, arrivals on a quantum boundary and stable ties. Compare the CSV with the table.
4. For logic changes, include a regression case in `scheduler.test.js`. With Node.js 22 or newer, run `node --test scheduler.test.js`. For interface changes, check a narrow screen, desktop and keyboard navigation. The optional Chrome check is `node scripts/browser-check.js`.
5. In the pull request, link any related issue, describe the change and report tests, including anything you could not run. A small example is often more useful than a long description.

## Keep the classroom handout in sync

If you change `index.html`, `style.css`, `scheduler.js`, `app.js` or `LICENSE`, regenerate the one-file classroom handout and run its checks from the repository root:

```sh
python3 scripts/build_offline.py
python3 -B scripts/test_offline.py
python3 -B scripts/build_offline.py --check
```

Commit the regenerated `classroom/QueueLab.html` along with your source changes. The generator needs only Python's standard library and no network access. CI checks that the handout matches its source byte for byte.

Please keep the app usable offline and avoid adding tracking or unnecessary dependencies. Use fictional data in reports. If you find a security concern, use GitHub's private reporting option where available, or request a private channel without posting sensitive details.
