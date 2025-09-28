// frontend/assets/js/register.js (DÉDIÉ À L'INSCRIPTION)

import * as api from './api.js';

const registerForm = document.getElementById('register-form');
// Notez le nouvel ID si vous avez changé le conteneur dans le HTML pour éviter le conflit
const messageContainer = document.getElementById('message-container-reg'); 

function displayMessage(text, isError = false) {
    messageContainer.textContent = text;
    messageContainer.className = isError 
        ? 'text-red-500 text-center text-sm mb-4 font-medium' 
        : 'text-green-500 text-center text-sm mb-4 font-medium';
}



// ... (code précédent) ...

async function handleRegister(event) {
    event.preventDefault();

    const name = document.getElementById('name').value.trim();
    const phone = document.getElementById('phone').value.trim();
    const password = document.getElementById('password').value.trim();

    if (!name || !phone || !password) {
        displayMessage("Tous les champs sont requis pour l'inscription.", true);
        return;
    }
    
    try {
        displayMessage("Inscription en cours...", false);
        
        // Appel à l'endpoint d'inscription
        await api.register(phone, name, password); 
        
        displayMessage("Inscription réussie ! Redirection vers la page de connexion...", false);

        // ... (redirection) ...

    } catch (errorResponse) {
        // 🚨 NOUVEAU : Afficher le statut de l'erreur
        const status = errorResponse.status || "Aucun statut (Échec réseau/CORS)";
        let message = `Erreur lors de l'inscription. Statut: ${status}. (Vérifiez la console)`;
        
        // Tente de récupérer le message d'erreur du backend
        if (errorResponse && typeof errorResponse.json === 'function') {
            try {
                const errorData = await errorResponse.json();
                message = errorData.message || message;
            } catch (jsonError) {
                // Le serveur n'a pas renvoyé de JSON, ce qui pointe souvent vers CORS ou une erreur 500 sans JSON.
                message = `Erreur ${status}. Le serveur n'a pas renvoyé de JSON valide. Probable erreur CORS ou 500.`;
            }
        }
        
        displayMessage(message, true);
    }
}

// ... (reste du code) ...
if (registerForm) {
    registerForm.addEventListener('submit', handleRegister);
}