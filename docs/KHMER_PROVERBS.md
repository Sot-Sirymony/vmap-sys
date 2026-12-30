# Loading the Khmer Proverbs (V137)

The app comes with an **AI translation** of the public-domain English (`backend/src/main/resources/proverbs/km-ai.tsv`,
so far chapters 30 and 31, not yet checked by a Khmer reader). It loads by itself. No published Khmer Bible text is in
the repository: that comes only from a private file, which replaces the AI translation. [BRD 137](BRD%20Sprint%202/BRD_VMS_v137.md), section 5.2.

## Before anything

1. Get **written permission** from the rights holder. Ask for: storing the whole of Proverbs on the server and in its
   backups, showing it to signed-in users, and the exact notice to show.
2. Never commit the file or paste its text into this repository, an issue or a pull request. The repository is public.

## The file

UTF-8, one verse per line, three fields separated by **tab** characters:

```text
# version: <name of the Khmer version>
# notice: <the notice the rights holder asks for, on one line>
1	1	<Khmer text of chapter 1, verse 1>
1	2-3	<Khmer text where the Khmer version joins verses 2 and 3>
```

- Chapter and verse are counted **as in the English text** (World English Bible). Where the Khmer version numbers
  differently, move the words to the English number. Compare all 915 verses.
- A verse that is left out shows in English.
- Other lines starting with `#`, and empty lines, are ignored.

## Loading it

Set `PROVERBS_KM_FILE` to the file's path on the server and restart. On Render, add the file under **Environment →
Secret Files** of the backend service (for example `proverbs_km.tsv`) and set
`PROVERBS_KM_FILE=/etc/secrets/proverbs_km.tsv`. This Render set-up has not been tried; check the log after the restart.

The log says `Khmer Proverbs loaded: N of 915 verses`, or `not loaded` with the line and reason. A file with any
mistake changes nothing. Each start replaces the stored text with the file's.

## Removing it

Unset `PROVERBS_KM_FILE`, set `PROVERBS_KM_BUNDLED=false` (or the AI translation loads again), then on the database:

```sql
delete from proverbs_km_edition;
delete from proverbs_verses_km;
```

## Possible source: YouVersion

Notes on reading the 2005 Khmer version from the YouVersion API: [YOUVERSION_API.md](YOUVERSION_API.md).
