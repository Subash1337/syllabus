# OSPE and OSKEY imports

Use Import & export → Download topic IDs to look up the chapter and topic
for each station. Match each record to one topic. Keep uncertain records for
review before import. No station data ships with this project.

Choose Import questions and select a UTF-8 JSON file. The file can contain an
array of records or an object with an `ospe` array. Use one record per
question or independently assessed station. Repeat appearances in different
papers need distinct IDs. Preserve the exact source wording and page.

| Field | Value |
| --- | --- |
| `id` | Stable, unique string of 1–80 letters, digits, underscores or hyphens, beginning with a letter or digit. Use ASCII. Existing theory question IDs are reserved. |
| `chapterId`, `topicId` | Strings from the same row of the downloaded topic list. The app derives subject and system from the chapter. |
| `year` | Four-digit BS year as an integer in 2000–2199. |
| `type` | One of `Image spotter`, `Viva`, `Clinical case`, `Specimen identification`, `Practical station`. |
| `prompt` | Nonempty question text. |
| `source` | Nonempty source filename or paper identifier. |
| `page` | One-based positive integer page number. |
| `number` | Optional printed identifier, as text or an integer. |
| `marks` | Optional nonnegative number. Omit when unknown. |
| `image` | Optional app-relative PNG, JPEG, GIF or WebP path under `sources/`. Use letters, numbers, hyphens or underscores for subfolders. File names may also contain spaces and periods. |

Deploy images alongside the app before importing their paths. JSON files
carry references only. An import cannot check the contents of a source page
or whether the image exists. Additional properties are discarded.

The app validates the whole file before writing. Identical records are skipped.
An existing ID with different content blocks the import. Reconcile the source
and identifier before trying again. Practical imports only write the browser's
`medscope-ospe` key.

## Moving to a new browser

1. Export questions and progress separately and keep both JSON files.
2. On the destination, import the practical questions first.
3. Import the progress file. Existing states omitted from that file stay in
   place. You can cancel before conflicting states change.

The progress export has a `progress` object. Its keys are theory topic IDs,
practical objective IDs, or `ospe:` followed by a practical question ID.
Values are 0 for Not Started, 1 for Studied, 2 for Needs Revision and 3 for
Exam Ready. Progress lives in `medscope-progress` for this browser and site.
Clearing site storage removes both local datasets.
