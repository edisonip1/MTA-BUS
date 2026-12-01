import pandas as pd

df = pd.read_csv("data/Bus_improved2.csv", low_memory=False)

route = "Q27"

is_monday = df['day'].str.lower().str.strip() == "monday"
is_route = df['bus_route'].str.upper().str.strip() == route
selected = df.loc[is_monday & is_route]

daily_hourly_rides = selected.groupby(["date","hour"])["ridership"].sum()
avg_monday_rides = daily_hourly_rides.groupby("hour").mean().sort_index()

hours = avg_monday_rides.index.astype(str).str[:2].astype(int)

import matplotlib.pyplot as plt

plt.figure(figsize=(10,4))
plt.plot(hours, avg_monday_rides.values, marker = "o")
plt.title("Q27 Average Monday Ridership by Hour")
plt.xlabel("Hour of Day")
plt.xticks(range(0,24,1))
plt.ylabel("Average Ridership")
plt.show()