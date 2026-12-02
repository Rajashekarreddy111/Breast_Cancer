const logger = require('../utils/logger');
const { getGlobalModelPackage } = require('./globalModelService');

let modelPackage = null;

/**
 * Initializes and caches the global model package.
 * Returns a Promise to be compatible with server.js lifecycle startup.
 */
async function ensureModelInitialized() {
  if (!modelPackage) {
    modelPackage = getGlobalModelPackage();
  }
  return modelPackage;
}

async function initializeModel() {
  return ensureModelInitialized();
}

function relu(arr) {
  return arr.map(v => Math.max(0, v));
}

function sigmoid(v) {
  return 1 / (1 + Math.exp(-v));
}

function dotVecMat(vec, mat, bias) {
  const outCols = mat[0].length;
  const inRows = vec.length;
  const out = new Array(outCols);

  for (let col = 0; col < outCols; col++) {
    let sum = bias[col];
    for (let row = 0; row < inRows; row++) {
      sum += vec[row] * mat[row][col];
    }
    out[col] = sum;
  }
  return out;
}

/**
 * Standardize features using the loaded StandardScaler parameters
 */
function standardizeFeatures(features, scalerParams) {
  const { mean, scale } = scalerParams;
  if (!mean || !scale) {
    throw new Error('Scaler parameters not loaded');
  }

  if (features.length !== mean.length) {
    throw new Error(`Feature count mismatch. Expected ${mean.length}, got ${features.length}`);
  }

  return features.map((feature, i) => (feature - mean[i]) / scale[i]);
}

/**
 * Execute forward inference using the trained global model weights
 */
function forwardPass(features, pkg) {
  const scaled = standardizeFeatures(features, pkg.preprocessing);

  // Layer 1: Dense 12 (17 -> 64, ReLU)
  const l1_raw = dotVecMat(scaled, pkg.weights.dense_12.kernel, pkg.weights.dense_12.bias);
  const l1_act = relu(l1_raw);

  // Layer 2: Dense 13 (64 -> 32, ReLU)
  const l2_raw = dotVecMat(l1_act, pkg.weights.dense_13.kernel, pkg.weights.dense_13.bias);
  const l2_act = relu(l2_raw);

  // Layer 3: Dense 14 (32 -> 1, Sigmoid)
  const l3_raw = dotVecMat(l2_act, pkg.weights.dense_14.kernel, pkg.weights.dense_14.bias);
  const prob = sigmoid(l3_raw[0]);

  const prediction = prob >= pkg.decision_logic.threshold ? 1 : 0;
  return {
    prediction,
    probability: prediction === 1 ? Math.min(prob, 0.9999) : Math.max(1 - prob, 0.0001),
    rawProbability: prob
  };
}

/**
 * Make a single prediction using the real global model
 */
async function predictWithONNX(features) {
  const pkg = await ensureModelInitialized();
  return forwardPass(features, pkg);
}

/**
 * Make bulk predictions using the real global model
 */
async function predictBulkWithONNX(featureArrays) {
  const pkg = await ensureModelInitialized();
  return featureArrays.map(features => forwardPass(features, pkg));
}

module.exports = {
  ensureModelInitialized,
  initializeModel,
  predictWithONNX,
  predictBulkWithONNX
};
