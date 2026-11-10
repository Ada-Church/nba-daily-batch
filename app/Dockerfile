FROM python:3.12-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY fetch_games.py .

ENV OUTPUT_DIR=/data
ENTRYPOINT ["python", "fetch_games.py"]