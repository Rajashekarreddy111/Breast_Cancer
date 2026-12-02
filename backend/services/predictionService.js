const fs = require('fs');
const csv = require('csv-parser');
const XLSX = require('xlsx');
const { ensureModelInitialized, predictWithONNX, predictBulkWithONNX } = require('./mockMlService');
const logger = require('../utils/logger');

// Expected feature order for the model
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

/**
 * Convert feature object to ordered array based on model requirements
 */
function featuresToObjectArray(features) {
  return FEATURE_ORDER.map(feature => features[feature]);
}

/**
 * Single prediction service
 */
async function predictSingle(features) {
  try {
    await ensureModelInitialized();

    // Convert features to the required array format
    const featureArray = featuresToObjectArray(features);
    
    // Perform prediction using ONNX model
    const result = await predictWithONNX(featureArray);
    
    // Map prediction to label
    const label = result.prediction === 1 ? 'Malignant' : 'Benign';
    
    return {
      prediction: result.prediction,
      label: label,
      probability: result.probability
    };
  } catch (error) {
    logger.error('Error in single prediction:', error);
    throw error;
  }
}

/**
 * Bulk prediction from CSV/XLSX file
 */
async function predictBulkFromCSV(filePath) {
  try {
    await ensureModelInitialized();

    const fileExtension = filePath.split('.').pop().toLowerCase();
    let rows = [];

    if (fileExtension === 'csv') {
      // Parse CSV file
      rows = await parseCSVFile(filePath);
    } else if (['xlsx', 'xls'].includes(fileExtension)) {
      // Parse Excel file
      rows = parseExcelFile(filePath);
    } else {
      throw new Error('Unsupported file format. Only CSV and Excel files are supported.');
    }

    // Process each row and make predictions
    const results = [];
    
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      
      try {
        // Extract only the required features from the row
        const features = {};
        FEATURE_ORDER.forEach(feature => {
          if (row[feature] !== undefined && row[feature] !== null) {
            const value = parseFloat(row[feature]);
            if (isNaN(value)) {
              throw new Error(`Invalid numeric value for ${feature}: ${row[feature]}`);
            }
            features[feature] = value;
          } else {
            throw new Error(`Missing required feature: ${feature}`);
          }
        });

        // Make prediction for this row
        const predictionResult = await predictWithONNX(featuresToObjectArray(features));
        
        results.push({
          row: i + 1,
          prediction: predictionResult.prediction,
          label: predictionResult.prediction === 1 ? 'Malignant' : 'Benign',
          probability: predictionResult.probability
        });
      } catch (error) {
        logger.error(`Error processing row ${i + 1}:`, error.message);
        results.push({
          row: i + 1,
          error: error.message
        });
      }
    }

    return results;
  } catch (error) {
    logger.error('Error in bulk prediction:', error);
    throw error;
  } finally {
    // Clean up uploaded file
    try {
      fs.unlinkSync(filePath);
    } catch (unlinkError) {
      logger.warn('Could not delete uploaded file:', unlinkError.message);
    }
  }
}

/**
 * Parse CSV file into array of objects
 */
function parseCSVFile(filePath) {
  return new Promise((resolve, reject) => {
    const rows = [];
    
    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (row) => {
        rows.push(row);
      })
      .on('end', () => {
        resolve(rows);
      })
      .on('error', (error) => {
        reject(error);
      });
  });
}

/**
 * Parse Excel file into array of objects
 */
function parseExcelFile(filePath) {
  const workbook = XLSX.readFile(filePath);
  const firstSheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[firstSheetName];
  return XLSX.utils.sheet_to_json(worksheet);
}

/**
 * Lifestyle risk prediction service (rule-based)
 */
async function predictLifestyleRisk(riskFactors) {
  try {
    // Calculate risk score based on lifestyle factors
    let riskScore = 0;
    
    // Age factor (higher risk with age)
    if (riskFactors.age >= 50) riskScore += 20;
    else if (riskFactors.age >= 40) riskScore += 15;
    else if (riskFactors.age >= 30) riskScore += 10;
    
    // BMI factor
    if (riskFactors.bmi >= 30) riskScore += 15; // Obesity
    else if (riskFactors.bmi >= 25) riskScore += 10; // Overweight
    else if (riskFactors.bmi < 18.5) riskScore += 5; // Underweight
    
    // Smoking factor
    if (riskFactors.smoking) riskScore += 25;
    
    // Alcohol factor
    switch (riskFactors.alcohol) {
      case 'heavy':
        riskScore += 20;
        break;
      case 'moderate':
        riskScore += 10;
        break;
      case 'light':
        riskScore += 5;
        break;
    }
    
    // Physical activity factor
    switch (riskFactors.physical_activity) {
      case 'sedentary':
        riskScore += 20;
        break;
      case 'low':
        riskScore += 15;
        break;
      case 'moderate':
        riskScore += 5;
        break;
    }
    
    // Family history factor
    if (riskFactors.family_history) riskScore += 30;
    
    // Diet factor
    switch (riskFactors.diet) {
      case 'high_fat':
        riskScore += 15;
        break;
      case 'high_sugar':
        riskScore += 10;
        break;
      case 'balanced':
        riskScore -= 5;
        break;
    }
    
    // Normalize risk score to 0-1 probability range
    // Cap at 100 and convert to probability
    const normalizedScore = Math.min(riskScore, 100);
    const probability = normalizedScore / 100;
    
    // Determine risk level based on probability
    let riskLevel;
    if (probability <= 0.3) {
      riskLevel = 'Low';
    } else if (probability <= 0.6) {
      riskLevel = 'Medium';
    } else if (probability <= 0.8) {
      riskLevel = 'High';
    } else {
      riskLevel = 'Very High';
    }
    
    return {
      risk_probability: parseFloat(probability.toFixed(2)),
      risk_category: riskLevel,
      risk_level: riskLevel
    };
  } catch (error) {
    logger.error('Error in lifestyle risk prediction:', error);
    throw error;
  }
}

module.exports = {
  predictSingle,
  predictBulkFromCSV,
  predictLifestyleRisk
};
