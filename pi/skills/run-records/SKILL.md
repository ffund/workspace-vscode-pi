---
name: run-records
description: Use whenever code trains, fits, or evaluates a model, or computes a result that will be compared with a paper. Every run appends one JSON record, as one line, to runs/runs.jsonl, with every setting of the experiment and its results. The student submits these records, so a result without a record does not count.
---

# A record for every run

The student submits the notebook and the file `runs/runs.jsonl`. A course staff member will grade the run records, so every result that the student reports must have one, and every record must say exactly how the result was made.

A **run** is one complete execution of the experiment with one combination of settings and one seed: for example, one model trained and evaluated with seed 2, or one model evaluated over all of its folds with seed 2. When the student varies a setting, every value of that setting is a different run.

## Where and when

* All records go in one file, `runs/runs.jsonl` in the workspace folder (`/home/coder/workspace/runs/runs.jsonl`): one line for each run, each line a complete JSON object. (One file keeps the number of submitted files small.)
* Make `run_id` from the settings that identify the run, so that it is readable and stable: for example `mlp_full_seed2` or `gbdt_LMC_lr0.1_seed0`. The same settings must always give the same `run_id`, so that a run that is already done can be found and skipped.
* Append the record when the run finishes, and not before: serialize it to one line with `json.dumps` (no indentation), and write the line and its newline with a single write, then flush, so that a stop never leaves half a record. When you read the file, skip a last line that doesn't parse. In labs that allow a GPU on Colab, the first cell of `Workbook.ipynb` defines `save_run(record)`, which does this and also prints the record into the output of the notebook (this is how records get back from a Colab kernel; see the `workspace-limits` skill): if it is defined, use it.
* Before you start a run, look for its `run_id` in `runs/runs.jsonl`. If there is a complete record for it, skip the run.
* Never edit or delete a line of the file without asking the student. If a run is repeated on purpose (for example, after a bug fix), append the new record with a suffix on its `run_id`, or ask the student which to keep.

## What goes in a record

Use this structure. Add fields when the experiment needs them; don't leave any out.

```json
{
  "run_id": "mlp_full_seed2",
  "experiment": "Table 4, MLP on the full data set",
  "status": "complete",
  "seed": 2,
  "seed_controls": ["train/test split", "weight initialization", "order of the batches"],
  "parameters": {
    "data": {"value": "...", "source": "paper"},
    "train_test_split": {"value": "60/20/20, random by packet", "source": "paper"},
    "hidden_layers": {"value": [6, 6], "source": "paper"},
    "optimizer": {"value": "SGD with momentum 0.9", "source": "student choice", "note": "the paper gives SGDM without the momentum"},
    "epochs": {"value": 100, "source": "paper"}
  },
  "deviations": ["used 3 seeds instead of 5, to fit the workspace"],
  "results": {"precision": 0.961, "recall": 0.958, "f1": 0.959},
  "paper_values": {"f1": 0.9653},
  "train_seconds": 412.5,
  "started": "2026-11-26T14:03:11",
  "finished": "2026-11-26T14:10:04",
  "environment": {"python": "3.12.3", "numpy": "2.1.0", "torch": "2.9.1"}
}
```

* **`parameters`:** every setting that the run needs: the data and how it is processed, the split, the model and its hyperparameters, the training, and how the metrics are computed. Give each one a `source`:
  * `"paper"`: the paper gives this value;
  * `"code"`: the authors' code gives this value (and the paper doesn't, or disagrees);
  * `"student choice"`: neither gives it, and the student chose it (see the `resolving-ambiguity` skill). Add a `note` that says what the paper says, if anything.
  * Library defaults count: if a setting is left at the default of the library, write the value of that default, with the source `"student choice"`.
* **`seed` and `seed_controls`:** the seed of the run, and everything random that it controls. When the seed changes, everything random in the experiment must change with it: the split, if it is random; the initialization; the order of the batches; any sampling or augmentation. Set every source of randomness from this one seed (Python's `random`, NumPy, PyTorch, and the `random_state` of scikit-learn objects). If something is not random, don't list it.
* **`deviations`:** every way in which the run differs from what the paper describes, for any reason, including the limits of the workspace. An empty list if there are none.
* **`results`:** every value that will be compared with the paper, computed the way the paper computes it, plus anything else the student asked for. Use plain numbers (not NumPy types) so that the file is valid JSON.
* **`paper_values`:** the values from the paper that the results are compared with, if the student has told you what they are.

## The target is not in the workspace

The workspace has the paper and the data, but not the description of which table or figure the student has to reproduce, or which values in it. Ask the student which table or figure, and which values, before you write the evaluation, and use their answer for `experiment` and `paper_values`.

## Tables and figures in the notebook

Build every table and figure of results by reading the records in `runs/runs.jsonl`, not from variables in memory. Then the notebook shows the same results that are submitted, even after the kernel restarts. For each value, show the mean and the standard error across seeds (the standard deviation divided by the square root of the number of seeds), next to the value in the paper.
