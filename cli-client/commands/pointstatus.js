const api = require('../lib/api');
const handleError = require('../lib/errorhandler');
const { formatOutput } = require('../lib/formatter');

module.exports = async function (options) {
    try {
        const response = await api.get(`/pointstatus/${options.id}/${options.from}/${options.to}`);
        const format = options.format;
        formatOutput(response.data, format);
    } catch (error) {
        handleError(error);
    }
};
