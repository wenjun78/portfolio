# Medical visual question answering with BiomedCLIP

[Hugging Face demo](https://huggingface.co/spaces/wenjun78/medvqa) · [Evaluation results](../../AI/results_3.json) · [Model comparison](../../AI/model_comparison.png)

Wen Jun independently developed a system that answers questions about medical images. The experiment compared a ResNet50–Transformer baseline, a BiomedCLIP-based vision–language model and a weighted ensemble on the same **1,061 English question–answer pairs** from the SLAKE test set.

## How often did the answer match?

| Model | Exact matches | Exact-match accuracy |
| --- | ---: | ---: |
| ResNet50–Transformer | 858 | 80.87% |
| BiomedCLIP | 890 | **83.88%** |
| Weighted ensemble | 885 | 83.41% |

BiomedCLIP gave 32 more exact matches than the baseline and five more than the ensemble. Each question counts once, so the denominator is the number of question–answer pairs. Multiple questions can refer to the same image.

## Checking the results

The table follows the [notebook’s executed evaluation](../../AI/WOA7015_MedVQA_FINAL_GROUP8.ipynb) and the `strict_accuracy` field in the saved results. The notebook’s opening and closing summary tables contain older exact-match figures. The separate `flexible_accuracy` field uses a more permissive scoring rule.

This command reads the saved scores from the repository root without retraining the models.

```bash
python3 - <<'PY'
import json
from pathlib import Path

scores = json.loads(Path("AI/results_3.json").read_text())["strict_accuracy"]
for key, name in [("bl", "Baseline"), ("vlm", "BiomedCLIP"), ("ens", "Ensemble")]:
    percent = scores[key]
    print(f"{name}: {round(percent * 1061 / 100)}/1061 ({percent:.2f}%)")
PY
```

## Scope

An exact string match measures agreement with a reference answer. A valid paraphrase can fail this check, and the score alone cannot establish clinical reliability. The demonstration is for research only.

[All healthcare projects](../README.md)
