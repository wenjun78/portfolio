# Pneumonia detection on chest X-rays

[Hugging Face demo](https://huggingface.co/spaces/wenjun78/pneumonia_detection) · [All healthcare projects](../README.md)

This study compared five image classifiers on a binary task. Each chest X-ray carried a normal or pneumonia label. The models were VGG16, ResNet50, DenseNet121, EfficientNetB0 and ConvNeXt-Tiny, implemented with TensorFlow and Keras.

## VGG16 results

| Measure | Result | Interpretation |
| --- | ---: | --- |
| Test images | 624 | Chest X-rays used for evaluation |
| Pneumonia-class F1 | **95.42%** | Harmonic mean of precision and recall for the pneumonia label |
| Accuracy | 94.23% | Share of correct classifications across both labels |

The two percentages describe different aspects of the same model. The F1 score combines false positives and missed pneumonia cases into one measure. It cannot establish the missed-case rate on its own.

## Inspecting predictions

Grad-CAM++ highlights regions that influenced the predicted class. LIME estimates how the prediction changes when image regions are masked. Comparing the two views can help identify a prediction that depends heavily on an image border or another unexpected region.

These explanations describe the classifier’s behaviour. A highlighted region does not establish the location of disease. The reported scores apply to this test set, and the demo is for research only.
