# Healthcare AI projects

These five research projects cover medical images, clinical text and structured data. Each project page explains the comparison, the evaluation sample and the limits of its results.

| Project | Evaluation sample | Main result |
| --- | --- | --- |
| [Medical visual question answering](medical-vqa/README.md) | 1,061 English SLAKE question–answer pairs | BiomedCLIP matched 890 reference answers (83.88%) versus 858 (80.87%) for the baseline. |
| [Pneumonia detection](pneumonia-xai/README.md) | 624 chest X-rays | VGG16 achieved 95.42% F1 for the pneumonia class. |
| [Blood cell classification](blood-cell-xai/README.md) | 2,140 microscopy images across eight classes | VGG16 achieved 96.65% macro F1. |
| [Bone fracture detection](fracture-detection/README.md) | 64 test images from HBFMID | YOLO12n achieved 94.1% mAP@50 and 50.02% mAP@50–95. |
| [Cardiac triage](cardiac-triage/README.md) | 17,692 visits from 9,213 patients | The random forest achieved 84.6% accuracy and 0.778 macro F1. A separate Double DQN reached 96.0% sensitivity for MACE labels extracted from clinical notes. |

The imaging projects report test-set results. Cardiac triage used five-fold cross-validation grouped by patient. Each metric answers a different question, so the percentages cannot rank the projects against one another.

The demos are for research and education only. They do not establish clinical safety. Only public, de-identified examples are appropriate for demonstration.

[Portfolio overview](../README.md) · [Project gallery](https://wenjun78.github.io/portfolio/#work)
