const api = require('../lib/api');
const handleError = require('../lib/errorhandler');
const { formatOutput } = require('../lib/formatter');

module.exports = async function (options) {
    try {
        const response = await api.get(`/point/${options.id}`);
        formatOutput(response.data, options.format);
    } catch (error) {
        handleError(error);
    }
};
