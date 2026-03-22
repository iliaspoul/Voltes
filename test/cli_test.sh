#!/bin/bash

#Add points
CSV="test/test_points.csv"
JSON="back-end/database/initial_points.json"

#Charger IDs
C1="4704813" #Available
C2="900002" #New Point added
C3="3596379" #Offline
C5="4418890" #Malfunctiom
C6="4410499" #Charging
C7="4419302" #Available
C8="4425059" #Available
C9="3113776" #Available
C10="4431239" #Available
C11="4425092" #Available
C12="4425100" #Available
WC="9999999999" #Invalid ID 

#Invalid Dates
W1="202501" #Wrong Format YYYYMM
W2="2025022" #Wrong Format YYYYMMD
W3="20270101" #Future Date
W4="202601022" #Too long
W5="2026-01-02" #Wrong Format YYYY-MM-DD
W6="2026-01-03 10:00" #Missing seconds
W7="2026-01-03 10" #Missing minutes/seconds
W8="2027-01-03 10:00:00" #Future Date

#Start Date
S1="20260102"
S2="2026-01-02 10:00:00"
S3="2026-01-04 10:00:00"
S4="2026-01-05 10:00:00"
S5="2026-01-06 10:00:00"

#End Date
E1="20260107"
E2="2026-01-03 11:00:00"
E3="2026-01-04 11:00:00"
E4="2026-01-05 11:00:00"
E5="2026-01-07 11:00:00"

# --- 1. Wrong Arguments ---
echo -e "\n 1. Wrong Arguments"
echo -e "\n 1.1 No args"
se2503
read -p "Press enter..."

echo -e "\n 1.2 Help"
se2503 --help
read -p "Press enter..."

echo -e "\n 1.3 Invalid command"
se2503 chargers
read -p "Press enter..."

# --- 2. Healthcheck ---
echo -e "\n 2. Healthcheck"
se2503 healthcheck
read -p "Press enter..."

# --- 3. Reset Points ---
echo -e "\n 3. Reset Points"
se2503 resetpoints
read -p "Press enter..."

# --- 4. Add Points ---
echo -e "\n 4. Add Points"
echo -e "\n 4.1 Missing --source"
se2503 addpoints
read -p "Press enter..."

echo -e "\n 4.2 Non-existent file"
se2503 addpoints --source "non_existent_file.csv"
read -p "Press enter..."

echo -e "\n 4.3 JSON file"
se2503 addpoints --source "$JSON"
read -p "Press enter..."

echo -e "\n 4.4 Valid file"
se2503 addpoints --source "$CSV"
read -p "Press enter..."

# --- 5. Points ---
echo -e "\n 5. Points"
echo -e "\n 5.1 All points"
se2503 points
read -p "Press enter..."

echo -e "\n 5.2 Filter by status: available"
se2503 points --status available
read -p "Press enter..."

echo -e "\n 5.3 Filter by invalid status"
se2503 points --status lalaland
read -p "Press enter..."

echo -e "\n 5.4 Format CSV"
se2503 points --format csv
read -p "Press enter..."

echo -e "\n 5.5 Format JSON"
se2503 points --format json
read -p "Press enter..."

echo -e "\n 5.6 Filter by status: malfunction and format CSV"
se2503 points --status malfunction --format csv
read -p "Press enter..."

echo -e "\n 5.7 Filter by status: charging and format JSON"
se2503 points --status charging --format json
read -p "Press enter..."

echo -e "\n 5.8 Filter by invalid status and format JSON"
se2503 points --status lalaland --format json
read -p "Press enter..."

echo -e "\n 5.9 Filter by status: offline and format CSV"
se2503 points --status offline --format csv
read -p "Press enter..."

echo -e "\n 5.10 Filter by status: offline and invalid format"
se2503 points --status offline --format lalaland
read -p "Press enter..."

# --- 6. Point ---
echo -e "\n 6. Point"
echo -e "\n 6.1 Missing --id"
se2503 point
read -p "Press enter..."

echo -e "\n 6.2 Non-existent ID"
se2503 point --id "$WC"
read -p "Press enter..."

echo -e "\n 6.3 Valid ID"
se2503 point --id "$C1"
read -p "Press enter..."

# --- 7. Reserve ---
echo -e "\n 7. Reserve"
echo -e "\n 7.1 Missing --id"
se2503 reserve
read -p "Press enter..."

echo -e "\n 7.2 Valid ID"
se2503 reserve --id "$C1"
read -p "Press enter..."

echo -e "\n 7.3 Reserved Charger ID"
se2503 reserve --id "$C1"
read -p "Press enter..."

echo -e "\n 7.4 Non-existent ID"
se2503 reserve --id "$WC"
read -p "Press enter..."

echo -e "\n 7.5 Charging Charger ID"
se2503 reserve --id "$C6"
read -p "Press enter..."

echo -e "\n 7.6 Malfunction Charger ID"
se2503 reserve --id "$C5"
read -p "Press enter..."

echo -e "\n 7.7 Offline Charger ID"
se2503 reserve --id "$C3"
read -p "Press enter..."

echo -e "\n 7.8 Reserve Available Charger ID with minutes"
se2503 reserve --id "$C7" --minutes 10
read -p "Press enter..." 

echo -e "\n 7.9 Reserve Available Charger ID with invalid minutes"
se2503 reserve --id "$C8" --minutes lalaland
read -p "Press enter..." 

echo -e "\n 7.10 Reserve Available Charger ID with negative minutes"
se2503 reserve --id "$C9" --minutes -10
read -p "Press enter..." 

echo -e "\n 7.11 Reserve Available Charger ID with zero minutes"
se2503 reserve --id "$C10" --minutes 0
read -p "Press enter..." 

echo -e "\n 7.12 Reserve Available Charger ID with more than 60 minutes"
se2503 reserve --id "$C11" --minutes 144
read -p "Press enter..." 

# --- 8. Update Point ---
echo -e "\n 8. Update Point"
echo -e "\n 8.1 Missing --id (Error expected)"
se2503 updpoint
read -p "Press enter..."

echo -e "\n 8.2 Missing Status and Price"
se2503 updpoint --id "$C1"
read -p "Press enter..."

echo -e "\n 8.3 Update Status to 'available'"
se2503 updpoint --id "$C1" --status available
read -p "Press enter..."

echo -e "\n 8.4 Update Price"
se2503 updpoint --id "$C1" --price 0.50
read -p "Press enter..."

echo -e "\n 8.5 Update Status to 'charging' and price"
se2503 updpoint --id "$C1" --status charging --price 0.90
read -p "Press enter..."

# --- 9. New Session ---
echo -e "\n 9. New Session"
echo -e "\n 9.1 Missing required args"
se2503 newsession --id "$C1" --starttime "$S1" --endtime "$E1"
read -p "Press enter..."

echo -e "\n 9.2 Wrong Date Formats"
se2503 newsession --id "$C12" --starttime "$W1" --endtime "$W2" --startsoc 10 --endsoc 30 --totalkwh 15 --kwhprice 0.5 --amount 7.5
read -p "Press enter..."
se2503 newsession --id "$C12" --starttime "$W3" --endtime "$W4" --startsoc 10 --endsoc 30 --totalkwh 15 --kwhprice 0.5 --amount 7.5
read -p "Press enter..."
se2503 newsession --id "$C12" --starttime "$S1" --endtime "$E1" --startsoc 10 --endsoc 30 --totalkwh 15 --kwhprice 0.5 --amount 7.5
read -p "Press enter..."
se2503 newsession --id "$C12" --starttime "$S1" --endtime "$W6" --startsoc 10 --endsoc 30 --totalkwh 15 --kwhprice 0.5 --amount 7.5
read -p "Press enter..."
se2503 newsession --id "$C12" --starttime "$S1" --endtime "$W7" --startsoc 10 --endsoc 30 --totalkwh 15 --kwhprice 0.5 --amount 7.5
read -p "Press enter..."

echo -e "\n 9.3 Start SOC > End SOC"
se2503 newsession --id "$C1" --starttime "$S2" --endtime "$E2" --startsoc 30 --endsoc 10 --totalkwh 15 --kwhprice 0.5 --amount 7.5
read -p "Press enter..."

echo -e "\n 9.4 End Time > Start Time"
se2503 newsession --id "$C1" --starttime "$E2" --endtime "$S2" --startsoc 10 --endsoc 30 --totalkwh 15 --kwhprice 0.5 --amount 7.5
read -p "Press enter..."

echo -e "\n 9.5 Total kWh < 0"
se2503 newsession --id "$C1" --starttime "$S2" --endtime "$E2" --startsoc 10 --endsoc 30 --totalkwh -15 --kwhprice 0.5 --amount 7.5
read -p "Press enter..."

echo -e "\n 9.6 kWh Price < 0"
se2503 newsession --id "$C1" --starttime "$S2" --endtime "$E2" --startsoc 10 --endsoc 30 --totalkwh 15 --kwhprice -0.5 --amount 7.5
read -p "Press enter..."

echo -e "\n 9.7 Amount < 0"
se2503 newsession --id "$C1" --starttime "$S2" --endtime "$E2" --startsoc 10 --endsoc 30 --totalkwh 15 --kwhprice 0.5 --amount -7.5
read -p "Press enter..."

echo -e "\n 9.8 Create Session 1"
se2503 newsession --id "$C1" --starttime "$S2" --endtime "$E2" --startsoc 10 --endsoc 30 --totalkwh 15 --kwhprice 0.5 --amount 7.5
read -p "Press enter..."

echo -e "\n 9.9 Create Session 2"
se2503 newsession --id "$C1" --starttime "$S3" --endtime "$E3" --startsoc 50 --endsoc 80 --totalkwh 20 --kwhprice 0.6 --amount 12
read -p "Press enter..."

echo -e "\n 9.10 Create Session 3"
se2503 newsession --id "$C1" --starttime "$S4" --endtime "$E4" --startsoc 20 --endsoc 40 --totalkwh 10 --kwhprice 0.5 --amount 5
read -p "Press enter..."

echo "9.11 Create Session 4"
se2503 newsession --id "$C1" --starttime "$S5" --endtime "$E5" --startsoc 60 --endsoc 90 --totalkwh 25 --kwhprice 0.6 --amount 15
read -p "Press enter..."

# --- 10. Sessions ---
echo -e "\n 10. Sessions"
echo -e "\n 10.1 Missing args"
se2503 sessions --id "$C1"
read -p "Press enter..."

echo -e "\n 10.2 Wrong Date Formats"
se2503 sessions --id "$C1" --from "$W1" --to "$W1"
read -p "Press enter..."
se2503 sessions --id "$C1" --from "$S2" --to "$E2"
read -p "Press enter..."

echo -e "\n 10.3 Invalid ID"
se2503 sessions --id "$WC" --from "$S1" --to "$E1"
read -p "Press enter..."

echo -e "\n 10.4 Format JSON"
se2503 sessions --id "$C1" --from "$S1" --to "$E1" --format json
read -p "Press enter..."

echo -e "\n 10.5 Format CSV"
se2503 sessions --id "$C1" --from "$S1" --to "$E1" --format csv
read -p "Press enter..."

echo -e "\n 10.6 Invalid format"
se2503 sessions --id "$C1" --from "$S1" --to "$E1" --format lalaland
read -p "Press enter..."

echo -e "\n 10.7 Sessions"
se2503 sessions --id "$C1" --from "$S1" --to "$E1"
read -p "Press enter..."

# --- 11. Point Status ---

echo -e "\n 11. Point Status"
echo -e "\n 11.1 Missing date args"
se2503 pointstatus --id "$C1"
read -p "Press enter..."

echo -e "\n 11.2 Wrong Date Formats"
se2503 pointstatus --id "$C1" --from "$W1" --to "$W1"
read -p "Press enter..."
se2503 pointstatus --id "$C1" --from "$S2" --to "$E2"
read -p "Press enter..."

echo -e "\n 11.3 Format JSON"
se2503 pointstatus --id "$C1" --from "$S1" --to "$E1" --format json
read -p "Press enter..."

echo -e "\n 11.4 Format CSV"
se2503 pointstatus --id "$C1" --from "$S1" --to "$E1" --format csv
read -p "Press enter..."

echo -e "\n 11.5 Invalid format"
se2503 pointstatus --id "$C1" --from "$S1" --to "$E1" --format lalaland
read -p "Press enter..."

echo -e "\n 11.6 Point Status"
se2503 pointstatus --id "$C1" --from "$S1" --to "$E1"
read -p "Press enter..."

# RESTART
echo -e "\n RESETING POINTS"
se2503 resetpoints
