FROM python:3.11-slim

WORKDIR /app

# Installation des dépendances
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copie du code
COPY . .

# Exposition du port
EXPOSE 8002

# Lancement du serveur
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8002"]
