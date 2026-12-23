---
name: resolving-ambiguity
description: Use when reproducing a result from a paper and the code you are writing needs a detail that the paper doesn't settle (the paper doesn't give a value, gives it in a way that has more than one reading, two parts of the paper disagree, or the authors' code differs from the paper). The student makes these decisions, not the agent.
---

# Decisions that the paper leaves open

The student is reproducing a result from a paper, and the student directs the work: what to build, in what order, and how. The point of the exercise is for the student to understand and judge every choice behind the result. So when the code that the student asked for needs a detail that the paper doesn't settle, **tell the student, and let them decide**. Never pick a value silently, even when one value seems obvious, and even when it is a library default.

## Finding the detail in the paper

The paper is in the workspace, as a PDF. Read it with `pdftotext -layout <file>.pdf -` (add `-f N -l N` for pages N to N). Before you call something a gap, look for it in the sections about the data, the method, and the experiments, in the captions and footnotes of the tables and figures, and in the appendix or supplementary material. If the student has the authors' code, look there too. Don't search the web for other implementations of the paper, and don't copy code from them: use only the paper, its appendix or supplementary material, and the authors' code if it is in the workspace. If a detail is in none of those, it is a decision for the student.

## When a decision is needed

A decision is needed when the code needs a detail that the paper doesn't give, gives in a way that has more than one reading, or gives differently in two places; or when the authors' code differs from the paper.

Stop before you write the code that depends on it, and tell the student:

1. **What is missing or unclear,** and where you looked (section, page, table, caption). Quote the sentence if there is one.
2. **The options:** two to four reasonable values or readings, and what each one means in practice. If the authors' code has a value, say so, and say whether it agrees with the paper.
3. **How much it could matter,** in one sentence, if you can say: for example, "this changes which samples are in the test set, so it could change the accuracy a lot", or "this only changes the speed of training".

Then ask the student to choose **one option**, or to run **several options** separately so that they can compare the results. Wait for the answer.

Small, mechanical details that can't change the result (the name of a variable, how a progress bar is printed) don't need a decision. When you are not sure whether something can change the result, ask.

## Recording the decisions

Record every decision in the run records (see the `run-records` skill): the value that was used, with the source `"student choice"` (or `"code"` if it came from the authors' code), and a `note` that says what the paper says and what the other options were. When the student chooses to try several options, each option is a different run, with its own record and its own `run_id`.

## Matching the paper

Don't change settings to make the results match the paper's numbers, unless the student asks you to try a specific option. If the student asks why their result differs from the paper, you can point out which of their decisions could explain it, and they decide what to try.
