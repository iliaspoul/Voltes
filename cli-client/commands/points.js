const api = require('../lib/api');
const handleError = require('../lib/errorhandler');
const { formatOutput } = require('../lib/formatter');

module.exports = async function (options) {
    try {
        const params = {};
        if (options.status) {
            params.status = options.status;
        }

        const response = await api.get('/points', {
            params: params
        });
        const format = options.format;
        formatOutput(response.data, format);
    } catch (error) {
        handleError(error);
    }
};
