# this is the basis for all prescriptive analysis
import pandas as pd

df = pd.read_csv("data/Busfinal.csv", low_memory=False)
df["hour"] = df.hour.str[:2].astype(int)

while True:
    try:
        lower_bound = int(input("What is the earliest time you can catch the bus (round to"
        " the nearest hour)?"))
        if (lower_bound < 0) or (lower_bound > 23):
            print("Your time is not valid. Please select an hour between 0 and 23.")
        else:
            break
    except ValueError:
        print("Not a valid number. Please enter a whole number.")
while True:
    try:
        upper_bound = int(input("What is the latest time you can catch the bus (round to"
        " the nearest hour)?"))
        if (upper_bound < lower_bound):
            print("Your time must be later than your earlier time.")
        elif (upper_bound < 0) or (upper_bound > 23):
            print("This is not a valid time. Please selecting an hour between"
                  f" {lower_bound} & 23.")
        else: 
            break
    except ValueError:
        print("Not a valid number. Please enter a whole number.")

#adjust later to accept user inputs for both bus route and day
df2 = df[(df['hour'] >= lower_bound) & 
              (df['hour'] <= upper_bound)]
df2 = df2[(df2['bus_route'].str.strip().str.lower() == "q27") & 
                    (df2['day'].str.strip().str.lower() == "monday")]

total_r = df2.groupby(['date','hour'])['ridership'].sum()
average_r = total_r.groupby('hour').mean()

print(f"Recommend Boarding Time: {average_r.idxmin()}\n"
      f"Estimated number of passengers: {average_r.min().round(0)}")
