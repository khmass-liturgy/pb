# Graph Report - pb  (2026-12-27)

## Corpus Check
- 138 files · ~993,341 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 8 file(s) not represented in the graph (top: (none) 4, .rgbe 1, .glb 1)

## Summary
- 3608 nodes · 8361 edges · 152 communities (134 shown, 18 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 411 edges (avg confidence: 0.91)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `32e27c92`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- index.inline.js
- ibTag
- attachEvents
- index.js
- hzNearBox
- fetch_industry_news.py
- sys
- renderPremiumTab
- FakeSession
- esc
- send_sms_subscriptions.py
- attachDiseaseEvents
- renderConsultTab
- re
- fetch_poultry_price.py
- fetch_briefing_news.py
- coliFigFor
- renderHusbandryPointsCard
- Architecture: the fetch-script → JSON → dashboard pipeline
- steps
- steps
- fetch_feed_production.py
- check-ai-usage.yml
- pathlib
- renderHpaiSymptomCard
- steps
- renderPremiumTab
- json
- pfTabSpecies
- isBoardAdmin
- renderFeedGrainFlow
- renderIbTeamPanel
- steps
- steps
- steps
- env
- renderFeedPotentialPanel
- fetchNotices
- pathlib
- fetch_grain_price.py
- steps
- steps
- steps
- steps
- steps
- steps
- steps
- steps
- steps
- renderLightClock
- pfForecast
- steps
- steps
- steps
- steps
- steps
- steps
- steps
- functions/package.json
- steps
- steps
- steps
- steps
- steps
- steps
- steps
- steps
- steps
- fmtFull
- renderDiseaseResults
- renderBroilerCalc
- steps
- renderHpaiKrCard
- steps
- steps
- renderHeader
- requests
- re
- ocr_jungchu_table.js
- sys
- test_collectors.py
- feed_sample_8de211b7.md
- tradeItem
- dispatch.js
- anomLoadClimatology
- What this is
- fetchDiseases
- hzBind
- renderDzStatsPanel
- phFig
- vcBind
- fetch_poultry_diseases.py
- fetch_weather_news.py
- commons.js
- renderGrainPriceCard
- FakeResponse
- renderVentFinderPanel
- hzBox
- vcFigPress
- gmT
- HpaiBodyTests
- FeedParseTests
- fetch_egg_price.py
- fetch_taxfree_fuel.py
- fetch_hpai_risk.py
- farmGameCall
- renderHpaiTab
- drugUseBind
- renderSeasonalPanel
- scNoteHtml
- WeatherPickTests
- renderDrugSearchPanel
- renderHpaiZeroPanel
- renderStandstillStrip
- renderHzSim
- sgOpenEdit
- renderMonthlyPick
- renderBoardPanel
- isPremiumApproved
- callClaude
- dilResultHtml
- gmBind
- drugUseBind
- hg
- PriceTableParser
- IndustrySearchTests
- withStorageTimeout
- renderColiEasy
- fetchPortalNews
- MarkStaleTests
- CLAUDE.md
- 작업 인계 노트 (2026-10-13)
- sortVaccineSchedule
- publishHpaiNews
- publishPublicContent
- AiUsageTests
- NewModelTests
- kkokoMount3d
- renderNoticesSection
- wnCard
- dzAutoFig
- sgDraftToGuide
- HpaiShapeTests
- renderFooter
- authDialog
- hzLocate
- renderFeedStandardPanel
- renderPremiumLoginHints
- renderPhPanel
- setupTabArrows

## God Nodes (most connected - your core abstractions)
1. `esc()` - 217 edges
2. `Architecture: the fetch-script → JSON → dashboard pipeline` - 205 edges
3. `attachEvents()` - 166 edges
4. `render()` - 128 edges
5. `renderPremiumTab()` - 85 edges
6. `gmT()` - 69 edges
7. `gmSvg()` - 66 edges
8. `gmBox()` - 58 edges
9. `fetchWithTimeout()` - 51 edges
10. `ibTag()` - 50 edges

## Surprising Connections (you probably didn't know these)
- `Architecture: the fetch-script → JSON → dashboard pipeline` --references--> `fetchWeatherData()`  [INFERRED]
  CLAUDE.md → functions/index.js
- `Conventions shared across all fetch scripts` --references--> `apply_glossary()`  [INFERRED]
  CLAUDE.md → scripts/translation_glossary.py
- `graphify (토큰 절약용 코드 지식 그래프)` --references--> `renderHpaiKrLiveStrip()`  [INFERRED]
  CLAUDE.md → graphify-src/index.inline.js
- `What this is` --references--> `getFeatureRequests()`  [INFERRED]
  CLAUDE.md → functions/index.js
- `Architecture: the fetch-script → JSON → dashboard pipeline` --references--> `getPremiumContent()`  [INFERRED]
  CLAUDE.md → functions/index.js

## Import Cycles
- None detected.

## Communities (152 total, 18 thin omitted)

### Community 0 - "index.inline.js"
Cohesion: 0.00
Nodes (419): RFC-822, ANOM_MD_START, anomState, ARBORACRES_DATA, AUTUMN_BR_DAILY, AUTUMN_BR_DISEASES, AUTUMN_BR_HUSB, AUTUMN_BR_SYM (+411 more)

### Community 1 - "ibTag"
Cohesion: 0.28
Nodes (62): 1. 전염성기관지염(IB) 차단 AI공동연구팀 (유료서비스 최상단 `ibteam`), ibBox(), ibChecklist(), ibField(), ibFlow(), ibGenomeBar(), ibH(), ibLecture1() (+54 more)

### Community 2 - "attachEvents"
Cohesion: 0.04
Nodes (77): attachEvents(), bodyPartLabel(), callMemberFunction(), cardCandToBackImage(), coliBind(), coliSave(), createFirebaseMemberAccount(), currentBoardCfg() (+69 more)

### Community 3 - "index.js"
Cohesion: 0.09
Nodes (29): admin, ADMIN_EMAILS, AI_DRAFT_KINDS, ANTHROPIC_API_KEY, BOARD_TYPES, casUsage(), { defineSecret }, fetchRssItems() (+21 more)

### Community 4 - "hzNearBox"
Cohesion: 0.22
Nodes (24): hkAllFarms(), hkAllWild(), hzAddDays(), hzBacktest(), hzBacktest2(), hzBtDates(), hzBtSummary(), hzDensBacktest() (+16 more)

### Community 5 - "fetch_industry_news.py"
Cohesion: 0.05
Nodes (53): build_item(), category_guess(), collect(), friday_of(), main(), parse_json(), pick_with_claude(), score() (+45 more)

### Community 6 - "sys"
Cohesion: 0.13
Nodes (12): day_key(), fetch_one(), main(), call_api(), diff(), get_api_key(), ival(), main() (+4 more)

### Community 7 - "renderPremiumTab"
Cohesion: 0.07
Nodes (55): Data is also mirrored to Firebase Storage (so the repo can go private), Working in index.html, getPublicContent(), dataDatasetOf(), dzStatsBind(), emergAnalyze(), emergEsearch(), emergEsummary() (+47 more)

### Community 8 - "FakeSession"
Cohesion: 0.23
Nodes (3): FakeResponse, FakeSession, RequestTests

### Community 9 - "esc"
Cohesion: 0.11
Nodes (26): disinfectFlowHtml(), esc(), lmEggSvg(), lmPhotosHtml(), priceDeltaHtml(), renderBoardFields(), renderBoardPhotos(), renderBoardPostDetail() (+18 more)

### Community 10 - "send_sms_subscriptions.py"
Cohesion: 0.15
Nodes (22): The SMS dispatch job (not the fetch-script shape above), _arrow(), build_digest(), current_season(), digest_egg_report(), digest_feed_production(), digest_grain_quality(), digest_hpai_kr() (+14 more)

### Community 11 - "attachDiseaseEvents"
Cohesion: 0.18
Nodes (12): attachDiseaseEvents(), attachDiseaseResultEvents(), hgClone(), hgNormalizeDraft(), newHpaiNewsId(), newPickId(), resetHpaiNewsForm(), saveHpaiPrev() (+4 more)

### Community 12 - "renderConsultTab"
Cohesion: 0.09
Nodes (32): broilerEquivDay(), calcProductionIndex(), calcRequiredAdg(), fcAlertOn(), fcInputBox(), fcNum(), fcResultCard(), fcVerdict() (+24 more)

### Community 13 - "re"
Cohesion: 0.09
Nodes (27): ai_extract(), _candidates(), clean_quick(), clean_wild(), _date(), fetch_news(), fetch_quick_news(), fetch_table_data() (+19 more)

### Community 14 - "fetch_poultry_price.py"
Cohesion: 0.11
Nodes (20): parse_window(), cell_number(), fetch_page(), latest_metric(), load_previous(), main(), normalize_date(), normalize_week_start() (+12 more)

### Community 15 - "fetch_briefing_news.py"
Cohesion: 0.10
Nodes (15): clean_text(), fetch_source(), get_with_proxy_fallback(), kst_label(), main(), parse_aflnews(), parse_chuksan(), parse_handon() (+7 more)

### Community 16 - "coliFigFor"
Cohesion: 0.07
Nodes (36): autumnFig(), autumnSvgChain(), autumnSvgEggRule(), autumnSvgLayerSign(), autumnSvgResp(), coliBox(), coliFig(), coliFig2For() (+28 more)

### Community 17 - "renderHusbandryPointsCard"
Cohesion: 0.09
Nodes (39): anomIsCold(), anomIsHot(), anomTodayJudge(), aviagenTargetTemp(), calcDewPointC(), comfortActions(), determineHumidityStage(), determineVentStage() (+31 more)

### Community 18 - "Architecture: the fetch-script → JSON → dashboard pipeline"
Cohesion: 0.09
Nodes (38): Architecture: the fetch-script → JSON → dashboard pipeline, Conventions shared across all fetch scripts, farmGameBind(), farmGameCloseWin(), farmGameOpenWin(), hdWxInner(), hdWxLoad(), hdWxPack() (+30 more)

### Community 19 - "steps"
Cohesion: 0.06
Nodes (34): concurrency, cancel-in-progress, group, ANTHROPIC_API_KEY, FIREBASE_SERVICE_ACCOUNT_JSON, FORCE, ONCE_KEYWORD, default (+26 more)

### Community 20 - "steps"
Cohesion: 0.05
Nodes (36): concurrency, cancel-in-progress, group, description, required, CUSTOMS_ONLY, DATA_GO_KR_KEY, FIREBASE_SERVICE_ACCOUNT_JSON (+28 more)

### Community 21 - "fetch_feed_production.py"
Cohesion: 0.12
Nodes (14): list_all_posts(), main(), _candidates(), _cell_tons(), _excel_format(), fetch_year(), find_attachment(), _get() (+6 more)

### Community 22 - "check-ai-usage.yml"
Cohesion: 0.06
Nodes (33): runs-on, steps, concurrency, cancel-in-progress, group, env, AI_USAGE_LIMIT_USD, ALERT_DIR (+25 more)

### Community 23 - "pathlib"
Cohesion: 0.13
Nodes (11): _diag_dump(), download_pdf(), _extract_board_nos(), fetch_detail(), find_latest_board_no_from_list(), find_latest_board_no_via_browser(), get_latest(), load_previous() (+3 more)

### Community 24 - "renderHpaiSymptomCard"
Cohesion: 0.20
Nodes (14): hgAdminBar(), hgCircled(), hgFmt(), hgItemLocs(), hgPosByKey(), hgPositions(), hgSelOptions(), hpaiAnatomyImg() (+6 more)

### Community 25 - "steps"
Cohesion: 0.06
Nodes (32): concurrency, cancel-in-progress, group, ANTHROPIC_API_KEY, FIREBASE_SERVICE_ACCOUNT_JSON, QUICK_EXTRA_URLS, SMS_RELAY_SECRET, SMS_RELAY_URL (+24 more)

### Community 26 - "renderPremiumTab"
Cohesion: 0.12
Nodes (30): buildSmsDigestTextAsync(), currentPremiumMenuItems(), fetchAllSmsSubscriptions(), fetchDiseaseDisinfectants(), fetchDrugUse(), fetchFarmFaq(), fetchFarmFinderCases(), fetchIbContent() (+22 more)

### Community 27 - "json"
Cohesion: 0.09
Nodes (20): load(), main(), merge_rows(), fetch_window(), main(), customs_get(), customs_variants(), fetch_comtrade() (+12 more)

### Community 28 - "pfTabSpecies"
Cohesion: 0.07
Nodes (61): pfAdminHtml(), pfApplyLocal(), pfBanner(), pfBar(), pfBind(), pfBuildModel(), pfChips(), pfClean() (+53 more)

### Community 29 - "isBoardAdmin"
Cohesion: 0.06
Nodes (36): attachDzCustomEvents(), attachDzPhotoEvents(), boardShrinkPhoto(), commonsImageCredit(), currentFarmFaq(), currentMagazineNotes(), currentStudyDecks(), drugUseBind() (+28 more)

### Community 30 - "renderFeedGrainFlow"
Cohesion: 0.08
Nodes (28): fgBadge(), fgDetailRows(), fgImplication(), fgLevelOf(), fgMeter(), fgMoldLevel(), fgMoldStrip(), fgMoldType() (+20 more)

### Community 31 - "renderIbTeamPanel"
Cohesion: 0.16
Nodes (21): ibBind(), ibData(), ibEffStage(), ibHash(), ibLectureList(), ibLossBind(), ibLossCalc(), ibLossHtml() (+13 more)

### Community 32 - "steps"
Cohesion: 0.07
Nodes (26): concurrency, cancel-in-progress, group, environment, runs-on, steps, name, url (+18 more)

### Community 33 - "steps"
Cohesion: 0.07
Nodes (29): concurrency, cancel-in-progress, group, ANTHROPIC_API_KEY, FIREBASE_SERVICE_ACCOUNT_JSON, SMS_RELAY_SECRET, SMS_RELAY_URL, runs-on (+21 more)

### Community 34 - "steps"
Cohesion: 0.08
Nodes (25): concurrency, cancel-in-progress, group, ANTHROPIC_API_KEY, FIREBASE_SERVICE_ACCOUNT_JSON, runs-on, steps, timeout-minutes (+17 more)

### Community 35 - "env"
Cohesion: 0.09
Nodes (25): BOT_TOKEN, CHAT_ID, COMMIT_MSG, COMMIT_URL, WF_NAME, WF_URL, jobs, notify-failure (+17 more)

### Community 36 - "renderFeedPotentialPanel"
Cohesion: 0.11
Nodes (26): bbChartSvg(), bbDelta(), bbMan(), bbMonth(), bbPctOf(), bbYm(), fpBirds(), fpChart() (+18 more)

### Community 37 - "fetchNotices"
Cohesion: 0.11
Nodes (26): consultEnsureWeather(), consultWxBind(), consultWxGate(), fetchEconNews(), fetchNotices(), fetchOneSite(), fetchStockPrices(), fetchWeather() (+18 more)

### Community 38 - "pathlib"
Cohesion: 0.13
Nodes (9): find_image_url(), find_post_url(), _get_bytes(), _get_text(), main(), run_ocr(), collect(), dataset_of() (+1 more)

### Community 39 - "fetch_grain_price.py"
Cohesion: 0.05
Nodes (40): ask_claude(), build_forecast(), clean_outlook(), fit_adult(), _img_b64(), kreI_get(), _lstsq2(), main() (+32 more)

### Community 40 - "steps"
Cohesion: 0.08
Nodes (24): runs-on, steps, FROM_YEAR, TO_YEAR, description, required, from_year, to_year (+16 more)

### Community 41 - "steps"
Cohesion: 0.08
Nodes (24): concurrency, cancel-in-progress, group, ANTHROPIC_API_KEY, FIREBASE_SERVICE_ACCOUNT_JSON, runs-on, steps, jobs (+16 more)

### Community 42 - "steps"
Cohesion: 0.08
Nodes (24): concurrency, cancel-in-progress, group, ANTHROPIC_API_KEY, FIREBASE_SERVICE_ACCOUNT_JSON, permissions, runs-on, steps (+16 more)

### Community 43 - "steps"
Cohesion: 0.08
Nodes (24): concurrency, cancel-in-progress, group, FIREBASE_SERVICE_ACCOUNT_JSON, runs-on, steps, timeout-minutes, jobs (+16 more)

### Community 44 - "steps"
Cohesion: 0.07
Nodes (26): concurrency, cancel-in-progress, group, FIREBASE_SERVICE_ACCOUNT_JSON, runs-on, steps, timeout-minutes, jobs (+18 more)

### Community 45 - "steps"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, FIREBASE_SERVICE_ACCOUNT_JSON, permissions, runs-on, steps, jobs (+15 more)

### Community 46 - "steps"
Cohesion: 0.07
Nodes (26): concurrency, cancel-in-progress, group, FIREBASE_SERVICE_ACCOUNT_JSON, runs-on, steps, jobs, fetch-taxfree-fuel (+18 more)

### Community 47 - "steps"
Cohesion: 0.07
Nodes (26): concurrency, cancel-in-progress, group, FIREBASE_SERVICE_ACCOUNT_JSON, runs-on, steps, timeout-minutes, jobs (+18 more)

### Community 48 - "steps"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, FIREBASE_SERVICE_ACCOUNT_JSON, runs-on, steps, jobs, fetch-weather-cities (+15 more)

### Community 49 - "renderLightClock"
Cohesion: 0.16
Nodes (21): lgChartSvg(), lgClk(), lgClockSvg(), lgCompute(), lgDayLength(), lgDaySchedule(), lgDur(), lgEffectiveLat() (+13 more)

### Community 50 - "pfForecast"
Cohesion: 0.12
Nodes (28): pfBacktestDaily(), pfBacktestMonthly(), pfCalibrate(), pfCalibrationTable(), pfContrib(), pfDailyX(), pfFitDaily(), pfFitMonthly() (+20 more)

### Community 51 - "steps"
Cohesion: 0.07
Nodes (27): concurrency, cancel-in-progress, group, COLLECT, FIREBASE_SERVICE_ACCOUNT_JSON, SMS_RELAY_SECRET, SMS_RELAY_URL, runs-on (+19 more)

### Community 52 - "steps"
Cohesion: 0.08
Nodes (25): concurrency, cancel-in-progress, group, ANTHROPIC_API_KEY, FIREBASE_SERVICE_ACCOUNT_JSON, runs-on, steps, timeout-minutes (+17 more)

### Community 53 - "steps"
Cohesion: 0.07
Nodes (26): concurrency, cancel-in-progress, group, ANTHROPIC_API_KEY, COLLECT, FIREBASE_SERVICE_ACCOUNT_JSON, runs-on, steps (+18 more)

### Community 54 - "steps"
Cohesion: 0.08
Nodes (24): concurrency, cancel-in-progress, group, FIREBASE_SERVICE_ACCOUNT_JSON, runs-on, steps, jobs, fetch-jungchu-price (+16 more)

### Community 55 - "steps"
Cohesion: 0.08
Nodes (24): concurrency, cancel-in-progress, group, FIREBASE_SERVICE_ACCOUNT_JSON, runs-on, steps, timeout-minutes, jobs (+16 more)

### Community 56 - "steps"
Cohesion: 0.08
Nodes (24): concurrency, cancel-in-progress, group, EKAPE_API_KEY, FIREBASE_SERVICE_ACCOUNT_JSON, permissions, runs-on, steps (+16 more)

### Community 57 - "steps"
Cohesion: 0.08
Nodes (24): concurrency, cancel-in-progress, group, ANTHROPIC_API_KEY, FIREBASE_SERVICE_ACCOUNT_JSON, runs-on, steps, jobs (+16 more)

### Community 58 - "functions/package.json"
Cohesion: 0.18
Nodes (13): dependencies, @anthropic-ai/sdk@^0.128.0, firebase-admin@^12.6.0, firebase-functions@^6.0.1, description, engines, node, main (+5 more)

### Community 59 - "steps"
Cohesion: 0.08
Nodes (23): runs-on, steps, concurrency, cancel-in-progress, group, FIREBASE_SERVICE_ACCOUNT_JSON, jobs, accumulate (+15 more)

### Community 60 - "steps"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, FIREBASE_SERVICE_ACCOUNT_JSON, runs-on, steps, jobs, fetch-broiler-price-today (+15 more)

### Community 61 - "steps"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, FIREBASE_SERVICE_ACCOUNT_JSON, runs-on, steps, jobs, fetch-egg-report (+15 more)

### Community 62 - "steps"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, FIREBASE_SERVICE_ACCOUNT_JSON, runs-on, steps, jobs, fetch-grain-price (+15 more)

### Community 63 - "steps"
Cohesion: 0.08
Nodes (25): concurrency, cancel-in-progress, group, COLLECT, FIREBASE_SERVICE_ACCOUNT_JSON, runs-on, steps, jobs (+17 more)

### Community 64 - "steps"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, FIREBASE_SERVICE_ACCOUNT_JSON, runs-on, steps, jobs, fetch-layer-stats (+15 more)

### Community 65 - "steps"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, FIREBASE_SERVICE_ACCOUNT_JSON, permissions, runs-on, steps, jobs (+15 more)

### Community 66 - "steps"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, FIREBASE_SERVICE_ACCOUNT_JSON, permissions, runs-on, steps, jobs (+15 more)

### Community 67 - "steps"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, FIREBASE_SERVICE_ACCOUNT_JSON, runs-on, steps, jobs, fetch-poultry-price (+15 more)

### Community 68 - "fmtFull"
Cohesion: 0.13
Nodes (21): allCoins(), allStocks(), fmtDate(), fmtFull(), genLivestock7(), genWeekData(), getLast7Days(), last7DayInfos() (+13 more)

### Community 69 - "renderDiseaseResults"
Cohesion: 0.14
Nodes (20): diseaseListing(), diseaseMatches(), diseaseSnippet(), dzCategories(), dzCatOf(), dzExtraFigs(), dzExtraRefs(), dzFigSpec() (+12 more)

### Community 70 - "renderBroilerCalc"
Cohesion: 0.15
Nodes (15): bindSmsBox(), brClock(), brDark(), brFmtDate(), brLux(), brSchedule(), brSmsText(), moltSmsText() (+7 more)

### Community 71 - "steps"
Cohesion: 0.09
Nodes (22): concurrency, cancel-in-progress, group, FIREBASE_SERVICE_ACCOUNT_JSON, SMS_RELAY_SECRET, SMS_RELAY_URL, jobs, send (+14 more)

### Community 72 - "renderHpaiKrCard"
Cohesion: 0.21
Nodes (17): flyBind(), flyCensusTxt(), flyLoadLeaflet(), hkCount(), hkFarms(), hkFmt(), hkInPeriod(), hkMonth() (+9 more)

### Community 73 - "steps"
Cohesion: 0.11
Nodes (17): runs-on, steps, SMS_RELAY_SECRET, SMS_RELAY_URL, jobs, backfill-feed, name, on (+9 more)

### Community 74 - "steps"
Cohesion: 0.11
Nodes (17): FIREBASE_SERVICE_ACCOUNT_JSON, jobs, sync-storage, name, on, push, workflow_dispatch, branches (+9 more)

### Community 75 - "renderHeader"
Cohesion: 0.14
Nodes (16): fmtLunar(), kkokoTierPending(), nfActive(), nfMarkSeen(), nfSeen(), pwaGuideText(), pwaIsStandalone(), renderHeader() (+8 more)

### Community 76 - "requests"
Cohesion: 0.10
Nodes (18): ask(), body(), cost(), count(), _report(), claude(), pubmed_get(), build_category() (+10 more)

### Community 77 - "re"
Cohesion: 0.09
Nodes (28): download(), main(), read_csv_bytes(), to_int(), build(), _clean_name(), find_table_page(), _int() (+20 more)

### Community 78 - "ocr_jungchu_table.js"
Cohesion: 0.17
Nodes (15): sharp, tesseract.js, { createWorker }, isRowValid(), main(), ocrTableRows(), parseRow(), sharp (+7 more)

### Community 79 - "sys"
Cohesion: 0.15
Nodes (14): base_params(), build(), slot(), species(), fetch_periods(), fetch_table(), keep_previous(), label_period() (+6 more)

### Community 82 - "tradeItem"
Cohesion: 0.13
Nodes (20): pfImportHtml(), pfImportItem(), pfImportStatsHtml(), pfSafeUrl(), pfTon(), renderTradeInPriceTab(), renderTradePanel(), tradeBadge() (+12 more)

### Community 83 - "dispatch.js"
Cohesion: 0.22
Nodes (8): { defineSecret }, GH_DISPATCH_TOKEN, { onCall, HttpsError }, { onSchedule }, WF_MANUAL_OK, WF_PLAN, wfDue(), wfKstNow()

### Community 84 - "anomLoadClimatology"
Cohesion: 0.36
Nodes (8): anomCompute(), anomDoy(), anomLoadClimatology(), anomLoadEnsemble(), anomMean(), anomPct(), anomRun(), anomSd()

### Community 85 - "What this is"
Cohesion: 0.26
Nodes (12): What this is, assertAdmin(), deleteMemberAccount(), getApprovedMembers(), getBoardPosts(), getMemberProfiles(), getSmsSubscriptions(), readJsonFile() (+4 more)

### Community 86 - "fetchDiseases"
Cohesion: 0.43
Nodes (7): buildDiseaseSearch(), dzCustomToEntry(), dzMergeCustom(), fetchDiseases(), fetchPublicContentJson(), loadDiseaseCustom(), loadDzPhotos()

### Community 87 - "hzBind"
Cohesion: 0.24
Nodes (13): 1-2. HPAI ZERO FARM (유료서비스 · AI공동연구팀, `hpaizero`), hzBind(), hzBtSummaryLine(), hzNearLevel1(), hzReportHtml(), hzReportPrintDoc(), hzReportText(), hzToday() (+5 more)

### Community 88 - "renderDzStatsPanel"
Cohesion: 0.40
Nodes (6): dzN(), dzStatsBars(), dzStatsCell(), dzStatsLastMonth(), dzStatsSum(), renderDzStatsPanel()

### Community 89 - "phFig"
Cohesion: 0.40
Nodes (10): phArrow(), phFig(), phFigCirc(), phFigDigest(), phFigExcrete(), phFigHormone(), phFigNeuro(), phFigRepro() (+2 more)

### Community 90 - "vcBind"
Cohesion: 0.16
Nodes (17): vcApplyCfg(), vcBind(), vcFmt(), vcInletOut(), vcInterp(), vcKg(), vcNeed(), vcPerOut() (+9 more)

### Community 91 - "fetch_poultry_diseases.py"
Cohesion: 0.09
Nodes (14): get(), load_extra(), load_previous(), main(), merge_only(), parse_detail(), parse_index(), save() (+6 more)

### Community 92 - "fetch_weather_news.py"
Cohesion: 0.18
Nodes (11): cap_items(), choose(), main(), order_tags(), pick_order(), relevant(), rule_order(), search() (+3 more)

### Community 93 - "commons.js"
Cohesion: 0.43
Nodes (7): fetchCandidateImage(), findCommonsCandidates(), IMAGE_MIME, searchCommons(), stripHtml(), thumbAt(), findCardImage()

### Community 94 - "renderGrainPriceCard"
Cohesion: 0.48
Nodes (7): gpCol(), gpDir(), gpPct(), gpRange(), gpSpark(), renderGrainPriceCard(), renderGrainPricePanel()

### Community 96 - "renderVentFinderPanel"
Cohesion: 0.14
Nodes (18): anomPointsHtml(), anomTodayLine(), calcHeatStressIndex(), calcHumidityRatio(), calcVentilationRate(), calcWetBulbC(), getFeedIntakeFor(), getFeedIntakeForCurrent() (+10 more)

### Community 97 - "hzBox"
Cohesion: 0.21
Nodes (12): hzBacktestBox(), hzBacktestBox2(), hzBox(), hzBt2Table(), hzDensEnsure(), hzDensityBox(), hzStageProgress(), hzTaskId() (+4 more)

### Community 98 - "vcFigPress"
Cohesion: 0.38
Nodes (11): vcChick(), vcFan(), vcFig(), vcFigHouse(), vcFigInlet(), vcFigModes(), vcFigPress(), vcFigWhy() (+3 more)

### Community 99 - "gmT"
Cohesion: 0.07
Nodes (111): currentDiseaseDisinfectants(), disinfectProductsToText(), dsBanner(), dsBasic(), dsBug(), dsDisease(), dsFigBirds(), dsFigFlow() (+103 more)

### Community 102 - "fetch_egg_price.py"
Cohesion: 0.12
Nodes (8): fetch_html(), main(), parse_price_table(), fetch_html(), main(), normalize_date(), parse_egg_price_html(), RowParser

### Community 103 - "fetch_taxfree_fuel.py"
Cohesion: 0.25
Nodes (6): fetch_html(), main(), parse(), day(), parse_day(), year_ago()

### Community 104 - "fetch_hpai_risk.py"
Cohesion: 0.06
Nodes (27): alert_text(), cheaper_than(), main(), news(), parse_prices(), FetchError, mark_stale(), request() (+19 more)

### Community 105 - "farmGameCall"
Cohesion: 0.33
Nodes (9): farmGameCall(), farmGameErrMsg(), farmGameNickKey(), farmGameUser(), list(), load(), remove(), save() (+1 more)

### Community 106 - "renderHpaiTab"
Cohesion: 0.24
Nodes (10): flySrcLinks(), h5hYearChart(), hpaiBadge(), hpaiSplitBar(), hpaiTagline(), renderFlywayCard(), renderHpaiDataCards(), renderHpaiHumanCard() (+2 more)

### Community 107 - "drugUseBind"
Cohesion: 0.11
Nodes (26): attachDrugDetails(), bindDrugPickerEvents(), choseongMatchIndex(), closeDrugPicker(), dropExportOnly(), drugPickerOverlayHtml(), drugSymptomSuggestions(), fetchQiaSearch() (+18 more)

### Community 108 - "renderSeasonalPanel"
Cohesion: 0.06
Nodes (58): bodyPartByKey(), buildSmsDigestText(), currentFinderCases(), currentSeasonalPackages(), currentTreatmentPackages(), currentVaccinePrograms(), fetchSeasonGuides(), finderCasesForCategory() (+50 more)

### Community 113 - "renderDrugSearchPanel"
Cohesion: 0.25
Nodes (9): drugEfficacySnippet(), drugFormCategory(), drugModePlaceholder(), drugStandardPacks(), drugWithdrawalForPoultry(), renderDrugKindSelect(), renderDrugSearchPanel(), renderDrugSuggestions() (+1 more)

### Community 114 - "renderHpaiZeroPanel"
Cohesion: 0.33
Nodes (9): hzCard(), hzGrid(), hzSection(), hzSteps(), hzTabs(), renderHpaiZeroPanel(), renderHzIntro(), renderHzProgram() (+1 more)

### Community 115 - "renderStandstillStrip"
Cohesion: 0.32
Nodes (8): renderStandstillCard(), renderStandstillStrip(), ssBind(), ssHidden(), ssLeft(), ssLeftText(), ssList(), ssTick()

### Community 116 - "renderHzSim"
Cohesion: 0.28
Nodes (9): hzClass(), hzDaysAgo(), hzFarmReport(), hzHomeStatus(), hzRegion(), hzRegionBox(), hzScore(), renderHzHome() (+1 more)

### Community 117 - "sgOpenEdit"
Cohesion: 0.29
Nodes (7): sgAutumnSeed(), sgBase(), sgEffective(), sgHusbToText(), sgIssuesToText(), sgOpenEdit(), sgRowsToText()

### Community 118 - "renderMonthlyPick"
Cohesion: 0.25
Nodes (8): countPicks(), currentPicks(), findPick(), localOnlyPicks(), monthKey(), monthLabel(), normalizePicks(), renderMonthlyPick()

### Community 119 - "renderBoardPanel"
Cohesion: 0.29
Nodes (7): boardStatusBadge(), renderBoardCreateForm(), renderBoardFieldInput(), renderBoardList(), renderBoardPanel(), renderBoardPhotoInputs(), renderBoardProcedure()

### Community 120 - "isPremiumApproved"
Cohesion: 0.19
Nodes (17): isPremiumApproved(), kkokoBumpUsage(), kkokoCharacterBlock(), kkokoDailyLimit(), kkokoDisplayName(), kkokoGreeting(), kkokoLoadUsage(), kkokoReactions() (+9 more)

### Community 121 - "callClaude"
Cohesion: 0.24
Nodes (11): analyzeNecropsyPhotos(), Anthropic, callClaude(), chickenChat(), chickenChatLength(), chickenChatPersona(), extractMagazineText(), generateAiDraft() (+3 more)

### Community 122 - "dilResultHtml"
Cohesion: 0.50
Nodes (5): dilBind(), dilCalc(), dilFmt(), dilResultHtml(), renderDilutionCard()

### Community 123 - "gmBind"
Cohesion: 0.67
Nodes (3): gmBind(), gmDilBox(), gmDilOut()

### Community 124 - "drugUseBind"
Cohesion: 0.11
Nodes (21): drugUseAllKinds(), drugUseCard(), drugUseForm(), drugUseItems(), drugUseKindBadge(), drugUseKindColor(), drugUseSafeUrl(), drugUseSearchLinks() (+13 more)

### Community 125 - "hg"
Cohesion: 0.33
Nodes (7): hg(), hgDefaults(), hgHtml2Md(), hgPlain(), hpaiEarlyCheck(), hpaiTelHref(), renderHpaiCheckResult()

### Community 128 - "withStorageTimeout"
Cohesion: 0.07
Nodes (32): boardPostPath(), deleteFeatureRequest(), deleteMemberProfile(), featureRequestPostPath(), featureRequestRepliesPrefix(), fetchFeatureRequests(), fetchInboxBoardPosts(), fetchMemberProfiles() (+24 more)

### Community 129 - "renderColiEasy"
Cohesion: 0.39
Nodes (8): easyBtn(), easyCard(), easyHero(), easyList(), easyStep(), easyTwo(), renderColiEasy(), renderHzEasy()

### Community 130 - "fetchPortalNews"
Cohesion: 0.33
Nodes (6): emergNewsSearch(), fetchPortalNews(), fetchRssFallback(), fetchRssViaFunction(), parseRssXml(), searchHpaiPortalNews()

### Community 132 - "CLAUDE.md"
Cohesion: 0.40
Nodes (3): Commands, graphify (토큰 절약용 코드 지식 그래프), Workflow preference (owner's standing instruction)

### Community 133 - "작업 인계 노트 (2026-10-13)"
Cohesion: 0.40
Nodes (4): 0. 이어받는 세션이 먼저 할 일, 2. 최근 완료된 기능(이 세션, 2026-10-08 ~ 10-13, 모두 main 병합), 3. 환경 메모, 작업 인계 노트 (2026-10-13)

### Community 134 - "sortVaccineSchedule"
Cohesion: 0.40
Nodes (5): ageDays(), resetVaccineForm(), sortVaccineSchedule(), vaccineAgeDays(), vaccineSameAge()

### Community 135 - "publishHpaiNews"
Cohesion: 0.60
Nodes (5): currentHpaiAuto(), currentHpaiNews(), isRepostNews(), publishHpaiNews(), renderHpaiNewsCard()

### Community 136 - "publishPublicContent"
Cohesion: 0.40
Nodes (5): hgNewKey(), hgPublish(), publishPicks(), publishPremiumMenuItems(), publishPublicContent()

### Community 139 - "kkokoMount3d"
Cohesion: 0.50
Nodes (4): kkokoImgUrl(), kkokoLoadViewerLib(), kkokoMount3d(), kkokoPlace3d()

### Community 140 - "renderNoticesSection"
Cohesion: 0.50
Nodes (4): renderBriefingTab(), renderNoticesSection(), noticeList(), noticeListGlobal()

### Community 141 - "wnCard"
Cohesion: 0.50
Nodes (4): renderWeatherNewsCard(), wnAgo(), wnCard(), wnLink()

### Community 142 - "dzAutoFig"
Cohesion: 0.16
Nodes (15): coliTable(), ibCardify(), ibIsHead(), ibSlim(), lcCard(), lcFold(), lcRows(), renderWyPanel() (+7 more)

### Community 143 - "sgDraftToGuide"
Cohesion: 0.50
Nodes (4): sgDraftToGuide(), sgParseHusb(), sgParseIssues(), sgParseRows()

### Community 145 - "renderFooter"
Cohesion: 0.67
Nodes (3): allSites(), renderBizFooterLine(), renderFooter()

### Community 146 - "authDialog"
Cohesion: 0.67
Nodes (3): authDialog(), premiumResetPassword(), premiumSignInEmail()

### Community 147 - "hzLocate"
Cohesion: 0.67
Nodes (3): hzLocate(), hzNearestSgg(), hzSave()

### Community 148 - "renderFeedStandardPanel"
Cohesion: 0.67
Nodes (3): renderFeedSpecTable(), renderFeedStageRow(), renderFeedStandardPanel()

## Knowledge Gaps
- **1 isolated node(s):** `RFC-822`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1311 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **18 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Architecture: the fetch-script → JSON → dashboard pipeline` connect `Architecture: the fetch-script → JSON → dashboard pipeline` to `ibTag`, `attachEvents`, `index.js`, `fetch_industry_news.py`, `renderPremiumTab`, `esc`, `send_sms_subscriptions.py`, `renderConsultTab`, `re`, `coliFigFor`, `renderHusbandryPointsCard`, `renderPremiumTab`, `json`, `pfTabSpecies`, `isBoardAdmin`, `renderFeedGrainFlow`, `renderIbTeamPanel`, `renderFeedPotentialPanel`, `fetchNotices`, `fetch_grain_price.py`, `renderLightClock`, `pfForecast`, `renderDiseaseResults`, `renderHpaiKrCard`, `renderHeader`, `requests`, `tradeItem`, `dispatch.js`, `anomLoadClimatology`, `What this is`, `renderDzStatsPanel`, `vcBind`, `fetch_weather_news.py`, `renderVentFinderPanel`, `gmT`, `fetch_hpai_risk.py`, `renderHpaiTab`, `drugUseBind`, `renderSeasonalPanel`, `renderStandstillStrip`, `callClaude`, `dilResultHtml`, `gmBind`, `drugUseBind`, `fetchPortalNews`, `CLAUDE.md`, `sortVaccineSchedule`, `publishHpaiNews`, `dzAutoFig`?**
  _High betweenness centrality (0.252) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `esc()` (e.g. with `dzFigTiles()` and `renderBizFooterLine()`) actually correct?**
  _`esc()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `RFC-822` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `index.inline.js` be split into smaller, more focused modules?**
  _Cohesion score 0.004576659038901602 - nodes in this community are weakly interconnected._
- **Why does `decode_google_url()` connect `fetch_industry_news.py` to `Architecture: the fetch-script → JSON → dashboard pipeline`, `requests`, `re`, `sys`?**
  _High betweenness centrality (0.036) - this node is a cross-community bridge._
- **Are the 201 inferred relationships involving `Architecture: the fetch-script → JSON → dashboard pipeline` (e.g. with `wfDue()` and `analyzeNecropsyPhotos()`) actually correct?**
  _`Architecture: the fetch-script → JSON → dashboard pipeline` has 201 INFERRED edges - model-reasoned connections that need verification._
- **Should `attachEvents` be split into smaller, more focused modules?**
  _Cohesion score 0.03691045796308954 - nodes in this community are weakly interconnected._