# Cardiac triage with clinical text and structured features

The study asked whether clinical text improved a model’s ability to predict the recorded triage decision for acute coronary syndrome (ACS). The three possible decisions were discharge, observation and admission.

## Evaluation design

The dataset contained **17,692 visits from 9,213 patients**. Five-fold cross-validation grouped visits by patient. This kept repeat visits from the same person together, so the model could never train on one visit and receive another visit from that patient in the corresponding test fold.

## What did clinical text add?

| Random forest inputs | Accuracy | Macro F1 |
| --- | ---: | ---: |
| 180 structured features | 80.1% | 0.747 |
| Same features plus Bio_ClinicalBERT embeddings | **84.6%** | **0.778** |
| Difference | +4.5 percentage points | +0.031 |

The random forest improved on both measures. Accuracy counts visits equally, while macro F1 gives equal weight to each of the three decisions.

## Separate reinforcement learning experiment

A safety-weighted Double DQN evaluated the same three actions using a reward that penalised missed major adverse cardiac events. The table reports the random forest comparison only. A policy with a different objective requires its own evaluation.

Agreement with recorded decisions does not establish that a particular decision improves patient outcomes. Both models are research prototypes. This page reports aggregate results only and contains no patient records or clinical recommendations.

[All healthcare projects](../README.md)
