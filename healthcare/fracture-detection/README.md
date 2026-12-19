# Bone fracture detection with YOLO12n

[Hugging Face demo](https://huggingface.co/spaces/wenjun78/bonefracture) · [All healthcare projects](../README.md)

YOLO12n predicts a class, a confidence score and a bounding box for each detection. The project used Ultralytics YOLO, PyTorch and OpenCV to examine detections on HBFMID, a collection of 1,539 images covering ten categories, including healthy and fracture categories.

## How precisely did the boxes align?

The **64-image test set** produced the following results.

| Measure | Result |
| --- | ---: |
| Mean average precision at 0.50 intersection over union (mAP@50) | **94.1%** |
| Mean average precision across thresholds from 0.50 to 0.95 (mAP@50–95) | 50.02% |
| Precision | 96.12% |

Intersection over union measures the overlap between a predicted box and the annotated box. The stricter thresholds require a closer fit. The lower score across thresholds shows why the 94.1% figure needs its threshold alongside it.

## Limits

The test set is small for a ten-category task. A few cases can have a large effect on one category’s result. Neither mAP nor detection precision gives the proportion of patients diagnosed correctly. The demo illustrates object detection for research only.
