# UAT checklist – An app people can rely on (V100)

For the acceptance criteria in [BRD 100.0.0](BRD%20Sprint%202/BRD_VisionMappingManagementSystem_v100.0.0.md) (Section 8). Built on the answers to D-100-1 to D-100-5 (all option A).

## Before you start

1. Deploy the frontend. There is no migration and no backend change. Check that `https://<your address>/version.json` shows a build name.
2. People: one person on a slow phone network, one who uses VMS in Khmer, one on a computer.
3. For AC-100-04 and AC-100-05 keep VMS open in a tab from before a release, and use it after the release.

## Phase 2: never blank

| AC | Do this | Expect | Pass |
|---|---|---|---|
| AC-100-01 | Open Goals. Switch the connection off. Open a page you have not opened yet | "This page could not be opened", with the menu; not a white page | ☐ |
| AC-100-02 | Switch the connection on and wait | The page opens by itself | ☐ |
| AC-100-03 | Do AC-100-01 again. Choose another page, or press Back | It works from the message | ☐ |
| AC-100-04 | Leave VMS open while a new version is released. Come back after more than 5 minutes and open another page | It opens in the new version | ☐ |
| AC-100-05 | The same with a half-filled form | Nothing reloads, "A new version is ready" shows, and your text is still there | ☐ |
| NFR-100-04 | With a screen reader, open a page while offline | The title of the message is read out, then the reason | ☐ |
| NFR-100-07 | Do AC-100-01 in Khmer | The message is in Khmer and reads well | ☐ |

## Phase 3: quick to open

| AC | Do this | Expect | Pass |
|---|---|---|---|
| AC-100-06 | On a slow phone network, in a private window, open the sign-in page | It can be used within about 3 seconds | ☐ |
| AC-100-07 | Choose Khmer. Close VMS and open it again on the slow network | A loading sign without words, then Khmer; never English first | ☐ |
| AC-100-08 | Settings, Account: change the language to Khmer, look at a few pages, and change back | Every text changes both times, except your own texts | ☐ |
| FR-100-16 | Sign in, wait 10 seconds, then press Today, Tasks and Vision Map | Each opens without a loading sign for the page | ☐ |
| FR-100-17 | Open Tasks by its address on the slow network | The menu and "Tasks" show before the list | ☐ |
