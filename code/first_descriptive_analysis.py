# this analysis is the basis for the descriptive analysis. 
# generalize this for all values rather than just mondays
import pandas as pd

df = pd.read_csv("data/Busfinal.csv", low_memory=False)
df['hour'] = df['hour'].str[:2].astype(int)

route = "Q27"

is_monday = df['day'].str.lower().str.strip() == "monday"
is_route = df['bus_route'].str.upper().str.strip() == route
selected = df.loc[is_monday & is_route]

daily_hourly_rides = selected.groupby(["date","hour"])["ridership"].sum()
avg_monday_rides = daily_hourly_rides.groupby("hour").mean().sort_index()

hours = [
    f"{hour % 12 or 12} {'AM' if hour < 12 else 'PM'}"
    for hour in avg_monday_rides.index
]

import matplotlib.pyplot as plt

plt.figure(figsize=(12,4))
plt.plot(hours, avg_monday_rides.values, marker = "o")
plt.title("Q27 Average Monday Ridership by Hour")
plt.xlabel("Hour of Day")
plt.xticks(fontsize = 7)
plt.ylabel("Average Ridership")
plt.show()
