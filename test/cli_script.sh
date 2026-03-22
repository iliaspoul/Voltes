#!/bin/bash

CSV="test/test_points.csv"
X="4704813"
S1="20240101"
S2="20240102"
E1="20240101"
E2="20240102"
S1_FULL="2024-01-01 10:00:00"
S2_FULL="2024-01-02 10:00:00"
E1_FULL="2024-01-01 11:00:00"
E2_FULL="2024-01-02 11:00:00"

echo -e "\nExecuting: healthcheck"
se2503 healthcheck
read -p "Press enter to continue..."

echo -e "\nExecuting: resetpoints"
se2503 resetpoints
read -p "Press enter to continue..."

echo -e "\nExecuting: addpoints"
se2503 addpoints --source "$CSV"
read -p "Press enter to continue..."

echo -e "\nExecuting: healthcheck"
se2503 healthcheck
read -p "Press enter to continue..."

echo -e "\nExecuting: points --status available"
se2503 points --status available
read -p "Press enter to continue..."

echo -e "\nExecuting: points --status charging"
se2503 points --status charging
read -p "Press enter to continue..."

echo -e "\nExecuting: points --status offline"
se2503 points --status offline
read -p "Press enter to continue..."

echo -e "\nExecuting: point --id $X"
se2503 point --id $X
read -p "Press enter to continue..."

echo -e "\nExecuting: reserve --id $X"
se2503 reserve --id $X
read -p "Press enter to continue..."

echo -e "\nExecuting: points --status reserved"
se2503 points --status reserved
read -p "Press enter to continue..."

echo -e "\nExecuting: point --id $X"
se2503 point --id $X
read -p "Press enter to continue..."

echo -e "\nExecuting: updpoint --id $X --status available"
se2503 updpoint --id $X --status available
read -p "Press enter to continue..."

echo -e "\nExecuting: point --id $X"
se2503 point --id $X
read -p "Press enter to continue..."

echo -e "\nExecuting: reserve --id $X"
se2503 reserve --id $X
read -p "Press enter to continue..."

echo -e "\nExecuting: points --status reserved"
se2503 points --status reserved
read -p "Press enter to continue..."

echo -e "\nExecuting: newsession --id $X --starttime $S1_FULL  --endtime $E1_FULL --startsoc 10 --endsoc 30 --totalkwh 15 --kwhprice 0.5  --amount 7.5 "
se2503 newsession --id "$X" --starttime "$S1_FULL" --endtime "$E1_FULL" --startsoc 10 --endsoc 30 --totalkwh 15 --kwhprice 0.5 --amount 7.5
read -p "Press enter to continue..."

echo -e "\nExecuting: pointstatus --id $X --from $S1 --to $E1"
se2503 pointstatus --id "$X" --from "$S1" --to "$E1"
read -p "Press enter to continue..."

echo -e "\nExecuting: point --id $X"
se2503 point --id $X
read -p "Press enter to continue..."

echo -e "\nExecuting: newsession --id $X --starttime $S2_FULL  --endtime $E2_FULL --startsoc 50 --endsoc 80 --totalkwh 20 --kwhprice 0.6  --amount 12 "
se2503 newsession --id "$X" --starttime "$S2_FULL" --endtime "$E2_FULL" --startsoc 50 --endsoc 80 --totalkwh 20 --kwhprice 0.6 --amount 12
read -p "Press enter to continue..."

echo -e "\nExecuting: sessions --id $X --from $S1 --to $E2"
se2503 sessions --id "$X" --from "$S1" --to "$E2"
read -p "Press enter to continue..."

echo -e "\nExecuting: pointstatus --id $X --from $S1 --to $E2"
se2503 pointstatus --id "$X" --from "$S1" --to "$E2"
read -p "Press enter to continue..."