# Cardiac triage with clinical text and structured features

The study tested whether clinical text helped predict which acute coronary syndrome (ACS) cases were ruled out and which were escalated. A separate reinforcement learning experiment assessed how often a safety-weighted model flagged visits with signs of major adverse cardiac events (MACE) in the clinical notes.

## Evaluation design

The retrospective two-class analysis included **17,692 visits from 9,213 patients**. Visits assigned to observation were held out of this comparison. Five-fold cross-validation grouped visits by patient. This kept repeat visits from the same person together, so the model could never train on one visit and receive another visit from that patient in the corresponding test fold.

## What did clinical text add?

| Random forest inputs | Accuracy | Macro F1 |
| --- | ---: | ---: |
| 180 structured features | 80.1% | 0.747 |
| Same features plus Bio_ClinicalBERT embeddings | **84.6%** | **0.778** |
| Difference | +4.5 percentage points | +0.031 |

The random forest improved on both measures. Accuracy counts visits equally, while macro F1 gives equal weight to each of the two classes.

## Separate reinforcement learning experiment

A safety-weighted Double DQN penalised missed events. It achieved **96.0% sensitivity** for MACE labels extracted from clinical notes in five-fold cross-validation grouped by patient. Sensitivity measures the share of visits with these labels that the model flagged for escalation.

These labels came from clinical text and may differ from independently confirmed outcomes.

Agreement with recorded decisions does not establish that a particular decision improves patient outcomes. Both models are research prototypes. This page reports aggregate results only and contains no patient records or clinical recommendations.

[All healthcare projects](../README.md)
