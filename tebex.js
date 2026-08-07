const https = require('https');

const PRIVATE_KEY = process.env.TEBEX_PRIVATE_KEY;
const API_URL = 'https://plugin.tebex.io/gift-cards';

const postData = JSON.stringify({
    amount: 30.00,  // Docs: "amount" field, numeric
    note: 'ApexCore Crate $10 Test Voucher'
    // No currency—auto-uses store default (USD/GBP from dashboard)
});

const options = {
    hostname: 'plugin.tebex.io',
    port: 443,
    path: '/gift-cards',
    method: 'POST',
    headers: {
        'X-Tebex-Secret': PRIVATE_KEY,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
    }
};

const req = https.request(options, (res) => {
    console.log(`Status: ${res.statusCode}`);
    let response = '';
    res.on('data', (d) => response += d);
    res.on('end', () => {
        console.log('Response:', response);
        try {
            const json = JSON.parse(response);
            if (res.statusCode === 201) {
                console.log('✅ VOUCHER CREATED!');
                console.log('Code:', json.data.code);
                console.log('Starting Balance:', json.data.balance.starting);
                console.log('Currency:', json.data.balance.currency);
                console.log('Redeem: https://apex.tebex.io/redeem?code=' + json.data.code);
            } else {
                console.log('❌ Error:', json.error_message || json);
            }
        } catch (e) {
            console.log('Parse Error:', response);
        }
    });
});

req.on('error', (e) => console.error('Error:', e));
req.write(postData);
req.end();

console.log('Sending corrected request...');
