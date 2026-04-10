"""Generate the 5000-entry triage dataset as CSV."""
import numpy as np
import os

np.random.seed(42)

def generate():
    n = 5000
    rows = []
    
    for _ in range(n):
        age = max(1, min(100, int(np.random.normal(50, 20))))
        heart_rate = max(40, min(200, int(np.random.normal(80, 20))))
        systolic_bp = max(80, min(220, int(np.random.normal(125, 20))))
        body_temp = max(35.0, min(42.0, round(np.random.normal(37.0, 0.8), 1)))
        pain_level = max(1, min(10, int(np.random.exponential(3) + 1)))
        chronic_count = max(0, min(10, int(np.random.exponential(1.5))))

        score = 0
        if age > 65: score += 1.5
        elif age > 50: score += 0.8
        elif age < 5: score += 1.2

        if heart_rate > 130: score += 3
        elif heart_rate > 110: score += 2
        elif heart_rate > 100: score += 1
        elif heart_rate < 50: score += 2.5

        if systolic_bp > 180: score += 3
        elif systolic_bp > 160: score += 2
        elif systolic_bp > 140: score += 1
        elif systolic_bp < 90: score += 2

        if body_temp > 39.5: score += 3
        elif body_temp > 38.5: score += 1.5
        elif body_temp > 38.0: score += 0.8
        elif body_temp < 35.5: score += 2

        score += pain_level * 0.4
        score += chronic_count * 0.6

        if heart_rate > 120 and pain_level > 7: score += 2
        if body_temp > 39 and chronic_count > 2: score += 2
        if age > 70 and systolic_bp > 160: score += 1.5

        score += np.random.normal(0, 1)

        if score >= 10: triage = 4
        elif score >= 7: triage = 3
        elif score >= 4: triage = 2
        else: triage = 1

        triage_label = {1: 'LOW', 2: 'MEDIUM', 3: 'HIGH', 4: 'CRITICAL'}[triage]

        rows.append(f"{age},{heart_rate},{systolic_bp},{body_temp},{pain_level},{chronic_count},{triage},{triage_label}")

    os.makedirs('data', exist_ok=True)
    with open('data/triage_dataset.csv', 'w') as f:
        f.write("age,heart_rate,systolic_blood_pressure,body_temperature,pain_level,chronic_disease_count,triage_level,triage_label\n")
        f.write("\n".join(rows))
    
    print(f"Generated {n} entries -> data/triage_dataset.csv")

if __name__ == '__main__':
    generate()
