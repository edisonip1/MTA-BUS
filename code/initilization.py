import pandas as pd

# sample = pd.read_csv("data/Mtabus.csv", nrows=1000)
# print(sample)

total = pd.read_csv("data/Mtabus.csv", low_memory=False)
#convert timestamp to actual date time format
total["transit_timestamp"] = pd.to_datetime(total["transit_timestamp"])

#create new columns to seperate the timestamp data, and remove the timestamp column
total["day"] = total["transit_timestamp"].dt.day_name()
total["date"] = total["transit_timestamp"].dt.date

#adjust hour column to show AM/PM and use std time instead of military
total["hour"] = total["transit_timestamp"].dt.time
total = total.drop(columns = ['transit_timestamp'])

#limit bus routes to Q only (No QM)
bus_routes = total["bus_route"].astype("string").str.strip().str.upper()

is_queens = bus_routes.str.startswith("Q", na=False)
is_express = bus_routes.str.startswith("QM", na=False)

total = total.loc[is_queens & ~is_express].copy()

ridership = total['ridership'].astype("string")
ridership = total['ridership'].str.replace(",","", regex=False).str.strip()
total['ridership'] = pd.to_numeric(ridership)


#total.to_csv("Bus_improved2.csv", index=False) 
#uncomment only if necessary

