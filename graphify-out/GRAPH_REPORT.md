# Graph Report - pb  (2026-12-19)

## Corpus Check
- 132 files · ~985,369 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: (none) 4, .glb 1, .rules 1)

## Summary
- 3504 nodes · 8163 edges · 125 communities (122 shown, 3 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 396 edges (avg confidence: 0.91)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `577b2bf4`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- index.inline.js
- ibTag
- attachEvents
- index.js
- hzNearBox
- fetch_industry_news.py
- submitBoardPost
- sys
- test_collectors.py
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
- fetch_broiler_breeder.py
- pathlib
- renderHpaiTab
- steps
- renderVaccinePanel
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
- fetch_jungchu_price.py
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
- fetch_usda_crop_progress.py
- renderVentTab
- steps
- renderDiseaseResults
- steps
- steps
- pfBuildModel
- requests
- render
- ocr_jungchu_table.js
- sgDraftToGuide
- renderEmergingDiseaseCard
- feed_sample_8de211b7.md
- tradeItem
- dispatch.js
- anomLoadClimatology
- What this is
- fetchDiseases
- renderDzStatsPanel
- phFig
- vcBind
- fetch_poultry_diseases.py
- commons.js
- renderGrainPriceCard
- renderVentFinderPanel
- renderSelfCheckPanel
- switchTab
- gmT
- fetchQiaSearch
- renderWelfareResult
- authDialog
- fetch_notices.py
- fetch_hpai_risk.py
- farmGameCall
- fetch_egg_price.py
- drugUseBind
- renderSeasonalPanel
- renderHpaiKrCard
- renderStandstillStrip
- renderBroilerCalc
- sgOpenEdit
- pfBind
- pfSeries
- isPremiumApproved
- callClaude
- dilResultHtml
- renderWeatherNewsCard
- withStorageTimeout
- renderColiEasy
- CLAUDE.md
- sortVaccineSchedule
- renderProductionIndexPanel
- renderFeatureBoardPanel
- gmBind

## God Nodes (most connected - your core abstractions)
1. `esc()` - 217 edges
2. `Architecture: the fetch-script → JSON → dashboard pipeline` - 194 edges
3. `attachEvents()` - 166 edges
4. `render()` - 128 edges
5. `renderPremiumTab()` - 85 edges
6. `gmT()` - 69 edges
7. `gmSvg()` - 66 edges
8. `gmBox()` - 58 edges
9. `fetchWithTimeout()` - 51 edges
10. `ibTag()` - 50 edges

## Surprising Connections (you probably didn't know these)
- `graphify (토큰 절약용 코드 지식 그래프)` --references--> `renderHpaiKrLiveStrip()`  [INFERRED]
  CLAUDE.md → graphify-src/index.inline.js
- `Architecture: the fetch-script → JSON → dashboard pipeline` --references--> `fetchWeatherData()`  [INFERRED]
  CLAUDE.md → functions/index.js
- `Working in index.html` --references--> `fetchPoultryPrices()`  [INFERRED]
  CLAUDE.md → graphify-src/index.inline.js
- `Architecture: the fetch-script → JSON → dashboard pipeline` --references--> `premiumMenuItemsFull()`  [INFERRED]
  CLAUDE.md → graphify-src/index.inline.js
- `Architecture: the fetch-script → JSON → dashboard pipeline` --references--> `renderPremiumMenuItems()`  [INFERRED]
  CLAUDE.md → graphify-src/index.inline.js

## Import Cycles
- None detected.

## Communities (125 total, 3 thin omitted)

### Community 0 - "index.inline.js"
Cohesion: 0.00
Nodes (432): RFC-822, ANOM_MD_START, anomState, ARBORACRES_DATA, AUTUMN_BR_DAILY, AUTUMN_BR_DISEASES, AUTUMN_BR_HUSB, AUTUMN_BR_SYM (+424 more)

### Community 1 - "ibTag"
Cohesion: 0.28
Nodes (62): 1. 전염성기관지염(IB) 차단 AI공동연구팀 (유료서비스 최상단 `ibteam`), ibBox(), ibChecklist(), ibField(), ibFlow(), ibGenomeBar(), ibH(), ibLecture1() (+54 more)

### Community 2 - "attachEvents"
Cohesion: 0.04
Nodes (76): attachEvents(), bodyPartLabel(), callMemberFunction(), cardCandToBackImage(), coliBind(), coliSave(), createFirebaseMemberAccount(), currentNewProducts() (+68 more)

### Community 3 - "index.js"
Cohesion: 0.09
Nodes (32): admin, ADMIN_EMAILS, AI_DRAFT_KINDS, ANTHROPIC_API_KEY, BOARD_TYPES, casUsage(), chickenChat(), chickenChatLength() (+24 more)

### Community 4 - "hzNearBox"
Cohesion: 0.06
Nodes (71): 0. 이어받는 세션이 먼저 할 일, 1-2. HPAI ZERO FARM (유료서비스 · AI공동연구팀, `hpaizero`), 2. 최근 완료된 기능(이 세션, 2026-10-08 ~ 10-13, 모두 main 병합), 3. 환경 메모, 작업 인계 노트 (2026-10-13), hkAllFarms(), hkAllWild(), hzAddDays() (+63 more)

### Community 5 - "fetch_industry_news.py"
Cohesion: 0.05
Nodes (62): Conventions shared across all fetch scripts, build_item(), category_guess(), claude(), collect(), friday_of(), main(), parse_json() (+54 more)

### Community 6 - "submitBoardPost"
Cohesion: 0.40
Nodes (5): boardPostPath(), newBoardPostId(), smsSubscriptionPath(), submitBoardPost(), submitBoardReply()

### Community 7 - "sys"
Cohesion: 0.13
Nodes (12): day_key(), fetch_one(), main(), call_api(), diff(), get_api_key(), ival(), main() (+4 more)

### Community 8 - "test_collectors.py"
Cohesion: 0.06
Nodes (9): FakeResponse, FakeSession, FeedParseTests, HpaiBodyTests, Recorder, HpaiShapeTests, IndustrySearchTests, MarkStaleTests (+1 more)

### Community 9 - "esc"
Cohesion: 0.09
Nodes (36): allSites(), boardStatusBadge(), disinfectFlowHtml(), esc(), lmEggSvg(), lmPhotosHtml(), priceDeltaHtml(), renderBizFooterLine() (+28 more)

### Community 10 - "send_sms_subscriptions.py"
Cohesion: 0.15
Nodes (22): The SMS dispatch job (not the fetch-script shape above), _arrow(), build_digest(), current_season(), digest_egg_report(), digest_feed_production(), digest_grain_quality(), digest_hpai_kr() (+14 more)

### Community 11 - "attachDiseaseEvents"
Cohesion: 0.06
Nodes (48): attachDiseaseEvents(), attachDiseaseResultEvents(), countPicks(), currentHpaiAuto(), currentHpaiNews(), currentPicks(), dzStatsBind(), emergAnalyze() (+40 more)

### Community 12 - "renderConsultTab"
Cohesion: 0.16
Nodes (19): broilerEquivDay(), fcAlertOn(), fcInputBox(), fcNum(), fcResultCard(), fcVerdict(), feedPotentialStandards(), fmtWaterCell() (+11 more)

### Community 13 - "re"
Cohesion: 0.11
Nodes (27): ai_extract(), _candidates(), clean_quick(), clean_wild(), _date(), fetch_news(), fetch_quick_news(), fetch_table_data() (+19 more)

### Community 14 - "fetch_poultry_price.py"
Cohesion: 0.11
Nodes (20): parse_window(), cell_number(), fetch_page(), latest_metric(), load_previous(), main(), normalize_date(), normalize_week_start() (+12 more)

### Community 15 - "fetch_briefing_news.py"
Cohesion: 0.10
Nodes (15): clean_text(), fetch_source(), get_with_proxy_fallback(), kst_label(), main(), parse_aflnews(), parse_chuksan(), parse_handon() (+7 more)

### Community 16 - "coliFigFor"
Cohesion: 0.05
Nodes (48): autumnFig(), autumnSvgChain(), autumnSvgEggRule(), autumnSvgLayerSign(), autumnSvgResp(), coliBox(), coliFig(), coliFig2For() (+40 more)

### Community 17 - "renderHusbandryPointsCard"
Cohesion: 0.12
Nodes (31): aviagenTargetTemp(), calcDewPointC(), comfortActions(), dryRhOfDay(), dryUpcomingLine(), dryWarnBox(), hsiInRange(), hsiLevel() (+23 more)

### Community 18 - "Architecture: the fetch-script → JSON → dashboard pipeline"
Cohesion: 0.09
Nodes (37): Architecture: the fetch-script → JSON → dashboard pipeline, dsStepIcon(), dsSteps(), farmGameBind(), farmGameCloseWin(), farmGameOpenWin(), inModeBar(), metConvert() (+29 more)

### Community 19 - "steps"
Cohesion: 0.06
Nodes (34): concurrency, cancel-in-progress, group, ANTHROPIC_API_KEY, FIREBASE_SERVICE_ACCOUNT_JSON, FORCE, ONCE_KEYWORD, default (+26 more)

### Community 20 - "steps"
Cohesion: 0.05
Nodes (36): concurrency, cancel-in-progress, group, description, required, CUSTOMS_ONLY, DATA_GO_KR_KEY, FIREBASE_SERVICE_ACCOUNT_JSON (+28 more)

### Community 21 - "fetch_feed_production.py"
Cohesion: 0.12
Nodes (14): list_all_posts(), main(), _candidates(), _cell_tons(), _excel_format(), fetch_year(), find_attachment(), _get() (+6 more)

### Community 22 - "fetch_broiler_breeder.py"
Cohesion: 0.15
Nodes (10): ask_claude(), clean_outlook(), _img_b64(), kreI_get(), main(), merge_report(), newest_report_id(), plausible() (+2 more)

### Community 23 - "pathlib"
Cohesion: 0.08
Nodes (22): _diag_dump(), download_pdf(), _extract_board_nos(), fetch_detail(), find_latest_board_no_from_list(), find_latest_board_no_via_browser(), get_latest(), load_previous() (+14 more)

### Community 24 - "renderHpaiTab"
Cohesion: 0.11
Nodes (29): flySrcLinks(), h5hYearChart(), hg(), hgAdminBar(), hgCircled(), hgFmt(), hgItemLocs(), hgPlain() (+21 more)

### Community 25 - "steps"
Cohesion: 0.06
Nodes (32): concurrency, cancel-in-progress, group, ANTHROPIC_API_KEY, FIREBASE_SERVICE_ACCOUNT_JSON, QUICK_EXTRA_URLS, SMS_RELAY_SECRET, SMS_RELAY_URL (+24 more)

### Community 26 - "renderVaccinePanel"
Cohesion: 0.18
Nodes (15): currentVaccinePrograms(), pkgCardHtml(), pkgColorPickerHtml(), pkgReadColor(), pkgValidColor(), renderVaccineGuide(), renderVaccinePanel(), vaccineProgramsFor() (+7 more)

### Community 27 - "json"
Cohesion: 0.05
Nodes (40): load(), main(), merge_rows(), fetch_window(), main(), customs_get(), customs_variants(), fetch_comtrade() (+32 more)

### Community 28 - "pfTabSpecies"
Cohesion: 0.17
Nodes (24): pfBar(), pfChips(), pfControls(), pfHz(), pfImportBrief(), pfInsufficientHtml(), pfKpi(), pfPct1() (+16 more)

### Community 29 - "isBoardAdmin"
Cohesion: 0.08
Nodes (27): attachDzCustomEvents(), attachDzPhotoEvents(), boardShrinkPhoto(), currentFarmFaq(), currentMagazineNotes(), currentPremiumMenuItems(), currentStudyDecks(), dzFormRead() (+19 more)

### Community 30 - "renderFeedGrainFlow"
Cohesion: 0.08
Nodes (28): fgBadge(), fgDetailRows(), fgImplication(), fgLevelOf(), fgMeter(), fgMoldLevel(), fgMoldStrip(), fgMoldType() (+20 more)

### Community 31 - "renderIbTeamPanel"
Cohesion: 0.17
Nodes (20): ibBind(), ibData(), ibEffStage(), ibHash(), ibLectureList(), ibLossBind(), ibLossCalc(), ibLossHtml() (+12 more)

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
Nodes (27): bbChartSvg(), bbDelta(), bbMan(), bbMonth(), bbPctOf(), bbYm(), fpBirds(), fpChart() (+19 more)

### Community 37 - "fetchNotices"
Cohesion: 0.17
Nodes (18): Working in index.html, fetchChickenPrices(), fetchDabomPrices(), fetchEconNews(), fetchNotices(), fetchOneSite(), fetchPolicyNews(), fetchUpbitData() (+10 more)

### Community 38 - "fetch_jungchu_price.py"
Cohesion: 0.13
Nodes (9): find_image_url(), find_post_url(), _get_bytes(), _get_text(), main(), run_ocr(), collect(), dataset_of() (+1 more)

### Community 39 - "fetch_grain_price.py"
Cohesion: 0.07
Nodes (30): build_forecast(), fit_adult(), _lstsq2(), ratio_estimators(), est(), shift(), annual_vol(), build_grain() (+22 more)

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
Cohesion: 0.18
Nodes (19): lgChartSvg(), lgClk(), lgClockSvg(), lgCompute(), lgDayLength(), lgDaySchedule(), lgDur(), lgEffectiveLat() (+11 more)

### Community 50 - "pfForecast"
Cohesion: 0.13
Nodes (26): pfBacktestDaily(), pfBacktestMonthly(), pfCalibrate(), pfCalibrationTable(), pfContrib(), pfDailyX(), pfFitDaily(), pfFitMonthly() (+18 more)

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

### Community 69 - "fetch_usda_crop_progress.py"
Cohesion: 0.23
Nodes (9): fetch_text(), history_point(), list_releases(), main(), _num(), parse_report(), split_sections(), table_rows() (+1 more)

### Community 70 - "renderVentTab"
Cohesion: 0.18
Nodes (12): anomIsCold(), anomIsHot(), anomPointsHtml(), anomTodayJudge(), anomTodayLine(), determineHumidityStage(), determineVentStage(), renderAnomalyPanel() (+4 more)

### Community 71 - "steps"
Cohesion: 0.09
Nodes (22): concurrency, cancel-in-progress, group, FIREBASE_SERVICE_ACCOUNT_JSON, SMS_RELAY_SECRET, SMS_RELAY_URL, jobs, send (+14 more)

### Community 72 - "renderDiseaseResults"
Cohesion: 0.14
Nodes (20): diseaseListing(), diseaseMatches(), diseaseSnippet(), dzCategories(), dzCatOf(), dzExtraFigs(), dzExtraRefs(), dzFigSpec() (+12 more)

### Community 73 - "steps"
Cohesion: 0.11
Nodes (17): runs-on, steps, SMS_RELAY_SECRET, SMS_RELAY_URL, jobs, backfill-feed, name, on (+9 more)

### Community 74 - "steps"
Cohesion: 0.11
Nodes (17): FIREBASE_SERVICE_ACCOUNT_JSON, jobs, sync-storage, name, on, push, workflow_dispatch, branches (+9 more)

### Community 75 - "pfBuildModel"
Cohesion: 0.50
Nodes (4): pfBuildModel(), pfClip(), pfProbs(), pfYoY()

### Community 76 - "requests"
Cohesion: 0.15
Nodes (12): ai_picks(), pubmed_get(), build_category(), efetch_articles(), esearch_pmids(), fallback_translation(), google_translate(), load_previous() (+4 more)

### Community 77 - "render"
Cohesion: 0.06
Nodes (70): Data is also mirrored to Firebase Storage (so the repo can go private), getPublicContent(), buildSmsDigestTextAsync(), dataDatasetOf(), emergSendToNews(), fetchBroilerBreeder(), fetchBroilerPriceToday(), fetchDataset() (+62 more)

### Community 78 - "ocr_jungchu_table.js"
Cohesion: 0.17
Nodes (15): sharp, tesseract.js, { createWorker }, isRowValid(), main(), ocrTableRows(), parseRow(), sharp (+7 more)

### Community 79 - "sgDraftToGuide"
Cohesion: 0.50
Nodes (4): sgDraftToGuide(), sgParseHusb(), sgParseIssues(), sgParseRows()

### Community 80 - "renderEmergingDiseaseCard"
Cohesion: 0.67
Nodes (3): emergTrendBadge(), renderEmergingDiseaseCard(), renderEmergingPanel()

### Community 82 - "tradeItem"
Cohesion: 0.16
Nodes (17): pfFmtN(), pfTon(), renderTradeInPriceTab(), renderTradePanel(), tradeBadge(), tradeItem(), tradeKpi(), tradeModel() (+9 more)

### Community 83 - "dispatch.js"
Cohesion: 0.22
Nodes (8): { defineSecret }, GH_DISPATCH_TOKEN, { onCall, HttpsError }, { onSchedule }, WF_MANUAL_OK, WF_PLAN, wfDue(), wfKstNow()

### Community 84 - "anomLoadClimatology"
Cohesion: 0.47
Nodes (6): anomCompute(), anomDoy(), anomLoadClimatology(), anomMean(), anomPct(), anomSd()

### Community 85 - "What this is"
Cohesion: 0.26
Nodes (12): What this is, assertAdmin(), deleteMemberAccount(), getApprovedMembers(), getBoardPosts(), getMemberProfiles(), getSmsSubscriptions(), readJsonFile() (+4 more)

### Community 86 - "fetchDiseases"
Cohesion: 0.43
Nodes (7): buildDiseaseSearch(), dzCustomToEntry(), dzMergeCustom(), fetchDiseases(), fetchPublicContentJson(), loadDiseaseCustom(), loadDzPhotos()

### Community 88 - "renderDzStatsPanel"
Cohesion: 0.40
Nodes (6): dzN(), dzStatsBars(), dzStatsCell(), dzStatsLastMonth(), dzStatsSum(), renderDzStatsPanel()

### Community 89 - "phFig"
Cohesion: 0.40
Nodes (10): phArrow(), phFig(), phFigCirc(), phFigDigest(), phFigExcrete(), phFigHormone(), phFigNeuro(), phFigRepro() (+2 more)

### Community 90 - "vcBind"
Cohesion: 0.12
Nodes (27): vcBind(), vcChick(), vcFan(), vcFig(), vcFigHouse(), vcFigInlet(), vcFigModes(), vcFigPress() (+19 more)

### Community 91 - "fetch_poultry_diseases.py"
Cohesion: 0.09
Nodes (14): get(), load_extra(), load_previous(), main(), merge_only(), parse_detail(), parse_index(), save() (+6 more)

### Community 93 - "commons.js"
Cohesion: 0.43
Nodes (7): fetchCandidateImage(), findCommonsCandidates(), IMAGE_MIME, searchCommons(), stripHtml(), thumbAt(), findCardImage()

### Community 94 - "renderGrainPriceCard"
Cohesion: 0.48
Nodes (7): gpCol(), gpDir(), gpPct(), gpRange(), gpSpark(), renderGrainPriceCard(), renderGrainPricePanel()

### Community 95 - "renderVentFinderPanel"
Cohesion: 0.19
Nodes (14): calcHeatStressIndex(), calcHumidityRatio(), calcVentilationRate(), calcWetBulbC(), getFeedIntakeFor(), getFeedIntakeForCurrent(), getTargetTempForAge(), getTodayClimate() (+6 more)

### Community 96 - "renderSelfCheckPanel"
Cohesion: 0.17
Nodes (19): bodyPartByKey(), commonsImageCredit(), newProductItemImages(), pkgBoxStyle(), pkgChip(), pkgColor(), pkgColorOf(), pkgIconCircle() (+11 more)

### Community 98 - "switchTab"
Cohesion: 0.10
Nodes (25): anomLoadEnsemble(), anomRun(), consultEnsureWeather(), consultWxBind(), consultWxGate(), fetchNews(), fetchStockPrices(), fetchWeather() (+17 more)

### Community 99 - "gmT"
Cohesion: 0.07
Nodes (105): currentDiseaseDisinfectants(), disinfectProductsToText(), dsBanner(), dsBasic(), dsBug(), dsDisease(), dsFigBirds(), dsFigFlow() (+97 more)

### Community 100 - "fetchQiaSearch"
Cohesion: 0.08
Nodes (34): attachDrugDetails(), bindDrugPickerEvents(), choseongMatchIndex(), closeDrugPicker(), dropExportOnly(), drugEfficacySnippet(), drugFormCategory(), drugModePlaceholder() (+26 more)

### Community 101 - "renderWelfareResult"
Cohesion: 0.43
Nodes (7): renderWelfarePanel(), renderWelfareResult(), wfBroilerRows(), wfFmt(), wfLayerRows(), wfNum(), wfRow()

### Community 102 - "authDialog"
Cohesion: 0.67
Nodes (3): authDialog(), premiumResetPassword(), premiumSignInEmail()

### Community 103 - "fetch_notices.py"
Cohesion: 0.25
Nodes (8): clean(), fetch_board(), get_html(), main(), parse_chicken_assoc(), parse_dailyvet(), parse_gnuboard(), parse_news_site()

### Community 104 - "fetch_hpai_risk.py"
Cohesion: 0.10
Nodes (15): FetchError, mark_stale(), request(), _retry_after(), snippet(), stale_key(), build(), day() (+7 more)

### Community 105 - "farmGameCall"
Cohesion: 0.39
Nodes (8): farmGameCall(), farmGameErrMsg(), farmGameNickKey(), farmGameUser(), list(), load(), remove(), save()

### Community 106 - "fetch_egg_price.py"
Cohesion: 0.09
Nodes (9): fetch_html(), main(), parse_price_table(), PriceTableParser, fetch_html(), main(), normalize_date(), parse_egg_price_html() (+1 more)

### Community 107 - "drugUseBind"
Cohesion: 0.09
Nodes (28): drugUseAllKinds(), drugUseBind(), drugUseCard(), drugUseForm(), drugUseItems(), drugUseKindBadge(), drugUseKindColor(), drugUseNewDraft() (+20 more)

### Community 108 - "renderSeasonalPanel"
Cohesion: 0.13
Nodes (25): buildSmsDigestText(), currentFinderCases(), currentSeasonalPackages(), currentTreatmentPackages(), fetchSeasonGuides(), finderCasesForCategory(), finderCasesForSpecies(), finderCategoriesFor() (+17 more)

### Community 113 - "renderHpaiKrCard"
Cohesion: 0.21
Nodes (17): flyBind(), flyCensusTxt(), flyLoadLeaflet(), hkCount(), hkFarms(), hkFmt(), hkInPeriod(), hkMonth() (+9 more)

### Community 115 - "renderStandstillStrip"
Cohesion: 0.32
Nodes (8): renderStandstillCard(), renderStandstillStrip(), ssBind(), ssHidden(), ssLeft(), ssLeftText(), ssList(), ssTick()

### Community 116 - "renderBroilerCalc"
Cohesion: 0.14
Nodes (16): bindSmsBox(), brClock(), brDark(), brFmtDate(), brLux(), brSchedule(), brSmsText(), moltSmsText() (+8 more)

### Community 117 - "sgOpenEdit"
Cohesion: 0.29
Nodes (7): sgAutumnSeed(), sgBase(), sgEffective(), sgHusbToText(), sgIssuesToText(), sgOpenEdit(), sgRowsToText()

### Community 118 - "pfBind"
Cohesion: 0.19
Nodes (14): pfApplyLocal(), pfBind(), pfDownload(), pfIngest(), pfLog(), pfMergeRows(), pfMonthly(), pfNormDate() (+6 more)

### Community 119 - "pfSeries"
Cohesion: 0.16
Nodes (20): pfAdminHtml(), pfBanner(), pfClean(), pfEvidence(), pfFeedMonths(), pfHeatmaps(), pfImportHtml(), pfImportItem() (+12 more)

### Community 120 - "isPremiumApproved"
Cohesion: 0.07
Nodes (37): fmtLunar(), isEmbedded(), isPremiumApproved(), kkokoBumpUsage(), kkokoCharacterBlock(), kkokoDailyLimit(), kkokoDisplayName(), kkokoGreeting() (+29 more)

### Community 121 - "callClaude"
Cohesion: 0.32
Nodes (8): analyzeNecropsyPhotos(), Anthropic, callClaude(), extractMagazineText(), generateAiDraft(), necropsyMediaType(), responseJson(), responseText()

### Community 122 - "dilResultHtml"
Cohesion: 0.50
Nodes (5): dilBind(), dilCalc(), dilFmt(), dilResultHtml(), renderDilutionCard()

### Community 124 - "renderWeatherNewsCard"
Cohesion: 0.40
Nodes (5): renderWeatherNewsCard(), wnAgo(), wnCard(), wnLink(), wnThin()

### Community 128 - "withStorageTimeout"
Cohesion: 0.08
Nodes (31): currentBoardCfg(), deleteFeatureRequest(), deleteMemberProfile(), featureRequestPostPath(), featureRequestRepliesPrefix(), fetchAllSmsSubscriptions(), fetchFeatureRequests(), fetchInboxBoardPosts() (+23 more)

### Community 129 - "renderColiEasy"
Cohesion: 0.39
Nodes (8): easyBtn(), easyCard(), easyHero(), easyList(), easyStep(), easyTwo(), renderColiEasy(), renderHzEasy()

### Community 132 - "CLAUDE.md"
Cohesion: 0.40
Nodes (3): Commands, graphify (토큰 절약용 코드 지식 그래프), Workflow preference (owner's standing instruction)

### Community 135 - "sortVaccineSchedule"
Cohesion: 0.40
Nodes (5): ageDays(), resetVaccineForm(), sortVaccineSchedule(), vaccineAgeDays(), vaccineSameAge()

### Community 136 - "renderProductionIndexPanel"
Cohesion: 0.50
Nodes (4): calcProductionIndex(), calcRequiredAdg(), productionIndexGrade(), renderProductionIndexPanel()

### Community 141 - "renderFeatureBoardPanel"
Cohesion: 0.67
Nodes (3): featureBoardAuthorLabel(), featureBoardReplyLabel(), renderFeatureBoardPanel()

### Community 142 - "gmBind"
Cohesion: 0.40
Nodes (5): dsBind(), gmBind(), gmDilBox(), gmDilOut(), gmSave()

## Knowledge Gaps
- **1 isolated node(s):** `RFC-822`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1263 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Architecture: the fetch-script → JSON → dashboard pipeline` connect `Architecture: the fetch-script → JSON → dashboard pipeline` to `ibTag`, `attachEvents`, `index.js`, `fetch_industry_news.py`, `esc`, `send_sms_subscriptions.py`, `attachDiseaseEvents`, `renderConsultTab`, `re`, `coliFigFor`, `renderHusbandryPointsCard`, `fetch_broiler_breeder.py`, `renderHpaiTab`, `renderVaccinePanel`, `json`, `isBoardAdmin`, `renderFeedGrainFlow`, `renderIbTeamPanel`, `renderFeedPotentialPanel`, `renderLightClock`, `pfForecast`, `renderVentTab`, `renderDiseaseResults`, `pfBuildModel`, `requests`, `render`, `tradeItem`, `dispatch.js`, `What this is`, `renderDzStatsPanel`, `vcBind`, `renderVentFinderPanel`, `switchTab`, `gmT`, `fetchQiaSearch`, `drugUseBind`, `renderHpaiKrCard`, `renderStandstillStrip`, `pfSeries`, `isPremiumApproved`, `callClaude`, `dilResultHtml`, `CLAUDE.md`, `sortVaccineSchedule`, `gmBind`?**
  _High betweenness centrality (0.198) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `esc()` (e.g. with `dzFigTiles()` and `renderBizFooterLine()`) actually correct?**
  _`esc()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `RFC-822` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `index.inline.js` be split into smaller, more focused modules?**
  _Cohesion score 0.004513734224201931 - nodes in this community are weakly interconnected._
- **Why does `decode_google_url()` connect `fetch_industry_news.py` to `re`, `Architecture: the fetch-script → JSON → dashboard pipeline`, `json`, `requests`?**
  _High betweenness centrality (0.035) - this node is a cross-community bridge._
- **Are the 190 inferred relationships involving `Architecture: the fetch-script → JSON → dashboard pipeline` (e.g. with `wfDue()` and `analyzeNecropsyPhotos()`) actually correct?**
  _`Architecture: the fetch-script → JSON → dashboard pipeline` has 190 INFERRED edges - model-reasoned connections that need verification._
- **Should `attachEvents` be split into smaller, more focused modules?**
  _Cohesion score 0.037192982456140354 - nodes in this community are weakly interconnected._