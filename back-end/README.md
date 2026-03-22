# Backend API

Το Backend είναι υλοποιημένο σε **Node.js** χρησιμοποιώντας το **Express.js** framework.

## Dev Stack
*   **Γλώσσα**: JavaScript (Node.js)
*   **Framework**: Express.js
*   **Database**: MySQL
*   **Libraries**:
    *   `cors`: Για διαχείριση Cross-Origin Resource Sharing.
    *   `multer`: Για διαχείριση upload αρχείων (CSV).
    *   `csv-parser`: Για ανάγνωση αρχείων CSV.
    *   `axios`: Για επικοινωνία με εξωτερικά API.
*   **Security**: HTTPS με self-signed certificates (OpenSSL).

## Ρύθμιση Βάσης Δεδομένων (Database Setup)
1.  Βεβαιωθείτε ότι έχετε εγκαταστήσει και τρέχετε τον MySQL Server.
2.  Συνδεθείτε στην MySQL και εκτελέστε το script `database/db.sql` (βρίσκεται στον φάκελο `back-end/database`). Αυτό θα δημιουργήσει τη βάση `voltes_db` και όλους τους απαραίτητους πίνακες.
```bash
mysql -u <user> -p < database/db.sql
```

3.  Εναλλακτικά, αν το API τρέχει, μπορείτε να κάνετε reset τη βάση μέσω του CLI ή του endpoint `admin/resetpoints`.
```bash
se2503 resetpoints
```

**Στοιχεία Σύνδεσης (Default):**
*   Host: `localhost`
*   User: `ilias`
*   Password: `1234`
*   Database: `voltes_db`

*Σημείωση: Αν έχετε διαφορετικά credentials, ενημερώστε το αρχείο `api/server.js`.*

## Δημιουργία Certificates (OpenSSL)
Το Backend χρησιμοποιεί HTTPS. Πρέπει να δημιουργήσετε self-signed certificates μέσα στον φάκελο `api`.

Ανοίξτε ένα terminal στο `back-end/api` και τρέξτε (αν έχετε openssl):
```bash
openssl req -x509 -newkey rsa:4096 -keyout key.pem -out cert.pem -days 365 -nodes
```
Αυτό θα δημιουργήσει τα αρχεία `key.pem` και `cert.pem` που απαιτούνται από το `server.js`.
Μπορεί να ζητηθούν στοιχεία όπως κωδικό χώρας, κ.α. αλλά δεν είναι απαραίτητα.

## Εκκίνηση Backend (API)
1.  Πλοηγηθείτε στον φάκελο του API:
    ```bash
    cd api
    ```
2.  Εγκαταστήστε τα dependencies:
    ```bash
    npm install
    ```
3.  Ξεκινήστε τον server:
    ```bash
    npm start
    ```
Ο server θα τρέχει στο `https://localhost:9876`.

## Testing
Για τον έλεγχο του API μπορείτε να χρησιμοποιήσετε τα Postman collections που βρίσκονται στον φάκελο `test` στο root του repository.
