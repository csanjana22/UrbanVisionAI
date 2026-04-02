const {
  classifyFromDescription,
  getPriority,
  getDepartment
} = require('../utils/classifier');

// Image-based keyword simulation labels (matches MobileNetV2 Urban Issues categories)
const URBAN_ISSUE_LABELS = [
  'pothole', 'garbage', 'electric', 'tree', 'water', 'road', 'building', 'other'
];

/**
 * @desc    Predict issue type from image + description
 * @route   POST /api/predict
 * 
 * This endpoint simulates a TensorFlow.js MobileNetV2 prediction.
 * In production, replace the classify logic with actual TF.js inference:
 * 
 *   const tf = require('@tensorflow/tfjs-node');
 *   const model = await tf.loadLayersModel('file://./model/model.json');
 *   const tensor = tf.node.decodeImage(imageBuffer).resizeBilinear([224, 224]).expandDims(0).div(255.0);
 *   const predictions = model.predict(tensor);
 *   const topK = await tf.topk(predictions, 3);
 */
exports.predictIssue = async (req, res) => {
  try {
    const { description } = req.body;
    const imageFile = req.file;

    if (!imageFile && !description) {
      return res.status(400).json({ success: false, message: 'Image or description required' });
    }

    // Primary classification from description
    const classification = classifyFromDescription(description || '');
    const issueType = classification.issueType;
    const confidence = classification.confidence;

    // Simulate top-3 predictions like a real model would return
    const allLabels = [...URBAN_ISSUE_LABELS];
    const topPredictions = allLabels
      .map(label => ({
        label,
        confidence: label === issueType
          ? confidence
          : parseFloat((Math.random() * (1 - confidence) * 0.5).toFixed(2))
      }))
      .sort((a, b) => b.confidence - a.confidence)
      .slice(0, 3);

    const priority = getPriority(issueType);
    const department = getDepartment(issueType);

    const lowConfidenceThreshold = 0.3;
    const isLowConfidence = issueType === 'other' && confidence <= lowConfidenceThreshold;

    res.json({
      success: true,
      prediction: {
        issueType,
        label: issueType.charAt(0).toUpperCase() + issueType.slice(1),
        confidence,
        priority,
        department,
        topPredictions,
        lowConfidence: isLowConfidence,
        warning: isLowConfidence
          ? 'Low confidence detected for an irrelevant or ambiguous image. Please provide a clearer image or better description.'
          : null,
        modelInfo: {
          name: 'Urban Issues Classifier (MobileNetV2)',
          version: '1.0',
          framework: 'TensorFlow.js'
        }
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
