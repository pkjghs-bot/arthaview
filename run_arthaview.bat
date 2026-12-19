@echo off
cd /d "E:\COMPANY-SELF\Python Project\Share 1"
call .venv\Scripts\activate.bat
start http://127.0.0.1:8000
uvicorn main:app --host 127.0.0.1 --port 8000 --reload
