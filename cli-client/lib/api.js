const axios = require('axios');
const https = require('https');

const api = axios.create({
    baseURL: 'https://localhost:9876/api',
    httpsAgent: new https.Agent({
        rejectUnauthorized: false
    })
});

module.exports = api;