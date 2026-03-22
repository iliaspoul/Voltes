const api = require('../lib/api');
const handleError = require('../lib/errorhandler');
const { formatOutput } = require('../lib/formatter');

module.exports = async function (options) {
    try {
        const min = options.minutes || 30;
        if (isNaN(min) || min < 0 || !Number.isInteger(Number(min))) {
            throw new Error('Minutes must be a positive integer.');
        }
        const response = await api.post(`/reserve/${options.id}/${min}`);
        formatOutput(response.data, options.format);
    } catch (error) {
        handleError(error);
    }
};
