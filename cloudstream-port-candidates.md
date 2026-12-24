# CloudStream → Nuvio port candidate audit

Native Limitless providers: **7**  
Filtered CloudStream providers: **211**  
No obvious native overlap: **205**  
Likely overlap requiring review: **0**  
Exact/alias overlap: **6**

> This is a coverage audit, not an automatic-conversion guarantee. Portability must be checked against each extension's Kotlin source and its CloudStream API dependencies.

## High-priority unique candidates

- **Movienestbd** (`Movienestbd`) — en; Movie, TvSeries, Anime, AnimeMovie, Cartoon, AsianDrama, Documentary, Others — MovieNestBD. Movies, web series and anime in many languages, with direct HLS links.
- **StreamPlay** (`StreamPlay`) — en; AsianDrama, TvSeries, Anime, Movie, Cartoon, AnimeMovie — #1 best extension based on MultiAPI
- **SuperStream** (`SuperStream`) — en; AsianDrama, TvSeries, Anime, Movie, Cartoon, AnimeMovie — SuperStream (Retrieve the cookie using Login with Google to properly utilize SuperStream.
- **XDMovies** (`XDMovies`) — en; AsianDrama, TvSeries, Anime, Movie, Cartoon, AnimeMovie — Watch Latest Movies
- **CineStream** (`CineStream`) — en; TvSeries, Movie, AsianDrama, Anime, Torrent — One stop solution for Movies, Series, Anime, AsianDrama and Torrents
- **MkvBase** (`MkvBase`) — en; Movie, TvSeries, Anime, AsianDrama
- **Moviesmod** (`Moviesmod`) — en; TvSeries, Movie, AsianDrama, Anime — Includes TopMovies
- **ReelFren** (`ReelFren`) — en; Movie, TvSeries, Anime, AsianDrama — ReelFren Provide Shorts Videos From Various Providers
- **ShowBox** (`ShowBox`) — en; AsianDrama, Anime, TvSeries, Movie — ShowBox (Retrieve the cookie using Login with Google to properly utilize ShowBox.
- **TorraStream** (`TorraStream`) — en; Movie, Torrent, AsianDrama, TvSeries, Anime — #1 Best Extension – MultiAPI-Based with 4K Torrent Support (Debian) Use Extension Settings
- **DramaCool** (`DramaCool`) — en; AsianDrama, TvSeries, Movie — Dramacool - Asian Dramas, Movies & K-Shows
- **HindiDrama** (`HindiDrama`) — en; AsianDrama, TvSeries, Movie — HindiDrama - Hindi-dubbed Korean, Chinese, Japanese & Indian dramas: Top 10, latest episodes, latest added, categories, search & HLS playback (v10 fixed post...
- **KissAsian** (`KissAsian`) — zh; TvSeries, Movie — KissAsian - Asian dramas & movies with direct HLS
- **KissAsianTV** (`KissAsianTV`) — zh; TvSeries, Movie — KissAsianTV - Asian dramas & movies with direct HLS
- **OneTouchTV** (`OneTouchTV`) — en; AsianDrama, TvSeries — Asian Dramas
- **UniqueStream** (`UniqueStream`) — ko; Movie, TvSeries — UniqueStream - Korean dramas, movies & TV shows in HD (multi-audio, subtitles)
- **Jellyfin** (`Jellyfin`) — en; TvSeries, Anime, Movie, Cartoon — Jellyfin is a Free Software Media System that puts you in control of managing and streaming your media
- **Nepu** (`Nepu`) — en; Movie, TvSeries, Anime, AnimeMovie, Cartoon — Movies, shows, cartoons and anime in HD
- **SimklProvider** (`SimklProvider`) — en; AnimeMovie, Anime, OVA, TvSeries, Movie, Documentary, Cartoon — No Streaming. This is just to open the info page of a show from the simkl library
- **1Waves** (`OneWaves`) — en; Movie, TvSeries — 1Waves - Movies, TV shows & anime free in HD (multi-server, multi-language, subtitles)
- **AnimeSubs** (`AnimeSubs`) — en; Anime, AnimeMovie, OVA, TvSeries, Movie — Auto-loads styled soft ASS anime subtitles across CloudStream extensions.
- **AnirexTo** (`AnirexTo`) — en; Movie, TvSeries, Anime, AnimeMovie, OVA, ONA, Special, Others — Anime from anirex.to with sub/dub support. Works on any network.
- **Chikianimation** (`Chikianimation`) — zh; Movie, Anime — Chikianimation - Donghua (Chinese anime) in multiple subtitles
- **Cno** (`Cno`) — en; Movie, TvSeries, Anime, AnimeMovie — Cno - Movies and TV shows with stream and download support
- **EclipsiaAnime** (`EclipsiaAnime`) — en; Anime, AnimeMovie, OVA, Movie, TvSeries — AniList & Kitsu Catalog with Anime Providers
- **JPFilms** (`JPFilms`) — en; AsianDrama — Watch online The Yagyu Code: Secret Scrolls on Japanese Classic Movies and TVSeries (https://jp-films.com) with English Subtitle.
- **Kdesa** (`Kdesa`) — en; Movie, TvSeries, Anime — KDesa - Movies, TV Shows & Anime Multi-source,Multi-audio in hindi,english etc
- **Kototv** (`Kototv`) — en; Anime, TvSeries — Anime dizileri ve bölümleri — Koto (İngilizce altyazı/dublaj).
- **MovieBox** (`MovieBox`) — en; Movie, TvSeries — MovieBox - Movies, Series & Anime in Tamil, English, Hindi, Telugu, Malayalam & more
- **Movy** (`Movy`) — en; Movie, TvSeries, Anime, AnimeMovie — Movy - Movies and TV shows with multi-language audio (English, German, French, Hindi, Spanish, Tamil and more)
- **Multimovies** (`Multimovies`) — en; Movie, TvSeries, Anime — Multimovies - Movies, TV Shows & Anime
- **NetNaija** (`NetNaija`) — en; Movie, TvSeries, Anime, AnimeMovie, OVA — NetNaija - Watch Movies, TV Series, Anime, bollywood, Korean & Hollywood. HD streaming with multi-language.
- **OnShort** (`OnShort`) — en; AsianDrama — Discover dubbed and subtitled short dramas from multiple platforms and open every available episode on ONShort.
- **TorrentsV1** (`TorrentsV1`) — en; Anime, AnimeMovie, OVA, Movie, TvSeries, Torrent — Torrent support for Anime, Movies and TV via Torrentio, TorrentsDB, Animetosho and custom Stremio addons
- **WatchDrama** (`WatchDrama`) — en; TvSeries, Anime, Movie — WatchDrama — Free Short Drama Streaming

## Medium-priority unique candidates

- **Animenosub** (`Animenosub`) — en; AnimeMovie, Anime, Cartoon — Anime and Movies
- **Animexin** (`Animexin`) — en; AnimeMovie, Anime, Cartoon — Anime and Movies
- **Wcoflix** (`Wcoflix`) — en; Anime, Cartoon — We have wide range of cartoons and anime that you can watch in HD and High quality for free.
- **AniChan** (`AniChan`) — en; Anime, AnimeMovie — Watch Anime in HD with Sub, Dub and Hardsub
- **Anichi** (`Anichi`) — en; AnimeMovie, Anime, OVA — AllManga/Mkissa Source
- **Anidap** (`Anidap`) — en; Anime, AnimeMovie, OVA — Anime with Sub, Dub from Anidap
- **AniHosts** (`AniHosts`) — en; Anime, AnimeMovie, OVA — Anime with multi audio (hindi,english,sub,kannada,telugu,tamil)
- **Anikage** (`Anikage`) — en; AnimeMovie, Anime, OVA
- **AniKoto** (`AniKoto`) — en; Anime, AnimeMovie, OVA
- **AniKotoAnime** (`AniKotoAnime`) — en; Anime, AnimeMovie, OVA — AniKoto Anime - Watch Anime Sub & Dub in HD
- **Anilight** (`Anilight`) — en; AnimeMovie, Anime, OVA — Anilight Anime Provider
- **AnimeGG** (`AnimeGG`) — en; Anime, AnimeMovie, OVA — Extracts Anime from Animegg (Subbed & Dubbed)
- **Animekhor** (`Animekhor`) — zh; AnimeMovie, Anime — Anime and Movies includes (Donghuaword)
- **AnimePahe** (`AnimePahe`) — en; AnimeMovie, Anime, OVA — Animes (SUB/DUB)
- **AnimeStream** (`AnimeStream`) — en; Anime, AnimeMovie — anime with sub and dub and also multi audio and Donghua
- **AnimeSuge** (`AnimeSuge`) — en; Anime, AnimeMovie, OVA
- **Animetsu** (`Animetsu`) — en; Anime, AnimeMovie — Animetsu - AniList anime catalogue with the site's Home rails, infinite scroll, sub & dub HLS playback
- **AnimeVillage** (`AnimeVillage`) — en; Anime, AnimeMovie — AnimeVillage - Anime series, movies & OVAs with English subs and dubs (multi-quality HLS)
- **AniPM** (`AniPM`) — en; Anime, AnimeMovie, OVA — Anime with Sub & Dub and multi audio
- **AniSnatch** (`AniSnatch`) — en; Anime, AnimeMovie, OVA — AniSnatch - Watch Anime Online Free
- **AniStream** (`AniStream`) — en; Anime, AnimeMovie — Watch anime in HD with English Sub and Dub from AniStream
- **AniSuge** (`AniSuge`) — en; Anime, AnimeMovie, OVA — Anime from AniSuge with Sub and Dub
- **AniWaves** (`AniWaves`) — en; Anime, AnimeMovie, OVA — mostly 720p sub and dub anime
- **Anizone** (`Anizone`) — en; Anime — Anizone.to streams latest anime content in multiple language.
- **Anv** (`Anv`) — en; Anime, AnimeMovie, OVA — Anime sub and dub
- **BingeCloud** (`BingeCloud`) — en; Movies, TV Series, Anime — TV Series, Movies, Anime
- **Comix** (`Comix`) — en; Anime, Others — Comix - Read manhwa, manhua & manga online (premium in-app reader)
- **Donghuastream** (`Donghuastream`) — zh; Anime — Contains SeaTV (Chinese)
- **GoTaku** (`GoTaku`) — en; Anime, AnimeMovie, OVA — Hardsub and dub from Gotaku
- **HiAnime** (`HiAnime`) — en; Anime, OVA
- **JustAnime** (`JustAnime`) — en; Anime, AnimeMovie, OVA — Watch Sub & Dub Anime in HD from JustAnime
- **Kickassanime** (`Kickassanime`) — en; AnimeMovie, Anime, OVA
- **NineAnime** (`NineAnime`) — en; Anime, AnimeMovie, OVA — anime from 9anime clone with sub and dub
- **OHLI24** (`OHLI24`) — en; Anime, AnimeMovie — OHLI24 - Korean anime streaming (K-sub)
- **OnePace** (`OnePace`) — en; Anime — One Pace
- **Otakutsu** (`Otakutsu`) — en; Anime, AnimeMovie — Anime streaming from Otakutsu
- **RaghavAnime** (`RaghavAnime`) — en; Anime, AnimeMovie, OVA — ONE STOP SOLUTION FOR ANIME(SUB,DUB,hardsub) collection of best sources
- **RaghavAnimeKitsu** (`RaghavAnimeKitsu`) — en; Anime, AnimeMovie, OVA — ONE STOP SOLUTION FOR ANIME(SUB,DUB,hardsub) collection of best sources - Kitsu Catalog
- **Subsplease** (`Subsplease`) — en; Anime — One stop shop for new animes!
- **TwoDHive** (`TwoDHive`) — en; Anime, AnimeMovie, OVA — Anime and movies from 2Dhive with Sub and Dub support
- **WatchAnimeWorld** (`WatchAnimeWorld`) — en; Anime, AnimeMovie — WatchAnimeWorld - Hindi, Tamil, Telugu & English anime with Mega multi-audio HLS playback
- **Xanime** (`Xanime`) — en; Anime, AnimeMovie, OVA — anime with sub and dub

## Low-priority unique candidates

- **4KHDHub** (`4KHDHub`) — en; Movie, TvSeries — The 4KHDHub source only, powered by the PlavioHD addon.
- **All4U Rate** (`Rate`) — en; Movie — All4U Rate - Like, dislike & 1-5 star rate every AllForU plugin (live community scores, premium ratings page)
- **AllOtt** (`AllOtt`) — en; Movie, TvSeries — AllOtt - Netflix, Hotstar, Disney+ & Prime Video in ONE install (multi-audio playback)
- **AllTV4U** (`AllTV4U`) — en; Live, Movie, TvSeries — AllTV4U - Multi-server Xtream Live TV, Movies & Series with country/language setup, flags, counts, likes & ratings, and separate Home rails
- **Arc018** (`Arc018`) — en; Movie, TvSeries — Yabancı film ve dizi arşivi (arc018).
- **AreaDocumentalProvider** (`AreaDocumentalProvider`) — en; Movie, TvSeries
- **Atlantic** (`Atlantic`) — en; Movie, TvSeries — Atlantic — TMDB kataloğu ve vixsrc oynatıcısıyla İngilizce film ve diziler.
- **B98tv** (`B98tv`) — en; Movie, TvSeries — klasik çizgi film arşivi (doğrudan MP4 akışları).
- **Bilibili** (`Bilibili`) — zh; Others, Movie, TvSeries — Bilibili - 哔哩哔哩 videos: recommendations, popular, ranking, categories & search (720P MP4)
- **Castle** (`Castle`) — en; Movie, TvSeries — The Castle source only, powered by the PlavioHD addon.
- **CineCalidad** (`CineCalidad`) — en; Movie, TvSeries — The CineCalidad source only, powered by the PlavioHD addon.
- **Cinejoy** (`Cinejoy`) — en; Movie, TvSeries — The Cinejoy source only, powered by the PlavioHD addon.
- **Cinemacity** (`Cinemacity`) — en; Movie, TvSeries — Watch Movies & TvSeries (Multi-Lang/Audio)
- **Cinezo** (`Cinezo`) — en; Movie, TvSeries — The Cinezo source only, powered by the PlavioHD addon.
- **Dexter** (`Dexter`) — en; Movie, TvSeries — The Dexter source only, powered by the PlavioHD addon.
- **DiviCast** (`DiviCast`) — en; Movie, TvSeries — Watch movies and TV series from DiviCast
- **Dulo** (`Dulo`) — en; Movie, TvSeries — The Dulo source only, powered by the PlavioHD addon.
- **Easterneuropeanmovies** (`Easterneuropeanmovies`) — en; Movie — Doğu Avrupa sineması film arşivi (İngilizce altyazılı).
- **Eclipsia** (`Eclipsia`) — en; Movie, TvSeries — Curated collection of Providers
- **EclipsiaBDIX** (`EclipsiaBDIX`) — en; Movie, TvSeries — Bangladesh Only
- **Einthusan** (`Einthusan`) — en; Movie, TvSeries — The Einthusan source only, powered by the PlavioHD addon.
- **FourKHDHub** (`FourKHDHub`) — en; Movie, TvSeries — 4K Movies Extension by HDHUB4U
- **FullMatchShows** (`Replaymatch`) — en; Movie, Others, live
- **Goojara** (`Goojara`) — en; Movie, TvSeries — Movies and Series (Mostly 720p)
- **HackStore** (`HackStore`) — en; Movie, TvSeries — The HackStore source only, powered by the PlavioHD addon.
- **HDHub4u** (`HDHub4u`) — en; Movie, TvSeries — The HDHub4u source only, powered by the PlavioHD addon.
- **HDMovie4** (`HDMovie4`) — en; Movie, TvSeries — The HDMovie4 source only, powered by the PlavioHD addon.
- **Iwatchtheoffice** (`Iwatchtheoffice`) — en; Movie — Stream The Office (US) Online Free in HD on XBOX, Playstation, MOBILE, TABLET and PC
- **KmMovies** (`KmMovies`) — en; Movie, TvSeries — The KmMovies source only, powered by the PlavioHD addon.
- **LaMovie** (`LaMovie`) — en; Movie, TvSeries — The LaMovie source only, powered by the PlavioHD addon.
- **MalluMV** (`MalluMV`) — en; Movie, TvSeries — The MalluMV source only, powered by the PlavioHD addon.
- **Mapple** (`Mapple`) — en; Movie, TvSeries — The Mapple source only, powered by the PlavioHD addon.
- **MaxVOD** (`MaxVOD`) — en; Movie, TvSeries — The MaxVOD source only, powered by the PlavioHD addon.
- **Movie4** (`Movie4`) — en; Movie, TvSeries — 4Movie İngilizce film ve dizi arşivi.
- **MovieLinkBD** (`MovieLinkBD`) — en; Movie, TvSeries — The MovieLinkBD source only, powered by the PlavioHD addon.
- **Movies4u** (`Movies4u`) — en; Movie, TvSeries — The Movies4u source only, powered by the PlavioHD addon.
- **MoviesBazar** (`MoviesBazar`) — en; Movie, TvSeries — The MoviesBazar source only, powered by the PlavioHD addon.
- **MoviesDrive** (`MoviesDrive`) — en; Movie, TvSeries — The MoviesDrive source only, powered by the PlavioHD addon.
- **MoviesHunt** (`MoviesHunt`) — en; Movie, TvSeries — The MoviesHunt source only, powered by the PlavioHD addon.
- **MoviPK** (`MoviPK`) — en; Movie, TvSeries — Watch & Download Bollywood, Hollywood Hindi Dubbed, South Indian, and Web Series
- **NoirX** (`NoirX`) — en; Movie, TvSeries — NoirX - Movies & TV shows in HD (multi-language, multi-quality, subtitles)
- **Nxsha** (`Nxsha`) — en; Movie, TvSeries — The Nxsha source only, powered by the PlavioHD addon.
- **Obejrzyj** (`Obejrzyj`) — en; Movie, TvSeries — The Obejrzyj source only, powered by the PlavioHD addon.
- **OndaSpanish** (`OndaSpanish`) — en; Movie, TvSeries — The OndaSpanish source only, powered by the PlavioHD addon.
- **Pinoymoviepedia** (`Pinoymoviepedia`) — en; Movie — Filipin film arşivi — Tagalog dublajlı filmler.
- **Play4u** (`Play4u`) — en; Movie, TvSeries — Play4u - Movies and series with multi-language audio and quality options
- **PremiumSmart** (`PremiumSmart`) — en; Movie, TvSeries — The PremiumSmart source only, powered by the PlavioHD addon.
- **QuickPlay** (`QuickPlay`) — en; TvSeries — QuickPlay - 52 short-drama OTTs in one plugin (pick platforms in settings; per-OTT Home rows, search, subtitles & HLS/MP4 playback)
- **Retroflix** (`Retroflix`) — en; Movie — Kamu malı eski filmler, çizgi filmler ve belgeseller arşivi.
- **SkymoviesHD** (`SkymoviesHD`) — en; Movie, TvSeries, NSFW — just testing
- **SonyLIVProvider** (`SonyLIVProvider`) — en; Movie, TvSeries — SonyLIV movies & shows via jio
- **SoraStream** (`SoraStream`) — en; Movie, TvSeries — The SoraStream source only, powered by the PlavioHD addon.
- **SpaceDom** (`SpaceDom`) — en; Movie, TvSeries — The SpaceDom source only, powered by the PlavioHD addon.
- **StremioAddon** (`StremioAddon`) — en; TvSeries, Movie, Torrent — [!] Requires Setup  - Allows you to use any Stremio addon by pasting their manifest.json url
- **StremioX** (`StremioX`) — en; TvSeries, Movie — [!] Requires Setup  - StremioX allows you to use stream addons  - StremioC allows you to use catalog addons
- **TamilBlasters** (`TamilBlasters`) — en; Movie, TvSeries — The TamilBlasters source only, powered by the PlavioHD addon.
- **TheMoviesFlix** (`TheMoviesFlix`) — en; Movie, TvSeries — stream movies & TV series HINDI,ENGLISH - TheMoviesFlix Provider
- **ToonWorld4All** (`ToonWorld4All`) — en; Movie, TvSeries — The ToonWorld4All source only, powered by the PlavioHD addon.
- **UHDMovies** (`UHDMovies`) — en; Movie, TvSeries — The UHDMovies source only, powered by the PlavioHD addon.
- **UHDmoviesProvider** (`UHDmoviesProvider`) — en; Movie, TvSeries — Indian Multi-language 4K Provider
- **VAplayer** (`VAplayer`) — en; Movie, TvSeries — The VAplayer source only, powered by the PlavioHD addon.
- **VegaMovies** (`VegaMovies`) — en; Movie, TvSeries — Movies and series from Vegamovies and Rogmovies in one place
- **VidBolt** (`VidBolt`) — en; Movie, TvSeries — The VidBolt source only, powered by the PlavioHD addon.
- **VidFast** (`VidFast`) — en; Movie, TvSeries — The VidFast source only, powered by the PlavioHD addon.
- **VidNest** (`VidNest`) — en; Movie, TvSeries — The VidNest source only, powered by the PlavioHD addon.
- **Vidrock** (`Vidrock`) — en; Movie, TvSeries — The Vidrock source only, powered by the PlavioHD addon.
- **Watch32** (`Watch32`) — en; Movie, TvSeries — Watch32 is a Free Movies streaming site with over 10000 movies and TV-Series.
- **Way2Movies** (`Way2Movies`) — en; Movie, TvSeries — The Way2Movies source only, powered by the PlavioHD addon.
- **YoTurkish** (`YoTurkish`) — en; TvSeries — YoTurkish - is the most favorite website for watching turkish series with english subtitles for free online, only at yoturkish.to
- **YTS** (`YTS`) — en; Movie, Torrent — YTS Movies 4K Support (Torrent)
- **Supercartoons** (`Supercartoons`) — en; Cartoon — Watch Cartoons Online. Here you can Watch old Classical Cartoons like Bugs Bunny, Mickey Mouse, Pink Panther, Tom and Jerry and Many Many More!

## Utility / manual-review unique candidates

- **Arte** (`Arte`) — en; Documentary — Concerti, documentari, ecc.. in arte.tv
- **BasketballReplays** (`BasketballReplays`) — en; Live — BA Replay full games online Free . Stream NBA Basketball replays full games. Spoiler Free , No Blackouts. No signup. Free Download High quality video in HD.
- **BB Live** (`BBLive`) — en; Live — BB Live - Bigg Boss Tamil, Telugu & Malayalam 24x7 live mirrors with landscape cards
- **DocumentaryArea** (`DocumentaryArea`) — en; Documentary — Watch the best online documentary films.Stunning collection of awesome, eyeopening, interesting, just released, full documentaries.
- **M3UPlaylistPlayerProvider** (`M3UPlaylistPlayerProvider`) — en; Live — Add your own m3u playlists
- **TVGarden** (`TVGarden`) — en; Live — With TVGarden, you can watch the local and legal channels you are looking for from both domestic and international sources.
- **WatchWrestling** (`WatchWrestling`) — en; Live — Watch WWE | WWE Raw | Smackdown Live
- **JustPlay** (`JustPlay`) — en; Movie, TvSeries — Movies, series and live sports from multiple sources all in one collection of best sources with stream and download support
- **LibraryOfLadev** (`LibraryOfLadev`) — en; Movie — Library of Ladev - Neuro-sama stream transcript search with YouTube playback
- **M3U Player** (`M3UPlayer`) — en; Movie, TvSeries — M3U Player - Play your own M3U/M3U8 IPTV playlists (add URLs in plugin settings)
- **NetNaija-box** (`NetNaija-box`) — en; Movie, TvSeries, Live — NetNaija-box - Multi Language Movies, Series and Live Sports. HD streaming with multiple dubs and subtitles.
- **NextGenTV** (`NextGenTV`) — en; Movie, TvSeries — NextGenTV - Live TV & IPTV: S1 Xtream, JioTV+, India Max, ZEE5, Sun NXT, Dish/Samsung/LG/Tablo/Vizio, Fancode + 71 CRICFY servers (catalog picker, landscape ...
- **SmartTube** (`SmartTube`) — en; Others, Movie — SmartTube - YouTube for CloudStream (trending, channels, playlists, videos)
- **ClownIPTVProvider** (`ClownIPTVProvider`) — en; Live — Clown IPTV - 28k+ live TV channels from around the world (HLS)
- **DaddyLiveProvider** (`DaddyLiveProvider`) — en; Live — Live sports schedule and 900+ 24/7 channels from DaddyLive (thedaddy.pk)
- **DamiTVProvider** (`DamiTVProvider`) — en; Live — Live sports in HD: football, NBA, NFL, UFC, cricket and  live sports channels
- **EasyPlayProvider** (`EasyPlayProvider`) — en; Live — EasyPlay IPTV Live TV channels (auto-leased Xtream playlist, no login)
- **Footballia** (`Footballia`) — en; Live — From the 1950s to today… over 40,000 matches and 100,000 players.
- **FullRaces** (`FullRaces`) — en; Live, Others — Formula 1 is one of the most popular and dramatic sports in the world. You can watch Formula One races replays videos online and enjoy every moment of this e...
- **LiveSports** (`LiveSports`) — en; Live — Live Sports Events
- **LIVETVProvider** (`LIVETVProvider`) — en; Live — Watch LIVE TV channels & sports via LIVE TV
- **NTVProvider** (`NTVProvider`) — en; Live — Live sports from NTV (ntv.st): four servers of live matches and channels
- **PPVProvider** (`PPVProvider`) — en; Live — Live sports events and 24/7 sports channels from PPV (ppv.st)
- **PublicSportsIPTV** (`PublicSportsIPTV`) — en; Live — Sports Live Streams (FanCode)
- **QuickIPTV** (`QuickIPTV`) — en; Live — Includes PirateIPTV,Sports IPTV,Japanese IPTV,Sony IPTV
- **SimpMusic** (`SimpMusic`) — en; Music — SimpMusic - YouTube Music playlists, albums, artists & songs (in-app playback)
- **SportsBiteProvider** (`SportsBiteProvider`) — en; Live — Live sports from SportsBite
- **Streamed** (`Streamed`) — en; Live — Watch live sports broadcasts with Streamed.
- **WatchParty** (`WatchParty`) — en; All — Synchronized Watch Party: Watch movies and series together with real-time playback sync, persistent chat window, and host moderation.
- **AriaOfSorrow** (`AriaOfSorrow`) — en; Others — Play Aria of Sorrow.
- **AryaVidya** (`AryaVidya`) — en; Others — Free PW batches, lectures, OTT videos.
- **AvatarAirbender** (`AvatarAirbender`) — en; Others — Play Avatar Airbender.
- **Castlevania** (`Castlevania`) — en; Others — Play Castlevania.
- **Contra** (`Contra`) — en; Others — Play Contra.
- **DesertStrike** (`DesertStrike`) — en; Others — Play Desert Strike.
- **Doom** (`Doom`) — en; Others — Play DOOM.
- **FlappyBird** (`FlappyBird`) — en; Others — Play Flappy Bird.
- **FootReplays** (`FootReplays`) — en; Others
- **Game2048** (`Game2048`) — en; Others — Play 2048.
- **GoldenAudiobook** (`GoldenAudiobook`) — en; Others — Audiobooks - Use Picture in Picture or VLC as external player
- **GoldenAudiobooks** (`GoldenAudiobooks`) — en; Others — GoldenAudiobooks — Free online audiobooks streaming with chapter navigation.
- **JackieChan** (`JackieChan`) — en; Others — Play Jackie Chan Adventures.
- **LibriVoxAudiobook** (`LibriVoxAudiobook`) — en; Others — Audiobooks in public domain
- **LittleMermaid** (`LittleMermaid`) — en; Others — Play The Little Mermaid.
- **MedalOfHonor** (`MedalOfHonor`) — en; Others — Play Medal of Honor.
- **MetalSlugAdvance** (`MetalSlugAdvance`) — en; Others — Play Metal Slug.
- **MinishCap** (`MinishCap`) — en; Others — Play The Minish Cap.
- **Nebula** (`Nebula`) — en; Others — Plugin to watch the free videos and ONLY THE FREE VIDEOS from nebula.tv
- **OnePiece** (`OnePiece`) — en; Others — Play One Piece.
- **Pokemon** (`Pokemon`) — en; Others — Play Pokémon FireRed.
- **PrinceOfPersia** (`PrinceOfPersia`) — en; Others — Play Prince of Persia.
- **SeriousSam** (`SeriousSam`) — en; Others — Play Serious Sam.
- **SkillShareProvider** (`SkillShareProvider`) — en; Others — Watch Skillshare courses for free!
- **SuperMario** (`SuperMario`) — en; Others — Play Super Mario Bros.
- **TekkenAdvance** (`TekkenAdvance`) — en; Others — Play Tekken.
- **TombRaider** (`TombRaider`) — en; Others — Play Tomb Raider.
- **Zelda** (`Zelda`) — en; Others — Play The Legend of Zelda.

## Likely native overlaps to review

None.

## Exact or alias overlaps

- **KisskhProvider** (`KisskhProvider`) — en; AsianDrama, TvSeries, Anime, Movie — native match: KissKH
- **AsiaFlix** (`AsiaFlix`) — en; AsianDrama, TvSeries, Movie — Asiaflix - Asian Dramas and Movies — native match: AsiaFlix
- **KissKH** (`KissKH`) — en; AsianDrama — Watch drama online in high quality. Free download high quality drama. Various formats from 240p to 720p HD (or even 1080p). Feel Free To Watch! — native match: KissKH
- **Re:ANIME** (`Reanime`) — en; AnimeMovie, Anime, OVA — Re:ANIME - Stream anime free online (sub & dub, multi-quality) — native match: Re:ANIME
- **NetMirror** (`NetMirror`) — en; Movie, TvSeries — Netflix, Prime Video, Disney+ & more — native match: NetMirror
- **Vidlink** (`Vidlink`) — en; Movie, TvSeries — The Vidlink source only, powered by the PlavioHD addon. — native match: Vidlink
