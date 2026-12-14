# this analysis is the basis for the descriptive analysis. 
# generalize this for all values rather than just mondays
import pandas as pd

df = pd.read_csv("data/Busfinal.csv", low_memory=False)
df["hour"] = pd.to_datetime(df["hour"])
df["hour"] = df["hour"].dt.strftime("%I:%M %p")

route = "Q27"

is_monday = df['day'].str.lower().str.strip() == "monday"
is_route = df['bus_route'].str.upper().str.strip() == route
selected = df.loc[is_monday & is_route]

daily_hourly_rides = selected.groupby(["date","hour"])["ridership"].sum()
avg_monday_rides = daily_hourly_rides.groupby("hour").mean().sort_index()

hours = avg_monday_rides.index.astype(str)

import matplotlib.pyplot as plt

plt.figure(figsize=(15,4))
plt.plot(hours, avg_monday_rides.values, marker = "o")
plt.title("Q27 Average Monday Ridership by Hour")
plt.xlabel("Hour of Day")
plt.xticks(range(0,24,1), fontsize=5)
plt.ylabel("Average Ridership")
plt.show()
