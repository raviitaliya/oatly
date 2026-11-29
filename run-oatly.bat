@echo off
setlocal
pushd "%~dp0"
set "EXIT_CODE=0"

if not "%~1"=="" if /I not "%~1"=="start" if /I not "%~1"=="rebuild" if /I not "%~1"=="status" if /I not "%~1"=="stop" goto usage

where docker >nul 2>nul
if errorlevel 1 (
  echo Docker was not found. Install Docker Desktop and make sure docker is on PATH.
  set "EXIT_CODE=1"
  goto done
)

docker info --format "{{.ServerVersion}}" >nul 2>nul
if errorlevel 1 (
  echo Docker Engine is unavailable. Start Docker Desktop, then try again.
  set "EXIT_CODE=1"
  goto done
)

if /I "%~1"=="status" goto status
if /I "%~1"=="stop" goto stop

if not exist ".env" (
  if not exist ".env.example" (
    echo Missing .env.example; cannot prepare local configuration.
    set "EXIT_CODE=1"
    goto done
  )
  copy /y ".env.example" ".env" >nul
  if errorlevel 1 (
    echo Could not create the ignored .env file.
    set "EXIT_CODE=1"
    goto done
  )
)

powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; $p='.env'; $lines=@(Get-Content -LiteralPath $p); $idx=-1; for($i=0; $i -lt $lines.Count; $i++){ if($lines[$i] -match '^JWT_SECRET=(.*)$'){ $idx=$i; if(-not [string]::IsNullOrWhiteSpace($Matches[1])){ break } } }; $hasSecret=$false; if($idx -ge 0 -and $lines[$idx] -match '^JWT_SECRET=(.+)$'){ $hasSecret=-not [string]::IsNullOrWhiteSpace($Matches[1]) -and $Matches[1] -ne 'replace_with_a_long_random_secret' }; if(-not $hasSecret){ $bytes=New-Object byte[] 48; $rng=[Security.Cryptography.RandomNumberGenerator]::Create(); try{ $rng.GetBytes($bytes) } finally{ $rng.Dispose() }; $secret=[Convert]::ToBase64String($bytes).TrimEnd('=').Replace('+','-').Replace('/','_'); if($idx -ge 0){ $lines[$idx]='JWT_SECRET='+$secret } else { $lines+='JWT_SECRET='+$secret }; Set-Content -LiteralPath $p -Value $lines -Encoding ASCII; Write-Output 'Created a local JWT secret in the ignored .env file.' }"
if errorlevel 1 (
  echo Could not prepare the local environment.
  set "EXIT_CODE=1"
  goto done
)

docker compose config --quiet
if errorlevel 1 (
  echo Compose configuration is invalid. Check the ignored .env file.
  set "EXIT_CODE=1"
  goto done
)

if /I "%~1"=="rebuild" (
  echo Clean rebuilding Oatly images from the saved source files...
  docker compose build --no-cache backend frontend admin
) else (
  echo Building Oatly images and applying saved source changes...
  docker compose build backend frontend admin
)
if errorlevel 1 (
  echo Oatly image build failed. Check the Docker output above.
  set "EXIT_CODE=1"
  goto done
)

echo Starting Oatly...
docker compose up -d
if errorlevel 1 (
  echo Oatly did not start successfully. Check the Docker output above.
  set "EXIT_CODE=1"
  goto done
)

docker compose ps
if errorlevel 1 (
  echo Oatly started, but Compose status could not be read.
  set "EXIT_CODE=1"
  goto done
)

echo.
echo Storefront: http://localhost:5173
echo Admin:      http://localhost:5174
echo API health: http://localhost:8000/health
start "" "http://localhost:5173"
start "" "http://localhost:5174"
goto done

:status
docker compose ps
if errorlevel 1 set "EXIT_CODE=1"
goto done

:stop
docker compose down
if errorlevel 1 (
  set "EXIT_CODE=1"
) else (
  echo Oatly is stopped. MongoDB data was preserved.
)
goto done

:usage
echo Usage: run-oatly.bat [start^|rebuild^|status^|stop]
set "EXIT_CODE=2"

:done
popd
if not "%EXIT_CODE%"=="0" pause
exit /b %EXIT_CODE%
