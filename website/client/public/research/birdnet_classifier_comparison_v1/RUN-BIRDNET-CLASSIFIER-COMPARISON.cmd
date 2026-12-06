@echo off
cd /d "%~dp0"
"C:\Users\Samanwita\Downloads\from-soundscapes-to-biodiversity\venv\Scripts\python.exe" birdnet_classifier_comparison.py
if errorlevel 1 exit /b 1
type birdnet_classifier_comparison_v1\RESULTS.txt
