# Reading and rebuilding the IBMS I dataset

The scope is the six subjects and three systems in [the master reference](sources/IBMS_Master_Import.md). Its source register describes a study compilation and concise restatements of historical prompts. The original TU syllabus, board scans and internal assessment scans named there were absent from this checkout. The page field refers to the paper listed in that register. The line field refers to the supplied master Markdown, counted from 1. The app retains the source's short year labels. There is no 2077 paper in this source.

The six files in [sources](sources/) remain intact. All 54 pages of the four PDFs have embedded text. The high-yield guide summarizes chapters already covered by the master. Both editions of the predictions, the mock papers and the last-day guide are study material. Only BOARD and INTERNAL rows from the master enter historical statistics. Repeated prompts across exams retain their own record IDs.

## What the hierarchy measures

- The 87 historical chapters use the subject and study block in their headings. The exam label on an internal record can differ from its study block. No mark is reassigned based on the inferred topic.
- The master lists theory separately from those chapters. [mappings.txt](mappings.txt) records the editorial crosswalk. Ten additional groups collect theory material outside the analysis headings. These groups have zero observed records and appear as Unranked in the interface. Four analysis chapters have no separate matching syllabus bullet. Their historical records remain available and topic coverage is undefined.
- The 252 theory bullets produce 260 topics. Seven bullets span multiple analytical chapters. The extractor splits them at concept boundaries, including a three-way split for poliovirus, rabies virus and Japanese encephalitis virus. Each topic retains its unaltered source bullet and section. Short titles derive from the first statement.
- The 551 learning-objective entries are study statements derived by splitting the topic text at sentence boundaries. The compilation does not enumerate official learning objectives. A short noun phrase can constitute one entry. The 19 practical syllabus bullets are kept separately and do not count as OSPE questions.
- A topic link is an editorial primary match within the supplied chapter. A question with a partial match has a review flag. Forty-four records lack a sufficiently specific match and have a null topic ID. For example, the analysis groups PCR under molecular techniques, but the matching biochemistry syllabus section does not name PCR. These records contribute to chapter marks and frequency and cannot establish coverage of a specific topic.
- One historical record may be a separately marked part. Q374 and Q375 share five marks, as do Q380 and Q381. Each pair has a common shared-group key. Individual marks for these rows are unknown. Count the five marks once for a complete pair. A subset containing only one member cannot establish that member's individual marks.

## Reproduction and maintenance

The browser reads the committed data.js directly. Regeneration requires Python 3.10+ and PyMuPDF. Run these from the project root.

```sh
python extract.py
python verify.py
```

The extractor reads the six documents, records file digests and skips byte-identical duplicates. Its source hash guard prevents applying a position-based crosswalk to a changed master. For a revised edition, review the source diff, maintain the chapter and topic IDs used for progress and practical links, update the crosswalk and expected source digest, and audit any changed reference totals.

The first two columns of the crosswalk are the one-based analysis chapter ordinal and assigned theory bullet ordinals. Suffixes identify splits in extract.py. Subsequent entries align with the question rows in chapter order. A question mark denotes a partial match. A dash denotes no matching topic. Supplemental groups use a title in place of question entries.

The independent verifier checks source transcription, page ranges, hierarchy membership, annual subject and system totals, chapter scores and shared marks. It cannot establish that the supplied restatements match unavailable scans or independently certify a clinical interpretation.
