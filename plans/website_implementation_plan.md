# Website Implementation Plan: MTA Bus Ridership Explorer

## Goal

Build a lightweight, deployable website that converts the second descriptive and second prescriptive Python analyses into an interactive browser experience.

The user will select:

- A calendar date, used to determine the weekday for the historical comparison.
- A bus route through a searchable dropdown/typeahead control.
- An inclusive 24-hour time range using a dual-handle range slider.

The website will then display hourly historical average ridership for the selected route and weekday within the selected time range, plus a recommendation identifying the hour or hours with the lowest average ridership.

The recommendation must be described as the historical hour with the lowest ridership, not as a guarantee of least crowded service on a particular future trip.

## Context from codebase exploration

- `code/second_descriptive_analysis.py` reads `data/Busfinal.csv`, normalizes the `hour`, `bus_route`, and `day` values, groups ridership by `date` and `hour`, averages across dates, and plots hourly ridership for a selected route and weekday.
- `code/second_prescriptive_analysis.py` applies the same route/day filtering plus an inclusive lower and upper hour bound, then chooses the minimum average hourly ridership. Its current implementation excludes zero-ridership hours; the website will intentionally retain zero-ridership hours per the agreed product behavior.
- `code/initilization.py` shows how the source data is transformed from `data/Mtabus.csv`: timestamps become `day`, `date`, and `hour`; routes are limited to regular Queens routes beginning with `Q` while excluding `QM`; ridership values are converted to numeric.
- The repository currently contains analysis scripts and documentation but no web framework, package manifest, tests, or visible `data/` files. `.gitignore` excludes `data/`.
- The implementation therefore needs to add the website structure and ensure the deployable data artifact is available to the browser. The expected source files are `data/Busfinal.csv` and, if needed for preprocessing, `data/Mtabus.csv`.

## Agreed decisions

- Deployment target: Vercel.
- Implementation style: lightweight client-side website; no server or database is required for the analysis.
- Data access: the processed ridership data is bundled with the site as a static asset. The browser must not depend on an interactive Python process.
- Main outputs: an hourly comparison chart and a lowest-ridership recommendation.
- Date behavior: a date picker is used, but the selected date supplies only its weekday. Historical averages are calculated across all available dates matching that weekday, route, and hour.
- Time behavior: the selected start and end hours are inclusive.
- Recommendation behavior: include zero-ridership hours; return all tied minimum hours and show each hour with its corresponding ridership value.
- Empty-state behavior: show an explanatory no-data message and suppress/disable the chart when no matching records exist.
- Visual direction: transport-inspired, without requiring an MTA-branded design.
- Methodology: include a concise explanation of the historical averaging and the limitation that the recommendation is not a guarantee for a specific trip.
- Defaults: current date, a valid initial route, and the full 24-hour range.

## Proposed design

### Technology and deployment

Use a small Vite-based JavaScript application with a charting library such as Chart.js. Vite provides a simple build output suitable for Vercel while keeping the runtime and project structure small. The app should be deployable with the standard Vercel build command and should not require a custom backend.

Recommended structure:

```text
index.html
package.json
src/
  main.js
  styles.css
  analysis.js
public/
  data/
    Busfinal.csv
```

If the source CSV is too large or inconvenient to parse in the browser, add a one-time preprocessing script that converts the normalized CSV to a compact JSON asset during the build. The original `data/Busfinal.csv` and `data/Mtabus.csv` remain the source/reference files; the generated browser asset is the runtime input.

### Data normalization

At load time, normalize fields consistently with the Python scripts:

- Trim and uppercase `bus_route`.
- Trim and lowercase `day` for comparisons, while preserving title case for labels.
- Convert the first two characters of `hour` to an integer hour from 0 through 23. Support both the normalized CSV representation and the timestamp-derived representation if necessary.
- Convert ridership strings by removing commas and parsing as numbers.
- Parse `date` into a stable date key.
- Ignore malformed rows with missing route, weekday, hour, date, or nonnumeric ridership, while reporting a user-friendly load error if the dataset cannot be read.

The app should use `Busfinal.csv` as its primary runtime dataset. `Mtabus.csv` is only needed if the normalized file must be regenerated or if the implementation establishes a build-time preprocessing step from the raw source.

### Analysis functions

Keep calculation logic separate from the UI in `src/analysis.js` and make it pure/testable.

1. `getAvailableRoutes(records)` returns sorted unique normalized routes.
2. `filterRecords(records, route, weekday)` filters by normalized route and weekday.
3. `getAverageRidershipByHour(records, route, weekday)`:
   - Groups records by `date` and `hour`.
   - Sums ridership for each date/hour pair, matching the Python logic.
   - Averages those date/hour totals by hour.
   - Returns hours in numeric order.
4. `getWindowedHourlyData(hourlyAverages, startHour, endHour)` returns every available hour in the inclusive range. Existing zero values must remain in the result.
5. `getLowestRidershipHours(windowedData)` finds the minimum numeric ridership and returns all hours equal to that minimum, along with the minimum value.

The displayed chart should use the historical hourly averages for the selected route and weekday, restricted to the selected time window. The chart should make zero values visible and use 12-hour labels with AM/PM while retaining 24-hour numeric values internally.

### User interface

Create a single responsive dashboard page with:

- A transport-inspired header explaining the purpose of the tool.
- A control panel containing:
  - Searchable route select/typeahead.
  - Native date picker.
  - Dual-handle 0–23 hour range slider.
  - Visible start/end labels and an accessible text equivalent for the range.
  - Analyze/update button if updates are not fully reactive.
- A results section containing:
  - A chart titled with route, weekday, and selected time window.
  - A recommendation card saying “Lowest historical ridership hour(s)” and listing all tied hours with their ridership values.
  - A small methodology note.
- Loading, invalid-input, dataset-load-error, and no-matching-records states.

The route control should prevent arbitrary invalid routes from being submitted while still allowing typing to quickly find a route. The slider must prevent the end hour from becoming earlier than the start hour; changing either handle should preserve an inclusive valid range.

### Chart behavior

Use a bar chart for the selected window, as requested. Each bar represents one hour and its average historical ridership. Include:

- Explicit zero-height bars or a visible baseline for zero-ridership hours.
- Hour labels in readable AM/PM format.
- A highlighted color for the minimum hour(s), including ties.
- Tooltip values with the ridership value and hour.
- Responsive sizing for mobile and desktop.

When a query returns no data, destroy or hide the previous chart so stale results are not mistaken for the current selection.

## Implementation steps

1. Add the Vite project manifest and minimal app entry point.
2. Confirm the expected datasets exist at `data/Busfinal.csv` and `data/Mtabus.csv`; decide whether to copy/generate a browser-friendly asset under `public/data/` during setup.
3. Implement CSV loading and normalization.
4. Implement the pure filtering, aggregation, windowing, and tie-aware recommendation functions.
5. Build the route search/dropdown, date picker, and inclusive dual-handle time slider.
6. Render the chart and recommendation card from the same computed result state.
7. Add loading, validation, no-data, and dataset-error handling.
8. Apply responsive transport-inspired styling and accessible labels/focus states.
9. Add automated tests for the analysis functions and representative UI behavior.
10. Configure Vercel build/deployment settings and document local development and deployment commands.

## Testing and verification

### Data and logic tests

- Route/day filtering is case- and whitespace-tolerant.
- Date/hour grouping sums multiple records on the same date and hour before averaging.
- A selected range includes both endpoints.
- Zero-ridership hours remain visible and can be recommended.
- Multiple equal minimum values return all tied hours.
- Results are sorted chronologically.
- Missing route/day data returns an empty result rather than throwing.
- Invalid or malformed ridership rows do not silently produce `NaN` chart values.

### UI tests/manual checks

- Route search finds valid routes and rejects unavailable routes.
- Date selection correctly displays the derived weekday.
- Slider labels update and enforce a valid inclusive range.
- Chart title and recommendation update together.
- Empty states remove stale chart/recommendation content.
- The page remains usable on narrow screens and with keyboard navigation.
- Tooltips and minimum-hour highlighting agree with the recommendation card.

### Deployment verification

- Run the production build locally.
- Verify the built site can fetch its static data asset from the deployed path.
- Deploy to a Vercel preview and test a representative route, weekday, full-day range, narrow range, zero-ridership result, tie result, and no-data result.

## Risks and mitigations

- **Dataset absent or ignored by Git:** `.gitignore` currently excludes `data/`, and no data files are visible in the repository. Add an explicit tracked web-safe artifact or adjust the data workflow so Vercel receives the required runtime file without exposing unintended raw data.
- **Large browser payload:** If `Busfinal.csv` is large, preprocess it to compact JSON or a route/day/hour aggregate while preserving the date/hour grouping semantics.
- **Mismatch between Python and browser grouping:** Unit-test the JavaScript aggregation against hand-calculated fixtures based on the Python logic.
- **Calendar interpretation:** Document that a selected date determines a weekday and does not query ridership for that exact future date.
- **Sparse data:** Display missing hours as unavailable rather than inventing zeroes. Preserve actual zero-ridership observations when they exist.
- **Tied minima:** Keep tie handling in the analysis layer so the chart highlight and recommendation card cannot diverge.
- **Accessibility of range slider:** Provide visible numeric labels and a text explanation because dual sliders can be difficult to interpret with assistive technology.

## Open questions

No product decisions remain open. Implementation must still confirm the actual CSV schemas and sizes once `data/Busfinal.csv` and `data/Mtabus.csv` are available, because those facts determine whether direct browser CSV parsing or a generated static JSON asset is the better runtime format.
