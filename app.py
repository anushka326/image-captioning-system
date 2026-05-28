from flask import Flask, render_template, request, jsonify
import os
import cv2
import nbformat
from nbconvert.preprocessors import ExecutePreprocessor
from tts import text_to_speech  # Import TTS function

app = Flask(__name__)

# Define folder for storing images
IMAGE_FOLDER = "static"
if not os.path.exists(IMAGE_FOLDER):
    os.makedirs(IMAGE_FOLDER)

# Function to execute Jupyter Notebook
def run_notebook(notebook_path):
    with open(notebook_path, "r", encoding="utf-8") as f:
        nb = nbformat.read(f, as_version=4)
    ep = ExecutePreprocessor(timeout=600, kernel_name="python3")
    ep.preprocess(nb)
    return nb

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/capture', methods=['GET'])
def capture_image():
    """Capture an image using OpenCV."""
    camera = cv2.VideoCapture(0)
    if not camera.isOpened():
        return jsonify({"error": "Camera not accessible"}), 500

    ret, frame = camera.read()
    camera.release()

    if not ret:
        return jsonify({"error": "Failed to capture image"}), 500

    image_path = os.path.join(IMAGE_FOLDER, "captured.jpg")
    cv2.imwrite(image_path, frame)

    return jsonify({"image_url": f"/static/captured.jpg"})

from model.model import generate_caption

@app.route('/generate_caption', methods=['POST'])
def generate_caption_api():
    image_path = "static/captured.jpg"

    if not os.path.exists(image_path):
        return jsonify({"error": "No image found"}), 400

    caption = generate_caption(image_path)

    return jsonify({"caption": caption})


@app.route('/speak', methods=['POST'])
def speak():
    """Convert caption text to speech."""
    data = request.json
    caption = data.get("caption", "")

    if not caption:
        return jsonify({"error": "No caption provided"}), 400

    text_to_speech(caption)  # Call TTS function
    return jsonify({"message": "Speech generated successfully"})

if __name__ == '__main__':
    app.run(debug=True)
