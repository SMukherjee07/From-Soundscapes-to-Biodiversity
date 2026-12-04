@echo off
setlocal
set "REPO=C:\Users\Samanwita\Downloads\from-soundscapes-to-biodiversity"
set "HERE=%~dp0"
if "%~1"=="birdnet" (
  "%REPO%\.venv-birdnet\Scripts\python.exe" "%HERE%birdnet_transfer.py" extract --root "%REPO%" --data "%HERE%regional_expansion_v2\expanded_species_105_features.csv" --baseline "%HERE%part5_species_v2" --out "%HERE%birdnet_transfer_v1"
  if errorlevel 1 exit /b 1
  "%REPO%\venv\Scripts\python.exe" "%HERE%birdnet_transfer.py" validate --root "%REPO%" --data "%HERE%regional_expansion_v2\expanded_species_105_features.csv" --baseline "%HERE%part5_species_v2" --out "%HERE%birdnet_transfer_v1"
) else if "%~1"=="ast" (
  "%HERE%..\work\ast_env\Scripts\python.exe" "%HERE%ast_improvement.py" extract --root "%REPO%" --data "%HERE%regional_expansion_v2\expanded_species_105_features.csv" --baseline "%HERE%part5_species_v2" --out "%HERE%ast_improvement_int8_v1" --threads 4 --quantize
  if errorlevel 1 exit /b 1
  "%HERE%..\work\ast_env\Scripts\python.exe" "%HERE%ast_improvement.py" validate --root "%REPO%" --data "%HERE%regional_expansion_v2\expanded_species_105_features.csv" --baseline "%HERE%part5_species_v2" --out "%HERE%ast_improvement_int8_v1" --quantize
) else (
  echo Usage: RUN-IMPROVEMENTS.cmd ast^|birdnet
  exit /b 1
)
exit /b %errorlevel%
