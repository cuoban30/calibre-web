# Calibre-Web, built from this repository.
#   /config  settings database (app.db), logs, thumbnail cache
#   /books   Calibre library (the folder containing metadata.db)
FROM python:3.12-slim-bookworm

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    HOME=/tmp \
    CALIBRE_DBPATH=/config \
    CACHE_DIRECTORY=/config/cache

# libmagic: file type detection of uploads, imagemagick: cover thumbnails
RUN apt-get update \
    && apt-get install -y --no-install-recommends libmagic1 imagemagick tzdata \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY requirements.txt ./
RUN pip install -r requirements.txt

COPY cps.py ./
COPY cps ./cps

RUN mkdir -p /config /books && chmod 777 /config /books

VOLUME ["/config", "/books"]
EXPOSE 8083

HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
    CMD ["python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8083/login', timeout=4)"]

CMD ["python", "cps.py", "-p", "/config/app.db", "-g", "/config/gdrive.db"]
