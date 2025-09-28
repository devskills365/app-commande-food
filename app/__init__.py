# app/__init__.py
import os
from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS
from dotenv import load_dotenv

# Charger les variables d'environnement
load_dotenv()

# Initialisation des extensions
db = SQLAlchemy()
cors = CORS()

def create_app():
    app = Flask(__name__)

    # --- 1. Configuration de l'application ---
    app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY')
    app.config['SQLALCHEMY_DATABASE_URI'] = os.environ.get('DATABASE_URL')
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

    # --- 2. Initialisation des extensions ---
    db.init_app(app)
    cors.init_app(app) # Permet au frontend de faire des requêtes

    # --- 3. Enregistrement des Blueprints (Routes) ---
    # Importation locale pour éviter les dépendances circulaires
    from app.routes.client import client_bp
    from app.routes.admin import admin_bp

    app.register_blueprint(client_bp, url_prefix='/api/v1') # Routes publiques
    app.register_blueprint(admin_bp, url_prefix='/api/v1/admin') # Routes protégées

    # L'application est prête
    return app