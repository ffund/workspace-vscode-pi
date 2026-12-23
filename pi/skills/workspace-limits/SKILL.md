---
name: workspace-limits
description: Use when loading data, extracting features, training or evaluating models, or running long jobs in this workspace, and whenever a command is slow, is killed, or runs out of memory. The workspace has about 1 GB of RAM and one CPU, and its processes are stopped if the browser tab stays hidden, so long experiments must be split over several sittings.
---

# Working within the workspace limits

This workspace is small. Plan every step of an experiment around these limits, and tell the student when a limit changes what you do.

## The limits

* **Memory:** about 1 GB of RAM, and up to 3 GB of swap. Swap is very slow. A job that needs more than 1 GB will run many times slower, or be killed.
* **Time:** programs are stopped about 40 minutes after the browser tab is hidden, 10 minutes after the browser is disconnected, and 12 hours after the workspace was launched, even if code is still running. Only the workspace folder (`/home/coder/workspace`) is kept when the workspace is launched again; everything else, including `/tmp`, is lost.
* **CPU:** there is no GPU, and the workspace gets about **one CPU** (a quota of 0.9 CPU). `nproc` shows the cores of the machine that hosts the workspace, not what the workspace gets, so don't use it to choose the number of parallel workers: parallel jobs only share the one CPU. That CPU is also slower than a laptop core (about 2 to 3 times slower for xgboost, scikit-learn SVMs and PyTorch), so time one unit of work here, not from memory of other machines.
* **Disk:** there is no quota, but don't keep extra copies of the data.

## Where the code and the files go

* **Write the code in the lab's notebook for this part:** `Workbook.ipynb` in the reproduction, and `WorkbookFix.ipynb` in the re-evaluation (where `Workbook.ipynb` is the student's earlier reproduction, to read and reuse, but not to edit). Edit it directly, in new cells below the first cell (the first cell gets the data and the authors' code). Don't create other notebooks or `.py` scripts, and put helper functions in cells of the notebook too: the student submits only the notebook and the run records, so code that is not in the notebook is not part of their work.
* **Keep every file in the workspace folder** (`/home/coder/workspace`): data, converted data, features, checkpoints, outputs, and caches. Files anywhere else, including `/tmp` and `~/.cache`, are lost when the workspace is launched again. When a library downloads files to a cache (for example pre-trained weights in PyTorch or Hugging Face), point the cache into a hidden folder in the workspace, for example `/home/coder/workspace/.cache` (set `TORCH_HOME` or `HF_HOME` before the import, or pass the library's cache directory argument).
* **Packages that you install are lost too.** The Python environment (`/home/coder/.venv`) is outside the workspace folder. Use the packages that are already installed when you can. If the experiment needs another package, install it from a cell near the top of `Workbook.ipynb` (`%pip install <package>`), so that running the notebook again after a restart installs it again, and tell the student.

## Before you load or run anything

1. Look at what is there: `ls -lh data/`. Don't use `free -m` to find the memory limit: inside the workspace it shows the memory of the machine that hosts it, which is much larger, and **the limit above (about 1 GB) is the one to plan for**. To see the real limit and the current use: `cat /sys/fs/cgroup/memory.max /sys/fs/cgroup/memory.current` (in bytes; if `memory.max` says `max`, no limit is set there, and the figure above still applies).
2. Estimate the memory. A CSV file of numbers takes about as much memory as its size on disk, when it is read with the default 64-bit types. A matrix takes rows x columns x 8 bytes (4 for `float32`).
3. Time one unit of work (one fit, one epoch, one fold) on a small piece of the data, and multiply by the number of runs that the experiment needs, including every seed. Tell the student the estimate, and how many sittings of about 30 minutes it means, before you start.

## Loading data

* Read only the columns that you need (`usecols=`), with a small type (`dtype=np.float32`), one file at a time, and keep only what you need from each file. Example: 199 CSV files of 1.7 GB read with all of their columns took 1.7 GB of memory; the 7 columns that the model uses, as `float32`, took 0.4 GB.
* Convert the data once to a compact format (`.npy`, `.npz`, or parquet), save it in the workspace folder, and load that after that.
* Don't print or display big tables or arrays: show `.shape` and `.head()`. Large outputs make the notebook large and slow.

## Pre-trained models and features from them

* Load only the part of a pre-trained model that the experiment uses. Loading all 143 million weights of VGG19 peaked at 1.4 GB; even the convolutional base alone peaked at 0.9 GB, so pass the images through it in small batches, with `model.eval()` and `torch.no_grad()`.
* If the pre-trained part is frozen, pass the data through it **once**, save its output to a file, and train on the saved features. Don't pass the images through it again in every epoch.

## Text features

* The number of N-grams costs memory. TF-IDF with 1-4-grams on 2,600 documents of about 10,000 characters peaked at about 2 GB. With 1-2-grams, `min_df=2`, and `max_features=50000`, it peaked at 0.5 GB.

## Experiments that take more than one sitting

Plan on a long experiment taking several sittings of 20 to 30 minutes each. Design it so that it can be stopped at any moment and continued by running the same thing again.

* **One run, one record.** When a run (one model, one setting, one seed) finishes, append its record to `runs/runs.jsonl` right away, as the `run-records` skill describes. Before starting a run, check that file and skip every run that already has a complete record. Then resuming after a stop means running the same cell or command again.
* **Long single runs: save checkpoints.** If one run takes more than about 10 minutes (for example, a network trained for many epochs), save a checkpoint to `checkpoints/` in the workspace folder after every epoch (or every few minutes): the model weights, the optimizer state, the epoch number, and the state of the random number generators. At the start, load the latest checkpoint for that run if there is one, and continue from there. Write the checkpoint to a temporary name and rename it, so that a stop in the middle of a write doesn't leave a broken file. Delete a run's checkpoints only after its record is written.
* **Do the most important runs first:** for example the main model with the first seed, before more seeds or side experiments, so that if time runs out, the main result is already there.
* **Keep the code in the notebook.** The student submits the notebook (`.ipynb`) and the run records, and the code that produced the results must be in the notebook. Write the training loop so that a cell can be run, stopped, and run again. Don't keep results only in the memory of the kernel: save them to files, and have the cells that make tables and figures read the files.
* **Keep the tab open.** Tell the student to keep the workspace tab open and visible while a long cell runs. There is only one CPU, so running two things at once doesn't make either faster.
* After a stop, count the records in `runs/runs.jsonl` (and which runs are missing or have only a checkpoint) before you continue, and tell the student how much is left.

## A GPU through Colab

In some labs, the student is allowed to use a GPU through the Colab extension, by selecting a Colab server as the kernel of the notebook. Only suggest it if the student says that their lab allows it. With a Colab kernel, the code runs on the Colab server: the data has to be uploaded to that server, and files that the code writes (run records, checkpoints) are on that server, not in the workspace. To get the run records back: write every record with `save_run()` (defined in the first cell of `Workbook.ipynb` in those labs), which also prints it into the output of the notebook, and the notebook itself is saved in the workspace. After the runs on Colab, switch the kernel back to the workspace, save the notebook, and run `recover_runs()`, which appends the printed records to `runs/runs.jsonl` in the workspace. A Colab session can end at any time, so save checkpoints on the Colab server too, and keep each run short enough to finish in one session.

## When something doesn't fit

If a step is killed (`Killed`, `MemoryError`) or the estimate of the time is too long, first make the same experiment cheaper without changing it, with the steps above.

If the experiment itself has to change (fewer trees, fewer epochs, fewer seeds, a subset of the data, a smaller model), **stop and tell the student** what would change and why, and wait for their decision. If they agree, record the change in the run records (as the `run-records` skill describes), so that it is in the report. Never reduce the experiment silently.
