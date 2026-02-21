/**
 * DILON - Signal Analysis System Logic
 * Designed for Professional Trading
 */

const CONFIG = {
    pairs: [
        { id: 'eurusd', name: 'EUR/USD', price: 1.0854, volatility: 0.0001 },
        { id: 'gbpusd', name: 'GBP/USD', price: 1.2642, volatility: 0.00015 },
        { id: 'audusd', name: 'AUD/USD', price: 0.6521, volatility: 0.00012 },
        { id: 'usdjpy', name: 'USD/JPY', price: 149.85, volatility: 0.02 },
        { id: 'btcusd', name: 'BTC/USD (OTC)', price: 52430.5, volatility: 5.0 },
    ],
    updateInterval: 2000,
    chartPoints: 20
};

let currentState = {
    activePair: CONFIG.pairs[0],
    activeTimeframe: '1M',
    history: [],
    chartInstance: null,
    prices: [],
    analysisTimeout: null,
    user: JSON.parse(localStorage.getItem('user'))
};

// --- Tab Navigation ---
function showTab(tabId) {
    document.querySelectorAll('.content-section').forEach(sec => sec.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));

    const targetSection = document.getElementById(`${tabId}-section`);
    if (targetSection) targetSection.classList.add('active');

    const navItem = document.querySelector(`.nav-item[data-tab="${tabId}"]`);
    if (navItem) navItem.classList.add('active');

    if (tabId === 'history') updateFullHistory();
    if (tabId === 'signals') updateActiveSignals();
}

function updateFullHistory() {
    const tbody = document.getElementById('fullHistoryBody');
    if (!tbody || !currentState.history.length) return;

    tbody.innerHTML = currentState.history.map(item => `
        <tr>
            <td>${item.time}</td>
            <td>${item.pair}</td>
            <td class="${item.type === 'BUY' ? 'text-success' : 'text-danger'}">${item.type}</td>
            <td>${item.price.toFixed(5)}</td>
           <td><span class="badge ${item.result === 'WIN' ? 'badge-success' : 'badge-danger'}">${item.result || 'Pending'}</span></td>
        </tr>
    `).join('');
}

function updateActiveSignals() {
    const container = document.getElementById('fullSignalsList');
    if (!container) return;

    // Simulation of signals list (since we only have one active signal logic currently)
    // In future, this would iterate over multiple active signals
    container.innerHTML = `
        <div class="card signal-card-mini">
            <div class="mini-header">
                <h4>${currentState.activePair.name}</h4>
                <span class="badge badge-warning">Active</span>
            </div>
            <div class="mini-body">
                <p>Waiting for next signal...</p>
            </div>
        </div>
    `;
}

// --- Auth Check ---
const checkAuth = () => {
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = '/auth.html';
        return false;
    }
    return true;
};

// --- Initialization ---
const initApp = () => {
    if (!checkAuth()) return;
    try {
        initClock();
        initChart();
        updateUserProfile();
        startMarketSimulation();
        setupEventListeners();
        setTimeout(hideLoader, 1000);
        setTimeout(analyzeMarket, 2000);
    } catch (error) {
        console.error("Initialization error:", error);
        hideLoader();
    }
};

const updateUserProfile = () => {
    const user = currentState.user;
    if (user) {
        const userNameDisplays = document.querySelectorAll('.user-name, #userNameDisplay');
        userNameDisplays.forEach(el => el.textContent = user.name || 'بەکارهێنەر');

        const avatarEls = document.querySelectorAll('.user-avatar, #userAvatar, #settingsAvatar');
        avatarEls.forEach(el => {
            if (user.avatar) {
                el.style.backgroundImage = `url(${user.avatar})`;
                el.style.backgroundSize = 'cover';
                el.innerHTML = '';
            } else {
                el.style.backgroundImage = `url('https://cdn-icons-png.flaticon.com/512/149/149071.png')`;
                el.style.backgroundSize = 'cover';
            }
        });

        const nameInput = document.getElementById('settingsName');
        const emailInput = document.getElementById('settingsEmail');
        if (nameInput) nameInput.value = user.name || '';
        if (emailInput) emailInput.value = user.email || '';
    }
};

const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/auth.html';
};

initApp();

function hideLoader() {
    const loader = document.getElementById('loader');
    if (loader) {
        loader.style.opacity = '0';
        loader.style.pointerEvents = 'none';
        setTimeout(() => {
            loader.style.display = 'none';
            loader.classList.add('hidden');
        }, 400);
    }
}

var loaderEl = document.getElementById('loader');
if (loaderEl) {
    loaderEl.addEventListener('click', hideLoader);
}

function initClock() {
    const timeEl = document.getElementById('currentTime');
    setInterval(() => {
        const now = new Date();
        timeEl.textContent = now.toLocaleTimeString('en-GB');
    }, 1000);
}


function initChart() {
    const ctx = document.getElementById('miniChart').getContext('2d');
    const gradient = ctx.createLinearGradient(0, 0, 0, 300);
    gradient.addColorStop(0, 'rgba(0, 255, 136, 0.2)');
    gradient.addColorStop(1, 'rgba(0, 255, 136, 0)');

    currentState.chartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: Array(CONFIG.chartPoints).fill(''),
            datasets: [{
                label: 'Price',
                data: Array(CONFIG.chartPoints).fill(currentState.activePair.price),
                borderColor: '#00ff88',
                borderWidth: 2,
                pointRadius: 0,
                fill: true,
                backgroundColor: gradient,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                x: { display: false },
                y: {
                    grid: { color: 'rgba(255,255,255,0.05)' },
                    ticks: { color: '#a0a6b1', font: { size: 10 } }
                }
            },
            animation: { duration: 800 }
        }
    });

    for (let i = 0; i < CONFIG.chartPoints; i++) {
        currentState.prices.push(currentState.activePair.price);
    }
}

function startMarketSimulation() {
    setInterval(() => {
        const pair = currentState.activePair;
        const change = (Math.random() - 0.5) * pair.volatility * 2;
        pair.price += change;
        updatePriceUI(pair);
        updateChart(pair.price);
        const listPrice = document.getElementById(`list-price-${pair.id}`);
        if (listPrice) listPrice.textContent = pair.price.toFixed(5);
    }, CONFIG.updateInterval);
}

function updatePriceUI(pair) {
    const priceEl = document.querySelector('.price-val');
    const changeEl = document.querySelector('.price-change');
    const oldPrice = parseFloat(priceEl.textContent);
    priceEl.textContent = pair.price.toFixed(5);
    const diff = pair.price - oldPrice;
    if (diff > 0) {
        changeEl.className = 'price-change positive';
        changeEl.textContent = `+${diff.toFixed(5)}`;
    } else {
        changeEl.className = 'price-change negative';
        changeEl.textContent = `${diff.toFixed(5)}`;
    }
}

function updateChart(price) {
    if (!currentState.chartInstance) return;
    const data = currentState.chartInstance.data.datasets[0].data;
    data.shift();
    data.push(price);
    currentState.chartInstance.update('none');
}

// --- Signal Logic ---
function debouncedAnalyzeMarket() {
    if (currentState.analysisTimeout) clearTimeout(currentState.analysisTimeout);
    currentState.analysisTimeout = setTimeout(analyzeMarket, 500);
}

function analyzeMarket() {
    const actionLabel = document.querySelector('.action-label');
    const actionIcon = document.querySelector('.action-icon');
    const activeSignal = document.getElementById('activeSignal');

    actionLabel.textContent = "خەریکی شیکاری بازاڕە...";
    actionIcon.innerHTML = `<i class="fas fa-sync fa-spin"></i>`;
    activeSignal.style.boxShadow = "none";

    setTimeout(() => {
        // Advanced AI Logic Simulation
        // Instead of pure random, we look at the last few prices to determine trend
        const recentPrices = currentState.chartInstance.data.datasets[0].data.slice(-10);
        const avgPrice = recentPrices.reduce((a, b) => a + b, 0) / recentPrices.length;
        const currentPrice = recentPrices[recentPrices.length - 1];

        // Simple RSI simulation
        const rsi = Math.floor(Math.random() * 40) + (currentPrice > avgPrice ? 40 : 20);

        let kurdishTrend = "";
        let action = "";
        let color = "";
        let icon = "";
        let kurdishAction = "";

        if (rsi < 45) {
            action = "BUY";
            color = "#00ff88";
            icon = "fa-arrow-trend-up";
            kurdishAction = "کڕین (BUY)";
            kurdishTrend = "بازاڕ لە دۆخی بەرزبوونەوەیەکی بەهێزدایە (Strong Uptrend). ئاماژەکان پیشانی دەدەن کە کڕیاران کۆنتڕۆڵی بازاڕیان کردووە.";
        } else if (rsi > 55) {
            action = "SELL";
            color = "#ff4d4d";
            icon = "fa-arrow-trend-down";
            kurdishAction = "فرۆشتن (SELL)";
            kurdishTrend = "بازاڕ لە دۆخی دابەزینێکی بەردەوامدایە (Steady Downtrend). باشترە وریای پاشەکشەی نرخ بیت و ئامادەکاری بۆ فرۆشتن بکەیت.";
        } else {
            document.getElementById('trendText').textContent = "بازاڕ لە دۆخێکی جێگیردایە (Sideways). چاوەڕوانی ئاماژەیەک بن بۆ دیاریکردنی ئاڕاستەی نوێ.";
            setTimeout(analyzeMarket, 3000);
            return;
        }

        document.getElementById('trendText').textContent = kurdishTrend;
        applySignal(action, kurdishAction, color, icon, rsi);
    }, 1500);
}

function applySignal(type, kurdishText, color, icon, rsi) {
    const actionLabel = document.querySelector('.action-label');
    const actionIcon = document.querySelector('.action-icon');
    const activeSignal = document.getElementById('activeSignal');
    const entryEl = document.getElementById('entryTime');
    const expiryEl = document.getElementById('expiryTime');
    const confidenceProgress = document.getElementById('confidenceLevel');

    document.getElementById('rsiValue').textContent = rsi;
    document.getElementById('trendText').textContent = rsi < 50 ? "بازاڕ لە دۆخی کڕیندایە." : "بازاڕ لە دۆخی فرۆشتندایە.";

    actionLabel.textContent = kurdishText;
    actionLabel.style.color = color;
    actionIcon.innerHTML = `<i class="fas ${icon}" style="color: ${color}"></i>`;
    activeSignal.style.boxShadow = `0 0 20px -5px ${color}`;

    const now = new Date();
    const h = parseInt(document.getElementById('hVal').textContent);
    const m = parseInt(document.getElementById('mVal').textContent);
    const s = parseInt(document.getElementById('sVal').textContent);
    let duration = (h * 3600 + m * 60 + s) * 1000;
    if (duration === 0) duration = 60000;

    const expiry = new Date(now.getTime() + duration);
    entryEl.textContent = now.toLocaleTimeString('en-GB');
    expiryEl.textContent = expiry.toLocaleTimeString('en-GB');

    const conf = 80 + Math.floor(Math.random() * 18);
    confidenceProgress.style.width = `${conf}%`;
    confidenceProgress.style.backgroundColor = color;

    addToHistory(currentState.activePair.name, type, true);
}

function addToHistory(pair, type, win) {
    const historyList = document.getElementById('signalHistory');
    const time = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    const item = document.createElement('div');
    item.className = `history-item ${win ? '' : 'loss'} animate-fade-in`;
    item.innerHTML = `
        <span class="h-time">${time}</span>
        <span class="h-pair">${pair}</span>
        <span class="h-result ${win ? 'win' : 'loss'}">${type === 'BUY' ? 'کڕین' : 'فرۆشتن'}</span>
    `;
    if (historyList.firstChild) historyList.insertBefore(item, historyList.firstChild);
    else historyList.appendChild(item);
    if (historyList.children.length > 10) historyList.removeChild(historyList.lastChild);
}

function switchPair(id) {
    const pair = CONFIG.pairs.find(p => p.id === id);
    if (!pair) return;

    currentState.activePair = pair;

    // 1. Update side list styling
    document.querySelectorAll('.pair-item').forEach(item => {
        item.classList.remove('active');
        if (item.textContent.includes(pair.name)) item.classList.add('active');
    });

    // 2. Sync with Top Bar UI
    const topBarText = document.getElementById('activePairText');
    if (topBarText) topBarText.innerText = pair.name;

    const mainTitle = document.querySelector('.pair-main span');
    if (mainTitle) mainTitle.innerText = pair.name;

    // 3. Update Chart
    if (currentState.chartInstance) {
        currentState.prices = Array(CONFIG.chartPoints).fill(pair.price);
        currentState.chartInstance.data.datasets[0].data = [...currentState.prices];
        currentState.chartInstance.update();
    }

    // 4. TRIGGER AI ANALYSIS
    console.log(`Side List triggered analysis for: ${pair.name}`);
    debouncedAnalyzeMarket();
}

function setupEventListeners() {
    document.querySelectorAll('.nav-item').forEach(item => {
        item.onclick = () => {
            document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
            item.classList.add('active');
        };
    });

    const updateVal = (id, delta, max) => {
        const el = document.getElementById(id);
        let val = parseInt(el.textContent) + delta;
        if (val < 0) val = max;
        if (val > max) val = 0;
        el.textContent = val.toString().padStart(2, '0');
        debouncedAnalyzeMarket();
    };

    document.getElementById('hPlus').onclick = () => updateVal('hVal', 1, 23);
    document.getElementById('hMinus').onclick = () => updateVal('hVal', -1, 23);
    document.getElementById('mPlus').onclick = () => updateVal('mVal', 1, 59);
    document.getElementById('mMinus').onclick = () => updateVal('mVal', -1, 59);
    document.getElementById('sPlus').onclick = () => updateVal('sVal', 1, 59);
    document.getElementById('sMinus').onclick = () => updateVal('sVal', -1, 59);

    document.querySelectorAll('.p-btn').forEach(btn => {
        btn.onclick = () => {
            document.querySelectorAll('.p-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const val = btn.dataset.val;
            let h = 0, m = 0, s = 0;
            if (val.endsWith('H')) h = parseInt(val);
            else if (val.endsWith('M')) m = parseInt(val);
            else if (val.endsWith('S')) s = parseInt(val);
            document.getElementById('hVal').textContent = h.toString().padStart(2, '0');
            document.getElementById('mVal').textContent = m.toString().padStart(2, '0');
            document.getElementById('sVal').textContent = s.toString().padStart(2, '0');
            const panel = document.getElementById('timerPanel');
            if (panel) panel.classList.remove('open');
            debouncedAnalyzeMarket();
        };
    });

    const toggleBtn = document.getElementById('timerToggle');
    const panel = document.getElementById('timerPanel');
    if (toggleBtn && panel) {
        toggleBtn.onclick = (e) => {
            e.stopPropagation();
            panel.classList.toggle('open');
        };
        document.addEventListener('click', (e) => {
            if (!panel.contains(e.target) && e.target !== toggleBtn) {
                panel.classList.remove('open');
            }
        });
    }
}

//* --- COMPREHENSIVE ASSET LIST (POCKET OPTION STYLE) --- */
const allAssets = [
    // Currencies (Matching Screenshot 1)
    { name: 'AED/CNY OTC', payout: '+92%', cat: 'currencies', isFav: false },
    { name: 'AUD/CAD OTC', payout: '+92%', cat: 'currencies', isFav: false },
    { name: 'AUD/USD OTC', payout: '+92%', cat: 'currencies', isFav: false },
    { name: 'BHD/CNY OTC', payout: '+92%', cat: 'currencies', isFav: false },
    { name: 'CAD/CHF OTC', payout: '+92%', cat: 'currencies', isFav: false },
    { name: 'CAD/JPY OTC', payout: '+92%', cat: 'currencies', isFav: false },
    { name: 'CHF/JPY OTC', payout: '+92%', cat: 'currencies', isFav: false },
    { name: 'EUR/CHF OTC', payout: '+92%', cat: 'currencies', isFav: false },
    { name: 'EUR/GBP OTC', payout: '+92%', cat: 'currencies', isFav: false },
    { name: 'EUR/JPY OTC', payout: '+92%', cat: 'currencies', isFav: false },
    { name: 'EUR/RUB OTC', payout: '+92%', cat: 'currencies', isFav: false },
    { name: 'EUR/TRY OTC', payout: '+92%', cat: 'currencies', isFav: false },
    { name: 'EUR/USD OTC', payout: '+92%', cat: 'currencies', isFav: true },

    // Crypto
    { name: 'BTC/USD (OTC)', payout: '+85%', cat: 'crypto', flag: 'https://cdn-icons-png.flaticon.com/512/5968/5968260.png' },
    { name: 'ETH/USD (OTC)', payout: '+82%', cat: 'crypto', flag: 'https://cdn-icons-png.flaticon.com/512/7016/7016523.png' },

    // Commodities
    { name: 'Gold (XAU/USD)', payout: '+88%', cat: 'commodities', flag: 'https://cdn-icons-png.flaticon.com/512/272/272525.png' },
    { name: 'Brent Crude Oil', payout: '+75%', cat: 'commodities', flag: 'https://cdn-icons-png.flaticon.com/512/272/272525.png' },

    // Stocks
    { name: 'Apple Inc.', payout: '+75%', cat: 'stocks', flag: 'https://cdn-icons-png.flaticon.com/512/161/161836.png' },
    { name: 'Google (Alphabet)', payout: '+72%', cat: 'stocks', flag: 'https://cdn-icons-png.flaticon.com/512/270/270260.png' },

    // Indices
    { name: 'S&P 500', payout: '+65%', cat: 'indices', flag: 'https://flagcdn.com/w40/us.png' },
    { name: 'NASDAQ 100', payout: '+68%', cat: 'indices', flag: 'https://flagcdn.com/w40/us.png' }
];

let currentCategory = 'all';

function initAssetPicker() {
    const trigger = document.getElementById('assetTrigger');
    const picker = document.getElementById('assetPicker');
    const list = document.getElementById('fullAssetList');
    const search = document.getElementById('assetSearchInput');
    const catBtns = document.querySelectorAll('.cat-btn');

    if (!trigger || !picker) return;

    // Toggle Dropdown
    trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        picker.classList.toggle('active');
    });

    // Close on click outside
    document.addEventListener('click', (e) => {
        if (!picker.contains(e.target) && !trigger.contains(e.target)) {
            picker.classList.remove('active');
        }
    });

    // Category Filter
    catBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            catBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentCategory = btn.dataset.cat;
            renderAssets();
        });
    });

    // Search
    search.addEventListener('input', renderAssets);

    // Initial Render
    renderAssets();
}

const currencyFlags = {
    'EUR': 'eu', 'USD': 'us', 'GBP': 'gb', 'JPY': 'jp', 'AUD': 'au',
    'CAD': 'ca', 'CHF': 'ch', 'NZD': 'nz', 'RUB': 'ru', 'TRY': 'tr',
    'CNY': 'cn', 'BHD': 'bh', 'AED': 'ae'
};

function renderAssets() {
    const list = document.getElementById('fullAssetList');
    const searchTerm = document.getElementById('assetSearchInput').value.toLowerCase();

    const filtered = allAssets.filter(asset => {
        const matchesCat = currentCategory === 'favorites' ? asset.isFav : (currentCategory === 'all' || asset.cat === currentCategory);
        const matchesSearch = asset.name.toLowerCase().includes(searchTerm);
        return matchesCat && matchesSearch;
    });

    list.innerHTML = filtered.map(asset => {
        // Handle dual flags for currencies like EUR/USD
        let flagsHTML = '';
        if (asset.cat === 'currencies' && asset.name.includes('/')) {
            const parts = asset.name.split(' ')[0].split('/');
            const f1 = currencyFlags[parts[0]] || 'us';
            const f2 = currencyFlags[parts[1]] || 'us';
            flagsHTML = `
                <div class="dual-flags">
                    <div class="flag-1" style="background-image: url('https://flagcdn.com/w40/${f1}.png')"></div>
                    <div class="flag-2" style="background-image: url('https://flagcdn.com/w40/${f2}.png')"></div>
                </div>
            `;
        } else {
            const countryCode = asset.flag ? asset.flag.split('/').pop().split('.')[0] : 'us';
            flagsHTML = `<div class="asset-flag" style="background-image: url('https://flagcdn.com/w40/${countryCode}.png'); width: 24px; height: 24px; border-radius: 50%; background-size: cover;"></div>`;
        }

        return `
            <div class="asset-item ${asset.name.includes('EUR/USD') ? 'active' : ''}" onclick="selectAsset('${asset.name}', '${asset.payout}')">
                <i class="fas fa-star star-icon ${asset.isFav ? 'active' : ''}" onclick="toggleFav(event, '${asset.name}')"></i>
                <div class="asset-visuals">${flagsHTML}</div>
                <span class="asset-name">${asset.name}</span>
                <span class="asset-payout">${asset.payout}</span>
            </div>
        `;
    }).join('');
}

window.toggleFav = (e, name) => {
    e.stopPropagation();
    const asset = allAssets.find(a => a.name === name);
    if (asset) {
        asset.isFav = !asset.isFav;
        renderAssets();
    }
};

window.selectAsset = (name, payout) => {
    // 1. Update UI Text (Top Bar)
    const activeText = document.getElementById('activePairText');
    if (activeText) activeText.innerText = name;

    // Update main card name
    const mainTitle = document.getElementById('activePairName');
    if (mainTitle) mainTitle.innerText = name;

    // Close picker
    const picker = document.getElementById('assetPicker');
    if (picker) picker.classList.remove('active');

    // 2. Update Current State & Simulation
    let pair = CONFIG.pairs.find(p => name.includes(p.name.split(' ')[0]));
    if (!pair) {
        pair = {
            id: name.toLowerCase().replace(/[^a-z]/g, ''),
            name: name,
            price: name.includes('BTC') ? 52000 : (name.includes('JPY') ? 150 : 1.08),
            volatility: name.includes('BTC') ? 10 : 0.001
        };
    }

    currentState.activePair = pair;

    // 3. Update Chart to match new pair
    if (currentState.chartInstance) {
        currentState.prices = Array(CONFIG.chartPoints).fill(pair.price);
        currentState.chartInstance.data.datasets[0].data = [...currentState.prices];
        currentState.chartInstance.update();
    }

    // 4. AUTO-START ANALYSIS
    console.log(`Starting analysis for: ${name}`);
    if (typeof analyzeMarket === 'function') {
        analyzeMarket();
    }
};

// --- Initialize Tab Navigation ---
document.addEventListener('DOMContentLoaded', () => {
    initAssetPicker();
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            const tabId = item.getAttribute('data-tab');
            if (tabId) {
                console.log(`Tab clicked: ${tabId}`);
                showTab(tabId);
            }
        });
    });

    // Default tab
    showTab('dashboard');

    // --- Profile Image Handling ---
    const avatarInput = document.getElementById('avatarUpload');
    const userAvatar = document.getElementById('userAvatar');
    const settingsAvatar = document.getElementById('settingsAvatar');
    const userNameDisplay = document.getElementById('userNameDisplay');
    const settingsName = document.getElementById('settingsName');
    const settingsEmail = document.getElementById('settingsEmail');
    const saveBtn = document.getElementById('saveProfileBtn');

    let tempAvatarBase64 = null; // Store temp image before saving

    // Load User Info
    let user = JSON.parse(localStorage.getItem('user'));
    if (user) {
        if (userNameDisplay) userNameDisplay.textContent = user.name;
        if (settingsName) settingsName.value = user.name;
        if (settingsEmail) settingsEmail.value = user.email;
    }

    // Load Saved Avatar
    const savedAvatar = localStorage.getItem('userAvatarImage');
    if (savedAvatar) {
        if (userAvatar) userAvatar.style.backgroundImage = `url(${savedAvatar})`;
        if (settingsAvatar) settingsAvatar.style.backgroundImage = `url(${savedAvatar})`;
    }

    // Preview Image Logic (Changed from Auto-Save)
    if (avatarInput) {
        avatarInput.addEventListener('change', function (e) {
            const file = e.target.files[0];
            if (file) {
                if (file.size > 2 * 1024 * 1024) {
                    alert('قەبارەی وێنەکە زۆر گەورەیە (Max 2MB).');
                    return;
                }

                const reader = new FileReader();
                reader.onload = function (event) {
                    tempAvatarBase64 = event.target.result;
                    // Only update settings preview
                    if (settingsAvatar) settingsAvatar.style.backgroundImage = `url(${tempAvatarBase64})`;
                };
                reader.readAsDataURL(file);
            }
        });
    }

    // Profile Manual Save
    const saveProfileBtn = document.getElementById('saveProfileBtn');
    if (saveProfileBtn) {
        saveProfileBtn.addEventListener('click', async () => {
            const nameInput = document.getElementById('settingsName');
            const avatarPreview = document.getElementById('settingsAvatar');
            const token = localStorage.getItem('token');

            const newName = nameInput.value.trim();
            // Get base64 string from background-image
            let newAvatar = avatarPreview.style.backgroundImage;
            if (newAvatar && newAvatar.startsWith('url("data:image')) {
                newAvatar = newAvatar.slice(5, -2); // Remove url("...")
            } else if (newAvatar && newAvatar.includes('flaticon.com')) {
                newAvatar = null; // Don't save default icon URL back to DB
            }

            try {
                const res = await fetch('/api/auth/profile', {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({ name: newName, avatar: newAvatar })
                });

                const data = await res.json();
                if (data.success) {
                    // Update Local Storage
                    localStorage.setItem('userName', newName);
                    if (newAvatar) localStorage.setItem('userAvatar', newAvatar);

                    alert('زانیارییەکان بە سەرکەوتوویی پاشەکەوت کران ✅');
                    syncProfileUI();
                } else {
                    alert('کێشەیەک ڕوویدا لە کاتی پاشەکەوتکردن');
                }
            } catch (error) {
                console.error('Save error:', error);
                alert('ناتوانرێت پەیوەندی بە سێرڤەرەوە بکرێت');
            }
        });
    }

    // --- Notification System ---
    const notifBell = document.getElementById('notifBell');
    const notifDropdown = document.getElementById('notifDropdown');
    const notifBadge = document.getElementById('notifBadge');

    // Toggle Dropdown
    if (notifBell) {
        notifBell.addEventListener('click', (e) => {
            if (e.target.closest('.notif-dropdown')) return; // Don't close if clicking inside
            notifDropdown.classList.toggle('active');
            if (notifDropdown.classList.contains('active')) {
                fetchNotifications();
            }
        });

        // Close when clicking outside
        document.addEventListener('click', (e) => {
            if (!notifBell.contains(e.target)) {
                notifDropdown.classList.remove('active');
            }
        });
    }

    // Initial fetch
    fetchNotifications();
    // Poll every 30 seconds
    setInterval(fetchNotifications, 30000);
});

// Fetch Notifications
async function fetchNotifications() {
    try {
        const token = localStorage.getItem('token');
        if (!token) return;

        const res = await fetch('/api/notifications', {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        // Check content type before parsing
        const contentType = res.headers.get("content-type");
        if (contentType && contentType.indexOf("application/json") !== -1) {
            const data = await res.json();
            if (data.success) {
                updateNotificationUI(data.notifications);
            }
        } else {
            console.warn("⚠️ API Failure: Server returned HTML instead of JSON.");
            alert("تکایە سێرڤەرەکە Restart بکە! گۆڕانکارییەکان هێشتا چالاک نەکراون.");
        }
    } catch (error) {
        console.error('Fetch notification error:', error);
    }
}

// Update Notification UI
function updateNotificationUI(notifications) {
    const list = document.getElementById('notifList');
    const badge = document.getElementById('notifBadge');

    if (!list) return;

    // Count unread
    const unreadCount = notifications.filter(n => !n.is_read).length;

    if (badge) {
        badge.innerText = unreadCount;
        badge.style.display = unreadCount > 0 ? 'flex' : 'none';

        // Add pulse animation if there are unread
        if (unreadCount > 0) badge.classList.add('pulse');
        else badge.classList.remove('pulse');
    }

    if (notifications.length === 0) {
        list.innerHTML = `
            <div class="empty-notif">
                <p>هیچ ئاگادارکردنەوەیەک نییە</p>
            </div>
        `;
        return;
    }

    list.innerHTML = notifications.map(n => `
        <div class="notif-item ${n.is_read ? '' : 'unread'}" onclick="openNotificationModal('${encodeURIComponent(JSON.stringify(n))}')">
            <div class="notif-icon">
                <i class="fas fa-bullhorn"></i>
            </div>
            <div class="notif-content">
                <div class="notif-title">${n.title}</div>
                <div class="notif-time">${new Date(n.created_at).toLocaleString('ar-IQ')}</div>
            </div>
            ${!n.is_read ? '<div class="unread-dot"></div>' : ''}
        </div>
    `).join('');
}

// Open Notification Modal
window.openNotificationModal = (notifString) => {
    try {
        const notif = JSON.parse(decodeURIComponent(notifString));

        document.getElementById('modalNotifTitle').innerText = notif.title;
        document.getElementById('modalNotifDate').innerText = new Date(notif.created_at).toLocaleString('ar-IQ');
        document.getElementById('modalNotifMessage').innerText = notif.message; // Use innerText for security, styled with white-space: pre-wrap

        const modal = document.getElementById('notificationModal');
        modal.style.display = 'flex';
        setTimeout(() => modal.classList.add('active'), 10);

        // Mark as read (optimistically)
        if (!notif.is_read) {
            markAsRead(notif.id);
        }
    } catch (e) {
        console.error("Error opening notification", e);
    }
};

window.closeNotificationModal = () => {
    const modal = document.getElementById('notificationModal');
    modal.classList.remove('active');
    setTimeout(() => modal.style.display = 'none', 300);
    // Refresh notifications to update badge
    fetchNotifications();
};

async function markAsRead(id) {
    try {
        const token = localStorage.getItem('token');
        await fetch(`/api/notifications/${id}/read`, {
            method: 'PUT',
            headers: { 'Authorization': `Bearer ${token}` }
        });
    } catch (e) { console.error(e); }
}

/* --- PROFILE MANAGEMENT --- */
document.addEventListener('DOMContentLoaded', () => {
    const avatarUpload = document.getElementById('avatarUpload');
    const saveProfileBtn = document.getElementById('saveProfileBtn');

    if (avatarUpload) {
        avatarUpload.addEventListener('change', function (e) {
            const file = e.target.files[0];
            if (!file) return;

            if (file.size > 2 * 1024 * 1024) {
                alert('وێنەکە نابێت لە ٢ مێگابایت گەورەتر بێت');
                return;
            }

            const reader = new FileReader();
            reader.onload = function (event) {
                const base64Image = event.target.result;
                // Update preview
                const settingsAvatar = document.getElementById('settingsAvatar');
                if (settingsAvatar) settingsAvatar.style.backgroundImage = `url(${base64Image})`;

                // Store temporarily in currentState (won't persist until Save clicked)
                currentState.tempAvatar = base64Image;
            };
            reader.readAsDataURL(file);
        });
    }

    if (saveProfileBtn) {
        saveProfileBtn.addEventListener('click', async () => {
            const newName = document.getElementById('settingsName').value.trim();
            const avatar = currentState.tempAvatar || (currentState.user ? currentState.user.avatar : null);

            if (!newName) {
                alert('تکایە ناوێک بنووسە');
                return;
            }

            try {
                const token = localStorage.getItem('token');
                const res = await fetch('/api/auth/profile', {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({ name: newName, avatar: avatar })
                });

                const data = await res.json();
                if (data.success) {
                    // Update local storage and current state
                    const updatedUser = { ...currentState.user, name: newName, avatar: avatar };
                    localStorage.setItem('user', JSON.stringify(updatedUser));
                    currentState.user = updatedUser;

                    // Update UI
                    updateUserProfile();
                    alert('بەرگەکە بە سەرکەوتوویی پاشەکەوت کرا ✅');
                } else {
                    alert(data.message || 'هەڵەیەک ڕوویدا');
                }
            } catch (error) {
                console.error('Update profile error:', error);
                alert('کێشەیەکی پەیوەندی هەیە');
            }
        });
    }
});
