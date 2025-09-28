import * as api from './api.js';

const ordersTableBody = document.getElementById('orders-table-body');
const loadingMessage = document.getElementById('loading-admin');
const exportBtn = document.getElementById('export-btn');
const validStatuses = ['en_attente', 'en_preparation', 'prete', 'livree', 'annulee'];

// --- A. Vérifie que l'utilisateur est admin ---
function checkAdminAccess() {
  const isAdmin = localStorage.getItem('is_admin') === 'true';
  const userId = localStorage.getItem('user_id');
  const token = localStorage.getItem('auth_token');

  if (!isAdmin || !userId || !token) {
    // IMPORTANT : Remplacer alert() par une boîte de dialogue ou un modal non bloquant dans une app réelle.
    alert("Accès refusé. Vous n'êtes pas administrateur ou non connecté.");
    window.location.href = 'index.html';
  }
}

// --- B. Affiche les commandes admin ---
async function renderAdminOrders() {
  if (loadingMessage) loadingMessage.textContent = "Chargement des commandes...";

  const token = localStorage.getItem('auth_token');
  console.log('Le token est :', token); 
  if (!token) {
    // IMPORTANT : Remplacer alert()
    alert("Token manquant. Veuillez vous reconnecter.");
    window.location.href = 'index.html';
    return;
  }
  try {
    const orders = await api.getAllOrders(); 
    
    // DEBUG: On confirme que le tableau a bien été reçu (ici [{}, {}, {}])
    console.log('[DEBUG][renderAdminOrders] Commandes reçues:', orders);

    if (!ordersTableBody) return;

    ordersTableBody.innerHTML = ''; // Nettoyer le contenu existant (y compris le message de chargement)

    if (!Array.isArray(orders) || orders.length === 0) {
      // Afficher le message "Aucune commande" si le tableau est vide
      ordersTableBody.innerHTML = `
        <tr>
          <td colspan="5" class="p-4 text-center text-gray-500">Aucune commande en cours.</td>
        </tr>`;
      if (loadingMessage) loadingMessage.textContent = ""; // Assurer que le message de chargement est effacé
      return;
    }

    orders.forEach(order => {
      const row = ordersTableBody.insertRow();
      row.className = 'hover:bg-gray-50';

      // Client info
      row.insertCell().innerHTML = `
        <div class="px-6 py-4 whitespace-nowrap">
          <p class="text-sm font-medium text-gray-900">ID: ${order.commande_id}</p>
          <p class="text-xs text-gray-500">${order.nom_client || 'N/A'}</p>
          <p class="text-xs text-gray-500 font-bold">${order.numero_telephone || 'N/A'}</p>
        </div>`;

      // Détails de la commande
      row.insertCell().innerHTML = `
        <div class="px-6 py-4 text-sm text-gray-700">
          ${order.details.map(d => `<p>${d.nom_plat} (x${d.quantite})</p>`).join('')}
          <p class="mt-2 text-xs font-semibold text-red-600">Mode: ${order.mode_recuperation.toUpperCase()}</p>
        </div>`;

      // Total
      row.insertCell().innerHTML = `
        <div class="px-6 py-4 text-sm font-bold text-red-600">
          ${parseFloat(order.total).toFixed(2)} €
        </div>`;

      // Statut (select)
      row.insertCell().innerHTML = `
        <div class="px-6 py-4">
          <select data-order-id="${order.commande_id}" class="status-select border rounded p-1 text-sm bg-white shadow">
            ${validStatuses.map(status => `
              <option value="${status}" ${order.statut === status ? 'selected' : ''}>
                ${status.toUpperCase().replace('_', ' ')}
              </option>
            `).join('')}
          </select>
        </div>`;

      // Action bouton MAJ
      row.insertCell().innerHTML = `
        <div class="px-6 py-4">
          <button data-order-id="${order.commande_id}" class="update-status-btn bg-red-500 text-white text-xs px-3 py-1 rounded hover:bg-red-600 transition">
            Mettre à jour
          </button>
        </div>`;
    });

    // ✅ CORRECTION DE LA FAUTE DE FRAPPE ICI : 'loadiangMessage' remplacé par 'loadingMessage'
    if (loadingMessage) loadingMessage.textContent = "";

    attachUpdateListeners(token);

  } catch (error) {
    console.error('[ADMIN][Erreur]', error);
    if (ordersTableBody) {
      ordersTableBody.innerHTML = `
        <tr>
          <td colspan="5" class="p-4 text-center text-red-500 font-bold">
            ${error.message || "Erreur inconnue lors de la récupération des commandes."}
          </td>
        </tr>`;
    }
    if (loadingMessage) loadingMessage.textContent = ""; // Assurer que le message est effacé en cas d'erreur
  }
}

// --- C. Attach event listeners sur boutons MAJ ---
function attachUpdateListeners(token) {
  document.querySelectorAll('.update-status-btn').forEach(button => {
    button.addEventListener('click', async (e) => {
      const orderId = parseInt(e.currentTarget.dataset.orderId);
      const selectElement = document.querySelector(`.status-select[data-order-id="${orderId}"]`);
      const newStatus = selectElement.value;

      e.currentTarget.disabled = true;
      e.currentTarget.textContent = '...';

      try {
        const response = await api.updateOrderStatus(orderId, newStatus, token);

        if (response.ok) {
          // IMPORTANT: Remplacer alert()
          alert(`Commande #${orderId} mise à jour à ${newStatus}.`);
          await renderAdminOrders();  // rafraîchir la liste
        } else {
          const errorData = await response.json();
          alert(`Erreur : ${errorData.message}`);
        }
      } catch (error) {
        alert('Erreur critique lors de la mise à jour du statut.');
        console.error('[ADMIN][Update Status Error]', error);
      } finally {
        e.currentTarget.disabled = false;
        e.currentTarget.textContent = 'Mettre à jour';
      }
    });
  });
}

// --- D. Initialisation au chargement de la page ---
document.addEventListener('DOMContentLoaded', () => {
  checkAdminAccess();
  renderAdminOrders();

  if (exportBtn) {
    const token = localStorage.getItem('auth_token');
    exportBtn.href = `http://localhost:5000/api/v1/admin/orders/export?token=${token}`;
  }
});

// --- E. (optionnel) fonction login simplifiée si besoin ---
export async function loginAdmin(numero_telephone, mot_de_passe) {
  try {
    const response = await fetch('http://localhost:5000/api/v1/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ numero_telephone, mot_de_passe }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Erreur de connexion');
    }

    const data = await response.json();
    localStorage.setItem('auth_token', data.token);
    localStorage.setItem('is_admin', data.is_admin);
    localStorage.setItem('user_id', data.user_id);
    return true;
  } catch (err) {
    alert(`Erreur login: ${err.message}`);
    return false;
  }
}
