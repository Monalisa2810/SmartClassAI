require('dotenv').config();
const API_KEY = process.env.VITE_GEMINI_API_KEY;
const MODEL = 'gemini-1.5-flash';
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`;

fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
        contents: [{ parts: [{ text: 'Test' }] }]
    })
}).then(r => r.text()).then(console.log);
