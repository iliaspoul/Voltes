const api = require('../lib/api');
const handleError = require('../lib/errorhandler');
const { formatOutput } = require('../lib/formatter');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

module.exports = async function (options) {
    try {
        if (!fs.existsSync(options.source)) {
            console.error(`Error: File '${options.source}' not found.`);
            process.exit(1);
        }

        if (path.extname(options.source) !== '.csv') {
            console.error(`Error: File '${options.source}' is not a CSV file.`);
            process.exit(1);
        }

        const form = new FormData();
        form.append('file', fs.createReadStream(options.source));

        const response = await api.post('/admin/addpoints', form, {
            headers: {
                ...form.getHeaders()
            }
        });
        formatOutput(response.data, options.format);
    } catch (error) {
        handleError(error);
    }
};
