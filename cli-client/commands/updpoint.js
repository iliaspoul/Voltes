const api = require('../lib/api');
const handleError = require('../lib/errorhandler');
const { formatOutput } = require('../lib/formatter');

module.exports = async function (options) {
    try {
        if (!options.status && !options.price) {
            console.error('Error: At least one of --status or --price is required.');
            process.exit(1);
        }

        const body = {};
        if (options.status) body.status = options.status;
        if (options.price) body.kwhprice = options.price;

        const response = await api.post(`/updpoint/${options.id}`, body);
        formatOutput(response.data, options.format);
    } catch (error) {
        handleError(error);
    }
};
