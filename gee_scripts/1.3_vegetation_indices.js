/*******************************************************************************
 * AGE 418 - Practical Assignment 1
 * Section 1.3  Vegetation Index Computation and Sensitivity Analysis
 * Kondoa and Bahi Districts, Dodoma Region, Tanzania (2016-2026)
 *
 * HOW TO RUN: Set STEP = 1, 2, 3, 4 and press Run.
 *   STEP 1  Compute 8 optical indices (NDVI, EVI, SAVI, MSAVI2, NDRE, CIre, NDMI, MSI)
 *           + surface water indices (NDWI, MNDWI) and map spatial patterns
 *   STEP 2  Temporal profiles over cropland (2021-2026) comparing index sensitivity
 *   STEP 3  Sentinel-1 radar indicators (RVI, VH/VV, VV/VH) comparison
 *   STEP 4  Export index summary tables and peak-season rasters to Google Drive
 ******************************************************************************/

var STEP = 1;

// ============================ SETTINGS ======================================
var PROJECT = 'calm-producer-516011-v9';        // <-- Your Earth Engine Cloud project ID
var NATIONAL_WARDS = 'projects/calm-producer-516011-v9/assets/tz_wards_2022_gee';
var DRIVE_FOLDER = 'AGE418_1.3_vegetation_indices';
var START = '2016-01-01';
var END = '2027-01-01';
var CHART_START = '2021-01-01';
var MAP_YEAR = 2024;
var CS_THRESHOLD = 0.60;
var DISTRICT_NAMES = ['Kondoa', 'Bahi'];
var COLOURS = {Kondoa: '1b9e77', Bahi: 'd95f02'};

var wards = ee.FeatureCollection(NATIONAL_WARDS)
  .filter(ee.Filter.eq('reg_name', 'Dodoma'))
  .filter(ee.Filter.inList('dist_name', DISTRICT_NAMES))
  .map(function (f) {
    return ee.Feature(f.geometry(), {DISTRICT: f.get('dist_name'), WARD: f.get('ward_name')});
  });
var districts = ee.FeatureCollection(DISTRICT_NAMES.map(function (name) {
  return ee.Feature(wards.filter(ee.Filter.eq('DISTRICT', name)).geometry().dissolve(1), {DISTRICT: name});
}));
var studyArea = districts.geometry();
var cropMask = ee.ImageCollection('ESA/WorldCover/v200').first().select('Map').eq(40);

// ============================ OPTICAL INDICES ===============================
var csPlus = ee.ImageCollection('GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED');
var s2 = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
  .filterBounds(studyArea.bounds(1)).filterDate(START, END)
  .filter(ee.Filter.lte('CLOUDY_PIXEL_PERCENTAGE', 80))
  .linkCollection(csPlus, ['cs_cdf'])
  .map(function (img) {
    var clear = img.select('cs_cdf').gte(CS_THRESHOLD);
    var refl = img.select(['B2', 'B3', 'B4', 'B5', 'B8', 'B8A', 'B11']).divide(10000).updateMask(clear);
    return refl.copyProperties(img, ['system:time_start']);
  });

var addOpticalIndices = function (img) {
  var b2 = img.select('B2'), b3 = img.select('B3'), b4 = img.select('B4');
  var b5 = img.select('B5'), b8 = img.select('B8'), b8a = img.select('B8A'), b11 = img.select('B11');

  var ndvi = b8.subtract(b4).divide(b8.add(b4)).rename('NDVI');
  var evi = img.expression('2.5 * ((NIR - RED) / (NIR + 6 * RED - 7.5 * BLUE + 1))',
    {NIR: b8, RED: b4, BLUE: b2}).rename('EVI');
  var savi = img.expression('((NIR - RED) / (NIR + RED + 0.5)) * 1.5',
    {NIR: b8, RED: b4}).rename('SAVI');
  var msavi2 = img.expression('(2 * NIR + 1 - sqrt(pow(2 * NIR + 1, 2) - 8 * (NIR - RED))) / 2',
    {NIR: b8, RED: b4}).rename('MSAVI2');
  var ndre = b8a.subtract(b5).divide(b8a.add(b5)).rename('NDRE');
  var cire = b8a.divide(b5).subtract(1).rename('CIre');
  var ndmi = b8a.subtract(b11).divide(b8a.add(b11)).rename('NDMI');
  var msi = b11.divide(b8a).rename('MSI');
  // Surface water indices for distinction (Section 1.3 requirement)
  var ndwi = b3.subtract(b8).divide(b3.add(b8)).rename('NDWI');
  var mndwi = b3.subtract(b11).divide(b3.add(b11)).rename('MNDWI');

  return img.addBands([ndvi, evi, savi, msavi2, ndre, cire, ndmi, msi, ndwi, mndwi]);
};

var s2Idx = s2.map(addOpticalIndices);
var indexNames = ['NDVI', 'EVI', 'SAVI', 'MSAVI2', 'NDRE', 'CIre', 'NDMI', 'MSI', 'NDWI', 'MNDWI'];

// ============================ STEP 1: SPATIAL MAPS ==========================
if (STEP >= 1) {
  var wetComp = s2Idx.filterDate(MAP_YEAR + '-02-01', MAP_YEAR + '-04-01').median().clip(studyArea);
  Map.centerObject(districts, 8);
  Map.addLayer(wetComp.select('NDVI'), {min: 0, max: 0.8, palette: ['a6611a', 'ffffbf', '018571']}, 'NDVI Peak ' + MAP_YEAR);
  Map.addLayer(wetComp.select('MSAVI2'), {min: 0, max: 0.8, palette: ['a6611a', 'ffffbf', '018571']}, 'MSAVI2 Peak ' + MAP_YEAR, false);
  Map.addLayer(wetComp.select('NDRE'), {min: 0, max: 0.6, palette: ['d7191c', 'ffffbf', '1a9641']}, 'NDRE Peak ' + MAP_YEAR, false);
  Map.addLayer(wetComp.select('NDMI'), {min: -0.3, max: 0.5, palette: ['d7191c', 'ffffbf', '2b83ba']}, 'NDMI Moisture ' + MAP_YEAR, false);
  Map.addLayer(wetComp.select('MNDWI'), {min: -0.5, max: 0.5, palette: ['8c510a', 'f5f5f5', '01665e']}, 'MNDWI Surface Water ' + MAP_YEAR, false);
  Map.addLayer(districts.style({color: '000000', width: 2, fillColor: '00000000'}), {}, 'Districts');
  print('STEP 1 - Computed 8 agricultural indices + NDWI/MNDWI. Inspect layers on Map.');
}

// ============================ STEP 2: TEMPORAL PROFILES =====================
if (STEP >= 2) {
  var months = ee.List.sequence(0, ee.Date(END).difference(ee.Date(CHART_START), 'month').subtract(1));
  var monthlyIdx = ee.ImageCollection.fromImages(months.map(function (m) {
    var s = ee.Date(CHART_START).advance(m, 'month');
    var sub = s2Idx.filterDate(s, s.advance(1, 'month')).select(indexNames);
    return sub.median().updateMask(cropMask).set('system:time_start', s.millis());
  }));

  ['NDVI', 'MSAVI2', 'NDRE', 'NDMI'].forEach(function (idx) {
    print(ui.Chart.image.seriesByRegion({
      imageCollection: monthlyIdx.select(idx), regions: districts, reducer: ee.Reducer.mean(),
      scale: 250, seriesProperty: 'DISTRICT'
    }).setOptions({title: 'Monthly ' + idx + ' over Cropland (Kondoa vs Bahi)',
                   vAxis: {title: idx}, lineWidth: 1.5, pointSize: 3,
                   colors: ['#' + COLOURS.Kondoa, '#' + COLOURS.Bahi]}));
  });
}

// ============================ STEP 3: SENTINEL-1 RADAR INDICATORS ===========
if (STEP >= 3) {
  var s1 = ee.ImageCollection('COPERNICUS/S1_GRD')
    .filterBounds(studyArea.bounds(1)).filterDate(CHART_START, END)
    .filter(ee.Filter.eq('instrumentMode', 'IW'))
    .filter(ee.Filter.listContains('transmitterReceiverPolarisation', 'VV'))
    .filter(ee.Filter.listContains('transmitterReceiverPolarisation', 'VH'))
    .map(function (img) {
      var vv = ee.Image(10).pow(img.select('VV').divide(10));
      var vh = ee.Image(10).pow(img.select('VH').divide(10));
      var rvi = vh.multiply(4).divide(vv.add(vh)).rename('RVI');
      var vhvv = vh.divide(vv).rename('VH_VV');
      var vvvh = vv.divide(vh).rename('VV_VH');
      return ee.Image.cat([rvi, vhvv, vvvh]).updateMask(cropMask)
        .copyProperties(img, ['system:time_start']);
    });

  print(ui.Chart.image.seriesByRegion({
    imageCollection: s1.select('RVI'), regions: districts, reducer: ee.Reducer.mean(),
    scale: 250, seriesProperty: 'DISTRICT'
  }).setOptions({title: 'Sentinel-1 Dual-Pol RVI over Cropland', vAxis: {title: 'RVI'},
                 colors: ['#' + COLOURS.Kondoa, '#' + COLOURS.Bahi]}));
}

// ============================ STEP 4: EXPORTS ===============================
if (STEP >= 4) {
  var peakStats = wetComp.select(indexNames).updateMask(cropMask)
    .reduceRegions({collection: wards, reducer: ee.Reducer.mean(), scale: 100});
  Export.table.toDrive({
    collection: peakStats, description: 'T1_3_01_ward_peak_indices_' + MAP_YEAR,
    folder: DRIVE_FOLDER, fileFormat: 'CSV'
  });
  print('STEP 4 - Export task created in Tasks tab.');
}
