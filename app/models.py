# app/models.py
from app import db

class Categorie(db.Model):
    __tablename__ = 'categorie'
    id = db.Column(db.Integer, primary_key=True)
    nom = db.Column(db.String(50), unique=True, nullable=False)
    # Relation : une catégorie peut avoir plusieurs plats
    plats = db.relationship('Plat', backref='categorie', lazy=True)

class Plat(db.Model):
    __tablename__ = 'plat'
    id = db.Column(db.Integer, primary_key=True)
    nom = db.Column(db.String(100), nullable=False)
    description = db.Column(db.Text)
    prix = db.Column(db.Numeric(10, 2), nullable=False)
    photo_url = db.Column(db.String(255))
    disponibilite = db.Column(db.Boolean, nullable=False, default=True)
    # Clé étrangère vers Categorie
    categorie_id = db.Column(db.Integer, db.ForeignKey('categorie.id'))

class Utilisateur(db.Model):
    __tablename__ = 'utilisateur'
    id = db.Column(db.Integer, primary_key=True)
    numero_telephone = db.Column(db.String(15), unique=True, nullable=False)
    mot_de_passe_hash = db.Column(db.String(255), nullable=False)
    est_admin = db.Column(db.Boolean, default=False)
    nom = db.Column(db.String(100))
    adresse = db.Column(db.Text)
    date_creation = db.Column(db.TIMESTAMP, default=db.func.current_timestamp())
    # Relation : un utilisateur peut avoir plusieurs commandes
    commandes = db.relationship('Commande', backref='client', lazy=True)

class Commande(db.Model):
    __tablename__ = 'commande'
    id = db.Column(db.Integer, primary_key=True)
    utilisateur_id = db.Column(db.Integer, db.ForeignKey('utilisateur.id'))
    date_commande = db.Column(db.TIMESTAMP, default=db.func.current_timestamp())
    # ENUM stocké comme String
    statut = db.Column(db.String(20), default='En attente') 
    mode_recuperation = db.Column(db.String(20), nullable=False)
    total = db.Column(db.Numeric(10, 2), nullable=False)
    # Relation : une commande a plusieurs détails
    details = db.relationship('DetailCommande', backref='commande', lazy=True)

class DetailCommande(db.Model):
    __tablename__ = 'detail_commande'
    commande_id = db.Column(db.Integer, db.ForeignKey('commande.id'), primary_key=True)
    plat_id = db.Column(db.Integer, db.ForeignKey('plat.id'), primary_key=True)
    quantite = db.Column(db.Integer, nullable=False)
    prix_unitaire = db.Column(db.Numeric(10, 2), nullable=False)
    # Relation (optionnelle pour un accès facile)
    plat = db.relationship('Plat') # Permet d'accéder aux infos du plat via detail.plat