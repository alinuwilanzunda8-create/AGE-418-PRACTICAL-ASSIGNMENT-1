# AGE 418: Practical Assignment 1
**Integrated Sentinel-1 and Sentinel-2 Remote Sensing for Assessing Seasonal Cropping Patterns, Vegetation Dynamics, and Climate-Crop Interactions in Kondoa and Bahi Districts, Dodoma Region, Tanzania (2016–2026)**

## Student Information
* **Full Name:** NZUNDA, ALINUWILA SAIMON
* **Registration Number:** AGE/D/2023/0052
* **Degree Program:** BSc AGRICULTURAL ENGINEERING
* **Course:** AGE 418 – Sensors and Controls for Precision Agriculture
* **Institution:** Sokoine University of Agriculture (SUA)

## Study Area & Objectives
This study conducts a spatiotemporal assessment (2016–2026) of agricultural cropping patterns, vegetation dynamics, and climate variability in **Kondoa** and **Bahi** Districts, Dodoma Region, Tanzania. Specific objectives include characterizing local seasonal cropping calendars, evaluating optical and radar vegetation indices, analyzing rainfall and temperature variability, and assessing vegetation moisture stress and recovery.

## Datasets & Sources
* **Administrative Boundaries:** National Bureau of Statistics (NBS), Tanzania (District & Ward Shapefiles)
* **SAR Imagery:** Copernicus Sentinel-1 GRD (VV & VH Polarizations) via Google Earth Engine (GEE)
* **Optical Imagery:** Copernicus Sentinel-2 Level-2A Surface Reflectance via GEE
* **Rainfall Data:** CHIRPS Daily Precipitation (`UCSB-CHG/CHIRPS/DAILY`) via GEE
* **Temperature Data:** ERA5-Land (`ECMWF/ERA5_LAND/DAILY_AGGR` / `MONTHLY_AGGR`) via GEE

## Repository Structure
* `/gee_scripts` – Google Earth Engine JavaScript codes for preprocessing, index calculation, and exports
* `/data_tables` – Extracted CSV tables for climate variables, area statistics, and vegetation indices
* `/maps_figures` – Cartographic maps and statistical plots
* `/report` – Final scientific technical report (PDF)

## How to Reproduce the Analysis
1. Upload the clipped Kondoa and Bahi ward/district shapefiles into Google Earth Engine Assets.
2. Run the scripts in `/gee_scripts` sequentially in the GEE Code Editor to compute indices and export CSV/GeoTIFF outputs.
3. Generate final cartographic layouts in QGIS and statistical plots/regressions in Python/Excel.

