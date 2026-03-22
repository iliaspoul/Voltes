const api = require('../lib/api');
const handleError = require('../lib/errorhandler');
const { formatOutput } = require('../lib/formatter');

module.exports = async function (options) {
    try {
        const { starttime, endtime, startsoc, endsoc, totalkwh, kwhprice, amount } = options;

        // Date Format Regex (YYYY-MM-DD HH:MM:SS)
        const dateRegex = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/;

        if (!dateRegex.test(starttime) || !dateRegex.test(endtime)) {
            throw new Error('Invalid date format. Expected YYYY-MM-DD HH:MM:SS.');
        }

        if (new Date(starttime) >= new Date(endtime)) {
            throw new Error('Start Time must be before End Time.');
        }

        if (Number(startsoc) > Number(endsoc)) {
            throw new Error('Start SOC must be less than or equal to End SOC.');
        }

        if (Number(totalkwh) < 0 || Number(kwhprice) < 0 || Number(amount) < 0) {
            throw new Error('Total KWh, Price, and Amount must be non-negative.');
        }

        const body = {
            id: options.id,
            starttime: options.starttime,
            endtime: options.endtime,
            startsoc: options.startsoc,
            endsoc: options.endsoc,
            totalkwh: options.totalkwh,
            kwhprice: options.kwhprice,
            amount: options.amount
        };

        const response = await api.post('/newsession', body);
        formatOutput(response.data, options.format);
    } catch (error) {
        handleError(error);
    }
};
