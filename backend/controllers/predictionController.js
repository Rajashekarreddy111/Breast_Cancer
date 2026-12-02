const Joi = require('joi');
const { predictSingle, predictBulkFromCSV, predictLifestyleRisk } = require('../services/predictionService');
const { getGlobalModelPackage } = require('../services/globalModelService');
const logger = require('../utils/logger');

// Feature validation schema
const featureSchema = Joi.object({
  worst_radius: Joi.number().required(),
  compactness_se: Joi.number().required(),
  mean_concavity: Joi.number().required(),
  mean_area: Joi.number().required(),
  mean_compactness: Joi.number().required(),
  mean_radius: Joi.number().required(),
  worst_concavity: Joi.number().required(),
  radius_se: Joi.number().required(),
  perimeter_se: Joi.number().required(),
  worst_texture: Joi.number().required(),
  worst_concave_points: Joi.number().required(),
  mean_perimeter: Joi.number().required(),
  area_se: Joi.number().required(),
  worst_compactness: Joi.number().required(),
  worst_perimeter: Joi.number().required(),
  mean_concave_points: Joi.number().required(),
  worst_area: Joi.number().required()
});

// Single prediction controller
const singlePrediction = async (req, res) => {
  try {
    // Handle both cases: features directly in body or wrapped in features object
    const features = req.body.features || req.body;

    // Validate input
    const { error, value } = featureSchema.validate(features);
    if (error) {
      return res.status(400).json({ 
        error: 'Validation error', 
        details: error.details.map(detail => detail.message) 
      });
    }

    // Perform prediction
    const result = await predictSingle(value);
    
    res.status(200).json(result);
  } catch (error) {
    logger.error('Error in single prediction:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Bulk prediction controller
const bulkPrediction = async (req, res) => {
  try {
    // Check if file was uploaded
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Process the uploaded file
    const results = await predictBulkFromCSV(req.file.path);
    
    res.status(200).json({ results });
  } catch (error) {
    logger.error('Error in bulk prediction:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Lifestyle risk prediction controller
const riskPrediction = async (req, res) => {
  try {
    const { 
      age, 
      bmi, 
      smoking, 
      alcohol,
      alcohol_consumption, 
      physical_activity, 
      family_history, 
      diet,
      diet_type 
    } = req.body;
    
    // Support both the current frontend field names and the older API field names.
    const normalizedAlcohol = alcohol_consumption ?? alcohol;
    const normalizedDiet = diet_type ?? diet;

    // Validate input
    const validAlcoholValues = ['none', 'light', 'moderate', 'heavy'];
    const validPhysicalActivityValues = ['sedentary', 'low', 'moderate', 'high'];
    const validDietValues = ['low_fat', 'balanced', 'high_fat', 'high_sugar'];

    if (
      typeof age !== 'number' || 
      typeof bmi !== 'number' || 
      typeof smoking !== 'boolean' || 
      !validAlcoholValues.includes(normalizedAlcohol) ||
      !validPhysicalActivityValues.includes(physical_activity) ||
      typeof family_history !== 'boolean' ||
      !validDietValues.includes(normalizedDiet)
    ) {
      return res.status(400).json({ 
        error: 'Invalid input parameters',
        details: 'Check that all parameters are of correct type and value'
      });
    }

    // Perform lifestyle risk prediction
    const result = await predictLifestyleRisk({
      age,
      bmi,
      smoking,
      alcohol: normalizedAlcohol,
      physical_activity,
      family_history,
      diet: normalizedDiet
    });
    
    res.status(200).json(result);
  } catch (error) {
    logger.error('Error in risk prediction:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * Controller to serve the trained global model architecture, weights, biases,
 * feature selection list, and StandardScaler parameters.
 */
const getModelWeights = async (req, res) => {
  try {
    const pkg = getGlobalModelPackage();
    res.status(200).json(pkg);
  } catch (error) {
    logger.error('Error in getModelWeights:', error);
    res.status(500).json({ error: 'Failed to retrieve global model weights' });
  }
};

module.exports = {
  singlePrediction,
  bulkPrediction,
  riskPrediction,
  getModelWeights
};
