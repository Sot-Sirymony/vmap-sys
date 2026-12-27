# UAT checklist – Plan help that does not get lost (V113)

For the acceptance criteria in [BRD 113.0.0](BRD%20Sprint%202/BRD_VMS_v113.md) (Section 8). Built on the answers to D-113-1 to D-113-5 (all option A).

## Before you start

1. Deploy the backend first, then the frontend. The migration `V189` gives every draft that is still there 90 days from its last change.
2. People: one person with two dreams and a plan, and a second person, each on a laptop and on a phone (390 px).
3. AI switched on with a key, and an admin who can switch it off. Use a test account, because real requests are counted.
4. For AC-113-02, on a test database only: `update plan_builder_drafts set expires_at = now() + interval '10 days' where dream_id = …`.

## The checks

| AC | Do this | Expect | Pass |
|---|---|---|---|
| AC-113-01 | Begin a plan for a dream that is not your current one. Open **Build my plan** in the menu, then press **Continue** | The dream is listed with its stage and **Kept until** a day; Continue opens the same stage | ☐ |
| AC-113-02 | Ask the person who deploys for a draft that ends in 10 days (see Before you start). Press **Keep it** | **Will be deleted on** a day, then a new day 90 days from now | ☐ |
| AC-113-03 | Compare the day in the builder (More actions, or the notice) and on the Plan page, tab Checklist | The same day | ☐ |
| AC-113-04 | Choose another dream in **Dream to plan**, open its builder, then look at Dreams | Your current dream has not changed | ☐ |
| AC-113-05 | Press **Add goals to the current dream** in the guided set-up. Finish all six points and come back | The stage Goals opens. When all six are done, the set-up is one line below the builder | ☐ |
| AC-113-06 | Discard a draft that has used AI, then press **Undo** | The goals are back, and so is the number of requests used | ☐ |
| AC-113-07 | In **Start a dream** type your dream, go to Today and come back. Then sign out and in again | Your words are offered. After signing out they are gone | ☐ |
| AC-113-08 | Type a question to the Assistant, close it and open it | The question is there | ☐ |
| AC-113-09 | Get suggested changes for Goals, look at Steps, come back | They are still there; the count of requests is the same | ☐ |
| AC-113-10 | Look at the builder, the guide, Streamline and the Assistant without consent, with the day used up, with the month used up and with AI switched off | The same sentence in all four places | ☐ |
| AC-113-11 | Without consent, press **Allow AI** at the stage Goals and agree | **Suggest goals** can be pressed at once, without a reload | ☐ |
| AC-113-12 | Switch AI off as an admin; open the builder and Streamline | It is said once on a page; Streamline has no AI card or button | ☐ |
| AC-113-13 | Use the last request of the day in the builder | The AI buttons give way to **They come back tomorrow** | ☐ |
| AC-113-14 | Read the menu, the button, the panel and the page. Search for **Dream Coach** | One name, **Assistant**; the search finds it | ☐ |
| AC-113-15 | Open a dream's page and its **AI suggestions** | **Saves straight to your plan** stands there, and **Build it step by step** opens the builder | ☐ |
| AC-113-16 | With 9 requests left in the draft and 4 today, read the count and press it | **AI requests left: 4**; a press shows both numbers | ☐ |
| AC-113-17 | Go through all five stages of Streamline without pressing an AI button | The count for the day is the same | ☐ |
| AC-113-18 | Press **Suggest steps for all 3 goals · uses up to 3 requests** and cut the connection during the second | The steps of the first goal stay, the error says that nothing in your plan changed, and no third request is sent | ☐ |
| AC-113-19 | Cut the connection and open each page of FR-113-24; connect again | Each says that it could not load; **Try again** works | ☐ |
| AC-113-20 | On Streamline press **Not now**, then **Undo**; look on your phone too | The suggestion is back on both | ☐ |
| AC-113-21 | Delete a conversation with the Assistant, with the app in Khmer | The question is in Khmer and names the conversation | ☐ |
| AC-113-22 | Open the suggestions on a Streamline stage | Only **Done, next stage** is solid blue | ☐ |
| Privacy | Sign in as the second person and open **Build my plan** | None of the first person's drafts | ☐ |
| Khmer | Do AC-113-01, -06, -11 and -18 in Khmer at 390 px | Nothing scrolls sideways; the texts read well (note changes in [km-review-v113.csv](km-review-v113.csv)) | ☐ |

## After four weeks

Count in the server log how many drafts were deleted because their time was over, and compare with the time before V113.

**Tested by:** ____________________ **Date:** ____________
