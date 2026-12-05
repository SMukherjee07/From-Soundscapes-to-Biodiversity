@echo off
setlocal
set "REPO=C:\Users\Samanwita\Downloads\from-soundscapes-to-biodiversity"
set "OUTPUT=%~dp0"
set "HEADPY=%OUTPUT%..\work\ast_env\Scripts\python.exe"
set "ENCODERPY=%REPO%\.venv-birdnet\Scripts\python.exe"
set "PY=%REPO%\venv\Scripts\python.exe"
"%PY%" "%OUTPUT%birdnet_refinement.py" prepare
if errorlevel 1 exit /b 1
"%ENCODERPY%" "%OUTPUT%birdnet_refinement.py" extract --workers 2
if errorlevel 1 exit /b 1
"%HEADPY%" "%OUTPUT%birdnet_refinement.py" sparse
if errorlevel 1 exit /b 1
"%HEADPY%" "%OUTPUT%birdnet_refinement.py" dense
if errorlevel 1 exit /b 1
"%HEADPY%" "%OUTPUT%birdnet_refinement.py" finalize
if errorlevel 1 exit /b 1
"%PY%" "%OUTPUT%report_birdnet_refinement.py"
exit /b %errorlevel%
