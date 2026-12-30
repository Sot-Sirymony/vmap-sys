# YouVersion Platform API Integration Guide

> **Project note, 30 Dec 2026.** Reference for later. **Not built yet:** Vmap does not call YouVersion.
>
> - **Checked** against the official SDK `@youversion/platform-core` 3.6.0: the host `api.youversion.com`, the
>   `X-YVP-App-Key` header and `GET /v1/bibles/{id}/passages/{passage_id}`. The rest of this guide, including the
>   version IDs, the audio details and the portal address, has **not** been tested with a real request.
> - **Open:** confirm that the app key is licensed for version 85; read the terms on commercial use, caching, storage
>   and attribution before building.
> - **Key:** keep it only on the server (planned Render variable `YOUVERSION_APP_KEY`; section 6 calls it
>   `YVP_APP_KEY`, choose one when building). Never commit it or send it to the browser.
> - **Scope:** BRD v137 asks for Khmer text. KJV and audio are not in any BRD; today's English is the World English
>   Bible.
> - **Today's Khmer** is an AI translation of Proverbs 30 and 31: see [KHMER_PROVERBS.md](KHMER_PROVERBS.md).
**Focus:** Khmer Standard Version 2005 (គខប) & English King James Version (KJV)

This document provides a complete guide to integrating the **YouVersion Platform REST API** to retrieve both **written verse text** and **chapter/verse audio playback** for the Khmer Standard Version 2005 and the English King James Version.

---

## 1. Target Bible Versions

| Translation | Language | YouVersion `bible_id` | Short Name |
| :--- | :--- | :--- | :--- |
| **ព្រះគម្ពីរភាសាខ្មែរបច្ចុប្បន្ន ២០០៥** (Khmer Standard Version 2005) | Khmer (`km`) | **`85`** | គខប / KHSV05 |
| **King James Version** (1769/1954 edition) | English (`en`) | **`1`** | KJV |

---

## 2. Prerequisites & Authentication

Before making requests, you must register your application and obtain an App Key:

1. **Developer Portal:** Create an account and register your app at `platform.youversion.com`.
2. **License Approval:** Under your app's **Licenses**, ensure both **Khmer Standard Version 2005 (`85`)** and **King James Version (`1`)** are approved and enabled.
   * *Note:* Khmer 2005 (`85`) is published by the Bible Society in Cambodia (UBS). Verify whether your app has access to both its text and audio endpoints separately.
3. **Base URL:** `https://api.youversion.com` (Staging/Dev: `https://api-dev.youversion.com`)
4. **Required Header:** Include your App Key on every API request:
   ```http
   X-YVP-App-Key: YOUR_APP_KEY_HERE
   ```
5. **Important Note on Audio URLs:** The MP3/HLS audio URLs returned inside `playback_sources` are signed CDN URLs. **Do not** attach your `X-YVP-App-Key` header when loading or streaming the audio file itself.

---

## 3. Core Workflows

### A. Fetching Written Verse Text
Use the **Bibles** endpoint with `bible_id=85` (Khmer) and `bible_id=1` (KJV):

```http
GET https://api.youversion.com/v1/bibles/85/passages/{passage_id}
GET https://api.youversion.com/v1/bibles/1/passages/{passage_id}
```
* **`passage_id` format:** 3-letter USFM book code + chapter + verse (e.g., `JHN.3.16`, `PRO.3.5`, `PSA.23.1`).

### B. Fetching Verse Audio (with Timings)
Because the Audio Bibles API delivers audio at the **chapter level**, playing a single verse requires fetching the chapter audio and clipping playback using the `timings` array:

1. **List available Audio Bibles** filtered by `bible_id`:
   ```http
   GET https://api.youversion.com/v1/audio-bibles?bible_id=85
   GET https://api.youversion.com/v1/audio-bibles?bible_id=1
   ```
   * Pick a recording where `has_timings: true` if you need verse-level playback.
   * *ID Storage Rule:* Never store the temporary `id` permanently in your database; store `stable_id` instead.
2. **Fetch the Chapter Audio & Timings:**
   ```http
   GET https://api.youversion.com/v1/audio-bibles/{audio_bible_id}/books/{book_id}/chapters/{chapter_id}
   ```
3. **Play & Clip the Verse:**
   * Load the audio URL from `playback_sources` (MP3 or HLS).
   * Find the entry in `timings` matching your `passage_id` (e.g., `"JHN.3.16"`).
   * Seek to `start_ms` and pause playback at `end_ms` (exclusive).

---

## 4. Complete API Endpoint Reference

| Method & Endpoint | Purpose | Key Parameters |
| :--- | :--- | :--- |
| `GET /v1/bibles/{bible_id}/passages/{passage_id}` | Get written verse text | Path: `bible_id` (`85` or `1`), `passage_id` (e.g., `JHN.3.16`) |
| `GET /v1/audio-bibles` | List audio Bibles your app can play | `bible_id`, `language_ranges[]`, `stable_ids[]` (max 50), `page_size` (1–99), `page_token` |
| `GET /v1/audio-bibles/{audio_bible_id}` | Get metadata for one audio Bible | Path: `audio_bible_id` |
| `GET /v1/audio-bibles/{audio_bible_id}/index` | Full index of books, chapters, and verses | Path: `audio_bible_id` |
| `GET /v1/audio-bibles/{audio_bible_id}/books` | List books in an audio Bible | Path: `audio_bible_id` |
| `GET /v1/audio-bibles/{audio_bible_id}/books/{book_id}` | Metadata & chapters for one book | Path: `audio_bible_id`, `book_id` (USFM, e.g., `JHN`) |
| `GET /v1/audio-bibles/{audio_bible_id}/books/{book_id}/chapters` | List chapters in a book | Path: `audio_bible_id`, `book_id` |
| `GET /v1/audio-bibles/{audio_bible_id}/books/{book_id}/chapters/{chapter_id}` | **Get playable audio URLs & verse timings** | Path: `audio_bible_id`, `book_id`, `chapter_id` (e.g., `3`) |

---

## 5. Sample JSON Responses

### `GET /v1/audio-bibles?bible_id=1`
```json
{
  "data": [
    {
      "id": "aB3dE5fG7hJ9kL2m",
      "stable_id": "Ab3dE5fG7hJ9kL2mN4pQ6g",
      "title": "King James Version Audio",
      "dramatized": false,
      "has_timings": true,
      "copyright": "Audio Copyright...",
      "organization_id": "c3187cfe-a191-4088-9fb2-24c306d9eb38",
      "bible_ids": [1],
      "language_tag": "en",
      "coverage": "full"
    }
  ],
  "next_page_token": null,
  "total_size": 1
}
```
* `coverage` enum values: `full`, `new_testament`, `old_testament`, `portions`.

### `GET /v1/audio-bibles/{audio_bible_id}/books/JHN/chapters/3`
```json
{
  "id": "3",
  "passage_id": "JHN.3",
  "duration_ms": 279300,
  "playback_sources": [
    {
      "url": "https://cdn.youversion.com/audio-assets/.../3/32k/JHN/3-example.mp3",
      "format": "mp3"
    }
  ],
  "timings": [
    {
      "passage_id": "JHN.3.16",
      "start_ms": 112400,
      "end_ms": 121800
    }
  ]
}
```
* `timings` is `null` if the recording does not include verse-level timestamps.

---

## 6. Code Examples

### A. Quick Verification via cURL
```bash
export YVP_APP_KEY="YOUR_APP_KEY_HERE"

# 1. Written text: Khmer 2005 (bible_id = 85) - John 3:16
curl -H "X-YVP-App-Key: $YVP_APP_KEY" \
  "https://api.youversion.com/v1/bibles/85/passages/JHN.3.16"

# 2. Written text: English KJV (bible_id = 1) - John 3:16
curl -H "X-YVP-App-Key: $YVP_APP_KEY" \
  "https://api.youversion.com/v1/bibles/1/passages/JHN.3.16"

# 3. Check available audio Bibles for Khmer 2005 and KJV
curl -H "X-YVP-App-Key: $YVP_APP_KEY" \
  "https://api.youversion.com/v1/audio-bibles?bible_id=85"

curl -H "X-YVP-App-Key: $YVP_APP_KEY" \
  "https://api.youversion.com/v1/audio-bibles?bible_id=1"
```

### B. JavaScript / TypeScript (Fetch Bilingual Text + Optional Audio)
```javascript
const BASE_URL = "https://api.youversion.com/v1";
const APP_KEY = process.env.YVP_APP_KEY; // Keep secret on your backend when possible

const BIBLE_IDS = {
  km2005: 85, // Khmer Standard Version 2005 (គខប)
  kjv: 1,     // English King James Version (KJV)
};

const headers = {
  "X-YVP-App-Key": APP_KEY,
};

/**
 * Fetch both Khmer 2005 and English KJV written text for a single verse.
 */
async function getBilingualVerse(bookId, chapterId, verseNumber) {
  const passageId = `${bookId}.${chapterId}.${verseNumber}`;

  const [kmRes, kjvRes] = await Promise.all([
    fetch(`${BASE_URL}/bibles/${BIBLE_IDS.km2005}/passages/${passageId}`, { headers }),
    fetch(`${BASE_URL}/bibles/${BIBLE_IDS.kjv}/passages/${passageId}`, { headers }),
  ]);

  if (!kmRes.ok || !kjvRes.ok) {
    throw new Error(
      `Failed to fetch ${passageId}: km=${kmRes.status}, kjv=${kjvRes.status}`
    );
  }

  const [khmer2005, englishKJV] = await Promise.all([
    kmRes.json(),
    kjvRes.json(),
  ]);

  return {
    passageId,
    khmer2005,
    englishKJV,
  };
}

/**
 * Fetch MP3 URL and start/end timestamps for a specific verse in a given bible_id.
 */
async function getVerseAudio(bibleId, bookId, chapterId, verseNumber) {
  const passageId = `${bookId}.${chapterId}.${verseNumber}`;

  const listRes = await fetch(
    `${BASE_URL}/audio-bibles?bible_id=${bibleId}&page_size=25`,
    { headers }
  );
  if (listRes.status === 204) return null; // No audio available
  if (!listRes.ok) throw new Error(`Audio list error: ${listRes.status}`);

  const { data: recordings } = await listRes.json();
  const selected = recordings.find((ab) => ab.has_timings) ?? recordings[0];

  const chapterRes = await fetch(
    `${BASE_URL}/audio-bibles/${selected.id}/books/${bookId}/chapters/${chapterId}`,
    { headers }
  );
  if (!chapterRes.ok) throw new Error(`Chapter audio error: ${chapterRes.status}`);

  const chapter = await chapterRes.json();
  const mp3 = chapter.playback_sources.find((s) => s.format === "mp3")
    ?? chapter.playback_sources[0];
  const timing = chapter.timings?.find((t) => t.passage_id === passageId) ?? null;

  return {
    title: selected.title,
    copyright: selected.copyright,
    audioUrl: mp3?.url ?? null,
    startMs: timing?.start_ms ?? 0,
    endMs: timing?.end_ms ?? chapter.duration_ms,
  };
}

/**
 * Browser helper: Play a single verse clip without sending X-YVP-App-Key.
 */
async function playVerseClip(audioUrl, startMs, endMs) {
  const audio = new Audio(audioUrl);
  audio.currentTime = startMs / 1000;

  audio.addEventListener("timeupdate", () => {
    if (audio.currentTime * 1000 >= endMs) {
      audio.pause();
    }
  });

  await audio.play();
}
```

### C. Python (Fetch Both Versions & Audio Metadata)
```python
import os
import requests

BASE_URL = "https://api.youversion.com/v1"
HEADERS = {"X-YVP-App-Key": os.environ["YVP_APP_KEY"]}

BIBLE_IDS = {
    "km2005": 85,
    "kjv": 1,
}

def get_bilingual_verse(book_id: str, chapter_id: str, verse: str):
    passage_id = f"{book_id}.{chapter_id}.{verse}"
    results = {}

    for key, bible_id in BIBLE_IDS.items():
        r = requests.get(
            f"{BASE_URL}/bibles/{bible_id}/passages/{passage_id}",
            headers=HEADERS,
        )
        r.raise_for_status()
        results[key] = r.json()

    return {"passage_id": passage_id, **results}

if __name__ == "__main__":
    print(get_bilingual_verse("JHN", "3", "16"))
```

---

## 7. Error Handling & Best Practices

| HTTP Status | Meaning & Action |
| :--- | :--- |
| `200 OK` | Request succeeded; parse the JSON response body. |
| `204 No Content` | On `GET /v1/audio-bibles`, no audio recordings matched your filter or `page_token` is past the last page. |
| `400 Bad Request` | Invalid request or query filters (`bible_id`, `language_ranges[]`, `stable_ids[]`) were changed mid-pagination. |
| `403 Forbidden` | Your App Key does not have license permission for this translation. Enable it at `platform.youversion.com`. |
| `404 Not Found` | Unknown `audio_bible_id`, unlicensed recording, or the specific chapter has no recorded audio. |
| `422 Unprocessable Entity` | Invalid `stable_ids[]` value or more than 50 IDs supplied. |

* **Verify chapters before showing a play button:** Partially recorded books returned by `/index` or `/books` may still list chapters without audio.
* **Use `stable_id` for persistence:** If you pin a specific audio recording in your database, store its `stable_id` and resolve it via `GET /v1/audio-bibles?stable_ids[]=...`.
* **Handle `timings: null`:** Always check `has_timings` before assuming verse-level start/end timestamps exist.
* **Respect `Cache-Control` headers:** Cache API responses to reduce latency and avoid unnecessary API calls.