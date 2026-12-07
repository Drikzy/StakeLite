// Variable globale pour le timer du bonus
let timerInterval;

// ==========================================
// 🎁 BONUS QUOTIDIEN
// ==========================================

async function initialiserBonus() {
    const btnBonus = document.getElementById('btn-bonus');
    const timerBonus = document.getElementById('timer-bonus');
    
    // Vérification en base de données
    const { data, error } = await client
        .from('Joueurs')
        .select('dernier_bonus')
        .eq('pseudo', monPseudo)
        .single();

    if (data && data.dernier_bonus) {
        activerCompteARebours(data.dernier_bonus);
    } else {
        // Jamais réclamé
        btnBonus.style.display = 'inline-block';
        timerBonus.style.display = 'none';
    }
}

async function recolterBonus() {
    const btn = document.getElementById('btn-bonus');
    btn.disabled = true;
    btn.innerText = "Vérification...";

    const { data, error } = await client.rpc('reclamer_bonus_quotidien', {
        p_pseudo: monPseudo
    });

    if (error || (data && data.status === 'erreur')) {
        if(typeof showToast === 'function') showToast("Le bonus n'est pas encore prêt !", "error");
        btn.disabled = false;
        btn.innerText = "Réclamer +100 FC";
        return;
    }

    // Succès
    if(typeof showToast === 'function') showToast("🎁 100 FC ajoutés à ton compte !", "info");
    
    // Maj de l'affichage en haut
    const fcElement = document.getElementById('global-balance-fc');
    if (fcElement) fcElement.innerText = (parseFloat(fcElement.innerText) + 100).toFixed(2);

    activerCompteARebours(data.dernier_bonus);
}

function activerCompteARebours(dateDernierBonus) {
    const dateBonus = new Date(dateDernierBonus);
    const dateProchainBonus = new Date(dateBonus.getTime() + 24 * 60 * 60 * 1000); // + 24h

    const btnBonus = document.getElementById('btn-bonus');
    const timerBonus = document.getElementById('timer-bonus');
    const countdownSpan = document.getElementById('countdown');

    if (timerInterval) clearInterval(timerInterval);

    timerInterval = setInterval(() => {
        const maintenant = new Date().getTime();
        const distance = dateProchainBonus.getTime() - maintenant;

        if (distance <= 0) {
            clearInterval(timerInterval);
            btnBonus.style.display = 'inline-block';
            btnBonus.disabled = false;
            btnBonus.innerText = "Réclamer +100 FC";
            timerBonus.style.display = 'none';
            return;
        }

        btnBonus.style.display = 'none';
        timerBonus.style.display = 'block';
        
        const heures = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
        const secondes = Math.floor((distance % (1000 * 60)) / 1000);

        countdownSpan.innerText = 
            String(heures).padStart(2, '0') + ":" + 
            String(minutes).padStart(2, '0') + ":" + 
            String(secondes).padStart(2, '0');
    }, 1000);
}

// ==========================================
// 🎯 QUÊTES DYNAMIQUES
// ==========================================

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

async function chargerQuetes() {
    const container = document.getElementById('quetes-container');

    const { data, error } = await client.rpc('get_quetes_du_jour', {
        p_pseudo: monPseudo
    });

    if (error) {
        console.error("🚨 ERREUR SQL SUPABASE :", error);
        container.innerHTML = `
            <div style="background: rgba(255,0,0,0.1); border: 1px solid #ff4444; padding: 15px; border-radius: 8px;">
                <p style="text-align: center; color: #ff4444; font-weight: bold; margin-bottom: 5px;">Erreur de base de données :</p>
                <p style="text-align: center; color: #ffaaaa; font-family: monospace; font-size: 0.9rem;">${escapeHtml(error.message || 'Erreur inconnue')}</p>
            </div>
        `;
        return;
    }

    if (!data || data.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: #888;">Aucune quête disponible pour le moment.</p>';
        return;
    }

    container.innerHTML = '';

    data.forEach(quete => {
        const card = document.createElement('div');
        card.className = 'game-card';
        card.style.cssText = 'width: 100%; padding: 15px; flex-direction: row; justify-content: space-between; gap: 10px; margin-bottom: 15px;';

        const proActuelle = Math.min(Number(quete.progression) || 0, Number(quete.objectif) || 0);
        const objAtteint = proActuelle >= Number(quete.objectif);

        const infoDiv = document.createElement('div');
        infoDiv.style.textAlign = 'left';
        infoDiv.innerHTML = `
            <h4 style="margin-bottom: 5px;">${escapeHtml(quete.titre)}</h4>
            <p style="font-size: 0.85rem; color: var(--text-sec);">${escapeHtml(quete.description)}</p>
        `;

        const btn = document.createElement('button');
        btn.style.minWidth = '120px';

        if (quete.est_completee) {
            btn.className = 'main-btn';
            btn.style.cssText += 'background: #333; color: #888; cursor: not-allowed;';
            btn.disabled = true;
            btn.textContent = 'Déjà fait';
        } else if (!objAtteint && quete.type_action !== 'clic') {
            btn.className = 'main-btn';
            btn.style.cssText += 'background: #2a2a2a; color: #aaa; cursor: not-allowed;';
            btn.disabled = true;
            btn.textContent = `${proActuelle} / ${Number(quete.objectif) || 0}`;
        } else {
            btn.id = `btn-quete-${quete.id}`;
            btn.className = 'auth-btn signup-btn';
            btn.textContent = `+${Number(quete.recompense) || 0} FC`;
            btn.addEventListener('click', () => accomplirQuete(quete.id, quete.lien_action));
        }

        card.appendChild(infoDiv);
        card.appendChild(btn);
        container.appendChild(card);
    });
}

async function accomplirQuete(queteId, lienAction) {
    const btn = document.getElementById(`btn-quete-${queteId}`);
    if (btn) {
        btn.disabled = true;
        btn.innerText = '⏳...';
    }

    if (typeof lienAction === 'string' && lienAction !== 'null' && (lienAction.startsWith('https://') || lienAction.startsWith('/'))) {
        window.open(lienAction, '_blank', 'noopener,noreferrer');
    }

    const { data, error } = await client.rpc('valider_quete', {
        p_pseudo: monPseudo,
        p_quete_id: queteId
    });

    if (error || (data && data.status === 'erreur')) {
        if (typeof showToast === 'function') {
            showToast(data?.message || "Erreur serveur", "error");
        }
        if (btn) {
            btn.disabled = false;
            btn.innerText = "+ FC";
        }
        return;
    }

    if (typeof showToast === 'function') {
        showToast(`✅ ${data.message}`, "info");
    }

    const fcElement = document.getElementById('global-balance-fc');
    if (fcElement) fcElement.innerText = (parseFloat(fcElement.innerText) + data.gain).toFixed(2);

    chargerQuetes();
}

// ==========================================
// 🚀 INITIALISATION
// ==========================================

// Attendre que monPseudo soit disponible via main.js
let verifConnexion = setInterval(() => {
    if (typeof monPseudo !== 'undefined' && monPseudo) {
        clearInterval(verifConnexion); 
        initialiserBonus();            
        chargerQuetes();               
    }
}, 500);