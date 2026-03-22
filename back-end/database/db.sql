CREATE DATABASE IF NOT EXISTS voltes_db;

USE voltes_db;

-- Καθαρισμός πινάκων με τη σωστή σειρά (από τα παιδιά προς τους γονείς)
DROP TABLE IF EXISTS PointStatusHistory;

DROP TABLE IF EXISTS Payment;

DROP TABLE IF EXISTS ReservationLog;

DROP TABLE IF EXISTS ChargingSession;

DROP TABLE IF EXISTS Reservation;

DROP TABLE IF EXISTS Vehicle;

DROP TABLE IF EXISTS Charger;

DROP TABLE IF EXISTS EnergyProvider;

DROP TABLE IF EXISTS AppUser;

-- 1. Πίνακας Χρηστών
CREATE TABLE AppUser (
    user_id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(255) NOT NULL UNIQUE,
    pwd_hash VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    user_role ENUM('customer', 'admin') DEFAULT 'customer'
);

-- 2. Πίνακας Παρόχων Ενέργειας
CREATE TABLE EnergyProvider (
    provider_id INT PRIMARY KEY AUTO_INCREMENT,
    provider_name VARCHAR(100) NOT NULL
);

-- 3. Πίνακας Σημείων Φόρτισης (Charger)
CREATE TABLE Charger (
    charger_id INT PRIMARY KEY AUTO_INCREMENT,
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    address VARCHAR(255),
    charger_status ENUM(
        'available',
        'charging',
        'reserved',
        'malfunction',
        'offline'
    ) DEFAULT 'available',
    max_power_kw INT,
    kwh_price DECIMAL(5, 2) NOT NULL,
    provider_id INT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (provider_id) REFERENCES EnergyProvider (provider_id) ON DELETE SET NULL
);

-- 4. Πίνακας Οχημάτων
CREATE TABLE Vehicle (
    vehicle_id INT PRIMARY KEY AUTO_INCREMENT,
    brand VARCHAR(50),
    model VARCHAR(50),
    battery_capacity_kwh DECIMAL(5, 2),
    app_user_id INT,
    FOREIGN KEY (app_user_id) REFERENCES AppUser (user_id) ON DELETE CASCADE
);

-- 5. Πίνακας Κρατήσεων (Reservation)
CREATE TABLE Reservation (
    reservation_id INT PRIMARY KEY AUTO_INCREMENT,
    app_user_id INT,
    charger_id INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP NULL,
    reservation_status ENUM(
        'active',
        'expired',
        'cancelled'
    ) DEFAULT 'active',
    FOREIGN KEY (app_user_id) REFERENCES AppUser (user_id) ON DELETE CASCADE,
    FOREIGN KEY (charger_id) REFERENCES Charger (charger_id) ON DELETE CASCADE
);

-- 6. Πίνακας Συνεδριών Φόρτισης (ChargingSession)
CREATE TABLE ChargingSession (
    session_id INT PRIMARY KEY AUTO_INCREMENT,
    app_user_id INT,
    charger_id INT,
    vehicle_id INT,
    startsoc INT,
    endsoc INT,
    start_time DATETIME NOT NULL,
    end_time DATETIME,
    total_kwh DECIMAL(10, 2),
    session_kwh_price DECIMAL(5, 2),
    total_cost DECIMAL(10, 2),
    FOREIGN KEY (app_user_id) REFERENCES AppUser (user_id) ON DELETE CASCADE,
    FOREIGN KEY (charger_id) REFERENCES Charger (charger_id) ON DELETE CASCADE,
    FOREIGN KEY (vehicle_id) REFERENCES Vehicle (vehicle_id) ON DELETE SET NULL
);

-- 7. Πίνακας Ιστορικού Καταστάσεων (PointStatusHistory)
CREATE TABLE PointStatusHistory (
    history_id INT PRIMARY KEY AUTO_INCREMENT,
    charger_id INT,
    old_state VARCHAR(20),
    new_state VARCHAR(20),
    timeref TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (charger_id) REFERENCES Charger (charger_id) ON DELETE CASCADE
);

-- 8. Πίνακας Καταγραφής Συμβάντων Κράτησης (ReservationLog)
CREATE TABLE ReservationLog (
    log_id INT PRIMARY KEY AUTO_INCREMENT,
    reservation_id INT NOT NULL,
    event VARCHAR(255),
    event_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (reservation_id) REFERENCES Reservation (reservation_id) ON DELETE CASCADE
);

-- 9. Πίνακας Πληρωμών
CREATE TABLE Payment (
    payment_id INT PRIMARY KEY AUTO_INCREMENT,
    session_id INT,
    amount DECIMAL(10, 2),
    payment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (session_id) REFERENCES ChargingSession (session_id) ON DELETE CASCADE
);

-- Δημιουργία Indexes για βελτιστοποίηση αναζητήσεων
CREATE INDEX idx_charger_location ON Charger (latitude, longitude);

CREATE INDEX idx_charger_status ON Charger (charger_status);

CREATE INDEX idx_reservation_user ON Reservation (app_user_id);

CREATE INDEX idx_session_user ON ChargingSession (app_user_id);

-- TRIGGERS
DELIMITER /
/

-- Trigger για αυτόματη ενημέρωση ιστορικού καταστάσεων του φορτιστή
CREATE TRIGGER trg_status_log
AFTER UPDATE ON Charger
FOR EACH ROW
BEGIN
    IF OLD.charger_status <> NEW.charger_status THEN
        INSERT INTO PointStatusHistory (charger_id, old_state, new_state)
        VALUES (NEW.charger_id, OLD.charger_status, NEW.charger_status);
    END IF;
END
/
/

-- Trigger για αυτόματη δέσμευση φορτιστή και καταγραφή log κατά την εισαγωγή νέας κράτησης
CREATE TRIGGER trg_after_reservation_insert
AFTER INSERT ON Reservation
FOR EACH ROW
BEGIN
    UPDATE Charger SET charger_status = 'reserved' WHERE charger_id = NEW.charger_id;
    INSERT INTO ReservationLog (reservation_id, event) VALUES (NEW.reservation_id, 'Reservation created');
END
/
/

-- Trigger για αποδέσμευση φορτιστή και καταγραφή log όταν μια κράτηση ακυρώνεται ή λήγει
CREATE TRIGGER trg_after_reservation_update
AFTER UPDATE ON Reservation
FOR EACH ROW
BEGIN
    IF (NEW.reservation_status IN ('cancelled','expired') AND OLD.reservation_status != NEW.reservation_status) THEN
        UPDATE Charger SET charger_status = 'available' WHERE charger_id = NEW.charger_id;
        INSERT INTO ReservationLog (reservation_id, event) VALUES (NEW.reservation_id, CONCAT('Status: ', NEW.reservation_status));
    END IF;
END
/
/

-- Trigger για τον υπολογισμό κόστους και καταγραφή τιμής ενέργειας πριν το κλείσιμο της συνεδρίας φόρτισης
CREATE TRIGGER trg_before_session_end
BEFORE UPDATE ON ChargingSession
FOR EACH ROW
BEGIN
    DECLARE current_price DECIMAL(5,2);
    IF NEW.end_time IS NOT NULL AND OLD.end_time IS NULL THEN
        SELECT kwh_price INTO current_price FROM Charger WHERE charger_id = NEW.charger_id;
        SET NEW.session_kwh_price = current_price;
        SET NEW.total_cost = NEW.total_kwh * current_price;
    END IF;
END
/
/

-- Trigger για αυτόματη αποδέσμευση (κατάσταση available) του φορτιστή μετά την ολοκλήρωση της φόρτισης
CREATE TRIGGER trg_after_session_end
AFTER UPDATE ON ChargingSession
FOR EACH ROW
BEGIN
    IF NEW.end_time IS NOT NULL AND OLD.end_time IS NULL THEN
        UPDATE Charger SET charger_status = 'available' WHERE charger_id = NEW.charger_id;
    END IF;
END
/
/

DELIMITER /
/
-- Διαγραφή παλιών εγγραφών για να μην υπάρχουν διπλότυπα
SET FOREIGN_KEY_CHECKS = 0;

TRUNCATE TABLE EnergyProvider;

SET FOREIGN_KEY_CHECKS = 1;

-- Εισαγωγή των αντιστοιχιών ID και Ονόματος
INSERT INTO
    EnergyProvider (provider_id, provider_name)
VALUES (1, 'Public'),
    (2, 'Loop Global'),
    (3, 'DEI blue'),
    (4, 'nrg incharge'),
    (5, 'Elpedison DriveOut'),
    (6, 'Protergia Charge It'),
    (7, 'EVZII'),
    (8, 'Watt+Volt Charge'),
    (9, 'Blink Charging Europe'),
    (10, 'Tesla Supercharger'),
    (11, 'Tesla Destination'),
    (12, 'Ionity'),
    (13, 'Fortizo'),
    (14, 'Evergo'),
    (15, 'Porsche Destination');

-- Αν έχεις ήδη δεδομένα στον πίνακα Charger,
-- αυτό το query θα βάλει "Unknown Provider" σε όσα ID δεν υπάρχουν παραπάνω
INSERT IGNORE INTO
    EnergyProvider (provider_id, provider_name)
SELECT DISTINCT
    provider_id,
    CONCAT('Provider ', provider_id)
FROM Charger
WHERE
    provider_id NOT IN(
        SELECT provider_id
        FROM EnergyProvider
    );