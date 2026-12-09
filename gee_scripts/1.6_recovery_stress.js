/*******************************************************************************
 * AGE 418 - Practical Assignment 1
 * Section 1.6  Vegetation Recovery, Crop Wilting, and Moisture Stress Assessment
 * Kondoa and Bahi Districts, Dodoma Region, Tanzania (2016-2026)
 *
 * HOW TO RUN: Set STEP = 1, 2 and press Run.
 *   STEP 1  10-day (dekadal) tracking of Rainfall vs NDMI & NDVI recovery (2023/24)
 *   STEP 2  Spatial map of mid-season moisture stress recovery & CSV export
 ******************************************************************************/

var STEP = 1;

// ============================ SETTINGS ======================================
var PROJECT = 'calm-producer-516011-v9';
var NATIONAL_WARDS = 'projects/calm-producer-516011-v9/assets/tz_wards_2022_gee';
var DRIVE_FOLDER = 'AGE418_1.6_recovery_stress';
var DISTRICT_NAMES = ['Kondoa', 'Bahi'];
var COLOURS = {Kondoa: '1b9e77', Bahi: 'd95f02'};

var wards = ee.FeatureCollection(NATIONAL_WARDS)
  .filter(ee.Filter.eq('reg_name', 'Dodoma'))
  .filter(ee.Filter.inList('dist_name', DISTRICT_NAMES));
var districts = ee.FeatureCollection(DISTRICT_NAMES.map(function (name) {
  return ee.Feature(wards.filter(ee.Filter.eq('dist_name', name)).geometry().dissolve(1), {DISTRICT: name});
}));
var studyArea = districts.geometry();
var cropMask = ee.ImageCollection('ESA/WorldCover/v200').first().select('Map').eq(40);

var chirps = ee.ImageCollection('UCSB-CHC/CHIRPS/V3/DAILY_RNL').select('precipitation');
var csPlus = ee.ImageCollection('GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED');
var s2 = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
  .filterBounds(studyArea.bounds(1)).filterDate('2023-11-01', '2024-06-30')
  .linkCollection(csPlus, ['cs_cdf'])
  .map(function (img) {
    var refl = img.select(['B4', 'B8', 'B8A', 'B11']).divide(10000).updateMask(img.select('cs_cdf').gte(0.60));
    var ndvi = refl.normalizedDifference(['B8', 'B4']).rename('NDVI');
    var ndmi = refl.normalizedDifference(['B8A', 'B11']).rename('NDMI');
    var msi = refl.select('B11').divide(refl.select('B8A')).rename('MSI');
    return ee.Image.cat([ndvi, ndmi, msi]).updateMask(cropMask).copyProperties(img, ['system:time_start']);
  });

// ============================ STEP 1: DEKADAL RECOVERY TRACKING ============
if (STEP >= 1) {
  var start = ee.Date('2023-11-01');
  var dekads = ee.List.sequence(0, 22); // 23 10-day periods (Nov 2023 - Jun 2024)

  var dekadCol = ee.ImageCollection.fromImages(dekads.map(function (d) {
    var s = start.advance(ee.Number(d).multiply(10), 'day');
    var e = s.advance(10, 'day');
    var veg = s2.filterDate(s, e).mean();
    var rain = chirps.filterDate(s, e).sum().rename('Rain_10d');
    return veg.addBands(rain).set('system:time_start', s.millis());
  }));

  print(ui.Chart.image.seriesByRegion({
    imageCollection: dekadCol.select('NDMI'), regions: districts, reducer: ee.Reducer.mean(),
    scale: 250, seriesProperty: 'DISTRICT'
  }).setOptions({title: '10-Day Canopy Moisture (NDMI) Stress & Recovery (2023/2024)',
                 vAxis: {title: 'NDMI'}, lineWidth: 2, pointSize: 4,
                 colors: ['#' + COLOURS.Kondoa, '#' + COLOURS.Bahi]}));

  print(ui.Chart.image.seriesByRegion({
    imageCollection: dekadCol.select('Rain_10d'), regions: districts, reducer: ee.Reducer.mean(),
    scale: 5566, seriesProperty: 'DISTRICT'
  }).setChartType('ColumnChart')
    .setOptions({title: '10-Day Cumulative Rainfall Driving Recovery (mm)',
                 vAxis: {title: 'Rainfall (mm/10d)'}, colors: ['#' + COLOURS.Kondoa, '#' + COLOURS.Bahi]}));
}

// ============================ STEP 2: RECOVERY DIFFERENCE MAP & EXPORT ======
if (STEP >= 2) {
  var drySpellNdmi = s2.filterDate('2024-01-20', '2024-02-10').select('NDMI').mean();
  var postRainNdmi = s2.filterDate('2024-02-20', '2024-03-15').select('NDMI').mean();
  var recoveryGain = postRainNdmi.subtract(drySpellNdmi).rename('NDMI_Recovery').clip(studyArea);

  Map.centerObject(districts, 8);
  Map.addLayer(recoveryGain, {min: -0.1, max: 0.3, palette: ['d7191c', 'ffffbf', '1a9641']},
    'Post-Dry-Spell NDMI Recovery Gain (Feb-Mar 2024)');
  Map.addLayer(districts.style({color: '000000', width: 2, fillColor: '00000000'}), {}, 'Districts');

  var wardRecovery = recoveryGain.reduceRegions({collection: wards, reducer: ee.Reducer.mean(), scale: 100});
  Export.table.toDrive({
    collection: wardRecovery, description: 'T1_6_01_ward_ndmi_recovery_2024',
    folder: DRIVE_FOLDER, fileFormat: 'CSV'
  });
  print('STEP 2 - Export task T1_6_01_ward_ndmi_recovery_2024 ready in Tasks tab.');
}
