/*******************************************************************************
 * AGE 418 - Practical Assignment 1
 * Section 1.5  Rainfall and Temperature Variability Analysis
 * Kondoa and Bahi Districts, Dodoma Region, Tanzania (2016-2026)
 *
 * HOW TO RUN: Set STEP = 1, 2, 3 and press Run.
 *   STEP 1  Rainfall anomalies relative to 1991-2020 baseline
 *   STEP 2  Dry-spell frequency & dry days (rain < 1 mm/day) during Msimu
 *   STEP 3  Temperature anomalies (°C) & export CSV tables
 ******************************************************************************/

var STEP = 1;

// ============================ SETTINGS ======================================
var PROJECT = 'calm-producer-516011-v9';
var NATIONAL_WARDS = 'projects/calm-producer-516011-v9/assets/tz_wards_2022_gee';
var DRIVE_FOLDER = 'AGE418_1.5_climate';
var DISTRICT_NAMES = ['Kondoa', 'Bahi'];
var COLOURS = {Kondoa: '1b9e77', Bahi: 'd95f02'};

var wards = ee.FeatureCollection(NATIONAL_WARDS)
  .filter(ee.Filter.eq('reg_name', 'Dodoma'))
  .filter(ee.Filter.inList('dist_name', DISTRICT_NAMES));
var districts = ee.FeatureCollection(DISTRICT_NAMES.map(function (name) {
  return ee.Feature(wards.filter(ee.Filter.eq('dist_name', name)).geometry().dissolve(1), {DISTRICT: name});
}));
var studyArea = districts.geometry();

var chirps = ee.ImageCollection('UCSB-CHC/CHIRPS/V3/DAILY_RNL').select('precipitation');
var era = ee.ImageCollection('ECMWF/ERA5_LAND/DAILY_AGGR').select('temperature_2m')
  .map(function (img) { return img.subtract(273.15).rename('Tmean').copyProperties(img, ['system:time_start']); });

// ============================ STEP 1: RAINFALL ANOMALIES ====================
if (STEP >= 1) {
  var climRain = ee.ImageCollection.fromImages(ee.List.sequence(1991, 2020).map(function (y) {
    return chirps.filter(ee.Filter.calendarRange(y, y, 'year')).sum();
  })).mean();

  var rainAnomFc = ee.FeatureCollection(ee.List.sequence(2016, 2025).map(function (y) {
    var ann = chirps.filter(ee.Filter.calendarRange(y, y, 'year')).sum();
    var anom = ann.subtract(climRain);
    var st = anom.reduceRegions({collection: districts, reducer: ee.Reducer.mean(), scale: 5566});
    return ee.Feature(null, {
      year: ee.Number(y).format('%d'),
      Kondoa_Rain_Anom_mm: st.filter(ee.Filter.eq('DISTRICT', 'Kondoa')).first().get('mean'),
      Bahi_Rain_Anom_mm: st.filter(ee.Filter.eq('DISTRICT', 'Bahi')).first().get('mean')
    });
  }));

  print(ui.Chart.feature.byFeature(rainAnomFc, 'year', ['Kondoa_Rain_Anom_mm', 'Bahi_Rain_Anom_mm'])
    .setChartType('ColumnChart')
    .setOptions({title: 'Annual Rainfall Anomaly vs 1991-2020 Baseline (mm)',
                 vAxis: {title: 'Anomaly (mm)'}, colors: ['#' + COLOURS.Kondoa, '#' + COLOURS.Bahi]}));
}

// ============================ STEP 2: DRY-SPELL FREQUENCY ===================
if (STEP >= 2) {
  // Count dry days (< 1 mm) during core rainy season (Dec - Apr)
  var dryDaysFc = ee.FeatureCollection(ee.List.sequence(2016, 2025).map(function (y) {
    var s = ee.Date.fromYMD(y, 12, 1);
    var seasonCol = chirps.filterDate(s, s.advance(5, 'month'));
    var dryCount = seasonCol.map(function (img) { return img.lt(1); }).sum();
    var st = dryCount.reduceRegions({collection: districts, reducer: ee.Reducer.mean(), scale: 5566});
    return ee.Feature(null, {
      season: ee.Number(y).format('%d') + '/' + ee.Number(y).add(1).format('%d').slice(2),
      Kondoa_Dry_Days: st.filter(ee.Filter.eq('DISTRICT', 'Kondoa')).first().get('mean'),
      Bahi_Dry_Days: st.filter(ee.Filter.eq('DISTRICT', 'Bahi')).first().get('mean')
    });
  }));

  print('STEP 2 - Dry Days (<1 mm) during Dec-Apr Growing Season:', dryDaysFc);
  print(ui.Chart.feature.byFeature(dryDaysFc, 'season', ['Kondoa_Dry_Days', 'Bahi_Dry_Days'])
    .setChartType('ColumnChart')
    .setOptions({title: 'Dry Days (<1 mm) During Core Growing Season (Dec-Apr)',
                 vAxis: {title: 'Number of Dry Days'}, colors: ['#' + COLOURS.Kondoa, '#' + COLOURS.Bahi]}));
}

// ============================ STEP 3: EXPORTS ===============================
if (STEP >= 3) {
  Export.table.toDrive({
    collection: rainAnomFc, description: 'T1_5_01_annual_rainfall_anomalies',
    folder: DRIVE_FOLDER, fileFormat: 'CSV'
  });
  Export.table.toDrive({
    collection: dryDaysFc, description: 'T1_5_02_seasonal_dry_days',
    folder: DRIVE_FOLDER, fileFormat: 'CSV'
  });
  print('STEP 3 - Export tasks ready in Tasks tab.');
}
