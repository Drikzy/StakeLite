let selectedMatchId = null;
let selectedPrediction = null;
let selectedOdds = 0;

function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function showParisNotice(message, type = 'info') {
    let notice = document.getElementById('paris-bottom-notice');
    if (!notice) {
        notice = document.createElement('div');
        notice.id = 'paris-bottom-notice';
        notice.style.cssText = [
            'position: fixed',
            'left: 50%',
            'bottom: 24px',
            'transform: translateX(-50%) translateY(16px)',
            'z-index: 9999',
            'max-width: min(92vw, 520px)',
            'padding: 12px 18px',
            'border-radius: 10px',
            'font-size: 20px',
            'font-weight: 600',
            'text-align: center',
            'opacity: 0',
            'pointer-events: none',
            'transition: opacity 0.2s ease, transform 0.2s ease',
            'box-shadow: 0 10px 28px rgba(0, 0, 0, 0.45)',
            'border: 1px solid rgba(255, 255, 255, 0.12)',
            'background: #18202c',
            'color: #ffffff'
        ].join(';');
        document.body.appendChild(notice);
    }

    if (type === 'error') {
        notice.style.background = '#3b161b';
        notice.style.borderColor = 'rgba(239, 68, 68, 0.55)';
        notice.style.color = '#fecaca';
    } else if (type === 'success') {
        notice.style.background = '#122b21';
        notice.style.borderColor = 'rgba(47, 191, 113, 0.55)';
        notice.style.color = '#bbf7d0';
    } else {
        notice.style.background = '#18202c';
        notice.style.borderColor = 'rgba(255, 255, 255, 0.14)';
        notice.style.color = '#ffffff';
    }

    notice.textContent = message;
    clearTimeout(notice._hideTimer);

    requestAnimationFrame(() => {
        notice.style.opacity = '1';
        notice.style.transform = 'translateX(-50%) translateY(0)';
    });

    notice._hideTimer = setTimeout(() => {
        notice.style.opacity = '0';
        notice.style.transform = 'translateX(-50%) translateY(16px)';
    }, 3500);
}

// =========================================
// 0. SYNCHRONISATION DU SOLDE
// =========================================
async function syncBalance() {
    if (typeof client === 'undefined' || !monPseudo) return;

    const { data } = await client
        .from('Joueurs')
        .select('"GoldCoins", "FreeCoins"')
        .eq('pseudo', monPseudo)
        .single();

    if (data) {
        const gcElement = document.getElementById('global-balance-gc');
        const fcElement = document.getElementById('global-balance-fc');
        if (gcElement) gcElement.innerText = (data.GoldCoins || 0).toFixed(2);
        if (fcElement) fcElement.innerText = (data.FreeCoins || 0).toFixed(2);
    }
}

// =========================================
// 1. CHARGEMENT DES MATCHS DU JOUR & LIVE
// =========================================
async function loadMatchs() {
    if (typeof client === 'undefined') {
        setTimeout(loadMatchs, 100);
        return;
    }

    const debutJour = new Date();
    debutJour.setHours(0, 0, 0, 0);

    const finJour = new Date();
    finJour.setHours(23, 59, 59, 999);

    const { data: matchs, error } = await client
        .from('Matchs')
        .select('*')
        .in('statut', ['ouvert', 'en_cours'])
        .gte('date_debut', debutJour.toISOString())
        .lte('date_debut', finJour.toISOString())
        .order('date_debut', { ascending: true });

    if (error) {
        console.error("Erreur matchs:", error.message);
        return;
    }

    const container = document.getElementById('matchs-container');
    container.innerHTML = '';

    if (!matchs || matchs.length === 0) {
        container.innerHTML = `<p style="text-align: center; color: var(--text-sec);">Aucun match prévu aujourd'hui.</p>`;
        return;
    }

    const maintenant = new Date();

    matchs.forEach(match => {
        const dateMatch = new Date(match.date_debut);
        const estExpire = maintenant >= dateMatch || match.statut !== 'ouvert';

        const options = { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' };
        const dateFormatee = dateMatch.toLocaleDateString('fr-FR', options);

        // Affichage du milieu (Score en Direct OU simple "VS")
        let middleDisplay = '';
        if (match.statut === 'en_cours') {
            middleDisplay = `
                <div style="flex: 1; text-align: center; display: flex; flex-direction: column; align-items: center;">
                    <span class="live-minute">${escapeHtml(match.minute_live || 'LIVE')}</span>
                    <span class="live-score-text">${match.score_home ?? 0} - ${match.score_away ?? 0}</span>
                </div>
            `;
        } else {
            middleDisplay = `
                <div style="flex: 1; text-align: center;">
                    <span style="color: var(--text-sec); font-size: 14px; font-weight: bold;">VS</span>
                </div>
            `;
        }

        const card = document.createElement('div');
        card.className = 'match-card';
        card.innerHTML = `
            <div class="match-header">
                <span>📅 ${dateFormatee}</span>
                <span style="color: ${estExpire ? 'var(--red)' : '#2fbf71'}">
                    ${estExpire ? '🔴 Paris clos' : '🟢 Ouvert'}
                </span>
            </div>
            
            <div class="match-teams" style="display: flex; justify-content: space-between; align-items: center;">
                <span style="flex: 1; text-align: right;">${escapeHtml(match.equipe_home)}</span>
                ${middleDisplay}
                <span style="flex: 1; text-align: left;">${escapeHtml(match.equipe_away)}</span>
            </div>

            <div class="odds-row">
                <button class="odd-btn" id="btn-${match.id}-home" onclick="selectOdd(${match.id}, 'home', ${Number(match.cote_home)})" ${estExpire ? 'disabled' : ''}>
                    ${Number(match.cote_home).toFixed(2)}
                </button>
                <button class="odd-btn" id="btn-${match.id}-nul" onclick="selectOdd(${match.id}, 'nul', ${Number(match.cote_nul)})" ${estExpire ? 'disabled' : ''}>
                    ${Number(match.cote_nul).toFixed(2)}
                </button>
                <button class="odd-btn" id="btn-${match.id}-away" onclick="selectOdd(${match.id}, 'away', ${Number(match.cote_away)})" ${estExpire ? 'disabled' : ''}>
                    ${Number(match.cote_away).toFixed(2)}
                </button>
            </div>

            <div class="bet-slip" id="slip-${match.id}" style="display: none; align-items: stretch; gap: 10px;">
                <div class="input-wrapper" style="flex: 1; margin-bottom: 0;">
                    <input type="number" id="input-${match.id}" value="100" min="1" step="1" style="margin-bottom: 0;">
                    
                    <div class="toggle-container">
                        <label class="switch-inline">
                            <input type="checkbox" id="currency-toggle-${match.id}">
                            <span class="slider-inline round"></span>
                        </label>
                        <span class="fc-text">FC</span>
                    </div>
                </div>
                <button class="main-btn green" style="width: auto; height: auto; min-height: 100%; padding: 0 22px; margin-top: 0; display: flex; align-items: center; justify-content: center;" onclick="placeBet(${match.id})">PARIER</button>
            </div>
        `;
        container.appendChild(card);
    });
}

// =========================================
// 2. GESTION DES MISES
// =========================================
function selectOdd(matchId, prediction, odds) {
    if (selectedMatchId && selectedMatchId !== matchId) {
        const oldSlip = document.getElementById(`slip-${selectedMatchId}`);
        if (oldSlip) oldSlip.style.display = 'none';
        document.querySelectorAll(`.match-card .odd-btn`).forEach(btn => btn.classList.remove('selected'));
    }

    selectedMatchId = matchId;
    selectedPrediction = prediction;
    selectedOdds = odds;

    document.getElementById(`btn-${matchId}-home`)?.classList.remove('selected');
    document.getElementById(`btn-${matchId}-nul`)?.classList.remove('selected');
    document.getElementById(`btn-${matchId}-away`)?.classList.remove('selected');

    document.getElementById(`btn-${matchId}-${prediction}`)?.classList.add('selected');
    const slip = document.getElementById(`slip-${matchId}`);
    if (slip) slip.style.display = 'flex';
}

async function placeBet(matchId) {
    if (!selectedPrediction || selectedMatchId !== matchId) {
        showParisNotice("Sélectionne d'abord une cote.", 'error');
        return;
    }

    const inputMise = document.getElementById(`input-${matchId}`);
    const bet = Number(inputMise.value);

    const isFC = document.getElementById(`currency-toggle-${matchId}`).checked;
    const monnaiePari = isFC ? 'FreeCoins' : 'GoldCoins';

    const currentGC = parseFloat(document.getElementById('global-balance-gc').innerText);
    const currentFC = parseFloat(document.getElementById('global-balance-fc').innerText);
    const soldeActuel = monnaiePari === 'GoldCoins' ? currentGC : currentFC;

    if (!Number.isInteger(bet) || bet < 1 || bet > soldeActuel) {
        showParisNotice("Mise invalide (entier requis) ou solde insuffisant.", 'error');
        return;
    }

    const { data, error } = await client.rpc('placer_pari', {
        p_pseudo: monPseudo,
        p_match_id: matchId,
        p_prediction: selectedPrediction,
        p_mise: bet,
        p_monnaie: monnaiePari
    });

    if (error || data?.status === 'erreur') {
        showParisNotice("Erreur : " + (error ? error.message : data.message), 'error');
        return;
    }

    document.getElementById(`slip-${matchId}`).style.display = 'none';
    document.getElementById(`btn-${matchId}-${selectedPrediction}`).classList.remove('selected');
    selectedMatchId = null;
    selectedPrediction = null;

    syncBalance();
    loadMyBets();

    showParisNotice(`Pari placé : ${bet} ${monnaiePari === 'GoldCoins' ? 'GC' : 'FC'}.`, 'success');
}

// =========================================
// 3. HISTORIQUE MES PARIS
// =========================================
async function loadMyBets() {
    if (!monPseudo) {
        setTimeout(loadMyBets, 200);
        return;
    }

    const { data: paris, error } = await client
        .from('Paris')
        .select(`
            id,
            prediction,
            mise,
            gain,
            statut,
            Matchs ( equipe_home, equipe_away )
        `)
        .eq('joueur_pseudo', monPseudo)
        .order('id', { ascending: false });

    if (error) {
        console.error("Erreur historique paris:", error.message);
        return;
    }

    const container = document.getElementById('my-bets-container');
    container.innerHTML = '';

    if (!paris || paris.length === 0) {
        container.innerHTML = `<p style="text-align: center; color: var(--text-sec);">Tu n'as pas encore placé de paris.</p>`;
        return;
    }

    paris.forEach(pari => {
        const homeName = pari.Matchs?.equipe_home ?? 'Domicile';
        const awayName = pari.Matchs?.equipe_away ?? 'Extérieur';

        const card = document.createElement('div');
        card.className = `bet-history-card ${pari.statut}`;
        let pronoTexte = "";
        if (pari.prediction === 'home') {
            pronoTexte = homeName;
        } else if (pari.prediction === 'nul') {
            pronoTexte = "Match Nul";
        } else if (pari.prediction === 'away') {
            pronoTexte = awayName;
        }

        let statutLabel = "En cours";
        let montantAffichage = `Mise : ${Number(pari.mise).toFixed(2)}`;

        if (pari.statut === 'gagne') {
            statutLabel = "Gagné";
            montantAffichage = `+${Number(pari.gain || 0).toFixed(2)}`;
        } else if (pari.statut === 'perdu') {
            statutLabel = "Perdu";
            montantAffichage = `-${Number(pari.mise).toFixed(2)}`;
        } else if (pari.statut === 'rembourse') {
            statutLabel = "Remboursé";
            montantAffichage = `${Number(pari.mise).toFixed(2)}`;
        }

        card.innerHTML = `
            <div class="bet-history-details">
                <div class="bet-history-teams">
                    ${escapeHtml(homeName)} vs ${escapeHtml(awayName)}
                </div>
                <div class="bet-history-meta">
                    Pronostique: <span style="color: #fff; font-weight: bold;">${escapeHtml(pronoTexte)}</span>
                </div>
            </div>
            
            <div style="text-align: right; display: flex; flex-direction: column; gap: 5px; align-items: flex-end;">
                <span class="bet-status-badge ${pari.statut}">${statutLabel}</span>
                <span style="font-weight: bold; font-size: 14px; color: ${pari.statut === 'gagne' ? 'var(--accent)' : '#fff'}">
                    ${montantAffichage}
                </span>
            </div>
        `;
        container.appendChild(card);
    });
}

setInterval(() => {
    loadMatchs();
    loadMyBets();
}, 30000);

loadMatchs();
loadMyBets();
syncBalance();