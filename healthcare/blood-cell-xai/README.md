# Blood cell classification with explainable AI

[Hugging Face demo](https://huggingface.co/spaces/wenjun78/blood_cell) · [All healthcare projects](../README.md)

The project compared VGG16, DenseNet121, EfficientNetB3 and ConvNeXt-Tiny on microscopy images from **eight blood cell classes**. The evaluation used 2,140 test images.

## VGG16 results

| Measure | Result | What receives equal weight |
| --- | ---: | --- |
| Macro F1 | **96.65%** | Each of the eight classes |
| Accuracy | 96.78% | Each test image |

Macro F1 averages the F1 score for each class. A class with relatively few examples contributes as much to this average as a common class. The overall score can still conceal a difficult class, so per-class precision and recall matter when investigating errors.

## What influenced a classification?

The TensorFlow and Keras study used Grad-CAM++ and LIME to examine VGG16 predictions. Grad-CAM++ highlights influential image regions. LIME estimates how the prediction responds when different patches are masked. A useful check is whether both explanations focus on the cell or assign substantial weight to the surrounding background.

The reported results apply to the evaluation images. Performance under different staining, magnification or imaging conditions requires separate validation. The demo is for research only.
