// Inisialisasi peta
var map = L.map("map", {
  center: [-7.4, 111.4],
  zoom: 10,
  zoomControl: true,
});

// Basemap
var streetMap = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: "&copy; OpenStreetMap contributors",
  maxZoom: 19,
}).addTo(map);

// Tambahkan kontrol zoom
L.control.scale({ metric: true, imperial: false, position: "bottomright" }).addTo(map);

// Menambahkan z-Index
map.createPane("polygonPane");
map.getPane("polygonPane").style.zIndex = 400;

map.createPane("pointPane");
map.getPane("pointPane").style.zIndex = 650;

// ========== FUNGSI UNTUK 3 KELAS KEPADATAN ==========

function getDensityColor(density) {
  if (density > 706 && density <= 1216) return "#CC3300";
  if (density > 348 && density <= 706) return "#FF9933";
  return "#FFD966";
}

function getDensityClass(density) {
  if (density > 706 && density <= 1216) return "Tinggi";
  if (density > 348 && density <= 706) return "Sedang";
  return "Rendah";
}

function getDensityRange(density) {
  if (density > 706 && density <= 1216) return "706 - 1216 jiwa/km²";
  if (density > 348 && density <= 706) return "348 - 706 jiwa/km²";
  return "193 - 348 jiwa/km²";
}

// ========== STYLING ==========
function style(feature) {
  let density = feature.properties.KPDT_PDD || 0;
  return {
    fillColor: getDensityColor(density),
    weight: 2,
    opacity: 1,
    color: "#ffffff",
    fillOpacity: 0.8,
    smoothFactor: 0.5,
  };
}

// POP UP TITIK
function pointPopup(feature, layer) {
  let p = feature.properties;

  layer.bindPopup(`
    <div style="font-size:14px; min-width:220px;">
      <h5 style="margin-bottom:8px; color:#333;">${p["Nama Lokasi"]}</h5>
      
      <table style="width:100%; font-size:13px;">
        <tr>
          <td><b>Jenis</b></td>
          <td>: ${p.Jenis}</td>
        </tr>
        <tr>
          <td><b>Lokasi</b></td>
          <td>: ${p.Lokasi}</td>
        </tr>
        <tr>
          <td><b>Latitude</b></td>
          <td>: ${p.Latitude}</td>
        </tr>
        <tr>
          <td><b>Longitude</b></td>
          <td>: ${p.Longitude}</td>
        </tr>
      </table>
    </div>
  `);
  layer.on("mouseover", function () {
    this.openPopup();
  });
  layer.on("click", function () {
    map.setView(layer.getLatLng(), 14);
  });
}

// ========== POPUP POLIGON ==========
function onEachFeature(feature, layer) {
  let district = feature.properties.WADMKC || feature.properties.KEC || "Kecamatan";
  let population = feature.properties.JML_PDD || 0;
  let density = feature.properties.KPDT_PDD || 0;
  let area = feature.properties.LUAS || 0;

  let formattedPopulation = new Intl.NumberFormat("id-ID").format(population);
  let formattedDensity = new Intl.NumberFormat("id-ID").format(Math.round(density));
  let formattedArea = new Intl.NumberFormat("id-ID").format(area);

  let densityClass = getDensityClass(density);
  let densityRange = getDensityRange(density);

  let badgeColor = densityClass === "Tinggi" ? "#CC3300" : densityClass === "Sedang" ? "#FF9933" : "#FFD966";
  let badgeTextColor = densityClass === "Rendah" ? "#333" : "#fff";

  let popupContent = `
        <div style="padding: 12px 15px; min-width: 260px;">
            <h4 style="margin: 0 0 12px 0; font-size: 18px; font-weight: bold; border-bottom: 2px solid rgba(255,255,255,0.3); padding-bottom: 8px; color: white;">
                <i class="fas fa-city"></i> Kecamatan ${district}
            </h4>
            <p style="margin: 10px 0; display: flex; align-items: center; color: white;">
                <i class="fas fa-users" style="margin-right: 10px; width: 25px;"></i>
                <strong style="min-width: 120px;">Jumlah Penduduk:</strong> ${formattedPopulation} jiwa
            </p>
            <p style="margin: 10px 0; display: flex; align-items: center; color: white;">
                <i class="fas fa-chart-line" style="margin-right: 10px; width: 25px;"></i>
                <strong style="min-width: 120px;">Kepadatan:</strong> ${formattedDensity} jiwa/km²
            </p>
            <p style="margin: 10px 0; display: flex; align-items: center; color: white;">
                <i class="fas fa-tachometer-alt" style="margin-right: 10px; width: 25px;"></i>
                <strong style="min-width: 120px;">Tingkat:</strong> 
                <span style="display: inline-block; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: bold; background-color: ${badgeColor}; color: ${badgeTextColor};">
                    ${densityClass}
                </span>
            </p>
            <p style="margin: 10px 0; display: flex; align-items: center; color: white;">
                <i class="fas fa-chart-bar" style="margin-right: 10px; width: 25px;"></i>
                <strong style="min-width: 120px;">Range:</strong> ${densityRange}
            </p>
            <p style="margin: 10px 0; display: flex; align-items: center; color: white;">
                <i class="fas fa-draw-polygon" style="margin-right: 10px; width: 25px;"></i>
                <strong style="min-width: 120px;">Luas:</strong> ${formattedArea} km²
            </p>
        </div>
    `;

  layer.bindPopup(popupContent, {
    className: "custom-popup",
    maxWidth: 320,
    minWidth: 280,
  });

  layer.on("mouseover", function () {
    this.openPopup();
  });
  layer.on("click", function () {
    map.setView(layer.getLatLng(), 14);
  });
}

// ========== STATISTIK ==========
function calculateStatistics(features) {
  let totalPopulation = 0;
  let totalDensity = 0;
  let maxDensity = 0;
  let maxDistrict = "";
  let districtCount = features.length;
  let lowCount = 0,
    mediumCount = 0,
    highCount = 0;

  features.forEach((feature) => {
    let district = feature.properties.WADMKC || feature.properties.KEC || "Unknown";
    let population = feature.properties.JML_PDD || 0;
    let density = feature.properties.KPDT_PDD || 0;

    totalPopulation += population;
    totalDensity += density;

    if (density > maxDensity) {
      maxDensity = density;
      maxDistrict = district;
    }

    if (density > 706) highCount++;
    else if (density > 348) mediumCount++;
    else if (density > 0) lowCount++;
    else lowCount++;
  });

  let avgDensity = districtCount > 0 ? totalDensity / districtCount : 0;

  // HTML
  document.getElementById("total-districts").innerHTML = `<strong>${districtCount}</strong> Kecamatan`;
  document.getElementById("total-population").innerHTML = `<strong>${new Intl.NumberFormat("id-ID").format(Math.round(totalPopulation))}</strong> jiwa`;
  document.getElementById("avg-density").innerHTML = `<strong>${new Intl.NumberFormat("id-ID").format(Math.round(avgDensity))}</strong> jiwa/km²`;
  document.getElementById("max-density").innerHTML = `<strong>${new Intl.NumberFormat("id-ID").format(Math.round(maxDensity))}</strong> jiwa/km² (${maxDistrict})`;

  // Sebaran Statistik
  let statsDiv = document.getElementById("stats-info");
  let oldSebaran = statsDiv.querySelector(".sebaran-section");
  if (oldSebaran) oldSebaran.remove();

  let sebaranHtml = `
        <div class="sebaran-section mt-3 pt-2">
            <h6 class="text-muted mb-2"><i class="fas fa-chart-simple me-1"></i>Sebaran Kecamatan</h6>
            <div class="d-flex justify-content-between mb-1">
                <span><i class="fas fa-chart-line" style="color: #CC3300;"></i> Tinggi (706-1216):</span>
                <strong>${highCount} Kecamatan</strong>
            </div>
            <div class="d-flex justify-content-between mb-1">
                <span><i class="fas fa-chart-line" style="color: #FF9933;"></i> Sedang (348-706):</span>
                <strong>${mediumCount} Kecamatan</strong>
            </div>
            <div class="d-flex justify-content-between">
                <span><i class="fas fa-chart-line" style="color: #FFD966;"></i> Rendah (193-348):</span>
                <strong>${lowCount} Kecamatan</strong>
            </div>
        </div>
    `;

  statsDiv.insertAdjacentHTML("beforeend", sebaranHtml);
}

// LEGEND TITIK
function addPointLegend() {
  let legend = L.control({ position: "bottomright" });

  legend.onAdd = function () {
    let div = L.DomUtil.create("div", "legend-custom");

    div.innerHTML = `
      <div class="legend-box">
        <div class="legend-title">Fasilitas Umum</div>

        <div class="legend-item">
          <img src="assets/icons/hospital.png" class="legend-icon"> Rumah Sakit
        </div>

        <div class="legend-item">
          <img src="assets/icons/puskesmas.png" class="legend-icon"> Puskesmas
        </div>

        <div class="legend-item">
          <img src="assets/icons/sekolah.png" class="legend-icon"> Sekolah
        </div>

        <div class="legend-item">
          <img src="assets/icons/kantor_camat.png" class="legend-icon"> Kantor Kecamatan
        </div>

        <div class="legend-item">
          <img src="assets/icons/kantor_desa.png" class="legend-icon"> Kantor Desa
        </div>

        <div class="legend-item">
          <img src="assets/icons/bps.png" class="legend-icon"> Kantor BPS
        </div>

        <div class="legend-item">
          <img src="assets/icons/polsek.png" class="legend-icon"> Polsek
        </div>

        <div class="legend-item">
          <img src="assets/icons/pasar.png" class="legend-icon"> Pasar
        </div>

        <div class="legend-item">
          <img src="assets/icons/kua.png" class="legend-icon"> Kantor KUA
        </div>
      </div>
    `;

    return div;
  };

  legend.addTo(map);
}

// ========== LEGEND POLYGON ==========
function addLegend() {
  let legend = L.control({ position: "bottomleft" });

  legend.onAdd = function (map) {
    let div = L.DomUtil.create("div", "info legend");
    div.style.marginBottom = "20px";
    div.style.marginLeft = "20px";
    div.innerHTML = `
            <div style="background: white; padding: 12px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.2); min-width: 210px;">
                <div style="font-weight: bold; margin-bottom: 10px; color: #333; border-bottom: 2px solid #ff9933; padding-bottom: 5px;">
                    <i class="fas fa-chart-pie me-1"></i> Kepadatan Penduduk
                </div>
                <div style="margin-bottom: 8px; display: flex; align-items: center; justify-content: space-between;">
                    <div style="display: flex; align-items: center;">
                        <span style="display: inline-block; width: 30px; height: 20px; background: #CC3300; border-radius: 4px; margin-right: 10px;"></span>
                        <span style="font-weight: 500;">Tinggi</span>
                    </div>
                    <span style="font-size: 12px; color: #666; margin-left: 15px;">> 706 jiwa/km²</span>
                </div>
                <div style="margin-bottom: 8px; display: flex; align-items: center; justify-content: space-between;">
                    <div style="display: flex; align-items: center;">
                        <span style="display: inline-block; width: 30px; height: 20px; background: #FF9933; border-radius: 4px; margin-right: 10px;"></span>
                        <span style="font-weight: 500;">Sedang</span>
                    </div>
                    <span style="font-size: 12px; color: #666; margin-left: 15px;">348 - 706 jiwa/km²</span>
                </div>
                <div style="margin-bottom: 8px; display: flex; align-items: center; justify-content: space-between;">
                    <div style="display: flex; align-items: center;">
                        <span style="display: inline-block; width: 30px; height: 20px; background: #FFD966; border-radius: 4px; margin-right: 10px;"></span>
                        <span style="font-weight: 500;">Rendah</span>
                    </div>
                    <span style="font-size: 12px; color: #666; margin-left: 15px;">193 - 348 jiwa/km²</span>
                </div>
                <div class="mt-2 pt-2 border-top small text-muted text-center">
                    <i class="fas fa-info-circle"></i> Klik wilayah untuk detail
                </div>
            </div>
        `;
    return div;
  };

  legend.addTo(map);
}

// ========== LOAD DATA ==========
let geojsonLayer;

let loadingDiv = document.createElement("div");
loadingDiv.className = "loading";
loadingDiv.innerHTML = `
    <div class="spinner-border text-primary" role="status">
        <span class="visually-hidden">Loading...</span>
    </div>
    <p class="mt-2 mb-0">Memuat data peta Kabupaten Ngawi...</p>
    <small class="text-muted">19 Kecamatan siap ditampilkan</small>
`;
document.getElementById("map").appendChild(loadingDiv);

fetch("data/ngawi.geojson")
  .then((response) => {
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    return response.json();
  })
  .then((data) => {
    console.log("✅ GeoJSON berhasil dimuat!");
    console.log("📊 Jumlah kecamatan:", data.features.length);

    if (data.features.length > 0) {
      console.log("📋 Contoh data kecamatan:", data.features[0].properties);
    }

    calculateStatistics(data.features);

    geojsonLayer = L.geoJson(data, {
      style: style,
      onEachFeature: onEachFeature,
      pane: "polygonPane",
    }).addTo(map);

    let bounds = geojsonLayer.getBounds();
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [50, 50] });
    }

    addLegend();
    addPointLegend();
    loadingDiv.remove();

    let successAlert = document.createElement("div");
    successAlert.className = "alert alert-success alert-dismissible fade show position-fixed top-0 end-0 m-3";
    successAlert.style.zIndex = "9999";
    successAlert.style.backgroundColor = "#28a745";
    successAlert.style.color = "white";
    successAlert.innerHTML = `
            <i class="fas fa-check-circle me-2"></i>
            <strong>Berhasil!</strong> ${data.features.length} kecamatan telah dimuat.
            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="alert"></button>
        `;
    document.body.appendChild(successAlert);
    setTimeout(() => successAlert.remove(), 3000);
  })
  .catch((error) => {
    console.error("❌ Error:", error);
    loadingDiv.innerHTML = `
            <div class="alert alert-danger mb-0" style="min-width: 300px;">
                <i class="fas fa-exclamation-triangle me-2"></i>
                <strong>Gagal memuat data peta!</strong><br>
                Pastikan file ngawi.geojson tersedia di folder data/<br>
                <small class="text-muted">Error: ${error.message}</small>
            </div>
        `;
  });

// Menambahkan simbol
function getIconByJenis(jenis) {
  return L.icon({
    iconUrl: getIconUrl(jenis),
    iconSize: [28, 28],
    iconAnchor: [14, 28],
    popupAnchor: [0, -25],
  });
}

function getIconUrl(jenis) {
  switch (jenis) {
    case "Rumah Sakit":
      return "assets/icons/hospital.png";

    case "Puskesmas":
      return "assets/icons/puskesmas.png";

    case "Sekolah":
      return "assets/icons/sekolah.png";

    case "Kantor Kecamatan":
      return "assets/icons/kantor_camat.png";

    case "Kantor Desa":
      return "assets/icons/kantor_desa.png";

    case "Kantor BPS":
      return "assets/icons/bps.png";

    case "Polsek":
      return "assets/icons/polsek.png";

    case "Pasar":
      return "assets/icons/pasar.png";

    case "Kantor KUA":
      return "assets/icons/kua.png";

    default:
      return "assets/icons/default.png";
  }
}
// ================== SIMBOL TITIK ==================
fetch("data/lokasi.geojson")
  .then((res) => res.json())
  .then((pointData) => {
    let pointLayer = L.geoJson(pointData, {
      pane: "pointPane",

      pointToLayer: function (feature, latlng) {
        let marker = L.marker(latlng, {
          icon: getIconByJenis(feature.properties.Jenis),
        });

        marker.options.pane = "pointPane";

        return marker;
      },

      onEachFeature: function (feature, layer) {
        let p = feature.properties;

        layer.bindPopup(`
          <div style="font-size:14px;">
            <b>${p["Nama Lokasi"]}</b><br>
            Jenis: ${p.Jenis}<br>
            Lokasi: ${p.Lokasi}<br>
            Latitude: ${p.Latitude}<br>
            Longitude: ${p.Longitude}
          </div>
        `);
      },
    }).addTo(map);

    // Menampilkan titik diatas layer
    pointLayer.eachLayer(function (layer) {
      layer.setZIndexOffset(1000);
    });
  });

window.addEventListener("resize", function () {
  setTimeout(function () {
    map.invalidateSize();
  }, 200);
});
