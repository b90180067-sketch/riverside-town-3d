# Báo Cáo Tối Ưu Hiệu Năng WebGL & Kiểm Thử Chịu Tải — Riverside Town 3D (`#1.5`)

> **Thực hiện:** Perf Demon (Chuyên gia Tối ưu Hiệu năng)  
> **Nhánh làm việc:** `feat/riverside-town-3d` (Baseline commit: `9865d93`)  
> **Tham chiếu chuẩn:** `docs/SPEC.md` (Mục 6 & 7) · `docs/EVAL_CRITERIA.md` (`G4.1`–`G4.3`, `AC-10`, `AC-11`)

---

## 1. Môi Trường & Điều Kiện Đo Thực Nghiệm

| Thông số môi trường | Giá trị thực tế |
| :--- | :--- |
| **Độ phân giải Viewport** | `1280 × 720` (`devicePixelRatio = 1`, `renderer.getPixelRatio() <= 2`) |
| **Thư viện 3D** | `Three.js 0.165.0` (Native ES Module qua `importmap`, không bundler) |
| **GPU / WebGL Backend** | `ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001681) Direct3D11 vs_5_0 ps_5_0, D3D11)` |
| **Shadow Map** | `2048 × 2048` (`THREE.PCFSoftShadowMap`), 1 đèn mặt trời duy nhất (`frustum [-165, 165]`) |
| **Phương pháp đo** | Đọc đồng thời `window.__SCENE_STATS__` (`renderer.info.render` cho Main Pass) **và** WebGL2 Framebuffer Draw Hook (`gl.bindFramebuffer` / `gl.draw*`) để tách bạch chính xác **Shadow Pass** + **Main Pass** |

---

## 2. Tóm Tắt Các Hạng Mục Tối Ưu Kỹ Thuật Đã Triển Khai

1. **Tách Shadow Pass cho cây đồi xa ngoài vùng bóng đổ (`src/world/foliageAndProps.js`):**
   - Tách `365` cây thường thành 2 `InstancedMesh` dùng chung `IcosahedronGeometry(2.3, 1)` và `MeshStandardMaterial` (không phát sinh thêm geometry trong VRAM):
     - `InstancedTownTreeCanopies` (`79` cây nội đô `r <= 165m`, `castShadow = true`, `receiveShadow = true`).
     - `InstancedHillTreeCanopies` (`286` cây sườn đồi xa `r > 165m`, `castShadow = false`, `receiveShadow = true`).
   - Bảo toàn 100% vị trí, kích thước, màu sắc và tổng số cây `treeCount = 437` (`365` cây thường + `72` liễu rủ ven sông).
   - Kết hợp tắt `castShadow` cho `12` trụ dù mỏng (`Ø 12cm < 16.1cm/texel` nằm khuất hoàn toàn dưới tán dù `3m × 3m` đã đổ bóng), cắt giảm **`-23,168` tam giác/frame (`-42.02%`)** trong Shadow Pass (`55,132 → 31,964`).

2. **Gộp hình học mặt đồng hồ & loại bỏ đáy trụ khuất (`src/world/clockTowerMarket.js`, `src/world/foliageAndProps.js`):**
   - Gộp 4 `THREE.Mesh` mặt đồng hồ (`ClockTowerDials`) thành 1 `BufferGeometry` duy nhất dùng chung `clockHandle.texture` (giảm **`-3` draw calls** khi nhìn về trung tâm, vẫn giữ nguyên kim đồng hồ chạy trực tiếp theo giờ nắng).
   - Bật `openEnded = true` trên `CylinderGeometry` của thân cây thường (`365`), thân liễu (`72`), cột đèn đường (`36`) và trụ dù chợ (`12`) có hai đầu cắm khuất trong mặt đất và tán lá, giảm **`-5,772` tam giác/frame** ở Main Pass mà không thay đổi bất kỳ pixel hiển thị nào.

3. **Chuẩn hóa Frustum Culling & `boundingSphere` cho toàn bộ `InstancedMesh` tĩnh và động (`foliageAndProps.js`, `gardenAndRoads.js`, `clockTowerMarket.js`, `plaza.js`, `batcher.js`):**
   - Gọi `.computeBoundingSphere()` tường minh ngay khi khởi tạo xong cho toàn bộ `12` `InstancedMesh` tĩnh và `10` mesh gộp `Batch_*`.
   - Gán `boundingSphere` bao trùm cố định cho toàn bộ mesh biến thiên theo frame để khắc phục triệt để lỗi culling lệch biên frame `0` của Three.js `0.165.0`:
     - `5` mesh ô tô động (`InstancedCarBodies/Cabins/Wheels/Headlights/Taillights`): `new THREE.Sphere(new THREE.Vector3(0, 8, 0), 220)` bao trọn tuyến đường vành đai.
     - `2` mesh người đi bộ động (`InstancedPedestrianBodies/Heads`): `new THREE.Sphere(new THREE.Vector3(-24, 3, 0), 68)` bao trọn quảng trường, chợ dù và Cầu Trung Tâm.
     - Hệ hạt nước `AnimatedFountainJets`: `new THREE.Sphere(new THREE.Vector3(0, 3.2, 0), 5.0)`.

4. **Loại bỏ 100% cấp phát bộ nhớ tạm trong Render Loop — Zero-Allocation (`main.js`, `controls.js`, `lighting.js`, `gardenAndRoads.js`, `foliageAndProps.js`, `river.js`, `terrain.js`, `bridges.js`, `navigation.js`, `hud.js`):**
   - Thay thế `getCameraSnapshot()` + `.toFixed(2)` + `Number(...)` + mảng spread `[...]` mỗi frame bằng `controlsSystem.syncCameraArrays(...)` cập nhật trực tiếp tại chỗ trên mảng telemetry bằng số học `Math.round(v * 100) / 100`; cache sẵn `roundedHour` trong `lighting.js`.
   - Đưa hằng số `WHEEL_OFFSETS` ra ngoài `updateCars(dt)` (loại bỏ `40` mảng cấp phát/frame) và thay `roadCurve.getTangentAt()` (ngầm cấp phát `16` `THREE.Vector3`/frame) bằng phép lấy mẫu `roadCurve.getPointAt(..., _tan)` không cấp phát.
   - Mở rộng tham số đích tái sử dụng `out` cho `queryRiver(x, z, out)`, `queryBridges(x, z, out)`, `resolveWalkMovement(..., out)` và bỏ mảng tạm `[sNext, sPrev]`, triệt tiêu hoàn toàn `~130` cấp phát heap/frame (`~21,450` đối tượng ngắn hạn/giây ở `165 FPS` xuống **`0` đối tượng/frame**).
   - Bổ sung cơ chế kiểm tra thay đổi (dirty-check) cho HUD `fpsBadge`, `coordReadout` và `minimap-canvas` `140×140` để không mutate DOM hay vẽ lại canvas 2D khi hướng/vị trí camera đứng yên.

5. **Xử lý 2 trường hợp biên (`src/config/constants.js`, `index.html`):**
   - `formatTimeVietnam(hour)`: Tính giờ và phút từ `const totalMin = Math.round(hour * 60)` (`h = Math.floor(totalMin / 60) % 24`, `m = totalMin % 60`), xử lý chuẩn biên làm tròn phút chạm `60` (ví dụ `16.995 → "17:00 · Chiều vàng"` thay vì bị hụt thành `"16:00"`).
   - `index.html`: Chuyển cảnh báo `#error-banner` sang kích hoạt khi `<script type="module" src="./src/main.js">` gặp lỗi `onerror` hoặc quá thời gian chờ `8,000 ms` mà `window.__SCENE_STATS__` chưa khởi tạo, không bật nhầm banner trong môi trường viewer nhúng.

---

## 3. Bảng So Sánh Hiệu Năng Trước & Sau Tối Ưu

### 3.1. Chỉ số Tổng hợp Toàn Cảnh (Preset `0` — Toàn Cảnh Flycam, `1280×720`, `16.4h`)

| Chỉ số đo kiểm | Trước (`9865d93`) | Sau tối ưu | Thay đổi (% Cải thiện) | Ngưỡng Gate (`SPEC` / `EVAL`) | Kết quả |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Main Pass Draw Calls** (`__SCENE_STATS__.drawCalls`) | `40` | **`38`** | **-2 calls (-5.00%)** | `<= 180` (`G4.2 <= 250`) | **PASS** |
| **Shadow Pass Draw Calls** (`2048×2048` FBO) | `14` | **`13`** | **-1 call (-7.14%)** | Tối thiểu hóa pass bóng | **PASS** |
| **Tổng GPU Draw Calls / Frame** (`Shadow + Main`) | `54` | **`51`** | **-3 calls (-5.56%)** | — | **PASS** |
| **Main Pass Triangles** (`__SCENE_STATS__.triangles`) | `148,456` | **`142,684`** | **-5,772 (-3.89%)** | `<= 350,000` (`G4.3 <= 1.5M`) | **PASS** |
| **Shadow Pass Triangles** (`2048×2048` FBO) | `55,132` | **`31,964`** | **-23,168 (-42.02%)** | Tắt bóng cây đồi `r > 165m` | **PASS** |
| **Tổng GPU Triangles / Frame** (`Shadow + Main`) | `203,588` | **`174,648`** | **-28,940 (-14.21%)** | — | **PASS** |
| **Số lượng `InstancedMesh`** (`instancedMeshCount`) | `18` | **`19`** | **+1 mesh (tách tán đồi)** | `>= 8` (`G4.1 >= 4`) | **PASS** |
| **Frame Time Trung vị / P95** (`N = 90` frames) | `6.10 ms` / `6.20 ms` | **`6.10 ms` / `6.20 ms`** | Khóa trần VSync `165 Hz` | `<= 33.3 ms` (`>= 30 FPS`) | **PASS** |
| **Tốc độ khung hình ổn định (`fps`)** | `165 FPS` | **`165 FPS`** | Ổn định trần màn hình | `>= 30 FPS` (Target `>= 55`) | **PASS** |
| **Cấp phát Heap tạm trong Render Loop** | `~130 allocs/frame` | **`0 allocs/frame`** | **-100% GC churn** | Zero-allocation loop | **PASS** |
| **Bộ nhớ VRAM (`geometries` / `textures`)** | `36` / `7` | **`36` / `7`** | **0% phát sinh bộ nhớ** | Không rò rỉ (`<= 5%`) | **PASS** |
| **Bảo toàn cảnh vật (`buildings` / `trees` / `bridges`)** | `100` / `437` / `3` | **`100` / `437` / `3`** | **Giữ nguyên 100%** | `>= 85` / `>= 320` / `=== 3` | **PASS** |

---

### 3.2. Chi Tiết Qua Cả 6 Góc Nhìn Preset (`0..5`) — Trước vs Sau (`1280×720`)

| Preset | Địa danh | Draw Calls (Trước → Sau) | Main Pass Tris (Trước → Sau) | Shadow Pass Tris (Trước → Sau) | Tổng GPU Tris/Frame (Trước → Sau) | `%` Giảm Tổng GPU Tris | FPS Ổn định |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **`0`** | **Toàn Cảnh Flycam** | `40` → **`38`** | `148,456` → **`142,684`** | `55,132` → **`31,964`** | `203,588` → **`174,648`** | **-14.21%** | `165` |
| **`1`** | **Quảng Trường Tròn** | `39` → **`37`** | `139,240` → **`133,468`** | `55,132` → **`31,964`** | `194,372` → **`165,432`** | **-14.89%** | `165` |
| **`2`** | **Tháp Đồng Hồ & Chợ Dù** | `36` → **`34`** | `139,144` → **`133,372`** | `55,132` → **`31,964`** | `194,276` → **`165,336`** | **-14.90%** | `165` |
| **`3`** | **Cầu Trung Tâm & Tháp Đôi** | `28` → **`29`** *(1)* | `138,408` → **`132,780`** | `55,132` → **`31,964`** | `193,540` → **`164,744`** | **-14.88%** | `165` |
| **`4`** | **Cầu Nam & Vườn Rau** | `29` → **`30`** *(1)* | `147,624` → **`141,996`** | `55,132` → **`31,964`** | `202,756` → **`173,960`** | **-14.20%** | `165` |
| **`5`** | **Cầu Đá Bắc & Thung Lũng** | `25` → **`28`** *(1)* | `134,656` → **`132,360`** | `55,132` → **`31,964`** | `189,788` → **`164,324`** | **-13.42%** | `165` |

> *(1) Ghi chú kỹ thuật tại Preset `3`, `4`, `5`:* Ở bản baseline, `InstancedCar*` chưa gán `boundingSphere` bao trùm nên dùng hình cầu tĩnh của frame `0` (khiến ô tô chạy sang Cầu Đá Bắc hoặc vòng Tây có nguy cơ bị frustum culling loại nhầm). Sau khi chuẩn hóa `Sphere((0, 8, 0), 220)` và tách 2 lớp tán cây, xe chạy trên toàn vòng vành đai luôn hiển thị đúng mà `drawCalls` vẫn chỉ ở mức **`28–38`** (thấp hơn **4.7 lần** so với ngưỡng trần `180`), đồng thời cả Main Pass Triangles lẫn Tổng GPU Triangles đều giảm sâu ở tất cả `6/6` góc nhìn.

---

## 4. Kết Quả Stress Test Chịu Tải Bộ Nhớ WebGL (20 Chu Kỳ Liên Tiếp)

- **Kịch bản chịu tải:** Thực thi tự động **20 chu kỳ liên tiếp** gồm:
  - `20 × 6 = 120` lượt dịch chuyển `window.__TELEPORT_TO__(0..5)` qua toàn bộ 6 điểm tham quan.
  - `20 × 4 = 80` lượt chuyển đổi toàn bộ 4 chế độ ánh sáng/giờ nắng (`morning`, `afternoon`, `sunset`, `night` — kích hoạt lặp lại việc vẽ lại `CanvasTexture` mặt đồng hồ, đổi uniform shader bầu trời/mặt nước và bật/tắt `4` `PointLight` + vật liệu `emissive`).
  - Xen kẽ chuyển đổi qua lại chế độ `orbit ↔ walk` (`window.__SET_MODE__`).

| Chỉ tiêu kiểm định chịu tải | Trước Stress Test | Sau 20 Chu Kỳ | Min / Max trong suốt 20 Chu Kỳ | Độ biến thiên (%) | Ngưỡng cho phép | Kết luận |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **`renderer.info.memory.geometries`** | `36` | `36` | `36` / `36` | **`0.00%`** | `<= 5.0%` | **PASS** |
| **`renderer.info.memory.textures`** | `7` | `7` | `7` / `7` | **`0.00%`** | `<= 5.0%` | **PASS** |
| **Lỗi Console / Uncaught Exception** | `0` | `0` | `0` | **`0`** | `=== 0` (`G1.1`) | **PASS** |
| **Lỗi WebGL / GLSL Shader (`gl.getError()`)** | `0` | `0` | `0` | **`0`** | `=== 0` (`G1.2`) | **PASS** |
| **Tương thích Sandbox (`localStorage` / `sessionStorage`)** | `0` tham chiếu | `0` tham chiếu | — | **`0`** | `=== 0` | **PASS** |
| **Hợp đồng Telemetry & Điều khiển toàn cục** | Đầy đủ | Đầy đủ | `16/16` cờ `landmarks === true` | **Khớp 100%** | `SPEC.md` Mục 7 | **PASS** |

---

## 5. Kết Luận Của Perf Demon

Toàn bộ các cổng hiệu năng phần cứng và bộ nhớ WebGL (`G4.1`, `G4.2`, `G4.3`, `AC-10`, `AC-11`) trên nhánh `feat/riverside-town-3d` đều đạt **`PASS`** với biên độ an toàn rất lớn (`drawCalls: 28–38 <= 180`, `triangles: 132,360–142,684 <= 350,000`, `shadowTris` giảm `42.02%`, `0` cấp phát bộ nhớ tạm mỗi khung hình, `0%` rò rỉ VRAM sau 20 chu kỳ chịu tải). Bản dựng sẵn sàng chuyển sang **@Engineering Manager** và **@Research** nghiệm thu độc lập trước khi **@Lander** merge vào `main`.

---

# Epic `#2` (`#2.5`) — Báo Cáo Kiểm Toán & Đo Hiệu Năng WebGL Anime World

> **Thực hiện:** Perf Demon (Chuyên gia Tối ưu Hiệu năng)  
> **Nhánh đo:** `feat/anime-world-detail-upgrade` @ `b004bee`  
> **Ngày đo:** 31/12/2026 (Asia/Bangkok)  
> **Phạm vi thay đổi:** Chỉ nối thêm mục Epic `#2` vào `docs/PERF_REPORT.md`; **không sửa `src/**` hay docs khác**, phần Epic `#1` phía trên được giữ nguyên 100%.  
> **Tham chiếu:** `docs/SPEC.md` Mục 15–16 · `docs/EVAL_CRITERIA.md` `G5.1`–`G5.6` · `docs/ISSUES.md` `#2.5`

## 6. Môi Trường & Phương Pháp Đo Epic `#2`

| Thông số môi trường | Giá trị thực tế |
| :--- | :--- |
| **Trình duyệt / công cụ** | Trình duyệt tích hợp (`agent_browser_*`), HTTP tĩnh cổng riêng `127.0.0.1:18251`, tab riêng; Chrome 159 |
| **GPU / WebGL Backend** | `ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001681) Direct3D11 vs_5_0 ps_5_0, D3D11)` |
| **Desktop** | Viewport `1280 × 720`, `devicePixelRatio = 1`, `effectivePixelRatio = 1` |
| **Mobile mô phỏng** | Viewport `390 × 844` (`<= 768px`), `devicePixelRatio = 2`, cùng trình duyệt/GPU desktop; iframe cùng origin, canvas thực tế `585 × 1266` (tỷ lệ `1.5×`). *Chưa kiểm trên phần cứng điện thoại vật lý.* |
| **Đo drawCalls / triangles** | Đọc `window.__SCENE_STATS__` sau `window.__TELEPORT_TO__(0..5)` + `window.__SET_TIME_OF_DAY__(morning/afternoon/sunset/night)` |
| **Đo FPS** | Lấy mẫu khoảng cách `requestAnimationFrame` `N = 60` frame cho mỗi tổ hợp (sau 600 ms ổn định), báo `FPS TB`, `FPS trung vị`, `P95 frame` và đối chiếu `stats.fps`; kiểm chứng bổ sung `N = 90` frame tại `afternoon` |
| **Dọn dẹp** | Tab đo & HTTP server cổng `18251` được đóng sau khi hoàn tất; không lưu ảnh/log tạm trong repo |

> **Ghi chú trung thực:** Lượt `#2.5` này là **kiểm toán + đo thực nghiệm** trên bản triển khai sẵn có `b004bee`; do chỉ thị chỉ cho phép sửa `docs/PERF_REPORT.md`, không có thay đổi mã nguồn tối ưu nào được thực hiện thêm. Vì vậy bảng "Trước / Sau" ở Mục 11 đối chiếu **baseline Epic `#1` (`488a3fb`) đã đo thực** với **bản Epic `#2` hiện tại (`b004bee`) đo thực**, không bịa baseline riêng cho `#2.5`.

## 7. Kiểm Toán Tĩnh Zero-Allocation / Shadow / Culling / GLSL `uWave`

### 7.1. Zero-Allocation Trong Render Loop & Các Module Mới

| Vị trí | Kết quả kiểm toán tĩnh | Kết luận |
| :--- | :--- | :---: |
| `src/main.js` `animate()` | Chỉ gọi các `update()` hiện có, đọc `clock.getDelta()`, `renderer.render()`, `syncTelemetryFromRender()` và `hudSystem.updateFrame(hudFramePayload)`; không có `new`, không tạo mảng/object/`Vector3`/`Matrix4`/`Color` mới trong thân vòng lặp | **0 cấp phát/frame** |
| `src/systems/controls.js` | `syncCameraArrays` ghi trực tiếp vào 4 mảng telemetry đã cấp phát sẵn bằng số học `round2`; `update()` dùng scratch `_dirXZ`, `_lookTarget`, `_walkStepOut` | **0 cấp phát/frame** |
| `src/world/foliageAndProps.js` | `updatePedestrians()` dùng lại `_pos`, `_quat`, `_scale`, `_mat`, `_brPedScratch` được hoist ngoài hàm; `queryBridges(..., _brPedScratch)` ghi vào tham số `out` | **0 cấp phát/frame** |
| `src/world/gardenAndRoads.js` | `updateCars()` dùng lại `_pt`, `_ptAhead`, `_tan`, `_pos`, `_quat`, `_euler`, `_scale`, `_mat`, `_localOff`, `_brRoadScratch`; `WHEEL_OFFSETS` hoist ngoài hàm; `roadCurve.getPointAt(..., out)` không cấp phát | **0 cấp phát/frame** |
| `src/world/plaza.js`, `src/world/river.js` | `plaza.update()` chỉ ghi vào `pGeo.attributes.position.array` có sẵn; `river.update()` chỉ gán `uTime.value = elapsed` | **0 cấp phát/frame** |
| `src/world/animeParticles.js` (mới) | Hạt giải tích tính 100% trên GPU từ attribute + `uTime`; `update()` chỉ bật/tắt `lampHaloPoints.visible`, không cập nhật mảng/vector CPU | **0 cấp phát/frame** |
| `src/world/animeGrassAndFlowers.js` (mới) | Gió cỏ `t²` tính trong GLSL vertex shader; module không có `update()` per-frame; `setQualityTier()` khi resize chỉ ghi `geo.instanceCount` trên geometry hiện hữu, không tạo buffer mới | **0 cấp phát/frame** |
| `src/world/animeRocksAndDistantHills.js` (mới) | Đá gọt & 3 lớp núi tĩnh; không có `update()` per-frame | **0 cấp phát/frame** |
| `src/systems/animeAir.js` (mới) | `ANIME_UNIFORMS` tham chiếu dùng chung; `patchMaterialWithWave()` chỉ chạy lúc khởi tạo; trong frame chỉ gán `.value` số/Vector có sẵn | **0 cấp phát/frame** |
| `src/ui/hud.js` | `hudFramePayload` tạo 1 lần; `updateFrame()` dirty-check FPS/toạ độ/minimap, chỉ tạo chuỗi text mới khi giá trị FPS/toạ độ thay đổi (≤ 2 lần/giây, gọi throttle ~15 Hz), không mutate DOM/vẽ lại minimap nếu không đổi | **0 cấp phát đối tượng/mảng/frame** |

> **Kết luận 7.1:** `animate()` và toàn bộ 3 module mới (`animeParticles.js`, `animeGrassAndFlowers.js`, `animeRocksAndDistantHills.js`) cùng `animeAir.js` **không cấp phát heap mới mỗi frame** (0 allocation trong hot path); HUD chỉ phát sinh chuỗi ký tự khi giá trị hiển thị đổi (không phải per-frame). **PASS.**

### 7.2. Shadow, Frustum Culling & `boundingSphere`

| Nhóm đối tượng | Loại | `castShadow` | `boundingSphere` / Culling |
| :--- | :--- | :---: | :--- |
| Cỏ góc vàng (`AnimeGrassChunk_0..3`, `4 250` khóm desktop) | 4 `Mesh` dùng `InstancedBufferGeometry` | **`false`** (tường minh, `receiveShadow=false`) | Gán tường minh `new THREE.Sphere(cx, cy, cz, rad)` bao AABB từng chunk + pad `2.5 m`; `frustumCulled=true` |
| Hoa dại (`520`), bụi cây (`124`), nấm (`72`) | 3 `InstancedMesh` | **`false`** (tường minh) | `computeBoundingSphere()` sau khi set ma trận |
| Cây anime 11 cụm: thân (`InstancedAnimeClusterTrunks`), cụm lá (`InstancedAnimeClusterLeaves`), liễu (thân + tán), rừng đồi (thân + tán), cột/đèn | `InstancedMesh` trong `foliageAndProps.js` | **`false`** (thân/tán/lá/liễu/đồi/đèn; `InstancedPedestrianBodies` vẫn `true` như Epic `#1` — không phải foliage) | `computeBoundingSphere()` cho thân/cụm/liễu/đồi/đèn; riêng `InstancedAnimeClusterLeaves` gán `Sphere((0,8,0), 210)` bao toàn bộ tán cây nội đô |
| Đá rêu 4 biến thể (`46` tảng) | 4 `InstancedMesh` | **`false`** (tường minh) | `computeBoundingSphere()` sau khi set ma trận |
| 3 lớp dãy núi xa | 3 `Mesh` | **`false`** (tường minh) | `boundingSphere` chuẩn theo `BufferGeometry` (Three.js tự tính khi culling) |
| Hệ hạt: `AnalyticAnimeSparkles`, `AnalyticDriftingLeaves`, `SoftLampGlowHalos` | 3 `THREE.Points` | **`false`** (mặc định; Points không đổ bóng) | Gán tường minh `Sphere((-25,4,15),115)`, `Sphere((0,6,0),175)`; halo `computeBoundingSphere()`; 2 hệ hạt chính đặt `frustumCulled=false` để không bị cull nhầm |
| Mặt đất & mặt nước sông | `Mesh` | **`false`** | Geometry tĩnh |

- **Kết luận 7.2:** Toàn bộ lớp chi tiết mới (foliage/particles/grass/rocks/núi xa) đều **không đổ bóng**, giữ Shadow Pass gọn; mọi `InstancedMesh`/chunk cỏ/hạt đều có `boundingSphere` bao trùm hợp lệ (tường minh hoặc `computeBoundingSphere()`), không phát hiện nguy cơ cull nhầm. **PASS.**

### 7.3. GLSL `uWave` Early-Exit & Độ Sạch Shader

- `src/systems/animeAir.js`: khối `COMMON` **không chứa `discard`**; hàm `finish()` trong `FRAG` kiểm tra early-exit:
  ```glsl
  float d = length(w.xz - uWaveOrigin.xz);
  if (uWave < uWaveMax - 0.5 && d > uWave) discard;
  ```
  trước khi tính sương mờ và vành sáng sóng.
- `patchMaterialWithWave()` chèn cùng điều kiện early-exit vào fragment shader của toàn bộ `MeshStandardMaterial`/`MeshBasicMaterial` (qua `createMaterialLibrary()` và `scene.traverse` lúc khởi tạo), đặt trước `<tonemapping_fragment>`.
- Các shader hạt (`sparkle`, `leaf`, `halo`) và mặt nước (`river.js`), núi xa (`animeRocksAndDistantHills.js`) đều kiểm tra `if (uWave < uWaveMax - 0.5 && dist > uWave) discard;` **đầu fragment** trước khi tính shape/noise/màu; khi sóng hoàn tất (`uWave === 880`) nhánh `uWave < uWaveMax - 0.5` là false nên không còn discard.
- Toàn bộ `discard` chỉ nằm trong chuỗi fragment shader; `11/11` `ShaderMaterial` tự viết kết thúc bằng `#include <tonemapping_fragment>` + `#include <colorspace_fragment>`. Runtime: `shaderErrorCount = 0`, `gl.getError() = 0` qua toàn bộ 24 tổ hợp và 20 chu kỳ stress.

## 8. Kết Quả Desktop `1280 × 720` — 6 Preset × 4 Khung Giờ Nắng

### 8.1. Tổng hợp chỉ số Desktop

| Chỉ số đo kiểm | Kết quả đo thực (`b004bee`) | Ngưỡng `#2.5` / `G5.6` | Kết quả |
| :--- | :---: | :---: | :---: |
| **`drawCalls`** (`__SCENE_STATS__.drawCalls`) | **`42 – 55`** (max `55` tại preset `0` sunset/night; min `42` preset `5` morning/afternoon; preset `0` afternoon `54`) | Mục tiêu `<= 65` · Gate `<= 180` | **PASS** (max `55` = `84.6%` ngân sách mục tiêu, `30.6%` gate) |
| **`triangles`** (`__SCENE_STATS__.triangles`) | **`263,612 – 328,186`** (max `328,186` tại preset `0`) | `<= 350,000` | **PASS** (còn `21,814` tam giác = `6.23%` dư địa) |
| **`fps`** (rAF `N = 60`/tổ hợp) | **TB `103.0 – 149.7`**, trung vị **`83.3 – 163.9`**, `P95 frame 12.0 – 18.1 ms`, `stats.fps 104 – 148` | Gate `>= 30` · Mục tiêu `>= 60` | **PASS** (mọi tổ hợp ≥ `83` FPS trung vị, ≥ `103` FPS TB) |
| **`fps` kiểm chứng `N = 90` tại `afternoon`** | TB `118.6 – 142.5`, trung vị `161.3 – 163.9` | `>= 60` | **PASS** |
| **`instancedMeshCount`** | **`26`** (19 cũ + 7 `InstancedMesh` mới: 4 biến thể đá + hoa/bụi/nấm) | `>= 8` (`G4.1 >= 4`) | **PASS** |
| **`shaderErrorCount`** | **`0`** ở `24/24` tổ hợp | `=== 0` (`G5.1`) | **PASS** |
| **`gl.getError()`** | **`0`** ở `24/24` tổ hợp | `=== 0` (`G5.1`) | **PASS** |
| **VRAM sau warm-up** | `geometries = 54`, `textures = 7` | `<= 5%` leak | **PASS** |
| **Sinh thái Anime (`animeUpgrade`)** | `grassClumpCount 4250`, `clusterTreeCount 68`, `goldenTreeCount 18`, `mossyBoulderCount 46`, `wildflowerCount 520`, `bushCount 124`, `mushroomCount 72`, `distantMountainLayerCount 3`, `analyticParticleCount 260`, `proceduralClouds true`, `maskViolations 0/0/0` | `G5.2` / `G5.3` | **PASS** (phụ trợ) |

> **Ghi chú:** Tại `sunset`/`night`, `drawCalls` tăng đúng `+1` so với `morning`/`afternoon` do `SoftLampGlowHalos` (`THREE.Points`) chuyển `visible = true`; `triangles` không đổi theo khung giờ. Giá trị `geometries` sau tải mới là `53`, tăng 1 lần lên `54` khi lần đầu render khung giờ tối (lazy upload geometry của halo) rồi giữ nguyên `54` — đây là upload một lần, không phải rò rỉ (xem Mục 10).

### 8.2. Bảng Chi Tiết 24 Tổ Hợp (6 Preset × 4 Khung Giờ) — `1280 × 720`, `dpr = 1`

| Preset | Khung giờ | Draw Calls | Triangles | FPS TB (rAF) | FPS trung vị | P95 frame (ms) | FPS app (`stats.fps`) | Shader / GL error |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `0` Toàn Cảnh Flycam | `morning` | 54 | 328,186 | 103.0 | 83.3 | 18.1 | 104 | `0 / 0` |
| `0` Toàn Cảnh Flycam | `afternoon` | 54 | 328,186 | 123.5 | 163.9 | 12.2 | 128 | `0 / 0` |
| `0` Toàn Cảnh Flycam | `sunset` | 55 | 328,186 | 109.8 | 158.7 | 12.3 | 108 | `0 / 0` |
| `0` Toàn Cảnh Flycam | `night` | 55 | 328,186 | 116.3 | 161.3 | 12.3 | 106 | `0 / 0` |
| `1` Quảng Trường Tròn | `morning` | 53 | 318,970 | 126.7 | 163.9 | 12.2 | 114 | `0 / 0` |
| `1` Quảng Trường Tròn | `afternoon` | 53 | 318,970 | 131.8 | 163.9 | 12.2 | 137 | `0 / 0` |
| `1` Quảng Trường Tròn | `sunset` | 54 | 318,970 | 116.3 | 161.3 | 12.2 | 119 | `0 / 0` |
| `1` Quảng Trường Tròn | `night` | 54 | 318,970 | 115.0 | 161.3 | 12.3 | 116 | `0 / 0` |
| `2` Tháp Đồng Hồ & Chợ Dù | `morning` | 50 | 318,874 | 145.4 | 163.9 | 12.2 | 144 | `0 / 0` |
| `2` Tháp Đồng Hồ & Chợ Dù | `afternoon` | 50 | 318,874 | 139.2 | 163.9 | 12.2 | 140 | `0 / 0` |
| `2` Tháp Đồng Hồ & Chợ Dù | `sunset` | 51 | 318,874 | 130.1 | 163.9 | 12.2 | 134 | `0 / 0` |
| `2` Tháp Đồng Hồ & Chợ Dù | `night` | 51 | 318,874 | 133.6 | 163.9 | 12.2 | 136 | `0 / 0` |
| `3` Cầu Trung Tâm & Tháp Đôi | `morning` | 44 | 288,882 | 126.7 | 163.9 | 12.2 | 133 | `0 / 0` |
| `3` Cầu Trung Tâm & Tháp Đôi | `afternoon` | 44 | 288,882 | 141.2 | 163.9 | 12.2 | 144 | `0 / 0` |
| `3` Cầu Trung Tâm & Tháp Đôi | `sunset` | 45 | 288,882 | 139.2 | 163.9 | 12.2 | 117 | `0 / 0` |
| `3` Cầu Trung Tâm & Tháp Đôi | `night` | 45 | 288,882 | 143.3 | 163.9 | 12.2 | 138 | `0 / 0` |
| `4` Cầu Nam & Vườn Rau | `morning` | 45 | 297,398 | 131.8 | 163.9 | 12.2 | 134 | `0 / 0` |
| `4` Cầu Nam & Vườn Rau | `afternoon` | 45 | 297,398 | 141.2 | 163.9 | 12.2 | 140 | `0 / 0` |
| `4` Cầu Nam & Vườn Rau | `sunset` | 46 | 297,398 | 128.4 | 163.9 | 12.3 | 130 | `0 / 0` |
| `4` Cầu Nam & Vườn Rau | `night` | 46 | 297,398 | 116.3 | 163.9 | 12.3 | 119 | `0 / 0` |
| `5` Cầu Đá Bắc & Thung Lũng | `morning` | 42 | 263,612 | 147.5 | 163.9 | 12.2 | 147 | `0 / 0` |
| `5` Cầu Đá Bắc & Thung Lũng | `afternoon` | 42 | 263,612 | 135.4 | 163.9 | 12.3 | 148 | `0 / 0` |
| `5` Cầu Đá Bắc & Thung Lũng | `sunset` | 43 | 263,612 | 143.2 | 163.9 | 12.2 | 143 | `0 / 0` |
| `5` Cầu Đá Bắc & Thung Lũng | `night` | 43 | 263,612 | 149.7 | 163.9 | 12.2 | 143 | `0 / 0` |

> `instancedMeshCount = 26`, `geometries = 54`, `textures = 7`, `shaderErrorCount = 0`, `gl.getError() = 0` giữ nguyên ở cả `24/24` tổ hợp. Các số FPS biến thiên theo tải GPU/hệ điều hành trong lúc đo; thấp nhất vẫn là `103.0` FPS TB / `83.3` FPS trung vị (preset `0`, `morning`), cao hơn ngưỡng mục tiêu `60` FPS.

## 9. Kết Quả Mobile `<= 768px` (`390 × 844`, `dpr = 2`) & Phục Hồi Desktop

- **Kịch bản:** Trên cùng trình duyệt/GPU, tạo iframe cùng origin `390 × 844` với `devicePixelRatio = 2`; sau khi đo mobile, đổi kích thước iframe về `1280 × 720` (`devicePixelRatio = 1`) và phát `resize` trên **cùng trang** (không reload, không tạo lại scene) để kiểm tra phục hồi.

| Chỉ số | Desktop (`1280×720`, `dpr=1`) | Mobile (`390×844`, `dpr=2`) | Sau khi về desktop | Yêu cầu / Kết luận |
| :--- | :---: | :---: | :---: | :--- |
| `window.innerWidth × innerHeight` | `1280 × 720` | `390 × 844` | `1280 × 720` | Đúng viewport mobile `<= 768px` |
| `devicePixelRatio` | `1` | `2` | `1` | Đúng mô phỏng `dpr = 2` |
| **Canvas drawing buffer** | `1280 × 720` | **`585 × 1266`** | `1280 × 720` | `585/390 = 1.5×` (đã kẹp `pixelRatio`) |
| **`qualityTier`** | `desktop` | **`mobile`** | `desktop` | **PASS** |
| **`mobileReduced`** | `false` | **`true`** | `false` | **PASS** |
| **`effectivePixelRatio`** | `1` | **`1.5`** | `1` | `<= 1.5` trên mobile — **PASS** |
| **`grassClumpCount`** | **`4,250`** | **`2,336`** (còn `54.96%`, **giảm `45.04%`** ~55%) | **`4,250`** (phục hồi `100%`) | Co ~55% rồi phục hồi đủ — **PASS** |
| `drawCalls` | `54` | `53` | `54` | Giảm nhẹ trên mobile |
| `triangles` | `328,186` | `271,120` (`-17.39%`) | `328,186` | Tiết kiệm `57,066` tam giác |
| `fps` (rAF `N = 60`: TB / trung vị) | `123.5 / 163.9` (`afternoon`) | `139.2 / 163.9` | — | Trên ngưỡng `>= 30` / mục tiêu `>= 60` |
| `textures` | `7` | `7` | `7` | Không phát sinh texture |
| `shaderErrorCount` / `gl.getError()` | `0 / 0` | `0 / 0` | `0 / 0` | **PASS** |

- **Cơ chế:** `computeViewportQuality()` đặt `isMobile = window.innerWidth <= 768`, `cap = 1.5` (mobile) / `2.0` (desktop); `grassEcosystem.setQualityTier()` chỉ gán `geo.instanceCount = floor(fullCount * 0.55)` trên 4 chunk hiện hữu — **không tạo lại geometry/buffer**, sau đó phục hồi `floor(fullCount * 1.0)` khi về desktop. `setQualityTier()` không làm thay đổi `textures` (`7 → 7`).
- **Giới hạn đo:** Đây là mô phỏng viewport/DPR trên GPU desktop (AMD Radeon D3D11), không phải phép đo trên điện thoại thật; chưa đánh giá nhiệt/GPU mobile vật lý.

## 10. Stress Test Chịu Tải 20 Chu Kỳ (`uWave` + Chuyển Cảnh + 4 Buổi + Resize)

- **Kịch bản mỗi chu kỳ (lặp 20 chu kỳ liên tiếp):**
  - `6` lần `window.__TELEPORT_TO__(0..5)` → `120` lượt chuyển cảnh.
  - `4` lần `window.__SET_TIME_OF_DAY__('morning'|'afternoon'|'sunset'|'night')` → `80` lượt đổi khung giờ (kéo theo cập nhật `CanvasTexture` mặt đồng hồ, bật/tắt 4 `PointLight` & vật liệu `emissive`).
  - `window.__TRIGGER_WAVE__()` (khởi động lại sóng khi đang chạy) rồi `window.__TRIGGER_WAVE__({ instantComplete: true })` → `20` chu kỳ phát lại + hoàn tất sóng, kiểm tra không sinh timer/mesh/geometry mới.
  - Phát `window.dispatchEvent(new Event('resize'))` (`20` lần; viewport giữ nguyên desktop trong bài stress — thay đổi kích thước thật đã đo ở Mục 9), chờ 2 frame rồi đọc `memory.geometries`, `memory.textures`, `gl.getError()`, `shaderErrorCount`.

| Chỉ tiêu kiểm định chịu tải | Chu kỳ 1 (đã warm-up) | Sau chu kỳ 20 | Min / Max trong 20 chu kỳ | Biến thiên (%) | Ngưỡng cho phép | Kết luận |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **`renderer.info.memory.geometries`** | `54` | `54` | `54 / 54` | **`0.00%`** (`Δ = 0`) | `<= 5%` / `Δ = 0` | **PASS** |
| **`renderer.info.memory.textures`** | `7` | `7` | `7 / 7` | **`0.00%`** (`Δ = 0`) | `<= 5%` / `Δ = 0` | **PASS** |
| **`gl.getError()`** | `0` | `0` | `0 / 0` (cả 20 chu kỳ) | **`0`** | `=== 0` | **PASS** |
| **`shaderErrorCount`** | `0` | `0` | `0 / 0` | **`0`** | `=== 0` | **PASS** |
| **Trạng thái `uWave` cuối mỗi chu kỳ** | `waveComplete=true`, `waveActive=false` | `waveComplete=true`, `waveActive=false` | `20/20` chu kỳ hoàn tất | Khớp 100% | Mở trọn cảnh | **PASS** |
| **Hợp đồng cảnh vật sau stress** | — | `buildings 100`, `trees 438`, `bridges 3`, `maskViolations 0/0/0`, `grassClumpCount 4250` | — | Khớp 100% | `G5.2`/`G5.3` | **PASS** |

> **Ghi chú warm-up:** Ngay sau khi tải trang mới, `geometries = 53`; ở lần đầu chuyển sang khung giờ tối (`sunset`/`night`) `SoftLampGlowHalos` được render lần đầu nên Three.js upload geometry của Points này → `geometries = 54` (một lần duy nhất). Từ chu kỳ 1 (đã đi qua đủ 4 buổi) đến chu kỳ 20 giữ nguyên `54`, biến thiên `0.00%`.

## 11. Bảng So Sánh Trước / Sau — Baseline Epic `#1` (`488a3fb`) vs Epic `#2` (`b004bee`)

> **Lưu ý:** Epic `#2` bổ sung khối lượng chi tiết anime lớn (4,250 khóm cỏ, 520 hoa dại, 124 bụi, 72 nấm, 46 đá rêu, 68 cây 11 cụm, 18 cây vàng thu, 260 hạt giải tích, 3 lớp núi xa, vòm trời FBM), nên chi phí tài nguyên tăng so với Epic `#1` là có chủ đích; quan trọng là vẫn nằm trong mọi ngân sách `#2.5` / `G5.6`.

| Chỉ số | Baseline Epic `#1` (`488a3fb`, đo thực) | Epic `#2` (`b004bee`, đo thực) | Thay đổi (%) | Ngân sách / Đánh giá |
| :--- | :---: | :---: | :---: | :--- |
| **`drawCalls` preset `0` (afternoon)** | `38` (dải 6 preset: `28 – 38`) | **`54`** (dải 6×4: `42 – 55`) | `+16` (`+42.11%` tại preset 0); max `55` vs `38` (`+44.74%`) | `55 <= 65` mục tiêu & `<= 180` gate → **PASS** |
| **`triangles` preset `0`** | `142,684` (dải `132,360 – 142,684`) | **`328,186`** (dải `263,612 – 328,186`) | `+185,502` (`+130.01%`); max `+130.01%` | `328,186 <= 350,000` (dư `6.23%`) → **PASS** |
| **`instancedMeshCount`** | `19` | **`26`** | `+7` (`+36.84%`) | 4 biến thể đá + hoa/bụi/nấm; 4 chunk cỏ dùng `Mesh` + `InstancedBufferGeometry` → **PASS** |
| **`geometries` (VRAM)** | `36` | **`54`** (mới tải `53`, warm-up `54`) | `+18` (`+50.00%`) | Ổn định `54 → 54` sau 20 chu kỳ → **PASS** |
| **`textures` (VRAM)** | `7` | **`7`** | `0` (`0.00%`) | Không phát sinh texture mới → **PASS** |
| **FPS** | `137 – 165` FPS (trung vị `6.10 ms` ≈ `165` FPS) | TB **`103.0 – 149.7`** FPS, trung vị **`83.3 – 163.9`** FPS; preset `0` afternoon: TB `123.5` / trung vị `163.9` (90 frame: TB `118.6` / trung vị `161.3`) | Trung vị preset 0 `163.9` vs `165` (`-0.67%`, trong nhiễu VSync); min TB `103.0` vẫn `> 60` | Gate `>= 30`, mục tiêu `>= 60` → **PASS** |
| **Cấp phát Heap/frame (kiểm toán tĩnh)** | `0` allocs/frame | **`0` allocs/frame** | `0` | Zero-allocation hot path → **PASS** |
| **Rò rỉ VRAM 20 chu kỳ** | `0.00%` | **`0.00%`** (`54→54`, `7→7`) | `0` | `Δ = 0` → **PASS** |
| **Dung lượng repo** | `607.6 KB` (theo `EVAL_CRITERIA.md`) | `600.5 KB` đo trước khi nối mục này (vẫn `<< 5 MB`) | — | `< 5 MB` → **PASS** |

## 12. Kết Luận Của Perf Demon (`#2.5`)

**Verdict: `PASS`** — bản dựng `feat/anime-world-detail-upgrade @ b004bee` đạt toàn bộ ngân sách hiệu năng & bộ nhớ của `#2.5` / `G5.6`:

- **Desktop `1280×720`:** `drawCalls` `42–55` (`<= 65` mục tiêu, `<= 180` gate), `triangles` `263,612–328,186` (`<= 350,000`), FPS TB `103.0–149.7` / trung vị `83.3–163.9` (`>= 60` mục tiêu, `>= 30` gate), `instancedMeshCount = 26`, `shaderErrorCount = 0`, `gl.getError() = 0` qua `24/24` tổ hợp 6 preset × 4 khung giờ.
- **Mobile `390×844`, `dpr = 2`:** `qualityTier = 'mobile'`, `mobileReduced = true`, `effectivePixelRatio = 1.5 <= 1.5` (canvas `585×1266`), cỏ còn `2,336/4,250 = 54.96%` (giảm `45.04%`) và phục hồi đủ `4,250` (`100%`) khi trở lại desktop, không tạo lại buffer; `shaderErrorCount/glError = 0/0`.
- **Stress 20 chu kỳ:** `geometries 54 → 54`, `textures 7 → 7`, biến thiên **`0.00%`**, `gl.getError() === 0` ở cả 20 chu kỳ; `uWave` hoàn tất mở trọn cảnh ở cả 20 chu kỳ.
- **Kiểm toán tĩnh:** `animate()` và 3 module mới **0 cấp phát heap/frame**; toàn bộ foliage/particles/grass/rocks/núi xa `castShadow = false`; `boundingSphere` hợp lệ cho mọi `InstancedMesh`/chunk cỏ/hệ hạt; toàn bộ shader có early-exit `uWave` trong fragment (`discard` chỉ ở `FRAG`), `11/11` shader kết thúc bằng `colorspace_fragment`.
- **Lưu ý biên:** Dư địa tam giác còn `21,814` (`6.23%`) so với trần `350,000` — cần cân nhắc nếu bổ sung chi tiết mới; đây không phải lỗi chặn release. Mobile mới đo bằng mô phỏng viewport/DPR trên GPU desktop, chưa đo trên điện thoại vật lý. Không có thay đổi `src/**` nào được thực hiện trong lượt `#2.5` này.
- **Bàn giao:** Sẵn sàng cho **@Research** chạy kiểm định đầy đủ `#2.6` (`G1`–`G5`), **@Engineering Manager** review PR và **@Lander** merge vào `main` (Perf Demon không ghi/merge trực tiếp `main`).
