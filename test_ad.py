# Collez ces lignes dans la console `>>>`
from app.models import Utilisateur
from app import db
from app.utils.security import hash_password

admin_phone = '0100000000'
admin_pwd = 'passwordadmin' 

# 1. Hachage du mot de passe
hashed = hash_password(admin_pwd)

# 2. Vérification et insertion (les sessions sont automatiques dans la console)
if not Utilisateur.query.filter_by(numero_telephone=admin_phone).first():
    
    admin_user = Utilisateur(
        numero_telephone=admin_phone,
        mot_de_passe_hash=hashed,
        nom='Admin Principal',
        est_admin=True
    )
    
    db.session.add(admin_user)
    db.session.commit()
    print(f"\n--- ADMIN CRÉÉ AVEC SUCCÈS ---")
    print(f"Login: {admin_phone}")
    print(f"Password: {admin_pwd}")
    print(f"ID: {admin_user.id}\n")
else:
    print("Admin déjà existant. Opération ignorée.")

# 3. Quitter la console
exit()