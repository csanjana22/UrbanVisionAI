# 🤖 SmartCity Sentinel Model Training

This folder contains the AI model training pipeline for urban issue classification.

## 📋 Quick Commands

```bash
# Validate your dataset structure before training
npm run validate

# Train the model (after validation passes)
npm run train
```

## 🚀 Training Workflow

### Step 1: Download Dataset
- Visit: https://www.kaggle.com/datasets/akinduhiman/urban-issues-dataset/data
- Click **Download** (requires free Kaggle account)
- Extract ZIP to `model/dataset/`

### Step 2: Organize Folders
```
model/dataset/
├── pothole/        (140+ images)
├── garbage/        (140+ images)
├── electric/       (140+ images)
├── tree/           (140+ images)
├── water/          (140+ images)
├── road/           (140+ images)
├── building/       (140+ images)
└── other/          (140+ images)
```

### Step 3: Validate
```bash
npm run validate
```

Expected output:
```
✅ VALIDATION PASSED
Your dataset is ready for training!
```

### Step 4: Train
```bash
npm run train
```

Expected time: 30-120 minutes (depending on GPU/CPU)

### Step 5: Results
After training completes:
```
trained/
├── model.json          (architecture)
├── weights.bin         (weights ~50-150MB)
└── labels.json         (metadata)
```

Server automatically loads on restart!

## 📊 Model Architecture

```
Input (224×224×3)
    ↓
Conv2D (32 filters) → ReLU → MaxPool
    ↓
Conv2D (64 filters) → ReLU → MaxPool
    ↓
Conv2D (128 filters) → ReLU → GlobalAvgPool
    ↓
Dense (256) → ReLU → Dropout(0.4)
    ↓
Dense (8, softmax)  ← 8 issue classes
    ↓
Output probabilities [pothole, garbage, electric, tree, water, road, building, other]
```

## 📈 Training Performance

| Phase | Metric | Expected |
|---|---|---|
| Epoch 1-3 | Accuracy | 30-50% |
| Epoch 5-10 | Accuracy | 70-85% |
| Epoch 15 | Accuracy | **85-92%** |
| Validation | Loss | < 0.5 |

## 🎯 Classes

```javascript
[
  'pothole',    // Road hazards
  'garbage',    // Waste/litter
  'electric',   // Power/cables
  'tree',       // Vegetation
  'water',      // Drainage/flood
  'road',       // Pavement/structure
  'building',   // Buildings/walls
  'other'       // Unclassified
]
```

## 🔧 Configuration

Edit `train.js` to customize:

```javascript
const CLASSES = [...];           // Issue types
const IMG_SIZE = 224;            // Input image size
const BATCH_SIZE = 16;           // Images per iteration
const EPOCHS = 15;               // Training rounds
const DATASET_DIR = ...;         // Data location
const OUTPUT_DIR = ...;          // Model save location
```

## ❓ Troubleshooting

**"No images loaded"**
```bash
# Verify dataset folder
dir model\dataset\pothole\
```

**"Out of memory"**
```javascript
// Reduce batch size in train.js
const BATCH_SIZE = 8;  // was 16
```

**"Very low accuracy"**
```javascript
// Train longer
const EPOCHS = 25;  // was 15
```

## 📚 Learn More

See `TRAINING_GUIDE.md` for detailed documentation.

## 📝 Files

- `train.js` - Main training script
- `validate-dataset.js` - Dataset validation
- `TRAINING_GUIDE.md` - Complete guide
- `package.json` - Dependencies
- `dataset/` - Training data (add from Kaggle)
- `trained/` - Output model (generated after training)

---

Happy training! 🎉
