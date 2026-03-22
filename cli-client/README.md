# Command Line Interface (CLI)
Ένα εργαλείο γραμμής εντολών για διαχειριστικές λειτουργίες και αλληλεπίδραση με το σύστημα.

## Dev Stack
*   **Γλώσσα**: Node.js
*   **Entry Point**: `se2503.js`
*   **Λειτουργικότητα**: Διαχείριση σταθμών, συνεδριών, φορτιστών, συντήρησης και εκτύπωσης στοιχείων από διαχειριστές ή third parties.

## Installation
1.  Πλοηγηθείτε στον φάκελο:
    ```bash
    cd cli-client
    ```
2.  Εγκαταστήστε τα dependencies:
    ```bash
    npm install
    ```
3.  Για να χρησιμοποιείτε την εντολή `se2503` από παντού (χωρίς το `node` μπροστά), μέσα στον φάκελο `cli-client` τρέξτε:
    ```bash
    npm link
    ```
    *Σε Linux/Mac ίσως χρειαστεί `sudo npm link`.*

## Διαθέσιμες Εντολές
Η γενική μορφή είναι `se2503 [scope] --param1 value1 ...`.

*   **healthcheck**: Έλεγχος καλής λειτουργίας του API.
    ```bash
    se2503 healthcheck
    ```

*   **resetpoints**: Επαναφορά της βάσης δεδομένων στην αρχική κατάσταση (default data).
    ```bash
    se2503 resetpoints
    ```

*   **addpoints**: Εισαγωγή σημείων φόρτισης από αρχείο CSV.
    ```bash
    se2503 addpoints --source <filepath>
    ```

*   **points**: Εμφάνιση λίστας σημείων φόρτισης.
    ```bash
    se2503 points --status [available|charging|reserved|offline] --format [json|csv]
    ```

*   **point**: Εμφάνιση λεπτομερειών για συγκεκριμένο σημείο.
    ```bash
    se2503 point --id <charger_id>
    ```

*   **reserve**: Δέσμευση θέσης φόρτισης.
    ```bash
    se2503 reserve --id <charger_id> --minutes <duration_in_minutes>
    ```

*   **pointstatus**: Ιστορικό κατάστασης σημείου φόρτισης.
    ```bash
    se2503 pointstatus --id <charger_id> --from YYYYMMDD --to YYYYMMDD
    ```

*   **newsession**: Έναρξη νέας συνεδρίας φόρτισης (upload session).
    ```bash
    se2503 newsession --id <charger_id> --starttime "YYYY-MM-DD HH:mm:ss" --endtime "..." --startsoc <%> --endsoc <%> --totalkwh <kwh> --kwhprice <price> --amount <cost>
    ```

*   **sessions**: Αναζήτηση ολοκληρωμένων συνεδριών φόρτισης.
    ```bash
    se2503 sessions --id <charger_id> --from YYYYMMDD --to YYYYMMDD
    ```

*   **updpoint**: Ενημέρωση στοιχείων σημείου (status/price).
    ```bash
    se2503 updpoint --id <charger_id> --status <new_status> --price <new_price>
    ```

## Testing
Στον φάκελο `test` (στο root του repository) παρέχονται scripts για τον έλεγχο της λειτουργικότητας του CLI.

*   **`cli_test.sh`**: Ένα αναλυτικό script που εκτελεί **functional testing**.
*   **`cli_script.sh`**: Ένα σενάριο ροής (demo script).

Για να τρέξετε τα tests (από το root):
```bash
./test/cli_test.sh
```