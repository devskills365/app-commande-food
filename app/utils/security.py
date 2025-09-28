# app/utils/security.py

import bcrypt

# Fonction pour hacher le mot de passe
def hash_password(password: str) -> str:
    # bcrypt nécessite que les chaînes soient encodées en bytes
    password_bytes = password.encode('utf-8')
    # Génère un 'salt' (sel) et hache le mot de passe en une seule étape
    hashed_password = bcrypt.hashpw(password_bytes, bcrypt.gensalt())
    # Décode en chaîne de caractères pour le stockage en BDD
    return hashed_password.decode('utf-8')

# Fonction pour vérifier le mot de passe
def check_password(password: str, hashed_password: str) -> bool:
    # Encore une fois, besoin d'encoder en bytes
    password_bytes = password.encode('utf-8')
    hashed_bytes = hashed_password.encode('utf-8')
    # Compare le mot de passe fourni avec le hash stocké
    return bcrypt.checkpw(password_bytes, hashed_bytes)