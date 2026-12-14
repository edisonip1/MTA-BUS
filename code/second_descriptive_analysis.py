import pandas as pd

df = pd.read_csv("data/Busfinal.csv", low_memory=False)
df['hour'] = df['hour'].str[:2].astype(int)

valid_routes = df['bus_route'].str.strip().str.upper().unique()

#prompt user for the desired route
while True:
    route = str(input("What bus route are you taking?")).strip().upper()
    if route in valid_routes:
        break
    else:
        print("That is not a valid route. Please enter a valid route.")

valid_days = df['day'].str.strip().str.lower().unique()

#prompt user for the desired day
while True:
    day = str(input("What day of the week would you like to go?")).strip().lower()
    if day in valid_days:
        break
    else:
        print("That is not a valid day. Please try again.")

is_route = df['bus_route'].str.strip().str.upper() == route
is_day = df['day'].str.strip().str.lower() == day
desired = df.loc[is_route & is_day]

daily_hourly_rides = desired.groupby(["date","hour"])["ridership"].sum()
avg_day_rides = daily_hourly_rides.groupby("hour").mean().sort_index()

hours = [
    f"{hour % 12 or 12} {'AM' if hour < 12 else 'PM'}"
    for hour in avg_day_rides.index
]

import matplotlib.pyplot as plt

plt.figure(figsize=(12,4))
plt.plot(hours, avg_day_rides.values, marker = "o")
plt.title(f"{route.upper()} Average {day.title()} Ridership by Hour")
plt.xlabel("Hour of Day")
plt.xticks(fontsize = 7)
plt.ylabel("Average Ridership")
plt.show()



