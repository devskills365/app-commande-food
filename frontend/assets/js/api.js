// assets/js/api.js (VERSION CORRIGÉE ET CONSOLIDÉE)

const API_BASE_URL = 'http://localhost:5000/api/v1';

// ✅ Utilisez un seul en-tête standard: "Authorization: Bearer <token>"
function getAuthHeaders() {
    const authToken = localStorage.getItem('auth_token');
    let headers = {
        'Content-Type': 'application/json'
    };

    if (authToken) {
        // C'est la méthode d'authentification standard pour les jetons JWT
        headers['Authorization'] = `Bearer ${authToken}`;
    }

    console.log("[DEBUG][getAuthHeaders] Headers envoyés:", headers);
    return headers;
}

// --- Fonctions CLIENT ---
export async function getMenu(categoryId = null) {
    let url = `${API_BASE_URL}/menu`;
    if (categoryId) {
        url += `?category_id=${categoryId}`;
    }
    console.log("[DEBUG][getMenu] URL appelée:", url);
    const response = await fetch(url);
    const data = await response.json();
    console.log("[DEBUG][getMenu] Réponse brute:", response);
    console.log("[DEBUG][getMenu] Données JSON:", data);
    return data;
}

// Fonction de connexion
export async function login(phone, password) {
    console.log("[DEBUG][login] Tentative de connexion avec:", { phone, password });

    const response = await fetch(`${API_BASE_URL}/login`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            numero_telephone: phone,
            mot_de_passe: password
        })
    });

    const data = await response.json();
    console.log("[DEBUG][login] Réponse brute:", response);
    console.log("[DEBUG][login] Données JSON:", data);

    if (response.ok) {
        if (data.token) {
            localStorage.setItem('auth_token', data.token);
            localStorage.setItem('user_id', data.user_id);
            localStorage.setItem('is_admin', data.is_admin || false);
            console.log("[DEBUG][login] Auth token stocké:", data.token);
        } else {
            console.error("[ERROR][login] Réponse ne contient pas de token !");
        }
    } else {
        console.error("[ERROR][login] La connexion a échoué avec le statut", response.status);
        throw response;
    }

    return data;
}

export async function placeOrder(items, modeRecuperation) {
    console.log("[DEBUG][placeOrder] Envoi commande:", { items, modeRecuperation });
    const response = await fetch(`${API_BASE_URL}/order`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
            items,
            mode_recuperation: modeRecuperation
        })
    });
    console.log("[DEBUG][placeOrder] Réponse brute:", response);
    if (!response.ok) {
        console.error("[ERROR][placeOrder] Erreur lors de la commande", response);
        throw response;
    }
    const data = await response.json();
    console.log("[DEBUG][placeOrder] Données JSON:", data);
    return data;
}

export async function getClientOrders() {
    console.log("[DEBUG][getClientOrders] Récupération des commandes du client");
    const response = await fetch(`${API_BASE_URL}/orders`, {
        method: 'GET',
        headers: getAuthHeaders()
    });
    const data = await response.json();
    console.log("[DEBUG][getClientOrders] Réponse JSON:", data);
    return data;
}



//-- Pour REGISTER
// assets/js/api.js (CORRECTION)

// ...

//-- Pour REGISTER
export async function register(numero_telephone, nom, mot_de_passe) {
    // CORRECTION : Utiliser API_BASE_URL au lieu de API_URL
    const response = await fetch(`${API_BASE_URL}/register`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        // Les données envoyées sont correctes, elles contiennent bien les 3 champs
        body: JSON.stringify({ numero_telephone, nom, mot_de_passe }),
    });

    if (!response.ok) {
        throw response;
    }
    return response.json();
}
// ...
// --- Fonctions ADMIN ---
export async function getAllOrders() {
    console.log("[DEBUG][getAllOrders] Récupération des commandes ADMIN");
    const response = await fetch(`${API_BASE_URL}/admin/orders`, {
        method: 'GET',
        headers: getAuthHeaders(), // ✅ Utilise la fonction d'en-tête commune
    });
    console.log("[DEBUG][getAllOrders] Réponse brute:", response);
    if (!response.ok) {
        console.error("[ERROR][getAllOrders] Erreur de récupération des commandes", response);
        throw response;
    }
    const data = await response.json();
    console.log("[DEBUG][getAllOrders] Données JSON:", data);
    return data;
}


export async function updateOrderStatus(orderId, newStatus) {
    console.log("[DEBUG][updateOrderStatus] Mise à jour statut commande:", { orderId, newStatus });
    const response = await fetch(`${API_BASE_URL}/admin/orders/${orderId}/status`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({
            statut: newStatus
        })
    });
    console.log("[DEBUG][updateOrderStatus] Réponse brute:", response);
    const data = await response.json().catch(() => null);
    console.log("[DEBUG][updateOrderStatus] Réponse JSON:", data);
    return response;
}