# MTA-BUS
# Project Question: How can historical MTA Bus ridership data be used to recommend optimal travel times for passengers within a user defined time period.
Project to analyze MTA Bus routes

## Ridership Explorer website

The project now includes a lightweight Vite website that turns the second descriptive and prescriptive analyses into an interactive dashboard.

### Run locally

The source CSVs should remain in `data/`:

- `data/Busfinal.csv` is the normalized runtime source.
- `data/Mtabus.csv` is the raw source used by the existing initialization workflow.

Build the compact browser dataset and start the dependency-free development server:

```bash
npm run build:data
npm run dev
```

The generated `public/data/ridership.json` is the small static asset loaded by the browser. The full CSV files are intentionally ignored by Git because they are large; regenerate the JSON artifact whenever `Busfinal.csv` changes and commit the generated artifact with the website.

### Production build

```bash
npm run build
npm run preview
```

Run `npm run build` to verify the static site before deployment. Vercel can deploy the project as a static site without installing frontend dependencies. The deployed site reads the committed `public/data/ridership.json` file and does not need a Python server or database.
