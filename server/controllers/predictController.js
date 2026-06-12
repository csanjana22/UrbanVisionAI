const {
  getPriority,
  getDepartment
} = require('../utils/classifier');
const { classifyFromImage } = require('../utils/cnnClassifier');

/**
 * @desc    Predict issue type from image using CNN model
 * @route   POST /api/predict
 */
exports.predictIssue = async (req, res) => {
  try {
    const imageFile = req.file;

    if (!imageFile) {
      return res.status(400).json({ success: false, message: 'Image is required for AI classification' });
    }

    const classification = await classifyFromImage(imageFile.path);
    const { issueType, confidence, topPredictions, cnnClass } = classification;

    const priority = getPriority(issueType);
    const department = getDepartment(issueType);

    const lowConfidenceThreshold = 0.3;
    const isLowConfidence = issueType === 'other' && confidence <= lowConfidenceThreshold;

    console.log(`🤖 CNN Prediction: "${issueType}" (${cnnClass}) with ${Math.round(confidence * 100)}% confidence`);

    res.json({
      success: true,
      prediction: {
        issueType,
        label: issueType.charAt(0).toUpperCase() + issueType.slice(1),
        confidence,
        priority,
        department,
        topPredictions: (topPredictions || []).slice(0, 3),
        lowConfidence: isLowConfidence,
        warning: isLowConfidence
          ? 'Low confidence detected for an irrelevant or ambiguous image. Please provide a clearer image of the urban issue.'
          : null,
        modelInfo: {
          name: 'Urban Issues CNN Classifier',
          version: '1.0',
          framework: 'TensorFlow/Keras (urban_issues_cnn_model.h5)',
          cnnClass
        }
      }
    });
  } catch (error) {
    console.error('Prediction controller error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};
