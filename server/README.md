# Breast Cancer Prediction API

A production-ready Node.js backend API for breast cancer prediction using machine learning models.

## Features

- Single prediction endpoint for individual patient data
- Bulk prediction from CSV/Excel files
- Lifestyle risk assessment
- Health check endpoint
- Comprehensive error handling
- Logging and monitoring
- File upload support for bulk predictions

## Tech Stack

- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **ML Inference**: ONNX Runtime
- **File Uploads**: Multer
- **Data Parsing**: csv-parser, xlsx
- **Validation**: Joi
- **Logging**: Winston
- **Environment Config**: dotenv

## Prerequisites

- Node.js 18+ installed
- ONNX model file (`model.onnx`)
- Scaler parameters file (`scaler.json`)

## Installation

1. Install dependencies:

```bash
npm install
```

2. Create `.env` file based on `.env.example`:

```bash
cp .env.example .env
```

3. Update the paths to your model and scaler files in `.env`

## File Structure

```
server/
├── routes/
│   └── predictionRoutes.js
├── controllers/
│   └── predictionController.js
├── services/
│   ├── predictionService.js
│   └── mlService.js
├── ml/
│   ├── model.onnx (your ONNX model)
│   └── scaler.json (standard scaler parameters)
├── utils/
│   └── fileUpload.js
├── uploads/ (auto-created for file uploads)
├── app.js
├── server.js
├── package.json
└── README.md
```

## API Endpoints

### Health Check

```
GET /api/health
```

Response:

```json
{
  "status": "ok"
}
```

### Single Prediction

```
POST /api/predict
```

Request:

```json
{
  "features": {
    "worst_radius": 17.99,
    "compactness_se": 0.0245,
    "mean_concavity": 0.045,
    "mean_area": 1001.0,
    "mean_compactness": 0.243,
    "mean_radius": 12.28,
    "worst_concavity": 0.4268,
    "radius_se": 0.1236,
    "perimeter_se": 0.8661,
    "worst_texture": 25.38,
    "worst_concave_points": 0.2012,
    "mean_perimeter": 90.57,
    "area_se": 2019.0,
    "worst_compactness": 0.4268,
    "worst_perimeter": 188.5,
    "mean_concave_points": 0.1374,
    "worst_area": 549.1
  }
}
```

Response:

```json
{
  "prediction": 1,
  "label": "Malignant",
  "probability": 0.94
}
```

### Bulk Prediction

```
POST /api/bulk-predict
```

Upload a CSV or Excel file containing the 17 features per row.
Response:

```json
{
  "results": [
    {
      "row": 1,
      "prediction": 0,
      "label": "Benign",
      "probability": 0.11
    }
  ]
}
```

### Lifestyle Risk Prediction

```
POST /api/risk-predict
```

Request:

```json
{
  "age": 45,
  "bmi": 27.5,
  "smoking": true,
  "alcohol": "moderate",
  "physical_activity": "low",
  "family_history": true,
  "diet": "high_fat"
}
```

Response:

```json
{
  "risk_probability": 0.68,
  "risk_level": "High"
}
```

## Feature Order (Important)

The model expects features in this exact order:

1. worst_radius
2. compactness_se
3. mean_concavity
4. mean_area
5. mean_compactness
6. mean_radius
7. worst_concavity
8. radius_se
9. perimeter_se
10. worst_texture
11. worst_concave_points
12. mean_perimeter
13. area_se
14. worst_compactness
15. worst_perimeter
16. mean_concave_points
17. worst_area

## Class Encoding

- 0 → No Breast Cancer (Benign)
- 1 → Has Breast Cancer (Malignant)

## Running the Application

Development:

```bash
npm run dev
```

Production:

```bash
npm start
```

The server will run on `http://localhost:3000` by default.

## Model and Scaler Format

The scaler.json file should contain:

```json
{
  "mean": [
    /* array of 17 mean values */
  ],
  "scale": [
    /* array of 17 scale values */
  ]
}
```

## Security Considerations

- Input validation for all endpoints
- File upload restrictions (size and type)
- Rate limiting should be added in production
- Authentication/authorization should be implemented as needed

## Error Handling

The API provides appropriate HTTP status codes:

- 200: Success
- 400: Bad Request (validation errors)
- 404: Route not found
- 500: Internal server error

## Testing

Run tests with:

```bash
npm test
```

## Deployment

For production deployment:

1. Set NODE_ENV=production in your environment
2. Ensure your model files are properly deployed
3. Configure reverse proxy if needed (nginx, Apache)
4. Set up process manager (PM2, systemd)
5. Configure logging aggregation
