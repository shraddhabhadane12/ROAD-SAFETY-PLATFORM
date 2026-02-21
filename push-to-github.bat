@echo off
echo ========================================
echo   ResQ - Push to GitHub
echo ========================================
echo.

echo Checking git status...
git status
echo.

echo ========================================
echo IMPORTANT: Review the changes above!
echo ========================================
echo.
echo Make sure:
echo  - No .env files are listed
echo  - No sensitive data is included
echo  - All changes look correct
echo.

set /p continue="Do you want to continue? (y/n): "
if /i not "%continue%"=="y" (
    echo Aborted.
    exit /b
)

echo.
echo Adding all changes...
git add .

echo.
echo Committing changes...
git commit -m "Clean up project for GitHub release - Remove unnecessary files, add setup guides, update .gitignore"

echo.
echo ========================================
echo Ready to push to GitHub!
echo ========================================
echo.
echo Before pushing, make sure you have:
echo  1. Created a GitHub repository
echo  2. Added the remote: git remote add origin YOUR_REPO_URL
echo.

set /p push="Push to GitHub now? (y/n): "
if /i not "%push%"=="y" (
    echo.
    echo Changes committed but not pushed.
    echo Run 'git push origin main' when ready.
    exit /b
)

echo.
echo Pushing to GitHub...
git push origin main

echo.
echo ========================================
echo Done! Check your GitHub repository.
echo ========================================
pause
