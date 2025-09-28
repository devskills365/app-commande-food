// frontend/assets/js/auth.js (DÉDIÉ À LA CONNEXION)

import * as api from './api.js';

// Déclarer les variables pour qu'elles soient accessibles aux fonctions, mais initialisées plus tard
let authForm; 
let messageContainer; 

// --- Fonctions utilitaires (inchangées) ---

// Fonction utilitaire pour vérifier l'état d'administrateur de manière robuste
function isUserAdmin(adminStatus) {
    return adminStatus === true || adminStatus === 1 || adminStatus === 'true';
}

// Fonction utilitaire pour afficher les messages
function displayMessage(text, isError = false) {
    // Vérification ajoutée pour éviter l'erreur si messageContainer est null au début
    if (!messageContainer) {
        console.error("Le conteneur de message est introuvable. Impossible d'afficher le message.");
        return;
    }
    messageContainer.textContent = text;
    messageContainer.className = isError 
        ? 'text-red-500 text-center text-sm mb-4 font-medium' 
        : 'text-green-500 text-center text-sm mb-4 font-medium';
}

// --- Fonction principale de Connexion (handleLogin) ---
async function handleLogin(event) {
    event.preventDefault();

    // L'erreur se produisait ici à cause d'un élément parent non chargé
    const phone = document.getElementById('phone').value.trim();
    const password = document.getElementById('password').value.trim();
    
    // Le nom n'est plus récupéré/utilisé ici

    if (!phone || !password) {
        displayMessage("Veuillez saisir le numéro de téléphone et le mot de passe.", true);
        return;
    }

    // --- CAS ADMIN LOCAL (inchangé) ---
    if (phone === 'admin' && password === 'admin') {
        localStorage.setItem('user_id', 'admin');
        localStorage.setItem('is_admin', true);
        localStorage.setItem('auth_token', 'admin_token_local');
        displayMessage("Connexion Administrateur réussie !", false);
        setTimeout(() => {
            window.location.href = 'admin.html';
        }, 500);
        return;
    }

    // --- CAS UTILISATEUR NORMAL : Tentative de Connexion (UNIQUE) ---
    try {
        displayMessage("Connexion en cours...", false);
        
        // Assurez-vous que api.login accepte le téléphone et le mot de passe
        const authData = await api.login(phone, password);
        
        localStorage.setItem('user_id', authData.user_id);
        localStorage.setItem('is_admin', authData.is_admin); 
        
        // Enregistrer le token si l'API le fournit
        if (authData.token) {
             localStorage.setItem('auth_token', authData.token);
        }

        displayMessage("Connexion réussie !", false);

        setTimeout(() => {
            if (isUserAdmin(authData.is_admin)) {
                window.location.href = 'admin.html';
            } else {
                window.location.href = 'index.html';
            }
        }, 500);

    } catch (errorResponse) {
        // Gérer les erreurs de connexion sans tenter l'auto-inscription
        let message = "Numéro ou mot de passe incorrect.";
        
        if (errorResponse.status === 409) { 
            message = "Un compte existe déjà avec ce numéro. Veuillez vérifier votre mot de passe.";
        } else if (errorResponse.status === 401 || errorResponse.status === 404) {
            // Utilisateur non trouvé ou mot de passe incorrect
            message = "Numéro ou mot de passe incorrect. Pas encore de compte ? Veuillez vous inscrire.";
        } else {
            message = "Erreur de serveur: Vérifiez votre serveur Flask.";
            console.error(errorResponse);
        }
        
        displayMessage(message, true);
    }
}

// 🚨 NOUVELLE INITIALISATION : Attendre que le DOM soit chargé
document.addEventListener('DOMContentLoaded', () => {
    // 1. Récupération des éléments DOM
    authForm = document.getElementById('auth-form');
    messageContainer = document.getElementById('message-container');

    // 2. Attacher l'écouteur si le formulaire existe
    if (authForm) {
        authForm.addEventListener('submit', handleLogin);
    } else {
        console.error("Erreur: L'élément 'auth-form' est introuvable. Le script ne peut pas s'attacher.");
    }
});