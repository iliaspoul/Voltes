# Testing
## API Testing (Postman)
Στον φάκελο `test` παρέχονται αρχεία συλλογών για το **Postman**, τα οποία μπορούν να χρησιμοποιηθούν για τον έλεγχο των API endpoints.
*   `Voltes script.json`: Σενάριο ελέγχου ροής.
*   `Voltes testin.json`: Συλλογή για functional testing των endpoints.

## CLI Testing
Στον φάκελο `test` παρέχονται scripts για τον έλεγχο της λειτουργικότητας του CLI.

*   **`cli_test.sh`**: Ένα αναλυτικό script που εκτελεί **functional testing**. Ελέγχει:
    *   Την ορθή εκτέλεση των εντολών.
    *   Τη διαχείριση σφαλμάτων (π.χ. λάθος ορίσματα, μη έγκυρα IDs, λάθος μορφή ημερομηνιών).
    *   Edge cases (π.χ. αρνητικές τιμές, ημερομηνίες στο μέλλον, start time > end time).
    *   Όλες τις υποστηριζόμενες εντολές (`healthcheck`, `resetpoints`, `addpoints`, `points`, `point`, `reserve`, `updpoint`, `newsession`, `sessions`, `pointstatus`).

*   **`cli_script.sh`**: Ένα σενάριο ροής (demo script) που εκτελεί μια σειρά από ενέργειες για να επιδείξει τη λειτουργικότητα του συστήματος σε μια τυπική χρήση.

*   **`test_points.csv`**: Αρχείο δεδομένων που χρησιμοποιείται από τα scripts για την εισαγωγή σημείων φόρτισης.

Για να τρέξετε τα tests (σε περιβάλλον Linux/Bash ή Git Bash στα Windows):
```bash
bash test/cli_test.sh
# ή
bash test/cli_script.sh
```
