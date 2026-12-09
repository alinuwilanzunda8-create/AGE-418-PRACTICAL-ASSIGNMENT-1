/*******************************************************************************
 * AGE 418 - Practical Assignment 1
 * Section 1.7  Integrated Climate-Vegetation and Precision Agriculture Assessment
 * Kondoa and Bahi Districts, Dodoma Region, Tanzania (2016-2026)
 *
 * HOW TO RUN: Set STEP = 1, 2 and press Run.
 *   STEP 1  Statistical correlation (Pearson r) between lagged rainfall, temperature,
 *           and cropland NDVI/NDMI anomalies (2019-2025)
 *   STEP 2  Precision agriculture management zoning & export summary CSV
 ******************************************************************************/

var STEP = 1;

// ============================ SETTINGS ======================================
var PROJECT = 'calm-producer-516011-v9';
var NATIONAL_WARDS = 'projects/calm-producer-516011-v9/assets/tz_wards_2022_gee';
var DRIVE_FOLDER = 'AGE418_1.7_integrated';
var DISTRICT_NAMES = ['Kondoa', 'Bahi'];

var wards = ee.FeatureCollection(NATIONAL_WARDS)
  .filter(ee.Filter.eq('reg_name', 'Dodoma'))
  .filter(ee.Filter.inList('dist_name', DISTRICT_NAMES));
var districts = ee.FeatureCollection(DISTRICT_NAMES.map(function (name) {
  return ee.Feature(wards.filter(ee.Filter.eq('dist_name', name)).geometry().dissolve(1), {DISTRICT: name});
}));
var studyArea = districts.geometry();
var cropMask = ee.ImageCollection('ESA/WorldCover/v200').first().select('Map').eq(40);

var chirps = ee.ImageCollection('UCSB-CHC/CHIRPS/V3/DAILY_RNL').select('precipitation');
var era = ee.ImageCollection('ECMWF/ERA5_LAND/DAILY_AGGR').select('temperature_2m')
  .map(function (img) { return img.subtract(273.15).rename('Tmean').copyProperties(img, ['system:time_start']); });
var csPlus = ee.ImageCollection('GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED');
var s2 = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
  .filterBounds(studyArea.bounds(1)).filterDate('2019-01-01', '2026-01-01')
  .linkCollection(csPlus, ['cs_cdf'])
  .map(function (img) {
    var refl = img.select(['B4', 'B8', 'B8A', 'B11']).divide(10000).updateMask(img.select('cs_cdf').gte(0.60));
    return refl.normalizedDifference(['B8', 'B4']).rename('NDVI')
      .addBands(refl.normalizedDifference(['B8A', 'B11']).rename('NDMI'))
      .updateMask(cropMask).copyProperties(img, ['system:time_start']);
  });

// ============================ STEP 1: CLIMATE-VEGETATION CORRELATION ========
if (STEP >= 1) {
  var months = ee.List.sequence(0, 83); // Jan 2019 - Dec 2025 (84 months)
  var baseDate = ee.Date('2019-01-01');

  var pairedCol = ee.ImageCollection.fromImages(months.map(function (m) {
    var s = baseDate.advance(m, 'month');
    var e = s.advance(1, 'month');
    // 1-month lagged cumulative rainfall (previous + current month)
    var rainLag = chirps.filterDate(s.advance(-1, 'month'), e).sum().rename('Rain_Lag');
    var temp = era.filterDate(s, e).mean().rename('Temp');
    var veg = s2.filterDate(s, e).mean();
    return veg.addBands([rainLag, temp]).set('system:time_start', s.millis());
  }));

  var rRainNdvi = pairedCol.select(['Rain_Lag', 'NDVI']).reduce(ee.Reducer.pearsonsCorrelation());
  var rTempNdmi = pairedCol.select(['Temp', 'NDMI']).reduce(ee.Reducer.pearsonsCorrelation());

  print('STEP 1 - Mean Pearson Correlation (Lagged Rainfall vs NDVI):',
    rRainNdvi.select('correlation').reduceRegions({collection: districts, reducer: ee.Reducer.mean(), scale: 1000}));
  print('STEP 1 - Mean Pearson Correlation (Temperature vs NDMI):',
    rTempNdmi.select('correlation').reduceRegions({collection: districts, reducer: ee.Reducer.mean(), scale: 1000}));

  Map.centerObject(districts, 8);
  Map.addLayer(rRainNdvi.select('correlation').clip(studyArea),
    {min: 0, max: 0.9, palette: ['ffffcc', '41b6c4', '0c2c84']}, 'Correlation: Lagged Rain vs NDVI');
}

// ============================ STEP 2: PRECISION AG ZONING & EXPORT ==========
if (STEP >= 2) {
  var meanRain = chirps.filterDate('2016-01-01', '2026-01-01').sum().divide(10);
  var meanTemp = era.filterDate('2016-01-01', '2026-01-01').mean();
  var meanNdvi = s2.filter(ee.Filter.calendarRange(2, 4, 'month')).select('NDVI').mean();

  // Ward-level synthesis table for precision agriculture decision support
  var wardSynthesis = meanNdvi.rename('Peak_NDVI')
    .addBands(meanRain.rename('Mean_Annual_Rain_mm'))
    .addBands(meanTemp.rename('Mean_Temp_C'))
    .reduceRegions({collection: wards, reducer: ee.Reducer.mean(), scale: 250});

  Export.table.toDrive({
    collection: wardSynthesis, description: 'T1_7_01_ward_precision_ag_synthesis',
    folder: DRIVE_FOLDER, fileFormat: 'CSV'
  });
  Map.addLayer(districts.style({color: '000000', width: 2, fillColor: '00000000'}), {}, 'Districts');
  print('STEP 2 - Export task T1_7_01_ward_precision_ag_synthesis ready in Tasks tab.');
}
