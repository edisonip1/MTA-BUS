import pandas as pd

df = pd.read_csv("data/Busfinal.csv", low_memory=False)
df["hour"] = df.hour.str[:2].astype(int)

#prompt user for desired day of the week
valid_days = df["day"].str.strip().str.lower().unique()
while True:
    day = str(input("What day of the week are you going?")).strip().lower()
    if day in valid_days:
        break
    else:
        print("That is not a valid day. Please try again")

#prompt user for desired route
valid_routes = df["bus_route"].str.strip().str.upper().unique()
while True:
    route = str(input("What bus route are you riding?")).strip().upper()
    if route in valid_routes:
        break
    else:
        print("That is not a valid route. Please try again.")

#prompt user for desired hour(s)
while True:
    try:
        lower_bound = int(input("What is the earliest time you can catch the bus?"))
        if (lower_bound < 0) or (lower_bound > 23):
            print("That is not a valid time. Please try again.")
        else:
            break
    except ValueError:
        print("That is not a number. Please enter a number between 0 and 23.")

while True:
    try:
        upper_bound = int(input("What is the latest time you can catch the bus?"))
        if (upper_bound < 0) or (upper_bound > 23):
            print("That is not a valid time. Please try again.")
        elif (upper_bound < lower_bound):
            print(f"Your time must be later than {lower_bound}. Please try again")
        else:
            break
    except ValueError:
        print(f"That is not a number. Please enter a number between {lower_bound} and 23.")

df2 = df[(df['hour'] >= lower_bound) & 
              (df['hour'] <= upper_bound)]
df2 = df2[(df2['bus_route'].str.strip().str.upper() == route) & 
                    (df2['day'].str.strip().str.lower() == day)]

total_r = df2.groupby(['date','hour'])['ridership'].sum()
average_r = total_r.groupby('hour').mean()

#expanded from first prescriptive analysis
hours_with_boarding = average_r[average_r > 0]
#checks for empty records
if average_r.empty:
    print("No ridership records found for that route, day, and time window.")
#checks for records that have two or more instances of 0
elif hours_with_boarding.empty:
    print("No boardings were recorded at that time. Check the bus schedule.")
else:
    best_hour = hours_with_boarding.idxmin()
    lowest_rider = hours_with_boarding.loc[best_hour]
    time_label = f"{best_hour % 12 or 12} {'AM' if best_hour < 12 else 'PM'}"

    print(f"Recommended boarding hour: {time_label}")
    print(f"Historical ridership at the time on {route}: {lowest_rider.round(0)}")
    