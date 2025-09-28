# app/routes/client.py

from flask import Blueprint, request, jsonify, current_app
from app import db
from app.utils.security import hash_password, check_password
from app.models import Utilisateur, Plat, Categorie, Commande, DetailCommande # Assurez-vous que DetailCommande est importé
from app.utils.auth_required import token_required
from sqlalchemy.exc import IntegrityError
from datetime import datetime, timedelta
import jwt


client_bp = Blueprint('client', __name__)

# --- Inscription / Création de compte ---
# app/routes/client.py (Route 'register' corrigée et finalisée)

# ... (votre code d'importation) ...

client_bp = Blueprint('client', __name__)

# --- Inscription / Création de compte ---
@client_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json(silent=True) # Ajout de silent=True pour une meilleure robustesse
    if not data:
        print("❌ [ERROR][register] Aucun corps JSON reçu (400)")
        return jsonify({"message": "Requête invalide. Corps JSON manquant."}), 400
        
    print(f"🟡 [DEBUG][register] Données reçues (JSON): {data}") # Message de confirmation de réception

    numero_telephone = data.get('numero_telephone')
    nom = data.get('nom', '')
    mot_de_passe = data.get('mot_de_passe') # ⬅️ Récupération SANS valeur par défaut

    # 1. VÉRIFICATION DES CHAMPS CRITIQUES
    if not numero_telephone:
        print("❌ [ERROR][register] Numéro de téléphone manquant (400)")
        return jsonify({"message": "Le numéro de téléphone est requis."}), 400
        
    if not mot_de_passe: # ⬅️ Le mot de passe DOIT être fourni dans un formulaire d'inscription dédié
        print("❌ [ERROR][register] Mot de passe manquant (400)")
        return jsonify({"message": "Le mot de passe est requis."}), 400

    # 2. VÉRIFICATION D'EXISTENCE
    if Utilisateur.query.filter_by(numero_telephone=numero_telephone).first():
        print(f"❌ [ERROR][register] Utilisateur déjà existant: {numero_telephone} (409)")
        return jsonify({"message": "Un compte existe déjà avec ce numéro."}), 409

    # 3. CRÉATION DE L'UTILISATEUR
    try:
        hashed_pwd = hash_password(mot_de_passe)
        
        new_user = Utilisateur(
            numero_telephone=numero_telephone,
            mot_de_passe_hash=hashed_pwd,
            nom=nom,
            est_admin=False
        )
        print(f"🟡 [DEBUG][register] Tentative d'ajout pour {numero_telephone}...")

        db.session.add(new_user)
        db.session.commit()
        
        print(f"✅ [DEBUG][register] Nouvel utilisateur créé avec ID {new_user.id} (201)")
        return jsonify({
            "message": "Inscription réussie.",
            "user_id": new_user.id
        }), 201
    
    except IntegrityError as ie: # Capture spécifique des erreurs de BDD (NOT NULL, UNIQUE)
        db.session.rollback()
        print(f"❌ [ERROR][register] Erreur d'intégrité BDD: {ie}")
        # L'erreur 409 est déjà gérée plus haut, c'est une erreur 500 de configuration BDD
        return jsonify({"message": "Erreur de configuration de la base de données. Champs requis manquants ou contrainte violée."}), 500
        
    except Exception as e:
        db.session.rollback()
        # 🚨 C'est l'erreur que vous voyez. Elle n'est pas une 409 ni 400, donc elle vient d'ici.
        print(f"❌ [ERROR][register] Erreur non gérée lors de la création du compte: {e}", exc_info=True) 
        return jsonify({"message": "Erreur interne lors de la création du compte."}), 500



# --- Affichage et Filtrage du Menu ---
@client_bp.route('/menu', methods=['GET'])
def get_menu():
    category_id = request.args.get('category_id', type=int)
    print(f"🟡 [DEBUG][get_menu] category_id={category_id}")

    query = Plat.query.filter_by(disponibilite=True)
    if category_id:
        query = query.filter_by(categorie_id=category_id)

    plats = query.all()
    print(f"✅ [DEBUG][get_menu] {len(plats)} plats trouvés")

    menu_data = [{
        "id": plat.id,
        "nom": plat.nom,
        "description": plat.description,
        "prix": float(plat.prix),
        "photo_url": plat.photo_url,
        "categorie_id": plat.categorie_id,
        "categorie_nom": plat.categorie.nom if plat.categorie else None
    } for plat in plats]

    return jsonify(menu_data), 200


@client_bp.route('/categories', methods=['GET'])
def get_categories():
    categories = Categorie.query.all()
    print(f"✅ [DEBUG][get_categories] {len(categories)} catégories trouvées")

    categories_data = [{"id": c.id, "nom": c.nom} for c in categories]
    return jsonify(categories_data), 200


@client_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    print("🟡 [DEBUG LOGIN] Données reçues:", data)

    numero_telephone = data.get('numero_telephone')
    mot_de_passe = data.get('mot_de_passe')

    if not numero_telephone or not mot_de_passe:
        return jsonify({"message": "Identifiant et mot de passe requis."}), 400

    user = Utilisateur.query.filter_by(numero_telephone=numero_telephone).first()

    # Assuming check_password uses the provided mot_de_passe against the stored hash
    if not user or not check_password(mot_de_passe, user.mot_de_passe_hash):
        return jsonify({"message": "Numéro ou mot de passe incorrect."}), 401

    # ✅ Générer un vrai JWT basé sur le user_id
    token = jwt.encode({
        'user_id': user.id,
        'exp': datetime.utcnow() + timedelta(hours=24)
    }, current_app.config['SECRET_KEY'], algorithm="HS256")

    return jsonify({
        "message": "Connexion réussie.",
        "user_id": user.id,
        "is_admin": user.est_admin,
        "token": token
    }), 200

# --- Passage d'une commande ---
@client_bp.route('/order', methods=['POST'])
@token_required
def place_order(current_user):
    print("🟡 [DEBUG ORDER] --- Nouvelle requête ---")
    print("🟡 [DEBUG ORDER] Utilisateur courant:", current_user.id) # Utilisateur courant est l'objet Utilisateur
    
    data = request.get_json(force=True, silent=True)
    if not data:
        print("❌ [ERROR ORDER] Aucun JSON dans la requête")
        return jsonify({"message": "Aucune donnée reçue dans la requête."}), 400
    
    print("🟡 [DEBUG ORDER] JSON reçu:", data)

    items = data.get('items')
    mode_recuperation = data.get('mode_recuperation')

    if not items or not mode_recuperation:
        print("❌ [ERROR ORDER] Champs manquants: items ou mode_recuperation")
        return jsonify({"message": "Données de commande invalides (items ou mode de récupération)."}), 400

    print(f"✅ [DEBUG ORDER] {len(items)} items reçus, mode={mode_recuperation}")

    try:
        # 1. CRÉER L'EN-TÊTE DE LA COMMANDE
        nouvelle_commande = Commande(
            utilisateur_id=current_user.id,
            statut='En attente',
            mode_recuperation=mode_recuperation,
            date_commande=datetime.utcnow(),
            total=0 # Sera mis à jour
        )
        db.session.add(nouvelle_commande)
        # Pas de commit ici, car la transaction doit être atomique

        total_commande = 0.0
        
        # 2. CRÉER LES DÉTAILS DE COMMANDE
        for item in items:
            plat_id = item.get('plat_id')
            quantite = item.get('quantite')
            
            plat = Plat.query.get(plat_id)
            
            if not plat or quantite <= 0:
                # Si un plat n'existe pas ou la quantité est invalide, on annule.
                db.session.rollback()
                return jsonify({"message": f"Article invalide (plat ID: {plat_id} ou quantité: {quantite})."}), 400

            prix_unitaire = plat.prix
            sous_total = float(prix_unitaire) * quantite
            total_commande += sous_total
            
            detail = DetailCommande(
                commande=nouvelle_commande,
                plat_id=plat_id,
                quantite=quantite,
                prix_unitaire=prix_unitaire
            )
            db.session.add(detail)
        
        # 3. MISE À JOUR DU TOTAL ET FINALISATION
        nouvelle_commande.total = total_commande
        
        # ✅ ÉTAPE CRITIQUE : Enregistrer toutes les modifications dans la BDD
        db.session.commit() 
        
        print(f"✅ [DEBUG ORDER] Commande {nouvelle_commande.id} créée. Total: {total_commande}")

        # 4. RETOURNER LA RÉPONSE DE SUCCÈS (Statut 201)
        return jsonify({
            'message': 'Commande passée avec succès',
            'commande_id': nouvelle_commande.id,
            'total': float(total_commande)
        }), 201

    except Exception as e:
        # Annuler la transaction en cas d'erreur inattendue (e.g., BDD)
        db.session.rollback()
        print(f"❌ [ERROR ORDER] Erreur lors du traitement de la commande: {e}")
        return jsonify({'message': 'Erreur interne lors du traitement de la commande.'}), 500


# --- Historique des commandes ---
@client_bp.route('/orders', methods=['GET'])
@token_required
def get_user_orders(current_user):
    print(f"🟡 [DEBUG][get_user_orders] Récupération des commandes pour user_id={current_user.id}")

    # Utilisation de 'utilisateur_id' si c'est le nom de la colonne dans le modèle Commande
    commandes = Commande.query.filter_by(utilisateur_id=current_user.id).order_by(Commande.date_commande.desc()).all()
    print(f"✅ [DEBUG][get_user_orders] {len(commandes)} commandes trouvées")

    orders_data = []
    for cmd in commandes:
        # Note: Dans un environnement de production, il faudrait utiliser la relation 'details' 
        # plutôt que de faire une requête DetailCommande.query.filter_by
        details_data = []
        for detail in cmd.details: # Utiliser la relation si elle est définie
            plat = Plat.query.get(detail.plat_id)
            details_data.append({
                "plat_id": detail.plat_id,
                "nom_plat": plat.nom if plat else "Inconnu",
                "quantite": detail.quantite,
                "prix_unitaire": float(detail.prix_unitaire)
            })
        orders_data.append({
            "commande_id": cmd.id,
            "date_commande": cmd.date_commande.isoformat(),
            "statut": cmd.statut,
            "mode_recuperation": cmd.mode_recuperation,
            "total": float(cmd.total),
            "details": details_data
        })

    return jsonify(orders_data), 200