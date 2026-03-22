const express = require('express');
const mysql = require('mysql2');
const bodyParser = require('body-parser');
const cors = require('cors');
const fs = require('fs');
const https = require('https');
const multer = require('multer');
const csv = require('csv-parser');
const axios = require('axios');
const xml2js = require('xml2js');

const app = express();
const PORT = 9876;
const BASE_URL = '/api';

// SSL Configuration (Self-signed for localhost)
const sslOptions = {
    key: fs.readFileSync('key.pem'),
    cert: fs.readFileSync('cert.pem')
};


// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

const UPLOAD = multer({ dest: 'uploads/' });

// ---------------------------------------------------------
// DATABASE CONNECTION
// ---------------------------------------------------------
const db = mysql.createPool({
    host: 'localhost',
    user: 'ilias',       // Update if different
    password: '1234',    // Update if different
    database: 'voltes_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    multipleStatements: true,
    decimalNumbers: true
});

// ---------------------------------------------------------
// HELPERS
// ---------------------------------------------------------

// Helper: Format Date object to "YYYY-MM-DD HH:mm" (Handout Requirement)
function formatTime(dateObj) {
    if (!dateObj) return null;
    const d = new Date(dateObj);
    if (isNaN(d.getTime())) return null;
    // Adjust to local string manually to match format
    const pad = (n) => (n < 10 ? '0' + n : n);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// Helper: Parse YYYYMMDD to YYYY-MM-DD (For URL parameters)
function parseDateParam(dateStr) {
    if (!dateStr || dateStr.length !== 8) return null;
    return `${dateStr.substring(0, 4)}-${dateStr.substring(4, 6)}-${dateStr.substring(6, 8)}`;
}

// Helper: Standard Error Response
function sendError(req, res, code, msg, debugInfo = "") {
    const errorLog = {
        call: req.originalUrl,
        timeref: formatTime(new Date()),
        originator: req.ip,
        return_code: code,
        error: msg,
        debuginfo: debugInfo
    };
    res.status(code).json(errorLog);
}

// Helper: Convert Array of Objects to CSV
function toCSV(jsonData) {
    if (!jsonData || jsonData.length === 0) return "";
    const headers = Object.keys(jsonData[0]);
    const csvRows = [headers.join(',')];
    for (const row of jsonData) {
        csvRows.push(headers.map(header => {
            const val = row[header] === null || row[header] === undefined ? '' : row[header];
            return `"${val}"`;
        }).join(','));
    }
    return csvRows.join('\n');
}

// ---------------------------------------------------------
// INITIALIZATION
// ---------------------------------------------------------
// Ensure a default user exists for Foreign Keys
db.query("INSERT IGNORE INTO AppUser (user_id, username, pwd_hash, email, user_role) VALUES (1, 'default_user', 'hash', 'default@example.com', 'customer')", (err) => {
    if (err) console.error("Warning: Could not ensure default user exists:", err.message);
});

// ---------------------------------------------------------
// ROUTES
// ---------------------------------------------------------

// 1. ADMIN: HEALTHCHECK
app.get(BASE_URL + '/admin/healthcheck', (req, res) => {
    const query = `
        SELECT 
            COUNT(*) as total,
            SUM(CASE WHEN charger_status IN ('available', 'charging', 'reserved') THEN 1 ELSE 0 END) as online,
            SUM(CASE WHEN charger_status IN ('malfunction', 'offline') THEN 1 ELSE 0 END) as offline
        FROM Charger`;

    db.query(query, (err, results) => {
        if (err) return sendError(req, res, 500, "Database connection failed", err.message);

        const row = results[0];
        res.status(200).json({
            "status": "OK",
            "dbconnection": "mysql://localhost:3306/voltes_db",
            "n_charge_points": row.total || 0,
            "n_charge_points_online": row.online || 0,
            "n_charge_points_offline": row.offline || 0
        });
    });
});

// 2. ADMIN: RESET POINTS
app.post(BASE_URL + '/admin/resetpoints', (req, res) => {
    const HARDWIRED_FILE = '../database/initial_points.json';
    if (!fs.existsSync(HARDWIRED_FILE)) {
        return sendError(req, res, 500, "Reset file not found", `Missing ${HARDWIRED_FILE}`);
    }

    let pointsData;
    try {
        pointsData = JSON.parse(fs.readFileSync(HARDWIRED_FILE));
    } catch (e) {
        return sendError(req, res, 500, "JSON Parse Error", e.message);
    }

    const values = pointsData.map(p => [
        p.charger_id,
        p.latitude,
        p.longitude,
        p.address || null,
        p.charger_status || 'available',
        p.max_power_kw,
        p.kwh_price,
        p.provider_id || null
    ]);

    db.getConnection((err, conn) => {
        if (err) return sendError(req, res, 500, "DB Connection Error", err.message);

        // 1. Απενεργοποίηση Foreign Key Checks
        conn.query('SET FOREIGN_KEY_CHECKS = 0', (err) => {
            if (err) { conn.release(); return sendError(req, res, 500, "Set FK Error", err.message); }

            // 2. Εκτέλεση όλων των Truncate μαζί
            // ΠΡΟΣΟΧΗ: Έλεγξε αν το 'seservationLog' είναι τυπογραφικό και πρέπει να είναι 'ReservationLog'
            const truncateQuery = `
                TRUNCATE TABLE Charger; 
                TRUNCATE TABLE Reservation; 
                TRUNCATE TABLE ChargingSession; 
                TRUNCATE TABLE ReservationLog; 
                TRUNCATE TABLE Payment;
                TRUNCATE TABLE PointStatusHistory;
            `;

            conn.query(truncateQuery, (err) => {
                if (err) {
                    conn.query('SET FOREIGN_KEY_CHECKS = 1', () => {
                        conn.release();
                        return sendError(req, res, 500, "Truncate Failed", err.message);
                    });
                    return;
                }

                // 3. Επανεισαγωγή δεδομένων στον Charger
                const insertSql = 'INSERT INTO Charger (charger_id, latitude, longitude, address, charger_status, max_power_kw, kwh_price, provider_id) VALUES ?';

                conn.query(insertSql, [values], (err) => {
                    // 4. Ενεργοποίηση ξανά των Foreign Key Checks
                    conn.query('SET FOREIGN_KEY_CHECKS = 1', () => {
                        conn.release();
                        if (err) return sendError(req, res, 500, "Insert Failed", err.message);
                        res.status(200).json({ status: "OK", message: "All tables cleared and chargers re-initialized." });
                    });
                });
            });
        });
    });
});

// 3. ADMIN: ADD POINTS (CSV)
app.post(BASE_URL + '/admin/addpoints', UPLOAD.single('file'), (req, res) => {
    if (!req.file) return sendError(req, res, 400, "No file uploaded");

    const newPoints = [];
    fs.createReadStream(req.file.path)
        .pipe(csv())
        .on('data', (data) => newPoints.push(data))
        .on('end', () => {
            fs.unlinkSync(req.file.path); // Cleanup temp file

            if (newPoints.length === 0) return res.status(200).json({ status: "OK", imported_count: 0 });

            // Updated Mapping: Matches 'Charger' table columns exactly
            const values = newPoints.map(p => [
                p.charger_id,
                p.latitude,
                p.longitude,
                p.address || null,          // New attribute
                p.charger_status || 'available',
                p.max_power_kw,
                p.kwh_price,
                p.provider_id || null       // New attribute
            ]);

            // Updated INSERT to include all columns
            const sql = 'INSERT IGNORE INTO Charger (charger_id, latitude, longitude, address, charger_status, max_power_kw, kwh_price, provider_id) VALUES ?';

            db.query(sql, [values], (err, result) => {
                if (err) return sendError(req, res, 500, "DB Insert Error", err.message);
                res.status(200).json({ status: "OK", imported_count: newPoints.length });
            });
        })
        .on('error', (err) => sendError(req, res, 500, "CSV Error", err.message));
});

// 4. GET POINTS LIST
app.get(BASE_URL + '/points', (req, res) => {
    const { status, format } = req.query;

    // Validate Status Enum
    const validStatuses = ['available', 'charging', 'reserved', 'malfunction', 'offline'];
    if (status && !validStatuses.includes(status)) {
        return sendError(req, res, 400, "Bad Request", `Invalid status: ${status}`);
    }

    // Join with EnergyProvider to get 'providerName'
    let query = `
        SELECT 
            EP.provider_name as providerName,
            C.charger_id as pointid, 
            C.longitude as lon, 
            C.latitude as lat, 
            C.charger_status as status, 
            C.max_power_kw as cap
        FROM Charger C
        LEFT JOIN EnergyProvider EP ON C.provider_id = EP.provider_id
    `;

    let params = [];
    if (status) {
        query += " WHERE C.charger_status = ?";
        params.push(status);
    }

    db.query(query, params, (err, results) => {
        if (err) return sendError(req, res, 500, "DB Error", err.message);

        // Ensure numeric fields are numbers, strings are strings
        const formattedResults = results.map(r => ({
            providerName: r.providerName || "voltes_provider", // Default if null
            pointid: String(r.pointid),
            lon: String(r.lon),
            lat: String(r.lat),
            status: String(r.status),
            cap: r.cap
        }));

        if (format === 'csv') {
            res.header('Content-Type', 'text/csv');
            return res.send(toCSV(formattedResults));
        }
        res.json(formattedResults);
    });
});

// 5. GET POINT DETAILS
app.get(BASE_URL + '/point/:id', (req, res) => {
    const pointId = req.params.id;

    // Get Point info + Active Reservation expiry
    const query = `
        SELECT 
            C.charger_id as pointid, 
            C.longitude as lon, 
            C.latitude as lat, 
            C.charger_status as status, 
            C.max_power_kw as cap, 
            C.kwh_price as kwhprice,
            R.expires_at
        FROM Charger C
        LEFT JOIN Reservation R ON C.charger_id = R.charger_id AND R.reservation_status = 'active'
        WHERE C.charger_id = ?
    `;

    db.query(query, [pointId], (err, results) => {
        if (err) return sendError(req, res, 500, "DB Error", err.message);
        if (results.length === 0) return sendError(req, res, 404, "Not Found");

        const p = results[0];

        // Logic: if not reserved, "reservationendtime" returns current time (per handout Page 4, Section b)
        let resTime = new Date();
        if (p.status === 'reserved' && p.expires_at) {
            resTime = p.expires_at;
        }

        res.json({
            pointid: String(p.pointid),
            lon: String(p.lon),
            lat: String(p.lat),
            status: String(p.status),
            cap: p.cap,
            reservationendtime: formatTime(resTime),
            kwhprice: p.kwhprice
        });
    });
});

// 6. RESERVE POINT
app.post([BASE_URL + '/reserve/:id', BASE_URL + '/reserve/:id/:minutes'], (req, res) => {
    const pointId = req.params.id;
    let minutes = req.params.minutes ? parseInt(req.params.minutes) : 30;

    // Handout: cap minutes at 60 (indicated in example logic)
    // Note: Handout says "max(60, minutes)" but example logic implies capping duration.
    // We will assume a reasonable cap or just use minutes.
    // Handout Text: "Αν ζητηθεί δέσμευση για περισσότερο από τον μέγιστο χρόνο (ενδεικτικά 60')..."
    if (minutes > 60) minutes = 60;

    db.getConnection((err, conn) => {
        if (err) return sendError(req, res, 500, "DB Error", err.message);

        conn.query('SELECT charger_status FROM Charger WHERE charger_id = ?', [pointId], (err, results) => {
            if (err) { conn.release(); return sendError(req, res, 500, "DB Query Error", err.message); }
            if (results.length === 0) { conn.release(); return sendError(req, res, 404, "Not Found"); }

            const currentStatus = results[0].charger_status;

            // Can only reserve if available
            if (currentStatus !== 'available') {
                conn.release();
                // Handout: if failed, return "1970-01-01 00:00"
                return res.json({
                    pointid: pointId,
                    status: currentStatus,
                    reservationendtime: "1970-01-01 00:00"
                });
            }

            const now = new Date();
            const expiry = new Date(now.getTime() + minutes * 60000);

            // NOTE: We use User ID 1 (default) because auth is not implemented
            const insertSql = 'INSERT INTO Reservation (charger_id, app_user_id, expires_at, reservation_status) VALUES (?, 1, ?, "active")';

            conn.query(insertSql, [pointId, expiry], (err) => {
                conn.release();
                if (err) return sendError(req, res, 500, "Reservation Insert Failed", err.message);

                // Note: SQL Trigger 'trg_after_reservation_insert' automatically updates Charger status to 'reserved'
                res.json({
                    pointid: String(pointId),
                    status: "reserved",
                    reservationendtime: formatTime(expiry)
                });
            });
        });
    });
});

// 7. UPDATE POINT (Status/Price)
app.post(BASE_URL + '/updpoint/:id', (req, res) => {
    const { status, kwhprice } = req.body;
    const pointId = String(req.params.id); // Ensures it is a string

    console.log("Processing update for Point ID:", pointId);

    let updates = [];
    let params = [];

    if (status) { updates.push('charger_status = ?'); params.push(status); }
    if (kwhprice) { updates.push('kwh_price = ?'); params.push(kwhprice); }
    
    if (updates.length === 0) return sendError(req, res, 400, "No fields to update");

    params.push(pointId);
    const sql = `UPDATE Charger SET ${updates.join(', ')} WHERE charger_id = ?`;

    db.query(sql, params, (err, result) => {
        if (err) return sendError(req, res, 500, "DB Error", err.message);
        if (result.affectedRows === 0) return sendError(req, res, 404, "Not Found");

        const fetchSql = 'SELECT charger_id as pointid, charger_status as status, kwh_price as kwhprice FROM Charger WHERE charger_id = ?';
        db.query(fetchSql, [pointId], (err, rows) => {
             if (err || rows.length === 0) return res.send(); 
             
             // Ensure the pointid in the response is a string
             const data = rows[0];
             data.pointid = String(data.pointid); 
             
             res.json(data);
        });
    });
});

// 8. NEW SESSION (Record Charging Event + History)
app.post(BASE_URL + '/newsession', (req, res) => {
    const sessions = Array.isArray(req.body) ? req.body : [req.body];

    if (sessions.length === 0) {
        return res.status(400).send("No sessions provided");
    }

    const sessionSql = `
        INSERT INTO ChargingSession 
        (charger_id, start_time, end_time, total_kwh, total_cost, startsoc, endsoc, session_kwh_price, app_user_id) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
    `;

    const historySql = `
        INSERT INTO PointStatusHistory (charger_id, old_state, new_state, timeref)
        VALUES (?, ?, ?, ?)
    `;

    let completed = 0;
    let errors = 0;

    sessions.forEach(s => {
        // 1. Insert the main Charging Session
        db.query(sessionSql, [s.id, s.starttime, s.endtime, s.totalkwh, s.amount, s.startsoc, s.endsoc, s.kwhprice], (err, result) => {
            if (err) {
                console.error("Error inserting session:", err.message);
                errors++;
                // If main insert fails, we count it and move on
                if (completed + errors === sessions.length) {
                    return res.status(500).send(`Processed with ${errors} errors.`);
                }
            } else {
                // 2. Insert History: Start of charging (Available -> Charging)
                db.query(historySql, [s.id, 'available', 'charging', s.starttime], (err) => {
                    if (err) console.error("Error inserting start history:", err.message);
                    
                    // 3. Insert History: End of charging (Charging -> Available)
                    db.query(historySql, [s.id, 'charging', 'available', s.endtime], (err) => {
                        if (err) console.error("Error inserting end history:", err.message);
                        
                        completed++;
                        
                        // Check if this was the last session to process
                        if (completed + errors === sessions.length) {
                            if (errors > 0) {
                                res.status(500).send(`Processed with ${errors} errors.`);
                            } else {
                                res.status(200).send("Sessions and history logs created successfully");
                            }
                        }
                    });
                });
            }
        });
    });
});

// 9. GET SESSIONS LIST
app.get(BASE_URL + '/sessions/:id/:from/:to', (req, res) => {
    const { id, from, to } = req.params;
    const { format } = req.query; // csv ή json

    // Διορθωμένο Query:
    // 1. Δεν κάνουμε JOIN με τον Charger για την τιμή. Παίρνουμε το session_kwh_price.
    // 2. Παίρνουμε τα πραγματικά soc από τη βάση.
    const query = `
        SELECT 
            start_time, 
            end_time, 
            total_kwh, 
            total_cost, 
            session_kwh_price, 
            startsoc, 
            endsoc
        FROM ChargingSession
        WHERE charger_id = ? 
        AND start_time >= ? AND end_time <= ?
        ORDER BY start_time ASC
    `;

    // Προσθήκη ώρας για να καλύψει όλη τη μέρα
    const fromDate = parseDateParam(from) + " 00:00";
    const toDate = parseDateParam(to) + " 23:59";

    db.query(query, [id, fromDate, toDate], (err, results) => {
        if (err) return sendError(req, res, 500, "Database error", err.message);

        const sessions = results.map(row => ({
            starttime: formatTime(row.start_time),
            endtime: formatTime(row.end_time),
            startsoc: row.startsoc, // <-- Πλέον επιστρέφει τιμή
            endsoc: row.endsoc,      // <-- Πλέον επιστρέφει τιμή
            totalkwh: row.total_kwh,
            kwhprice: row.session_kwh_price, // <-- Η ιστορική τιμή
            amount: row.total_cost
        }));

        if (format === 'csv') {
            res.header('Content-Type', 'text/csv');
            // Χρήση βιβλιοθήκης json2csv ή custom λύσης
            const fields = Object.keys(sessions[0] || {});
            const csv = [
                fields.join(','),
                ...sessions.map(row => fields.map(fieldName => JSON.stringify(row[fieldName])).join(','))
            ].join('\r\n');
            return res.send(csv);
        }

        res.json(sessions);
    });
});

// 10. GET POINT STATUS HISTORY
app.get(BASE_URL + '/pointstatus/:id/:from/:to', (req, res) => {
    const { id, from, to } = req.params;
    const format = req.query.format || 'json'; // Προεπιλογή json για το API 

    // Μετατροπή παραμέτρων YYYYMMDD σε YYYY-MM-DD για τη βάση 
    const dateFrom = parseDateParam(from) + " 00:00";
    const dateTo = parseDateParam(to) + " 23:59";

    if (!dateFrom || !dateTo) {
        return sendError(req, res, 400, "Bad Request", "Invalid date format. Use YYYYMMDD");
    }

    // Το query διαβάζει πλέον από τον σωστό πίνακα PointStatusHistory 
    const query = `
        SELECT 
            timeref, 
            old_state, 
            new_state 
        FROM PointStatusHistory 
        WHERE charger_id = ? 
        AND timeref >= ? AND timeref <= ?
        ORDER BY timeref ASC`; // Ταξινόμηση βάσει timestamp [cite: 321]

    db.query(query, [id, dateFrom , dateTo], (err, results) => {
        if (err) {
            return sendError(req, res, 500, "Database Error", err.message);
        }

        // Μορφοποίηση αποτελεσμάτων βάσει προδιαγραφών 
        const history = results.map(row => ({
            timeref: formatTime(row.timeref), // Επιστροφή σε μορφή YYYY-MM-DD hh:mm 
            old_state: row.old_state,
            new_state: row.new_state
        }));

        // Υποστήριξη μορφότυπου CSV αν ζητηθεί [cite: 105, 108]
        if (format === 'csv') {
            res.header('Content-Type', 'text/csv');
            return res.send(toCSV(history));
        }

        // Επιστροφή JSON [cite: 105]
        res.json(history);
    });
});

// 11. ADMIN: UPDATE WHOLESALE PRICES (ENTSO-E)
app.post(BASE_URL + '/admin/update-prices', async (req, res) => {
    // 1. Ρυθμίσεις
    const API_KEY = '3cc9bbe3-824c-4737-a2a0-c9358342f5f2'; // <--- ΒΑΛΕ ΤΟ ΚΛΕΙΔΙ ΣΟΥ ΕΔΩ
    const AREA_CODE = '10YGR-HTSO-----Y'; // Κωδικός Ελλάδας (EIC)

    try {
        // 2. Υπολογισμός Χρονικού Διαστήματος (Σήμερα)
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');

        // Μορφή: YYYYMMDD0000 (Αρχή της μέρας)
        const periodStart = `${year}${month}${day}0000`;
        const periodEnd = `${year}${month}${day}2300`;

        // 3. Κλήση στο ENTSO-E API
        // DocumentType A44 = Price Document
        const url = `https://web-api.tp.entsoe.eu/api?securityToken=${API_KEY}&documentType=A44&in_Domain=${AREA_CODE}&out_Domain=${AREA_CODE}&periodStart=${periodStart}&periodEnd=${periodEnd}`;

        const response = await axios.get(url);

        // 4. Μετατροπή XML σε JS Object
        const parser = new xml2js.Parser();
        const result = await parser.parseStringPromise(response.data);

        // 5. Εύρεση της τρέχουσας τιμής
        // Η δομή του XML είναι: Publication_MarketDocument -> TimeSeries -> Period -> Point
        const timeSeries = result.Publication_MarketDocument.TimeSeries[0];
        const points = timeSeries.Period[0].Point;

        // Το ENTSO-E δίνει τιμές ανά ώρα (position 1 = 00:00-01:00, position 2 = 01:00-02:00 κλπ)
        // Προσοχή: Το ENTSO-E χρησιμοποιεί CET/CEST ή UTC. Η Ελλάδα είναι συνήθως +1 ή +2 από UTC.
        // Για απλότητα, παίρνουμε την ώρα του server (που ελπίζουμε είναι σωστή ώρα Ελλάδας) + 1 (position index start at 1)
        const currentHour = now.getHours();

        // Βρίσκουμε το point που αντιστοιχεί στην τρέχουσα ώρα
        // (position είναι 1-based, η ώρα είναι 0-based)
        const currentPoint = points.find(p => parseInt(p.position[0]) === (currentHour + 1));

        if (!currentPoint) {
            return sendError(req, res, 500, "Price Error", "Could not find price for current hour.");
        }

        const priceMWh = parseFloat(currentPoint['price.amount'][0]);

        // Μετατροπή σε €/kWh (διαιρούμε με 1000) αν θέλεις λεπτά, ή άστο MWh αν έτσι το αποθηκεύεις.
        // Εδώ υποθέτω ότι το θες όπως ακριβώς έρχεται (MWh) για το wholesale_price.
        // Αν το θες σε κιλοβατώρα: const price = priceMWh / 1000;

        console.log(`Current Wholesale Price: ${priceMWh} EUR/MWh`);

        // 6. Ενημέρωση Βάσης Δεδομένων
        const updateQuery = "UPDATE EnergyProvider SET wholesale_price = ?";

        db.query(updateQuery, [priceMWh], (err, dbRes) => {
            if (err) return sendError(req, res, 500, "DB Update Error", err.message);

            res.json({
                status: "OK",
                message: "Prices updated successfully from ENTSO-E",
                current_hour: currentHour,
                price_mwh: priceMWh,
                providers_updated: dbRes.affectedRows
            });
        });

    } catch (error) {
        // Χειρισμός λαθών (π.χ. λάθος API Key, Network error)
        const errMsg = error.response ? error.response.data : error.message;
        sendError(req, res, 500, "ENTSO-E API Error", errMsg);
    }
});

// 12. ADMIN: GET ALL POINTS (FULL DETAILS)
// Επιστρέφει όλα τα πεδία του πίνακα Charger + το όνομα του παρόχου
app.get(BASE_URL + '/admin/points/full', (req, res) => {
    const { status } = req.query; // Προαιρετικό φίλτρο με status

    let query = `
        SELECT 
            C.charger_id,
            C.latitude,
            C.longitude,
            C.address,
            C.charger_status,
            C.max_power_kw,
            C.kwh_price,
            C.provider_id,
            C.updated_at,
            EP.provider_name
        FROM Charger C
        LEFT JOIN EnergyProvider EP ON C.provider_id = EP.provider_id
    `;

    const params = [];
    if (status) {
        query += " WHERE C.charger_status = ?";
        params.push(status);
    }

    db.query(query, params, (err, results) => {
        if (err) return sendError(req, res, 500, "DB Error", err.message);

        // Δεν κάνουμε mapping/metatropi ονομάτων εδώ, τα στέλνουμε όπως είναι στη βάση
        res.json(results);
    });
});

// 13. ADMIN: GET SPECIFIC POINT (FULL DETAILS)
// Επιστρέφει όλα τα πεδία για έναν συγκεκριμένο φορτιστή
app.get(BASE_URL + '/admin/point/:id/full', (req, res) => {
    const pointId = req.params.id;

    const query = `
        SELECT 
            C.charger_id,
            C.latitude,
            C.longitude,
            C.address,
            C.charger_status,
            C.max_power_kw,
            C.kwh_price,
            C.provider_id,
            C.updated_at,
            EP.provider_name
        FROM Charger C
        LEFT JOIN EnergyProvider EP ON C.provider_id = EP.provider_id
        WHERE C.charger_id = ?
    `;

    db.query(query, [pointId], (err, results) => {
        if (err) return sendError(req, res, 500, "DB Error", err.message);
        if (results.length === 0) return sendError(req, res, 404, "Not Found", `Charger ID ${pointId} does not exist`);

        res.json(results[0]);
    });
});

// GLOBAL 404
app.use((req, res) => {
    sendError(req, res, 404, "Not found", "Resource does not exist.");
});

// START SERVER

https.createServer(sslOptions, app).listen(PORT, () => {
    console.log(`\n✅ SECURE Server running at https://localhost:${PORT}${BASE_URL}`);
});
