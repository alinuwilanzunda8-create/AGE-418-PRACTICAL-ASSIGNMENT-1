# AGE 418: Sensors and Controls for Precision Agriculture
## Practical Assignment 1 (Academic Year 2026/2027)

**Assignment Title:** Integrated Sentinel-1 and Sentinel-2 Remote Sensing for Assessing Seasonal Cropping Patterns, Vegetation Dynamics, and Climate–Crop Interactions in Kondoa and Bahi Districts, Dodoma Region, Tanzania (2016–2026)

---

### 1. Student & Course Information

| Field | Details |
| :--- | :--- |
| **Student Full Name** | Nzunda, Alinuwila Saimon |
| **Registration Number** | AGE/D/2023/0052 |
| **Degree Program** | BSc in Agricultural Engineering (Year 4) |
| **Department** | Department of Agricultural Engineering, School of Engineering and Technology |
| **Institution** | Sokoine University of Agriculture (SUA) |
| **Course Code & Title** | AGE 418: Sensors and Controls for Precision Agriculture |
| **Course Instructor** | Dr. Kadeghe G. Fue (`@kadefue`) |
| **Submission Channel** | GitHub Repository (`AGE418_Practical_Assignment_1`) |
| **Submission Deadline** | 8 December 2026 |

---

### 2. Study Area and Research Objectives

#### Study Area
This study investigates agricultural cropping patterns, vegetation dynamics, and climate–crop interactions across **Kondoa District** (52.8% of the combined study area) and **Bahi District** (47.2% of the combined study area) in **Dodoma Region, central Tanzania**. The climate is semi-arid and characterized by a single unimodal rainy season (*Msimu*, occurring roughly from November/December to April/May). The temporal scope spans **1 January 2016 to December 2026** (noting that 2026 represents an incomplete calendar year up to the date of analysis).

#### Objectives
1. **Study Area Characterisation:** Delineate and map administrative boundaries, ward area distributions, topography, and cropland extent across Kondoa and Bahi Districts using Tanzania NBS 2022 census boundaries.
2. **Multi-Sensor Data Preprocessing:** Acquire, filter, and preprocess Sentinel-1 C-band SAR, Sentinel-2 multispectral imagery, CHIRPS v3 daily precipitation, and ERA5-Land 2 m air temperature records in Google Earth Engine (2016–2026).
3. **Vegetation & Radar Index Evaluation:** Compute and compare eight optical vegetation indices (NDVI, EVI, SAVI, MSAVI2, NDRE, CIred-edge, NDMI, MSI) alongside dual-polarization radar backscatter indicators (RVI, VV/VH, VH/VV) to evaluate sensitivity to crop greenness, soil background, chlorophyll, and canopy moisture.
4. **Empirical Cropping Calendar & Phenology:** Establish the local unimodal (*Msimu*) cropping calendar from empirical climate records and analyze crop emergence, peak vegetative vigor, and senescence across both districts.
5. **Climate Variability Analysis:** Quantify spatial and interannual variations, seasonal totals, dry-spell dynamics, and climatological anomalies (relative to 1991–2020) in rainfall and air temperature (°C).
6. **Moisture Stress & Recovery Assessment:** Evaluate canopy water stress, greenness decline, and post-drought recovery rates using combined optical and radar metrics while distinguishing satellite estimates from direct field wilting measurements.
7. **Precision Agriculture Integration:** Synthesize statistical climate–vegetation relationships to formulate actionable sowing, crop selection, and supplemental irrigation recommendations for farmers in Kondoa and Bahi.

---

### 3. Datasets and Sources

All remote sensing and climate datasets were accessed and processed via Google Earth Engine (GEE):

| Dataset | Role in Analysis | Source & GEE Collection ID |
| :--- | :--- | :--- |
| **NBS 2022 PHC Boundaries** | District and ward delineation & zonal statistics | National Bureau of Statistics, Tanzania ([Catalogue](https://nbs.go.tz)) / Custom GEE Asset (`tz_wards_2022_gee`) |
| **Sentinel-1 GRD (IW)** | VV & VH backscatter, ratios, and Radar Vegetation Index (RVI) | Copernicus / ESA (`COPERNICUS/S1_GRD`) |
| **Sentinel-2 MSI (L2A/L1C)** | Surface reflectance bands and optical vegetation indices | Copernicus / ESA (`COPERNICUS/S2_SR_HARMONIZED`, `COPERNICUS/S2_HARMONIZED`) |
| **Cloud Score+** | Automated cloud and cloud-shadow masking (`cs_cdf >= 0.60`) | Google (`GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED`) |
| **CHIRPS v3 Daily** | Daily, monthly, seasonal, and annual precipitation & dry spells | UCSB Climate Hazards Center (`UCSB-CHC/CHIRPS/V3/DAILY_RNL`) |
| **ERA5-Land Daily** | 2 m surface air temperature (converted from Kelvin to °C) | ECMWF (`ECMWF/ERA5_LAND/DAILY_AGGR`) |
| **ESA WorldCover 2021** | Agricultural cropland masking (Class 40) | ESA (`ESA/WorldCover/v200`) |
| **NASA SRTM 1 Arc-Second** | Elevation and slope characterization | USGS / NASA (`USGS/SRTMGL1_003`) |

---

### 4. Repository Structure

```text
AGE418_Practical_Assignment_1/
├── README.md                                        # Project documentation and reproduction guide
├── gee_scripts/                                     # Modular Google Earth Engine JavaScript workflows
│   ├── 1.1_study_area.js                            # Section 1.1: Administrative mapping & terrain/cropland stats
│   ├── 1.2_preprocessing.js                         # Section 1.2: Sensor filtering, speckle/cloud masking & climate prep
│   ├── 1.3_vegetation_indices.js                    # Section 1.3: Optical VIs & Sentinel-1 RVI computation
│   ├── 1.4_seasonal_dynamics.js                     # Section 1.4: Unimodal Msimu cropping calendar & phenology
│   ├── 1.5_climate.js                               # Section 1.5: Rainfall & temperature trends, dry spells & anomalies
│   ├── 1.6_recovery_stress.js                       # Section 1.6: Moisture stress & post-dry-spell recovery analysis
│   └── 1.7_integrated.js                            # Section 1.7: Climate-vegetation correlation & precision ag insights
├── outputs/                                         # Exported figures, spatial layers, and statistical tables
│   ├── 1.1_study_area/
│   │   ├── figures/                                 # Administrative maps & ward area distribution charts
│   │   ├── gis/                                     # Exported district and ward boundary shapefiles
│   │   └── tables/                                  # District and ward summary area CSV tables
│   ├── 1.2_preprocessing/
│   │   ├── figures/                                 # Cropland mask, scene counts, RVI map & climate charts
│   │   ├── gis/                                     # Exported composite GeoTIFF rasters
│   │   └── tables/                                  # Sensor availability & monthly/annual climate CSV tables
│   └── 1.3_to_1.7_analyses/
│       ├── figures/                                 # Temporal VI profiles, phenology curves & anomaly charts
│       └── tables/                                  # Zonal statistics & correlation summary CSVs
├── data/
│   └── raw/README.md                                # Metadata & download guide for NBS 2022 PHC Geodatabase
└── report/
    ├── AGE418_Practical_Assignment_1_Nzunda.pdf     # Final compiled technical report (PDF)
    └── AGE418_Practical_Assignment_1_Nzunda.docx    # Editable source document
```

---

### 5. Step-by-Step Instructions to Reproduce the Analysis

This workflow is executed entirely within **Google Earth Engine (GEE)** without requiring local GIS software installation:

1. **Set Up Google Earth Engine Access:**
   * Sign in to the [GEE Code Editor](https://google.com) using a registered noncommercial Google Cloud Project.
   * Select your active Cloud Project via your profile icon (**Choose a Cloud Project**).
2. **Configure Boundary Assets:**
   * Ensure the NBS 2022 Tanzania ward boundary shapefile (`tz_wards_2022_gee`) is uploaded to your GEE Assets (or reference the shared project asset ID configured in the script header).
3. **Run the Section Scripts Sequentially (`1.1` to `1.7`):**
   * Open each script from the `gee_scripts/` folder in the GEE Code Editor (starting with `1.1_study_area.js` through `1.7_integrated.js`).
   * In the top **SETTINGS** block of each script, update the `PROJECT` variable with your Google Cloud Project ID.
   * Set `STEP = 1` and click **Run** to inspect outputs in the **Console** and **Map** panels; increment `STEP` sequentially (`2, 3, ...`) until the final step of each script.
4. **Export Charts, Maps, and Data Tables:**
   * **Charts:** Click the pop-out icon (`↗`) on any Console chart and select **Download PNG**, saving it to the corresponding `outputs/.../figures/` directory.
   * **Maps:** Capture high-resolution map views with legends and scale bars visible.
   * **Tables & Rasters:** On the final `STEP` of each script, open the **Tasks** tab in GEE and click **RUN** to export CSV tables and GeoTIFF layers to Google Drive, then organize them into `outputs/.../tables/` and `outputs/.../gis/`.
