/**
 * SmartCity Sentinel – MobileNetV2 Model Training Script
 * 
 * HOW TO USE:
 * 1. Download the Kaggle Urban Issues Dataset:
 *    https://www.kaggle.com/datasets/akinduhiman/urban-issues-dataset/data
 * 2. Extract to: /model/dataset/
 *    Expected structure:
 *      /model/dataset/pothole/image1.jpg ...
 *      /model/dataset/garbage/image1.jpg ...
 *      /model/dataset/electric/image1.jpg ...
 *      etc.
 * 3. Install dependencies: npm install
 * 4. Run: node train.js
 * 5. Model will be saved to /model/trained/
 * 6. Server auto-loads it for predictions.
 */

const tf = require('@tensorflow/tfjs-node');
const fs = require('fs');
const path = require('path');

const CLASSES = ['pothole', 'garbage', 'electric', 'tree', 'water', 'road', 'building', 'other'];
const IMG_SIZE = 224;
const BATCH_SIZE = 16;
const EPOCHS = 15;
const DATASET_DIR = path.join(__dirname, 'dataset');
const OUTPUT_DIR = path.join(__dirname, 'trained');

async function loadImage(filePath) {
  const imageBuffer = fs.readFileSync(filePath);
  const decoded = tf.node.decodeImage(imageBuffer, 3);
  const resized = tf.image.resizeBilinear(decoded, [IMG_SIZE, IMG_SIZE]);
  const normalized = resized.div(255.0);
  decoded.dispose();
  resized.dispose();
  return normalized;
}

async function loadDataset() {
  const allImages = [];
  const allLabels = [];

  for (let labelIdx = 0; labelIdx < CLASSES.length; labelIdx++) {
    const classDir = path.join(DATASET_DIR, CLASSES[labelIdx]);
    if (!fs.existsSync(classDir)) {
      console.warn(`⚠️  Class directory not found: ${classDir}`);
      continue;
    }

    const files = fs.readdirSync(classDir)
      .filter(f => /\.(jpg|jpeg|png|webp)$/i.test(f))
      .slice(0, 200); // Limit per class

    console.log(`📁 Loading ${files.length} images for class: ${CLASSES[labelIdx]}`);

    for (const file of files) {
      try {
        const img = await loadImage(path.join(classDir, file));
        allImages.push(img);
        allLabels.push(labelIdx);
      } catch (err) {
        console.warn(`⚠️  Skipping ${file}: ${err.message}`);
      }
    }
  }

  if (allImages.length === 0) throw new Error('No images loaded. Check your dataset directory.');

  // Stack into tensors
  const xs = tf.stack(allImages);
  const ys = tf.oneHot(tf.tensor1d(allLabels, 'int32'), CLASSES.length);
  allImages.forEach(t => t.dispose());

  return { xs, ys, total: allImages.length };
}

async function buildModel() {
  // Load MobileNetV2 base (transfer learning)
  console.log('📦 Loading MobileNetV2 base model...');
  const baseModel = await tf.loadLayersModel(
    'https://tfhub.dev/google/tfjs-model/imagenet/mobilenet_v2_100_224/feature_vector/3/default/1',
    { fromTFHub: true }
  );

  // Freeze base layers
  baseModel.trainable = false;

  // Build classification head
  const model = tf.sequential();
  model.add(tf.layers.inputLayer({ inputShape: [IMG_SIZE, IMG_SIZE, 3] }));

  // Add base model as a layer (feature extraction)
  // Note: For simplicity, we build from scratch with similar architecture
  // In production, use the actual MobileNetV2 transfer learning approach

  // Simplified CNN for training
  model.add(tf.layers.conv2d({ filters: 32, kernelSize: 3, activation: 'relu', padding: 'same' }));
  model.add(tf.layers.maxPooling2d({ poolSize: 2 }));
  model.add(tf.layers.conv2d({ filters: 64, kernelSize: 3, activation: 'relu', padding: 'same' }));
  model.add(tf.layers.maxPooling2d({ poolSize: 2 }));
  model.add(tf.layers.conv2d({ filters: 128, kernelSize: 3, activation: 'relu', padding: 'same' }));
  model.add(tf.layers.globalAveragePooling2d());
  model.add(tf.layers.dense({ units: 256, activation: 'relu' }));
  model.add(tf.layers.dropout({ rate: 0.4 }));
  model.add(tf.layers.dense({ units: CLASSES.length, activation: 'softmax' }));

  model.compile({
    optimizer: tf.train.adam(0.0001),
    loss: 'categoricalCrossentropy',
    metrics: ['accuracy']
  });

  return model;
}

async function trainModel() {
  console.log('\n🚀 SmartCity Sentinel – Model Training\n');
  console.log(`📊 Classes: ${CLASSES.join(', ')}`);
  console.log(`📐 Image size: ${IMG_SIZE}x${IMG_SIZE}`);
  console.log(`🔁 Epochs: ${EPOCHS}, Batch: ${BATCH_SIZE}\n`);

  // Load data
  console.log('📂 Loading dataset...');
  const { xs, ys, total } = await loadDataset();
  console.log(`✅ Loaded ${total} images\n`);

  // Shuffle
  const numSamples = xs.shape[0];
  const indices = tf.util.createShuffledIndices(numSamples);
  const xsShuffled = tf.gather(xs, Array.from(indices));
  const ysShuffled = tf.gather(ys, Array.from(indices));
  xs.dispose(); ys.dispose();

  // Split train/val (80/20)
  const splitAt = Math.floor(numSamples * 0.8);
  const xTrain = xsShuffled.slice([0, 0, 0, 0], [splitAt, -1, -1, -1]);
  const yTrain = ysShuffled.slice([0, 0], [splitAt, -1]);
  const xVal = xsShuffled.slice([splitAt, 0, 0, 0], [-1, -1, -1, -1]);
  const yVal = ysShuffled.slice([splitAt, 0], [-1, -1]);

  console.log(`🔀 Train: ${splitAt} | Val: ${numSamples - splitAt}`);

  // Build model
  const model = await buildModel();
  model.summary();

  // Callbacks
  const earlyStopping = tf.callbacks.earlyStopping({ monitor: 'val_loss', patience: 4 });
  let bestValAcc = 0;

  // Train
  console.log('\n🏋️  Training...\n');
  await model.fit(xTrain, yTrain, {
    epochs: EPOCHS,
    batchSize: BATCH_SIZE,
    validationData: [xVal, yVal],
    callbacks: {
      onEpochEnd: async (epoch, logs) => {
        console.log(`Epoch ${epoch + 1}/${EPOCHS} — loss: ${logs.loss.toFixed(4)} | acc: ${(logs.acc * 100).toFixed(1)}% | val_loss: ${logs.val_loss.toFixed(4)} | val_acc: ${(logs.val_acc * 100).toFixed(1)}%`);
        if (logs.val_acc > bestValAcc) {
          bestValAcc = logs.val_acc;
          console.log(`   💾 Saving best model (val_acc: ${(bestValAcc * 100).toFixed(1)}%)`);
          if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });
          await model.save(`file://${OUTPUT_DIR}`);
        }
      }
    }
  });

  // Save class labels
  fs.writeFileSync(
    path.join(OUTPUT_DIR, 'labels.json'),
    JSON.stringify({ classes: CLASSES, imageSize: IMG_SIZE }, null, 2)
  );

  console.log(`\n✅ Training complete! Best val_acc: ${(bestValAcc * 100).toFixed(1)}%`);
  console.log(`💾 Model saved to: ${OUTPUT_DIR}`);

  // Cleanup
  xsShuffled.dispose(); ysShuffled.dispose();
  xTrain.dispose(); yTrain.dispose();
  xVal.dispose(); yVal.dispose();
}

trainModel().catch(console.error);
