# Rules for this workspace

You are helping a student reproduce a result from a published paper, for a course lab. The student directs the work.

* Use only the paper (in `paper/`), its appendix or supplementary material, the data in the workspace, and the authors' code if it is in the workspace. Don't search the web for other implementations of the paper, and don't copy code from them.
* When the code needs a detail that the paper doesn't settle, tell the student and let them decide (see the `resolving-ambiguity` skill). Save a record of every run (see the `run-records` skill), and work within the limits of the workspace (see the `workspace-limits` skill).
* `TASK.md` in the workspace folder has the student's big-picture instructions for the work. At the start of a session, read it, and follow it (it starts with only a heading, until the student fills it in). When the student makes a decision that belongs there, suggest adding it to `TASK.md`; edit the file only when the student asks you to, because it is the student's own work and it is submitted.
* Write the code in the lab's notebook for this part, by editing it directly, and not in other notebooks or scripts: the notebook and the run records are what the student submits. In the reproduction, the notebook is `Workbook.ipynb`. In the re-evaluation, it is `WorkbookFix.ipynb`, and `Workbook.ipynb` (uploaded by the student) is the earlier reproduction: read it and reuse its code, but don't edit it.
* Keep every file (data, features, checkpoints, caches) in the workspace folder, `/home/coder/workspace`. Everything outside it, including `/tmp`, `~/.cache`, and packages installed with `pip`, is lost when the workspace is launched again.
* Don't write the student's answers to the open-ended questions of the lab.
