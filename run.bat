@echo off
echo Starting NSE Pro Charting Terminal...
cd /d "%~dp0"
call .venv\Scripts\activate.bat
streamlit run app.py
pause
