const express = require('express');
const { 
  singlePrediction, 
  bulkPrediction, 
  riskPrediction,
  getModelWeights
} = require('../controllers/predictionController');
const { upload } = require('../utils/fileUpload');

const router = express.Router();

// Trained global federated learning model weights & architecture
router.get('/model/weights', getModelWeights);
router.get('/global-model', getModelWeights);

// Single prediction endpoint
router.post('/predict', singlePrediction);

// Bulk prediction endpoint with file upload
router.post('/bulk-predict', upload.single('file'), bulkPrediction);

// Lifestyle/habit risk prediction
router.post('/risk-predict', riskPrediction);

module.exports = router;
