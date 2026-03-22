const { Parser } = require('json2csv');

function formatDate(dateStr) {
    if (!dateStr) return '';

    // Check if input is YYYYMMDD
    let date;
    if (/^\d{8}$/.test(dateStr)) {
        const year = dateStr.substring(0, 4);
        const month = dateStr.substring(4, 6);
        const day = dateStr.substring(6, 8);
        date = new Date(`${year}-${month}-${day}`);
    } else {
        date = new Date(dateStr);
    }

    if (isNaN(date.getTime())) return dateStr;

    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    const hh = String(date.getHours()).padStart(2, '0');
    const mm = String(date.getMinutes()).padStart(2, '0');

    return `${y}-${m}-${d} ${hh}:${mm}`;
}

function sortData(data) {
    if (!Array.isArray(data)) return data;
    const keys = Object.keys(data[0] || {});
    const timestampKey = keys.find(k => /timestamp/i.test(k) || /date/i.test(k));

    if (timestampKey) {
        return data.sort((a, b) => {
            const dateA = new Date(a[timestampKey]);
            const dateB = new Date(b[timestampKey]);
            return dateB - dateA;
        });
    }

    const idKey = keys.find(k => /id/i.test(k) && !/session/i.test(k) && !/trans/i.test(k)); // PointID often just ID or PointID

    if (idKey) {
        return data.sort((a, b) => {
            if (a[idKey] < b[idKey]) return -1;
            if (a[idKey] > b[idKey]) return 1;
            return 0;
        });
    }

    return data;
}

exports.formatOutput = function (data, format = 'json') {
    if (!data) return;

    if (typeof data === 'string') {
        console.log(data);
        return;
    }

    const isArray = Array.isArray(data);
    let dataToProcess = isArray ? [...data] : [data];

    // Sort
    dataToProcess = sortData(dataToProcess);

    // Format Dates in the objects
    dataToProcess = dataToProcess.map(item => {
        const newItem = { ...item };
        for (const key in newItem) {
            if ((/timestamp/i.test(key) || /date/i.test(key) || /time/i.test(key)) && typeof newItem[key] === 'string') {
                newItem[key] = formatDate(newItem[key]);
            }
        }
        return newItem;
    });

    if (format === 'json') {
        console.log(JSON.stringify(isArray ? dataToProcess : dataToProcess[0], null, 2));
    } else {
        // CSV
        if (dataToProcess.length === 0) {
            console.log("No data found.");
            return;
        }
        try {
            const parser = new Parser();
            const csv = parser.parse(dataToProcess);
            console.log(csv);
        } catch (err) {
            console.error(err);
        }
    }
};
