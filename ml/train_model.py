"""
CareLens AI - Triage Model Training Script
Trains a RandomForestClassifier on synthetic medical triage data.
Features: age, heart_rate, systolic_blood_pressure, body_temperature, pain_level, chronic_disease_count
Target: triage_level (1=LOW, 2=MEDIUM, 3=HIGH, 4=CRITICAL)
"""
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import classification_report, accuracy_score
import joblib
import os

np.random.seed(42)

def generate_triage_dataset(n_samples=5000):
    """Generate synthetic medical triage dataset."""
    data = []
    for _ in range(n_samples):
        # Generate patient profiles with realistic distributions
        age = int(np.random.normal(50, 20))
        age = max(1, min(100, age))

        heart_rate = int(np.random.normal(80, 20))
        heart_rate = max(40, min(200, heart_rate))

        systolic_bp = int(np.random.normal(125, 20))
        systolic_bp = max(80, min(220, systolic_bp))

        body_temp = round(np.random.normal(37.0, 0.8), 1)
        body_temp = max(35.0, min(42.0, body_temp))

        pain_level = int(np.random.exponential(3) + 1)
        pain_level = max(1, min(10, pain_level))

        chronic_count = int(np.random.exponential(1.5))
        chronic_count = max(0, min(10, chronic_count))

        # Calculate triage level based on medical rules
        score = 0
        # Age factor
        if age > 65: score += 1.5
        elif age > 50: score += 0.8
        elif age < 5: score += 1.2

        # Heart rate
        if heart_rate > 130: score += 3
        elif heart_rate > 110: score += 2
        elif heart_rate > 100: score += 1
        elif heart_rate < 50: score += 2.5

        # Blood pressure
        if systolic_bp > 180: score += 3
        elif systolic_bp > 160: score += 2
        elif systolic_bp > 140: score += 1
        elif systolic_bp < 90: score += 2

        # Temperature
        if body_temp > 39.5: score += 3
        elif body_temp > 38.5: score += 1.5
        elif body_temp > 38.0: score += 0.8
        elif body_temp < 35.5: score += 2

        # Pain
        score += pain_level * 0.4

        # Chronic conditions
        score += chronic_count * 0.6

        # Interaction effects
        if heart_rate > 120 and pain_level > 7: score += 2
        if body_temp > 39 and chronic_count > 2: score += 2
        if age > 70 and systolic_bp > 160: score += 1.5

        # Add noise
        score += np.random.normal(0, 1)

        # Classify
        if score >= 10: triage = 4  # CRITICAL
        elif score >= 7: triage = 3  # HIGH
        elif score >= 4: triage = 2  # MEDIUM
        else: triage = 1  # LOW

        data.append({
            'age': age,
            'heart_rate': heart_rate,
            'systolic_blood_pressure': systolic_bp,
            'body_temperature': body_temp,
            'pain_level': pain_level,
            'chronic_disease_count': chronic_count,
            'triage_level': triage
        })

    return pd.DataFrame(data)


def train_model():
    print("📊 Generating synthetic triage dataset...")
    df = generate_triage_dataset(5000)

    # Save dataset
    os.makedirs('data', exist_ok=True)
    df.to_csv('data/triage_dataset.csv', index=False)
    print(f"   Dataset saved: {len(df)} samples")
    print(f"   Distribution:\n{df['triage_level'].value_counts().sort_index()}")

    # Prepare features and target
    feature_cols = ['age', 'heart_rate', 'systolic_blood_pressure', 'body_temperature', 'pain_level', 'chronic_disease_count']
    X = df[feature_cols]
    y = df['triage_level']

    # Split
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

    # Scale
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    # Train RandomForest
    print("\n🤖 Training RandomForestClassifier...")
    model = RandomForestClassifier(
        n_estimators=200,
        max_depth=15,
        min_samples_split=5,
        min_samples_leaf=2,
        random_state=42,
        n_jobs=-1
    )
    model.fit(X_train_scaled, y_train)

    # Evaluate
    y_pred = model.predict(X_test_scaled)
    accuracy = accuracy_score(y_test, y_pred)
    print(f"\n✅ Model Accuracy: {accuracy:.4f}")
    print(f"\n📋 Classification Report:")
    target_names = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']
    print(classification_report(y_test, y_pred, target_names=target_names))

    # Feature importances
    importances = dict(zip(feature_cols, model.feature_importances_))
    print("🔍 Feature Importances:")
    for feat, imp in sorted(importances.items(), key=lambda x: x[1], reverse=True):
        print(f"   {feat}: {imp:.4f}")

    # Save model and scaler
    joblib.dump(model, 'model.pkl')
    joblib.dump(scaler, 'scaler.pkl')
    print("\n💾 Model saved: model.pkl, scaler.pkl")

    return model, scaler


if __name__ == '__main__':
    train_model()
