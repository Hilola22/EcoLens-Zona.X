import { Language } from '../types/forest';

export interface AppTranslation {
  appName: string;
  tagline: string;
  pilotBadge: string;
  demoBanner: string;
  realModeBadge: string;
  notAvailable: string;
  nav: {
    overview: string;
    monitoring: string;
    inspectors: string;
    inspections: string;
    ai_advisor: string;
    reports: string;
    settings: string;
    incidents: string;
    priorities: string;
    analytics: string;
    validation: string;
  };
  topbar: {
    allRegions: string;
    bostanlyk: string;
    zaamin: string;
    period: string;
    dataSource: string;
    notifications: string;
    noNotifications: string;
    inspectorRole: string;
    markRead: string;
  };
  kpi: {
    monitoredArea: string;
    forestCovered: string;
    detectedLoss: string;
    incidentsCount: string;
    highPriority: string;
    completedInspections: string;
  };
  causes: {
    possible_logging: string;
    possible_wildfire: string;
    possible_construction: string;
    possible_natural_degradation: string;
    unknown: string;
  };
  statuses: {
    pending: string;
    assigned: string;
    in_progress: string;
    verified_forest_loss: string;
    false_alert: string;
    completed: string;
  };
  priorities: {
    high: string;
    medium: string;
    low: string;
    incomplete: string;
  };
  availability: {
    available: string;
    field_duty: string;
    busy: string;
    off_duty: string;
  };
  common: {
    hectares: string;
    viewBeforeAfter: string;
    openDetail: string;
    exportGeoJson: string;
    assignInspection: string;
    copyCoordinates: string;
    copied: string;
    methodology: string;
    searchPlaceholder: string;
    resetFilters: string;
    tableView: string;
    cardView: string;
    backToList: string;
    cancel: string;
    close: string;
    all: string;
    overdue: string;
    demoData: string;
    unavailable: string;
    technicalDetails: string;
  };
  roles: {
    government: string;
    inspector: string;
  };
  inspectorNav: {
    inspector_dashboard: string;
    inspector_tasks: string;
    inspector_map: string;
    inspector_reports: string;
    inspector_profile: string;
  };
  workflowStages: {
    detected: string;
    assigned: string;
    accepted: string;
    in_progress: string;
    report_submitted: string;
    approved: string;
    revision_required: string;
    completed: string;
  };
  mapUi: {
    forestMap: string;
    satelliteMap: string;
    terrainMap: string;
    standardMap: string;
    ndviMap: string;
    compareYears: string;
    singleView: string;
    syncedViewsLabel: string;
    legendTitle: string;
    treeCover: string;
    grassland: string;
    waterBodies: string;
    bareLand: string;
    ndviHighVeg: string;
    ndviModerateVeg: string;
    ndviLowBare: string;
    historicalLoss: string;
    inspectionLocations: string;
    activeTasksLegend: string;
    completedInspectionsLegend: string;
    newReportsLegend: string;
    waterReferenceLabel: string;
    districtBoundary: string;
    worldCoverLayerLabel: string;
    sentinelCompositeNotice: string;
    sentinel2020Notice: string;
    ndvi2021Notice: string;
    ndvi2020Notice: string;
    ndviVisualOnlyDisclaimer: string;
    standardLayerLabel: string;
    terrainLayerLabel: string;
    terrascopeFallback: string;
    terrainFallback: string;
    retryLayer: string;
    datasetYearLabel: string;
    resolutionLabel: string;
    sourceLabel: string;
    attributionLabel: string;
    openDetailsAction: string;
    openAdvisorAction: string;
    zoomIn: string;
    zoomOut: string;
    resetView: string;
    layers: string;
    fullscreen: string;
    polygonsCount: string;
    exitCompareLabel: string;
    compareDisclaimer: string;
    annualTagShort: string;
    osmFallbackBadge: string;
    lossTimelineLabel: string;
    allYearsShort: string;
    detailsPanelTitle: string;
    showDetailsPanel: string;
    hideDetailsPanel: string;
    dragToCompareHint: string;
    measureTool: string;
    searchPolygonsPlaceholder: string;
  };
  overviewUi: {
    welcomeTitle: string;
    welcomeSubtitle: string;
    openMonitoring: string;
    mappedLossLabel: string;
    mappedPolygonsLabel: string;
    assignedInspectorsLabel: string;
    activeInspectionsLabel: string;
    lossSub: string;
    polygonsSub: string;
    inspectorsSub: string;
    activeSub: string;
    districtMapTitle: string;
    districtMapHint: string;
    annualChartTitle: string;
    annualChartSub: string;
    recentAssignmentsTitle: string;
    viewAllWorkflow: string;
    inspectorAvailabilityTitle: string;
    viewAllInspectors: string;
    noAssignments: string;
  };
  monitoringUi: {
    title: string;
    subtitle: string;
    kpiLoss: string;
    kpiPolygons: string;
    kpiDataset: string;
    yearFilterLabel: string;
    allYears: string;
    selectPolygonPrompt: string;
    selectPolygonSub: string;
    selectedPolygonTitle: string;
    observationYear: string;
    areaLabel: string;
    coordinatesLabel: string;
    sourceLabel: string;
    inspectionStatusLabel: string;
    notAssignedYet: string;
    assignInspectorBtn: string;
    annualStatsTitle: string;
    annualStatsSub: string;
    barClickHint: string;
    noPolygonsForYear: string;
    historicalNoticeTitle: string;
    historicalNoticeBody: string;
    polygonsListTitle: string;
    analyzeBtn: string;
    smartAnalysisTitle: string;
    smartAnalysisSub: string;
    evidenceCompletenessLabel: string;
    scientificAccuracyLabel: string;
    checksSectionTitle: string;
    recommendationSectionTitle: string;
    statusPassed: string;
    statusFailed: string;
    statusUnavailable: string;
    statusComingSoon: string;
    closeAnalysis: string;
    verifiedLabel: string;
    resultLabel: string;
    sourceShortLabel: string;
    accuracyMetricLabel: string;
    precisionMetricLabel: string;
    recallMetricLabel: string;
    f1MetricLabel: string;
    awaitingValidationBadge: string;
    notDetectionAccuracyNote: string;
    aiAdvisorBtn: string;
  };
  inspectorsUi: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    allAvailability: string;
    districtLabel: string;
    activeAssignments: string;
    completedInspections: string;
    viewProfile: string;
    assignTask: string;
    demoProfileNote: string;
    emptyState: string;
    profileModalTitle: string;
    phoneLabel: string;
    assignmentHistory: string;
    noHistory: string;
  };
  reportsUi: {
    title: string;
    subtitle: string;
    summaryTitle: string;
    historicalRefNote: string;
    exportGeoJsonTitle: string;
    exportGeoJsonSub: string;
    exportCsvTitle: string;
    exportCsvSub: string;
    exportAnnualCsvTitle: string;
    exportAnnualCsvSub: string;
    printReportTitle: string;
    printReportSub: string;
    annualBreakdownTitle: string;
    yearCol: string;
    polygonsCol: string;
    areaCol: string;
    shareCol: string;
    validationTitle: string;
    validationSub: string;
    validationNotValidated: string;
    validationTargetMet: string;
    sampleCount: string;
    precision: string;
    recall: string;
    f1Score: string;
    confusionMatrix: string;
    importValidation: string;
    loadDemoValidation: string;
    exportValidationCsv: string;
    methodologyTitle: string;
    openMethodologyBtn: string;
    limitationsTitle: string;
    limitationsBody: string;
    geotiffArchiveTitle: string;
    geotiffArchiveSub: string;
    stageGeotiff: string;
    noGeotiff: string;
  };
  settingsUi: {
    title: string;
    subtitle: string;
    appearanceTitle: string;
    languageLabel: string;
    themeLabel: string;
    lightMode: string;
    darkMode: string;
    dataModeTitle: string;
    dataModeSub: string;
    realModeTitle: string;
    realModeSub: string;
    demoModeTitle: string;
    demoModeSub: string;
    resetDemoBtn: string;
    geeToolsTitle: string;
    geeToolsSub: string;
    downloadGeeScript: string;
    openGeeEditor: string;
    importGeoJsonLabel: string;
    importMetadataLabel: string;
    importInspectorsLabel: string;
    thresholdsTitle: string;
    ndviThresholdLabel: string;
    mmuLabel: string;
    cloudMaxLabel: string;
    resetDefaults: string;
  };
  workflowUi: {
    sharedLocalBanner: string;
    demoRecordBadge: string;
    historicalObservationBadge: string;
    historicalObservationNote: string;
    selectPolygonLabel: string;
    areaLabel: string;
    yearLabel: string;
    coordinatesLabel: string;
    dataSourceLabel: string;
    priorityLabel: string;
    deadlineLabel: string;
    instructionsLabel: string;
    dispatchButton: string;
    acceptTask: string;
    startInspection: string;
    submitReport: string;
    viewOnMap: string;
    openDirections: string;
    uploadPhotos: string;
    inspectionNotesLabel: string;
    observedCauseLabel: string;
    verificationDecisionLabel: string;
    confirmLossOption: string;
    rejectLossOption: string;
    followUpOption: string;
    causeLogging: string;
    causeFire: string;
    causeConstruction: string;
    causeNatural: string;
    causeUnknown: string;
    approveReport: string;
    requestAnotherInspection: string;
    reviewNotesPlaceholder: string;
    taskMonitoringTab: string;
    assignInspectorTab: string;
    submittedReportsTab: string;
    inspectorManagementTab: string;
    fieldLogTab: string;
    photosStoredIdbNote: string;
    activeTasksMetric: string;
    inspectorCol: string;
    statusCol: string;
    actionsCol: string;
    reassignBtn: string;
    reviewBtn: string;
    selectInspectorStep: string;
    recommendedMatch: string;
    localOnlyInspectorNote: string;
    myReportsSubmitTab: string;
    myReportsHistoryTab: string;
    notificationsTitle: string;
    markAllRead: string;
    noNotifications: string;
    noActiveTasks: string;
    selectTaskLabel: string;
    notesPlaceholder: string;
  };
  aiAdvisorUi: {
    pageTitle: string;
    pageSubtitle: string;
    areaSelectorLabel: string;
    searchAreaPlaceholder: string;
    polygonsGroupLabel: string;
    clustersGroupLabel: string;
    analyzeBtn: string;
    analyzingBtn: string;
    refreshBtn: string;
    geminiActiveBadge: string;
    fallbackBadge: string;
    notGeneratedYet: string;
    notGeneratedHint: string;
    honestyBannerTitle: string;
    honestyBannerBody: string;
    verifiedFactsTitle: string;
    calculatedEstimatesTitle: string;
    aiRecommendationsTitle: string;
    missingDataTitle: string;
    suitabilityTitle: string;
    suitabilityPrerequisites: string;
    restorationTitle: string;
    spacingLabel: string;
    effectiveAreaShareLabel: string;
    mortalityBufferLabel: string;
    baseSeedlingsLabel: string;
    bufferSeedlingsLabel: string;
    totalSeedlingsLabel: string;
    speciesTitle: string;
    seasonAndMaintenanceTitle: string;
    waterLandTitle: string;
    waterFeatureCol: string;
    distanceCol: string;
    referenceTypeCol: string;
    nearestRoadLabel: string;
    irrigationTierLabel: string;
    tierLow: string;
    tierModerate: string;
    tierHigh: string;
    soilAndSlopeLabel: string;
    preventionTitle: string;
    monitoringCol: string;
    measuresCol: string;
    verificationCol: string;
    assignInspectorCta: string;
    budgetTitle: string;
    budgetSub: string;
    resetPricesBtn: string;
    unitPriceLabels: {
      seedling: string;
      planting: string;
      irrigation: string;
      transport: string;
      maintenance: string;
      years: string;
      survey: string;
    };
    expenseItemCol: string;
    formulaCol: string;
    subtotalCol: string;
    totalBudgetLabel: string;
    costPerHaLabel: string;
    envDevTitle: string;
    benefitsTitle: string;
    actionPlanTitle: string;
    shortTermLabel: string;
    mediumTermLabel: string;
    longTermLabel: string;
    caveatsTitle: string;
    chatTitle: string;
    chatSub: string;
    chatPlaceholder: string;
    chatSendBtn: string;
    chatEmpty: string;
    suggestedQuestionsLabel: string;
    suggestedQuestions: string[];
    futureModulesTitle: string;
    futureModulesSub: string;
    comingSoonLabel: string;
      futureModules: {
        forest_loss_prediction: { title: string; desc: string };
        satellite_image_analysis: { title: string; desc: string };
        inspection_report_analysis: { title: string; desc: string };
        environmental_report_generation: { title: string; desc: string };
        inspector_assignment_assistant: { title: string; desc: string };
      };
  };
  inspectorPortal: {
    localMvpDisclosure: string;
    assignedTerritoryLabel: string;
    territoryPolygonsLabel: string;
    territoryRestrictedHint: string;
    newIssueBtn: string;
    newIssueTitle: string;
    newIssueSubtitle: string;
    submitIssueTab: string;
    mySubmittedIssuesTab: string;
    issueCategoryLabel: string;
    issueCategories: {
      deforestation: string;
      illegal_logging: string;
      fire: string;
      construction: string;
      degradation: string;
    };
    urgencyLabel: string;
    urgencyLevels: {
      low: string;
      medium: string;
      high: string;
      critical: string;
    };
    observedDateLabel: string;
    pickLocationLabel: string;
    pickLocationHint: string;
    outsideTerritoryError: string;
    useSectorCenterBtn: string;
    descriptionLabel: string;
    descriptionPlaceholder: string;
    envRecommendationLabel: string;
    envRecommendationPlaceholder: string;
    visitedDateLabel: string;
    suspectedUnverifiedNotice: string;
    submitIssueBtn: string;
    issueSubmittedSuccess: string;
    reportStatuses: {
      pending_review: string;
      evidence_requested: string;
      verified_issue: string;
      rejected: string;
      follow_up_assigned: string;
    };
    addMoreEvidenceTitle: string;
    additionalNotesPlaceholder: string;
    submitAdditionalEvidenceBtn: string;
    noSubmittedReports: string;
    taskCompletedHistoryTab: string;
    gamificationTitle: string;
    pointsUnit: string;
    totalPointsLabel: string;
    completedTasksLabel: string;
    verifiedDiscoveriesLabel: string;
    acceptedRecsLabel: string;
    pointsOnlyAfterGovNote: string;
    pointsRulesTitle: string;
    pointsHistoryTitle: string;
    noPointsYet: string;
    verifiedByLabel: string;
    comingSoonRewardsTitle: string;
    comingSoonRewardsSub: string;
    comingSoonBadge: string;
    rewardTitles: {
      districtCommendation: string;
      fieldGearGrant: string;
      trainingFellowship: string;
      annualEcoAward: string;
    };
    pointEvents: {
      approved_task: string;
      on_time_completion: string;
      verified_new_issue: string;
      quality_evidence: string;
      accepted_recommendation: string;
      verified_prevention: string;
    };
    govDirectoryTab: string;
    govIncomingTab: string;
    govIncomingReportsTitle: string;
    govTaskReportsTitle: string;
    approveVerifyBtn: string;
    rejectBtn: string;
    requestMoreEvidenceBtn: string;
    createFollowUpBtn: string;
    followUpFormTitle: string;
    grantQualityEvidenceLabel: string;
    acceptRecommendationLabel: string;
    grantVerifiedPreventionLabel: string;
    followUpCreatedSuccess: string;
    noIncomingReports: string;
    territoryPolygonsListTitle: string;
    reportIssueHereBtn: string;
  };
}

export const TRANSLATIONS: Record<Language, AppTranslation> = {
  uz: {
    appName: 'EcoLens',
    tagline: 'See the change. Protect the future.',
    pilotBadge: 'Bo‘stonliq tumani — Pilot hudud',
    demoBanner:
      'DEMO MA’LUMOT REJIMI — Sinov uchun namunaviy ma’lumotlar ko‘rsatilmoqda.',
    realModeBadge: 'Haqiqiy ma’lumot',
    notAvailable: 'Mavjud emas',
    nav: {
      overview: 'Umumiy ko‘rinish',
      monitoring: 'O‘rmon monitoringi',
      inspectors: 'Inspektorlar',
      inspections: 'Dala tekshiruvlari',
      ai_advisor: 'AI Tavsiyalari',
      reports: 'Hisobotlar',
      settings: 'Sozlamalar',
      incidents: 'O‘rmon monitoringi',
      priorities: 'Dala tekshiruvlari',
      analytics: 'Hisobotlar',
      validation: 'Hisobotlar',
    },
    topbar: {
      allRegions: 'Bo‘stonliq tumani',
      bostanlyk: 'Bo‘stonliq tumani — Pilot hudud',
      zaamin: 'Bo‘stonliq tumani',
      period: 'Kuzatuv davri',
      dataSource: 'Ma’lumot rejimi',
      notifications: 'Bildirishnomalar',
      noNotifications: 'Yangi bildirishnomalar yo‘q.',
      inspectorRole: 'Davlat o‘rmon nazorati',
      markRead: 'O‘qilgan deb belgilash',
    },
    kpi: {
      monitoredArea: 'Kuzatuv hududi',
      forestCovered: 'O‘rmon qoplami',
      detectedLoss: 'Tarixiy daraxt qoplami yo‘qotilishi',
      incidentsCount: 'Xaritalangan poligonlar',
      highPriority: 'Yuqori ustuvor holatlar',
      completedInspections: 'Yakunlangan tekshiruvlar',
    },
    causes: {
      possible_logging: 'Daraxt kesish ehtimoli',
      possible_wildfire: 'Yong‘in ehtimoli',
      possible_construction: 'Qurilish sababli yo‘qotish',
      possible_natural_degradation: 'Tabiiy degradatsiya',
      unknown: 'Noma’lum',
    },
    statuses: {
      pending: 'Kutilmoqda',
      assigned: 'Biriktirilgan',
      in_progress: 'Jarayonda',
      verified_forest_loss: 'Tasdiqlangan yo‘qotish',
      false_alert: 'Yo‘qotish tasdiqlanmadi',
      completed: 'Yakunlangan',
    },
    priorities: {
      high: 'Yuqori',
      medium: 'O‘rta',
      low: 'Past',
      incomplete: 'Belgilanmagan',
    },
    availability: {
      available: 'Tayyor',
      field_duty: 'Dala safarida',
      busy: 'Band',
      off_duty: 'Dam olishda',
    },
    common: {
      hectares: 'ga',
      viewBeforeAfter: 'Oldin / Keyin',
      openDetail: 'Batafsil',
      exportGeoJson: 'GeoJSON eksport',
      assignInspection: 'Inspektor biriktirish',
      copyCoordinates: 'Koordinatani nusxalash',
      copied: 'Nusxalandi',
      methodology: 'Metodologiya',
      searchPlaceholder: 'Qidirish...',
      resetFilters: 'Tozalash',
      tableView: 'Jadval',
      cardView: 'Kartalar',
      backToList: 'Orqaga',
      cancel: 'Bekor qilish',
      close: 'Yopish',
      all: 'Barchasi',
      overdue: 'Kechikkan',
      demoData: 'Demo ma’lumot',
      unavailable: 'Mavjud emas',
      technicalDetails: 'Texnik tafsilotlar',
    },
    roles: {
      government: 'Davlat',
      inspector: 'Inspektor',
    },
    inspectorNav: {
      inspector_dashboard: 'Umumiy ko‘rinish',
      inspector_tasks: 'Topshiriqlarim',
      inspector_map: 'Mening hududim',
      inspector_reports: 'Yangi xabar',
      inspector_profile: 'Profilim',
    },
    workflowStages: {
      detected: 'Aniqlangan',
      assigned: 'Biriktirilgan',
      accepted: 'Qabul qilingan',
      in_progress: 'Jarayonda',
      report_submitted: 'Hisobot yuborilgan',
      approved: 'Tasdiqlangan',
      revision_required: 'Qayta tekshiruv so‘ralgan',
      completed: 'Tasdiqlangan',
    },
    mapUi: {
      forestMap: 'O‘rmon',
      satelliteMap: 'Sun’iy yo‘ldosh',
      terrainMap: 'Relyef',
      standardMap: 'Standart',
      ndviMap: 'NDVI',
      compareYears: '2020 | 2021',
      singleView: 'Yagona ko‘rinish',
      syncedViewsLabel: 'Sinxron 2020 ↔ 2021',
      legendTitle: 'Shartli belgilar',
      treeCover: 'O‘rmon qoplami',
      grassland: 'Yaylov va o‘tloq',
      waterBodies: 'Suv havzalari',
      bareLand: 'Tog‘lar va ochiq yerlar',
      ndviHighVeg: 'Yuqori o‘simlik indeksi (NDVI)',
      ndviModerateVeg: 'O‘rta o‘simlik qoplami',
      ndviLowBare: 'Past NDVI / ochiq yer / suv',
      historicalLoss: 'Tarixiy yo‘qotish (2018–2025)',
      inspectionLocations: 'Dala tekshiruvi joylari',
      activeTasksLegend: 'Faol vazifalar',
      completedInspectionsLegend: 'Bajarilgan tekshiruvlar',
      newReportsLegend: 'Yangi xabarlar',
      waterReferenceLabel: 'Suv manbasi (tayanch)',
      districtBoundary: 'Bo‘stonliq tumani chegarasi',
      worldCoverLayerLabel: 'ESA WorldCover 2021 (v2) · 10 m',
      sentinelCompositeNotice:
        'Sentinel-2 RGB 2021 yillik kompozit (10 m) — jonli tasvir emas',
      sentinel2020Notice:
        'Sentinel-2 RGB 2020 yillik kompozit (10 m) — jonli tasvir emas',
      ndvi2021Notice: 'Sentinel-2 NDVI 2021 yillik kompozit (10 m)',
      ndvi2020Notice: 'Sentinel-2 NDVI 2020 yillik kompozit (10 m)',
      ndviVisualOnlyDisclaimer:
        'Faqat vizual ma’lumot: NDVI qatlami mustaqil o‘rmon yo‘qotishini aniqlamaydi.',
      standardLayerLabel: 'OpenStreetMap standart xaritasi',
      terrainLayerLabel: 'OpenTopoMap relyef qatlami · OpenStreetMap',
      terrascopeFallback:
        'Terrascope WMS qatlami mavjud emas — OpenStreetMap zaxira xaritasi faol.',
      terrainFallback:
        'Relyef xaritasi yuklanmadi — OpenStreetMap zaxira xaritasiga o‘tildi.',
      retryLayer: 'Qayta urinish',
      datasetYearLabel: 'Yil',
      resolutionLabel: 'Aniqlik',
      sourceLabel: 'Manba',
      attributionLabel: 'Atributsiya',
      openDetailsAction: 'Monitoringda ochish',
      openAdvisorAction: 'AI tavsiyalari',
      zoomIn: 'Yaqinlashtirish',
      zoomOut: 'Uzoqlashtirish',
      resetView: 'Chegaraga moslash',
      layers: 'Qatlamlar',
      fullscreen: 'To‘liq ekran',
      polygonsCount: 'poligon',
      exitCompareLabel: 'Taqqoslashni yopish',
      compareDisclaimer:
        '2020 va 2021 yillik kompozitlar (faqat vizual kontekst — hodisaga oid Oldin/Keyin dalili emas).',
      annualTagShort: 'yillik kompozit · 10 m',
      osmFallbackBadge: 'OpenStreetMap (Zaxira)',
      lossTimelineLabel: 'Tarixiy yo‘qotish',
      allYearsShort: 'Barchasi',
      detailsPanelTitle: 'Poligon tafsilotlari',
      showDetailsPanel: 'Tafsilotlar',
      hideDetailsPanel: 'Panelni yopish',
      dragToCompareHint: '2020 va 2021 qatlamlarini taqqoslash uchun suring',
      measureTool: 'O‘lchash',
      searchPolygonsPlaceholder: 'ID yoki yil bo‘yicha qidirish...',
    },
    overviewUi: {
      welcomeTitle: 'Bo‘stonliq tumani o‘rmon monitoringi',
      welcomeSubtitle:
        'Hansen GFC v1.13 tarixiy daraxt qoplami yo‘qotish kuzatuvlari va dala tekshiruvlari boshqaruvi (2018–2025).',
      openMonitoring: 'Monitoring xaritasini ochish',
      mappedLossLabel: 'Tarixiy daraxt yo‘qotilishi',
      mappedPolygonsLabel: 'Xaritalangan poligonlar',
      assignedInspectorsLabel: 'Biriktirilgan inspektorlar',
      activeInspectionsLabel: 'Faol tekshiruvlar',
      lossSub: 'Hansen GFC v1.13 · 2018–2025',
      polygonsSub: 'Bo‘stonliq tumani chegarasida',
      inspectorsSub: 'Bo‘stonliq hududi bo‘yicha (Demo ro‘yxat)',
      activeSub: 'Biriktirilgan va jarayondagi vazifalar',
      districtMapTitle: 'Bo‘stonliq tumani interaktiv xaritasi',
      districtMapHint: 'Batafsil ko‘rish uchun qizil poligonni tanlang',
      annualChartTitle: 'Yillik daraxt qoplami yo‘qotilishi (2018–2025)',
      annualChartSub: 'Gektar hisobida · Hansen GFC v1.13',
      recentAssignmentsTitle: 'So‘nggi dala topshiriqlari',
      viewAllWorkflow: 'Barcha tekshiruvlar',
      inspectorAvailabilityTitle: 'Inspektorlar holati',
      viewAllInspectors: 'Barcha inspektorlar',
      noAssignments: 'Hozircha dala topshiriqlari biriktirilmagan.',
    },
    monitoringUi: {
      title: 'O‘rmon monitoringi',
      subtitle: 'Bo‘stonliq tumani — Pilot hudud · Hansen GFC v1.13 (Landsat, ~30 m)',
      kpiLoss: 'Tarixiy yo‘qotish maydoni',
      kpiPolygons: 'Yo‘qotish poligonlari',
      kpiDataset: 'Ma’lumot manbai',
      yearFilterLabel: 'Yil bo‘yicha filtrlash',
      allYears: 'Barchasi (2018–2025)',
      selectPolygonPrompt: 'Xaritadan qizil poligonni tanlang',
      selectPolygonSub:
        'Kuzatuv yili, maydoni, koordinatalari va inspektor biriktirish uchun Bo‘stonliq tumanidagi istalgan poligonni bosing.',
      selectedPolygonTitle: 'Tanlangan poligon tafsilotlari',
      observationYear: 'Kuzatuv yili',
      areaLabel: 'Maydon (gektar)',
      coordinatesLabel: 'Koordinatalar',
      sourceLabel: 'Ma’lumot manbai',
      inspectionStatusLabel: 'Dala tekshiruvi holati',
      notAssignedYet: 'Tekshiruv biriktirilmagan',
      assignInspectorBtn: 'Inspektor biriktirish',
      annualStatsTitle: 'Yillik yo‘qotish statistikasi (2018–2025)',
      annualStatsSub: 'Yil ustunini bosish orqali poligonlarni filtrlang',
      barClickHint: 'Filtr uchun ustunni bosing',
      noPolygonsForYear: 'Tanlangan yil uchun xaritalangan poligon topilmadi.',
      historicalNoticeTitle: 'Tarixiy kuzatuv ma’lumoti',
      historicalNoticeBody:
        'Bu poligonlar tashqi Hansen Global Forest Change v1.13 (~30 m) tarixiy ma’lumotlar bazasidan olingan bo‘lib, yangi noqonuniy kesish hodisasi yoki mustaqil tasdiqlangan natija emas.',
      polygonsListTitle: 'Poligonlar ro‘yxati',
      analyzeBtn: 'Aqlli tahlil',
      smartAnalysisTitle: 'Aqlli o‘rmon tahlili',
      smartAnalysisSub: '13 ta deterministik tekshiruv · Haqiqiy ma’lumotlar',
      evidenceCompletenessLabel: 'Dalillar to‘liqligi',
      scientificAccuracyLabel: 'Ilmiy aniqlik',
      checksSectionTitle: 'Batafsil tekshiruvlar (13)',
      recommendationSectionTitle: 'Yakuniy tavsiya',
      statusPassed: 'O‘tdi',
      statusFailed: 'Xato',
      statusUnavailable: 'Mavjud emas',
      statusComingSoon: 'Tez kunda',
      closeAnalysis: 'Yopish',
      verifiedLabel: 'Tekshirildi',
      resultLabel: 'Natija',
      sourceShortLabel: 'Manba',
      accuracyMetricLabel: 'Aniqlik',
      precisionMetricLabel: 'Precision',
      recallMetricLabel: 'Recall',
      f1MetricLabel: 'F1-ball',
      awaitingValidationBadge: 'Validatsiya kutilmoqda',
      notDetectionAccuracyNote: 'Aniqlash aniqligi emas',
      aiAdvisorBtn: 'AI tavsiyalari',
    },
    inspectorsUi: {
      title: 'Inspektorlar',
      subtitle: 'Bo‘stonliq tumani dala inspektorlari tarkibi, bandlik holati va yuklama nazorati.',
      searchPlaceholder: 'Ism yoki lavozim bo‘yicha qidirish...',
      allAvailability: 'Barcha holatlar',
      districtLabel: 'Biriktirilgan tuman',
      activeAssignments: 'Faol vazifalar',
      completedInspections: 'Yakunlangan',
      viewProfile: 'Profilni ko‘rish',
      assignTask: 'Vazifa biriktirish',
      demoProfileNote:
        'Demo ma’lumot: Namoyish uchun sun’iy inspektor profillari ko‘rsatilmoqda; haqiqiy davlat xodimlari ma’lumotlari kiritilmagan.',
      emptyState: 'Qidiruv mezoniga mos inspektor topilmadi.',
      profileModalTitle: 'Inspektor profili',
      phoneLabel: 'Telefon',
      assignmentHistory: 'Tekshiruvlar tarixi',
      noHistory: 'Ushbu inspektor uchun vazifalar hali biriktirilmagan.',
    },
    reportsUi: {
      title: 'Hisobotlar va ilmiy tahlil',
      subtitle:
        'Bo‘stonliq tumani bo‘yicha tarixiy statistika, aniqlik bahosi, metodologiya va GeoJSON/CSV eksporti.',
      summaryTitle: 'Tuman bo‘yicha umumiy ma’lumot',
      historicalRefNote:
        'Hansen GFC v1.13 tarixiy ma’lumotlari tashqi kuzatuv manbai hisoblanadi; mustaqil dala validatsiyasi holati alohida ko‘rsatiladi.',
      exportGeoJsonTitle: 'GeoJSON eksport',
      exportGeoJsonSub: 'Bo‘stonliq yo‘qotish poligonlari (42 ta)',
      exportCsvTitle: 'Poligonlar jadvali (CSV)',
      exportCsvSub: 'Koordinata, maydon, yil va manba',
      exportAnnualCsvTitle: 'Yillik statistika (CSV)',
      exportAnnualCsvSub: '2018–2025 yillar kesimida gektarlar',
      printReportTitle: 'Chop etish / PDF',
      printReportSub: 'A4 formatdagi rasmiy hisobot ko‘rinishi',
      annualBreakdownTitle: '2018–2025 yillik yo‘qotish taqsimoti',
      yearCol: 'Yil',
      polygonsCol: 'Poligonlar soni',
      areaCol: 'Maydon (ga)',
      shareCol: 'Ulushi',
      validationTitle: 'Ilmiy validatsiya va aniqlik bahosi',
      validationSub:
        'Mustaqil yuqori aniqlikdagi tasvirlar yoki dala GPS tekshiruvi asosidagi ≥50 nuqtali baholash.',
      validationNotValidated:
        'Hozircha mustaqil dala/yuqori aniqlikdagi nuqtalar yuklanmagan. Haqiqiy ma’lumot rejimida aniqlik ko‘rsatkichlari sun’iy ravishda hisoblanmaydi.',
      validationTargetMet: 'Validatsiya nuqtalari yuklangan va chalkashlik matritsasi hisoblangan.',
      sampleCount: 'Namuna soni',
      precision: 'Aniqlik (Precision)',
      recall: 'To‘liqlik (Recall)',
      f1Score: 'F1-ko‘rsatkich',
      confusionMatrix: 'Chalkashlik matritsasi (Confusion Matrix)',
      importValidation: 'CSV / GeoJSON yuklash',
      loadDemoValidation: '52 ta demo nuqtani sinash',
      exportValidationCsv: 'Validatsiya CSV eksport',
      methodologyTitle: 'Metodologiya va ma’lumot manbalari',
      openMethodologyBtn: '11 bosqichli metodologiyani ochish',
      limitationsTitle: 'Cheklovlar va izoh',
      limitationsBody:
        'Masofaviy zondlash va tarixiy daraxt qoplami yo‘qotish mahsulotlari faqat kuzatuv indikatoridir; huquqiy qaror qabul qilishdan oldin joyida dala tekshiruvi talab etiladi.',
      geotiffArchiveTitle: 'GeoTIFF rastr arxivi (.tif/.tiff)',
      geotiffArchiveSub: 'Google Earth Engine dan eksport qilingan haqiqiy rastrlarni saqlash.',
      stageGeotiff: '.tif yuklash',
      noGeotiff: 'Hali GeoTIFF fayllar yuklanmagan.',
    },
    settingsUi: {
      title: 'Sozlamalar',
      subtitle: 'Til, ko‘rinish, ma’lumot rejimi va texnik Earth Engine import vositalari.',
      appearanceTitle: 'Til va ko‘rinish',
      languageLabel: 'Interfeys tili',
      themeLabel: 'Mavzu',
      lightMode: 'Yorug‘ rejim',
      darkMode: 'Qorong‘i rejim',
      dataModeTitle: 'Ma’lumot rejimi',
      dataModeSub: 'Haqiqiy Hansen/import ma’lumotlari va demo sinov to‘plami o‘rtasida almashish.',
      realModeTitle: 'Haqiqiy ma’lumot rejimi',
      realModeSub: 'Bo‘stonliq tumani bo‘yicha haqiqiy Hansen GFC v1.13 va yuklangan GeoJSON.',
      demoModeTitle: 'Demo sinov rejimi',
      demoModeSub: 'Interfeys va ish jarayonini sinash uchun sun’iy namunalar.',
      resetDemoBtn: 'Demo ma’lumotlarni tiklash',
      geeToolsTitle: 'Google Earth Engine texnik vositalari',
      geeToolsSub:
        'Asosiy monitoring interfeysini soddalashtirish uchun GEE skript va import vositalari shu bo‘limga ko‘chirildi.',
      downloadGeeScript: 'GEE skriptni yuklab olish (.js)',
      openGeeEditor: 'Earth Engine Code Editor ni ochish',
      importGeoJsonLabel: 'GeoJSON natijasini yuklash',
      importMetadataLabel: 'Processing Metadata JSON yuklash',
      importInspectorsLabel: 'Inspektorlar JSON ro‘yxatini yuklash',
      thresholdsTitle: 'Aniqlash parametrlari (GEE skripti uchun)',
      ndviThresholdLabel: 'NDVI pasayish chegarasi',
      mmuLabel: 'Minimal maydon (ga)',
      cloudMaxLabel: 'Bulut niqobi chegarasi (%)',
      resetDefaults: 'Standart qiymatlar',
    },
    workflowUi: {
      sharedLocalBanner:
        'Mahalliy brauzer xotirasi (topshiriqlar localStorage da, rasmlar IndexedDB da) — qurilmalararo server sinxronizatsiyasi yo‘q',
      demoRecordBadge: 'Demo ma’lumot',
      historicalObservationBadge: 'Tarixiy kuzatuv (Hansen GFC v1.13)',
      historicalObservationNote:
        'Tarixiy sun’iy yo‘ldosh kuzatuvi — yangi noqonuniy daraxt kesish hodisasi emas.',
      selectPolygonLabel: '1. O‘rmon yo‘qotish poligonini tanlang',
      areaLabel: 'Maydon',
      yearLabel: 'Yil',
      coordinatesLabel: 'Koordinatalar',
      dataSourceLabel: 'Ma’lumot manbai',
      priorityLabel: 'Ustuvorlik',
      deadlineLabel: 'Muddat',
      instructionsLabel: 'Ko‘rsatmalar',
      dispatchButton: 'Tekshiruv biriktirish',
      acceptTask: 'Vazifani qabul qilish',
      startInspection: 'Tekshiruvni boshlash',
      submitReport: 'Hisobot yuborish',
      viewOnMap: 'Xaritada ko‘rish',
      openDirections: 'Yo‘nalishni ochish',
      uploadPhotos: 'Dala rasmlarini yuklash',
      inspectionNotesLabel: 'Tekshiruv qaydlari va xulosalar',
      observedCauseLabel: 'Kuzatilgan sabab',
      verificationDecisionLabel: 'Tekshiruv natijasi',
      confirmLossOption: 'O‘rmon yo‘qotilishini tasdiqlash',
      rejectLossOption: 'Yo‘qotish tasdiqlanmadi',
      followUpOption: 'Qo‘shimcha tekshiruv zarur',
      causeLogging: 'Daraxt kesish',
      causeFire: 'Yong‘in',
      causeConstruction: 'Qurilish',
      causeNatural: 'Tabiiy degradatsiya',
      causeUnknown: 'Noma’lum',
      approveReport: 'Hisobotni tasdiqlash',
      requestAnotherInspection: 'Qayta tekshiruv so‘rash',
      reviewNotesPlaceholder: 'Tasdiqlash izohi yoki qayta tekshiruv ko‘rsatmasini yozing...',
      taskMonitoringTab: 'Vazifalar nazorati',
      assignInspectorTab: 'Inspektor biriktirish',
      submittedReportsTab: 'Yuborilgan hisobotlar',
      inspectorManagementTab: 'Inspektorlar',
      fieldLogTab: 'Dala jurnali',
      photosStoredIdbNote:
        'Rasmlar ushbu brauzerning IndexedDB xotirasida mahalliy saqlanadi.',
      activeTasksMetric: 'Faol vazifalar',
      inspectorCol: 'Inspektor',
      statusCol: 'Holat',
      actionsCol: 'Amallar',
      reassignBtn: 'Qayta biriktirish',
      reviewBtn: 'Ko‘rib chiqish',
      selectInspectorStep: '2. Inspektor tanlang (tuman, holat va yuklama)',
      recommendedMatch: 'Tavsiya etilgan',
      localOnlyInspectorNote:
        'Topshiriq va hisobotlar faqat ushbu brauzerda saqlanadi (server sinxronizatsiyasisiz).',
      myReportsSubmitTab: 'Hisobot yuborish',
      myReportsHistoryTab: 'Yuborilgan hisobotlar',
      notificationsTitle: 'Bildirishnomalar',
      markAllRead: 'Barchasini o‘qilgan qilish',
      noNotifications: 'Bildirishnomalar yo‘q.',
      noActiveTasks: 'Faol topshiriqlar mavjud emas.',
      selectTaskLabel: 'Vazifani tanlang',
      notesPlaceholder: 'Joyidagi daraxt qoplami, belgilar va kuzatuvlarni yozing...',
    },
    aiAdvisorUi: {
      pageTitle: 'AI Tavsiyalari — EcoLens AI Advisor',
      pageSubtitle:
        'Bo‘stonliq tumani uchun tasdiqlangan sun’iy yo‘ldosh faktlari, dasturiy hisob-kitoblar va Gemini AI tahliliga asoslangan o‘rmon tiklash va muhofaza bo‘yicha maslahatchi.',
      areaSelectorLabel: 'Bo‘stonliq hududi yoki poligonni tanlang',
      searchAreaPlaceholder: 'Poligon ID yoki yil bo‘yicha qidirish...',
      polygonsGroupLabel: 'Xaritalangan poligonlar',
      clustersGroupLabel: 'Bo‘stonliq hududiy klasterlari',
      analyzeBtn: 'AI tavsiyalarini yaratish',
      analyzingBtn: 'Tahlil qilinmoqda...',
      refreshBtn: 'Tavsiyalarni yangilash',
      geminiActiveBadge: 'Gemini AI tahlili',
      fallbackBadge: 'Qoidaga asoslangan zaxira tahlil',
      notGeneratedYet: 'AI tavsiyalari hali ishga tushirilmagan',
      notGeneratedHint:
        'Tanlangan hudud bo‘yicha ekologik tiklash, daraxt turlari, suv manbalari va harakatlar rejasini olish uchun «AI tavsiyalarini yaratish» tugmasini bosing.',
      honestyBannerTitle: 'Shaffof va halol tahlil tamoyili',
      honestyBannerBody:
        'Tasdiqlangan faktlar, dasturiy hisob-kitoblar va AI tavsiyalari alohida ko‘rsatiladi. Haqiqiy ko‘chat ekish ishlaridan oldin joyida ekologik, tuproq va nishablik tekshiruvi majburiydir.',
      verifiedFactsTitle: '1. Tasdiqlangan faktlar',
      calculatedEstimatesTitle: '2. Dasturiy hisob-kitoblar',
      aiRecommendationsTitle: '3. AI tavsiyalari',
      missingDataTitle: '4. Mavjud bo‘lmagan ma’lumotlar (Tez kunda / Dala tekshiruvi)',
      suitabilityTitle: 'Yer yaroqliligi va ekologik cheklovlar',
      suitabilityPrerequisites: 'Ekishdan oldin majburiy dala tekshiruvlari',
      restorationTitle: 'O‘rmonni tiklash va ko‘chat hisobi',
      spacingLabel: 'Ekish sxemasi',
      effectiveAreaShareLabel: 'Ekishga ajratiladigan ulush (%)',
      mortalityBufferLabel: 'Nobud bo‘lish zaxirasi (%)',
      baseSeedlingsLabel: 'Asosiy ko‘chatlar',
      bufferSeedlingsLabel: 'Zaxira ko‘chatlar',
      totalSeedlingsLabel: 'Jami kerakli ko‘chatlar',
      speciesTitle: 'Tavsiya etiladigan mahalliy daraxt turlari',
      seasonAndMaintenanceTitle: 'Ekish mavsumi va parvarish rejasi',
      waterLandTitle: 'Suv manbalari va yer tahlili',
      waterFeatureCol: 'Tayanch suv ob’ekti',
      distanceCol: 'Hisoblangan masofa',
      referenceTypeCol: 'Ma’lumot maqomi',
      nearestRoadLabel: 'Eng yaqin asosiy yo‘l',
      irrigationTierLabel: 'Sug‘orish logistikasi darajasi',
      tierLow: 'Suvga yaqin (<= 1.5 km)',
      tierModerate: 'O‘rtacha suv tashish (1.5–5 km)',
      tierHigh: 'Yuqori logistika talabi (> 5 km)',
      soilAndSlopeLabel: 'Relyef (DEM) va tuproq holati',
      preventionTitle: 'O‘rmon kesilishining oldini olish va nazorat',
      monitoringCol: 'Monitoring va dala tekshiruvi',
      measuresCol: 'Profilaktik choralar',
      verificationCol: 'Qo‘shimcha tasdiqlash',
      assignInspectorCta: 'Ushbu poligonga inspektor biriktirish',
      budgetTitle: 'Xarajatlar kalkulyatori (UZS)',
      budgetSub:
        'Barcha summalar ko‘chat soni, maydon va masofadan dasturiy hisoblanadi. Birlik narxlarni mahalliy ko‘chatxona tariflariga moslab tahrirlashingiz mumkin.',
      resetPricesBtn: 'Tayanch narxlarga qaytarish',
      unitPriceLabels: {
        seedling: '1 dona ko‘chat (UZS)',
        planting: 'Ekish ishlari / ko‘chat (UZS)',
        irrigation: 'Sug‘orish / ga / yil (UZS)',
        transport: 'Transport / km / ga (UZS)',
        maintenance: 'Parvarish / ga / yil (UZS)',
        years: 'Parvarish davri (yil)',
        survey: 'Ekologik-tuproq tekshiruvi (UZS)',
      },
      expenseItemCol: 'Xarajat moddasi',
      formulaCol: 'Hisoblash formulasi',
      subtotalCol: 'Summa (UZS)',
      totalBudgetLabel: 'Taxminiy jami byudjet',
      costPerHaLabel: '1 gektarga o‘rtacha xarajat',
      envDevTitle: 'Ekologik rivojlanish va ustuvor harakatlar rejasi',
      benefitsTitle: 'Kutilayotgan ekologik foyda',
      actionPlanTitle: 'Bosqichma-bosqich harakatlar rejasi',
      shortTermLabel: 'Qisqa muddatli (0–3 oy)',
      mediumTermLabel: 'O‘rta muddatli (3–12 oy)',
      longTermLabel: 'Uzoq muddatli (1–3 yil)',
      caveatsTitle: 'Muhim ilmiy cheklovlar va eslatmalar',
      chatTitle: 'EcoLens AI yordamchisi',
      chatSub: 'Tanlangan Bo‘stonliq hududi konteksti asosida savol bering',
      chatPlaceholder: 'Daraxt turlari, suv masofasi, byudjet yoki tekshiruv haqida so‘rang...',
      chatSendBtn: 'Yuborish',
      chatEmpty:
        'Tanlangan hudud bo‘yicha qo‘shimcha savolingizni yozing yoki quyidagi tezkor savollardan birini bosing.',
      suggestedQuestionsLabel: 'Tavsiya etilgan savollar',
      suggestedQuestions: [
        'Ushbu hududda haqiqiy ekishni boshlashdan oldin qaysi dala tekshiruvlari shart?',
        'Suv manbasigacha bo‘lgan masofa sug‘orish byudjetiga qanday ta’sir qiladi?',
        'Nima uchun bu hudud uchun archa, yong‘oq yoki do‘lana tavsiya etiladi?',
        'Qaysi ma’lumotlar hozircha mavjud emas va nega ehtiyotkorlik kerak?',
      ],
      futureModulesTitle: 'Kelajakdagi AI kengayish arxitekturasi',
      futureModulesSub:
        'Tizimni qayta qurmasdan qo‘shish uchun tayyorlangan modulli AI xizmatlar ro‘yxati (hozircha faollashtirilmagan).',
      comingSoonLabel: 'Tez kunda',
      futureModules: {
        forest_loss_prediction: {
          title: 'AI o‘rmon yo‘qotish prognozi',
          desc: 'Sentinel-2 NDVI va iqlim tendensiyalari asosida xavf hududlarini oldindan bashorat qilish.',
        },
        satellite_image_analysis: {
          title: 'AI sun’iy yo‘ldosh tasvir tahlili',
          desc: 'Oldin/Keyin yuqori aniqlikdagi tasvir chiplarida qopqam o‘zgarishini ko‘rish tahlili.',
        },
        inspection_report_analysis: {
          title: 'AI inspeksiya hisoboti tahlili',
          desc: 'Dala rasmlari va inspektor qaydlarini avtomatik umumlashtirish va tasniflash.',
        },
        environmental_report_generation: {
          title: 'AI ekologik hisobot yaratish',
          desc: 'Vazirlik va tuman hokimligi uchun oylik va yillik rasmiy hujjat loyihalarini tayyorlash.',
        },
        inspector_assignment_assistant: {
          title: 'AI inspektor biriktirish yordamchisi',
          desc: 'Yo‘l masofasi, bandlik va ustuvorlik asosida optimal inspektor tavsiyasi.',
        },
      },
    },
    inspectorPortal: {
      localMvpDisclosure:
        'Mahalliy MVP eslatmasi: hududiy cheklovlar, hisobotlar va ballar faqat ushbu brauzerdagi localStorage va IndexedDB da ishlaydi — bu server darajasidagi avtorizatsiya yoki qurilmalararo sinxronizatsiya emas.',
      assignedTerritoryLabel: 'Biriktirilgan hudud',
      territoryPolygonsLabel: 'Hududdagi yo‘qotish poligonlari',
      territoryRestrictedHint:
        'Xarita va barcha yozuvlar faqat sizga biriktirilgan sektor bilan cheklangan.',
      newIssueBtn: 'Yangi muammo haqida xabar',
      newIssueTitle: 'Yangi muammo haqida xabar',
      newIssueSubtitle:
        'Hududingizda aniqlangan yangi daraxt kesilishi, yong‘in, noqonuniy qurilish yoki degradatsiya holatini hukumat tekshiruviga yuboring.',
      submitIssueTab: 'Yangi xabar yuborish',
      mySubmittedIssuesTab: 'Yuborilgan xabarlarim',
      issueCategoryLabel: 'Hodisa turi',
      issueCategories: {
        deforestation: 'Daraxt qoplami yo‘qotilishi',
        illegal_logging: 'Shubhali noqonuniy kesish',
        fire: 'Yong‘in yoki kuyish izi',
        construction: 'Qurilish / yer ishlari',
        degradation: 'O‘rmon degradatsiyasi / eroziya',
      },
      urgencyLabel: 'Shoshilinchlik darajasi',
      urgencyLevels: {
        low: 'Past',
        medium: 'O‘rta',
        high: 'Yuqori',
        critical: 'Favqulodda',
      },
      observedDateLabel: 'Kuzatilgan sana',
      pickLocationLabel: 'Xaritadan joyni tanlang (faqat biriktirilgan hudud ichida)',
      pickLocationHint: 'Belgi qo‘yish uchun ruxsat etilgan hudud ichiga bosing.',
      outsideTerritoryError:
        'Tanlangan nuqta sizning biriktirilgan hududingizdan tashqarida. Faqat o‘z sektoringiz ichidan joy tanlang.',
      useSectorCenterBtn: 'Hudud markaziga qo‘yish',
      descriptionLabel: 'Batafsil dala kuzatuvi',
      descriptionPlaceholder:
        'Joy holati, zarar belgilari, kirish yo‘li va taxminiy ko‘lamni yozing...',
      envRecommendationLabel: 'Inspektorning ekologik tavsiyasi',
      envRecommendationPlaceholder:
        'Masalan: tiklanish chorasi, qo‘riqlash postini kuchaytirish, ko‘chat ekish yoki eroziya to‘sig‘i...',
      visitedDateLabel: 'Joyga tashrif sanasi',
      suspectedUnverifiedNotice:
        'Muhim eslatma: yuborilgan xabarlar dastlab “tekshirilmagan / shubhali dala kuzatuvi” sifatida qayd etiladi va davlat organi tasdig‘isiz hech qachon tasdiqlangan noqonuniy faoliyat sifatida belgilanmaydi.',
      submitIssueBtn: 'Hukumat tekshiruviga yuborish',
      issueSubmittedSuccess:
        'Xabar davlat tekshiruviga yuborildi (shubhali/tekshirilmagan maqomda).',
      reportStatuses: {
        pending_review: 'Hukumat tekshiruvi kutilmoqda',
        evidence_requested: 'Qo‘shimcha dalil so‘ralgan',
        verified_issue: 'Davlat tomonidan tasdiqlangan',
        rejected: 'Rad etilgan / yopilgan',
        follow_up_assigned: 'Takroriy topshiriq biriktirilgan',
      },
      addMoreEvidenceTitle: 'So‘ralgan qo‘shimcha dalilni yuklash',
      additionalNotesPlaceholder: 'Qo‘shimcha izoh va aniqlashtiruvchi tafsilotlar...',
      submitAdditionalEvidenceBtn: 'Dalilni qayta yuborish',
      noSubmittedReports: 'Hozircha mustaqil yuborilgan xabarlar yo‘q.',
      taskCompletedHistoryTab: 'Bajarilgan va yuborilgan',
      gamificationTitle: 'Tasdiqlangan faollik va ballar',
      pointsUnit: 'ball',
      totalPointsLabel: 'Jami ball',
      completedTasksLabel: 'Tasdiqlangan vazifalar',
      verifiedDiscoveriesLabel: 'Tasdiqlangan yangi holatlar',
      acceptedRecsLabel: 'Qabul qilingan tavsiyalar',
      pointsOnlyAfterGovNote:
        'Ballar faqat Davlat organi tekshiruvidan so‘ng beriladi; takroriy ball hisoblash bloklangan.',
      pointsRulesTitle: 'Ball hisoblash qoidalari',
      pointsHistoryTitle: 'Ballar tarixi',
      noPointsYet: 'Hali tasdiqlangan ball yozuvlari mavjud emas.',
      verifiedByLabel: 'Tasdiqlagan',
      comingSoonRewardsTitle: 'Kelajakdagi mukofotlar (Tez kunda)',
      comingSoonRewardsSub:
        'Rasmiy mukofotlash dasturi tuman o‘rmon boshqarmasi tomonidan ulanadi.',
      comingSoonBadge: 'Tez kunda',
      rewardTitles: {
        districtCommendation: 'Tuman faxriy yorlig‘i',
        fieldGearGrant: 'Dala anjomlari to‘plami',
        trainingFellowship: 'GIS va ekologiya malaka oshirish',
        annualEcoAward: 'Yillik O‘rmon Himoyachisi mukofoti',
      },
      pointEvents: {
        approved_task: 'Tasdiqlangan bajarilgan vazifa',
        on_time_completion: 'Muddatida bajarish',
        verified_new_issue: 'Tasdiqlangan yangi muammo',
        quality_evidence: 'Sifatli foto va dalillar',
        accepted_recommendation: 'Qabul qilingan ekologik tavsiya',
        verified_prevention: 'Tasdiqlangan oldini olish yutug‘i',
      },
      govDirectoryTab: 'Inspektorlar va profillar',
      govIncomingTab: 'Kelgan xabarlar va tavsiyalar',
      govIncomingReportsTitle: 'Inspektorlarning mustaqil xabarlari (“Yangi muammo haqida xabar”)',
      govTaskReportsTitle: 'Topshiriq hisobotlari va ekologik tavsiyalar',
      approveVerifyBtn: 'Tasdiqlash (+ball)',
      rejectBtn: 'Rad etish',
      requestMoreEvidenceBtn: 'Qo‘shimcha dalil so‘rash',
      createFollowUpBtn: 'Nazorat topshirig‘i yaratish',
      followUpFormTitle: 'Ushbu xabar bo‘yicha topshiriq biriktirish',
      grantQualityEvidenceLabel: 'Sifatli dalil uchun (+15)',
      acceptRecommendationLabel: 'Ekologik tavsiyani qabul qilish (+25)',
      grantVerifiedPreventionLabel: 'Oldini olish yutug‘i (+100)',
      followUpCreatedSuccess: 'Nazorat topshirig‘i yaratildi va inspektorga yuborildi.',
      noIncomingReports: 'Hozircha kelgan mustaqil xabarlar mavjud emas.',
      territoryPolygonsListTitle: 'Hududdagi yo‘qotish uchastkalari',
      reportIssueHereBtn: 'Shu joy bo‘yicha xabar berish',
    },
  },

  en: {
    appName: 'EcoLens',
    tagline: 'See the change. Protect the future.',
    pilotBadge: 'Bo‘stonliq tumani — Pilot hudud',
    demoBanner:
      'DEMO DATA MODE — Displaying synthetic fixtures for demonstration.',
    realModeBadge: 'Real Data',
    notAvailable: 'Not available',
    nav: {
      overview: 'Overview',
      monitoring: 'Forest Monitoring',
      inspectors: 'Inspectors',
      inspections: 'Field Inspections',
      ai_advisor: 'AI Advisor',
      reports: 'Reports',
      settings: 'Settings',
      incidents: 'Forest Monitoring',
      priorities: 'Field Inspections',
      analytics: 'Reports',
      validation: 'Reports',
    },
    topbar: {
      allRegions: 'Bostanlyk District',
      bostanlyk: 'Bo‘stonliq tumani — Pilot hudud',
      zaamin: 'Bostanlyk District',
      period: 'Period',
      dataSource: 'Data Mode',
      notifications: 'Notifications',
      noNotifications: 'No new notifications.',
      inspectorRole: 'Forestry Supervision',
      markRead: 'Mark read',
    },
    kpi: {
      monitoredArea: 'Monitored Area',
      forestCovered: 'Forest Cover',
      detectedLoss: 'Mapped Historical Loss',
      incidentsCount: 'Mapped Loss Polygons',
      highPriority: 'High Priority',
      completedInspections: 'Completed Inspections',
    },
    causes: {
      possible_logging: 'Possible logging',
      possible_wildfire: 'Possible wildfire',
      possible_construction: 'Possible construction',
      possible_natural_degradation: 'Natural degradation',
      unknown: 'Unknown',
    },
    statuses: {
      pending: 'Pending',
      assigned: 'Assigned',
      in_progress: 'In progress',
      verified_forest_loss: 'Verified forest loss',
      false_alert: 'Loss not confirmed',
      completed: 'Completed',
    },
    priorities: {
      high: 'High',
      medium: 'Medium',
      low: 'Low',
      incomplete: 'Unspecified',
    },
    availability: {
      available: 'Available',
      field_duty: 'On Field Duty',
      busy: 'Busy',
      off_duty: 'Off Duty',
    },
    common: {
      hectares: 'ha',
      viewBeforeAfter: 'Before / After',
      openDetail: 'Details',
      exportGeoJson: 'Export GeoJSON',
      assignInspection: 'Assign Inspector',
      copyCoordinates: 'Copy coordinates',
      copied: 'Copied',
      methodology: 'Methodology',
      searchPlaceholder: 'Search...',
      resetFilters: 'Reset',
      tableView: 'Table',
      cardView: 'Cards',
      backToList: 'Back',
      cancel: 'Cancel',
      close: 'Close',
      all: 'All',
      overdue: 'Overdue',
      demoData: 'Demo Data',
      unavailable: 'Unavailable',
      technicalDetails: 'Technical Details',
    },
    roles: {
      government: 'Government',
      inspector: 'Inspector',
    },
    inspectorNav: {
      inspector_dashboard: 'Overview',
      inspector_tasks: 'My Tasks',
      inspector_map: 'My Territory',
      inspector_reports: 'New Report',
      inspector_profile: 'My Profile',
    },
    workflowStages: {
      detected: 'Detected',
      assigned: 'Assigned',
      accepted: 'Accepted',
      in_progress: 'In Progress',
      report_submitted: 'Report Submitted',
      approved: 'Approved',
      revision_required: 'Re-inspection Requested',
      completed: 'Approved',
    },
    mapUi: {
      forestMap: 'Forest',
      satelliteMap: 'Satellite',
      terrainMap: 'Terrain',
      standardMap: 'Standard',
      ndviMap: 'NDVI',
      compareYears: '2020 | 2021',
      singleView: 'Single View',
      syncedViewsLabel: 'Synced 2020 ↔ 2021',
      legendTitle: 'Legend',
      treeCover: 'Tree cover',
      grassland: 'Grassland',
      waterBodies: 'Water bodies',
      bareLand: 'Mountains & bare land',
      ndviHighVeg: 'High vegetation vigor (NDVI)',
      ndviModerateVeg: 'Moderate vegetation',
      ndviLowBare: 'Low NDVI / bare rock / water',
      historicalLoss: 'Historical loss (2018–2025)',
      inspectionLocations: 'Inspection locations',
      activeTasksLegend: 'Active tasks',
      completedInspectionsLegend: 'Completed inspections',
      newReportsLegend: 'New field reports',
      waterReferenceLabel: 'Water reference',
      districtBoundary: 'Bostanlyk district boundary',
      worldCoverLayerLabel: 'ESA WorldCover 2021 (v2) · 10 m',
      sentinelCompositeNotice:
        'Sentinel-2 RGB 2021 annual composite (10 m) — not live imagery',
      sentinel2020Notice:
        'Sentinel-2 RGB 2020 annual composite (10 m) — not live imagery',
      ndvi2021Notice: 'Sentinel-2 NDVI 2021 annual composite (10 m)',
      ndvi2020Notice: 'Sentinel-2 NDVI 2020 annual composite (10 m)',
      ndviVisualOnlyDisclaimer:
        'Visual only: displaying NDVI does not perform independent forest-loss detection.',
      standardLayerLabel: 'OpenStreetMap Standard basemap',
      terrainLayerLabel: 'OpenTopoMap terrain contours · OpenStreetMap',
      terrascopeFallback:
        'Terrascope WMS unavailable — OpenStreetMap fallback active.',
      terrainFallback:
        'Terrain tile layer unavailable — switched to OpenStreetMap fallback.',
      retryLayer: 'Retry',
      datasetYearLabel: 'Year',
      resolutionLabel: 'Resolution',
      sourceLabel: 'Source',
      attributionLabel: 'Attribution',
      openDetailsAction: 'Open in Monitoring',
      openAdvisorAction: 'AI Advisor',
      zoomIn: 'Zoom in',
      zoomOut: 'Zoom out',
      resetView: 'Fit boundary',
      layers: 'Layers',
      fullscreen: 'Fullscreen',
      polygonsCount: 'polygons',
      exitCompareLabel: 'Exit compare',
      compareDisclaimer:
        'Annual 2020 vs 2021 composites (visual context only — not event-specific Before/After evidence).',
      annualTagShort: 'annual composite · 10 m',
      osmFallbackBadge: 'OpenStreetMap (Fallback)',
      lossTimelineLabel: 'Historical loss',
      allYearsShort: 'All',
      detailsPanelTitle: 'Incident details',
      showDetailsPanel: 'Details',
      hideDetailsPanel: 'Hide details',
      dragToCompareHint: 'Drag slider to compare 2020 and 2021 imagery',
      measureTool: 'Measure',
      searchPolygonsPlaceholder: 'Search ID or year...',
    },
    overviewUi: {
      welcomeTitle: 'Bostanlyk District Forest Monitoring',
      welcomeSubtitle:
        'Historical Hansen GFC v1.13 tree-cover loss observations and field inspection coordination (2018–2025).',
      openMonitoring: 'Open Forest Monitoring',
      mappedLossLabel: 'Mapped historical tree-cover loss',
      mappedPolygonsLabel: 'Mapped loss polygons',
      assignedInspectorsLabel: 'Assigned inspectors',
      activeInspectionsLabel: 'Active inspections',
      lossSub: 'Hansen GFC v1.13 · 2018–2025',
      polygonsSub: 'Inside verified Bostanlyk boundary',
      inspectorsSub: 'Bostanlyk roster (Demo data)',
      activeSub: 'Assigned & in-progress tasks',
      districtMapTitle: 'Bostanlyk District Interactive Map',
      districtMapHint: 'Click any red polygon to inspect in detail',
      annualChartTitle: 'Annual tree-cover loss (2018–2025)',
      annualChartSub: 'Hectares per year · Hansen GFC v1.13',
      recentAssignmentsTitle: 'Recent inspection assignments',
      viewAllWorkflow: 'Open inspections',
      inspectorAvailabilityTitle: 'Inspector availability',
      viewAllInspectors: 'All inspectors',
      noAssignments: 'No field inspection assignments yet.',
    },
    monitoringUi: {
      title: 'Forest Monitoring',
      subtitle: 'Bo‘stonliq tumani — Pilot hudud · Hansen GFC v1.13 (Landsat, ~30 m)',
      kpiLoss: 'Mapped historical loss',
      kpiPolygons: 'Mapped loss polygons',
      kpiDataset: 'Reference dataset',
      yearFilterLabel: 'Filter by year',
      allYears: 'All (2018–2025)',
      selectPolygonPrompt: 'Select a red polygon on the map',
      selectPolygonSub:
        'Click any mapped loss polygon inside Bostanlyk district to inspect its observation year, area, coordinates, inspection status, or assign an inspector.',
      selectedPolygonTitle: 'Selected Polygon Details',
      observationYear: 'Historical observation year',
      areaLabel: 'Area (hectares)',
      coordinatesLabel: 'Coordinates',
      sourceLabel: 'Data source',
      inspectionStatusLabel: 'Field inspection status',
      notAssignedYet: 'Not yet assigned',
      assignInspectorBtn: 'Assign Inspector',
      annualStatsTitle: 'Annual Tree-Cover Loss (2018–2025)',
      annualStatsSub: 'Click any bar to filter map polygons by year',
      barClickHint: 'Click bar to filter',
      noPolygonsForYear: 'No mapped loss polygons recorded for the selected year.',
      historicalNoticeTitle: 'Historical Reference Observation',
      historicalNoticeBody:
        'These polygons come from the external Hansen Global Forest Change v1.13 (~30 m) historical dataset—not independently validated detections or new illegal logging incidents.',
      polygonsListTitle: 'Mapped polygons',
      analyzeBtn: 'Aqlli tahlil',
      smartAnalysisTitle: 'Smart Forest Analysis',
      smartAnalysisSub: '13 deterministic checks · Real verified data only',
      evidenceCompletenessLabel: 'Evidence Completeness',
      scientificAccuracyLabel: 'Scientific Accuracy',
      checksSectionTitle: 'Detailed Checks (13)',
      recommendationSectionTitle: 'Final Recommendation',
      statusPassed: 'Passed',
      statusFailed: 'Failed',
      statusUnavailable: 'Unavailable',
      statusComingSoon: 'Coming Soon',
      closeAnalysis: 'Close',
      verifiedLabel: 'Verified',
      resultLabel: 'Result',
      sourceShortLabel: 'Source',
      accuracyMetricLabel: 'Accuracy',
      precisionMetricLabel: 'Precision',
      recallMetricLabel: 'Recall',
      f1MetricLabel: 'F1',
      awaitingValidationBadge: 'Validatsiya kutilmoqda',
      notDetectionAccuracyNote: 'Not detection accuracy',
      aiAdvisorBtn: 'AI tavsiyalari',
    },
    inspectorsUi: {
      title: 'Inspectors',
      subtitle: 'Bostanlyk district forestry inspector roster, availability, and active workload.',
      searchPlaceholder: 'Search by name or role...',
      allAvailability: 'All availability',
      districtLabel: 'Assigned district',
      activeAssignments: 'Active tasks',
      completedInspections: 'Completed',
      viewProfile: 'View Profile',
      assignTask: 'Assign Task',
      demoProfileNote:
        'Demo data: Showing simulated inspector profiles for demonstration; no real government employees are invented.',
      emptyState: 'No inspectors match the current filter.',
      profileModalTitle: 'Inspector Profile',
      phoneLabel: 'Phone',
      assignmentHistory: 'Inspection history',
      noHistory: 'No inspection assignments recorded for this inspector yet.',
    },
    reportsUi: {
      title: 'Reports & Scientific Analysis',
      subtitle:
        'Historical Bostanlyk loss statistics, scientific validation, methodology, and GeoJSON/CSV exports.',
      summaryTitle: 'District Summary Overview',
      historicalRefNote:
        'Hansen GFC v1.13 records are external historical reference data; independent validation status is reported separately below.',
      exportGeoJsonTitle: 'Export GeoJSON',
      exportGeoJsonSub: 'Bostanlyk loss polygons (42 features)',
      exportCsvTitle: 'Export Polygons CSV',
      exportCsvSub: 'Coordinates, area, year, and source',
      exportAnnualCsvTitle: 'Export Annual CSV',
      exportAnnualCsvSub: '2018–2025 annual hectare totals',
      printReportTitle: 'Print / PDF Brief',
      printReportSub: 'Formatted A4 executive summary',
      annualBreakdownTitle: 'Annual Loss Breakdown (2018–2025)',
      yearCol: 'Year',
      polygonsCol: 'Polygons',
      areaCol: 'Area (ha)',
      shareCol: 'Share',
      validationTitle: 'Scientific Validation & Accuracy Assessment',
      validationSub:
        'Independent >= 50-point stratified reference evaluation using high-resolution imagery or GPS field checks.',
      validationNotValidated:
        'Independent validation points have not been imported yet. Accuracy scores are never fabricated in Real Data Mode.',
      validationTargetMet: 'Validation sample points loaded and confusion matrix computed.',
      sampleCount: 'Sample count',
      precision: 'Precision',
      recall: 'Recall',
      f1Score: 'F1-Score',
      confusionMatrix: 'Confusion Matrix',
      importValidation: 'Import CSV / GeoJSON',
      loadDemoValidation: 'Test 52-point demo fixture',
      exportValidationCsv: 'Export validation CSV',
      methodologyTitle: 'Methodology & Dataset Transparency',
      openMethodologyBtn: 'Open 11-step methodology',
      limitationsTitle: 'Scientific Limitations',
      limitationsBody:
        'Satellite tree-cover loss indicators are decision-support observations, not legal proof of illegal deforestation. Ground verification is required before enforcement.',
      geotiffArchiveTitle: 'GeoTIFF Raster Archive (.tif/.tiff)',
      geotiffArchiveSub: 'Stage genuine Earth Engine GeoTIFF exports for local download.',
      stageGeotiff: 'Stage .tif',
      noGeotiff: 'No GeoTIFF files staged yet.',
    },
    settingsUi: {
      title: 'Settings',
      subtitle: 'Language, appearance, data mode, and technical Earth Engine integration tools.',
      appearanceTitle: 'Language & Appearance',
      languageLabel: 'Interface language',
      themeLabel: 'Theme',
      lightMode: 'Light mode',
      darkMode: 'Dark mode',
      dataModeTitle: 'Data Mode',
      dataModeSub: 'Switch between real Bostanlyk Hansen/imported datasets and demo testing fixtures.',
      realModeTitle: 'Real Data Mode',
      realModeSub: 'Uses actual Bostanlyk boundary, 42 Hansen GFC v1.13 polygons, and imported GeoJSON.',
      demoModeTitle: 'Demo Data Mode',
      demoModeSub: 'Synthetic demonstration fixtures for workflow testing.',
      resetDemoBtn: 'Reset Demo Fixtures',
      geeToolsTitle: 'Google Earth Engine Technical Tools',
      geeToolsSub:
        'Moved out of the main monitoring screen to keep daily workflows focused and uncluttered.',
      downloadGeeScript: 'Download GEE Script (.js)',
      openGeeEditor: 'Open Earth Engine Editor',
      importGeoJsonLabel: 'Import Exported Loss GeoJSON',
      importMetadataLabel: 'Import Processing Metadata JSON',
      importInspectorsLabel: 'Import Real Inspectors JSON',
      thresholdsTitle: 'Detection Parameters (Synced with GEE Script)',
      ndviThresholdLabel: 'NDVI loss threshold',
      mmuLabel: 'Min mapping unit (ha)',
      cloudMaxLabel: 'Cloud mask max (%)',
      resetDefaults: 'Reset defaults',
    },
    workflowUi: {
      sharedLocalBanner:
        'Stored locally in this browser (assignments & reports in localStorage, photos in IndexedDB) — no cross-device backend sync',
      demoRecordBadge: 'Demo Data',
      historicalObservationBadge: 'Historical Observation (Hansen GFC v1.13)',
      historicalObservationNote:
        'Historical satellite observation — not a new illegal logging incident.',
      selectPolygonLabel: '1. Select Forest Loss Polygon',
      areaLabel: 'Area',
      yearLabel: 'Year',
      coordinatesLabel: 'Coordinates',
      dataSourceLabel: 'Data source',
      priorityLabel: 'Priority',
      deadlineLabel: 'Deadline',
      instructionsLabel: 'Instructions',
      dispatchButton: 'Assign Inspection',
      acceptTask: 'Accept Task',
      startInspection: 'Start Inspection',
      submitReport: 'Submit Report',
      viewOnMap: 'View on Map',
      openDirections: 'Open Directions',
      uploadPhotos: 'Upload Field Photos',
      inspectionNotesLabel: 'Inspection Notes & Findings',
      observedCauseLabel: 'Observed Cause',
      verificationDecisionLabel: 'Suspected Forest Loss Verification',
      confirmLossOption: 'Confirm suspected forest loss',
      rejectLossOption: 'Reject suspected loss (No loss)',
      followUpOption: 'Needs follow-up visit',
      causeLogging: 'Logging',
      causeFire: 'Fire',
      causeConstruction: 'Construction',
      causeNatural: 'Natural degradation',
      causeUnknown: 'Unknown',
      approveReport: 'Approve Report',
      requestAnotherInspection: 'Request Another Inspection',
      reviewNotesPlaceholder: 'Add approval notes or instructions for re-inspection...',
      taskMonitoringTab: 'Task Monitoring',
      assignInspectorTab: 'Assign Inspector',
      submittedReportsTab: 'Submitted Reports',
      inspectorManagementTab: 'Inspectors',
      fieldLogTab: 'Field Log',
      photosStoredIdbNote:
        'Photos are stored locally in IndexedDB inside this browser.',
      activeTasksMetric: 'Active Tasks',
      inspectorCol: 'Inspector',
      statusCol: 'Status',
      actionsCol: 'Actions',
      reassignBtn: 'Reassign',
      reviewBtn: 'Review',
      selectInspectorStep: '2. Choose Inspector (district, availability & workload)',
      recommendedMatch: 'Recommended',
      localOnlyInspectorNote:
        'Assignments and reports persist locally in this browser without server synchronization.',
      myReportsSubmitTab: 'Submit Report',
      myReportsHistoryTab: 'Submitted History',
      notificationsTitle: 'Notifications',
      markAllRead: 'Mark all read',
      noNotifications: 'No notifications yet.',
      noActiveTasks: 'No active tasks assigned.',
      selectTaskLabel: 'Select Assigned Task',
      notesPlaceholder: 'Describe canopy condition, field signs, and site observations...',
    },
    aiAdvisorUi: {
      pageTitle: 'AI Tavsiyalari — EcoLens AI Advisor',
      pageSubtitle:
        'Bostanlyk District forest restoration, water & land suitability, and prevention advisor grounded in verified satellite facts and programmatic calculations.',
      areaSelectorLabel: 'Select Bostanlyk polygon or area cluster',
      searchAreaPlaceholder: 'Search by polygon ID or year...',
      polygonsGroupLabel: 'Mapped Loss Polygons',
      clustersGroupLabel: 'Bostanlyk Area Clusters',
      analyzeBtn: 'Generate AI Recommendations',
      analyzingBtn: 'Analyzing...',
      refreshBtn: 'Refresh Recommendations',
      geminiActiveBadge: 'Gemini AI Synthesis',
      fallbackBadge: 'Rule-Based Fallback',
      notGeneratedYet: 'AI recommendations have not been generated yet',
      notGeneratedHint:
        'Click "Generate AI Recommendations" to analyze the selected Bostanlyk area for species selection, water access, prevention, and phased restoration planning.',
      honestyBannerTitle: 'Honest & Transparent AI Standard',
      honestyBannerBody:
        'Verified facts, programmatic calculations, and AI recommendations are strictly separated. Ecological, soil, and slope field verification is mandatory before physical planting.',
      verifiedFactsTitle: '1. Verified Facts',
      calculatedEstimatesTitle: '2. Calculated Estimates',
      aiRecommendationsTitle: '3. AI Recommendations',
      missingDataTitle: '4. Missing / Unavailable Data (Coming Soon / Field Survey)',
      suitabilityTitle: 'Planting Suitability & Ecological Constraints',
      suitabilityPrerequisites: 'Mandatory pre-planting field checks',
      restorationTitle: 'Forest Restoration & Seedling Plan',
      spacingLabel: 'Planting spacing',
      effectiveAreaShareLabel: 'Plantable area share (%)',
      mortalityBufferLabel: 'Mortality buffer (%)',
      baseSeedlingsLabel: 'Base seedlings',
      bufferSeedlingsLabel: 'Replacement buffer',
      totalSeedlingsLabel: 'Total seedlings required',
      speciesTitle: 'Recommended Native Tree Species',
      seasonAndMaintenanceTitle: 'Planting Season & Maintenance Plan',
      waterLandTitle: 'Water Resources & Land Analysis',
      waterFeatureCol: 'Reference Water Body',
      distanceCol: 'Calculated Distance',
      referenceTypeCol: 'Data Status',
      nearestRoadLabel: 'Nearest mapped road corridor',
      irrigationTierLabel: 'Irrigation logistics tier',
      tierLow: 'Close proximity (<= 1.5 km)',
      tierModerate: 'Moderate haulage (1.5–5 km)',
      tierHigh: 'High logistics demand (> 5 km)',
      soilAndSlopeLabel: 'Terrain (DEM) & Soil Profile',
      preventionTitle: 'Deforestation Prevention & Targeted Control',
      monitoringCol: 'Monitoring & Inspections',
      measuresCol: 'Preventive Measures',
      verificationCol: 'Further Verification',
      assignInspectorCta: 'Assign Field Inspector to Polygon',
      budgetTitle: 'Cost Estimation Calculator (UZS)',
      budgetSub:
        'All figures are computed programmatically from area, seedling count, and distance. Edit unit prices below to match verified Bostanlyk nursery and contractor quotes.',
      resetPricesBtn: 'Reset Benchmark Prices',
      unitPriceLabels: {
        seedling: 'Seedling price (UZS)',
        planting: 'Planting labor / tree (UZS)',
        irrigation: 'Irrigation / ha / yr (UZS)',
        transport: 'Transport / km / ha (UZS)',
        maintenance: 'Maintenance / ha / yr (UZS)',
        years: 'Maintenance duration (yr)',
        survey: 'Pre-planting ecological survey (UZS)',
      },
      expenseItemCol: 'Expense Item',
      formulaCol: 'Calculation Formula',
      subtotalCol: 'Subtotal (UZS)',
      totalBudgetLabel: 'Estimated Total Budget',
      costPerHaLabel: 'Estimated Cost per Hectare',
      envDevTitle: 'Environmental Development & Prioritized Action Plan',
      benefitsTitle: 'Expected Environmental Benefits',
      actionPlanTitle: 'Prioritized Action Roadmap',
      shortTermLabel: 'Short-term (0–3 months)',
      mediumTermLabel: 'Medium-term (3–12 months)',
      longTermLabel: 'Long-term (1–3 years)',
      caveatsTitle: 'Scientific Limitations & Honesty Caveats',
      chatTitle: 'EcoLens AI Assistant',
      chatSub: 'Ask follow-up questions grounded in the selected Bostanlyk area context',
      chatPlaceholder: 'Ask about species, water distance, budget, or field verification...',
      chatSendBtn: 'Send',
      chatEmpty:
        'Ask any follow-up question about the selected Bostanlyk area or pick a suggested prompt below.',
      suggestedQuestionsLabel: 'Suggested questions',
      suggestedQuestions: [
        'What field checks are mandatory before planting in this area?',
        'How does distance to mapped water affect our irrigation strategy and budget?',
        'Why are Zarafshan juniper, walnut, or hawthorn suited to Bostanlyk?',
        'Which datasets are still missing and why should we be cautious?',
      ],
      futureModulesTitle: 'Future AI Expansion Architecture',
      futureModulesSub:
        'Modular AI interfaces prepared for future integration without restructuring the application (not yet active).',
      comingSoonLabel: 'Coming Soon',
      futureModules: {
        forest_loss_prediction: {
          title: 'AI Forest-Loss Prediction',
          desc: 'Forecast elevated deforestation risk corridors using multi-year NDVI and access trends.',
        },
        satellite_image_analysis: {
          title: 'AI Satellite Image Analysis',
          desc: 'Automated visual inspection of georeferenced Before/After Sentinel-2 chips.',
        },
        inspection_report_analysis: {
          title: 'AI Inspection Report Analysis',
          desc: 'Structured synthesis of field inspector photos, GPS logs, and cause notes.',
        },
        environmental_report_generation: {
          title: 'AI Environmental Report Generation',
          desc: 'Drafting formal monthly and annual forestry briefs for government ministries.',
        },
        inspector_assignment_assistant: {
          title: 'AI-Assisted Inspector Assignment',
          desc: 'Optimal dispatch suggestions based on workload, district coverage, and travel time.',
        },
      },
    },
    inspectorPortal: {
      localMvpDisclosure:
        'Local MVP disclosure: territory filtering, reports, and points run locally in this browser via localStorage and IndexedDB — this is not secure server-side authorization or cross-device synchronization.',
      assignedTerritoryLabel: 'Assigned Territory',
      territoryPolygonsLabel: 'Territory loss polygons',
      territoryRestrictedHint:
        'Map panning, loss polygons, and task records are scoped to your assigned sector.',
      newIssueBtn: 'Yangi muammo haqida xabar',
      newIssueTitle: 'Yangi muammo haqida xabar (New Field Issue)',
      newIssueSubtitle:
        'Report newly observed deforestation, suspected logging, fire, construction, or degradation within your assigned territory.',
      submitIssueTab: 'Submit New Report',
      mySubmittedIssuesTab: 'Submitted Reports',
      issueCategoryLabel: 'Observed Issue Category',
      issueCategories: {
        deforestation: 'Tree Cover Loss / Deforestation',
        illegal_logging: 'Suspected Unpermitted Logging',
        fire: 'Wildfire / Burn Evidence',
        construction: 'Construction / Earthworks',
        degradation: 'Forest Degradation / Erosion',
      },
      urgencyLabel: 'Urgency',
      urgencyLevels: {
        low: 'Low',
        medium: 'Medium',
        high: 'High',
        critical: 'Critical',
      },
      observedDateLabel: 'Observed Date',
      pickLocationLabel: 'Select Map Location (Assigned Territory Only)',
      pickLocationHint: 'Tap inside your highlighted territory boundary to place the marker.',
      outsideTerritoryError:
        'Selected coordinates fall outside your assigned territory. Choose a location inside your sector.',
      useSectorCenterBtn: 'Reset to Sector Center',
      descriptionLabel: 'Detailed Field Description',
      descriptionPlaceholder:
        'Describe site observations, canopy impact, road access, and approximate extent...',
      envRecommendationLabel: 'Environmental Recommendation',
      envRecommendationPlaceholder:
        'Suggest restoration species, patrol reinforcement, fencing, or slope stabilization...',
      visitedDateLabel: 'Site Visit Date',
      suspectedUnverifiedNotice:
        'Honesty notice: submitted reports are logged as unverified suspected field observations pending Government verification — never automatically classified as confirmed illegal activity.',
      submitIssueBtn: 'Send to Government Review',
      issueSubmittedSuccess:
        'Report submitted for Government review as an unverified field observation.',
      reportStatuses: {
        pending_review: 'Pending Government Review',
        evidence_requested: 'More Evidence Requested',
        verified_issue: 'Verified by Government',
        rejected: 'Rejected / Closed',
        follow_up_assigned: 'Follow-Up Assigned',
      },
      addMoreEvidenceTitle: 'Upload Requested Additional Evidence',
      additionalNotesPlaceholder: 'Add requested clarification notes and observations...',
      submitAdditionalEvidenceBtn: 'Resubmit Evidence',
      noSubmittedReports: 'No independent field reports submitted yet.',
      taskCompletedHistoryTab: 'Completed & Submitted',
      gamificationTitle: 'Verified Performance & Points',
      pointsUnit: 'pts',
      totalPointsLabel: 'Total Points',
      completedTasksLabel: 'Verified Tasks',
      verifiedDiscoveriesLabel: 'Verified Discoveries',
      acceptedRecsLabel: 'Accepted Recommendations',
      pointsOnlyAfterGovNote:
        'Points are awarded strictly after Government verification; duplicate awards are blocked.',
      pointsRulesTitle: 'Verified Points Rules',
      pointsHistoryTitle: 'Points Ledger History',
      noPointsYet: 'No verified point awards recorded yet.',
      verifiedByLabel: 'Verified by',
      comingSoonRewardsTitle: 'Future Rewards (Coming Soon)',
      comingSoonRewardsSub:
        'Official recognition incentives will connect after ministry policy approval.',
      comingSoonBadge: 'Coming Soon',
      rewardTitles: {
        districtCommendation: 'District Forestry Commendation',
        fieldGearGrant: 'Field Survey Equipment Kit',
        trainingFellowship: 'GIS & Silviculture Fellowship',
        annualEcoAward: 'Annual Forest Guardian Recognition',
      },
      pointEvents: {
        approved_task: 'Approved completed task',
        on_time_completion: 'On-time completion',
        verified_new_issue: 'Verified new issue',
        quality_evidence: 'Quality evidence',
        accepted_recommendation: 'Accepted environmental recommendation',
        verified_prevention: 'Verified prevention achievement',
      },
      govDirectoryTab: 'Inspectors & Profiles',
      govIncomingTab: 'Incoming Reports & Recommendations',
      govIncomingReportsTitle: 'Incoming Field Issue Reports (“Yangi muammo haqida xabar”)',
      govTaskReportsTitle: 'Submitted Task Reports & Recommendations',
      approveVerifyBtn: 'Verify & Approve',
      rejectBtn: 'Reject',
      requestMoreEvidenceBtn: 'Request More Evidence',
      createFollowUpBtn: 'Create Follow-Up Assignment',
      followUpFormTitle: 'Create Follow-Up Inspection Task',
      grantQualityEvidenceLabel: 'Quality evidence (+15)',
      acceptRecommendationLabel: 'Accept environmental recommendation (+25)',
      grantVerifiedPreventionLabel: 'Verified prevention achievement (+100)',
      followUpCreatedSuccess: 'Follow-up inspection task assigned.',
      noIncomingReports: 'No independent field reports submitted yet.',
      territoryPolygonsListTitle: 'Loss Polygons in Assigned Territory',
      reportIssueHereBtn: 'Report Issue Here',
    },
  },

  ru: {
    appName: 'EcoLens',
    tagline: 'See the change. Protect the future.',
    pilotBadge: 'Bo‘stonliq tumani — Pilot hudud',
    demoBanner:
      'ДЕМО-РЕЖИМ — Показаны синтетические тестовые данные.',
    realModeBadge: 'Реальные данные',
    notAvailable: 'Нет данных',
    nav: {
      overview: 'Обзор',
      monitoring: 'Мониторинг лесов',
      inspectors: 'Инспекторы',
      inspections: 'Полевые инспекции',
      ai_advisor: 'AI Советник',
      reports: 'Отчёты',
      settings: 'Настройки',
      incidents: 'Мониторинг лесов',
      priorities: 'Полевые инспекции',
      analytics: 'Отчёты',
      validation: 'Отчёты',
    },
    topbar: {
      allRegions: 'Бостанлыкский район',
      bostanlyk: 'Bo‘stonliq tumani — Pilot hudud',
      zaamin: 'Бостанлыкский район',
      period: 'Период',
      dataSource: 'Режим данных',
      notifications: 'Уведомления',
      noNotifications: 'Новых уведомлений нет.',
      inspectorRole: 'Лесной ГИС-надзор',
      markRead: 'Прочитано',
    },
    kpi: {
      monitoredArea: 'Площадь мониторинга',
      forestCovered: 'Лесной покров',
      detectedLoss: 'Историческая потеря покрова',
      incidentsCount: 'Картированные полигоны',
      highPriority: 'Высокий приоритет',
      completedInspections: 'Завершённые инспекции',
    },
    causes: {
      possible_logging: 'Возможная вырубка',
      possible_wildfire: 'Возможный пожар',
      possible_construction: 'Строительство',
      possible_natural_degradation: 'Природная деградация',
      unknown: 'Неизвестно',
    },
    statuses: {
      pending: 'Ожидает',
      assigned: 'Назначено',
      in_progress: 'В работе',
      verified_forest_loss: 'Подтверждённая потеря',
      false_alert: 'Потеря не подтверждена',
      completed: 'Завершено',
    },
    priorities: {
      high: 'Высокий',
      medium: 'Средний',
      low: 'Низкий',
      incomplete: 'Не указан',
    },
    availability: {
      available: 'Доступен',
      field_duty: 'На выезде',
      busy: 'Занят',
      off_duty: 'Не на смене',
    },
    common: {
      hectares: 'га',
      viewBeforeAfter: 'До / После',
      openDetail: 'Подробнее',
      exportGeoJson: 'Экспорт GeoJSON',
      assignInspection: 'Назначить инспектора',
      copyCoordinates: 'Копировать координаты',
      copied: 'Скопировано',
      methodology: 'Методология',
      searchPlaceholder: 'Поиск...',
      resetFilters: 'Сбросить',
      tableView: 'Таблица',
      cardView: 'Карточки',
      backToList: 'Назад',
      cancel: 'Отмена',
      close: 'Закрыть',
      all: 'Все',
      overdue: 'Просрочено',
      demoData: 'Демо-данные',
      unavailable: 'Недоступно',
      technicalDetails: 'Технические детали',
    },
    roles: {
      government: 'Госорган',
      inspector: 'Инспектор',
    },
    inspectorNav: {
      inspector_dashboard: 'Обзор',
      inspector_tasks: 'Мои задачи',
      inspector_map: 'Моя территория',
      inspector_reports: 'Новый отчёт',
      inspector_profile: 'Профиль',
    },
    workflowStages: {
      detected: 'Выявлено',
      assigned: 'Назначено',
      accepted: 'Принято',
      in_progress: 'В работе',
      report_submitted: 'Отчёт отправлен',
      approved: 'Одобрено',
      revision_required: 'Запрошена повторная проверка',
      completed: 'Одобрено',
    },
    mapUi: {
      forestMap: 'Лес',
      satelliteMap: 'Спутник',
      terrainMap: 'Рельеф',
      standardMap: 'Стандарт',
      ndviMap: 'NDVI',
      compareYears: '2020 | 2021',
      singleView: 'Один вид',
      syncedViewsLabel: 'Синхронно 2020 ↔ 2021',
      legendTitle: 'Легенда',
      treeCover: 'Лесной покров',
      grassland: 'Луга и трава',
      waterBodies: 'Водные объекты',
      bareLand: 'Горы и открытые земли',
      ndviHighVeg: 'Высокая растительность (NDVI)',
      ndviModerateVeg: 'Умеренная растительность',
      ndviLowBare: 'Низкий NDVI / скалы / вода',
      historicalLoss: 'Историческая потеря (2018–2025)',
      inspectionLocations: 'Точки инспекций',
      activeTasksLegend: 'Активные задачи',
      completedInspectionsLegend: 'Выполненные проверки',
      newReportsLegend: 'Новые сообщения',
      waterReferenceLabel: 'Водный ориентир',
      districtBoundary: 'Граница Бостанлыкского района',
      worldCoverLayerLabel: 'ESA WorldCover 2021 (v2) · 10 м',
      sentinelCompositeNotice:
        'Sentinel-2 RGB годовой композит 2021 г. (10 м) — не онлайн',
      sentinel2020Notice:
        'Sentinel-2 RGB годовой композит 2020 г. (10 м) — не онлайн',
      ndvi2021Notice: 'Sentinel-2 NDVI годовой композит 2021 г. (10 м)',
      ndvi2020Notice: 'Sentinel-2 NDVI годовой композит 2020 г. (10 м)',
      ndviVisualOnlyDisclaimer:
        'Только для обзора: слой NDVI не выполняет самостоятельного выявления потерь леса.',
      standardLayerLabel: 'Стандартная карта OpenStreetMap',
      terrainLayerLabel: 'Слой рельефа OpenTopoMap · OpenStreetMap',
      terrascopeFallback:
        'Слой Terrascope WMS недоступен — активен резерв OpenStreetMap.',
      terrainFallback:
        'Слой рельефа недоступен — выполнен переход на резервный OpenStreetMap.',
      retryLayer: 'Повторить',
      datasetYearLabel: 'Год',
      resolutionLabel: 'Разрешение',
      sourceLabel: 'Источник',
      attributionLabel: 'Атрибуция',
      openDetailsAction: 'Открыть в мониторинге',
      openAdvisorAction: 'ИИ-рекомендации',
      zoomIn: 'Приблизить',
      zoomOut: 'Отдалить',
      resetView: 'По границам',
      layers: 'Слои',
      fullscreen: 'На весь экран',
      polygonsCount: 'полигонов',
      exitCompareLabel: 'Закрыть сравнение',
      compareDisclaimer:
        'Годовые композиты 2020 и 2021 гг. (только визуальный контекст — не доказательство «До/После» по событию).',
      annualTagShort: 'годовой композит · 10 м',
      osmFallbackBadge: 'OpenStreetMap (Резерв)',
      lossTimelineLabel: 'Потери по годам',
      allYearsShort: 'Все',
      detailsPanelTitle: 'Детали инцидента',
      showDetailsPanel: 'Детали',
      hideDetailsPanel: 'Скрыть панель',
      dragToCompareHint: 'Перетащите ползунок для сравнения 2020 и 2021 гг.',
      measureTool: 'Линейка',
      searchPolygonsPlaceholder: 'Поиск по ID или году...',
    },
    overviewUi: {
      welcomeTitle: 'Мониторинг лесов Бостанлыкского района',
      welcomeSubtitle:
        'Исторические наблюдения потерь древесного покрова Hansen GFC v1.13 и управление полевыми проверками (2018–2025).',
      openMonitoring: 'Открыть карту мониторинга',
      mappedLossLabel: 'Историческая потеря покрова',
      mappedPolygonsLabel: 'Картированные полигоны',
      assignedInspectorsLabel: 'Назначенные инспекторы',
      activeInspectionsLabel: 'Активные инспекции',
      lossSub: 'Hansen GFC v1.13 · 2018–2025',
      polygonsSub: 'В границах Бостанлыкского района',
      inspectorsSub: 'Штат Бостанлыка (Демо-список)',
      activeSub: 'Назначенные и выполняемые задачи',
      districtMapTitle: 'Интерактивная карта Бостанлыкского района',
      districtMapHint: 'Нажмите на красный полигон для перехода к деталям',
      annualChartTitle: 'Ежегодная потеря древесного покрова (2018–2025)',
      annualChartSub: 'Гектары по годам · Hansen GFC v1.13',
      recentAssignmentsTitle: 'Недавние назначения',
      viewAllWorkflow: 'Все инспекции',
      inspectorAvailabilityTitle: 'Доступность инспекторов',
      viewAllInspectors: 'Все инспекторы',
      noAssignments: 'Полевые задания ещё не назначены.',
    },
    monitoringUi: {
      title: 'Мониторинг лесов',
      subtitle: 'Bo‘stonliq tumani — Pilot hudud · Hansen GFC v1.13 (Landsat, ~30 м)',
      kpiLoss: 'Историческая потеря',
      kpiPolygons: 'Полигоны потерь',
      kpiDataset: 'Источник данных',
      yearFilterLabel: 'Фильтр по году',
      allYears: 'Все (2018–2025)',
      selectPolygonPrompt: 'Выберите красный полигон на карте',
      selectPolygonSub:
        'Нажмите на любой полигон в Бостанлыкском районе, чтобы просмотреть год наблюдения, площадь, координаты и назначить инспектора.',
      selectedPolygonTitle: 'Детали выбранного полигона',
      observationYear: 'Год наблюдения',
      areaLabel: 'Площадь (га)',
      coordinatesLabel: 'Координаты',
      sourceLabel: 'Источник данных',
      inspectionStatusLabel: 'Статус полевой проверки',
      notAssignedYet: 'Проверка не назначена',
      assignInspectorBtn: 'Назначить инспектора',
      annualStatsTitle: 'Ежегодная статистика потерь (2018–2025)',
      annualStatsSub: 'Нажмите на столбец для фильтрации полигонов по году',
      barClickHint: 'Нажмите для фильтра',
      noPolygonsForYear: 'Для выбранного года полигоны не зафиксированы.',
      historicalNoticeTitle: 'Историческое наблюдение',
      historicalNoticeBody:
        'Эти полигоны получены из внешнего исторического набора Hansen Global Forest Change v1.13 (~30 м) и не являются новыми случаями незаконной вырубки или независимо валидированными детекциями.',
      polygonsListTitle: 'Список полигонов',
      analyzeBtn: 'Aqlli tahlil',
      smartAnalysisTitle: 'Умный анализ леса',
      smartAnalysisSub: '13 детерминированных проверок · Только реальные данные',
      evidenceCompletenessLabel: 'Полнота данных',
      scientificAccuracyLabel: 'Научная точность',
      checksSectionTitle: 'Детальные проверки (13)',
      recommendationSectionTitle: 'Итоговая рекомендация',
      statusPassed: 'Пройдено',
      statusFailed: 'Ошибка',
      statusUnavailable: 'Недоступно',
      statusComingSoon: 'Скоро',
      closeAnalysis: 'Закрыть',
      verifiedLabel: 'Проверено',
      resultLabel: 'Результат',
      sourceShortLabel: 'Источник',
      accuracyMetricLabel: 'Точность',
      precisionMetricLabel: 'Precision',
      recallMetricLabel: 'Recall',
      f1MetricLabel: 'F1',
      awaitingValidationBadge: 'Validatsiya kutilmoqda',
      notDetectionAccuracyNote: 'Не точность детекции',
      aiAdvisorBtn: 'AI tavsiyalari',
    },
    inspectorsUi: {
      title: 'Инспекторы',
      subtitle: 'Профили инспекторов Бостанлыкского района, статус доступности и текущая загрузка.',
      searchPlaceholder: 'Поиск по имени или должности...',
      allAvailability: 'Все статусы',
      districtLabel: 'Закреплённый район',
      activeAssignments: 'Активные задачи',
      completedInspections: 'Завершено',
      viewProfile: 'Открыть профиль',
      assignTask: 'Назначить задачу',
      demoProfileNote:
        'Демо-данные: показаны смоделированные профили инспекторов; реальные госслужащие не выдуманы.',
      emptyState: 'Подходящие инспекторы не найдены.',
      profileModalTitle: 'Профиль инспектора',
      phoneLabel: 'Телефон',
      assignmentHistory: 'История проверок',
      noHistory: 'Для данного инспектора задания пока не назначены.',
    },
    reportsUi: {
      title: 'Отчёты и научный анализ',
      subtitle:
        'Историческая статистика Бостанлыка, оценка точности, методология и экспорт GeoJSON/CSV.',
      summaryTitle: 'Сводка по району',
      historicalRefNote:
        'Данные Hansen GFC v1.13 являются внешним историческим источником; статус независимой валидации показан отдельно.',
      exportGeoJsonTitle: 'Экспорт GeoJSON',
      exportGeoJsonSub: 'Полигоны потерь Бостанлыка (42 объекта)',
      exportCsvTitle: 'Таблица полигонов (CSV)',
      exportCsvSub: 'Координаты, площадь, год и источник',
      exportAnnualCsvTitle: 'Ежегодная статистика (CSV)',
      exportAnnualCsvSub: 'Гектары по годам 2018–2025',
      printReportTitle: 'Печать / PDF',
      printReportSub: 'Отчётный бланк формата A4',
      annualBreakdownTitle: 'Годовая разбивка потерь (2018–2025)',
      yearCol: 'Год',
      polygonsCol: 'Полигонов',
      areaCol: 'Площадь (га)',
      shareCol: 'Доля',
      validationTitle: 'Научная валидация и оценка точности',
      validationSub:
        'Независимая стратифицированная проверка по >= 50 точкам на основе высокоточных снимков или полевого GPS.',
      validationNotValidated:
        'Независимые точки валидации ещё не загружены. В режиме реальных данных показатели точности не выдумываются.',
      validationTargetMet: 'Точки валидации загружены, матрица ошибок рассчитана.',
      sampleCount: 'Выборка',
      precision: 'Точность (Precision)',
      recall: 'Полнота (Recall)',
      f1Score: 'F1-мера',
      confusionMatrix: 'Матрица ошибок',
      importValidation: 'Импорт CSV / GeoJSON',
      loadDemoValidation: 'Тест на 52 демо-точках',
      exportValidationCsv: 'Экспорт валидации CSV',
      methodologyTitle: 'Методология и источники данных',
      openMethodologyBtn: 'Открыть 11-шаговую методологию',
      limitationsTitle: 'Научные ограничения',
      limitationsBody:
        'Спутниковые индикаторы потери древесного покрова носят вспомогательный характер и не являются юридическим доказательством до проведения полевой проверки.',
      geotiffArchiveTitle: 'Архив GeoTIFF (.tif/.tiff)',
      geotiffArchiveSub: 'Локальное сохранение подлинных растров Earth Engine.',
      stageGeotiff: 'Загрузить .tif',
      noGeotiff: 'Файлы GeoTIFF пока не загружены.',
    },
    settingsUi: {
      title: 'Настройки',
      subtitle: 'Язык, оформление, режим данных и технические инструменты Earth Engine.',
      appearanceTitle: 'Язык и оформление',
      languageLabel: 'Язык интерфейса',
      themeLabel: 'Тема',
      lightMode: 'Светлая',
      darkMode: 'Тёмная',
      dataModeTitle: 'Режим данных',
      dataModeSub: 'Переключение между реальным набором Бостанлыка и демо-тестами.',
      realModeTitle: 'Режим реальных данных',
      realModeSub: 'Использует границы Бостанлыка, 42 полигона Hansen GFC v1.13 и импорт GeoJSON.',
      demoModeTitle: 'Демо-режим',
      demoModeSub: 'Синтетические данные для демонстрации сценариев.',
      resetDemoBtn: 'Сбросить демо-данные',
      geeToolsTitle: 'Инструменты Google Earth Engine',
      geeToolsSub:
        'Вынесены из основного экрана мониторинга для сохранения чистоты интерфейса.',
      downloadGeeScript: 'Скачать GEE-скрипт (.js)',
      openGeeEditor: 'Открыть Earth Engine Editor',
      importGeoJsonLabel: 'Импорт GeoJSON потерь',
      importMetadataLabel: 'Импорт метаданных JSON',
      importInspectorsLabel: 'Импорт списка инспекторов JSON',
      thresholdsTitle: 'Параметры алгоритма (для скрипта GEE)',
      ndviThresholdLabel: 'Порог падения NDVI',
      mmuLabel: 'Мин. площадь полигона (га)',
      cloudMaxLabel: 'Макс. облачность (%)',
      resetDefaults: 'По умолчанию',
    },
    workflowUi: {
      sharedLocalBanner:
        'Локальное хранение в браузере (задачи в localStorage, фото в IndexedDB) — без серверной синхронизации',
      demoRecordBadge: 'Демо-данные',
      historicalObservationBadge: 'Историческое наблюдение (Hansen GFC v1.13)',
      historicalObservationNote:
        'Историческое спутниковое наблюдение — не является новым инцидентом незаконной вырубки.',
      selectPolygonLabel: '1. Выберите полигон потерь леса',
      areaLabel: 'Площадь',
      yearLabel: 'Год',
      coordinatesLabel: 'Координаты',
      dataSourceLabel: 'Источник данных',
      priorityLabel: 'Приоритет',
      deadlineLabel: 'Срок',
      instructionsLabel: 'Инструкции',
      dispatchButton: 'Назначить инспекцию',
      acceptTask: 'Принять задачу',
      startInspection: 'Начать проверку',
      submitReport: 'Отправить отчёт',
      viewOnMap: 'На карте',
      openDirections: 'Маршрут',
      uploadPhotos: 'Загрузить фото',
      inspectionNotesLabel: 'Заметки и результаты осмотра',
      observedCauseLabel: 'Наблюдаемая причина',
      verificationDecisionLabel: 'Результат проверки',
      confirmLossOption: 'Подтвердить потерю леса',
      rejectLossOption: 'Потеря не подтверждена',
      followUpOption: 'Требуется повторный осмотр',
      causeLogging: 'Вырубка',
      causeFire: 'Пожар',
      causeConstruction: 'Строительство',
      causeNatural: 'Природная деградация',
      causeUnknown: 'Неизвестно',
      approveReport: 'Одобрить отчёт',
      requestAnotherInspection: 'Запросить повторную проверку',
      reviewNotesPlaceholder: 'Добавьте комментарий или указания для повторной проверки...',
      taskMonitoringTab: 'Контроль задач',
      assignInspectorTab: 'Назначить инспектора',
      submittedReportsTab: 'Отправленные отчёты',
      inspectorManagementTab: 'Инспекторы',
      fieldLogTab: 'Полевой журнал',
      photosStoredIdbNote: 'Фото сохраняются локально в IndexedDB этого браузера.',
      activeTasksMetric: 'Активные задачи',
      inspectorCol: 'Инспектор',
      statusCol: 'Статус',
      actionsCol: 'Действия',
      reassignBtn: 'Переназначить',
      reviewBtn: 'Проверить',
      selectInspectorStep: '2. Выберите инспектора (район, доступность и загрузка)',
      recommendedMatch: 'Рекомендуемый',
      localOnlyInspectorNote:
        'Задания и отчёты хранятся локально в этом браузере без синхронизации между устройствами.',
      myReportsSubmitTab: 'Отправить отчёт',
      myReportsHistoryTab: 'История отчётов',
      notificationsTitle: 'Уведомления',
      markAllRead: 'Прочитать все',
      noNotifications: 'Уведомлений пока нет.',
      noActiveTasks: 'Активных заданий нет.',
      selectTaskLabel: 'Выберите назначенную задачу',
      notesPlaceholder: 'Опишите состояние покрова, следы на местности и наблюдения...',
    },
    aiAdvisorUi: {
      pageTitle: 'AI Tavsiyalari — EcoLens AI Advisor',
      pageSubtitle:
        'Советник по лесовосстановлению, анализу воды и земель Бостанлыкского района на основе проверенных фактов и программных расчётов.',
      areaSelectorLabel: 'Выберите полигон или кластер Бостанлыка',
      searchAreaPlaceholder: 'Поиск по ID полигона или году...',
      polygonsGroupLabel: 'Картированные полигоны потерь',
      clustersGroupLabel: 'Кластеры Бостанлыкского района',
      analyzeBtn: 'Сформировать AI-рекомендации',
      analyzingBtn: 'Анализ...',
      refreshBtn: 'Обновить рекомендации',
      geminiActiveBadge: 'Анализ Gemini AI',
      fallbackBadge: 'Детерминированный резерв',
      notGeneratedYet: 'AI-рекомендации ещё не сформированы',
      notGeneratedHint:
        'Нажмите «Сформировать AI-рекомендации», чтобы получить анализ по восстановлению леса, породам, водным ресурсам и плану действий.',
      honestyBannerTitle: 'Принцип честного и прозрачного анализа',
      honestyBannerBody:
        'Проверенные факты, программные расчёты и рекомендации ИИ строго разделены. Перед фактической посадкой обязательна полевая экологическая и почвенная проверка.',
      verifiedFactsTitle: '1. Проверенные факты',
      calculatedEstimatesTitle: '2. Программные расчёты',
      aiRecommendationsTitle: '3. Рекомендации ИИ',
      missingDataTitle: '4. Недостающие данные (Скоро / Полевой осмотр)',
      suitabilityTitle: 'Пригодность участка и экологические ограничения',
      suitabilityPrerequisites: 'Обязательные предпосадочные проверки',
      restorationTitle: 'Лесовосстановление и расчёт саженцев',
      spacingLabel: 'Схема посадки',
      effectiveAreaShareLabel: 'Доля пригодной площади (%)',
      mortalityBufferLabel: 'Страховой резерв (%)',
      baseSeedlingsLabel: 'Базовых саженцев',
      bufferSeedlingsLabel: 'Резерв на приживаемость',
      totalSeedlingsLabel: 'Всего саженцев',
      speciesTitle: 'Рекомендуемые местные породы деревьев',
      seasonAndMaintenanceTitle: 'Сезон посадки и план ухода',
      waterLandTitle: 'Водные ресурсы и анализ земель',
      waterFeatureCol: 'Опорный водный объект',
      distanceCol: 'Расчётное расстояние',
      referenceTypeCol: 'Статус данных',
      nearestRoadLabel: 'Ближайшая автодорога',
      irrigationTierLabel: 'Логистика полива',
      tierLow: 'Близко к воде (<= 1.5 км)',
      tierModerate: 'Средний подвоз (1.5–5 км)',
      tierHigh: 'Сложная логистика (> 5 км)',
      soilAndSlopeLabel: 'Рельеф (DEM) и почва',
      preventionTitle: 'Предотвращение вырубок и контроль',
      monitoringCol: 'Мониторинг и инспекции',
      measuresCol: 'Профилактические меры',
      verificationCol: 'Дополнительная проверка',
      assignInspectorCta: 'Назначить инспектора на участок',
      budgetTitle: 'Калькулятор сметы (UZS)',
      budgetSub:
        'Все суммы рассчитываются программно от площади, числа саженцев и расстояния. Измените базовые ставки под тарифы местных питомников.',
      resetPricesBtn: 'Сбросить базовые цены',
      unitPriceLabels: {
        seedling: 'Цена 1 саженца (UZS)',
        planting: 'Посадка / саженец (UZS)',
        irrigation: 'Полив / га / год (UZS)',
        transport: 'Транспорт / км / га (UZS)',
        maintenance: 'Уход / га / год (UZS)',
        years: 'Срок ухода (лет)',
        survey: 'Экологическое обследование (UZS)',
      },
      expenseItemCol: 'Статья расходов',
      formulaCol: 'Формула расчёта',
      subtotalCol: 'Сумма (UZS)',
      totalBudgetLabel: 'Ориентировочный итоговый бюджет',
      costPerHaLabel: 'Средние затраты на 1 га',
      envDevTitle: 'Экологическое развитие и план действий',
      benefitsTitle: 'Ожидаемый экологический эффект',
      actionPlanTitle: 'Приоритетный план действий',
      shortTermLabel: 'Краткосрочный (0–3 мес.)',
      mediumTermLabel: 'Среднесрочный (3–12 мес.)',
      longTermLabel: 'Долгосрочный (1–3 года)',
      caveatsTitle: 'Научные ограничения и предупреждения',
      chatTitle: 'Интерактивный AI-помощник',
      chatSub: 'Задайте уточняющие вопросы по выбранному участку Бостанлыка',
      chatPlaceholder: 'Спросите о породах деревьев, воде, бюджете или полевой проверке...',
      chatSendBtn: 'Отправить',
      chatEmpty:
        'Задайте вопрос по выбранному участку или выберите один из предложенных вариантов ниже.',
      suggestedQuestionsLabel: 'Примеры вопросов',
      suggestedQuestions: [
        'Какие полевые проверки обязательны перед началом посадки на этом участке?',
        'Как расстояние до водного объекта влияет на стратегию полива и бюджет?',
        'Почему для Бостанлыка рекомендуются арча, грецкий орех и боярышник?',
        'Каких данных сейчас не хватает и почему нужна осторожность?',
      ],
      futureModulesTitle: 'Архитектура будущего развития ИИ',
      futureModulesSub:
        'Модульные интерфейсы ИИ для дальнейшего расширения без перестройки приложения (пока не активны).',
      comingSoonLabel: 'Скоро',
      futureModules: {
        forest_loss_prediction: {
          title: 'ИИ-прогноз потерь леса',
          desc: 'Прогнозирование зон повышенного риска по многолетним трендам NDVI и доступности.',
        },
        satellite_image_analysis: {
          title: 'ИИ-анализ спутниковых снимков',
          desc: 'Автоматический визуальный разбор привязанных снимков Sentinel-2 До/После.',
        },
        inspection_report_analysis: {
          title: 'ИИ-анализ отчётов инспекции',
          desc: 'Структурирование полевых фото, GPS-координат и заметок инспекторов.',
        },
        environmental_report_generation: {
          title: 'ИИ-генерация экологических отчётов',
          desc: 'Подготовка проектов официальных сводок для министерств и хокимиятов.',
        },
        inspector_assignment_assistant: {
          title: 'ИИ-помощник назначения инспекторов',
          desc: 'Рекомендации по распределению выездов с учётом загрузки и маршрутов.',
        },
      },
    },
    inspectorPortal: {
      localMvpDisclosure:
        'Уведомление о локальном MVP: фильтрация территорий, отчёты и баллы работают локально в браузере (localStorage и IndexedDB) и не являются серверной авторизацией или межустройственной синхронизацией.',
      assignedTerritoryLabel: 'Закреплённая территория',
      territoryPolygonsLabel: 'Полигоны потерь на территории',
      territoryRestrictedHint:
        'Карта, полигоны потерь и задачи ограничены вашим закреплённым сектором.',
      newIssueBtn: 'Yangi muammo haqida xabar',
      newIssueTitle: 'Yangi muammo haqida xabar (Новое сообщение о проблеме)',
      newIssueSubtitle:
        'Сообщите о новых случаях вырубки, пожара, строительства или деградации в пределах вашей территории.',
      submitIssueTab: 'Отправить сообщение',
      mySubmittedIssuesTab: 'Мои сообщения',
      issueCategoryLabel: 'Категория нарушения',
      issueCategories: {
        deforestation: 'Потеря древесного покрова',
        illegal_logging: 'Предполагаемая незаконная рубка',
        fire: 'Пожар / следы гари',
        construction: 'Строительство / земляные работы',
        degradation: 'Деградация леса / эрозия',
      },
      urgencyLabel: 'Срочность',
      urgencyLevels: {
        low: 'Низкая',
        medium: 'Средняя',
        high: 'Высокая',
        critical: 'Критическая',
      },
      observedDateLabel: 'Дата наблюдения',
      pickLocationLabel: 'Выберите точку на карте (только в вашей территории)',
      pickLocationHint: 'Нажмите внутри границ вашего сектора для установки метки.',
      outsideTerritoryError:
        'Выбранная точка находится за пределами вашей территории. Выберите место внутри сектора.',
      useSectorCenterBtn: 'Центр сектора',
      descriptionLabel: 'Подробное описание',
      descriptionPlaceholder:
        'Опишите состояние участка, признаки повреждений, подъездные пути и масштаб...',
      envRecommendationLabel: 'Экологическая рекомендация инспектора',
      envRecommendationPlaceholder:
        'Предложите меры восстановления, охрану участка, посадку пород или укрепление склона...',
      visitedDateLabel: 'Дата выезда на участок',
      suspectedUnverifiedNotice:
        'Важно: отправленные сообщения регистрируются как неподтверждённое наблюдение до проверки госорганом и никогда не классифицируются автоматически как подтверждённое правонарушение.',
      submitIssueBtn: 'Отправить на проверку госоргану',
      issueSubmittedSuccess:
        'Сообщение отправлено на проверку госоргану как неподтверждённое наблюдение.',
      reportStatuses: {
        pending_review: 'Ожидает проверки госоргана',
        evidence_requested: 'Запрошены доп. доказательства',
        verified_issue: 'Подтверждено госорганом',
        rejected: 'Отклонено / закрыто',
        follow_up_assigned: 'Назначена доп. проверка',
      },
      addMoreEvidenceTitle: 'Загрузить запрошенные доказательства',
      additionalNotesPlaceholder: 'Дополнительные полевые заметки и пояснения...',
      submitAdditionalEvidenceBtn: 'Отправить повторно',
      noSubmittedReports: 'Самостоятельные сообщения пока не отправлялись.',
      taskCompletedHistoryTab: 'Выполненные и отправленные',
      gamificationTitle: 'Подтверждённая эффективность и баллы',
      pointsUnit: 'б.',
      totalPointsLabel: 'Всего баллов',
      completedTasksLabel: 'Подтверждённые задачи',
      verifiedDiscoveriesLabel: 'Подтверждённые выявления',
      acceptedRecsLabel: 'Принятые рекомендации',
      pointsOnlyAfterGovNote:
        'Баллы начисляются только после подтверждения госорганом; повторное начисление заблокировано.',
      pointsRulesTitle: 'Правила начисления баллов',
      pointsHistoryTitle: 'История начислений',
      noPointsYet: 'Подтверждённых начислений пока нет.',
      verifiedByLabel: 'Подтверждено',
      comingSoonRewardsTitle: 'Будущие награды (Скоро)',
      comingSoonRewardsSub:
        'Официальная система поощрений будет подключена на следующем этапе.',
      comingSoonBadge: 'Скоро',
      rewardTitles: {
        districtCommendation: 'Почётная грамота района',
        fieldGearGrant: 'Комплект полевого снаряжения',
        trainingFellowship: 'Курс по ГИС и лесоводству',
        annualEcoAward: 'Ежегодная премия защитника леса',
      },
      pointEvents: {
        approved_task: 'Одобренная выполненная задача',
        on_time_completion: 'Выполнение в срок',
        verified_new_issue: 'Подтверждённая новая проблема',
        quality_evidence: 'Качественные фото и доказательства',
        accepted_recommendation: 'Принятая экологическая рекомендация',
        verified_prevention: 'Подтверждённое предотвращение ущерба',
      },
      govDirectoryTab: 'Инспекторы и профили',
      govIncomingTab: 'Входящие отчёты и рекомендации',
      govIncomingReportsTitle: 'Самостоятельные сообщения («Yangi muammo haqida xabar»)',
      govTaskReportsTitle: 'Отчёты по задачам и рекомендации',
      approveVerifyBtn: 'Подтвердить и одобрить',
      rejectBtn: 'Отклонить',
      requestMoreEvidenceBtn: 'Запросить ещё данные',
      createFollowUpBtn: 'Создать контрольное задание',
      followUpFormTitle: 'Создать задачу на дополнительную проверку',
      grantQualityEvidenceLabel: 'Качественные доказательства (+15)',
      acceptRecommendationLabel: 'Принять экологическую рекомендацию (+25)',
      grantVerifiedPreventionLabel: 'Предотвращение ущерба (+100)',
      followUpCreatedSuccess: 'Контрольное задание создано и направлено инспектору.',
      noIncomingReports: 'Входящих сообщений от инспекторов пока нет.',
      territoryPolygonsListTitle: 'Полигоны потерь на закреплённой территории',
      reportIssueHereBtn: 'Сообщить о проблеме здесь',
    },
  },
};
