# MTA-BUS
***Project Question: How can historical MTA Bus ridership data be used to recommend optimal travel times for passengers within a user defined time period.***

## What is this project?
This is a project I built to analyze MTA bus ridership and use the analysis to recommend optimal travel times for passengers within a user defined period. It is currently a prototype and uses historical data from Early October to Early-Mid November 2026 as well as live MTA data, though it does not use the live data for the analysis. It also only has data available for buses that run in Queens, New York (buses that start with Q). It is not meant to replace any existing applications or programs that achieve something similar. It is merely an exploration project meant for learning purposes and personal enjoyment.

## Why buses?
I have had many experiences in the past with riding MTA buses, and I always thought that it was frustrating how poor the MTA's scheduling can be. There are many instances of buses coming right after one and another and then having no buses come for a solid half an hour. I wanted to create something that could be used to alleviate the effects of the poor bus scheduling and allow users to optimize their schedules so that they aren't wasting time waiting for a bus that might not come for a long time.

## How does this project work?
The project has two main parts. The first part is the basic analyses: descriptive and prescriptive. The descriptive analysis uses historical ridership data provided by MTA themselves. It takes a user's input for day of the week and bus route and outputs a bar chart that allows users to easily compare which hours are ***typically*** the least busy. 

The prescriptive analysis takes the same two inputs as the descriptive analysis as well as two more inputs for a desired time window (lower and upper bounds). Once the values are established, it looks at the data and gives a specific time (rounded to the nearest hour) where ridership has been ***historically*** lowest. It is not necessarily accurate and does not guarantee that ridership will actually be that number or even close to that number.

The second part is the interactive part. The website uses the base logic established in the two analyses and provides a cleaner dashboard where users can easily input values instead of having to run python code into a terminal or IDE.

## Tech Stack (What tools did I use?)
- **Excel** to help with getting a clean look at the dataset and scrolling through rows early on.
- **Python (Pandas & Matplotlib.pyplot)** to help with creating the descriptive and prescriptive analyses and providing the base logic for the website.
- **Codex** to help with creating the website and integrating the live data into the website. I do not have any prior experience with building a website, especially with interactive elements, so I asked Codex to help me.
- **ChatGPT (Web)** to help with debugging, syntax lookup, and brainstorming.
- **Vercel** is a cloud platform used to host websites. It is what my prototype website is on.

## Limitations/Ideas for future models
- The dataset is only limited to one month. In the future, I'll see if making the historical dataset larger is feasible (to see if my laptop can run it something larger).
- The dataset is only limited to Queens buses. In the future, I'll see if I can expand the scope to add buses from the other boroughs like Brooklyn and Manhattan.
- The website is not coded myself. Due to the time limitations of this project, I did not think it was worth it to learn how to build a website from scratch. In future iterations, I can maybe understand a bit more about web development so I can understand how it works more thoroughly.

*The below overview is written by Codex.*

### Website overview

The project now includes a lightweight Vite website that turns the second descriptive and prescriptive analyses into an interactive dashboard.

The deployed dashboard helps users compare expected ridership by route, day of the week, and hour. Users select a route, date, and time range, then receive a chart and a recommendation identifying the lower-ridership travel periods within that window.

The interface is built with standard HTML, CSS, and vanilla JavaScript, with no frontend framework or database dependency. `src/main.js` manages the page and user interactions, `src/analysis.js` contains the filtering and recommendation logic, and `src/styles.css` provides the responsive layout and visual styling.

Historical ridership is stored as the compact browser-ready file `public/data/ridership.json`, generated from the project's cleaned bus data. The browser loads these summaries, uses the selected date to determine the weekday, filters by route and time range, and displays hourly averages and a recommended lower-ridership period.

The live-data panel requests current vehicle positions and stop arrivals through `api/live.js`. This Vercel serverless function keeps the MTA Bus Time API key on the server and returns only the fields needed by the dashboard.

### Deployed website

**[Open the Bus Flow Ridership Explorer](https://website-prototype-jade.vercel.app)**

Demo Instructions (To test the website yourself).
**1. Open the Bus Flow Ridership Explorer.
2. Enter route Q06.
3. Choose Friday, such as 12/18/2026.
4. Set the time window from 6:00 AM to 10:00 AM.
5. Click Analyze route.
6. Try stop ID 550027 and click refresh live data.**

### Youtube Demo
(https://youtu.be/Rk9z8Af2k1M)

