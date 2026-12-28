# NK Voice Station — Local Tamil TTS (Beta)

This adds an optional local Tamil speech engine using **Indic Tiny TTS Tamil** by Sulabh Katiyar. The model has male and female Tamil voices, is about 22.5M parameters, supports CPU inference, and publishes ONNX and PyTorch model formats. The model card reports a model download of roughly 90 MB per format. It is licensed CC BY 4.0; attribution is included here and must be retained.

Model: https://huggingface.co/sulabhkatiyar/indic-tiny-tts-tamil

## Requirements

- Windows 10/11
- Python 3.10+ (Python launcher `py`)
- Internet for the first setup/model download
- Around 1 GB free disk space recommended for Python packages, model files and cache
- The engine runs on the user's computer after setup; no paid API key is used.

## Setup

1. Download/clone this NK Voice Station repository to your Windows computer.
2. Double-click `setup-local-tts.bat`. It creates a Python virtual environment, downloads the model and installs its runtime.
3. Double-click `run-local-tts.bat`. Keep the terminal window open. Wait until the service starts at `http://127.0.0.1:8765`.
4. Open the NK Voice Station website, type Tamil-script text in the main script box, choose Male or Female in the Local Tamil Engine panel and click **Generate Tamil audio**.
5. Play the WAV in the page or use Download WAV.

## How it works

The static GitHub Pages website sends the text to a small service on `127.0.0.1` on the same computer. The local Python service runs the open model on CPU and returns a WAV file. The model is not downloaded to GitHub Pages and is not hosted by NK Voice Station.

## Troubleshooting

- If the browser says it cannot reach the local engine, make sure `run-local-tts.bat` is still running.
- If Python is missing, install Python 3.10+ and enable the Python launcher, then rerun setup.
- If the model download fails, rerun `setup-local-tts.bat` while connected to the internet.
- The first generation may take longer while the model loads.
- This beta currently accepts Tamil-script text only. Accent selection, emotion controls, and browser-only generation are not part of this model integration.

## Attribution and licence

Indic Tiny TTS Tamil by Sulabh Katiyar: https://huggingface.co/sulabhkatiyar/indic-tiny-tts-tamil  
Model card licence: Creative Commons Attribution 4.0 International (CC BY 4.0).  
The model uses/credits AI4Bharat Rasa data (CC BY 4.0), Matcha-TTS (MIT) and Vocos (MIT), as documented by the upstream model card. Retain upstream attribution and licence notices when redistributing the model or derivatives.
