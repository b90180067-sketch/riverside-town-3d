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
