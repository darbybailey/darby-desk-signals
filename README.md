# Signal Atlas · Darby Desk

Local evidence replay and direct relationship exploration. Open **index.html** in a current desktop browser beside the other files in this folder. No build, sign-in or service is needed. The West Quay observations are fictional.

Move the cutoff to March 2024. The February agreement first recorded in April stays hidden until April. Select a bar to isolate an interval. Select a related observation to see its own evidence. Reset filters restores the full range. Save view downloads the rows in the current selection.

## Input

Import a UTF-8 CSV or JSON array of 1–5,000 rows up to 2 MiB. Use a unique string ID (64 characters), event and first-recorded calendar dates, a title (240) and source name (160). Optional fields are tags (up to 16 of 60 characters, pipe-separated in CSV or a JSON array) and note (2,000). Use the exact headings. Quote CSV fields containing commas, line breaks or quotes.

```csv
id,event,recorded,title,source,tags,note
sample-1,2024-02-01,2024-02-03,Reading room opens,Example Bulletin,library|access,Fictional example
```

The time slider steps through availability dates. A record enters the view on the later of its event and first-recorded dates. The histogram counts by event date, recomputing intervals after changes to the search or cutoff. Related rows rank by the number of overlapping lowercased tags plus one for the identical case-sensitive source label. Links are associations only. Historical accuracy relies on the recorded dates supplied and on the contents actually having been known then. This starter does not reconstruct earlier versions or predict outcomes.

Imported data replaces the in-memory session. Reloading clears it. Exported JSON contains the visible rows and their full notes. A very large CSV converted to JSON can exceed the import limit. Split such files before reimport.

## Tests

Run `node --test atlas.test.js` with Node.js 22 or later. The pure evidence model lives in atlas.js. view.js handles rendering, local file access and downloads. No other application is needed.
