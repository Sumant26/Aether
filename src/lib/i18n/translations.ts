export type LanguageCode = 'en' | 'hi' | 'es' | 'fr' | 'ja' | 'zh' | 'ar';

export interface LanguagePack {
  code: LanguageCode;
  label: string;
  dir: 'ltr' | 'rtl';
  subtitle: string;
  updatingAirshed: string;
  enrichingDetails: string;
  searchPlaceholder: string;
  radiusLabel: string;
  tabs: {
    overview: string;
    trees: string;
    actions: string;
    policies: string;
    compare: string;
    community: string;
    routes: string;
  };
  map: {
    satellite: string;
    satelliteOn: string;
    drawArea: string;
    existingTrees: string;
    addTreesHere: string;
    sensors: string;
    schools: string;
    wind: string;
  };
  sections: {
    historicalOutlook: string;
    interventionSimulator: string;
    pollutionDrivers: string;
    existingTreesEst: string;
    oneTreeYear: string;
    whereAddMore: string;
    cleanRouteTitle: string;
    smokeAlertTitle: string;
  };
}

export const LANGUAGES: Record<LanguageCode, LanguagePack> = {
  en: {
    code: 'en',
    label: 'English',
    dir: 'ltr',
    subtitle: 'Global Air Quality Atlas & Ecological Planner',
    updatingAirshed: 'Updating airshed',
    enrichingDetails: 'Enriching satellite & trees...',
    searchPlaceholder: 'Search any place globally',
    radiusLabel: 'Radius',
    tabs: {
      overview: 'Forecast & Simulator',
      trees: 'Trees & Species',
      actions: 'Actions & Keep AQI Good',
      policies: 'Gov & Private Companies',
      compare: 'Compare Cities',
      routes: 'Clean Route',
      community: 'Watchlist & Tracker',
    },
    map: {
      satellite: 'Satellite',
      satelliteOn: 'Satellite On',
      drawArea: 'Draw Area',
      existingTrees: 'Existing Trees',
      addTreesHere: 'Add Trees Here',
      sensors: 'Sensors',
      schools: 'Schools',
      wind: 'Wind',
    },
    sections: {
      historicalOutlook: 'Historical Trajectory & 2035 Outlook',
      interventionSimulator: 'Intervention Simulator',
      pollutionDrivers: 'Pollution Drivers & Airshed',
      existingTreesEst: 'Existing Trees (Est.)',
      oneTreeYear: '1 Mature Tree / Year',
      whereAddMore: 'Where We Can Add More',
      cleanRouteTitle: 'Cleanest-Air Commute & Walking Route Planner',
      smokeAlertTitle: 'Upwind Fire & Smoke Arrival Forecast',
    },
  },
  hi: {
    code: 'hi',
    label: 'हिन्दी',
    dir: 'ltr',
    subtitle: 'वैश्विक वायु गुणवत्ता एटलस और पारिस्थितिक योजनाकार',
    updatingAirshed: 'डेटा अपडेट हो रहा है',
    enrichingDetails: 'सैटेलाइट और पेड़ों का विवरण लोड हो रहा है...',
    searchPlaceholder: 'दुनिया भर में कोई भी स्थान खोजें',
    radiusLabel: 'दायरा',
    tabs: {
      overview: 'पूर्वानुमान और सिम्युलेटर',
      trees: 'पेड़ और प्रजातियाँ',
      actions: 'उपाय और स्वच्छ हवा',
      policies: 'सरकार और कंपनियाँ',
      compare: 'शहरों की तुलना',
      routes: 'स्वच्छ मार्ग',
      community: 'वॉचलिस्ट और ट्रैकर',
    },
    map: {
      satellite: 'सैटेलाइट',
      satelliteOn: 'सैटेलाइट चालू',
      drawArea: 'क्षेत्र बनाएं',
      existingTrees: 'मौजूदा पेड़',
      addTreesHere: 'यहाँ पेड़ लगाएं',
      sensors: 'सेंसर',
      schools: 'स्कूल',
      wind: 'हवा',
    },
    sections: {
      historicalOutlook: 'ऐतिहासिक रुझान और 2035 पूर्वानुमान',
      interventionSimulator: 'हस्तक्षेप सिम्युलेटर',
      pollutionDrivers: 'प्रदूषण के मुख्य स्रोत',
      existingTreesEst: 'मौजूदा पेड़ (अनुमानित)',
      oneTreeYear: '1 परिपक्व पेड़ / वर्ष',
      whereAddMore: 'कहाँ और पेड़ लगाए जा सकते हैं',
      cleanRouteTitle: 'सबसे स्वच्छ हवा वाला पैदल और साइकिल मार्ग',
      smokeAlertTitle: 'हवा की दिशा से धुआँ और आग की चेतावनी',
    },
  },
  es: {
    code: 'es',
    label: 'Español',
    dir: 'ltr',
    subtitle: 'Atlas Global de Calidad del Aire y Planificación Ecológica',
    updatingAirshed: 'Actualizando cuenca',
    enrichingDetails: 'Cargando satélite y árboles...',
    searchPlaceholder: 'Buscar cualquier lugar del mundo',
    radiusLabel: 'Radio',
    tabs: {
      overview: 'Pronóstico y Simulador',
      trees: 'Árboles y Especies',
      actions: 'Acciones y Aire Limpio',
      policies: 'Gobierno y Empresas',
      compare: 'Comparar Ciudades',
      routes: 'Ruta Limpia',
      community: 'Alertas y Seguimiento',
    },
    map: {
      satellite: 'Satélite',
      satelliteOn: 'Satélite Activo',
      drawArea: 'Dibujar Área',
      existingTrees: 'Árboles Actuales',
      addTreesHere: 'Plantar Aquí',
      sensors: 'Sensores',
      schools: 'Escuelas',
      wind: 'Viento',
    },
    sections: {
      historicalOutlook: 'Trayectoria Histórica y Horizonte 2035',
      interventionSimulator: 'Simulador de Intervención',
      pollutionDrivers: 'Fuentes de Contaminación',
      existingTreesEst: 'Árboles Existentes (Est.)',
      oneTreeYear: '1 Árbol Maduro / Año',
      whereAddMore: 'Dónde Añadir Más Árboles',
      cleanRouteTitle: 'Planificador de Ruta con Aire Más Limpio',
      smokeAlertTitle: 'Pronóstico de Humo e Incendios Barlovento',
    },
  },
  fr: {
    code: 'fr',
    label: 'Français',
    dir: 'ltr',
    subtitle: 'Atlas Mondial de la Qualité de l’Air et Planificateur Écologique',
    updatingAirshed: 'Mise à jour...',
    enrichingDetails: 'Chargement satellite et arbres...',
    searchPlaceholder: 'Rechercher un lieu dans le monde',
    radiusLabel: 'Rayon',
    tabs: {
      overview: 'Prévisions et Simulateur',
      trees: 'Arbres et Espèces',
      actions: 'Actions et Air Pur',
      policies: 'Gouvernement et Entreprises',
      compare: 'Comparer Villes',
      routes: 'Itinéraire Sain',
      community: 'Suivi et Alertes',
    },
    map: {
      satellite: 'Satellite',
      satelliteOn: 'Satellite Actif',
      drawArea: 'Tracer Zone',
      existingTrees: 'Arbres Existants',
      addTreesHere: 'Planter Ici',
      sensors: 'Capteurs',
      schools: 'Écoles',
      wind: 'Vent',
    },
    sections: {
      historicalOutlook: 'Trajectoire Historique et Horizon 2035',
      interventionSimulator: 'Simulateur d’Intervention',
      pollutionDrivers: 'Sources de Pollution',
      existingTreesEst: 'Arbres Existants (Est.)',
      oneTreeYear: '1 Arbre Mature / An',
      whereAddMore: 'Où Ajouter Plus d’Arbres',
      cleanRouteTitle: 'Itinéraire Piéton / Vélo à Air Pur',
      smokeAlertTitle: 'Prévision d’Arrivée de Fumée en Amont',
    },
  },
  ja: {
    code: 'ja',
    label: '日本語',
    dir: 'ltr',
    subtitle: '世界大気質アトラス・都市緑化プランナー',
    updatingAirshed: '大気データを更新中',
    enrichingDetails: '衛星・樹木データを取得中...',
    searchPlaceholder: '世界中の都市・地域を検索',
    radiusLabel: '半径',
    tabs: {
      overview: '予測・シミュレーター',
      trees: '樹木と在来種',
      actions: '対策と長期維持',
      policies: '政府・民間企業',
      compare: '都市比較',
      routes: 'クリーン経路',
      community: '監視リスト・植樹記録',
    },
    map: {
      satellite: '衛星写真',
      satelliteOn: '衛星表示中',
      drawArea: '範囲を描画',
      existingTrees: '既存の樹冠',
      addTreesHere: '植樹候補地',
      sensors: 'センサー',
      schools: '学校・病院',
      wind: '風向',
    },
    sections: {
      historicalOutlook: '過去推移と2035年予測',
      interventionSimulator: '対策シミュレーター',
      pollutionDrivers: '主な汚染源',
      existingTreesEst: '既存の樹木数（推定）',
      oneTreeYear: '成木1本 / 年',
      whereAddMore: '追加植樹できる場所',
      cleanRouteTitle: 'きれいな空気の通勤・歩行ルート',
      smokeAlertTitle: '風上からの煙・エアロゾル到達予測',
    },
  },
  zh: {
    code: 'zh',
    label: '中文',
    dir: 'ltr',
    subtitle: '全球空气质量地图与生态规划平台',
    updatingAirshed: '正在更新数据',
    enrichingDetails: '正在加载卫星与树木数据...',
    searchPlaceholder: '搜索全球任意地点',
    radiusLabel: '半径',
    tabs: {
      overview: '预测与模拟器',
      trees: '树木与本土物种',
      actions: '行动与长效保持',
      policies: '政府与企业行动',
      compare: '城市对比',
      routes: '清新路线',
      community: '关注列表与种树追踪',
    },
    map: {
      satellite: '卫星图',
      satelliteOn: '卫星图开启',
      drawArea: '绘制区域',
      existingTrees: '现有树冠',
      addTreesHere: '新增植树区',
      sensors: '监测站',
      schools: '学校医院',
      wind: '风向',
    },
    sections: {
      historicalOutlook: '历年趋势与2035年预测',
      interventionSimulator: '治理措施模拟器',
      pollutionDrivers: '污染来源构成',
      existingTreesEst: '现有树木估算',
      oneTreeYear: '单棵成年树 / 年',
      whereAddMore: '可新增植树空间',
      cleanRouteTitle: '低污染步行与骑行路线规划',
      smokeAlertTitle: '上风向烟羽与沙尘到达预报',
    },
  },
  ar: {
    code: 'ar',
    label: 'العربية',
    dir: 'rtl',
    subtitle: 'الأطلس العالمي لجودة الهواء والتخطيط البيئي',
    updatingAirshed: 'جارٍ التحديث',
    enrichingDetails: 'جارٍ تحميل بيانات الأقمار الصناعية والأشجار...',
    searchPlaceholder: 'ابحث عن أي موقع في العالم',
    radiusLabel: 'نصف القطر',
    tabs: {
      overview: 'التوقعات والمحاكي',
      trees: 'الأشجار والأنواع المحلية',
      actions: 'الإجراءات واستدامة الهواء',
      policies: 'الحكومة والشركات',
      compare: 'مقارنة المدن',
      routes: 'المسار الأنظف',
      community: 'المراقبة ومتابعة التشجير',
    },
    map: {
      satellite: 'قمر صناعي',
      satelliteOn: 'القمر الصناعي مفعل',
      drawArea: 'رسم منطقة',
      existingTrees: 'الأشجار الحالية',
      addTreesHere: 'أماكن التشجير',
      sensors: 'المستشعرات',
      schools: 'المدارس',
      wind: 'الرياح',
    },
    sections: {
      historicalOutlook: 'المسار التاريخي وتوقعات 2035',
      interventionSimulator: 'محاكي التدخلات البيئية',
      pollutionDrivers: 'مصادر التلوث الرئيسية',
      existingTreesEst: 'الأشجار الحالية (تقدير)',
      oneTreeYear: 'شجرة ناضجة / سنة',
      whereAddMore: 'أماكن إضافة المزيد من الأشجار',
      cleanRouteTitle: 'مخطط مسار المشي والتنقل الأنظف هواءً',
      smokeAlertTitle: 'توقعات وصول الدخان والغبار من اتجاه الرياح',
    },
  },
};
