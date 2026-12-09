/*******************************************************************************
 * AGE 418 - Practical Assignment 1
 * Section 1.2  Satellite and Climate Data Acquisition and Preprocessing
 * Kondoa and Bahi Districts, Dodoma Region, Tanzania (2016-2026)
 *
 * HOW TO RUN: set STEP = 1, press Run, study the Console and Map; then 2, 3 ... 9.
 * Each step shows only its own charts and map layers; STEP 9 creates the exports.
 *
 *   STEP 1  Study area, cropland mask and data coverage (acquisition dates)
 *   STEP 2  Sentinel-1: scene inventory and orbit selection
 *   STEP 3  Sentinel-1: preprocessing (gamma0, Lee speckle filter), composites,
 *           VV/VH backscatter, VH/VV and VV/VH ratios, radar vegetation index
 *   STEP 4  Sentinel-2: scene inventory (Level-2A vs Level-1C)
 *   STEP 5  Sentinel-2: cloud/shadow masking, band selection, monthly/seasonal/annual
 *           composites, NDVI profiles (full index set in Section 1.3)
 *   STEP 6  CHIRPS: daily, monthly, seasonal and annual rainfall, spatial variability
 *   STEP 7  ERA5-Land: 2 m temperature in deg C, monthly/seasonal/annual statistics
 *   STEP 8  Summary of what was produced (preprocessing choices to report)
 *   STEP 9  Exports -> Google Drive folder AGE418_1.2_preprocessing
 ******************************************************************************/

var STEP = 1;                                   // <-- change to 2, 3, ... 9 and press Run

// ============================ SETTINGS ======================================
var PROJECT = 'calm-producer-516011-v9';        // <-- Your Earth Engine Cloud project ID
var NATIONAL_WARDS = 'projects/charged-mission-472408-s7/assets/tz_wards_2022_gee';
var DRIVE_FOLDER = 'AGE418_1.2_preprocessing';
var FIG = 'outputs/1.2_preprocessing/figures/';
var INCLUDE_KONDOA_TOWN_COUNCIL = true;

var START = '2016-01-01';
var END = '2027-01-01';              // exclusive; every series stops at the latest data
var DAILY_START = '2015-10-01';      // daily climate tables start here (complete 2015/16 season)
var BASE_FIRST = 1991, BASE_LAST = 2020;   // WMO climatological normal
var CHART_START = '2021-01-01';      // interactive monthly charts start here (exports: 2016-)
var MAP_YEAR = 2024;                 // year of the example seasonal maps
var WET = {startMonth: 2, months: 2};   // Feb-Mar: peak crop canopy
var DRY = {startMonth: 8, months: 2};   // Aug-Sep: post-harvest, dry soils

// Sentinel-1
var ORBIT_PASS = 'AUTO';    // 'AUTO' (pass with most scenes), 'ASCENDING' or 'DESCENDING'
var LEE_RADIUS = 2;         // Lee filter window radius in pixels (2 -> 5 x 5)
var ENL = 4.4;              // equivalent number of looks, IW GRD high resolution
// Sentinel-2
var L2A_START = '2019-01-01';   // Level-2A from this date, Level-1C before (see STEP 4)
var CS_THRESHOLD = 0.60;        // Cloud Score+ clear-sky threshold
var MAX_SCENE_CLOUD = 80;       // skip scenes with more cloud than this (%)
var S2_BANDS = ['B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8', 'B8A', 'B11', 'B12'];
// Climate
var CHIRPS_ID = 'UCSB-CHC/CHIRPS/V3/DAILY_RNL';
var STATS_SCALE = 30;       // m, satellite statistics per ward/district
var CLIMATE_SCALE = 1000;   // m, climate statistics

// ============================ COMMON SETUP ==================================
var DISTRICT_NAMES = ['Kondoa', 'Bahi'];
var COLOURS = {Kondoa: '1b9e77', Bahi: 'd95f02'};
var wards = ee.FeatureCollection(NATIONAL_WARDS)
  .filter(ee.Filter.eq('reg_name', 'Dodoma'))
  .filter(ee.Filter.inList('dist_name', DISTRICT_NAMES))
  .map(function (f) {
    return ee.Feature(f.geometry(), {DISTRICT: f.get('dist_name'), WARD: f.get('ward_name'),
                                     COUNCIL_SW: f.get('counc_name')});
  });
if (!INCLUDE_KONDOA_TOWN_COUNCIL) {
  wards = wards.filter(ee.Filter.stringContains('COUNCIL_SW', 'Mji').not());
}
var districts = ee.FeatureCollection(DISTRICT_NAMES.map(function (name) {
  return ee.Feature(wards.filter(ee.Filter.eq('DISTRICT', name)).geometry().dissolve(1),
                    {DISTRICT: name});
}));
var studyArea = districts.geometry();
var bbox = studyArea.bounds(1);
var units = wards.map(function (f) { return f.select(['DISTRICT', 'WARD']).set('UNIT', 'ward'); })
  .merge(districts.map(function (f) { return f.set({UNIT: 'district', WARD: 'ALL'}); }));
var cropMask = ee.ImageCollection('ESA/WorldCover/v200').first().select('Map').eq(40);
var today = ee.Date(Date.now());

// Map furniture: north arrow, legend panel
Map.add(ui.Panel([
  ui.Label('▲', {fontSize: '26px', margin: '0', padding: '0 0 0 2px'}),
  ui.Label('N', {fontSize: '16px', fontWeight: 'bold', margin: '-6px 0 0 6px'})
], null, {position: 'top-right', padding: '4px 10px'}));
var legendPanel = ui.Panel(null, null, {position: 'bottom-left', padding: '6px 10px'});
Map.add(legendPanel);
var showColourLegend = function (title, vis, units, source) {
  legendPanel.clear();
  legendPanel.add(ui.Label(title, {fontWeight: 'bold', fontSize: '13px', margin: '0 0 4px 0'}));
  var ramp = ee.Image.pixelLonLat().select('longitude')
    .multiply((vis.max - vis.min) / 100).add(vis.min)
    .visualize({min: vis.min, max: vis.max, palette: vis.palette});
  legendPanel.add(ui.Thumbnail({image: ramp, params: {bbox: '0,0,100,8', dimensions: '220x12'},
                                style: {margin: '0'}}));
  legendPanel.add(ui.Panel([
    ui.Label(String(vis.min), {margin: '0', fontSize: '11px', width: '110px'}),
    ui.Label(vis.max + ' ' + units, {margin: '0', fontSize: '11px', width: '110px', textAlign: 'right'})
  ], ui.Panel.Layout.flow('horizontal')));
  legendPanel.add(ui.Label(source, {fontSize: '10px', color: '555555', maxWidth: '240px'}));
};
var showTextLegend = function (title, lines, source) {
  legendPanel.clear();
  legendPanel.add(ui.Label(title, {fontWeight: 'bold', fontSize: '13px', margin: '0 0 4px 0'}));
  lines.forEach(function (l) { legendPanel.add(ui.Label(l, {fontSize: '11px', margin: '0'})); });
  legendPanel.add(ui.Label(source, {fontSize: '10px', color: '555555', maxWidth: '240px'}));
};
var outlines = function () {
  Map.addLayer(ee.Image().byte().paint({featureCollection: wards, color: 1, width: 1}),
               {palette: 'ffffff'}, 'Ward boundaries');
  Map.addLayer(ee.Image().byte().paint({featureCollection: districts, color: 1, width: 3}),
               {palette: '000000'}, 'District boundaries');
};
var saveAs = function (name) { print('→ Save the next figure as: ' + FIG + name); };

// ============================ DATA COLLECTIONS ===============================
var s1All = ee.ImageCollection('COPERNICUS/S1_GRD')
  .filterBounds(bbox).filterDate(START, END)
  .filter(ee.Filter.eq('instrumentMode', 'IW'))
  .filter(ee.Filter.eq('resolution_meters', 10))
  .filter(ee.Filter.listContains('transmitterReceiverPolarisation', 'VV'))
  .filter(ee.Filter.listContains('transmitterReceiverPolarisation', 'VH'));
var l2aAll = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED').filterBounds(bbox).filterDate(START, END);
var l1cAll = ee.ImageCollection('COPERNICUS/S2_HARMONIZED').filterBounds(bbox).filterDate(START, END);
var csPlus = ee.ImageCollection('GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED');
var chirps = ee.ImageCollection(CHIRPS_ID).select('precipitation');
var era = ee.ImageCollection('ECMWF/ERA5_LAND/DAILY_AGGR')
  .select(['temperature_2m', 'temperature_2m_min', 'temperature_2m_max'])
  .map(function (img) {
    return ee.Image(img.subtract(273.15).rename(['Tmean', 'Tmin', 'Tmax'])
      .copyProperties(img, ['system:time_start']));
  });
var chirpsEnd = ee.Date(chirps.aggregate_max('system:time_start')).advance(1, 'day');
var eraEnd = ee.Date(era.aggregate_max('system:time_start')).advance(1, 'day');

var coverageRow = function (name, id, col, note) {
  return ee.Feature(null, {
    dataset: name, gee_id: id, n_images: col.size(), note: note,
    first_date: ee.Date(col.aggregate_min('system:time_start')).format('YYYY-MM-dd'),
    last_date: ee.Date(col.aggregate_max('system:time_start')).format('YYYY-MM-dd'),
    run_date: today.format('YYYY-MM-dd')
  });
};
var coverage = ee.FeatureCollection([
  coverageRow('Sentinel-1 GRD IW VV+VH', 'COPERNICUS/S1_GRD', s1All, 'all orbit passes'),
  coverageRow('Sentinel-2 Level-2A', 'COPERNICUS/S2_SR_HARMONIZED', l2aAll, 'surface reflectance'),
  coverageRow('Sentinel-2 Level-1C', 'COPERNICUS/S2_HARMONIZED', l1cAll, 'top-of-atmosphere'),
  coverageRow('CHIRPS v3 daily', CHIRPS_ID, chirps.filterDate(DAILY_START, END), 'rainfall, mm/day'),
  coverageRow('ERA5-Land daily', 'ECMWF/ERA5_LAND/DAILY_AGGR', era.filterDate(DAILY_START, END),
              '2 m temperature, converted to deg C')
]);

// ============================ STEP 1: STUDY AREA & COVERAGE ==================
if (STEP === 1) {
  print('STEP 1 - Wards in the study area:', wards.size());
  print('STEP 1 - Wards per district:', wards.aggregate_histogram('DISTRICT'));
  print('STEP 1 - Share of each district that is cropland (ESA WorldCover 2021):',
    cropMask.reduceRegions({collection: districts, reducer: ee.Reducer.mean(), scale: 30,
                            tileScale: 8}).select(['DISTRICT', 'mean'], null, false));
  print('STEP 1 - Data coverage (record these acquisition dates in the report):', coverage);
  Map.centerObject(districts, 8);
  Map.setOptions('SATELLITE');
  Map.addLayer(cropMask.selfMask().clip(studyArea), {palette: ['f096ff']}, 'Cropland (WorldCover)');
  outlines();
  showTextLegend('Study area and cropland',
    ['Pink: cropland, ESA WorldCover 2021 (class 40)', 'Black: district boundary',
     'White: ward boundary'], 'Sources: NBS 2022 PHC; ESA WorldCover v200.');
  saveAs('F1_2_01_study_area_cropland_map.png  (screenshot)');
}

// ============================ STEP 2: SENTINEL-1 INVENTORY ===================
if (STEP >= 2) {
  var passHist = ee.Dictionary(s1All.aggregate_histogram('orbitProperties_pass'));
  var passCounts = ee.List(passHist.values());
