const fs = require('fs').promises;
const ort = require('onnxruntime-node');
const { logger } = require('../app');

let session = null;
let scalerParams = null;

/**
 * Initialize the ONNX model and load scaler parameters
 */
async function initializeModel() {
  try {
    // Load the ONNX model
    const modelPath = process.env.MODEL_PATH || './ml/model.onnx';
    logger.info(`Loading model from: ${modelPath}`);
    
    session = await ort.InferenceSession.create(modelPath);
    
    // Load the scaler parameters
    const scalerPath = process.env.SCALER_PATH || './ml/scaler.json';
    logger.info(`Loading scaler from: ${scalerPath}`);
    
    const scalerData = await fs.readFile(scalerPath, 'utf8');
    scalerParams = JSON.parse(scalerData);
    
    logger.info('Model and scaler loaded successfully');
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
 * Make a single prediction using the ONNX model
 */
async function predictWithONNX(features) {
  if (!session || !scalerParams) {
    throw new Error('Model not initialized. Call initializeModel() first.');
  }
  
  try {
    // Standardize the features
    const standardizedFeatures = standardizeFeatures(features, scalerParams);
    
    // Prepare input tensor - reshape to [1, num_features] for batch size of 1
    const inputTensor = new ort.Tensor('float32', new Float32Array(standardizedFeatures), [1, standardizedFeatures.length]);
    
    // Create input object
    const inputs = { input: inputTensor }; // Assuming the model input name is 'input'
    
    // Run inference
    const output = await session.run(inputs);
    
    // Extract prediction and probabilities
    // Assuming the model outputs 'output' tensor with shape [batch_size, num_classes]
    const outputTensor = output[Object.keys(output)[0]]; // Get the first output
    const probabilities = Array.from(outputTensor.data);
    
    // Get the predicted class (index of max probability)
    let prediction = 0;
    let maxProb = probabilities[0];
    for (let i = 1; i < probabilities.length; i++) {
      if (probabilities[i] > maxProb) {
        maxProb = probabilities[i];
        prediction = i;
      }
    }
    
    return {
      prediction: prediction,
      probability: maxProb
    };
  } catch (error) {
    logger.error('Error during ONNX prediction:', error);
    throw error;
  }
}

/**
 * Make bulk predictions using the ONNX model
 */
async function predictBulkWithONNX(featureArrays) {
  if (!session || !scalerParams) {
    throw new Error('Model not initialized. Call initializeModel() first.');
  }
  
  try {
    // Standardize all feature arrays
    const standardizedInputs = featureArrays.map(features => 
      standardizeFeatures(features, scalerParams)
    );
    
    // Flatten the standardized inputs for tensor creation
    const flattenedInputs = standardizedInputs.flat();
    
    // Create input tensor - reshape to [num_samples, num_features]
    const batchSize = featureArrays.length;
    const numFeatures = featureArrays[0].length;
    const inputTensor = new ort.Tensor('float32', new Float32Array(flattenedInputs), [batchSize, numFeatures]);
    
    // Create input object
    const inputs = { input: inputTensor }; // Assuming the model input name is 'input'
    
    // Run inference
    const output = await session.run(inputs);
    
    // Extract results
    const outputTensor = output[Object.keys(output)[0]]; // Get the first output
    const outputShape = outputTensor.dims;
    const outputData = Array.from(outputTensor.data);
    
    // Process results based on output shape [batchSize, numClasses]
    const numClasses = outputShape[1];
    const results = [];
    
    for (let i = 0; i < batchSize; i++) {
      const classProbs = outputData.slice(i * numClasses, (i + 1) * numClasses);
      
      // Get the predicted class (index of max probability)
      let prediction = 0;
      let maxProb = classProbs[0];
      for (let j = 1; j < classProbs.length; j++) {
        if (classProbs[j] > maxProb) {
          maxProb = classProbs[j];
          prediction = j;
        }
      }
      
      results.push({
        prediction: prediction,
        probability: maxProb
      });
    }
    
    return results;
  } catch (error) {
    logger.error('Error during bulk ONNX prediction:', error);
    throw error;
  }
}

module.exports = {
  initializeModel,
  predictWithONNX,
  predictBulkWithONNX
};