"""
Flask ML Service for Accident Severity Detection
Uses PyTorch ResNet-50 model
Based on: https://github.com/VineetC137/Road-Accident-Severity-Detection-Model
"""
from flask import Flask, request, jsonify
from flask_cors import CORS
import base64
import os
import torch

from model_utils import load_model, predict_image, get_transforms

app = Flask(__name__)
CORS(app)  # Enable CORS for Node.js backend

# Initialize PyTorch model
DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
CHECKPOINT_PATH = os.path.join(os.path.dirname(__file__), "checkpoints", "best_model.pth")

print(f"[INFO] Using device: {DEVICE}")
print(f"[INFO] Loading model from: {CHECKPOINT_PATH}")

# Load model (will use pretrained ResNet-50 if checkpoint not found)
MODEL = load_model(CHECKPOINT_PATH, DEVICE)
TRANSFORM = get_transforms()

print("[INFO] Model loaded successfully!")

# Confidence thresholds
CONFIDENCE_THRESHOLD = 0.4  # Minimum confidence to trust prediction
HIGH_CONFIDENCE_THRESHOLD = 0.7  # High confidence threshold

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'service': 'ml-severity-detection',
        'model': 'ResNet-50-PyTorch',
        'device': str(DEVICE)
    })

@app.route('/analyze', methods=['POST'])
def analyze_severity():
    """
    Analyze accident severity from image using PyTorch model
    Expects: { "image": "base64_string" } or multipart file
    Returns: { "severity": "low|medium|high", "confidence": 0.95, "details": {...} }
    """
    try:
        # Get image from request
        image_data = None
        
        # Check if base64 image in JSON
        if request.is_json:
            data = request.get_json()
            base64_image = data.get('image', '')
            
            # Remove data URL prefix if present
            if base64_image.startswith('data:image'):
                base64_image = base64_image.split(',')[1]
            
            # Decode base64
            image_bytes = base64.b64decode(base64_image)
            image_data = image_bytes
            
        # Check if file upload
        elif 'file' in request.files:
            file = request.files['file']
            image_data = file.read()
        
        else:
            return jsonify({
                'error': 'No image provided',
                'message': 'Send base64 image in JSON or file upload'
            }), 400
        
        # Run PyTorch model prediction
        result = predict_image(image_data, MODEL, TRANSFORM, DEVICE)
        
        # Apply confidence threshold
        confidence = result['confidence']
        severity = result['severity']
        
        if confidence < CONFIDENCE_THRESHOLD:
            return jsonify({
                'severity': 'low',
                'confidence': confidence,
                'details': {
                    'detected_class': result['details']['detected_class'],
                    'message': f'Low confidence detection ({confidence:.2%}). Treating as low severity.',
                    'original_detection': result['details']['detected_class'],
                    'original_confidence': confidence,
                    'probabilities': result['details']['probabilities']
                },
                'model_version': result['model_version']
            })
        
        # Adjust severity based on confidence
        if severity == 'medium' and confidence < HIGH_CONFIDENCE_THRESHOLD:
            result['severity'] = 'low'
            result['details']['message'] = f"Moderate damage detected but confidence is {confidence:.2%}. Marked as low severity."
        elif severity == 'high' and confidence < (CONFIDENCE_THRESHOLD + 0.15):
            result['severity'] = 'medium'
            result['details']['message'] = f"Severe damage detected but confidence is {confidence:.2%}. Marked as medium severity."
        
        return jsonify(result)
    
    except Exception as e:
        return jsonify({
            'error': 'Analysis failed',
            'message': str(e),
            'severity': 'unknown',
            'confidence': 0.0
        }), 500

@app.route('/batch-analyze', methods=['POST'])
def batch_analyze():
    """
    Analyze multiple images using PyTorch model
    Expects: { "images": ["base64_1", "base64_2", ...] }
    """
    try:
        data = request.get_json()
        images = data.get('images', [])
        
        if not images:
            return jsonify({'error': 'No images provided'}), 400
        
        results = []
        for idx, base64_image in enumerate(images):
            try:
                # Process each image
                if base64_image.startswith('data:image'):
                    base64_image = base64_image.split(',')[1]
                
                image_bytes = base64.b64decode(base64_image)
                
                # Run prediction
                result = predict_image(image_bytes, MODEL, TRANSFORM, DEVICE)
                
                # Apply confidence threshold
                confidence = result['confidence']
                if confidence < CONFIDENCE_THRESHOLD:
                    severity_level = 'low'
                else:
                    severity_level = result['severity']
                
                results.append({
                    'index': idx,
                    'severity': severity_level,
                    'confidence': confidence,
                    'detected_class': result['details']['detected_class']
                })
                
            except Exception as e:
                results.append({
                    'index': idx,
                    'error': str(e),
                    'severity': 'unknown'
                })
        
        return jsonify({'results': results})
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    port = int(os.environ.get('ML_SERVICE_PORT', 5001))
    app.run(host='0.0.0.0', port=port, debug=True)
