module.exports = function handleError(error) {
    if (error.response) {

        if (error.response.data) {
            console.error(JSON.stringify(error.response.data, null, 2));
        } else {
            console.error(`Error: ${error.response.status} ${error.response.statusText}`);
        }
    } else if (error.request) {
        console.error('Error: No response received from server');
        if (error.message) console.error(`Details: ${error.message}`);
        if (error.code) console.error(`Code: ${error.code}`);
    } else {
        console.error('Error:', error.message);
    }
    process.exit(1);
};
