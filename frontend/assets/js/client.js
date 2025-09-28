
// frontend/assets/js/client.js

import * as api from './api.js';

// --- Gestion du Panier (Global State) ---
let cart = JSON.parse(localStorage.getItem('cart')) || {};

// --- Éléments du DOM ---
const menuListElement = document.getElementById('menu-list');
const cartItemsElement = document.getElementById('cart-items');
const cartTotalElement = document.getElementById('cart-total');
const navAuth = document.getElementById('nav-auth');
const navLogout = document.getElementById('nav-logout');
const navOrders = document.getElementById('nav-orders');
const orderOptions = document.getElementById('order-options');
const authMessage = document.getElementById('auth-message');
const placeOrderBtn = document.getElementById('place-order-btn');
const modeRecuperationSelect = document.getElementById('mode-recuperation');

// --- A. Fonctions Utilitaires ---

function updateAuthUI() {
    const userId = localStorage.getItem('user_id');
    const isAdmin = localStorage.getItem('is_admin') === 'true';

    if (userId) {
        navAuth.textContent = isAdmin ? 'Admin' : 'Mon Compte';
        navAuth.href = isAdmin ? 'admin.html' : 'orders.html';
        navLogout.classList.remove('hidden');
        navOrders.style.display = 'inline';
        
        if (Object.keys(cart).length > 0) {
            orderOptions.style.display = 'block';
            authMessage.style.display = 'none';
        }
    } else {
        navAuth.textContent = 'Connexion';
        navAuth.href = 'login.html';
        navLogout.classList.add('hidden');
        navOrders.style.display = 'none';
        orderOptions.style.display = 'none';
        authMessage.style.display = 'block';
    }
}

/** Calcule et affiche le total du panier */
function updateCartTotal(plats) {
    let total = 0;
    for (const platId in cart) {
        const item = cart[platId];
        const plat = plats.find(p => p.id === parseInt(platId));
        if (plat) {
            total += item.quantite * (Number(plat.prix) || 0);
        }
    }
    cartTotalElement.textContent = `${total.toFixed(2)} €`;
}

function saveCart() {
    localStorage.setItem('cart', JSON.stringify(cart));
    updateAuthUI();
}

// --- B. Fonctions de Rendu ---

function renderMenu(plats) {
    menuListElement.innerHTML = '';

    if (plats.length === 0) {
        menuListElement.innerHTML = '<p class="col-span-2 text-gray-500">Aucun plat disponible pour le moment.</p>';
        return;
    }

    plats.forEach(plat => {
        const prix = Number(plat.prix) || 0;
        const itemHTML = `
            <div class="border p-4 rounded-lg flex flex-col bg-white hover:shadow-lg transition duration-200">
                <img src="${plat.photo_url || 'assets/images/default.png'}" alt="${plat.nom}" class="w-full h-32 object-cover rounded mb-3">
                <h3 class="text-xl font-bold text-gray-800">${plat.nom}</h3>
                <p class="text-sm text-gray-600 mb-3 flex-grow">${plat.description || ''}</p>
                <div class="flex justify-between items-center mt-auto">
                    <span class="text-2xl font-extrabold text-red-600">${prix.toFixed(2)} €</span>
                    <button data-id="${plat.id}" 
                            class="add-to-cart-btn bg-red-600 text-white px-4 py-2 rounded font-semibold hover:bg-red-700 transition duration-150">
                        Ajouter
                    </button>
                </div>
            </div>
        `;
        menuListElement.innerHTML += itemHTML;
    });

    document.querySelectorAll('.add-to-cart-btn').forEach(button => {
        button.addEventListener('click', (e) => {
            const platId = parseInt(e.target.dataset.id);
            const plat = plats.find(p => p.id === platId);
            if (plat) {
                addToCart(plat);
            }
        });
    });
}

function renderCart(plats) {
    cartItemsElement.innerHTML = '';
    
    if (Object.keys(cart).length === 0) {
        cartItemsElement.innerHTML = '<p class="text-gray-500">Votre panier est vide.</p>';
        orderOptions.style.display = 'none';
    } else {
        Object.keys(cart).forEach(platId => {
            const item = cart[platId];
            const plat = plats.find(p => p.id === parseInt(platId));

            if (plat) {
                const prix = Number(plat.prix) || 0;
                const subtotal = item.quantite * prix;
                const cartItemHTML = `
                    <div class="flex justify-between items-center border-b pb-2">
                        <div>
                            <p class="font-semibold">${plat.nom}</p>
                            <p class="text-sm text-gray-500">${item.quantite} x ${prix.toFixed(2)} €</p>
                        </div>
                        <div class="flex items-center space-x-2">
                            <span class="font-bold">${subtotal.toFixed(2)} €</span>
                            <button data-id="${platId}" data-action="remove" class="cart-action-btn text-red-500 hover:text-red-700 text-lg">&times;</button>
                        </div>
                    </div>
                `;
                cartItemsElement.innerHTML += cartItemHTML;
            }
        });

        if (localStorage.getItem('user_id')) {
            orderOptions.style.display = 'block';
            authMessage.style.display = 'none';
        } else {
            orderOptions.style.display = 'none';
            authMessage.style.display = 'block';
        }

        document.querySelectorAll('.cart-action-btn').forEach(button => {
            button.addEventListener('click', (e) => {
                const platId = parseInt(e.target.dataset.id);
                removeFromCart(platId, plats);
            });
        });
    }

    updateCartTotal(plats);
    saveCart();
}

// --- C. Panier ---

function addToCart(plat) {
    if (cart[plat.id]) {
        cart[plat.id].quantite += 1;
    } else {
        cart[plat.id] = { quantite: 1, prix_unitaire: Number(plat.prix) || 0 };
    }
    loadMenuAndRender(); 
}

function removeFromCart(platId, plats) {
    delete cart[platId];
    renderCart(plats);
}

// --- D. Commande ---

async function handlePlaceOrder(plats) {
    const userId = localStorage.getItem('user_id');
    if (!userId) {
        alert("Veuillez vous connecter pour passer commande.");
        return;
    }

    if (Object.keys(cart).length === 0) {
        alert("Votre panier est vide.");
        return;
    }

    const modeRecuperation = modeRecuperationSelect.value;
    const items = Object.keys(cart).map(platId => ({
        plat_id: parseInt(platId),
        quantite: cart[platId].quantite
    }));

    try {
        placeOrderBtn.textContent = "Commande en cours...";
        const orderData = await api.placeOrder(items, modeRecuperation);
        
        console.log("Réponse commande:", orderData);

        const total = Number(orderData.total) || 0;
        alert(`Commande #${orderData.commande_id} passée avec succès. Total: ${total.toFixed(2)} €`);
        
        cart = {};
        saveCart();
        renderCart(plats); 

    } catch (errorResponse) {
        let errorMessage = "Erreur inconnue lors du passage de la commande. (Vérifiez votre console)";

        if (errorResponse && typeof errorResponse.json === 'function') {
            const errorData = await errorResponse.json();
            errorMessage = errorData.message || errorMessage;
        } else if (errorResponse && errorResponse.message) {
            errorMessage = errorResponse.message;
        }
        
        alert(`Échec de la commande: ${errorMessage}`);
        
    } finally {
        placeOrderBtn.textContent = "Passer Commande";
    }
}

// --- E. Initialisation ---

let allPlats = [];

async function loadMenuAndRender() {
    try {
        allPlats = await api.getMenu();
        renderMenu(allPlats);
        renderCart(allPlats);
    } catch (error) {
        menuListElement.innerHTML = '<p class="col-span-2 text-red-600">Erreur lors du chargement du menu. Vérifiez le serveur API.</p>';
        console.error("Erreur de chargement du menu:", error);
    }
}

function handleLogout() {
    localStorage.removeItem('user_id');
    localStorage.removeItem('is_admin');
    localStorage.removeItem('cart');
    cart = {};
    window.location.href = 'index.html';
}

document.addEventListener('DOMContentLoaded', () => {
    loadMenuAndRender(); 
    updateAuthUI();

    if (navLogout) {
        navLogout.addEventListener('click', handleLogout);
    }
    
    if (placeOrderBtn) {
        placeOrderBtn.addEventListener('click', () => handlePlaceOrder(allPlats));
    }
});
