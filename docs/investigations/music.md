# Playing "Merry Christmas, Mr. Lawrence" on the site

Issue [#177](https://github.com/Tavaressan/sakura-grove/issues/177), spike for M06.2 ([blueprint](../blueprints/m06-finish.md), S4 and D5). Investigated on 2026-12-23. Every source below was read that day. Nothing in `src/` changed and no audio file was added. The embed measurements, their pages and scripts are in [music/](music/).

This is not legal advice. Where a right is involved, the document says what to ask and who to ask.

**Recommendation:** do not ship any recording of the piece as a file, and do not play it as a hidden soundtrack. There are two lawful ways to have the piece on the site without a licence negotiation:

1. **A visible YouTube player** for the official upload of Sakamoto's trio version. It loads only after the visitor asks for it. It sits in a fixed card of at least 200×200 px that the scene never covers, and #176's control mutes it and sets its volume. YouTube's policies do not allow a hidden player or a background player.
2. **A link** to the piece on YouTube or Spotify. It costs nothing until it is clicked.

For music that plays *with* the scene, the background of the journey, use free music in the same mood. A public-domain recording of Satie's first Gymnopédie fits, as does an original piece synthesised in the browser. It goes through #176's control. If the owner wants the piece itself as the soundtrack, he has to ask the catalogue's new owners for a licence for the composition and the recording, and register with ECAD (Brazil's collecting society).

**Decisions for the owner:** (1) confirm which recording "3 Piano Version" is. The best match is the 1996 *Version for Piano Trio*, but that is an inference (see [Which recording](#which-recording)). (2) Pick a path in [Options](#options): the visible player, a link only, a licence request, or free music only. (3) If he picks the player, decide where its card sits on a phone, where 200×200 px is about half the width at 390×844.

## Question

1. Which piece and which recording "Merry Christmas, Mr. Ward's, 3 Piano Version" names: title, performers, album, label and year, from official sources.
2. What a public, non-commercial portfolio on GitHub Pages needs to play it: the rights in the composition (publisher) and in the recording (label), and whether a performance by the owner or by a third party changes that.
3. The alternatives and their cost:
   - an official embed (YouTube or Spotify): whether it plays in the background with the scene, what it loads, its privacy cost, and how it fits "off by default" and #176's mute control;
   - a licensed performance;
   - free music in the same mood.
4. A recommendation, with what the owner would need to do for each path.

## Which recording

**The piece:** "Merry Christmas Mr. Lawrence", composed by Ryuichi Sakamoto for the 1983 film. This is verified in JASRAC's works database (JASRAC is Japan's music collecting society): work code **099-5372-8**, ISWC (International Standard Musical Work Code) **T-101.618.476-0**, composer 坂本 龍一 ([J-WID](https://www2.jasrac.or.jp/eJwid/main?trxID=F20101&WORKS_CD=09953728); [extract](music/jasrac-0995372-8.txt)). Reading "Mr. Ward's" as "Mr. Lawrence" is still the coordinator's inference. No other piece with a similar title came up.

**"3 Piano Version": not confirmed.** No official catalogue reached in this study has a version with that title. The searches covered Apple's catalogue, Spotify, JASRAC and the track lists of Sakamoto's piano albums. Several recordings could be what the owner heard:

| Recording | Performers | Album, year | ℗ line (Apple catalogue) | Why it might be "3 piano" |
|---|---|---|---|---|
| **Merry Christmas Mr. Lawrence (Version for Piano Trio)** | Ryuichi Sakamoto (piano), Jaques Morelenbaum (cello), Everton Nelson (violin) | *1996*, released 1996-06-04 | ℗ 1996 KAB America Inc. | **Best match (inference).** The official title has "Piano" and "Version", and a trio is three players. The official YouTube upload uses this title. |
| Merry Christmas Mr. Lawrence | Sakamoto, Morelenbaum, Judy Kang (violin) | *THREE*, 2012-10-17 | ℗ 2012 KAB America Inc. | The album is called "THREE"; also a trio |
| Merry Christmas Mr. Lawrence | Sakamoto | *1996 (Re-Mastered)* | ℗ 2011 KAB America Inc. | The same trio album, remastered; the track title has no "trio" |
| Merry Christmas Mr. Lawrence (arr. H. Otakara) | Piano4te | *Christmas Music On 1 Piano 6 Hands*, 2000 | ℗ 2000 Ars Produktion | Three pianists at one piano |
| Merry Christmas Mr. Lawrence | Sakamoto, solo piano | *Opus*, 2024; *Playing the Piano 12122020*, 2021; *Playing The Piano*, 2009 | ℗ KAB America Inc.; *Opus* "under exclusive license to Milan Records, a label of Sony Music Entertainment" | Solo piano; no "3" |
| Merry Christmas Mr. Lawrence (film soundtrack) | Sakamoto | *Merry Christmas, Mr. Lawrence*, 1983 | ℗ 2015 "Exclusively Licensed by Milan Entertainment, Inc." | The original; synthesisers, not pianos |

Sources: Apple's public catalogue API (`https://itunes.apple.com/lookup?id=<id>&entity=song`; ids 1544572985, 1581113585, 1488023157, 359442699, 1753124262, 1594653981, 1581111685, 1500818100). The trio version's official YouTube upload is [RQxOdTJcw1A](https://www.youtube.com/watch?v=RQxOdTJcw1A), on "Ryuichi Sakamoto - Topic". Its description reads "Provided to YouTube by Symphonic Distribution … 1996 … ℗ 1996 KAB America Inc. … Composer: Ryuichi Sakamoto". Spotify's page for the same album is track `6WY4wvlmgccWapnIg14Vy0` ("Ryuichi Sakamoto · 1996 · Song · 1996"). On Apple the *1996* album gives Sakamoto, Morelenbaum and Nelson together as the track's artists, but not their instruments. The instruments come from [Wikipedia's article on the album](https://en.wikipedia.org/wiki/1996_(Ryuichi_Sakamoto_album)), a secondary source.

**To close this:** the owner sends the link, or the album, where he heard "3 Piano Version". The rest of the study does not depend on the answer. The composition is the same in every row, and every Sakamoto recording in the table carries a KAB America ℗ line, or a Milan one under licence.

## Who holds the rights

### The composition

- **JASRAC record (verified).** Composer: Sakamoto. Publisher: **キャブ カラオケ事業部** (*Kyabu*, karaoke division). Reading キャブ as KAB Inc., Sakamoto's company, is an inference from the katakana and from the KAB ℗ lines. JASRAC says it manages only **part** of the rights ("JASRACが一部の著作権を管理しています"). It manages the use fields 演奏 (performance) and 社交場/カラオケ (venues, karaoke). It **does not manage** 配信 (making available on the internet), 録音 (recording), ビデオ (video) or 放送 (broadcast). So JASRAC cannot license this work on a website. The rights holder has to.
- **New owner since July 2026 (verified, press release).** NexTone Inc. announced on 2026-07-02 that its subsidiary MCJP and Exceleration Music Partners, LLC (US) had acquired Sakamoto's music catalogue from his estate on 2026-07-01. The deal covers "著作権並びに原盤権" (copyright and master rights) in about 1,500 works. The release names 『Merry Christmas Mr.Lawrence』 as one of them. FujiPacific Music handles administration in Asia. The release says "excluding Japan" in one place and "including Japan" in another ([PR Times, NexTone](https://prtimes.jp/main/html/rd/p/000000097.000017470.html)). English-language trade press says Exceleration handles the catalogue outside Asia and that the partners work with KAB ([Music Week](https://www.musicweek.com/publishing/read/exceleration-acquires-catalogue-of-electronic-music-pioneer-ryuichi-sakamoto-in-jv-with-nextone/094407); secondary, consistent with the release).
- **Not verified:** whether J-WID already reflects the transfer (it still names the KAB division), and who administers internet use today. NexTone also runs a collecting service and a works database, but its search sits behind a terms page and was not queried.

### The recordings

All of Sakamoto's own recordings in the table carry a **KAB America Inc.** ℗ line. *Opus* is licensed to Milan/Sony, and the 1983 soundtrack is "exclusively licensed" to Milan. The same press release says the master rights (原盤権) went to the NexTone and Exceleration venture. It does not list which masters. So the ℗ lines name the original producer, and the party that can license a master today may be the new owner or Milan/Sony, depending on the recording. This is an inference, and it is exactly what has to be asked.

### What a public site needs, by Brazilian law (premise: the owner and the site are in Brazil)

From [Lei 9.610/98](https://www.planalto.gov.br/ccivil_03/leis/l9610.htm), read on 2026-12-23:

- **Prior, express authorisation of the author** (here, the publisher) for reproduction (art. 29, I), for arrangement (art. 29, III: "a adaptação, o arranjo musical e quaisquer outras transformações"), and for making the work available so that the user picks the time and place (art. 29, VII). A site that serves an audio file both reproduces and makes available.
- **The phonogram producer's exclusive right** to authorise reproduction of the recording (art. 93, I).
- **Public performance** (art. 68) is licensed in Brazil by ECAD (art. 99). [ECAD's page for digital services](https://www4.ecad.org.br/digital-services-general-information/) says: "The use of musical works and sound recordings on websites, applications, streaming platforms or in any other way characterizes public performance, regardless of whether there is income or profit." A site with no direct income "may be considered institutional or promotional", and then the fee is counted in UDAs (ECAD's fee unit). ECAD licenses only public performance. It does not cover reproduction or making available, which stay with the publisher and the label.
- **Term:** 70 years from 1 January after the author's death (art. 41), and 70 years for recordings from 1 January after fixation (art. 96). Sakamoto died in 2023, so the composition is protected in Brazil until the end of 2093, and the 1996 recording until the end of 2066 (arithmetic from the articles).
- **GitHub Pages:** the [limits page](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) says nothing on music rights beyond "your use of GitHub Pages is subject to the GitHub Terms of Service". Hosting does not change any of the above. The 1 GB site limit would hold a recording.

### Does a performance by the owner or by someone else change this?

- **The owner plays it himself:** the label drops out, since there is no third-party recording. The **composition still needs the publisher's authorisation** to record it and put it on the site (art. 29 I and VII), and, in Brazil, ECAD's licence for public performance. A new arrangement, for example for three pianos, also needs authorisation as an arrangement (art. 29 III).
- **A third-party performance, such as a cover from a streaming service or a hired pianist:** that performer's or label's authorisation for the recording, **plus** the publisher's for the composition, plus ECAD. Distributors that clear covers for streaming services license only their own platforms. That is an inference, and it was not checked for any particular distributor.
- **An embed of the official upload** is different, because the site serves no copy. The platform transmits under its own licences. ECAD's FAQ on posting videos to social media says "the responsibility for licensing the public musical performance lies with the platform". Whether that also covers a player embedded on a personal site is not stated on the page read, so it is a question for ECAD.

## Options

| | What plays | Rights to obtain | Fits #176 (off by default, mute, volume) | Cost |
|---|---|---|---|---|
| **A. Official YouTube player** (the trio upload) | The real piece, while the visitor keeps the player visible | None for the site (the platform's licence; to confirm with ECAD); follow YouTube's API policies | Yes: created only after the visitor asks, never autoplays; the IFrame API has `mute`, `unMute`, `setVolume` | about 1.2 MB and requests to Google, only when created; a visible 200×200 px card |
| **B. Spotify player** | A preview under 30 s for most visitors; full track only for those logged in to Spotify | None for the site; follow Spotify's widget terms | Partly: no volume method in the iFrame API | about 0.8 MB, Spotify and Sentry requests |
| **C. A link out** | Nothing on the site | None | Not needed | nothing |
| **D. Licensed recording as the soundtrack** | The real piece, in the background, under #176's control | Composition and master from the catalogue's owners (NexTone/MCJP and Exceleration, through KAB), ECAD | Yes, like any file | licence fees unknown; a 4–5 min file, about 4–5 MB in Opus at 128 kb/s (estimate) |
| **E. The owner's own performance** | The piece, played by him | Composition from the same owners, ECAD | Yes | same licence question without the master; a recording session |
| **F. Free music in the same mood** | Satie's Gymnopédie No. 1, public domain, or an original piece | None (public domain), or per the track's licence | Yes, as #176 ambience | a file loaded after opt-in, or only code if synthesised |

### A. YouTube

- **It cannot be a hidden soundtrack.** The [YouTube API Services Developer Policies](https://developers.google.com/youtube/terms/developer-policies) forbid any feature that would "separate, isolate, or modify the audio or video components of any YouTube audiovisual content" (III.I.7) or "play content, including audio or video components, from a background player" (III.I.9). They also forbid blocking "any portion or functionality of a YouTube player" (III.I.6). The [Required Minimum Functionality](https://developers.google.com/youtube/terms/required-minimum-functionality) page asks for "a viewport that is at least 200px by 200px". It says the site "must not use overlays, frames or other visual elements to obscure any part of an embedded player", and that autoplay must wait until "more than half of the player is visible". So the player has to be a visible card above the scene. Whether a fixed card that stays on screen while the journey scrolls counts as a background player is not defined in the policy. Reading it as allowed, because the player is always visible, is an inference. To stay inside it, the player pauses when the tab is hidden.
- **Fit with #176.** The visitor turns music on, and only then is the iframe created. It never autoplays. The [IFrame API](https://developers.google.com/youtube/iframe_api_reference) has `mute()`, `unMute()`, `setVolume(0–100)`, `playVideo()` and `pauseVideo()`, so #176's mute and volume can drive it. YouTube's own controls must stay usable. On a phone, 200×200 px is 51 % of the width at 390×844 and 56 % at 360×640, so the card's place needs samples, like #176's control.
- **What it loads** (measured, [embed-yt-nocookie.json](music/embed-yt-nocookie.json), [embed-yt.json](music/embed-yt.json)). This is a page with only the iframe, in a fresh headless Brave profile, 15 s with no interaction, over two runs. youtube-nocookie.com: **18 requests, 1,215,444 bytes** on the wire, of which 1.14 MB came from the player's own host. The rest came from fonts.gstatic.com, www.google.com, i.ytimg.com, yt3.ggpht.com and jnn-pa.googleapis.com. youtube.com: 20 requests and 1,216,325 bytes, **plus static.doubleclick.net and googleads.g.doubleclick.net**, which the nocookie host did not call. The empty control page made 2 requests. Brave blocks some trackers by default, so Chrome may make more requests. That is untested. The only cookie listed in every case, the empty page included, belonged to an unrelated domain that was already in the browser, so the embeds set none that this measure could see under Brave's defaults.
- **Privacy.** The [privacy-enhanced mode](https://support.google.com/youtube/answer/171780) says views "will not be used to personalize the YouTube browsing experience" or advertising outside the site. It says nothing about cookies before or after playing. The developer policies ask API clients to show a privacy policy that links to Google's (III.A.2). The policies cover clients that use the IFrame API, so reading that as covering this site is an inference. The site would need a short privacy note that names YouTube.
- **Fragile:** the owner of an upload can turn embedding off at any time. The trio upload is embeddable today (`playableInEmbed: true`; [oEmbed](https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=RQxOdTJcw1A&format=json) answered 200). A link fallback covers that case.

### B. Spotify

- In the measured embed the widget showed the label "Prévia" (preview) to a visitor who was not logged in. That capture is outside the repository, because it shows the album art: `/tmp/claude-1000/s/223306403062/scratchpad/w177/out2/embed-spotify.png`. Spotify's [troubleshooting page](https://developer.spotify.com/documentation/embeds/tutorials/troubleshooting) says "in some situations the Embed will only stream a preview clip of less than 30 seconds". Without `allow="encrypted-media"` it plays only previews.
- The [iFrame API](https://developer.spotify.com/documentation/embeds/references/iframe-api) has `play`, `pause`, `resume`, `togglePlay`, `seek` and `loadUri`, but **no volume**. It warns that "Safari blocks autoplay without user interaction". The [widget terms](https://developer.spotify.com/documentation/embeds/terms) (version 2.0, 27 May 2014) say "You shall not obfuscate the Spotify Widgets in any way" (IV.4.b), and that the site is responsible "for all licensing, reporting, and payment obligations to third parties" (IV.4.d).
- Measured: 38 requests, 806,092 bytes, including o22381.ingest.us.sentry.io ([embed-spotify.json](music/embed-spotify.json)).
- It is a worse fit than YouTube. Most visitors get a preview, and #176's volume cannot reach it.

### D and E. Licensed recording or own performance

- **Who to ask:** the catalogue's owners since July 2026, NexTone (through MCJP) and Exceleration Music, who work with KAB, Sakamoto's company. For a master released by Milan, and *Opus* in particular, also Milan Records / Sony Music. No licensing contact was found on [siteSakamoto](https://www.sitesakamoto.com/); the site needs scripts to show its pages and was not read.
- **What to ask:** a licence to reproduce and make available (stream on demand) the composition, ISWC T-101.618.476-0 and JASRAC 099-5372-8, on a personal, non-commercial portfolio site at one URL, worldwide, with no income. For a recording, the same for the master, naming the album and track. For the owner's own performance, a licence for the composition and, if he arranges it, the arrangement. Ask for the fee, the term, any credit line, and whether the file may be hosted on GitHub Pages.
- **ECAD:** register the site ([form linked from the digital services page](https://www4.ecad.org.br/digital-services-general-information/)) and ask the fee for an "institutional/promotional" site with "ambience" use. ECAD charges a blanket fee by type of use, not per song.
- Fees and response times are unknown. Nothing is published about them.

### F. Free music in the same mood

- **Erik Satie, Gymnopédie No. 1** (1888). The composer died in 1925, so the composition is in the public domain in Brazil (art. 41: 70 years). A recording on Wikimedia Commons by Robin Alciatore, credited to Musopen, is marked **"Public domain"** ([File page](https://commons.wikimedia.org/wiki/File:Erik_Satie_-_gymnopedies_-_la_1_ere._lent_et_douloureux.ogg); Commons API metadata read on 2026-12-23: Artist "Robin Alciatore", LicenseShortName "Public domain", Ogg, 3,696,351 bytes). Re-encoded to Opus, it would be smaller (not measured). The same quiet, slow, solo-piano mood is a judgment.
- **Pixabay Music**, under the [Pixabay Content License](https://pixabay.com/service/license-summary/): "Use Content without having to attribute the author", but "you cannot sell or distribute Content … on a Standalone basis". It is not a Creative Commons licence. Each track's page must be read before use.
- **Kevin MacLeod / incompetech**: the [licence page](https://incompetech.com/music/royalty-free/licenses/) says the free option "Requires that you credit the music". The page does not name the Creative Commons version.
- **Synthesised here:** an original slow piano phrase made with Web Audio, the way #176 makes its ambience. It adds code bytes only. It must not quote the piece's melody, because that would be an arrangement (art. 29 III).

Any of these goes through #176's rules: CC0 or public domain preferred, source, author, licence and link recorded in the repository, and loaded only after sound is turned on.

## Evidence

Every command can be repeated.

- JASRAC: J-WID detail for work 09953728 (link above). The extract is in [jasrac-0995372-8.txt](music/jasrac-0995372-8.txt): code, ISWC, rights holders, and the management status for each use field.
- Apple catalogue: `curl -s "https://itunes.apple.com/lookup?id=1544572985&entity=song"`, which gives `"copyright": "℗ 1996 KAB America Inc."`, and the same call for the other ids in the table.
- YouTube: `curl -s "https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=RQxOdTJcw1A&format=json"` returns "Ryuichi Sakamoto - Topic". The watch page JSON has `"playableInEmbed":true` and the "Provided to YouTube" description.
- Spotify: `curl -s "https://open.spotify.com/oembed?url=https://open.spotify.com/track/6WY4wvlmgccWapnIg14Vy0"`.
- Embeds: `docs/investigations/music/run.sh <out dir>` serves [pages/](music/pages/) on port 3177 and runs [measure.mjs](music/measure.mjs) against headless Brave (CDP port 9377). It writes one JSON and one PNG per case. The PNGs were looked at (both YouTube cases show the trio upload's poster from "Ryuichi Sakamoto - Topic"; Spotify shows "Prévia"); their md5 sums differ between cases and stay outside the repository, since they show the album art. Results: [blank](music/embed-blank.json), [yt-nocookie](music/embed-yt-nocookie.json), [yt](music/embed-yt.json), [spotify](music/embed-spotify.json). The first run gave 19, 21 and 39 requests for the same pages and bytes within 0.1 %.

## What was not verified

- What "3 Piano Version" names. Only the owner can confirm it.
- Who licenses internet use of the composition and the masters today, after the July 2026 transfer, and at what fee. NexTone's works database was not queried.
- Whether an embed on a personal site needs an ECAD licence of its own.
- What the embeds load in Chrome, Safari or Firefox, and after the visitor presses play.
- Whether a fixed, always-visible YouTube card meets "background player" (III.I.9) as Google reads it.
