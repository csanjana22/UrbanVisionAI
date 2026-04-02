/**
 * Dataset Validation Script
 * 
 * Validates that your Kaggle Urban Issues Dataset is correctly organized
 * before training begins.
 * 
 * Usage: node validate-dataset.js
 */

const fs = require('fs');
const path = require('path');

const CLASSES = ['pothole', 'garbage', 'electric', 'tree', 'water', 'road', 'building', 'other'];
const DATASET_DIR = path.join(__dirname, 'dataset');
const MIN_IMAGES_PER_CLASS = 50;
const SUPPORTED_FORMATS = ['.jpg', '.jpeg', '.png', '.webp'];

console.log('\n🔍 Validating Dataset Structure...\n');

// Check if dataset directory exists
if (!fs.existsSync(DATASET_DIR)) {
  console.error(`❌ Dataset directory not found: ${DATASET_DIR}`);
  console.error(`\nPlease create: model/dataset/`);
  console.error(`Then add folders: ${CLASSES.join(', ')}`);
  process.exit(1);
}

let totalImages = 0;
let classesFound = 0;
const results = [];

// Validate each class folder
for (const className of CLASSES) {
  const classDir = path.join(DATASET_DIR, className);
  
  if (!fs.existsSync(classDir)) {
    results.push({
      class: className,
      status: '⚠️  MISSING',
      count: 0
    });
    continue;
  }

  // Count valid image files
  const files = fs.readdirSync(classDir);
  const imageFiles = files.filter(f => {
    const ext = path.extname(f).toLowerCase();
    return SUPPORTED_FORMATS.includes(ext);
  });

  const count = imageFiles.length;
  totalImages += count;

  if (count === 0) {
    results.push({
      class: className,
      status: '⚠️  EMPTY (optional)',
      count: 0
    });
    classesFound++; // Count empty classes as found but optional
  } else if (count < MIN_IMAGES_PER_CLASS) {
    results.push({
      class: className,
      status: `⚠️  LOW (${count}/${MIN_IMAGES_PER_CLASS})`,
      count: count
    });
  } else {
    results.push({
      class: className,
      status: '✅ OK',
      count: count
    });
    classesFound++;
  }
}

// Print results
console.log('Dataset Validation Results:\n');
console.log('Class                  | Status          | Images');
console.log('─────────────────────────────────────────────────');

for (const result of results) {
  const classLabel = result.class.padEnd(22);
  const status = result.status.padEnd(15);
  console.log(`${classLabel}| ${status}| ${result.count}`);
}

console.log('\n' + '─'.repeat(49));
console.log(`Total Images: ${totalImages}`);
console.log(`Classes Ready: ${classesFound}/${CLASSES.length}\n`);

// Validation checks
const isValid = classesFound === CLASSES.length && totalImages >= CLASSES.length * MIN_IMAGES_PER_CLASS;

if (isValid) {
  console.log('✅ VALIDATION PASSED\n');
  console.log('Your dataset is ready for training!');
  console.log('\nNext steps:\n');
  console.log('  1. Run: npm run train');
  console.log('  2. Wait for training to complete (30-120 minutes)');
  console.log('  3. Restart server: npm run dev');
  console.log('  4. Test at: http://localhost:3000\n');
  process.exit(0);
} else {
  console.log('❌ VALIDATION FAILED\n');
  console.log('Issues found:');
  
  if (classesFound < CLASSES.length) {
    const missing = CLASSES.filter(c => !fs.existsSync(path.join(DATASET_DIR, c)));
    console.log(`  • Missing classes: ${missing.join(', ')}`);
  }
  
  if (totalImages < CLASSES.length * MIN_IMAGES_PER_CLASS) {
    const needed = (CLASSES.length * MIN_IMAGES_PER_CLASS) - totalImages;
    console.log(`  • Need ${needed} more images total (${MIN_IMAGES_PER_CLASS} per class)`);
  }
  
  console.log('\nTo fix:');
  console.log(`  1. Download dataset from Kaggle: https://www.kaggle.com/datasets/akinduhiman/urban-issues-dataset/data`);
  console.log(`  2. Extract to: model/dataset/`);
  console.log(`  3. Reorganize into 8 class folders (pothole, garbage, electric, tree, water, road, building, other)`);
  console.log(`  4. Ensure each folder has at least ${MIN_IMAGES_PER_CLASS} images`);
  console.log(`  5. Run validation again: node validate-dataset.js\n`);
  
  process.exit(1);
}
