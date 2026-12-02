const request = require('supertest');
const { app } = require('../app');

describe('Breast Cancer Prediction API', () => {
  // Mock data for testing
  const mockFeatures = {
    worst_radius: 17.99,
    compactness_se: 0.0245,
    mean_concavity: 0.045,
    mean_area: 1001.0,
    mean_compactness: 0.243,
    mean_radius: 12.28,
    worst_concavity: 0.4268,
    radius_se: 0.1236,
    perimeter_se: 0.8661,
    worst_texture: 25.38,
    worst_concave_points: 0.2012,
    mean_perimeter: 90.57,
    area_se: 2019.0,
    worst_compactness: 0.4268,
    worst_perimeter: 188.5,
    mean_concave_points: 0.1374,
    worst_area: 549.1
  };

  describe('GET /api/health', () => {
    it('should return health status', async () => {
      const response = await request(app)
        .get('/api/health')
        .expect(200);
      
      expect(response.body).toEqual({ status: 'ok' });
    });
  });

  describe('POST /api/predict', () => {
    it('should make a single prediction', async () => {
      const response = await request(app)
        .post('/api/predict')
        .send({ features: mockFeatures })
        .expect(200);
      
      expect(response.body).toHaveProperty('prediction');
      expect(response.body).toHaveProperty('label');
      expect(response.body).toHaveProperty('probability');
      expect(typeof response.body.prediction).toBe('number');
      expect(typeof response.body.label).toBe('string');
      expect(typeof response.body.probability).toBe('number');
      expect(response.body.probability).toBeGreaterThanOrEqual(0);
      expect(response.body.probability).toBeLessThanOrEqual(1);
    });

    it('should return 400 for invalid features', async () => {
      const response = await request(app)
        .post('/api/predict')
        .send({ features: { invalid_feature: 123 } })
        .expect(400);
      
      expect(response.body).toHaveProperty('error');
    });
  });

  describe('POST /api/risk-predict', () => {
    it('should calculate lifestyle risk', async () => {
      const riskFactors = {
        age: 45,
        bmi: 27.5,
        smoking: true,
        alcohol: 'moderate',
        physical_activity: 'low',
        family_history: true,
        diet: 'high_fat'
      };

      const response = await request(app)
        .post('/api/risk-predict')
        .send(riskFactors)
        .expect(200);
      
      expect(response.body).toHaveProperty('risk_probability');
      expect(response.body).toHaveProperty('risk_level');
      expect(typeof response.body.risk_probability).toBe('number');
      expect(typeof response.body.risk_level).toBe('string');
    });
  });
});