/**
 * SecurePay - Digital Wallet with Account Encryption
 */

const contactDatabase = {
    "9876543210": "Arun Kumar",
    "8887776665": "Sneha Reddy",
    "9990001112": "Vijay Singh",
    "9384543025": "Varsha",
    "9342760681": "Anu",
    "9488131447": "Kala",
    "8610015187": "Aruna",
    "8667525400": "Swetha"	
};

const ALGORITHM = 'AES-GCM';
const IV_LENGTH = 12;

// Store encrypted account and PIN separately
const secureState = { 
    cryptoKey: null, 
    ivPin: null, 
    ivAccount: null,
    encryptedPin: null,
    encryptedAccount: null 
};

const transactions = [];

const ui = {
    screens: {
        setup: document.getElementById('setup-screen'),
        payment: document.getElementById('payment-screen'),
        success: document.getElementById('success-screen'),
        history: document.getElementById('history-screen')
    },
    inputs: {
        setupPin: document.getElementById('setup-pin'),
        setupAccount: document.getElementById('setup-account'), // New
        amount: document.getElementById('payment-amount'),
        recipient: document.getElementById('recipient-name'),
        verifyPin: document.getElementById('verify-pin')
    },
    buttons: {
        setPin: document.getElementById('set-pin-btn'),
        pay: document.getElementById('pay-btn'),
        reset: document.getElementById('reset-btn')
    },
    displays: {
        successAmount: document.getElementById('success-amount'),
        successRecipient: document.getElementById('success-recipient'),
        successAccount: document.getElementById('success-account'), // New
        transactionList: document.getElementById('transaction-list'),
        bottomNav: document.getElementById('bottom-nav'),
        appContent: document.querySelector('.app-content')
    }
};

/** --- Crypto Logic --- **/
async function generateKey() {
    return await window.crypto.subtle.generateKey({ name: ALGORITHM, length: 256 }, true, ['encrypt', 'decrypt']);
}

async function encryptData(text, key) {
    const iv = window.crypto.getRandomValues(new Uint8Array(IV_LENGTH));
    const encoded = new TextEncoder().encode(text);
    const encrypted = await window.crypto.subtle.encrypt({ name: ALGORITHM, iv: iv }, key, encoded);
    return { iv, encrypted };
}

async function decryptData(encryptedData, iv, key) {
    const decryptedBuffer = await window.crypto.subtle.decrypt({ name: ALGORITHM, iv: iv }, key, encryptedData);
    return new TextDecoder().decode(decryptedBuffer);
}

/** --- Events --- **/
ui.buttons.setPin.addEventListener('click', async () => {
    const pin = ui.inputs.setupPin.value;
    const account = ui.inputs.setupAccount.value;

    if (!/^\d{4}$/.test(pin) || account.length < 5) {
        alert("Please enter a valid 4-digit PIN and Account Number");
        return;
    }

    ui.buttons.setPin.classList.add('loading');
    
    secureState.cryptoKey = await generateKey();

    // Encrypt PIN
    const pinData = await encryptData(pin, secureState.cryptoKey);
    secureState.ivPin = pinData.iv;
    secureState.encryptedPin = pinData.encrypted;

    // Encrypt Account Number
    const accountData = await encryptData(account, secureState.cryptoKey);
    secureState.ivAccount = accountData.iv;
    secureState.encryptedAccount = accountData.encrypted;

    ui.displays.bottomNav.classList.add('visible');
    ui.displays.appContent.classList.add('has-nav');
    ui.buttons.setPin.classList.remove('loading');
    showScreen('payment');
});

ui.buttons.pay.addEventListener('click', async () => {
    const amount = ui.inputs.amount.value;
    const recipient = ui.inputs.recipient.value;
    const pinInput = ui.inputs.verifyPin.value;

    if (!amount || amount <= 0) return;

    ui.buttons.pay.classList.add('loading');
    try {
        const storedPin = await decryptData(secureState.encryptedPin, secureState.ivPin, secureState.cryptoKey);
        const storedAccount = await decryptData(secureState.encryptedAccount, secureState.ivAccount, secureState.cryptoKey);

        if (pinInput === storedPin) {
            const entry = {
                recipient: recipient || 'Self',
                amount: parseFloat(amount).toLocaleString('en-IN'),
                date: new Date().toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
            };
            transactions.unshift(entry);
            renderHistory();

            ui.displays.successAmount.textContent = `₹${entry.amount}`;
            ui.displays.successRecipient.textContent = `To: ${entry.recipient}`;
            ui.displays.successAccount.textContent = `From Account: ****${storedAccount.slice(-4)}`; // Only show last 4
            showScreen('success');
        } else {
            alert("Incorrect PIN!");
        }
    } catch (e) { 
        console.error("Decryption failed", e); 
    } finally {
        ui.buttons.pay.classList.remove('loading');
    }
});

// Helper Navigation & Lookup functions remain same as your original
ui.inputs.recipient.addEventListener('input', (e) => {
    const val = e.target.value.trim();
    if (contactDatabase[val]) {
        e.target.value = contactDatabase[val];
        e.target.style.borderColor = "#34d399"; 
        setTimeout(() => e.target.style.borderColor = "", 1000);
    }
});

function renderHistory() {
    if (transactions.length === 0) {
        ui.displays.transactionList.innerHTML = '<div class="empty-state">No transactions yet.</div>';
        return;
    }
    ui.displays.transactionList.innerHTML = transactions.map(t => `
        <div class="transaction-item">
            <div class="t-details">
                <div class="t-title">${t.recipient}</div>
                <div class="t-date">${t.date}</div>
            </div>
            <div class="t-amount minus">-₹${t.amount}</div>
        </div>
    `).join('');
}

function showScreen(screenId) {
    Object.values(ui.screens).forEach(s => {
        s.classList.remove('active');
        setTimeout(() => { if(s.id !== `${screenId}-screen`) s.style.display = 'none'; }, 100);
    });
    const target = ui.screens[screenId];
    setTimeout(() => {
        target.style.display = 'block';
        setTimeout(() => target.classList.add('active'), 50);
    }, 110);
    document.querySelectorAll('.nav-item').forEach(btn => btn.classList.toggle('active', btn.dataset.target === screenId));
}

document.querySelectorAll('.nav-item').forEach(btn => btn.addEventListener('click', () => showScreen(btn.dataset.target)));
ui.buttons.reset.addEventListener('click', () => {
    ui.inputs.amount.value = '';
    ui.inputs.recipient.value = '';
    ui.inputs.verifyPin.value = '';
    showScreen('payment');
});