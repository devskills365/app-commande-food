import jwt
from functools import wraps
from flask import request, jsonify, current_app
from app.models import Utilisateur

def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
        
        # 1. Tenter de récupérer le jeton de l'en-tête 'Authorization'
        if 'Authorization' in request.headers:
            auth_header = request.headers['Authorization']
            try:
                # ✅ Cherche le format standard 'Bearer <token>' et extrait le jeton
                token = auth_header.split(" ")[1]
            except IndexError:
                # Si l'en-tête existe mais n'est pas au bon format (ex: 'Bearer ' manque)
                print("❌ [AUTH] Erreur de format d'en-tête (doit être 'Bearer <token>')")
                return jsonify({'message': 'Format de jeton invalide (Bearer manquant)'}), 401

        if not token:
            print("❌ [AUTH] Jeton manquant")
            return jsonify({'message': 'Jeton d’authentification manquant'}), 401

        try:
            # 🛡️ Décodage du JWT avec la clé secrète
            payload = jwt.decode(token, current_app.config['SECRET_KEY'], algorithms=["HS256"])
            user_id = payload['user_id']
            current_user = Utilisateur.query.get(user_id)

            if not current_user:
                print("❌ [AUTH] Utilisateur introuvable pour ID:", user_id)
                return jsonify({'message': 'Utilisateur associé au jeton introuvable'}), 401

        except jwt.ExpiredSignatureError:
            print("❌ [AUTH] Jeton expiré")
            return jsonify({'message': 'Jeton expiré. Veuillez vous reconnecter.'}), 401
        except jwt.InvalidTokenError:
            print("❌ [AUTH] Jeton non valide")
            return jsonify({'message': 'Jeton non valide'}), 401
        except Exception as e:
            print(f"❌ [AUTH] Erreur inattendue: {str(e)}")
            return jsonify({'message': 'Erreur interne lors de la validation du jeton'}), 500

        # Si tout est OK
        return f(current_user, *args, **kwargs)

    return decorated

# The admin_required function remains correct
def admin_required(f):
    @wraps(f)
    @token_required
    def decorated(current_user, *args, **kwargs):
        if not current_user.est_admin:
            return jsonify({'message': 'Accès refusé. Réservé aux administrateurs.'}), 403
        
        return f(current_user, *args, **kwargs)
    return decorated