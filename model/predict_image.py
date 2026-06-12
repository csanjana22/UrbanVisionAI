"""Run CNN inference on a single image using urban_issues_cnn_model.h5."""
import json
import os
import sys
from pathlib import Path

os.environ['TF_CPP_MIN_LOG_LEVEL'] = '3'
os.environ['TF_ENABLE_ONEDNN_OPTS'] = '0'

import numpy as np
from tensorflow import keras
from tensorflow.keras.preprocessing.image import img_to_array, load_img

SCRIPT_DIR = Path(__file__).parent
MODEL_PATH = SCRIPT_DIR / 'urban_issues_cnn_model.h5'
LABELS_PATH = SCRIPT_DIR / 'labels.json'

_model = None
_labels = None


def load_resources():
    global _model, _labels
    if _model is None:
        _model = keras.models.load_model(MODEL_PATH)
    if _labels is None:
        with open(LABELS_PATH, encoding='utf-8') as f:
            _labels = json.load(f)
    return _model, _labels


def predict(image_path):
    model, labels = load_resources()
    image_size = labels.get('imageSize', 64)
    classes = labels['classes']
    issue_type_map = labels['issueTypeMap']

    img = load_img(image_path, target_size=(image_size, image_size))
    img_array = np.expand_dims(img_to_array(img), axis=0) / 255.0

    predictions = model.predict(img_array, verbose=0)[0]

    cnn_predictions = [
        {
            'cnnClass': cls,
            'issueType': issue_type_map[cls],
            'confidence': float(predictions[idx])
        }
        for idx, cls in enumerate(classes)
    ]
    cnn_predictions.sort(key=lambda item: item['confidence'], reverse=True)

    issue_confidences = {}
    for pred in cnn_predictions:
        issue_type = pred['issueType']
        if issue_type not in issue_confidences or pred['confidence'] > issue_confidences[issue_type]:
            issue_confidences[issue_type] = pred['confidence']

    top_predictions = sorted(
        [{'label': label, 'confidence': round(conf, 4)} for label, conf in issue_confidences.items()],
        key=lambda item: item['confidence'],
        reverse=True
    )

    best = cnn_predictions[0]
    return {
        'issueType': best['issueType'],
        'confidence': round(float(best['confidence']), 4),
        'cnnClass': best['cnnClass'],
        'topPredictions': top_predictions,
        'cnnPredictions': [
            {
                'cnnClass': pred['cnnClass'],
                'issueType': pred['issueType'],
                'confidence': round(pred['confidence'], 4)
            }
            for pred in cnn_predictions
        ]
    }


if __name__ == '__main__':
    if len(sys.argv) < 2:
        print(json.dumps({'error': 'Image path required'}))
        sys.exit(1)

    try:
        print(json.dumps(predict(sys.argv[1])))
    except Exception as exc:
        print(json.dumps({'error': str(exc)}))
        sys.exit(1)
