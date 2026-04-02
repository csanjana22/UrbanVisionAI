const sharp = require('sharp');
const fs = require('fs');
const crypto = require('crypto');

// Issue type to department mapping
const DEPARTMENT_MAP = {
  pothole: 'Road Department',
  road: 'Road Department',
  garbage: 'Sanitation Department',
  electric: 'Electricity Department',
  tree: 'Forest & Municipal Department',
  water: 'Water Supply Department',
  building: 'Building & Infrastructure Department',
  other: 'General Municipal Department'
};

// Priority mapping
const PRIORITY_MAP = {
  pothole: 'High',
  electric: 'High',
  road: 'High',
  garbage: 'Medium',
  water: 'Medium',
  tree: 'Low',
  building: 'Low',
  other: 'Low'
};

// Keyword-based classification from description (fallback when no model)
const KEYWORD_CLASSIFIERS = {
  pothole: ['pothole', 'hole', 'crater', 'road damage', 'broken road', 'road crack'],
  garbage: ['garbage', 'trash', 'waste', 'litter', 'dump', 'rubbish', 'refuse', 'bin overflow'],
  electric: ['electric', 'electricity', 'power', 'wire', 'cable', 'streetlight', 'light pole', 'transformer'],
  tree: ['tree', 'branch', 'fallen tree', 'tree cut', 'wood', 'leaves', 'plant'],
  water: ['water', 'flood', 'pipe', 'leak', 'drainage', 'sewage', 'puddle'],
  road: ['road', 'street', 'pavement', 'sidewalk', 'footpath', 'highway'],
  building: ['building', 'wall', 'structure', 'infrastructure', 'construction', 'demolish']
};

/**
 * Classify issue from description text using keyword matching
 */
function classifyFromDescription(description) {
  const lower = description.toLowerCase();
  let bestMatch = { type: 'other', score: 0 };

  for (const [type, keywords] of Object.entries(KEYWORD_CLASSIFIERS)) {
    const matches = keywords.filter(kw => lower.includes(kw)).length;
    if (matches > bestMatch.score) {
      bestMatch = { type, score: matches };
    }
  }

  const confidence = bestMatch.score > 0
    ? Math.min(0.5 + bestMatch.score * 0.15, 0.92)
    : 0.3;

  return {
    issueType: bestMatch.type,
    confidence: parseFloat(confidence.toFixed(2))
  };
}

/**
 * Get priority from issue type
 */
function getPriority(issueType) {
  return PRIORITY_MAP[issueType] || 'Low';
}

/**
 * Get department from issue type
 */
function getDepartment(issueType) {
  return DEPARTMENT_MAP[issueType] || 'General Municipal Department';
}

/**
 * Generate a simple perceptual hash of an image for duplicate detection
 */
async function generateImageHash(imagePath) {
  try {
    // Resize to 8x8 grayscale for perceptual hash
    const { data } = await sharp(imagePath)
      .resize(8, 8, { fit: 'fill' })
      .grayscale()
      .raw()
      .toBuffer({ resolveWithObject: true });

    // Calculate mean
    const mean = data.reduce((sum, val) => sum + val, 0) / data.length;

    // Generate binary hash
    let hash = '';
    for (const pixel of data) {
      hash += pixel >= mean ? '1' : '0';
    }

    // Convert to hex
    const hexHash = parseInt(hash, 2).toString(16).padStart(16, '0');
    return hexHash;
  } catch (error) {
    // Fallback: SHA256 of file content
    const fileBuffer = fs.readFileSync(imagePath);
    return crypto.createHash('sha256').update(fileBuffer).digest('hex').substring(0, 16);
  }
}

/**
 * Calculate Hamming distance between two hashes for similarity check
 */
function hammingDistance(hash1, hash2) {
  if (!hash1 || !hash2 || hash1.length !== hash2.length) return Infinity;
  let distance = 0;
  const bits1 = parseInt(hash1, 16).toString(2).padStart(64, '0');
  const bits2 = parseInt(hash2, 16).toString(2).padStart(64, '0');
  for (let i = 0; i < bits1.length; i++) {
    if (bits1[i] !== bits2[i]) distance++;
  }
  return distance;
}

/**
 * Check if two locations are within proximity (meters)
 */
function isWithinProximity(loc1, loc2, thresholdMeters = 100) {
  const R = 6371000; // Earth radius in meters
  const dLat = ((loc2.latitude - loc1.latitude) * Math.PI) / 180;
  const dLon = ((loc2.longitude - loc1.longitude) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((loc1.latitude * Math.PI) / 180) *
      Math.cos((loc2.latitude * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  return distance <= thresholdMeters;
}

module.exports = {
  classifyFromDescription,
  getPriority,
  getDepartment,
  generateImageHash,
  hammingDistance,
  isWithinProximity
};
