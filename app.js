const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require("@whiskeysockets/baileys");
const pino = require('pino');
const express = require('express');
const qrcode = require('qrcode-terminal');

const app = express();
app.use(express.json());

// --- PENJAGA PINTU (MIDDLEWARE) ---
const checkApiKey = (req, res, next) => {
    const apiKey = req.header('x-api-key'); 
    if (apiKey === 'NEXX-2026-PASSWORD') { 
        next(); 
    } else {
        res.status(401).json({ status: 'error', message: 'API Key salah atau tidak ada!' });
    }
};

let sock;

async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState('auth_info');
    sock = makeWASocket({
        auth: state,
        logger: pino({ level: 'silent' }),
        browser: ["NEXX WA Gateway", "Chrome", "1.0.0"]
    });

    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect, qr } = update;
        if (qr) qrcode.generate(qr, { small: true });
        if (connection === 'close') {
            const shouldReconnect = lastDisconnect.error?.output?.statusCode !== DisconnectReason.loggedOut;
            if (shouldReconnect) startBot();
        } else if (connection === 'open') {
            console.log('=== NEXX WA GATEWAY TERHUBUNG ===');
        }
    });
    sock.ev.on('creds.update', saveCreds);
}

// --- ROUTE KIRIM PESAN (DENGAN PENJAGA) ---
app.post('/api/send', checkApiKey, async (req, res) => {
    const { number, message } = req.body;
    try {
        await sock.sendMessage(number + '@s.whatsapp.net', { text: message });
        res.json({ status: 'success', message: 'Terkirim' });
    } catch (err) {
        res.status(500).json({ status: 'error', message: 'Gagal kirim' });
    }
});

app.listen(3000, () => console.log("Server Aktif di Port 3000"));

// --- INI YANG TADI HILANG ---
startBot();