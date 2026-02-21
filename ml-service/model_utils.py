"""
model_utils.py - PyTorch model utilities for accident severity detection
Based on: https://github.com/VineetC137/Road-Accident-Severity-Detection-Model
"""

import torch
import torch.nn as nn
import torch.nn.functional as F
from torchvision import models, transforms
from PIL import Image
import io
import pickle
import os


# Model configuration
IMAGE_SIZE = 224
IMAGENET_MEAN = [0.485, 0.456, 0.406]
IMAGENET_STD = [0.229, 0.224, 0.225]

# Class names mapping
CLASS_NAMES = ["01-minor", "02-moderate", "03-severe"]
NUM_CLASSES = len(CLASS_NAMES)

# Severity mapping for API response
SEVERITY_MAP = {
    "01-minor": "low",
    "02-moderate": "medium",
    "03-severe": "high"
}


def build_model(num_classes: int = 3, pretrained: bool = True) -> nn.Module:
    """
    Build ResNet-50 model for accident severity classification.
    
    Args:
        num_classes: Number of output classes (default 3)
        pretrained: Whether to load ImageNet pre-trained weights
    
    Returns:
        Modified ResNet-50 model
    """
    weights = models.ResNet50_Weights.IMAGENET1K_V2 if pretrained else None
    model = models.resnet50(weights=weights)

    # Freeze early layers
    for param in model.parameters():
        param.requires_grad = False

    # Unfreeze layer3 + layer4 for fine-tuning
    for param in model.layer3.parameters():
        param.requires_grad = True
    for param in model.layer4.parameters():
        param.requires_grad = True

    # Replace classifier head
    in_features = model.fc.in_features  # 2048
    model.fc = nn.Sequential(
        nn.Dropout(p=0.5),
        nn.Linear(in_features, num_classes),
    )

    return model


def get_transforms() -> transforms.Compose:
    """Get image preprocessing transforms for inference."""
    return transforms.Compose([
        transforms.Resize((IMAGE_SIZE, IMAGE_SIZE)),
        transforms.CenterCrop(IMAGE_SIZE),
        transforms.ToTensor(),
        transforms.Normalize(IMAGENET_MEAN, IMAGENET_STD),
    ])


def load_model(checkpoint_path: str, device: torch.device):
    """
    Load trained model from checkpoint (.pth or .pkl).
    
    Args:
        checkpoint_path: Path to model checkpoint file (supports .pth and .pkl)
        device: torch device (cpu or cuda)
    
    Returns:
        Loaded model in eval mode
    """
    try:
        # Check for .pkl file first, then .pth
        pkl_path = checkpoint_path.replace('.pth', '.pkl')
        
        if os.path.exists(pkl_path):
            print(f"Loading model from pickle: {pkl_path}")
            with open(pkl_path, 'rb') as f:
                ckpt = pickle.load(f)
        elif os.path.exists(checkpoint_path):
            print(f"Loading model from PyTorch: {checkpoint_path}")
            ckpt = torch.load(checkpoint_path, map_location=device, weights_only=False)
        else:
            raise FileNotFoundError(f"No checkpoint found at {checkpoint_path} or {pkl_path}")
        
        # Build model
        model = build_model(num_classes=NUM_CLASSES, pretrained=False).to(device)
        
        # Load weights
        model.load_state_dict(ckpt["model_state_dict"])
        model.eval()
        
        # Print model info
        if 'note' in ckpt:
            print(f"Model info: {ckpt['note']}")
        
        return model
    except Exception as e:
        print(f"Error loading model: {e}")
        # Return pretrained model as fallback
        print("Using pretrained ResNet-50 as fallback...")
        model = build_model(num_classes=NUM_CLASSES, pretrained=True).to(device)
        model.eval()
        return model


def predict_image(image_bytes: bytes, model, transform, device) -> dict:
    """
    Predict accident severity from image bytes.
    
    Args:
        image_bytes: Raw image bytes
        model: PyTorch model
        transform: Image transforms
        device: torch device
    
    Returns:
        Dictionary with prediction results
    """
    try:
        # Load and preprocess image
        img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
        tensor = transform(img).unsqueeze(0).to(device)

        # Run inference
        with torch.no_grad():
            logits = model(tensor)
            probs = F.softmax(logits, dim=1).squeeze().cpu()

        # Get prediction
        pred_idx = probs.argmax().item()
        predicted_class = CLASS_NAMES[pred_idx]
        confidence = probs[pred_idx].item()
        
        # Map to severity level
        severity_level = SEVERITY_MAP.get(predicted_class, "low")
        
        # Build result
        result = {
            "severity": severity_level,
            "confidence": confidence,
            "details": {
                "detected_class": predicted_class,
                "message": f"{predicted_class} detected with {confidence:.2%} confidence",
                "probabilities": {
                    cls: probs[i].item() for i, cls in enumerate(CLASS_NAMES)
                }
            },
            "model_version": "ResNet-50-PyTorch"
        }
        
        return result
        
    except Exception as e:
        raise Exception(f"Prediction failed: {str(e)}")
