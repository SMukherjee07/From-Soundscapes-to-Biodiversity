@echo off
setlocal
set "REPO=C:\Users\Samanwita\Downloads\from-soundscapes-to-biodiversity"
set "PYTHON=%REPO%\venv\Scripts\python.exe"
set "HERE=%~dp0"
set "PACKAGES=%HERE%..\work\python_packages"
set "TARGET=%~1"
set "PHASE=%~2"
if "%TARGET%"=="" set "TARGET=species"
if "%PHASE%"=="" set "PHASE=tune"
if "%TARGET%"=="species" (
  set "DATA=%HERE%regional_expansion_v2\expanded_species_105_features.csv"
  set "RESULT=%HERE%part5_species_v2"
) else if "%TARGET%"=="regional" (
  set "DATA=%HERE%regional_expansion_v2\expanded_features.csv"
  set "RESULT=%HERE%part5_regional_v1"
) else (
  echo Usage: RUN-PART5.cmd species^|regional prepare^|tune^|evaluate
  exit /b 1
)
"%PYTHON%" "%HERE%part5_models.py" %PHASE% --root "%REPO%" --data "%DATA%" --out "%RESULT%" --target %TARGET% --package-dir "%PACKAGES%"
exit /b %errorlevel%
