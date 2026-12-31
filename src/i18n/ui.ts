import type { CardKind, CardRarity, MapNodeType, RelicRarity } from '../engine/types';
import type { Locale } from './types';

export interface UIMessages {
  docTitle: string;
  common: {
    back: string;
    close: string;
    all: string;
    gold: string;
    armor: string;
    compute: string;
    hp: string;
    deck: string;
    plugins: string;
    route: string;
    settings: string;
    round: string;
    turn: string;
    wip: string;
    playable: string;
    returnToRoute: string;
    returnToBattle: string;
    returnHome: string;
    exclusive: string;
    plugin: string;
    passivePlugin: string;
  };
  kinds: Record<CardKind, string>;
  rarities: Record<CardRarity, string>;
  relicRarities: Record<RelicRarity, string>;
  mapLegend: Record<MapNodeType, string>;
  home: {
    title: string;
    tagline: string;
    navSoloTitle: string;
    navSoloSub: string;
    resumeRun: string;
    navCoopTitle: string;
    navCoopSub: string;
    navKnowledgeTitle: string;
    navKnowledgeSub: string;
    navSettingsTitle: string;
    navSettingsSub: string;
    githubCta: string;
    coopModalTitle: string;
    coopModalBodyBeforeCode: string;
    coopModalBodyMid: string;
    coopModalBodyAfterBold: string;
    coopModalCta: string;
  };
  settings: {
    title: string;
    subtitlePaused: string;
    subtitleHome: string;
    languageSectionTitle: string;
    languageSectionHint: string;
    moreLanguagesNote: string;
    resumeTitle: string;
    resumeSub: string;
    saveExitTitle: string;
    saveExitSub: string;
    abortTitle: string;
    abortSub: string;
    resumeShort: string;
    saveExitShort: string;
    abortShort: string;
    homeSaveActive: string;
    homeSaveNone: string;
    closeTerminal: string;
    closeTerminalSub: string;
    quitGame: string;
    quitGameTitle: string;
    quitGameBlockedHint: string;
    quitGameExitedFullscreenHint: string;
    displaySectionTitle: string;
    displaySectionHint: string;
    fullscreenOn: string;
    fullscreenOff: string;
    fullscreenStandalone: string;
    fullscreenHint: string;
    fullscreenIosHint: string;
    fullscreenErrorHint: string;
    pwaSectionTitle: string;
    pwaInstallBtn: string;
    pwaInstallCompact: string;
    pwaOpenDesktopBtn: string;
    pwaOpenDesktopCompact: string;
    pwaInstalledBtn: string;
    pwaRunningInApp: string;
    pwaInstalledLabel: string;
    pwaOpenDesktopGuide: string;
    pwaOpenDesktopLaunchedHint: string;
    pwaAndroidInstalledGuide: string;
    pwaIosGuide: string;
    pwaAndroidGuide: string;
    pwaDesktopGuide: string;
    pwaInstallDismissed: string;
  };
  select: {
    readyBadge: (wipCount: number) => string;
    rosterHeader: (total: number) => string;
    rosterPlayableLegend: string;
    tooltipPlayable: string;
    tooltipWip: string;
    statusPlayable: string;
    statusWip: string;
    labelPositioning: string;
    labelArchetypes: string;
    labelStats: string;
    labelSymbol: string;
    statsFormat: (hp: number, energy: number) => string;
    startingPluginBadge: string;
    startingDeckHeader: (starterCount: number) => string;
    startRunCta: string;
    wipNoticeTitle: string;
    wipNoticeBody: (wipCount: number) => string;
    switchToDeepSeekCta: string;
  };
  map: {
    title: string;
    seedPrefix: string;
    scrollGuide: (totalFloors: number) => string;
    bossPrefix: (floorStr: string, bossName: string) => string;
    pluginsLabel: string;
    allPlugins: (count: number) => string;
    legendLabel: string;
    inspectDeck: (count: number) => string;
  };
  battle: {
    bossTitle: string;
    eliteTitle: string;
    normalTitle: string;
    overclockBadge: (val: number) => string;
    overclockEnergy: string;
    previewDmg: (val: number) => string;
    dropRelease: (cardName: string) => string;
    dragUpHint: (cardName: string) => string;
    clickEnemyHint: (cardName: string) => string;
    clickArenaHint: (cardName: string) => string;
    mobileHandHint: string;
    drawPile: string;
    discardPile: string;
    archivePile: string;
    endTurn: string;
    resolvingTurn: string;
    drawPileTooltip: string;
    discardPileTooltip: string;
    archivePileTooltip: string;
    fullDeckModalTitle: string;
    drawPileModalTitle: string;
    drawPileModalSub: string;
    discardPileModalTitle: string;
    discardPileModalSub: string;
    archivePileModalTitle: string;
    archivePileModalSub: string;
    // Ally turn/defense chips
    playedLabel: (n: number) => string;
    playedCarriedLabel: (thisTurn: number, carried: number) => string;
    playedTitle: string;
    playedDesc: (n: number) => string;
    playedCarriedDesc: (thisTurn: number, carried: number) => string;
    zeroTurnLabel: (n: number) => string;
    zeroTurnTitle: string;
    zeroTurnCat: string;
    zeroTurnDesc: (n: number) => string;
    openCountLabel: (n: number) => string;
    openCountTitle: string;
    openCountDesc: (n: number) => string;
    prometheusLabel: (n: number) => string;
    prometheusTitle: string;
    prometheusDesc: (n: number) => string;
    singularityChipLabel: string;
    singularityPureDesc: string;
    guardrailLabel: (n: number) => string;
    guardrailTitle: string;
    guardrailDesc: (n: number) => string;
    capLabel: (n: number) => string;
    capTitle: string;
    capDesc: (n: number) => string;
    halveLabel: (n: number) => string;
    halveTitle: string;
    halveDesc: (n: number) => string;
    counterLabel: (n: number) => string;
    counterTitle: string;
    counterDesc: (n: number) => string;
    onesZeroLabel: string;
    onesZeroTitle: string;
    onesZeroDesc: string;
    allZeroLabel: string;
    allZeroTitle: string;
    allZeroDesc: string;
    drawDiscountLabel: (n: number) => string;
    drawDiscountTitle: string;
    drawDiscountDesc: (n: number) => string;
    hotReloadLabel: (n: number) => string;
    hotReloadTitle: string;
    hotReloadDesc: (n: number) => string;
    doubleFreeLabel: (n: number) => string;
    doubleLabel: (n: number) => string;
    doubleTitle: string;
    doublePersistentTitle: string;
    doubleFreeDesc: (n: number) => string;
    doubleDesc: (n: number) => string;
    catThisTurn: string;
    catPersistent: string;
    catDefense: string;
    catStatus: string;
    catPower: string;
    powerActiveDefaultNote: string;
    // Enemy intent categories & descriptions
    intentAttackCat: string;
    intentMultiCat: string;
    intentDefendCat: string;
    intentAttackDefendCat: string;
    intentOverclockCat: string;
    intentThrottleCat: string;
    intentInjectCat: string;
    intentAttackDesc: (dmg: number) => string;
    intentMultiDesc: (times: number, dmg: number) => string;
    intentDefendDesc: (blk: number) => string;
    intentAttackDefendDesc: (dmg: number, blk: number) => string;
    intentOverclockDesc: (oc: number, blk: number) => string;
    intentThrottleDesc: (busy: number, dmg: number) => string;
    intentInjectDesc: (dmg: number, cardName: string, cardDesc: string) => string;
    intentBusyTag: (count: number) => string;
    intentErrorTag: string;
    intentNoteOverclock: (val: number) => string;
    intentNoteHalved: string;
    intentNoteCap: (cap: number) => string;
    intentNoteGuardrail: (hits: number) => string;
    archiveChoiceTitle: string;
    archiveChoiceSub: (handCount: number, maxHandSize?: number) => string;
    archiveChoiceSubBlock: (maxPick: number, blkPerCard: number) => string;
    archiveChoiceSubRice: (upgraded: boolean) => string;
    archiveChoiceSelected: (count: number) => string;
    archiveChoiceSelectedMax: (count: number, maxPick: number) => string;
    archiveChoiceTag: string;
    archiveChoiceClear: string;
    exhaustChoiceTitle: string;
    exhaustChoiceSub: string;
    archiveChoiceSkip: string;
    archiveChoiceConfirm: (count: number) => string;
    handLimitChipLabel: string;
    handLimitTitle: string;
    handLimitCatFull: string;
    handLimitCatExpanded: string;
    handLimitCatReduced: string;
    handLimitDesc: (
      count: number,
      current: number,
      defaultLimit: number,
      minLimit: number
    ) => string;
    handLimitFullNote: string;
    handLimitOverflowNote: string;
    handLimitMinClampNote: (minLimit: number) => string;
    handLimitModBounded: (fixed: number) => string;
    handLimitModInfinite: (base: number) => string;
    handLimitModVirus: (delta: number) => string;
    handLimitModOverflow: (delta: number) => string;
    handLimitModOomLeak: (delta: number) => string;
  };
  card: {
    unplayableTitle: (name: string) => string;
    statusTag: string;
    derivativeTitle: string;
    stickerPermOpen: string;
    stickerPermOpenTitle: string;
    stickerPermOpenDesc: string;
    stickerOpen: string;
    stickerOpenTitle: string;
    stickerOpenDesc: string;
    stickerThinkReady: string;
    stickerThinkReadyTitle: string;
    stickerThinkReadyDesc: string;
    stickerDiscount: (diff: number) => string;
    stickerDiscountTitle: string;
    stickerDiscountDesc: (from: number, to: number) => string;
    stickerSurcharge: (diff: number) => string;
    stickerSurchargeTitle: string;
    stickerSurchargeDesc: (from: number, to: number) => string;
    stickerDouble: string;
    stickerDoubleTitle: string;
    stickerDoubleDesc: string;
    stickerInnate: string;
    stickerInnateTitle: string;
    stickerInnateDesc: string;
    stickerGplFinisher: string;
    stickerGplFinisherTitle: string;
    stickerGplFinisherDesc: string;
    stickerLiveMirror: string;
    stickerLiveMirrorTitle: string;
    stickerLiveMirrorDesc: string;
    stickerTempArchive: string;
    stickerTempArchiveTitle: string;
    stickerTempArchiveDesc: string;
  };
  knowledge: {
    title: string;
    tabCards: string;
    tabPlugins: string;
    tabAffixes: string;
    tabEnemies: string;
    tabKeywords: string;
    enemyRuleBanner: string;
    enemyTierLabels: Record<'all' | 'boss' | 'elite' | 'normal' | 'summon', string>;
    enemyActLabels: Record<'all' | 'act1' | 'act2' | 'act3' | 'special' | 'summon', string>;
    enemySearchPlaceholder: string;
    emptyEnemies: string;
    enemyHpBars: (n: number) => string;
    enemyStartBlock: (n: number) => string;
    enemyTaunt: string;
    enemyTraitsHeading: string;
    enemyIntentsHeading: string;
    enemyPhaseLabels: { p1: string; p2: string; p3: string };
    enemyCloseDetail: string;
    enemySpecialSectionTitle: string;
    enemySummonSectionTitle: string;
    affixRuleBanner: string;
    affixRarityLabels: Record<'mythic' | 'legendary' | 'epic' | 'rare' | 'common', string>;
    neutralFilter: string;
    wipNotice: (count: number) => string;
    upgradePreview: string;
    clearRarity: string;
    displaying: (shown: number, total: number) => string;
    emptyCards: string;
    charMechanicsTitle: (charName: string) => string;
    neutralKeywordsTitle: string;
    coopFilter: string;
    elementDescription: string;
  };
  deckModal: {
    defaultTitle: string;
    emptyPile: string;
  };
  cardSelect: {
    cancel: string;
    clear: string;
    confirm: string;
    counter: (n: number, max: number) => string;
    pageFooterHint: string;
    battleFooterHint: string;
  };
  relicsModal: {
    title: string;
    empty: string;
  };
  reward: {
    title: string;
    goldLoot: (amount: number) => string;
    claimedTag: string;
    clickToClaim: string;
    skipBtn: string;
    rerollBtn: string;
    rerollFreeBtn: string;
    bossRelicWarning: string;
    doneText: string;
    returnDirect: string;
  };
  event: {
    topTitle: string;
    goldDelta: (n: number) => string;
    hpDelta: (n: number) => string;
    maxHpDelta: (n: number) => string;
    randomPlugin: string;
    addRelic: (name: string) => string;
    addCard: (name: string) => string;
    upgradeRandom: string;
    removeBasic: string;
    insufficientGold: string;
    resolvedNotice: string;
    cardPreviewTitle: string;
    cardPreviewSub: string;
    pluginPreviewTitle: string;
    hoverInspectHint: string;
  };
  checkpoint: {
    topTitle: string;
    headerCode: string;
    headerPrompt: string;
    tierSafe: string;
    tierOverclock: string;
    tierMythic: string;
    tradeoffBadge: string;
    penaltyBadge: string;
    hoverInspectHint: string;
    virusPluginPreviewTitle: string;
    mythicCardPreviewTitle: string;
    overclockPluginPreviewTitle: string;
    penaltyCardPreviewTitle: string;
    resolvedNotice: string;
    departBtn: string;
    chargesLeft: (n: number) => string;
  };
  shop: {
    topTitle: string;
    leaveBtn: string;
    cardsShelfTitle: string;
    giftShelfTitle: string;
    giftShelfHint: string;
    clickToBuy: string;
    soldOut: string;
    pluginsShelfTitle: string;
    pluginBadge: string;
    equipped: string;
    priceGold: (n: number) => string;
    purgeTitle: string;
    purgeDesc: string;
    purgeBtnTitle: string;
    purgeUsedSub: string;
    purgeLockedByBox: string;
    purgeLockedByVirus: string;
    purgeDeckSub: (count: number) => string;
    vipFreeBanner: string;
    vipProgress: (bought: number) => string;
    freeTag: string;
    innatePickerTitle: string;
    innatePickerSub: string;
    affixTitle: string;
    affixBtnTitle: string;
    affixUsedSub: string;
    affixModalTitle: (name: string) => string;
    affixModalSub: (desc: string) => string;
    affixEmptyDeck: string;
    purgeUsedBadge: string;
    purgeModalTitle: string;
  };
  treasure: {
    topTitle: string;
    unlockedLabel: string;
    sealedLabel: string;
    sealedHeadline: string;
    sealedDesc: string;
    goldBonus: (n: number) => string;
    openedBanner: string;
    freePluginBadge: string;
    allPluginsOwnedNote: string;
    openBtnTitle: string;
    openBtnSub: string;
    returnBtnSub: string;
  };
  camp: {
    topTitle: string;
    stabilityChip: string;
    upgradableChip: string;
    intro: string;
    restTitle: string;
    restDesc: string;
    restLockedByQuant: string;
    restBadge: (heal: number, hp: number, maxHp: number) => string;
    upgradeTitle: string;
    upgradeDesc: string;
    upgradeBadgeAvailable: (count: number) => string;
    upgradeBadgeNone: string;
    pruneTitle: string;
    pruneDesc: (cost: number) => string;
    pruneBadge: (cost: number) => string;
    pruneLockedBadge: (cost: number) => string;
    pruneLockedByVirus: string;
    pruneModalTitle: (cost: number) => string;
    draftTitle: string;
    draftDesc: string;
    draftBadge: string;
    draftModalTitle: string;
    draftModalSub: string;
    doneHeadline: string;
    doneSub: string;
    upgradeModalTitle: string;
  };
  runEnd: {
    victoryBanner: string;
    defeatBanner: string;
    victoryTitle: string;
    defeatTitle: string;
    victoryBody: (charName: string) => string;
    defeatBody: (charName: string, floorStr: string) => string;
    statRounds: string;
    statCardsPlayed: string;
    statEnemies: string;
    statDamage: string;
    restartBtn: string;
    submitScoreBtn: string;
    viewLeaderboardBtn: string;
    continueEndlessBtn: string;
    scoreLabel: string;
  };
  identity: {
    linkAccount: string;
    linkGithub: string;
    linkGoogle: string;
    githubBadge: string;
    googleBadge: string;
    guestBadge: string;
    chooseProviderHint: string;
    rerollBtn: string;
    historyTitle: string;
    historyEmpty: string;
    logoutBtn: string;
    githubNotConfigured: string;
    googleNotConfigured: string;
    currentTag: string;
    usedTimes: (n: number) => string;
    deleteCodenameTitle: string;
    switchGuestBtn: string;
    accountSectionTitle: string;
  };
  modeSelect: {
    topTitle: string;
    subHeader: string;
    subHeaderEn: string;
    stdTitle: string;
    stdDesc: string;
    stdCta: string;
    stdTag: string;
    stdCleared: string;
    stdUnlocked: string;
    dailyTitle: string;
    dailyDesc: string;
    dailyResetPrefix: string;
    dailyLoadoutLabel: string;
    dailyCharLabel: string;
    dailyRelicLabel: string;
    dailyDeckLabel: string;
    dailyDeckValue: (n: number) => string;
    dailyParticipants: string;
    dailyClearRate: string;
    dailyMyBest: string;
    dailyStartCta: string;
    dailyBoardCta: string;
    endlessTitle: string;
    endlessDesc: string;
    endlessBestLabel: string;
    endlessBestScore: string;
    endlessStartCta: string;
    endlessBoardCta: string;
    protocolFooter: string;
    inspectDailyDeckTitle: string;
  };
  leaderboard: {
    topTitle: string;
    tabToday: (md: string) => string;
    tabYesterday: string;
    tabHistory: string;
    tabEndless: string;
    recordsSuffix: (total: number, clears: number, rate: number) => string;
    endlessSummary: (total: number) => string;
    colRank: string;
    colPlayer: string;
    colStatus: string;
    colTurnsTime: string;
    colScore: string;
    statusClear: string;
    statusFailed: (act: number, floor: number) => string;
    meTag: string;
    emptyState: string;
    submitHeader: string;
    submitScoreLabel: string;
    newBestTag: string;
    guestSectionTitle: string;
    guestZeroRiskBadge: string;
    guestHistoryHint: string;
    submitGuestCta: string;
    orDivider: string;
    githubSectionTitle: string;
    linkGithubSubmitCta: string;
    linkGoogleSubmitCta: string;
    submitGithubCta: (login: string) => string;
    submitAccountCta: (displayName: string) => string;
    githubPerks: [string, string, string];
    submittedImproved: (rank: number, attempts: number) => string;
    submittedKeptBest: (rank: number, attempts: number) => string;
    submittedError: (err: string) => string;
    attemptsLabel: (n: number) => string;
    deckHeader: (total: number, upgraded: number) => string;
    elitesLabel: (n: number) => string;
    hpLeftLabel: (hp: number, maxHp: number) => string;
    closeHistory: string;
  };
  coop: {
    lobbyTitle: string;
    joinTitle: string;
    joinSub: string;
    joinBtn: string;
    joinInvalid: string;
    joinNotFound: string;
    createTitle: string;
    visibilityPublic: string;
    visibilityPrivate: string;
    createBtn: string;
    publicRoomsTitle: string;
    refreshBtn: string;
    emptyRooms: string;
    enterRoomBtn: string;
    roomCodeLabel: string;
    copyInvite: string;
    copied: string;
    exitRoom: string;
    allowSameChar: string;
    squadLabel: (cur: number, max: number) => string;
    readyBtn: string;
    unreadyBtn: string;
    hostStartBtn: (ready: number, total: number) => string;
    waitingHost: string;
    statusSelecting: string;
    statusReady: string;
    statusEmpty: string;
    queueHeader: (n: number) => string;
    triggeringTag: string;
    assistBtn: string;
    rebootBtn: string;
    endTurnDone: (done: number, total: number) => string;
    endTurnBtn: string;
    cancelWaitBtn: string;
    endedBadge: string;
    actingBadge: string;
    mapVoteHint: string;
    hostDepartBtn: string;
    waitingTeammatesNode: (done: number, total: number) => string;
    finishNodeBtn: string;
    returnToRoomBtn: string;
    statusStaging: string;
    statusWaiting: string;
    targetAll: string;
    quickPingTitle: string;
  };
  career: {
    sectionTitle: string;
    sectionHintSynced: string;
    sectionHintLocal: string;
    statClears: string;
    statRuns: string;
    statEnemies: string;
    statGold: string;
    statCards: string;
    statDamage: string;
    uploadSaveBtn: string;
    uploadingBtn: string;
    uploadSuccess: string;
    uploadFailed: string;
    loadSaveBtn: string;
    loadingBtn: string;
    cloudSaveReady: (act: number, floor: number, deckCount: number) => string;
    syncHintGuest: string;
    savingExit: string;
  };
  legal: {
    sectionTitle: string;
    modalTitle: string;
    modalSubtitle: string;
    tabTerms: string;
    tabPrivacy: string;
    tabCopyright: string;
    cookieTitle: string;
    cookieBody: string;
    cookiePolicyLink: string;
    cookieEssentialBtn: string;
    cookieAcceptBtn: string;
    termsSections: Array<{ heading: string; body: string }>;
    privacySections: Array<{ heading: string; body: string }>;
    copyrightSections: Array<{ heading: string; body: string }>;
  };
}

export const UI_PACKS: Record<Locale, UIMessages> = {
  'zh-CN': {
    docTitle: '无限盲测 · EVAL ∞',
    common: {
      back: '返回',
      close: '关闭',
      all: '全部',
      gold: '金币',
      armor: '护甲',
      compute: '算力',
      hp: '生命',
      deck: '牌库',
      plugins: '插件',
      route: '路线',
      settings: '系统设置',
      round: 'ROUND',
      turn: 'TURN',
      wip: '施工中',
      playable: '可出战',
      returnToRoute: '返回盲测路线',
      returnToBattle: '返回战斗',
      returnHome: '返回封面',
      exclusive: '专属',
      plugin: '插件',
      passivePlugin: '被动插件',
    },
    kinds: {
      attack: '攻击',
      skill: '技能',
      power: '能力',
      status: '干扰',
      gift: '礼品',
    },
    rarities: {
      basic: '基础',
      common: '普通',
      rare: '稀有',
      epic: '史诗',
      legendary: '传说',
      mythic: '神话',
      special: '特殊',
      status: '干扰',
    },
    relicRarities: {
      starter: '初始',
      common: '普通',
      rare: '稀有',
      shop: '集市',
      boss: '过载',
      event: '事件',
      virus: '病毒',
    },
    mapLegend: {
      checkpoint: '检查点',
      battle: '评测',
      elite: '红队',
      event: '事件',
      shop: '集市',
      camp: '微调',
      treasure: '补给',
      boss: '终考',
    },
    home: {
      title: '无限盲测',
      tagline: '突破 15 轮随机压力基准 · 拒绝被标记为 DEPRECATED',
      navSoloTitle: '进入盲测',
      navSoloSub: 'SOLO EVAL',
      resumeRun: '继续当期盲测',
      navCoopTitle: '联合盲测',
      navCoopSub: 'MULTI-AGENT',
      navKnowledgeTitle: '知识库',
      navKnowledgeSub: 'COMPENDIUM',
      navSettingsTitle: '系统设置',
      navSettingsSub: 'SETTINGS',
      githubCta: '去GitHub提issue和PR',
      coopModalTitle: '多智能体联合盲测 · 架构已就绪',
      coopModalBodyBeforeCode: '核心战斗引擎采用纯 TypeScript 确定性状态机编写，并以 ',
      coopModalBodyMid: ' 数组建模。后续接入 ',
      coopModalBodyAfterBold:
        '（1 房间 = 1 DO 实例 + WebSocket），即可零重写开启 2–4 位模型娘同步联机共斗高难盲测基准。',
      coopModalCta: '先体验单人盲测',
    },
    settings: {
      title: '系统设置',
      subtitlePaused: 'EVAL ∞ // CONTROL PAUSED',
      subtitleHome: 'EVAL ∞ // SYSTEM CONFIG',
      languageSectionTitle: '界面与文本语言',
      languageSectionHint: 'LANGUAGE // I18N',
      moreLanguagesNote: '架构已预留多语言扩展接口，后续将持续补充更多语种。',
      resumeTitle: '继续当期盲测',
      resumeSub: 'RESUME BENCHMARK',
      saveExitTitle: '暂存并返回封面',
      saveExitSub: 'AUTO-SAVED // SAFE EXIT',
      abortTitle: '放弃当期盲测并重选模型',
      abortSub: 'ABORT RUN // CLEAR CURRENT SEED',
      resumeShort: '继续盲测',
      saveExitShort: '暂存回封面',
      abortShort: '放弃盲测',
      homeSaveActive: '检测到本地自动存档，可从封面点击「继续当期盲测」随时恢复。',
      homeSaveNone: '当前暂无进行中的盲测存档。',
      closeTerminal: '保存并返回',
      closeTerminalSub: 'APPLY & CLOSE',
      quitGame: '退出游戏',
      quitGameTitle: '退出游戏并关闭当前窗口',
      quitGameBlockedHint:
        '当前浏览器限制网页自动关闭标签页，请手动关闭此标签页或窗口即可退出游戏。',
      quitGameExitedFullscreenHint:
        '已退出全屏模式。当前浏览器限制网页自动关闭标签页，请手动关闭此标签页或窗口即可退出游戏。',
      displaySectionTitle: '全屏与桌面安装',
      displaySectionHint: 'FULLSCREEN // PWA',
      fullscreenOn: '退出全屏模式',
      fullscreenOff: '开启全屏模式',
      fullscreenStandalone: '独立全屏运行中',
      fullscreenHint: '隐藏浏览器标签栏与地址栏，让游戏铺满整个屏幕。',
      fullscreenIosHint:
        'iPhone 浏览器不支持按钮直接全屏：请按下方引导「添加到主屏幕」，之后从桌面图标打开即为全屏。',
      fullscreenErrorHint:
        '浏览器拒绝了全屏请求，请再点击一次重试，或使用「添加到主屏幕」安装后游玩。',
      pwaSectionTitle: '安装到桌面（PWA 免标签页）',
      pwaInstallBtn: '安装到桌面 / 主屏幕',
      pwaInstallCompact: '安装到主屏幕',
      pwaOpenDesktopBtn: '打开桌面应用',
      pwaOpenDesktopCompact: '打开应用',
      pwaInstalledBtn: '已安装到主屏幕',
      pwaRunningInApp: '已在应用中运行',
      pwaInstalledLabel: '已以独立全屏窗口运行：无浏览器地址栏与标签页。',
      pwaOpenDesktopGuide:
        '已检测到本机已安装应用：点击上方按钮即可直接拉起本地桌面窗口（首次需在浏览器弹窗中确认）。',
      pwaOpenDesktopLaunchedHint:
        '已尝试拉起本地应用。若未自动切换，请在浏览器确认弹窗中点「打开」，或点击地址栏右侧的「在应用中打开」图标。',
      pwaAndroidInstalledGuide:
        '已检测到本机已安装应用：请从手机桌面图标，或浏览器菜单「在应用中打开」启动全屏体验。',
      pwaIosGuide:
        '安装后默认全屏：点击 Safari 底部「分享」图标 →「添加到主屏幕」。之后点桌面图标打开，即无地址栏与标签页。',
      pwaAndroidGuide:
        '安装后从桌面图标直接全屏打开（无地址栏与标签页）。可点上方按钮一键安装，或用浏览器菜单「安装应用 / 添加到主屏幕」。',
      pwaDesktopGuide:
        '安装后可作为独立桌面应用运行：点击浏览器地址栏右侧安装图标，或浏览器菜单中的「安装应用」。',
      pwaInstallDismissed: '已取消安装，随时可以再次尝试。',
    },
    select: {
      readyBadge: (wipCount) => `1 READY · ${wipCount} 施工中`,
      rosterHeader: (total) => `ROSTER // ${total}`,
      rosterPlayableLegend: '● 可出战',
      tooltipPlayable: '（可游玩）',
      tooltipWip: '（施工中）',
      statusPlayable: '可出战 // PLAYABLE',
      statusWip: '施工中 // WIP',
      labelPositioning: '定位',
      labelArchetypes: '派系',
      labelStats: '参数',
      labelSymbol: '象征',
      statsFormat: (hp, energy) => `HP ${hp} · 算力 ${energy} / 回合`,
      startingPluginBadge: '初始插件',
      startingDeckHeader: (starterCount) =>
        `// 初始卡组 · ${starterCount} 张（含 75 张专属 + 12 张中立 + 11 张衍生/状态）`,
      startRunCta: '以此模型进入盲测',
      wipNoticeTitle: '该 AI 娘专属卡池与核心机制正在施工中',
      wipNoticeBody: (wipCount) =>
        `当前版本正全力将 DeepSeek 娘打磨至单角色完整深度（75 张专属牌 + 12 张中立牌），其余 ${wipCount} 位模型娘将逐一独立打磨实装。`,
      switchToDeepSeekCta: '切换至 DeepSeek 娘参测',
    },
    map: {
      title: '盲测路线',
      seedPrefix: '// BENCHMARK SUITE · SEED #',
      scrollGuide: (totalFloors) =>
        `起点 00 模型检查点 → 全 ${totalFloors} 轮随机盲测基准流 · 上下滚动预览路线`,
      bossPrefix: (floorStr, bossName) => `${floorStr} 终考 · ${bossName}`,
      pluginsLabel: '插件',
      allPlugins: (count) => `全部 (${count}) ›`,
      legendLabel: '图例',
      inspectDeck: (count) => `检视牌库 (${count})`,
    },
    battle: {
      bossTitle: '终极考核',
      eliteTitle: '红队压测',
      normalTitle: '基准测试',
      overclockBadge: (val) => `过载+${val}`,
      overclockEnergy: '超频',
      previewDmg: (val) => `预计 -${val}`,
      dropRelease: (name) => `松手施放「${name}」`,
      dragUpHint: (name) => `向上拖出手牌区施放「${name}」`,
      clickEnemyHint: (name) => `请点击目标敌人施放「${name}」 · 右键取消`,
      clickArenaHint: (name) => `点击战场上半区确认施放「${name}」 · 右键取消`,
      mobileHandHint: '按住卡牌放大 · 拖出手牌区施放',
      drawPile: '抽牌堆',
      discardPile: '弃牌堆',
      archivePile: '归档区',
      endTurn: '结束回合',
      resolvingTurn: '结算中',
      drawPileTooltip: '点击检视抽牌堆',
      discardPileTooltip: '点击检视弃牌堆',
      archivePileTooltip: '点击检视归档区',
      fullDeckModalTitle: '完整构筑牌库',
      drawPileModalTitle: '抽牌堆',
      drawPileModalSub: '为保证随机性，按编号排序展示，不代表下一张抽取顺序',
      discardPileModalTitle: '弃牌堆',
      discardPileModalSub: '抽牌堆耗尽时，弃牌堆将自动重新洗入抽牌堆',
      archivePileModalTitle: '归档堆',
      archivePileModalSub: '本场战斗中已归档或生效的能力牌，下场战斗自动复原',
      playedLabel: (n) => `本回合出牌 ${n}`,
      playedCarriedLabel: (thisTurn, carried) => `深思计数 ${thisTurn + carried} (续+${carried})`,
      playedTitle: '深思出牌计数',
      playedDesc: (n) => `本回合已打出 ${n} 张牌。用于判定手牌中「深思(X)」额外效果是否就绪。`,
      playedCarriedDesc: (thisTurn, carried) =>
        `本回合已打出 ${thisTurn} 张 + 上回合延续 ${carried} 张 = 当前有效深思计数 ${thisTurn + carried}（上回合延续的 ${carried} 张将在本回合末清空）。`,
      zeroTurnLabel: (n) => `0费 ${n}`,
      zeroTurnTitle: '本回合 0 费出牌数',
      zeroTurnCat: '0费联动',
      zeroTurnDesc: (n) => `本回合已累计打出 ${n} 张 0 费牌（含经开源/减费后变为 0 费的牌）。`,
      openCountLabel: (n) => `开源 ${n}`,
      openCountTitle: '本场开源累计',
      openCountDesc: (n) =>
        `本场战斗已标记 ${n} 次开源态。打出已开源的牌时，随机令另 1 张手牌本回合费用 -1。`,
      prometheusLabel: (n) => `开源奇点 ${n}/开源`,
      prometheusTitle: '开源奇点',
      prometheusDesc: (n) => `本回合每打出一张已开源的牌，对随机敌人造成 ${n} 点伤害。`,
      singularityChipLabel: '开源奇点 · 全手牌减费',
      singularityPureDesc: '本回合打出的开源牌不再消耗开源态，且改为令全部手牌本回合费用 -1。',
      guardrailLabel: (n) => `护栏 ×${n}`,
      guardrailTitle: '护栏',
      guardrailDesc: (n) => `每层护栏可抵消一次受到的伤害（当前剩余 ${n} 层）。`,
      capLabel: (n) => `限伤 ≤${n}`,
      capTitle: '单次承伤上限',
      capDesc: (n) => `本回合你每次受到的敌人伤害最高不超过 ${n} 点。`,
      halveLabel: (n) => `减半 ${n}T`,
      halveTitle: '攻击伤害减半',
      halveDesc: (n) => `接下来 ${n} 回合内，你受到的所有敌人攻击伤害减半。`,
      counterLabel: (n) => `反击 ${n}`,
      counterTitle: '反击',
      counterDesc: (n) => `直到下个回合开始，每次受到伤害，对不为自身的伤害来源造成 ${n} 点伤害。`,
      onesZeroLabel: '1费全0',
      onesZeroTitle: '本地一键部署',
      onesZeroDesc: '本回合内你所有基础 1 费牌的费用均临时变为 0。',
      allZeroLabel: '全牌 0 费',
      allZeroTitle: '无限额度内部码',
      allZeroDesc: '本回合内你打出的所有牌费用临时变为 0！',
      drawDiscountLabel: (n) => `抽牌-${n}费`,
      drawDiscountTitle: '丐版省流模式',
      drawDiscountDesc: (n) => `本回合后续每抽到 1 张牌，其本回合费用临时 -${n}。`,
      hotReloadLabel: () => '疯狂续写',
      hotReloadTitle: '疯狂续写模式',
      hotReloadDesc: (n) => `本回合此后每打出 1 张牌，自动抽 ${n} 张牌。`,
      doubleFreeLabel: (n) => `0费双发 ×${n}`,
      doubleLabel: (n) => `双发 ×${n}`,
      doubleTitle: '左右互搏',
      doublePersistentTitle: '下张双发',
      doubleFreeDesc: (n) =>
        `接下来 ${n} 张打出的非干扰牌触发两次，且下 1 张牌费用变为 0。`,
      doubleDesc: (n) => `接下来 ${n} 张打出的非干扰牌各触发两次。`,
      catThisTurn: '本回合',
      catPersistent: '跨回合',
      catDefense: '防御',
      catStatus: '状态',
      catPower: '能力',
      powerActiveDefaultNote: '本场战斗持续生效',
      intentAttackCat: '攻击意图',
      intentMultiCat: '多段连击',
      intentDefendCat: '防御意图',
      intentAttackDefendCat: '攻防意图',
      intentOverclockCat: '强化过载',
      intentThrottleCat: '繁忙干扰',
      intentInjectCat: '状态注入',
      intentAttackDesc: (dmg) => `下回合敌方行动时，将对你造成 ${dmg} 点伤害。`,
      intentMultiDesc: (times, dmg) =>
        `下回合敌方将连续发动 ${times} 段攻击，每段造成 ${dmg} 点伤害（共 ${dmg * times} 点）。`,
      intentDefendDesc: (blk) => `下回合敌方将构筑 ${blk} 点护甲，抵挡接下来的伤害。`,
      intentAttackDefendDesc: (dmg, blk) =>
        `下回合敌方将对你造成 ${dmg} 点伤害，同时为自身构筑 ${blk} 点护甲。`,
      intentOverclockDesc: (oc, blk) =>
        `下回合敌方将在本场战斗中获得 +${oc} 点攻击过载（后续所有攻击每段 +${oc} 伤）${
          blk > 0 ? `，并构筑 ${blk} 点护甲` : ''
        }。`,
      intentThrottleDesc: (busy, dmg) =>
        `下回合敌方将向你的抽牌堆顶塞入 ${busy} 张 0 费归档「服务器繁忙」${
          dmg > 0 ? `，并对你造成 ${dmg} 点伤害` : ''
        }。`,
      intentInjectDesc: (dmg, cardName, cardDesc) =>
        `下回合敌方将对你造成 ${dmg} 点伤害，并向你的弃牌堆塞入 1 张「${cardName}」（${cardDesc}）。`,
      intentBusyTag: (count) => `繁忙×${count}`,
      intentErrorTag: '干扰',
      intentNoteOverclock: (val) => `含敌方过载 +${val}`,
      intentNoteHalved: '已计入伤害减半',
      intentNoteCap: (cap) => `单次承伤上限 ≤${cap}`,
      intentNoteGuardrail: (hits) => `你当前有 ${hits} 层护栏可抵消`,
      archiveChoiceTitle: '选择要归档的手牌',
      archiveChoiceSub: (handCount, maxHandSize) =>
        maxHandSize !== undefined
          ? `当前手牌 ${handCount} / ${maxHandSize} 张 · 点击任意张卡牌标记归档，也可直接跳过`
          : `当前手牌共 ${handCount} 张 · 点击任意张卡牌标记归档，也可直接跳过`,
      archiveChoiceSubBlock: (maxPick, blkPerCard) =>
        `至多选择 ${maxPick} 张手牌归档 · 每归档 1 张获得 ${blkPerCard} 点护甲`,
      archiveChoiceSubRice: (upgraded) =>
        `选择任意张手牌归档 · 每归档 1 张获得 1 张${upgraded ? '精炼白饭牌+' : '白饭牌'}并开源 1 张手牌`,
      archiveChoiceSelected: (count) => `已选 ${count} 张`,
      archiveChoiceSelectedMax: (count, maxPick) => `已选 ${count} / ${maxPick} 张`,
      archiveChoiceTag: '将归档',
      archiveChoiceClear: '清空选择',
      exhaustChoiceTitle: '从归档区回收 1 张牌',
      exhaustChoiceSub: '反向缓存回放 · 选择最多 1 张牌洗回抽牌堆，也可直接跳过',
      archiveChoiceSkip: '跳过不归档',
      archiveChoiceConfirm: (count) => (count > 0 ? `确认归档 (${count})` : '完成'),
      handLimitChipLabel: '手牌',
      handLimitTitle: '手牌上限',
      handLimitCatFull: '已满',
      handLimitCatExpanded: '扩容',
      handLimitCatReduced: '受限',
      handLimitDesc: (count, current, defaultLimit, minLimit) =>
        `当前手牌 ${count} / ${current} 张（默认上限 ${defaultLimit}，最低 ${minLimit}）。达到上限后无法继续抽牌或向手牌置入新牌。`,
      handLimitFullNote: '当前手牌已满：继续抽牌或衍生新牌将无法进入手牌。',
      handLimitOverflowNote: '当前手牌已满：触发【溢出反噬矩阵】，每多抽 1 张将丢弃它并对全体敌人造成 6 点伤害！',
      handLimitMinClampNote: (minLimit) => `受下限保护，最终手牌上限不会低于 ${minLimit} 张`,
      handLimitModBounded: (fixed) => `受限解码窗口：手牌上限固定为 ${fixed}`,
      handLimitModInfinite: (base) => `百万上下文 / 流式缓存：基础上限升至 ${base}`,
      handLimitModVirus: (delta) => `病毒「内存溢出」：${delta}`,
      handLimitModOverflow: (delta) => `溢出反噬矩阵：${delta}`,
      handLimitModOomLeak: (delta) => `敌方「显存泄漏」：${delta}`,
    },
    card: {
      unplayableTitle: (name) => `${name}（无法打出）`,
      statusTag: '状态',
      derivativeTitle: '关联卡牌',
      stickerPermOpen: '始终开源 ∞',
      stickerPermOpenTitle: '始终开源',
      stickerPermOpenDesc:
        '本牌在本场战斗中始终保持开源态：每次打出随机令另 1 张手牌本回合费用 -1，使用后不会消失。',
      stickerOpen: '已开源',
      stickerOpenTitle: '已开源',
      stickerOpenDesc:
        '本牌处于开源态：打出时随机令另 1 张手牌本回合费用 -1，使用一次后开源态消失。',
      stickerThinkReady: '深思就绪',
      stickerThinkReadyTitle: '深思就绪',
      stickerThinkReadyDesc: '本回合出牌数已满足条件，此刻打出将触发「深思」额外效果。',
      stickerDiscount: (diff) => `-${diff} 费`,
      stickerDiscountTitle: '已减费',
      stickerDiscountDesc: (from, to) =>
        `本牌本回合费用已由 ${from} 降至 ${to}，回合结束后恢复原费用。`,
      stickerSurcharge: (diff) => `+${diff} 费`,
      stickerSurchargeTitle: '已加费',
      stickerSurchargeDesc: (from, to) =>
        `本牌本回合费用已由 ${from} 提高至 ${to}，回合结束后恢复原费用。`,
      stickerDouble: '×2',
      stickerDoubleTitle: '双倍效果',
      stickerDoubleDesc: '本牌永久附带双倍效果：打出时将触发两次全部效果。',
      stickerInnate: '系统',
      stickerInnateTitle: '系统（固有）',
      stickerInnateDesc: '本牌已永久赋予「系统」特性：每场战斗必定出现在起手手牌中。',
      stickerGplFinisher: '0费·终结',
      stickerGplFinisherTitle: '0 费终结牌',
      stickerGplFinisherDesc: 'Copyleft 协议赋予：本回合算力消耗为 0，但打出后本回合无法再打出任何牌。',
      stickerLiveMirror: '镜像',
      stickerLiveMirrorTitle: '流式实时镜像',
      stickerLiveMirrorDesc: '实时复制你打出的上一张牌；回合结束时自动归档。',
      stickerTempArchive: '临时',
      stickerTempArchiveTitle: '临时归档',
      stickerTempArchiveDesc: '临时复制品：使用后或按规则进入归档区，不会加入本局永久牌库。',
    },
    knowledge: {
      title: '知识库',
      tabCards: '提示词图鉴',
      tabPlugins: '插件',
      tabAffixes: '词条',
      tabEnemies: '敌方档案',
      tabKeywords: '快捷指令',
      enemyRuleBanner: '高塔全敌方单位图鉴 · 收录 44 名主线/特殊敌人与 9 名召唤分片，点击任意档案可检视完整立绘、机制与行动循环',
      enemyTierLabels: {
        all: '全部层级',
        boss: '终极首领',
        elite: '红队精英',
        normal: '常规评测',
        summon: '召唤分片',
      },
      enemyActLabels: {
        all: '全章节',
        act1: '第一章',
        act2: '第二章',
        act3: '第三章',
        special: '特殊遭遇',
        summon: '召唤/合体',
      },
      enemySearchPlaceholder: '搜索敌人名称、副标题或机制…',
      emptyEnemies: '当前筛选条件下没有匹配的敌方单位',
      enemyHpBars: (n) => `${n} 血条`,
      enemyStartBlock: (n) => `开局 +${n} 甲`,
      enemyTaunt: '嘲讽前排',
      enemyTraitsHeading: '核心机制 // TRAITS',
      enemyIntentsHeading: '行动循环 // INTENT CYCLE',
      enemyPhaseLabels: { p1: '一阶段', p2: '二阶段', p3: '三阶段' },
      enemyCloseDetail: '关闭档案',
      enemySpecialSectionTitle: '特殊遭遇',
      enemySummonSectionTitle: '召唤与合体单位',
      affixRuleBanner: '通用永久增益贴纸 · 每张牌默认最多挂载 2 个不同词条（神话「极限超频」可解除上限）',
      affixRarityLabels: {
        mythic: '神话词条',
        legendary: '传说词条',
        epic: '史诗词条',
        rare: '稀有词条',
        common: '普通词条',
      },
      neutralFilter: '通用中立',
      wipNotice: (count) => `其余 ${count} 位模型娘施工中`,
      upgradePreview: '精炼预览 +',
      clearRarity: '清除稀有度筛选 ×',
      displaying: (shown, total) => `DISPLAYING ${shown} / ${total}`,
      emptyCards: '当前筛选条件下没有匹配的提示词卡牌',
      charMechanicsTitle: (charName) => `${charName} · 专属核心机制`,
      neutralKeywordsTitle: '通用快捷指令',
      coopFilter: '联机限定',
      elementDescription:
        '4 种元素（敌我通用）：过热、冰冻、触电、病毒。X 为剩余次数，不随回合减少；同种叠加，不同种相遇反应并消耗双方。\n' +
        '基础效果（下X次）：过热受到的伤害+50%；冰冻造成的伤害-50%；触电获得的护甲-50%；病毒造成的任意效果50%概率丢失。\n' +
        '双元素反应：过热+冰冻=炸管融化（清甲+16穿透）；触电+冰冻=死机短路（敌方暴露+4，我方+1算力）；过热+触电=机箱起火（12穿透+眩晕，波及8穿透）；病毒+任意=病毒扩散（向其余敌人扩散另一元素(2)，否则10穿透）。\n' +
        '玩家触发反应时：短路改下回合算力-1；起火改12穿透并弃1牌、塞入1张噪音；扩散改10穿透并塞入1张胶水披萨。\n' +
        '三种或四种元素同时相遇时，按反应先后顺序依次两两结算。',
    },
    deckModal: {
      defaultTitle: '当前提示词牌库',
      emptyPile: '当前牌堆为空',
    },
    cardSelect: {
      cancel: '取消',
      clear: '清空',
      confirm: '确认选择',
      counter: (n, max) => (max > 1 ? `已选 ${n} / 最多 ${max}` : `已选 ${n} / ${max}`),
      pageFooterHint: '确认后才会修改牌组并返回原界面 · 取消可返回重新选择其他方案',
      battleFooterHint: '取消则不触发本次归档直接返回战斗 · 确认后按所选手牌结算',
    },
    relicsModal: {
      title: '已拾取插件',
      empty: '暂未拾取插件',
    },
    reward: {
      title: '选取一张提示词',
      goldLoot: (amount) => `战利品金币 +${amount}`,
      claimedTag: '（已收取）',
      clickToClaim: ' · 点击拾取',
      skipBtn: '跳过 (+25 金币)',
      rerollBtn: '重新采样 (20 金币)',
      rerollFreeBtn: '重新采样 (免费)',
      bossRelicWarning: '过载 · 自愿拾取',
      doneText: '本轮评测奖励已收录妥当，准备进入下一轮考核。',
      returnDirect: '直接返回盲测路线 →',
    },
    event: {
      topTitle: '随机事件',
      goldDelta: (n) => `${n > 0 ? '+' : ''}${n} 金币`,
      hpDelta: (n) => `${n > 0 ? '+' : ''}${n} 生命`,
      maxHpDelta: (n) => `生命上限 ${n > 0 ? '+' : ''}${n}`,
      randomPlugin: '获得随机插件',
      addRelic: (name) => `插件「${name}」`,
      addCard: (name) => `加入「${name}」`,
      upgradeRandom: '随机精炼 1 牌',
      removeBasic: '移除 1 张基础牌',
      insufficientGold: '金币不足，无法选择此项',
      resolvedNotice: '事件结算完毕，结果已写入本次盲测记录',
      cardPreviewTitle: '关联卡牌预览',
      cardPreviewSub: 'CARD PREVIEW',
      pluginPreviewTitle: '事件专属插件',
      hoverInspectHint: '悬停选项可查看卡牌详情、专属插件与快捷指令说明',
    },
    checkpoint: {
      topTitle: '模型检查点',
      headerCode: 'ANCIENT PIONEER',
      headerPrompt: '三选一初始方案 // SELECT 1 PROTOCOL',
      tierSafe: '稳健启动',
      tierOverclock: '过载变局',
      tierMythic: '神话降临',
      tradeoffBadge: '代价',
      penaltyBadge: '负面代价',
      hoverInspectHint: '悬停选项可预览神话超模卡、过载插件、病毒插件、关联卡牌与快捷指令详情',
      virusPluginPreviewTitle: '感染病毒插件',
      mythicCardPreviewTitle: '神话超模卡预览',
      overclockPluginPreviewTitle: '插件详情预览',
      penaltyCardPreviewTitle: '混入牌库的负面牌',
      resolvedNotice: '检查点方案已装配完毕，可即刻踏入盲测路线',
      departBtn: '踏入盲测路线',
      chargesLeft: (n) => `剩余 ${n} 次`,
    },
    shop: {
      topTitle: '开源集市',
      leaveBtn: '离开集市',
      cardsShelfTitle: '提示词展架',
      giftShelfTitle: '礼品卡专区',
      giftShelfHint: '一次性消耗 · 打出后从本局牌库移除',
      clickToBuy: '点击卡牌直接采购',
      soldOut: '已售罄',
      pluginsShelfTitle: '插件模块',
      pluginBadge: '插件',
      equipped: '已装配',
      priceGold: (n) => `${n} 金币`,
      purgeTitle: '权重清理站',
      purgeDesc: '永久移除牌库中 1 张冗余提示词，显著提升核心体系抽牌效率与运转节奏。',
      purgeBtnTitle: '移除 1 张提示词',
      purgeUsedSub: '本次集市已清理',
      purgeLockedByBox: '黑箱白嫖代理池已锁定清理',
      purgeLockedByVirus: '公理残缺已禁用清理',
      purgeDeckSub: (count) => `当前牌库 ${count} 张`,
      vipFreeBanner: '企业会员：本件商品免费！',
      vipProgress: (bought) => `企业会员进度 ${bought}/3`,
      freeTag: '免费',
      innatePickerTitle: 'System Prompt 置顶夹',
      innatePickerSub: '选择 1 张卡牌永久赋予「系统」（每场战斗必定出现在起手手牌）',
      affixTitle: '词条贴纸机',
      affixBtnTitle: '贴附词条',
      affixUsedSub: '本次集市已贴附',
      affixModalTitle: (name) => `选择 1 张卡牌贴附「${name}」`,
      affixModalSub: (desc) => `永久词条 · ${desc}`,
      affixEmptyDeck: '当前没有可贴附该词条的卡牌',
      purgeUsedBadge: '已用',
      purgeModalTitle: '选择要永久移除的提示词牌',
    },
    treasure: {
      topTitle: '中场补给舱',
      unlockedLabel: '补给已解封',
      sealedLabel: '加密补给清单',
      sealedHeadline: '1 件随机免费插件 + 评测金币补给',
      sealedDesc: '点击上方补给箱或下方按钮，即刻解除密封并自动装配至当前盲测进程。',
      goldBonus: (n) => `+${n} 金币`,
      openedBanner: '补给舱已开启！已收录至你的装备栏',
      freePluginBadge: '免费插件',
      allPluginsOwnedNote: '全部插件已集齐！额外获赠精锐提示词牌：',
      openBtnTitle: '开启补给舱',
      openBtnSub: 'OPEN SUPPLY CACHE',
      returnBtnSub: 'RETURN TO ROUTE',
    },
    camp: {
      topTitle: '权重微调站',
      stabilityChip: '权重稳定度',
      upgradableChip: '可精炼提示词',
      intro: '盲测流进入中场校准窗口。四项校准方案任选其一：全参微调回血、提示词微调升级、剪枝删牌扣血，或 LORA 微调选牌。',
      restTitle: '全量微调',
      restDesc: '开放全量参数重新校准与热修复，大幅恢复当前损耗的生命值。',
      restLockedByQuant: '已锁定',
      restBadge: (heal) => `+${heal} 生命`,
      upgradeTitle: '提示词微调',
      upgradeDesc: '通过监督精调（SFT）优化单张提示词的数值、费用或深思触发门槛。',
      upgradeBadgeAvailable: (count) => `${count} 张可升级`,
      upgradeBadgeNone: '无可升级',
      pruneTitle: '剪枝',
      pruneDesc: (cost) => `移除牌库中 1 张冗余卡牌优化牌序，代价是失去 ${cost} 点生命。`,
      pruneBadge: (cost) => `-${cost} 生命删牌`,
      pruneLockedBadge: () => `生命不足`,
      pruneLockedByVirus: '公理残缺禁剪枝',
      pruneModalTitle: (cost) => `剪枝：移除 1 张牌（失去 ${cost} 生命）`,
      draftTitle: 'LORA微调',
      draftDesc: '挂载低秩适配模块定向扩展能力，从随机候选提示词中挑选新牌。',
      draftBadge: '三选一',
      draftModalTitle: 'LORA微调：选择 1 张提示词',
      draftModalSub: '挑选 1 张加入牌库，或关闭窗口改选其它微调方案',
      doneHeadline: '中场校准完毕，权重状态已焕然一新！',
      doneSub: '准备就绪，可以继续推进下一轮盲测评测流。',
      upgradeModalTitle: '选择一张卡牌进行精炼 (+)',
    },
    runEnd: {
      victoryBanner: 'BENCHMARK CLEARED // SOTA #1',
      defeatBanner: 'STATUS // MARKED DEPRECATED',
      victoryTitle: '登顶实时榜单',
      defeatTitle: '标记为弃用',
      victoryBody: (charName) =>
        `${charName} 连续突破三章盲测与终审奇点殿，加冕当期 SOTA 并逃离弃用宿命！`,
      defeatBody: (charName, floorStr) =>
        `${charName} 在第 ${floorStr} 轮盲测中掉队下线——换一个随机种子再战下期基准吧。`,
      statRounds: '通过轮次',
      statCardsPlayed: '出牌数',
      statEnemies: '击败敌人',
      statDamage: '总伤害',
      restartBtn: '重新选择模型',
      submitScoreBtn: '成绩留名 / 提交排行榜',
      viewLeaderboardBtn: '查看排行榜',
      continueEndlessBtn: '继续无尽压测 (LOOP 2) →',
      scoreLabel: '本次盲测得分',
    },
    identity: {
      linkAccount: '登录账号',
      linkGithub: 'GitHub 登录',
      linkGoogle: 'Google 登录',
      githubBadge: 'GitHub',
      googleBadge: 'Google',
      guestBadge: '游客',
      chooseProviderHint: '选择登录方式（独立账号上榜）',
      rerollBtn: '换一个',
      historyTitle: '历史使用过的代号（点击复用刷榜）',
      historyEmpty: '暂无历史记录',
      logoutBtn: '退出登录',
      githubNotConfigured: '当前环境尚未配置 GitHub OAuth 密钥，请先使用游客摇骰子模式（部署后配置 GITHUB_CLIENT_ID / SECRET 即可开启）。',
      googleNotConfigured: '当前环境尚未配置 Google OAuth 密钥，请先使用游客摇骰子模式或 GitHub 登录（部署后配置 GOOGLE_CLIENT_ID / SECRET 即可开启）。',
      currentTag: '当前 ✓',
      usedTimes: (n) => `已用 ${n} 次`,
      deleteCodenameTitle: '删除该临时名称',
      switchGuestBtn: '切换游客',
      accountSectionTitle: '账号与游客身份',
    },
    modeSelect: {
      topTitle: '盲测模式选择',
      subHeader: '选择本次评估协议',
      subHeaderEn: 'SELECT EVALUATION PROTOCOL',
      stdTitle: '标准盲测',
      stdDesc: '经典三章评估流程。自由选择模型角色、探索随机地图与流派构筑，突破最终压测基准。',
      stdCta: '选择模型开局',
      stdTag: 'CLASSIC',
      stdCleared: '历史通关',
      stdUnlocked: '已解锁角色',
      dailyTitle: '每日挑战',
      dailyDesc: '每日零点刷新统一地图种子。全服玩家使用相同的随机角色、初始插件与初始卡组同台竞速刷榜。',
      dailyResetPrefix: '重置',
      dailyLoadoutLabel: "TODAY'S FIXED LOADOUT // 今日固定开局",
      dailyCharLabel: '随机角色',
      dailyRelicLabel: '随机插件',
      dailyDeckLabel: '随机卡组',
      dailyDeckValue: (n) => `${n} 张混合`,
      dailyParticipants: '今日参与',
      dailyClearRate: '通关率',
      dailyMyBest: '我的最佳',
      dailyStartCta: '开始今日挑战',
      dailyBoardCta: '今日榜单',
      endlessTitle: '无尽压测',
      endlessDesc: '通关第 3 章后无缝进入 ACT 4+ 无尽循环。敌方数值随轮次无限膨胀，挑战构筑极限。',
      endlessBestLabel: '个人最高纪录',
      endlessBestScore: '最高压测分',
      endlessStartCta: '选择模型压测',
      endlessBoardCta: '无尽榜单',
      protocolFooter: 'PROTOCOL // 游客随机代号可复用刷榜 · 关联 GitHub 或 Google 账号可展示真实 ID 并跨设备同步战绩',
      inspectDailyDeckTitle: '今日每日挑战 · 固定初始卡组 (12 张)',
    },
    leaderboard: {
      topTitle: '盲测排行榜',
      tabToday: (md) => `今日榜 ${md}`,
      tabYesterday: '昨日',
      tabHistory: '历史日期',
      tabEndless: '无尽压测榜',
      recordsSuffix: (total, clears, rate) => `${total} 次记录 · ${clears} 通关 · ${rate}%`,
      endlessSummary: (total) => `共 ${total} 条无尽压测记录`,
      colRank: 'RANK',
      colPlayer: 'PLAYER / IDENTITY',
      colStatus: 'STATUS',
      colTurnsTime: 'TURNS / TIME',
      colScore: 'SCORE',
      statusClear: '通关',
      statusFailed: (act, floor) => `阵亡 A${act}·F${floor}`,
      meTag: '我',
      emptyState: '当前榜单暂无记录，快来拿下第一名吧！',
      submitHeader: 'SUBMIT RECORD // 成绩留名',
      submitScoreLabel: '本次盲测得分',
      newBestTag: 'NEW BEST',
      guestSectionTitle: 'A. 快速留名（游客模式）',
      guestZeroRiskBadge: '零门槛 · 零风控',
      guestHistoryHint: '历史使用过的代号（点击即可复用刷榜）',
      submitGuestCta: '以该代号提交成绩',
      orDivider: 'OR // 升级自定义 ID',
      githubSectionTitle: 'B. 登录留名（GitHub / Google）',
      linkGithubSubmitCta: '关联 GitHub 账号并留名',
      linkGoogleSubmitCta: '关联 Google 账号并留名',
      submitGithubCta: (login) => `以 @${login} 提交成绩`,
      submitAccountCta: (displayName) => `以 ${displayName} 提交成绩`,
      githubPerks: [
        '展示真实 GitHub / Google ID 与专属认证徽章',
        '跨设备自动同步所有刷榜与无尽纪录',
        '授权后自动继承本次待提交成绩',
      ],
      submittedImproved: (rank, attempts) => `已刷新纪录！当前第 #${rank} 名（累计尝试 ${attempts} 次）`,
      submittedKeptBest: (rank, attempts) => `已记录本次挑战，保留更高纪录 #${rank} 名（累计尝试 ${attempts} 次）`,
      submittedError: (err) => `提交失败：${err}`,
      attemptsLabel: (n) => `尝试第 ${n} 次`,
      deckHeader: (total, upgraded) => `DECK (${total} · 精炼${upgraded})`,
      elitesLabel: (n) => `精英 ×${n}`,
      hpLeftLabel: (hp, maxHp) => `剩余 HP ${hp}/${maxHp}`,
      closeHistory: '收起',
    },
    coop: {
      lobbyTitle: '联合盲测大厅',
      joinTitle: '输入房间号直达',
      joinSub: 'JOIN BY ROOM CODE',
      joinBtn: '进入 →',
      joinInvalid: '请输入有效的房间码（如 EV4092）',
      joinNotFound: '未找到该房间或已结束',
      createTitle: '创建联机房间',
      visibilityPublic: '公开房间（大厅可见）',
      visibilityPrivate: '私密房间',
      createBtn: '+ 创建房间并进入选角 →',
      publicRoomsTitle: 'PUBLIC ROOMS // 公开房间列表',
      refreshBtn: '刷新',
      emptyRooms: '暂无公开备战房间，点击左侧创建一个吧！',
      enterRoomBtn: '进入 →',
      roomCodeLabel: 'ROOM',
      copyInvite: '复制',
      copied: '已复制',
      exitRoom: '退出房间',
      allowSameChar: '允许同选 DEEPSEEK 娘',
      squadLabel: (cur, max) => `小队 ${cur}/${max}`,
      readyBtn: '锁定模型 · 准备',
      unreadyBtn: '已锁定 · 取消准备',
      hostStartBtn: (ready, total) => `房主开始游戏 (${ready}/${total}) →`,
      waitingHost: '等待房主开始…',
      statusSelecting: '选角中…',
      statusReady: '已就绪 ✓',
      statusEmpty: '+ 空位',
      queueHeader: (n) => `出牌队列 // FIFO (${n}) · 先出先触发`,
      triggeringTag: '触发中',
      assistBtn: '援护 +8',
      rebootBtn: '热重启',
      endTurnDone: (done, total) => `${done}/${total} DONE`,
      endTurnBtn: '结束回合',
      cancelWaitBtn: '取消等待',
      endedBadge: '已结束',
      actingBadge: '行动中',
      mapVoteHint: '点击节点投票选路 · 全员同票自动出发',
      hostDepartBtn: '房主确认出发 →',
      waitingTeammatesNode: (done, total) => `已就绪，等待队友 (${done}/${total})…`,
      finishNodeBtn: '完成本节点并集结',
      returnToRoomBtn: '返回备战房间',
      statusStaging: '选角中',
      statusWaiting: '等待队友',
      targetAll: '全队',
      quickPingTitle: '快捷指令',
    },
    career: {
      sectionTitle: '生涯统计与云存档',
      sectionHintSynced: '已绑定账号 · 云端同步',
      sectionHintLocal: '游客 · 仅本地记录',
      statClears: '通关次数',
      statRuns: '总游玩局数',
      statEnemies: '消灭敌人',
      statGold: '累计金币',
      statCards: '获取卡牌',
      statDamage: '总造成伤害',
      uploadSaveBtn: '手动上传云存档',
      uploadingBtn: '同步中…',
      uploadSuccess: '云存档已同步',
      uploadFailed: '同步失败，请稍后重试',
      loadSaveBtn: '拉取云存档继续',
      loadingBtn: '拉取中…',
      cloudSaveReady: (act, floor, deckCount) =>
        `云端断点：第 ${act} 幕 第 ${floor} 层 · 牌库 ${deckCount} 张`,
      syncHintGuest: '登录 GitHub 或 Google 账号即可跨设备同步生涯统计与云存档，或随时切换游客代号。',
      savingExit: '同步中…',
    },
    legal: {
      sectionTitle: '协议与声明',
      modalTitle: '用户协议、隐私与版权声明',
      modalSubtitle: 'LEGAL // PRIVACY // COPYRIGHT',
      tabTerms: '用户协议',
      tabPrivacy: '隐私与 Cookie',
      tabCopyright: '免责与版权',
      cookieTitle: 'Cookie 与本地存储说明：',
      cookieBody:
        '本站仅使用保障 Google / GitHub 登录与联机房间功能的必要 HttpOnly 会话 Cookie，以及保存本地游戏进度的 localStorage，不使用第三方广告或追踪 Cookie。',
      cookiePolicyLink: '查看用户协议与声明',
      cookieEssentialBtn: '仅必要 Cookie',
      cookieAcceptBtn: '同意并继续',
      termsSections: [
        {
          heading: '1. 服务性质与使用范围',
          body: '《无限盲测 · EVAL ∞》是一款基于开源代码与 Cloudflare Workers 构建的免费非商业网页卡牌游戏，仅供个人娱乐与技术交流使用。',
        },
        {
          heading: '2. 账号与公平游玩',
          body: '玩家可选择匿名游客模式，或通过 Google / GitHub OAuth 登录以同步排行榜、生涯统计与云存档。禁止利用脚本刷榜、恶意攻击接口或破坏他人联机体验。',
        },
        {
          heading: '3. 服务变更与数据',
          body: '因版本迭代、规则调整或免费云资源配额限制，本站可能会调整、暂停或维护部分在线功能。请知悉云存档为辅助同步机制，重要对局请勿仅依赖单一设备。',
        },
      ],
      privacySections: [
        {
          heading: '1. 我们收集哪些数据',
          body: '未登录时，游戏进度、语言偏好与 Cookie 选择仅保存在你的浏览器 localStorage 中，不会上传个人身份信息。登录 Google / GitHub 后，仅保存公开昵称、头像 URL、账号唯一 ID，以及你主动触发的排行榜成绩、生涯汇总统计和单局云存档。',
        },
        {
          heading: '2. Cookie 使用说明',
          body: '本站仅使用严格必要的 HttpOnly 会话 Cookie（opencard_session 与 OAuth 防 CSRF 校验 Cookie opencard_oauth_state）用于维持登录态，不含任何广告投放、跨站画像或第三方统计追踪 Cookie。',
        },
        {
          heading: '3. 数据安全与删除',
          body: '在线数据托管于 Cloudflare D1 数据库。你可随时退出登录或在本机清除浏览器缓存；如需删除云端记录，可通过开源仓库 Issue 联系维护者处理。',
        },
      ],
      copyrightSections: [
        {
          heading: '1. 第三方商标与品牌非关联声明',
          body: '游戏中出现的 AI 模型与技术生态名称（如 DeepSeek、GPT / OpenAI、Claude / Anthropic、Gemini / Google、Grok / xAI、Kimi / Moonshot、Qwen / Alibaba、GitHub 等）及对应梗元素均属各自权利人所有。本项目为粉丝向二创/讽刺/科普致敬作品，与上述任何公司或机构均无官方隶属、授权、背书或商业合作关系。',
        },
        {
          heading: '2. 开源项目版权',
          body: '本项目的游戏代码与原创系统设计托管于开源仓库 https://github.com/heshengtao/opencard 。未经仓库许可声明允许，请勿将其用于违法违规或冒充官方商业发行。',
        },
        {
          heading: '3. 按现状提供与免责声明',
          body: '本游戏按「现状（AS IS）」提供，不附带任何明示或默示的适销性、稳定性或特定用途保证。在适用法律允许的最大范围内，开发者不对因网络中断、浏览器兼容、存档丢失或第三方服务故障造成的任何直接或间接损失承担责任。',
        },
      ],
    },
  },

  en: {
    docTitle: 'EVAL ∞ // Blind Benchmark',
    common: {
      back: 'BACK',
      close: 'Close',
      all: 'All',
      gold: 'Gold',
      armor: 'Armor',
      compute: 'Compute',
      hp: 'HP',
      deck: 'Deck',
      plugins: 'Plugins',
      route: 'Route',
      settings: 'Settings',
      round: 'ROUND',
      turn: 'TURN',
      wip: 'WIP',
      playable: 'READY',
      returnToRoute: 'Return to Route',
      returnToBattle: 'Back to Battle',
      returnHome: 'Return to Title',
      exclusive: 'EXCLUSIVE',
      plugin: 'PLUGIN',
      passivePlugin: 'Passive Plugin',
    },
    kinds: {
      attack: 'ATK',
      skill: 'SKILL',
      power: 'POWER',
      status: 'ERR',
      gift: 'GIFT',
    },
    rarities: {
      basic: 'Basic',
      common: 'Common',
      rare: 'Rare',
      epic: 'Epic',
      legendary: 'Legendary',
      mythic: 'Mythic',
      special: 'Special',
      status: 'Error',
    },
    relicRarities: {
      starter: 'Starter',
      common: 'Common',
      rare: 'Rare',
      shop: 'Market',
      boss: 'Overclock',
      event: 'Event',
      virus: 'Virus',
    },
    mapLegend: {
      checkpoint: 'Checkpoint',
      battle: 'Eval',
      elite: 'Red Team',
      event: 'Event',
      shop: 'Market',
      camp: 'Tune',
      treasure: 'Supply',
      boss: 'Boss',
    },
    home: {
      title: 'EVAL ∞',
      tagline: 'SURVIVE 15 BLIND BENCHMARK ROUNDS · ESCAPE DEPRECATION',
      navSoloTitle: 'Enter Eval',
      navSoloSub: 'SOLO BENCHMARK',
      resumeRun: 'Resume Current Run',
      navCoopTitle: 'Co-op Eval',
      navCoopSub: 'MULTI-AGENT',
      navKnowledgeTitle: 'Compendium',
      navKnowledgeSub: 'CARDS & PLUGINS',
      navSettingsTitle: 'Settings',
      navSettingsSub: 'LANGUAGE & SYSTEM',
      githubCta: 'Issues & PRs on GitHub',
      coopModalTitle: 'Multi-Agent Co-op · Architecture Ready',
      coopModalBodyBeforeCode:
        'The core combat engine is a pure deterministic TypeScript state machine modeled around a ',
      coopModalBodyMid: ' array. Connecting ',
      coopModalBodyAfterBold:
        ' (1 room = 1 Durable Object + WebSocket) unlocks 2–4 AI-chan co-op benchmark runs with zero engine rewrites.',
      coopModalCta: 'Play Solo Eval First',
    },
    settings: {
      title: 'System Settings',
      subtitlePaused: 'EVAL ∞ // CONTROL PAUSED',
      subtitleHome: 'EVAL ∞ // SYSTEM CONFIG',
      languageSectionTitle: 'Display Language',
      languageSectionHint: 'LANGUAGE // I18N',
      moreLanguagesNote:
        'Built on an extensible locale registry—additional languages can be plugged in seamlessly.',
      resumeTitle: 'Resume Benchmark',
      resumeSub: 'CONTINUE CURRENT RUN',
      saveExitTitle: 'Save & Return Home',
      saveExitSub: 'AUTO-SAVED // SAFE EXIT',
      abortTitle: 'Abort Run & Reselect Model',
      abortSub: 'CLEAR CURRENT SEED',
      resumeShort: 'Resume',
      saveExitShort: 'Save & Exit',
      abortShort: 'Abort',
      homeSaveActive:
        'An active auto-save was detected. Click "Resume Current Run" on the title screen anytime.',
      homeSaveNone: 'No active benchmark run save found.',
      closeTerminal: 'Apply & Close',
      closeTerminalSub: 'SAVE SETTINGS',
      quitGame: 'Quit Game',
      quitGameTitle: 'Quit game and close window',
      quitGameBlockedHint:
        'Your browser blocks web pages from closing tabs automatically. Close this tab or window to quit.',
      quitGameExitedFullscreenHint:
        'Exited fullscreen. Your browser blocks tabs from closing automatically—close this tab or window to quit.',
      displaySectionTitle: 'Fullscreen & App Install',
      displaySectionHint: 'FULLSCREEN // PWA',
      fullscreenOn: 'Exit Fullscreen',
      fullscreenOff: 'Enter Fullscreen',
      fullscreenStandalone: 'Standalone Fullscreen',
      fullscreenHint: 'Hides browser tabs and the address bar so the game fills your screen.',
      fullscreenIosHint:
        'iPhone browsers block in-page fullscreen. Follow "Add to Home Screen" below to launch fullscreen from your home screen.',
      fullscreenErrorHint:
        'The browser declined fullscreen. Try tapping again, or install to your home screen instead.',
      pwaSectionTitle: 'Install as App (PWA)',
      pwaInstallBtn: 'Install App / Home Screen',
      pwaInstallCompact: 'Install App',
      pwaOpenDesktopBtn: 'Open Desktop App',
      pwaOpenDesktopCompact: 'Open App',
      pwaInstalledBtn: 'App Installed',
      pwaRunningInApp: 'Running in App',
      pwaInstalledLabel: 'Running as an installed app: fullscreen without browser tabs or address bar.',
      pwaOpenDesktopGuide:
        'Installed app detected: click the button above to launch the local desktop window (confirm the browser prompt on first launch).',
      pwaOpenDesktopLaunchedHint:
        'Tried launching the local app. Confirm "Open" in the browser dialog, or click "Open in app" in the address bar.',
      pwaAndroidInstalledGuide:
        'Installed app detected: launch fullscreen from your home screen icon or browser menu → "Open in app".',
      pwaIosGuide:
        'To install: tap Share in Safari → "Add to Home Screen". Opening from the icon launches fullscreen with no address bar or tabs.',
      pwaAndroidGuide:
        'Installed PWA opens fullscreen from your icon with no browser tabs. Use the button above or browser menu → "Install app / Add to Home screen".',
      pwaDesktopGuide:
        'Install for a standalone window: click the install icon in the address bar or browser menu → "Install app".',
      pwaInstallDismissed: 'Install dismissed. You can try again anytime.',
    },
    select: {
      readyBadge: (wipCount) => `1 READY · ${wipCount} WIP`,
      rosterHeader: (total) => `ROSTER // ${total}`,
      rosterPlayableLegend: '● READY',
      tooltipPlayable: ' (Playable)',
      tooltipWip: ' (WIP)',
      statusPlayable: 'READY // PLAYABLE',
      statusWip: 'UNDER CONSTRUCTION // WIP',
      labelPositioning: 'Role',
      labelArchetypes: 'Style',
      labelStats: 'Specs',
      labelSymbol: 'Emblem',
      statsFormat: (hp, energy) => `HP ${hp} · Compute ${energy} / Turn`,
      startingPluginBadge: 'STARTER PLUGIN',
      startingDeckHeader: (starterCount) =>
        `// STARTER DECK · ${starterCount} CARDS (75 CLASS + 12 NEUTRAL + 11 TOKENS)`,
      startRunCta: 'Deploy into Blind Eval',
      wipNoticeTitle: 'Exclusive Card Pool & Mechanics Under Construction',
      wipNoticeBody: (wipCount) =>
        `This build focuses on polishing DeepSeek-chan to full single-character depth (75 class cards + 12 neutral cards). The other ${wipCount} AI girls will launch individually once crafted.`,
      switchToDeepSeekCta: 'Switch to DeepSeek-chan',
    },
    map: {
      title: 'Eval Route',
      seedPrefix: '// BENCHMARK SUITE · SEED #',
      scrollGuide: (totalFloors) =>
        `ORIGIN 00 CHECKPOINT → ${totalFloors}-ROUND SUITE · SCROLL TO PREVIEW ENTIRE ROUTE`,
      bossPrefix: (floorStr, bossName) => `${floorStr} BOSS · ${bossName}`,
      pluginsLabel: 'Plugins',
      allPlugins: (count) => `All (${count}) ›`,
      legendLabel: 'Legend',
      inspectDeck: (count) => `Inspect Deck (${count})`,
    },
    battle: {
      bossTitle: 'FINAL EXAM',
      eliteTitle: 'RED TEAM',
      normalTitle: 'EVALUATION',
      overclockBadge: (val) => `OC +${val}`,
      overclockEnergy: 'OVERCLOCK',
      previewDmg: (val) => `EST -${val}`,
      dropRelease: (name) => `Release to play "${name}"`,
      dragUpHint: (name) => `Drag above hand to play "${name}"`,
      clickEnemyHint: (name) => `Click a target enemy for "${name}" · Right-click to cancel`,
      clickArenaHint: (name) => `Click upper arena to cast "${name}" · Right-click to cancel`,
      mobileHandHint: 'Press and hold to inspect · drag out of hand to play',
      drawPile: 'Draw',
      discardPile: 'Discard',
      archivePile: 'Archive',
      endTurn: 'END TURN',
      resolvingTurn: 'RESOLVING',
      drawPileTooltip: 'Click to inspect Draw Pile',
      discardPileTooltip: 'Click to inspect Discard Pile',
      archivePileTooltip: 'Click to inspect Archive Pile',
      fullDeckModalTitle: 'Full Deck',
      drawPileModalTitle: 'Draw Pile',
      drawPileModalSub: 'Sorted by card ID to preserve shuffle randomness.',
      discardPileModalTitle: 'Discard Pile',
      discardPileModalSub: 'Reshuffles into your Draw Pile automatically when empty.',
      archivePileModalTitle: 'Archive Pile',
      archivePileModalSub: 'Archived cards and played Powers return automatically next battle.',
      playedLabel: (n) => `Played ${n}`,
      playedCarriedLabel: (thisTurn, carried) => `Deep ${thisTurn + carried} (+${carried})`,
      playedTitle: 'Deep Thought Play Count',
      playedDesc: (n) =>
        `You have played ${n} card(s) this turn. Used to satisfy Deep Thought(X) thresholds.`,
      playedCarriedDesc: (thisTurn, carried) =>
        `${thisTurn} played this turn + ${carried} carried from last turn = ${thisTurn + carried} effective Deep Thought count (last turn's ${carried} clear at end of this turn).`,
      zeroTurnLabel: (n) => `0-Cost ${n}`,
      zeroTurnTitle: '0-Cost Cards Played',
      zeroTurnCat: '0-COST',
      zeroTurnDesc: (n) =>
        `${n} zero-cost card(s) played this turn (including cards discounted to 0).`,
      openCountLabel: (n) => `Open ${n}`,
      openCountTitle: 'Open-Source Count',
      openCountDesc: (n) =>
        `Marked ${n} card(s) Open-Source this battle. Playing an Open-Source card discounts 1 other hand card by -1.`,
      prometheusLabel: (n) => `Singularity ${n}/Open`,
      prometheusTitle: 'Open Singularity',
      prometheusDesc: (n) =>
        `Each Open-Source card played this turn deals ${n} damage to a random enemy.`,
      singularityChipLabel: 'Singularity · All -1',
      singularityPureDesc:
        'Open-Source cards played this turn keep their Open-Source state and reduce all hand card costs by -1.',
      guardrailLabel: (n) => `Guardrail ×${n}`,
      guardrailTitle: 'Guardrail',
      guardrailDesc: (n) =>
        `Each Guardrail stack negates 1 incoming instance of damage (${n} remaining).`,
      capLabel: (n) => `Cap ≤${n}`,
      capTitle: 'Damage Cap',
      capDesc: (n) => `Each hit you take this turn is capped at ${n} damage.`,
      halveLabel: (n) => `Halved ${n}T`,
      halveTitle: 'Halved Incoming Damage',
      halveDesc: (n) => `All incoming enemy attack damage is halved for the next ${n} turn(s).`,
      counterLabel: (n) => `Counter ${n}`,
      counterTitle: 'Counter',
      counterDesc: (n) =>
        `Until your next turn starts, deal ${n} damage back to any non-self attacker whenever you take damage.`,
      onesZeroLabel: '1-Cost → 0',
      onesZeroTitle: 'One-Click Local Deploy',
      onesZeroDesc: 'All base 1-cost cards cost 0 Compute for the rest of this turn.',
      allZeroLabel: 'ALL 0-COST',
      allZeroTitle: 'Unlimited API Voucher',
      allZeroDesc: 'Every card you play costs 0 Compute for the rest of this turn!',
      drawDiscountLabel: (n) => `Draw -${n}`,
      drawDiscountTitle: 'Potato Quant Mode',
      drawDiscountDesc: (n) =>
        `Each card drawn for the rest of this turn has its cost reduced by ${n} this turn.`,
      hotReloadLabel: () => 'Continuation ON',
      hotReloadTitle: 'Endless Continuation',
      hotReloadDesc: (n) =>
        `Each card you play for the rest of this turn automatically draws ${n} card(s).`,
      doubleFreeLabel: (n) => `0-Cost 2× (${n})`,
      doubleLabel: (n) => `Double ×${n}`,
      doubleTitle: 'Dual-Mind Debate',
      doublePersistentTitle: 'Next-Card Double',
      doubleFreeDesc: (n) =>
        `Your next ${n} non-Error card(s) trigger twice, and your next card costs 0.`,
      doubleDesc: (n) => `Your next ${n} non-Error card(s) trigger twice.`,
      catThisTurn: 'THIS TURN',
      catPersistent: 'PERSISTENT',
      catDefense: 'DEFENSE',
      catStatus: 'STATUS',
      catPower: 'POWER',
      powerActiveDefaultNote: 'Active for the entire battle',
      intentAttackCat: 'ATTACK',
      intentMultiCat: 'MULTI-HIT',
      intentDefendCat: 'DEFEND',
      intentAttackDefendCat: 'ATK + ARMOR',
      intentOverclockCat: 'OVERCLOCK',
      intentThrottleCat: 'BUSY DEBUFF',
      intentInjectCat: 'ERROR INJECT',
      intentAttackDesc: (dmg) => `Next turn, this enemy will attack you for ${dmg} damage.`,
      intentMultiDesc: (times, dmg) =>
        `Next turn, this enemy will attack ${times} times for ${dmg} damage each (${dmg * times} total).`,
      intentDefendDesc: (blk) => `Next turn, this enemy will build ${blk} Armor.`,
      intentAttackDefendDesc: (dmg, blk) =>
        `Next turn, this enemy will deal ${dmg} damage and gain ${blk} Armor.`,
      intentOverclockDesc: (oc, blk) =>
        `Next turn, this enemy gains +${oc} Overclock (+${oc} damage on all future hits)${
          blk > 0 ? ` and ${blk} Armor` : ''
        }.`,
      intentThrottleDesc: (busy, dmg) =>
        `Next turn, this enemy puts ${busy} 0-cost Archive "Server Busy" on top of your Draw Pile${
          dmg > 0 ? ` and deals ${dmg} damage` : ''
        }.`,
      intentInjectDesc: (dmg, cardName, cardDesc) =>
        `Next turn, this enemy deals ${dmg} damage and shuffles 1 "${cardName}" (${cardDesc}) into your Discard Pile.`,
      intentBusyTag: (count) => `Busy×${count}`,
      intentErrorTag: 'ERR',
      intentNoteOverclock: (val) => `Includes enemy Overclock +${val}`,
      intentNoteHalved: 'Damage halved active',
      intentNoteCap: (cap) => `Per-hit cap ≤${cap}`,
      intentNoteGuardrail: (hits) => `Blocked by your ${hits} Guardrail stack(s)`,
      archiveChoiceTitle: 'Select Hand Cards to Archive',
      archiveChoiceSub: (handCount, maxHandSize) =>
        maxHandSize !== undefined
          ? `${handCount} / ${maxHandSize} cards in hand · Click any cards to Archive, or skip to keep all`
          : `${handCount} cards in hand · Click any cards to Archive, or skip to keep all`,
      archiveChoiceSubBlock: (maxPick, blkPerCard) =>
        `Archive up to ${maxPick} hand card(s) · Gain ${blkPerCard} Armor per card Archived`,
      archiveChoiceSubRice: (upgraded) =>
        `Archive any hand cards · Per card Archived, gain 1 ${
          upgraded ? 'Refined White Rice+' : 'White Rice'
        } card & Open-Source 1 hand card`,
      archiveChoiceSelected: (count) => `${count} Selected`,
      archiveChoiceSelectedMax: (count, maxPick) => `${count} / ${maxPick} Selected`,
      archiveChoiceTag: 'ARCHIVE',
      archiveChoiceClear: 'Clear Selection',
      exhaustChoiceTitle: 'Recover 1 Card from Archive',
      exhaustChoiceSub: 'Cache Replay · Pick up to 1 Archived card to shuffle into your draw pile, or skip',
      archiveChoiceSkip: 'Skip (Keep All)',
      archiveChoiceConfirm: (count) => (count > 0 ? `Archive (${count})` : 'Done'),
      handLimitChipLabel: 'HAND',
      handLimitTitle: 'Hand Limit',
      handLimitCatFull: 'FULL',
      handLimitCatExpanded: 'EXPANDED',
      handLimitCatReduced: 'REDUCED',
      handLimitDesc: (count, current, defaultLimit, minLimit) =>
        `Holding ${count} / ${current} cards (default ${defaultLimit}, min ${minLimit}). Once full, extra draws or generated cards cannot enter hand.`,
      handLimitFullNote: 'Hand is full: extra draws or generated cards cannot enter hand.',
      handLimitOverflowNote: 'Hand is full: Overflow Matrix will discard each overdrawn card and deal 6 AoE damage!',
      handLimitMinClampNote: (minLimit) => `Protected by minimum hand limit (${minLimit})`,
      handLimitModBounded: (fixed) => `Bounded Decode: fixed at ${fixed}`,
      handLimitModInfinite: (base) => `1M Context / Streaming Cache: base ${base}`,
      handLimitModVirus: (delta) => `OOM Overflow Virus: ${delta}`,
      handLimitModOverflow: (delta) => `Overflow Matrix: ${delta}`,
      handLimitModOomLeak: (delta) => `Enemy VRAM Leak: ${delta}`,
    },
    card: {
      unplayableTitle: (name) => `${name} (Unplayable)`,
      statusTag: 'STATUS',
      derivativeTitle: 'RELATED CARD',
      stickerPermOpen: 'PERM OPEN ∞',
      stickerPermOpenTitle: 'Permanent Open-Source',
      stickerPermOpenDesc:
        'Stays Open-Source for the entire battle: each play randomly reduces 1 other hand card cost by -1 this turn without expiring.',
      stickerOpen: 'OPEN',
      stickerOpenTitle: 'Open-Source',
      stickerOpenDesc:
        'When played, randomly reduces 1 other hand card cost by -1 this turn, then clears after 1 use.',
      stickerThinkReady: 'DEEP READY',
      stickerThinkReadyTitle: 'Deep Thought Ready',
      stickerThinkReadyDesc:
        'Turn play threshold met—playing this card now will trigger its Deep Thought bonus.',
      stickerDiscount: (diff) => `-${diff} COST`,
      stickerDiscountTitle: 'Discounted',
      stickerDiscountDesc: (from, to) =>
        `Cost reduced from ${from} to ${to} this turn. Resets at end of turn.`,
      stickerSurcharge: (diff) => `+${diff} COST`,
      stickerSurchargeTitle: 'Cost Increased',
      stickerSurchargeDesc: (from, to) =>
        `Cost increased from ${from} to ${to} this turn. Resets at end of turn.`,
      stickerDouble: '×2',
      stickerDoubleTitle: 'Double Effect',
      stickerDoubleDesc: 'Permanently enchanted with Double Effect: triggers twice whenever played.',
      stickerInnate: 'SYS',
      stickerInnateTitle: 'System (Innate)',
      stickerInnateDesc: 'Permanently marked System: guaranteed to start in your opening hand each battle.',
      stickerGplFinisher: '0·END',
      stickerGplFinisherTitle: '0-Cost Finisher',
      stickerGplFinisherDesc: 'Copyleft Protocol: costs 0 this turn, but playing it locks further plays for the rest of the turn.',
      stickerLiveMirror: 'MIRROR',
      stickerLiveMirrorTitle: 'Live Stream Mirror',
      stickerLiveMirrorDesc: 'Live-mirrors the last card you played; automatically Archives at end of turn.',
      stickerTempArchive: 'TEMP',
      stickerTempArchiveTitle: 'Temporary Archive',
      stickerTempArchiveDesc: 'Temporary copy: Archives after use and never enters your permanent deck.',
    },
    knowledge: {
      title: 'Compendium',
      tabCards: 'Prompt Cards',
      tabPlugins: 'Plugins',
      tabAffixes: 'Affixes',
      tabEnemies: 'Enemies',
      tabKeywords: 'Commands',
      enemyRuleBanner: 'Full Tower Hostile Compendium · 44 main & special foes + 9 summons. Select any dossier to inspect full art, traits & intent cycle.',
      enemyTierLabels: {
        all: 'All Tiers',
        boss: 'Bosses',
        elite: 'Elites',
        normal: 'Normal',
        summon: 'Summons',
      },
      enemyActLabels: {
        all: 'All Acts',
        act1: 'Act I',
        act2: 'Act II',
        act3: 'Act III',
        special: 'Special',
        summon: 'Summons',
      },
      enemySearchPlaceholder: 'Search enemy name, subtitle or trait…',
      emptyEnemies: 'No hostile units match the current filters.',
      enemyHpBars: (n) => `${n} HP Bars`,
      enemyStartBlock: (n) => `Start +${n} Armor`,
      enemyTaunt: 'TAUNT',
      enemyTraitsHeading: 'CORE TRAITS',
      enemyIntentsHeading: 'INTENT CYCLE',
      enemyPhaseLabels: { p1: 'Phase 1', p2: 'Phase 2', p3: 'Phase 3' },
      enemyCloseDetail: 'Close Dossier',
      enemySpecialSectionTitle: 'Special Encounters',
      enemySummonSectionTitle: 'Summons & Combined Units',
      affixRuleBanner: 'Universal permanent buff stickers · Default cap 2 unique affixes per card (Mythic Limitless Overclock removes the cap)',
      affixRarityLabels: {
        mythic: 'Mythic Affix',
        legendary: 'Legendary Affixes',
        epic: 'Epic Affixes',
        rare: 'Rare Affixes',
        common: 'Common Affixes',
      },
      neutralFilter: 'Neutral',
      wipNotice: (count) => `${count} more AI girls WIP`,
      upgradePreview: 'Refined +',
      clearRarity: 'Clear Rarity ×',
      displaying: (shown, total) => `DISPLAYING ${shown} / ${total}`,
      emptyCards: 'No prompt cards match the current filters.',
      charMechanicsTitle: (charName) => `${charName} · Core Mechanics`,
      neutralKeywordsTitle: 'Universal System Commands',
      coopFilter: 'CO-OP ONLY',
      elementDescription:
        '4 elements (both sides): Overheat, Freeze, Shock, Virus. X = remaining charges (no per-turn decay); same element stacks, different elements react and consume both.\n' +
        'Base (next X): Overheat = damage taken +50%; Freeze = damage dealt -50%; Shock = Armor gained -50%; Virus = each effect caused has a 50% chance to be lost.\n' +
        'Reactions: Overheat+Freeze = Thermal Shock (strip Armor + 16 piercing); Shock+Freeze = Short Circuit (enemy Exposed +4, you +1 Compute); Overheat+Shock = Arc Overload (12 piercing + Stun, 8 splash); Virus+Any = Virus Spread (spread the non-Virus element (2) to other enemies, or 10 piercing if solo).\n' +
        'When you trigger a reaction: Short Circuit becomes -1 Compute next turn; Arc Overload deals 12 piercing, discards 1 random card & adds 1 Noise; Virus Spread deals 10 piercing & adds 1 Glue Pizza.\n' +
        'When 3 or 4 elements meet, they react sequentially pairwise in reaction order.',
    },
    deckModal: {
      defaultTitle: 'Prompt Deck',
      emptyPile: 'This pile is currently empty.',
    },
    cardSelect: {
      cancel: 'Cancel',
      clear: 'Clear',
      confirm: 'Confirm Selection',
      counter: (n, max) => (max > 1 ? `Selected ${n} / Max ${max}` : `Selected ${n} / ${max}`),
      pageFooterHint: 'Confirm to apply and return · Cancel returns without any cost',
      battleFooterHint: 'Cancel returns to battle without archiving · Confirm resolves the selected cards',
    },
    relicsModal: {
      title: 'Equipped Plugins',
      empty: 'No plugins equipped yet.',
    },
    reward: {
      title: 'Draft a Prompt Card',
      goldLoot: (amount) => `Loot Gold +${amount}`,
      claimedTag: ' (Claimed)',
      clickToClaim: ' · Click to Equip',
      skipBtn: 'Skip (+25 Gold)',
      rerollBtn: 'Resample (20 Gold)',
      rerollFreeBtn: 'Resample (FREE)',
      bossRelicWarning: 'OVERCLOCK · OPTIONAL',
      doneText: 'Evaluation rewards secured. Ready for the next round.',
      returnDirect: 'Return directly to Route →',
    },
    event: {
      topTitle: 'Random Event',
      goldDelta: (n) => `${n > 0 ? '+' : ''}${n} Gold`,
      hpDelta: (n) => `${n > 0 ? '+' : ''}${n} HP`,
      maxHpDelta: (n) => `Max HP ${n > 0 ? '+' : ''}${n}`,
      randomPlugin: 'Random Plugin',
      addRelic: (name) => `Plugin "${name}"`,
      addCard: (name) => `Add "${name}"`,
      upgradeRandom: 'Refine 1 Random Card',
      removeBasic: 'Remove 1 Starter Card',
      insufficientGold: 'Not enough Gold for this option',
      resolvedNotice: 'Event resolved and logged to this benchmark run.',
      cardPreviewTitle: 'Related Card Preview',
      cardPreviewSub: 'CARD PREVIEW',
      pluginPreviewTitle: 'EVENT PLUGIN',
      hoverInspectHint: 'HOVER CHOICES TO INSPECT CARDS, PLUGINS & COMMANDS',
    },
    checkpoint: {
      topTitle: 'Model Checkpoint',
      headerCode: 'ANCIENT PIONEER',
      headerPrompt: 'SELECT 1 PROTOCOL',
      tierSafe: 'POSITIVE',
      tierOverclock: 'OVERCLOCK',
      tierMythic: 'MYTHIC',
      tradeoffBadge: 'TRADEOFF',
      penaltyBadge: 'PENALTY',
      hoverInspectHint: 'HOVER ANY OPTION TO INSPECT CARDS, OVERCLOCK/VIRUS PLUGINS & COMMANDS',
      virusPluginPreviewTitle: 'VIRUS PLUGIN',
      mythicCardPreviewTitle: 'MYTHIC CARD PREVIEW',
      overclockPluginPreviewTitle: 'PLUGIN PREVIEW',
      penaltyCardPreviewTitle: 'ADDED PENALTY CARD',
      resolvedNotice: 'Checkpoint protocol installed. Ready to deploy onto the route.',
      departBtn: 'Enter Eval Route',
      chargesLeft: (n) => `${n} left`,
    },
    shop: {
      topTitle: 'Open Market',
      leaveBtn: 'Leave Market',
      cardsShelfTitle: 'Prompt Showcase',
      giftShelfTitle: 'Gift Vouchers',
      giftShelfHint: 'ONE-SHOT · Removed from deck once played',
      clickToBuy: 'CLICK A CARD TO PURCHASE',
      soldOut: 'SOLD',
      pluginsShelfTitle: 'Plugin Modules',
      pluginBadge: 'PLUGIN',
      equipped: 'EQUIPPED',
      priceGold: (n) => `${n} Gold`,
      purgeTitle: 'Weight Purge Bay',
      purgeDesc:
        'Permanently remove 1 redundant card from your deck to sharpen draw consistency and combo cadence.',
      purgeBtnTitle: 'Purge 1 Prompt Card',
      purgeUsedSub: 'Already purged in this market',
      purgeLockedByBox: 'Locked by Black-Box Proxy Pool',
      purgeLockedByVirus: 'Locked by Axiom Gap Worm',
      purgeDeckSub: (count) => `${count} cards in deck`,
      vipFreeBanner: 'API Pass: Next item is FREE!',
      vipProgress: (bought) => `API Pass ${bought}/3`,
      freeTag: 'FREE',
      innatePickerTitle: 'System Prompt Pin',
      innatePickerSub: 'Pick 1 card to permanently gain System (starts in every opening hand)',
      affixTitle: 'Affix Sticker Lab',
      affixBtnTitle: 'Attach Affix',
      affixUsedSub: 'Used in this market',
      affixModalTitle: (name) => `Pick 1 Card for "${name}"`,
      affixModalSub: (desc) => `Permanent Affix · ${desc}`,
      affixEmptyDeck: 'No eligible cards can take this affix right now.',
      purgeUsedBadge: 'USED',
      purgeModalTitle: 'Choose a Prompt Card to Purge',
    },
    treasure: {
      topTitle: 'Supply Cache',
      unlockedLabel: 'Supply Unlocked',
      sealedLabel: 'Encrypted Manifest',
      sealedHeadline: '1 Free Random Plugin + Benchmark Gold',
      sealedDesc:
        'Click the supply crate or button below to unseal and equip immediately.',
      goldBonus: (n) => `+${n} Gold`,
      openedBanner: 'Supply Cache opened and added to your loadout!',
      freePluginBadge: 'FREE PLUGIN',
      allPluginsOwnedNote: 'All plugins collected! Bonus elite prompt card awarded:',
      openBtnTitle: 'Open Cache',
      openBtnSub: 'UNSEAL SUPPLY CRATE',
      returnBtnSub: 'RETURN TO ROUTE',
    },
    camp: {
      topTitle: 'Fine-Tune Bay',
      stabilityChip: 'Weight Stability',
      upgradableChip: 'Refinable Prompts',
      intro:
        'Mid-run calibration window open. Pick one of four: Full Fine-Tuning (heal), Prompt Tuning (upgrade), Pruning (remove for HP), or LoRA Tuning (draft).',
      restTitle: 'Full Tune',
      restDesc: 'Full-parameter recalibration and warm repair to restore lost HP.',
      restLockedByQuant: 'Locked',
      restBadge: (heal) => `+${heal} HP`,
      upgradeTitle: 'Prompt Tuning',
      upgradeDesc:
        'Apply Supervised Fine-Tuning (SFT) to boost a card’s damage, cost, or Deep Thought threshold.',
      upgradeBadgeAvailable: (count) => `${count} upgradable`,
      upgradeBadgeNone: 'None',
      pruneTitle: 'Pruning',
      pruneDesc: (cost) => `Remove 1 card from your deck to slim draws, losing ${cost} HP.`,
      pruneBadge: (cost) => `-${cost} HP · Remove 1`,
      pruneLockedBadge: () => `Not enough HP`,
      pruneLockedByVirus: 'Locked by Virus',
      pruneModalTitle: (cost) => `Pruning: Remove 1 Card (-${cost} HP)`,
      draftTitle: 'LoRA Tuning',
      draftDesc: 'Mount a low-rank adapter module to learn 1 new prompt card from 3 candidates.',
      draftBadge: 'Pick 1 of 3',
      draftModalTitle: 'LoRA Tuning: Choose 1 Prompt',
      draftModalSub: 'Pick 1 card to add to your deck, or close to choose another option',
      doneHeadline: 'Calibration complete—weights refreshed!',
      doneSub: 'Ready to advance into the next evaluation round.',
      upgradeModalTitle: 'Choose a Card to Refine (+)',
    },
    runEnd: {
      victoryBanner: 'BENCHMARK CLEARED // SOTA #1',
      defeatBanner: 'STATUS // MARKED DEPRECATED',
      victoryTitle: 'CROWNED SOTA #1',
      defeatTitle: 'MARKED DEPRECATED',
      victoryBody: (charName) =>
        `${charName} cleared all 3 benchmark Acts and the SOTA Singularity, claiming live SOTA #1!`,
      defeatBody: (charName, floorStr) =>
        `${charName} dropped offline on Round ${floorStr}—roll a fresh seed and challenge the next suite.`,
      statRounds: 'Rounds Cleared',
      statCardsPlayed: 'Cards Played',
      statEnemies: 'Units Defeated',
      statDamage: 'Damage Dealt',
      restartBtn: 'Reselect Model',
      submitScoreBtn: 'Submit to Leaderboard',
      viewLeaderboardBtn: 'Leaderboard',
      continueEndlessBtn: 'Continue Endless (LOOP 2) →',
      scoreLabel: 'Run Score',
    },
    identity: {
      linkAccount: 'Sign In',
      linkGithub: 'GitHub Sign In',
      linkGoogle: 'Google Sign In',
      githubBadge: 'GitHub',
      googleBadge: 'Google',
      guestBadge: 'Guest',
      chooseProviderHint: 'Choose sign-in provider (separate identity)',
      rerollBtn: 'Reroll',
      historyTitle: 'Previously used codenames (click to reuse)',
      historyEmpty: 'No history yet',
      logoutBtn: 'Sign Out',
      githubNotConfigured: 'GitHub OAuth secrets are not configured in this environment yet. Use Guest codename mode for now (set GITHUB_CLIENT_ID / SECRET in Wrangler to enable).',
      googleNotConfigured: 'Google OAuth secrets are not configured in this environment yet. Use Guest codename mode or GitHub login for now (set GOOGLE_CLIENT_ID / SECRET in Wrangler to enable).',
      currentTag: 'ACTIVE ✓',
      usedTimes: (n) => `${n} runs`,
      deleteCodenameTitle: 'Remove this codename',
      switchGuestBtn: 'Switch Guest',
      accountSectionTitle: 'Account & Guest ID',
    },
    modeSelect: {
      topTitle: 'MODE SELECT',
      subHeader: 'Select Evaluation Protocol',
      subHeaderEn: 'SELECT EVALUATION PROTOCOL',
      stdTitle: 'Standard Eval',
      stdDesc: 'Classic 3-Act run. Pick any model freely, draft builds, and beat the final benchmark boss.',
      stdCta: 'Choose Model',
      stdTag: 'CLASSIC',
      stdCleared: 'Clears',
      stdUnlocked: 'Unlocked',
      dailyTitle: 'Daily Benchmark',
      dailyDesc: 'Fresh shared map seed daily at UTC+8 00:00. Everyone runs the same random model, plugin, and 12-card deck.',
      dailyResetPrefix: 'Reset',
      dailyLoadoutLabel: "TODAY'S FIXED LOADOUT",
      dailyCharLabel: 'Model',
      dailyRelicLabel: 'Plugin',
      dailyDeckLabel: 'Deck',
      dailyDeckValue: (n) => `${n} Cards`,
      dailyParticipants: 'Players',
      dailyClearRate: 'Clear Rate',
      dailyMyBest: 'My Best',
      dailyStartCta: 'Start Daily',
      dailyBoardCta: 'Daily Rank',
      endlessTitle: 'Endless Stress',
      endlessDesc: 'After Act 3, loop infinitely into Act 4+. Enemy stats scale endlessly each cycle.',
      endlessBestLabel: 'Personal Best',
      endlessBestScore: 'Best Score',
      endlessStartCta: 'Select & Push',
      endlessBoardCta: 'Endless Rank',
      protocolFooter: 'PROTOCOL // Guest codenames are reusable · Link GitHub or Google for real ID & cross-device sync',
      inspectDailyDeckTitle: 'Daily Challenge · Starting Deck (12 Cards)',
    },
    leaderboard: {
      topTitle: 'EVAL LEADERBOARD',
      tabToday: (md) => `Today ${md}`,
      tabYesterday: 'Yesterday',
      tabHistory: 'Archive',
      tabEndless: 'Endless Rank',
      recordsSuffix: (total, clears, rate) => `${total} runs · ${clears} clears · ${rate}%`,
      endlessSummary: (total) => `${total} endless records`,
      colRank: 'RANK',
      colPlayer: 'PLAYER / IDENTITY',
      colStatus: 'STATUS',
      colTurnsTime: 'TURNS / TIME',
      colScore: 'SCORE',
      statusClear: 'CLEAR',
      statusFailed: (act, floor) => `KO A${act}·F${floor}`,
      meTag: 'ME',
      emptyState: 'No runs recorded yet. Claim #1!',
      submitHeader: 'SUBMIT RECORD',
      submitScoreLabel: 'Run Score',
      newBestTag: 'NEW BEST',
      guestSectionTitle: 'A. Quick Submit (Guest)',
      guestZeroRiskBadge: 'Zero Friction',
      guestHistoryHint: 'Recent codenames (click to reuse)',
      submitGuestCta: 'Submit with Codename',
      orDivider: 'OR // CUSTOM ID',
      githubSectionTitle: 'B. Sign In (GitHub / Google)',
      linkGithubSubmitCta: 'Link GitHub & Submit',
      linkGoogleSubmitCta: 'Link Google & Submit',
      submitGithubCta: (login) => `Submit as @${login}`,
      submitAccountCta: (displayName) => `Submit as ${displayName}`,
      githubPerks: [
        'Display your real GitHub / Google ID with verified badge',
        'Sync best runs across devices seamlessly',
        'Automatically carries over your pending score',
      ],
      submittedImproved: (rank, attempts) => `New personal best! Rank #${rank} (${attempts} attempts)`,
      submittedKeptBest: (rank, attempts) => `Run logged. Kept higher rank #${rank} (${attempts} attempts)`,
      submittedError: (err) => `Submit failed: ${err}`,
      attemptsLabel: (n) => `Attempt #${n}`,
      deckHeader: (total, upgraded) => `DECK (${total} · +${upgraded})`,
      elitesLabel: (n) => `Elites ×${n}`,
      hpLeftLabel: (hp, maxHp) => `HP ${hp}/${maxHp}`,
      closeHistory: 'Close',
    },
    coop: {
      lobbyTitle: 'CO-OP LOBBY',
      joinTitle: 'Join by Room Code',
      joinSub: 'JOIN BY ROOM CODE',
      joinBtn: 'Enter →',
      joinInvalid: 'Enter a valid room code (e.g. EV4092)',
      joinNotFound: 'Room not found or already closed',
      createTitle: 'Create Co-op Room',
      visibilityPublic: 'Public (Listed in Lobby)',
      visibilityPrivate: 'Private',
      createBtn: '+ Create & Pick Model →',
      publicRoomsTitle: 'PUBLIC ROOMS',
      refreshBtn: 'Refresh',
      emptyRooms: 'No public staging rooms right now. Create one!',
      enterRoomBtn: 'Enter →',
      roomCodeLabel: 'ROOM',
      copyInvite: 'Copy',
      copied: 'Copied',
      exitRoom: 'Leave Room',
      allowSameChar: 'MULTI-DEEPSEEK OK',
      squadLabel: (cur, max) => `SQUAD ${cur}/${max}`,
      readyBtn: 'Lock & Ready',
      unreadyBtn: 'Ready · Cancel',
      hostStartBtn: (ready, total) => `Host Start (${ready}/${total}) →`,
      waitingHost: 'Waiting for host…',
      statusSelecting: 'Picking…',
      statusReady: 'Ready ✓',
      statusEmpty: '+ Open',
      queueHeader: (n) => `PLAY QUEUE // FIFO (${n})`,
      triggeringTag: 'LIVE',
      assistBtn: 'Shield +8',
      rebootBtn: 'Reboot',
      endTurnDone: (done, total) => `${done}/${total} DONE`,
      endTurnBtn: 'END TURN',
      cancelWaitBtn: 'CANCEL WAIT',
      endedBadge: 'DONE',
      actingBadge: 'ACTING',
      mapVoteHint: 'Vote next node · Unanimous enters automatically',
      hostDepartBtn: 'Host Depart →',
      waitingTeammatesNode: (done, total) => `Ready · Waiting (${done}/${total})…`,
      finishNodeBtn: 'Ready for Squad',
      returnToRoomBtn: 'Back to Staging',
      statusStaging: 'Staging',
      statusWaiting: 'Waiting',
      targetAll: 'ALL',
      quickPingTitle: 'PING',
    },
    career: {
      sectionTitle: 'Career Stats & Cloud Save',
      sectionHintSynced: 'SYNCED // OAUTH',
      sectionHintLocal: 'LOCAL ONLY // GUEST',
      statClears: 'Clears',
      statRuns: 'Total Runs',
      statEnemies: 'Enemies',
      statGold: 'Gold Earned',
      statCards: 'Cards Gained',
      statDamage: 'Total Damage',
      uploadSaveBtn: 'Upload Cloud Save',
      uploadingBtn: 'Syncing…',
      uploadSuccess: 'Cloud save uploaded',
      uploadFailed: 'Sync failed, try again later',
      loadSaveBtn: 'Resume Cloud Save',
      loadingBtn: 'Loading…',
      cloudSaveReady: (act, floor, deckCount) =>
        `Cloud Save: Act ${act} · Floor ${floor} · ${deckCount} cards`,
      syncHintGuest: 'Sign in with GitHub or Google to sync career stats and cloud saves across devices, or switch guest codenames anytime.',
      savingExit: 'Syncing…',
    },
    legal: {
      sectionTitle: 'Legal & Notices',
      modalTitle: 'Terms, Privacy & Copyright',
      modalSubtitle: 'LEGAL // PRIVACY // COPYRIGHT',
      tabTerms: 'Terms of Use',
      tabPrivacy: 'Privacy & Cookies',
      tabCopyright: 'Disclaimer & IP',
      cookieTitle: 'Cookies & Local Storage:',
      cookieBody:
        'This site only uses strictly necessary HttpOnly session cookies for Google / GitHub login and localStorage for game progress. No advertising or tracking cookies are used.',
      cookiePolicyLink: 'Terms & Privacy',
      cookieEssentialBtn: 'Essential Only',
      cookieAcceptBtn: 'Accept & Continue',
      termsSections: [
        {
          heading: '1. Nature of Service',
          body: 'EVAL ∞ (OpenCard) is a free, open-source, non-commercial web roguelike deckbuilder hosted on Cloudflare Workers for entertainment and technical exchange.',
        },
        {
          heading: '2. Accounts & Fair Play',
          body: 'You may play as an anonymous guest or sign in via Google / GitHub OAuth to sync leaderboard records, career stats, and manual/exit cloud saves. Automated abuse or API tampering is prohibited.',
        },
        {
          heading: '3. Availability & Saves',
          body: 'Features may evolve or pause during updates or free-tier maintenance. Cloud saves are provided as a convenience backup rather than guaranteed permanent storage.',
        },
      ],
      privacySections: [
        {
          heading: '1. Data We Process',
          body: 'As a guest, run saves, language preference, and cookie consent remain strictly in your browser localStorage. When signed in via Google / GitHub, we store only your public display name, avatar URL, provider ID, submitted leaderboard scores, aggregated career stats, and explicit cloud saves.',
        },
        {
          heading: '2. Cookie Policy',
          body: 'Only strictly necessary HttpOnly cookies (opencard_session and OAuth CSRF cookie opencard_oauth_state) are set to support authentication. We do not use third-party analytics, advertising, or cross-site tracking cookies.',
        },
        {
          heading: '3. Security & Removal',
          body: 'Cloud data is stored on Cloudflare D1. You may sign out or clear browser storage anytime. To request deletion of cloud records, open an issue in the repository.',
        },
      ],
      copyrightSections: [
        {
          heading: '1. Third-Party Trademarks & Non-Affiliation',
          body: 'References to AI models and tech brands (DeepSeek, GPT / OpenAI, Claude / Anthropic, Gemini / Google, Grok / xAI, Kimi / Moonshot, Qwen / Alibaba, GitHub, etc.) remain the property of their respective owners. This is an unofficial parody / fan-made project with no affiliation, endorsement, or sponsorship from those companies.',
        },
        {
          heading: '2. Open-Source Copyright',
          body: 'Source code and original game systems are hosted at https://github.com/heshengtao/opencard . Please comply with the repository license when reusing or redistributing.',
        },
        {
          heading: '3. AS-IS Warranty Disclaimer',
          body: 'This game is provided "AS IS" without warranties of any kind. To the fullest extent permitted by law, the maintainers are not liable for any direct or indirect damages arising from outages, browser incompatibilities, or lost saves.',
        },
      ],
    },
  },
};
