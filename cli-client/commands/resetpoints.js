const api = require('../lib/api');
const handleError = require('../lib/errorhandler');
const { formatOutput } = require('../lib/formatter');

module.exports = async function (options) {
    try {
        const response = await api.post('/admin/resetpoints');
        formatOutput(response.data, options.format);
    } catch (error) {
        handleError(error);
    }
};
