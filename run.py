# run.py

from app import create_app, db
from app.models import Plat, Categorie, Utilisateur
app = create_app()

@app.cli.command("init-db")
def init_db():
    """Crée les tables de la base de données."""
    with app.app_context():
        from app import models
        db.create_all()
        print("Base de données initialisée (tables créées).")


# ... autres imports ...
from app.utils.security import hash_password



@app.cli.command("init-db")
def init_db():
    """Initialise la base de données et crée les tables."""
    with app.app_context():
        db.create_all()
        print("Tables de la base de données créées.")

        # --- CRÉATION DE L'ADMINISTRATEUR DE TEST ---
        # Hacher le mot de passe 'admin'
        hashed_password_admin = hash_password('admin') 
        
        # Vérifiez si l'utilisateur 'admin' existe déjà
        if not Utilisateur.query.filter_by(numero_telephone='admin').first():
            admin_user = Utilisateur(
                # Utiliser 'admin' comme numéro de téléphone (login) pour la simplicité du test
                numero_telephone='admin',
                mot_de_passe_hash=hashed_password_admin,
                nom="Super Admin",
                est_admin=True
            )
            db.session.add(admin_user)
            print("Utilisateur Administrateur ('admin'/'admin') créé.")
        else:
            print("L'utilisateur Administrateur existe déjà.")
        
        # --- Création d'un client de test pour référence ---
        hashed_password_client = hash_password('passwordclient')
        if not Utilisateur.query.filter_by(numero_telephone='0199999999').first():
             client_user = Utilisateur(
                numero_telephone='0199999999',
                mot_de_passe_hash=hashed_password_client,
                nom="Client Test",
                est_admin=False
            )
             db.session.add(client_user)
             print("Utilisateur Client de test ('0199999999'/'passwordclient') créé.")
        
        # --- Création de données de menu de base (Optionnel) ---
        # Assurez-vous d'avoir des catégories et des plats pour tester l'affichage
        if Categorie.query.count() == 0:
            cat_plats = Categorie(nom='Plats principaux')
            cat_boissons = Categorie(nom='Boissons')
            db.session.add_all([cat_plats, cat_boissons])
            db.session.flush() # Pour obtenir les IDs

            plat1 = Plat(nom='Riz sauce Gombo', description='Riz servi avec une sauce Gombo traditionnelle', prix=8.50, photo_url='', disponibilite=True, categorie_id=cat_plats.id)
            plat2 = Plat(nom='Jus de Bissap', description='Jus de fleur d\'hibiscus rafraîchissant', prix=2.50, photo_url='', disponibilite=True, categorie_id=cat_boissons.id)
            db.session.add_all([plat1, plat2])
            print("Catégories et Plats de test ajoutés.")
            
        db.session.commit()

if __name__ == '__main__':
    # Lance l'application directement, ce qui force le contexte
    app.run(debug=True, port=5000)