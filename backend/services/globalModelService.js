const fs = require('fs');
const path = require('path');
const logger = require('../utils/logger');

let cachedModelPayload = null;

/**
 * Loads and returns the complete trained global federated model package:
 * - Architecture & layer configurations
 * - Weights and biases for each layer
 * - Feature selection configuration and 17 feature order
 * - Preprocessing parameters (StandardScaler mean and scale)
 * - Decision logic & thresholds
 * - Model metadata & checksum for verification
 */
function getGlobalModelPackage() {
  if (cachedModelPayload) {
    return cachedModelPayload;
  }

  try {
    const weightsPath = path.resolve(__dirname, '../ml/global_model_weights.json');
    const scalerPath = path.resolve(__dirname, '../ml/scaler.json');

    if (!fs.existsSync(weightsPath)) {
      throw new Error(`Model weights file not found at: ${weightsPath}`);
    }

    if (!fs.existsSync(scalerPath)) {
      throw new Error(`Scaler file not found at: ${scalerPath}`);
    }

    const weightsJson = JSON.parse(fs.readFileSync(weightsPath, 'utf8'));
    const scalerJson = JSON.parse(fs.readFileSync(scalerPath, 'utf8'));

    const FEATURE_ORDER = [
      'worst_radius',
      'compactness_se',
      'mean_concavity',
      'mean_area',
      'mean_compactness',
      'mean_radius',
      'worst_concavity',
      'radius_se',
      'perimeter_se',
      'worst_texture',
      'worst_concave_points',
      'mean_perimeter',
      'area_se',
      'worst_compactness',
      'worst_perimeter',
      'mean_concave_points',
      'worst_area'
    ];

    cachedModelPayload = {
      status: 'success',
      model_name: 'A Game-Theoretic Federated Learning Framework for Breast Cancer Prediction Using Feature Selected Multi-Layer Perceptron Model',
      short_name: 'Privacy-Preserving Breast Cancer Prediction (Global MLP)',
      version: '1.0.0',
      global_model_id: 'FL-WDBC-GLOBAL-V1',
      framework: 'Game-Theoretic Federated Learning (Horizontal FL)',
      aggregation: 'Game-Theoretic Performance-Based Aggregation',
      evaluation: '5-Fold Cross-Validation (Mean CV Accuracy ~96.0%)',
      dataset: 'Wisconsin Diagnostic Breast Cancer (WDBC)',
      feature_order: FEATURE_ORDER,
      feature_selection: {
        original_features: 30,
        selected_features: 17,
        methods: [
          'Pearson Correlation',
          'Mutual Information',
          'Recursive Feature Elimination (RFE)'
        ],
        strategy: 'Multi-criteria consensus selection'
      },
      preprocessing: {
        scaler_type: 'StandardScaler',
        formula: 'z = (x - mean) / scale',
        mean: scalerJson.mean,
        scale: scalerJson.scale
      },
      architecture: {
        type: 'Sequential',
        input_dim: 17,
        layers: [
          {
            name: 'dense_12',
            type: 'Dense',
            units: 64,
            activation: 'relu',
            input_shape: [17],
            kernel_shape: [17, 64],
            bias_shape: [64]
          },
          {
            name: 'dense_13',
            type: 'Dense',
            units: 32,
            activation: 'relu',
            input_shape: [64],
            kernel_shape: [64, 32],
            bias_shape: [32]
          },
          {
            name: 'dense_14',
            type: 'Dense',
            units: 1,
            activation: 'sigmoid',
            input_shape: [32],
            kernel_shape: [32, 1],
            bias_shape: [1]
          }
        ]
      },
      weights: weightsJson.weights,
      decision_logic: {
        threshold: 0.5,
        classes: {
          '0': 'Benign',
          '1': 'Malignant'
        },
        rule: 'probability >= 0.5 ? 1 (Malignant) : 0 (Benign)'
      },
      total_parameters: weightsJson.total_parameters || 3265,
      checksum: weightsJson.checksum,
      timestamp: new Date().toISOString(),
      origin: 'Federated Learning Central Aggregator Server',
      privacy_guarantee: 'Patient records remain at the client; only global model parameters are served.'
    };

    logger.info('Global model package loaded successfully with checksum: ' + cachedModelPayload.checksum);
    return cachedModelPayload;
  } catch (error) {
    logger.error('Error loading global model package:', error);
    throw error;
  }
}

module.exports = {
  getGlobalModelPackage
};
