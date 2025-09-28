# app/routes/admin.py

from flask import Blueprint, request, jsonify
from app import db
from app.models import Utilisateur, Commande, DetailCommande, Plat
from app.utils.auth_required import token_required # Assurez-vous d'importer correctement

admin_bp = Blueprint('admin', __name__, url_prefix='/api/v1/admin')

# --- Récupération de toutes les commandes ---
@admin_bp.route('/orders', methods=['GET'])
@token_required
def get_all_orders(current_user):
    print(f"🟡 [DEBUG ADMIN] Tentative d'accès commandes par user_id={current_user.id}")

    # 1. Vérification des droits d'administrateur
    if not current_user.est_admin:
        print(f"❌ [ERROR ADMIN] Accès refusé : user_id={current_user.id} n'est pas admin")
        return jsonify({"message": "Droits d'administrateur requis."}), 403 

    try:
        commandes = Commande.query.order_by(Commande.date_commande.desc()).all()
        orders_data = []

        for cmd in commandes:
            # Récupérer l'utilisateur pour le nom et le téléphone
            client = Utilisateur.query.get(cmd.utilisateur_id)
            
            # Récupérer les détails
            details_data = []
            # Utilisation de la relation 'details' si définie dans votre modèle Commande
            for detail in cmd.details:
                plat = Plat.query.get(detail.plat_id)
                details_data.append({
                    "plat_id": detail.plat_id,
                    "nom_plat": plat.nom if plat else "Plat Inconnu",
                    "quantite": detail.quantite,
                    "prix_unitaire": float(detail.prix_unitaire)
                })

            orders_data.append({
                "commande_id": cmd.id,
                "date_commande": cmd.date_commande.isoformat(),
                "statut": cmd.statut,
                "mode_recuperation": cmd.mode_recuperation,
                "total": float(cmd.total),
                "nom_client": client.nom if client else "Client Inconnu",
                "numero_telephone": client.numero_telephone if client else "N/A",
                "details": details_data
            })
        
        print(f"✅ [DEBUG ADMIN] {len(orders_data)} commandes envoyées à l'Admin.")
        return jsonify(orders_data), 200

    except Exception as e:
        print(f"❌ [ERROR ADMIN] Erreur BDD/traitement : {e}")
        return jsonify({"message": "Erreur interne lors de la récupération des commandes."}), 500


# --- Mise à jour du statut d'une commande ---
@admin_bp.route('/orders/<int:order_id>/status', methods=['PUT'])
@token_required
def update_order_status(current_user, order_id):
    if not current_user.est_admin:
        return jsonify({"message": "Droits d'administrateur requis."}), 403

    data = request.get_json()
    new_status = data.get('statut')
    
    valid_statuses = ['en_attente', 'en_preparation', 'prete', 'livree', 'annulee']
    if not new_status or new_status not in valid_statuses:
        return jsonify({"message": "Statut invalide."}), 400

    commande = Commande.query.get(order_id)
    if not commande:
        return jsonify({"message": f"Commande ID {order_id} non trouvée."}), 404

    try:
        commande.statut = new_status
        db.session.commit()
        print(f"✅ [DEBUG ADMIN] Statut commande {order_id} mis à jour à {new_status}")
        return jsonify({"message": f"Statut de la commande {order_id} mis à jour."}), 200
    except Exception as e:
        db.session.rollback()
        print(f"❌ [ERROR ADMIN] Erreur de mise à jour du statut : {e}")
        return jsonify({"message": "Erreur BDD lors de la mise à jour du statut."}), 500