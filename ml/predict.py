"""
CareLens AI - Prediction Flask Microservice
Loads trained model and serves predictions via REST API.
"""
from flask import Flask, request, jsonify
from flask_cors import CORS
import joblib
import numpy as np
import os

app = Flask(__name__)
CORS(app)

# Load model and scaler
MODEL_PATH = os.path.join(os.path.dirname(__file__), 'model.pkl')
SCALER_PATH = os.path.join(os.path.dirname(__file__), 'scaler.pkl')

model = None
scaler = None

try:
    model = joblib.load(MODEL_PATH)
    scaler = joblib.load(SCALER_PATH)
    print("✅ Model loaded successfully")
except FileNotFoundError:
    print("⚠️  Model not found. Run train_model.py first.")

TRIAGE_LABELS = {1: 'LOW', 2: 'MEDIUM', 3: 'HIGH', 4: 'CRITICAL'}

@app.route('/predict', methods=['POST'])
def predict():
    try:
        data = request.json
        features = np.array([[
            data['age'],
            data['heart_rate'],
            data['systolic_blood_pressure'],
            data['body_temperature'],
            data['pain_level'],
            data['chronic_disease_count']
        ]])

        if model is None or scaler is None:
            return jsonify({'error': 'Model not loaded'}), 500

        features_scaled = scaler.transform(features)
        prediction = model.predict(features_scaled)[0]
        probabilities = model.predict_proba(features_scaled)[0]

        risk_score = float(max(probabilities) * 100)
        # Weight risk score by severity
        weighted_score = sum(prob * (i + 1) * 25 for i, prob in enumerate(probabilities))
        risk_score = min(100, max(5, weighted_score))

        return jsonify({
            'risk_score': round(risk_score, 1),
            'triage_level': TRIAGE_LABELS[prediction],
            'probabilities': {TRIAGE_LABELS[i+1]: round(float(p), 4) for i, p in enumerate(probabilities)}
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/health', methods=['GET'])
def health():
    return jsonify({
        'status': 'ok',
        'model_loaded': model is not None,
        'service': 'CareLens AI ML Service'
    })


if __name__ == '__main__':
    app.run(port=5000, debug=True)
