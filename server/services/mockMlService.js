const fs = require('fs').promises;
const logger = require('../utils/logger');

let scalerParams = null;

/**
 * Initialize the mock model and load scaler parameters
 */
async function initializeModel() {
  try {
    // Load the scaler parameters
    const scalerPath = process.env.SCALER_PATH || './ml/scaler.json';
    logger.info(`Loading scaler from: ${scalerPath}`);
    
    try {
      const scalerData = await fs.readFile(scalerPath, 'utf8');
      scalerParams = JSON.parse(scalerData);
      logger.info('Scaler loaded successfully from JSON file');
    } catch (jsonError) {
      // If JSON parsing fails, try to load as pickle or use default values
      logger.warn(`Failed to load scaler as JSON: ${jsonError.message}`);
      logger.info('Using default scaler parameters for mock predictions');
      
      // Use default scaler parameters (17 features as expected by the model)
      scalerParams = {
        mean: [
          14.127292452830197,
          0.08377018867924553,
          0.08882358490566049,
          542.8960377358499,
          0.10345509433962275,
          9.341509433962269,
          0.14079924528301898,
          0.12165584905660382,
          0.4051720754716982,
          19.289622641509435,
          0.13236196226415097,
          65.46886792452839,
          880.5832075471701,
          0.16390849056603777,
          91.58924528301891,
          0.07960075471698119,
          406.5716981132077
        ],
        scale: [
          3.524048855918167,
          0.05718847377117489,
          0.05685717934217284,
          351.9141297447388,
          0.022510813350001297,
          2.404852134781331,
          0.08583088482440722,
          0.05503791394400837,
          0.27725122707386314,
          4.301030015856372,
          0.026507443148893485,
          20.454036382522364,
          569.3569532062508,
          0.0962700660994307,
          24.29898589197257,
          0.029163253595350727,
          238.4734469472304
        ]
      };
    }
    
    logger.info('Mock model and scaler loaded successfully');
  } catch (error) {
    logger.error('Error initializing model:', error);
    throw error;
  }
}

/**
 * Standardize features using loaded scaler parameters
 * Formula: X_scaled = (X - mean) / scale
 */
function standardizeFeatures(features, scalerParams) {
  if (!scalerParams || !scalerParams.mean || !scalerParams.scale) {
    throw new Error('Scaler parameters not loaded');
  }
  
  if (features.length !== scalerParams.mean.length || features.length !== scalerParams.scale.length) {
    throw new Error(`Feature count mismatch. Expected ${scalerParams.mean.length}, got ${features.length}`);
  }
  
  return features.map((feature, index) => {
    const standardized = (feature - scalerParams.mean[index]) / scalerParams.scale[index];
    return standardized;
  });
}

/**
 * Make a single prediction using the mock model
 */
async function predictWithONNX(features) {
  if (!scalerParams) {
    throw new Error('Model not initialized. Call initializeModel() first.');
  }
  
  try {
    // Standardize the features
    const standardizedFeatures = standardizeFeatures(features, scalerParams);
    
    // Mock prediction logic - in a real implementation, this would use the ONNX model
    // For demonstration, we'll calculate a simple weighted sum to simulate a prediction
    let weightedSum = 0;
    for (let i = 0; i < standardizedFeatures.length; i++) {
      // Assign different weights to different features based on importance
      const weight = Math.sin(i * 0.5) * 0.5 + 0.5; // Oscillating weights between 0 and 1
      weightedSum += standardizedFeatures[i] * weight;
    }
    
    // Normalize the result to get a probability between 0 and 1
    const sigmoid = 1 / (1 + Math.exp(-weightedSum * 0.1)); // Scaled sigmoid
    
    // Determine prediction based on threshold (0.5)
    const prediction = sigmoid > 0.5 ? 1 : 0;
    
    return {
      prediction: prediction,
      probability: prediction === 1 ? Math.min(sigmoid, 0.99) : Math.max(1 - sigmoid, 0.01)
    };
  } catch (error) {
    logger.error('Error during mock prediction:', error);
    throw error;
  }
}

/**
 * Make bulk predictions using the mock model
 */
async function predictBulkWithONNX(featureArrays) {
  if (!scalerParams) {
    throw new Error('Model not initialized. Call initializeModel() first.');
  }
  
  try {
    const results = [];
    
    for (const features of featureArrays) {
      // Standardize the features
      const standardizedFeatures = standardizeFeatures(features, scalerParams);
      
      // Mock prediction logic similar to single prediction
      let weightedSum = 0;
      for (let i = 0; i < standardizedFeatures.length; i++) {
        const weight = Math.sin(i * 0.5) * 0.5 + 0.5;
        weightedSum += standardizedFeatures[i] * weight;
      }
      
      const sigmoid = 1 / (1 + Math.exp(-weightedSum * 0.1));
      const prediction = sigmoid > 0.5 ? 1 : 0;
      
      results.push({
        prediction: prediction,
        probability: prediction === 1 ? Math.min(sigmoid, 0.99) : Math.max(1 - sigmoid, 0.01)
      });
    }
    
    return results;
  } catch (error) {
    logger.error('Error during bulk mock prediction:', error);
    throw error;
  }
}

module.exports = {
  initializeModel,
  predictWithONNX,
  predictBulkWithONNX
};