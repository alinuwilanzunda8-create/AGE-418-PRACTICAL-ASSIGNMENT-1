/*******************************************************************************
 * AGE 418 - Practical Assignment 1
 * Section 1.4  Seasonal Cropping Patterns and Vegetation Dynamics
 * Kondoa and Bahi Districts, Dodoma Region, Tanzania (2016-2026)
 *
 * HOW TO RUN: Set STEP = 1, 2, 3 and press Run.
 *   STEP 1  Climatological seasonal profile (12-month cycle) confirming unimodal Msimu
 *   STEP 2  Multi-index seasonal phenology (NDVI, EVI, SAVI)
 *   STEP 3  Interannual seasonal peak comparison (2019-2025) & export CSV
 ******************************************************************************/

var STEP = 1;

// ============================ SETTINGS ======================================
var PROJECT = 'calm-producer-516011-v9';        // <-- Your Earth Engine Cloud project ID
var NATIONAL_WARDS = 'projects/calm-producer-516011-v9/assets/tz_wards_2022_gee';
var DRIVE_FOLDER = 'AGE418_1.4_seasonal_dynamics';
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

var csPlus = ee.ImageCollection('GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED');
var s2 = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
  .filterBounds(studyArea.bounds(1)).filterDate('2019-01-01', '2026-12-31')
  .linkCollection(csPlus, ['cs_cdf'])
  .map(function (img) {
    var refl = img.select(['B2', 'B4', 'B8']).divide(10000).updateMask(img.select('cs_cdf').gte(0.60));
    var ndvi = refl.normalizedDifference(['B8', 'B4']).rename('NDVI');
    var evi = refl.expression('2.5 * ((N - R) / (N + 6 * R - 7.5 * B + 1))',
      {N: refl.select('B8'), R: refl.select('B4'), B: refl.select('B2')}).rename('EVI');
    var savi = refl.expression('((N - R) / (N + R + 0.5)) * 1.5',
      {N: refl.select('B8'), R: refl.select('B4')}).rename('SAVI');
    return ee.Image.cat([ndvi, evi, savi]).updateMask(cropMask).copyProperties(img, ['system:time_start']);
  });

// ============================ STEP 1: 12-MONTH PHENOLOGY CYCLE ==============
if (STEP >= 1) {
  var cycleFc = ee.FeatureCollection(ee.List.sequence(1, 12).map(function (m) {
    var meanImg = s2.filter(ee.Filter.calendarRange(m, m, 'month')).mean();
    var stats = meanImg.select('NDVI').reduceRegions({collection: districts, reducer: ee.Reducer.mean(), scale: 250});
    return ee.Feature(null, {
      month: m,
      Kondoa_NDVI: stats.filter(ee.Filter.eq('DISTRICT', 'Kondoa')).first().get('mean'),
      Bahi_NDVI: stats.filter(ee.Filter.eq('DISTRICT', 'Bahi')).first().get('mean')
    });
  }));

  print('STEP 1 - Unimodal Msimu Phenology Cycle (1=Jan ... 12=Dec):', cycleFc);
  print(ui.Chart.feature.byFeature(cycleFc, 'month', ['Kondoa_NDVI', 'Bahi_NDVI'])
    .setOptions({title: 'Climatological Crop Phenology Cycle (Unimodal Msimu)',
                 hAxis: {title: 'Calendar Month (1=Jan, 11=Nov Onset, 3=Mar Peak)'},
                 vAxis: {title: 'Mean Cropland NDVI'}, lineWidth: 2, pointSize: 4,
                 colors: ['#' + COLOURS.Kondoa, '#' + COLOURS.Bahi]}));
}

// ============================ STEP 2: COMPARE NDVI, EVI, SAVI ===============
if (STEP >= 2) {
  var kondoaGeom = districts.filter(ee.Filter.eq('DISTRICT', 'Kondoa')).geometry();
  var indexCycle = ee.FeatureCollection(ee.List.sequence(1, 12).map(function (m) {
    var img = s2.filter(ee.Filter.calendarRange(m, m, 'month')).mean();
    return ee.Feature(null, img.reduceRegion({reducer: ee.Reducer.mean(), geometry: kondoaGeom, scale: 250}))
      .set('month', m);
  }));
  print(ui.Chart.feature.byFeature(indexCycle, 'month', ['NDVI', 'EVI', 'SAVI'])
    .setOptions({title: 'Seasonal Comparison of NDVI, EVI, and SAVI (Kondoa Cropland)',
                 hAxis: {title: 'Month'}, vAxis: {title: 'Index Value'}, lineWidth: 2}));
}

// ============================ STEP 3: INTERANNUAL PEAK & EXPORT =============
if (STEP >= 3) {
  var annualPeak = ee.FeatureCollection(ee.List.sequence(2019, 2025).map(function (y) {
    var s = ee.Date.fromYMD(y, 2, 1);
    var peak = s2.filterDate(s, s.advance(3, 'month')).select('NDVI').max();
    var st = peak.reduceRegions({collection: districts, reducer: ee.Reducer.mean(), scale: 250});
    return ee.Feature(null, {
      year: ee.Number(y).format('%d'),
      Kondoa_Peak_NDVI: st.filter(ee.Filter.eq('DISTRICT', 'Kondoa')).first().get('mean'),
      Bahi_Peak_NDVI: st.filter(ee.Filter.eq('DISTRICT', 'Bahi')).first().get('mean')
    });
  }));
  print(ui.Chart.feature.byFeature(annualPeak, 'year', ['Kondoa_Peak_NDVI', 'Bahi_Peak_NDVI'])
    .setChartType('ColumnChart')
    .setOptions({title: 'Interannual Peak Growing Season NDVI (Feb-Apr, 2019-2025)',
                 colors: ['#' + COLOURS.Kondoa, '#' + COLOURS.Bahi]}));

  Export.table.toDrive({
    collection: annualPeak, description: 'T1_4_01_interannual_peak_ndvi',
    folder: DRIVE_FOLDER, fileFormat: 'CSV'
  });
  print('STEP 3 - Export task T1_4_01_interannual_peak_ndvi ready in Tasks tab.');
}
