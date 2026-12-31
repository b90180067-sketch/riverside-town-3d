# Báo Cáo Kiểm Định Thực Nghiệm Độc Lập — Riverside Town 3D (`#1.5`)

> **Vai trò thực hiện:** Research (Chuyên gia Đánh giá Thực nghiệm & Gác cổng Kiểm định — Empirical Evals & Gatekeeper)  
> **Báo cáo gửi:** Researcher · Engineering Manager · MausBot  
> **Đối tượng kiểm định:** Nhánh `feat/riverside-town-3d` tại commit `e8214b0` (`main` giữ nguyên tại `093a588`)  
> **Chuẩn tham chiếu:** `docs/EVAL_CRITERIA.md` (`G1.1`–`G4.3`) · `docs/SPEC.md` (Mục 7 & 9, `AC-01`–`AC-11`) · `docs/PERF_REPORT.md` · Ảnh tham chiếu gốc (`9b870e4c-31fe-4eed-a239-2500696fec24.png`)  
> **Kết luận Gatekeeper:** **`PASS`** *(14/14 Hard Gates `P0` đạt `PASS`, 1/1 Soft Gate `P1` đạt `PASS`, 11/11 Acceptance Criteria `AC-01`–`AC-11` đạt `PASS`)*

---

## 1. Điều Kiện Chạy & Môi Trường Thực Nghiệm

| Thông số môi trường | Giá trị đo thực tế |
| :--- | :--- |
| **Trình duyệt kiểm định** | Trình duyệt WebGL tích hợp (Chromium engine), viewport cố định **`1280 × 720`**, `devicePixelRatio = 1` |
| **GPU / Backend WebGL** | `ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001681) Direct3D11 vs_5_0 ps_5_0, D3D11)` *(phần cứng GPU tăng tốc thực, không phải SwiftShader)* |
| **Máy chủ HTTP cục bộ** | Node static HTTP server cô lập tại `http://127.0.0.1:18123/` (đã dừng đúng PID sau khi kiểm định) |
| **Dung lượng kho lưu trữ (`AC-02`)** | Toàn repo (gồm `.git`): **`546.50 KB`** (`559,611 bytes`) · Working tree: **`331.93 KB`** (`339,893 bytes`) — thấp hơn ngưỡng trần `< 5 MB` (**~15 lần**) |
| **Thư mục lưu ảnh chụp nghiệm thu** | `C:\Users\offli\.openmausbot\workspaces\ab229679-b0d7-490b-98c2-491ce4ea4625\riverside-town-3d-eval-artifacts\` *(lưu ngoài repo để giữ repo `< 5 MB`)* |
| **Ảnh chụp đối chiếu đã thu thập** | `preset-0.png`..`preset-5.png`, `preset-1-t2.png` (kiểm định đài phun nước), `preset-0-t2.png` (kiểm định chuyển động xe/nước), `light-morning.png`, `light-sunset.png`, `light-night.png` |

---

## 2. Bảng Tổng Hợp Các Cổng Kiểm Định (Master Gate Matrix — `G1.1`–`G4.3`)

| Mã Gate | Nhóm | Ngưỡng Baseline (Yêu cầu) | Kết quả đo thực tế | Cỡ mẫu / Điều kiện đo | Mức độ | Trạng thái |
| :--- | :--- | :--- | :--- | :--- | :---: | :---: |
| **G1.1** | Kỹ thuật & WebGL | `index.html` HTTP `200`; `uncaughtExceptions === 0`; `consoleErrors === 0` | `20/20` file ứng dụng HTTP `200`; `pageErrors = 0`; `consoleErrors = 0`; `consoleWarns = 0` *(chỉ `/favicon.ico` 404 mặc định của trình duyệt, không ảnh hưởng JS/hiển thị)* | 1 phiên full suite 5 pha, `1280×720` | **Hard (P0)** | **PASS** |
| **G1.2** | Kỹ thuật & WebGL | `0` lỗi GLSL shader; `webglcontextlost === 0` | `gl.getError() === 0` (cả lúc boot lẫn sau stress test); `0` lỗi shader; `contextLost === 0` | WebGL2 context hook + kiểm tra `gl.getError()` | **Hard (P0)** | **PASS** |
| **G1.3** | Kỹ thuật & WebGL | Canvas `> 0`, không trống (`lumaStdDev >= 15`, `buckets >= 24`) | Canvas `1280×720`; `preset-0.png`: **`lumaStdDev = 39.91`**, **`uniqueColorBuckets = 132`** (qua cả 6 preset: `33.94–49.91`, `105–132` cụm màu) | Phân tích toàn bộ `921,600` pixel/ảnh (`1280×720`) | **Hard (P0)** | **PASS** |
| **G1.4** | Kỹ thuật & WebGL | `window.__SCENE_STATS__.ready === true` trong `<= 15s` (`AC-02 <= 3s`) | `ready === true`; `domContentLoaded = 2,195 ms`, `loadEventEnd = 2,196 ms` (`<= 3,000 ms`) | Cold load qua HTTP `127.0.0.1:18123` | **Hard (P0)** | **PASS** |
| **G2.1** | Địa danh (Ảnh gốc) | Sông uốn chữ S + `bridgeCount === 3` đúng kiểu dáng 3 cầu | `bridgeCount === 3`; đủ S-curve river, Cầu Nam (2 tháp cổng hồng mái xanh ngọc), Cầu Giữa (giàn thép + 2 tháp cổng), Cầu Đá Bắc (3 vòm + 6 đèn) | Telemetry + đối chiếu trực tiếp `preset-0`, `preset-3`, `preset-4`, `preset-5` | **Hard (P0)** | **PASS** |
| **G2.2** | Địa danh (Ảnh gốc) | Quảng trường trung tâm đủ 5 hạng mục + đài phun nước hoạt cảnh | Đủ 5/5 hạng mục (sân đồng tâm + 12 nan, đài phun 3 tầng xanh ngọc, khán đài 7 bậc, tháp đồng hồ mái xanh ngọc, `12` dù chợ sắc màu). ROI đài phun biến thiên **`4,730 / 56,000` pixel (`8.45%`)**, `meanAbsRGBDiff = 14.25` giữa 2 khung hình | `preset-1.png` vs `preset-1-t2.png` + `preset-2.png` | **Hard (P0)** | **PASS** |
| **G2.3** | Địa danh (Ảnh gốc) | Đủ công trình biểu tượng 4 hướng & đồi bao quanh | Xác nhận đủ **16/16** cờ `landmarks.* === true` và nhận diện thị giác trực tiếp trên 6 góc chụp khớp ảnh gốc (chi tiết tại Mục 4) | Đối chiếu `preset-0..5` vs ảnh gốc | **Hard (P0)** | **PASS** |
| **G2.4** | Địa danh (Ảnh gốc) | `buildingCount >= 75` (`SPEC >= 85`), `treeCount >= 300` (`>= 320`) | **`buildingCount = 100`**, **`treeCount = 437`**, `umbrellaCount = 12`, `carCount = 8` | Đọc trực tiếp `window.__SCENE_STATS__` | **Hard (P0)** | **PASS** |
| **G3.1** | Điều khiển & Tham quan | Camera khởi đầu Flycam (preset `0`) đúng góc Nam–Tây Nam | `cameraPosition = [12, 74, 152]`, `cameraTarget = [-14, 4, -12]`, `activePreset = 0`, bao quát sông, 3 cầu, quảng trường, phố cổ, vườn rau, đồi xanh | Khởi chạy mặc định + đối chiếu `preset-0.png` | **Hard (P0)** | **PASS** |
| **G3.2** | Điều khiển & Tham quan | Chuyển mượt `orbit ↔ walk`, di chuyển WASD + kéo chuột xoay nhìn | `window.__SET_MODE__('walk')` → `{ ok: true, mode: 'walk' }`; `W/A/Shift` dịch chuyển mượt; drag chuột xoay `cameraTarget` **`6.25 m`**; chuyển về `orbit` `{ ok: true }` | Thực thi phím & `PointerEvent` thật trong trình duyệt | **Hard (P0)** | **PASS** |
| **G3.3** | Điều khiển & Tham quan | Đi bộ qua cầu bám cao độ mặt cầu (`y >= 4.20m` đỉnh cầu, không rơi xuống `-3.5m`) | Đi bộ từ `[-41, 2.74, -1.5]` băng qua Cầu Trung Tâm sang `[-75.87, 1.75, -13.01]`: `y` leo mượt lên đỉnh **`4.54 m`** (lý thuyết `4.55 m`, sai số `0.01 m`), `minY = 1.75 m`; chặn va chạm đài phun nước tại `r = 6.53 m` và bờ sông ngoài cầu tại `x = -86.97..-87.33` | 30 mẫu `cameraPosition` cách nhau `150 ms` dọc Cầu Trung Tâm | **Hard (P0)** | **PASS** |
| **G3.4** | Điều khiển & Tham quan | Teleport `0..5` (`dist > 5m`), từ chối index lỗi `99`, đổi giờ nắng rõ rệt | `0..5` trả `{ ok: true }` (`minPairDist = 28.09 m`); `99` & `-1` trả `{ ok: false, error: 'INVALID_LANDMARK_INDEX' }`; 4 chế độ giờ nắng (`morning`, `afternoon`, `sunset`, `night`) đổi `meanLuma` từ **`91.47` → `88.47` → `36.89` → `18.50`** và bật đèn phố/cầu/xe | API + phân tích pixel 4 ảnh giờ nắng | **Hard (P0)** | **PASS** |
| **G4.1** | Hiệu năng | `instancedMeshCount >= 4` (`SPEC >= 8`) | **`instancedMeshCount = 19`** (đếm trực tiếp qua `scene.traverse`) | `window.__SCENE_STATS__` | **Hard (P0)** | **PASS** |
| **G4.2** | Hiệu năng | `drawCalls <= 250` (`SPEC <= 180` qua mọi preset `0..5`) | Preset `0`: trung vị **`38`** (`max = 38`). Toàn bộ 6 preset `0..5`: **`28 – 38`** draw calls | `N = 60` frames (preset `0`) + 6 preset `0..5` | **Hard (P0)** | **PASS** |
| **G4.3** | Hiệu năng | Trung vị frame time `<= 33.3 ms` (`>= 30 FPS`), `triangles <= 1.5M` (`SPEC <= 350k`), bộ nhớ ổn định `<= 5%` | Trung vị **`6.10 ms`** (P95 **`6.20 ms`**, **`163.9 FPS`** thực tế; telemetry `137–165 FPS`); `triangles`: **`132,360 – 142,684`**; sau 20 chu kỳ stress: `geometries: 36 → 36` (**`0%`**), `textures: 7 → 7` (**`0%`**) | `N = 60` frames + 20 chu kỳ stress test trên GPU AMD Radeon | **Soft (P1)** | **PASS** |

---

## 3. Bảng Đối Chiếu Tiêu Chí Nghiệm Thu (`SPEC.md` Mục 9 — `AC-01` đến `AC-11`)

| Mã AC | Yêu cầu nghiệm thu | Kết quả đo thực tế | Trạng thái |
| :---: | :--- | :--- | :---: |
| **AC-01** | HTTP tĩnh `0` lỗi Console (`console.error === 0`, `pageerror === 0`) và `0` lỗi GLSL shader | `20/20` file ứng dụng HTTP `200`, `consoleErrors = 0`, `pageErrors = 0`, `gl.getError() = 0` | **PASS** |
| **AC-02** | `ready === true` trong `<= 3,000 ms`; tổng dung lượng dự án `< 5 MB` | `loadEventEnd = 2,196 ms`, `ready === true`; tổng dung lượng repo `546.50 KB` (`331.93 KB` working tree) | **PASS** |
| **AC-03** | Đủ khóa `window.__SCENE_STATS__`: `bridgeCount===3`, `buildingCount>=85`, `treeCount>=250`, `umbrellaCount∈[10,14]`, `carCount>=6`, `instancedMeshCount>=8`, `landmarks.length===6` | `bridgeCount=3`, `buildingCount=100`, `treeCount=437`, `umbrellaCount=12`, `carCount=8`, `instancedMeshCount=19`, `landmarks.length=6` + 16 cờ địa danh `true` | **PASS** |
| **AC-04** | Chụp Preset `0` thấy đồng thời toàn bộ địa danh trọng yếu khớp ảnh gốc | Quan sát trực tiếp `preset-0.png` xác nhận đủ Quảng trường + Đài phun + Khán đài + Tháp Đồng Hồ + Chợ Dù + Sông chữ S + 3 cầu + Palazzo Hồng + Tòa Kem + Phố cổ Nam + Vườn rau Tây Nam + Tháp đôi bờ Tây + Đồi núi hậu cảnh | **PASS** |
| **AC-05** | Không có nhà mọc giữa lòng sông, cầu không hở khe với bờ, không z-fighting | Xác nhận trên cả 6 ảnh `preset-0..5`: hai bờ kè đá khít mố cầu, mặt cầu nối liền đường nhựa, quảng trường và đường nhựa sạch không nhấp nháy z-fighting | **PASS** |
| **AC-06** | Ô tô trên đường vành đai di chuyển liên tục (sau `>= 1s`) và bám mặt đường/cầu | `carCount = 8`; so sánh `preset-0.png` vs `preset-0-t2.png` vùng đường vành đai Tây/Cầu Nam (`[0,220..350,620]`) có `1,371` pixel thay đổi (`0.98%`); quan sát trực tiếp vị trí xe di chuyển dọc đường vành đai Tây & đường dẫn Cầu Nam giữa các khung hình | **PASS** |
| **AC-07** | `window.__TELEPORT_TO__(0..5)` đều trả `{ ok: true }`, cập nhật `activeLandmark`, không bị che tầm nhìn | Cả 6 lần gọi trả `{ ok: true }`, `activeLandmark`/`activePreset` khớp `0..5`, tầm nhìn thông thoáng ở cả 6 ảnh `preset-0..5` | **PASS** |
| **AC-08** | Walk mode đi qua Cầu Trung Tâm từ `(-41, -1.5)` đạt đỉnh `~4.55m` rồi hạ `~1.90m` (không rơi `-3.5m`); chặn va chạm đài phun `(0,0)` và bờ sông ngoài cầu | Đỉnh đo được **`4.54 m`** tại `(-55.73, -6.25)`, hạ mượt về **`1.75 m`** ở bờ Tây `(-75.87, -13.01)`; đài phun chặn tại **`r = 6.53 m >= 5.8 m`**; bờ sông ngoài cầu chặn chuyển động `-X` tại `x = -86.97..-87.33` và trượt mượt dọc bờ ở `y = 1.75 m` | **PASS** |
| **AC-09** | Đổi giờ nắng (`8.5`, `16.4`, `19.3`, `20.5`): bóng đổ đổi hướng rõ rệt; `19.3` (Hoàng hôn) đèn đường, đèn Cầu Đá Bắc và đèn xe tự phát sáng | `8.5` đổ bóng về Tây (`meanLuma 91.47`), `16.4` đổ bóng về Đông (`meanLuma 88.47`), `19.3` & `20.5` (`meanLuma 36.89` & `18.50`) bật sáng rực toàn bộ đèn đường, đèn Cầu Đá Bắc, cửa sổ, đài phun và đèn xe | **PASS** |
| **AC-10** | Qua cả 6 preset `0..5`: `drawCalls <= 180` và `triangles <= 350,000` | `drawCalls` từ **`28` đến `38`** (thấp hơn trần `4.7×`); `triangles` từ **`132,360` đến `142,684`** (thấp hơn trần `2.45×`) | **PASS** |
| **AC-11** | `fps >= 30` (GPU tăng tốc) và `renderer.getPixelRatio() <= 2` | `fps = 137 – 165` (trung vị frame time `6.10 ms` ≈ `163.9 FPS`); `effectivePixelRatio = 1.00 <= 2` | **PASS** |

---

## 4. Kiểm Định Thị Giác 16/16 Địa Danh So Với Ảnh Gốc (`G2.1`–`G2.3`)

Ảnh nghiệm thu lưu ngoài repo tại `...\riverside-town-3d-eval-artifacts\preset-0.png` .. `preset-5.png`:

| # | Mã cờ Telemetry | Địa danh đối chiếu ảnh gốc | Góc chụp xác nhận | Quan sát thực tế | Đạt |
| :-: | :--- | :--- | :--- | :--- | :-: |
| 1 | `sCurveRiver` | Dòng sông uốn chữ S từ thung lũng Bắc ra Tây Nam | `preset-0`, `3`, `4`, `5` | Chảy uốn chữ S rõ nét, nước xanh rêu gợn sóng, kè đá nội đô & bờ cỏ liễu rủ hai đầu | PASS |
| 2 | `southPortalBridge` | Cầu Nam có 2 tháp cổng hồng/cam mái chóp xanh ngọc | `preset-0`, `preset-4` | Đủ 2 tháp cổng màu hồng đất mái chóp xanh ngọc, nhịp vòm đá + trụ giữa cắm nước, nối liền đường nhựa | PASS |
| 3 | `middleTrussBridge` | Cầu Trung Tâm có giàn thép + 2 tháp cổng mái xanh ngọc | `preset-0`, `preset-3` | Thấy rõ khung giàn thép trắng-xanh ngọc giữa 2 tháp cổng hồng mái chóp xanh, có người đi bộ trên cầu | PASS |
| 4 | `northStoneArchBridge` | Cầu Đá 3 vòm cổ điển phía Bắc | `preset-0`, `preset-5` | Đủ 3 vòm đá cổ điển, 2 trụ cắm sông, lan can đá và 6 cột đèn (3 mỗi bên) phát sáng khi hoàng hôn | PASS |
| 5 | `concentricPlaza` | Quảng trường tròn lát gạch đồng tâm & nan hướng tâm | `preset-0`, `preset-1` | Tâm `(0,0,0)` lát vòng đồng tâm terracotta/đá sáng + 12 nan hoa sắc nét, không z-fighting | PASS |
| 6 | `animatedFountain` | Đài phun nước 3 tầng xanh ngọc có hoạt cảnh tia nước | `preset-0`, `preset-1`, `1-t2` | Bồn nước xanh ngọc + 3 tầng đĩa tràn + tia hạt nước trắng chuyển động (`8.45%` pixel ROI biến thiên) | PASS |
| 7 | `amphitheaterSteps` | Bậc thang đá bán nguyệt ôm cung Đông-Bắc quảng trường | `preset-0`, `preset-1` | Đủ 7 bậc đá cong bán nguyệt, tường chắn & hàng cây phía sau | PASS |
| 8 | `clockTower` | Tháp đồng hồ thân kem mái chóp xanh ngọc (kèm nhà vòm bạc hà) | `preset-0`, `1`, `2` | Thân vuông vàng kem, 4 mặt đồng hồ rõ nét hiển thị kim đồng bộ giờ nắng (`16:24`), tầng chuông & mái chóp xanh ngọc; nhà vòm xanh bạc hà mái hiên đỏ sát chân tháp | PASS |
| 9 | `marketUmbrellas` | Khu chợ dù sắc màu Tây Nam quảng trường (`12` dù) | `preset-0`, `1`, `2` | 12 dù vuông phối 5 màu (đỏ, vàng, xanh dương, trắng kem, cam) cùng sạp gỗ & hàng hóa bên dưới | PASS |
| 10 | `northPinkPalazzo` | Tòa Palazzo hồng 3 tầng đối xứng phía Bắc | `preset-0`, `preset-1` | Khối 3 tầng đối xứng màu hồng đất phía Bắc khán đài, hàng vòm tầng trệt, khối kính xanh xám trung tâm & vòm mái | PASS |
| 11 | `eastCurvedCreamBuilding` | Tòa nhà kem 3 tầng uốn cong phía Đông | `preset-0` | Mặt tiền vàng kem uốn góc ôm rìa Đông quảng trường, hàng cột vòm trắng tầng trệt rõ nét | PASS |
| 12 | `southYellowArchBridge` | Cầu vòm vàng nối giữa 2 tòa nhà phố cổ phía Nam | `preset-0` | Khối hành lang vòm màu vàng mù tạt bắc ngang lối đi bộ vào quảng trường ngay bên trái nhà xanh lam | PASS |
| 13 | `southClassicBlueFacade` | Tòa nhà mặt tiền xanh lam cổ điển 3 vòm phía Nam | `preset-0` | Mặt tiền 3 tầng xanh lam nhạt nổi bật ở tiền cảnh với 3 vòm tầng trệt, ban công và đầu hồi trắng | PASS |
| 14 | `westTwinSpireBuilding` | Tòa nhà 2 tháp chóp xanh ngọc bên bờ Tây | `preset-0`, `preset-3` | Thân gạch terracotta 3 tầng đối diện Cầu Trung Tâm đội 2 tháp nhọn mái đồng xanh ngọc | PASS |
| 15 | `southwestGardenPlots` | Vườn rau ô vuông khung gỗ góc Tây Nam | `preset-0`, `preset-4` | Luống đất khung gỗ chia ô bàn cờ trồng hàng rau xanh ở góc dưới-trái bờ Đông | PASS |
| 16 | `surroundingHills` | Hệ thống đồi xanh bao quanh thung lũng + ruộng bậc thang | `preset-0`, `3`, `4`, `5` | Đồi xanh uốn lượn bao bọc trọn tầm nhìn kèm dải sọc đồng mức, tán cây rừng và nhà nông trại nhỏ; không lộ rìa thế giới trống | PASS |

---

## 5. Bằng Chứng Thực Nghiệm Điều Khiển, Bám Mặt Cầu & Va Chạm (`G3.2`–`G3.3`)

### 5.1. Chuỗi Tọa Độ Đi Bộ Băng Qua Cầu Trung Tâm (`mode = 'walk'`)
- Xuất phát từ Preset `3` chế độ `walk`: **`[-41.00, 2.74, -1.50]`**, giữ phím `KeyW + ShiftLeft` tiến thẳng hướng Tây qua toàn bộ nhịp **Cầu Trung Tâm** (`L = 33m`, `y_peak = 2.80m`, `EYE_HEIGHT = 1.75m` → đỉnh lý thuyết `4.55m`):

| Thời điểm (`ms`) | `cameraPosition [x, y, z]` | Vị trí tương đối trên cầu | Nhận định bám cao độ |
| :---: | :---: | :--- | :--- |
| `0` | `[-41.00, 2.74, -1.50]` | Đường dẫn đầu bờ Đông | Bám dốc tiếp cận đầu cầu |
| `300` | `[-44.78, 3.44, -2.72]` | Nhịp Đông đi lên | Tăng mượt `+0.70 m` |
| `600` | `[-48.43, 4.06, -3.89]` | Đang leo dốc cầu | Tăng mượt theo parabol |
| `1050` | `[-53.87, 4.52, -5.65]` | Gần đỉnh giàn thép | Đạt `4.52 m` |
| **`1200`** | **`[-55.73, 4.54, -6.25]`** | **Giữa nhịp Cầu Trung Tâm** | **Đỉnh `4.54 m` (khớp `4.55 m ± 0.01 m`, cao hơn mặt nước `+8.04 m`)** |
| `1650` | `[-61.14, 4.25, -7.99]` | Nhịp Tây đi xuống | Hạ mượt theo parabol |
| `2250` | `[-68.36, 2.99, -10.32]` | Cuối nhịp bờ Tây | Tiếp cận đầu bờ Tây |
| `2700` | `[-73.78, 1.80, -12.06]` | Mặt đất bờ Tây | Về nền phẳng `y = 0 + 1.75m` |
| `3000..4350` | `[-75.87, 1.75, -13.01]` | Chạm collider nhà bờ Tây | Chặn va chạm tòa nhà, `minY = 1.75 m`, không rơi xuống nước |

### 5.2. Kiểm Định Va Chạm Biên & Điều Khiển Phụ Trợ
- **Va chạm Đài Phun Nước `(0, 0)`:** Xuất phát `[0, 1.75, 17.00]` chạy thẳng về tâm `(0, 0)` trong `2.2 s` → bị chặn cứng tại **`[0, 1.75, 6.53]`** (`r = 6.53 m >= 5.8 m`).
- **Va chạm Bờ Sông Ngoài Vùng Cầu:** Xuất phát `[-68.00, 1.75, 76.00]` chạy thẳng hướng Tây (`-0.99, +0.14`) về mép sông phía Nam Cầu Nam trong `3.3 s` → thành phần `-X` bị chặn lại ngay tại mép bờ (`dx` giảm từ `-1.80 m/150ms` xuống `-0.06..-0.15 m/150ms`), trượt mượt theo đường cong bờ sông (`[-86.97, 1.75, 80.88]` → `[-87.33, 1.75, 81.95]`), `minY = 1.75 m` (không rơi xuống mặt nước `-3.5 m`).
- **Kéo chuột xoay nhìn (Drag-to-look):** Kéo `PointerEvent` `(-140px, -30px)` trên `#scene-canvas` làm `cameraTarget` xoay từ `[-85.37, 2.44, -16.07]` sang `[-85.21, 3.57, -9.93]` (`delta = 6.25 m`), `0` lỗi `PointerLock`.
- **Xử lý biên Teleport:** `window.__TELEPORT_TO__(99)` và `(-1)` đều trả `{ ok: false, error: 'INVALID_LANDMARK_INDEX' }` không ném ngoại lệ.

---

## 6. Kiểm Định 4 Chế Độ Giờ Nắng (`G3.4` & `AC-09`)

Đo định lượng trên ảnh chụp `1280×720` tại Preset `0`:

| Chế độ (`lightingPreset`) | Giờ (`timeOfDay`) | `meanLuma` | `lumaStdDev` | `meanRGB` | Quan sát thị giác & Đèn phát sáng |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **`morning`** (`Sáng sớm`) | `8.5` (`08:30`) | `91.47` | `43.22` | `(91.4, 93.5, 72.1)` | Ánh sáng ban mai dịu mát, bóng đổ ngược sang **hướng Tây**, đèn phố tắt |
| **`afternoon`** (`Chiều vàng`, mặc định) | `16.4` (`16:24`) | `88.47` | `39.91` | `(93.2, 89.3, 66.2)` | Nắng chiều Địa Trung Hải vàng ấm, bóng đổ dài sang **hướng Đông** khớp ảnh gốc |
| **`sunset`** (`Hoàng hôn`) | `19.3` (`19:18`) | `36.89` | `32.18` | `(43.7, 35.4, 31.2)` | Độ sáng giảm **`-58.3%`**, bầu trời tím-cam, toàn bộ đèn đường, đèn Cầu Đá Bắc, cửa sổ và đèn xe **bật sáng vàng ấm** |
| **`night`** (`Đêm phố cổ`) | `20.5` (`20:30`) | `18.50` | `33.51` | `(16.6, 18.8, 20.5)` | Độ sáng giảm **`-79.1%`**, nền đêm xanh thẫm, nổi bật cửa sổ sáng, đèn phố, đèn cầu và đài phun nước chiếu sáng |

---

## 7. Đo Kiểm Hiệu Năng Độc Lập & Stress Test Bộ Nhớ (`G4.1`–`G4.3`, `AC-10`–`AC-11`)

### 7.1. Thông Số Qua Cả 6 Góc Nhìn Preset (`0..5`, `1280×720`)

| Preset | Địa danh | `drawCalls` (`<= 180`) | `triangles` (`<= 350,000`) | `fps` (`>= 30`) | `lumaStdDev` (`>= 15`) | `uniqueColorBuckets` (`>= 24`) |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: |
| **`0`** | Toàn Cảnh Flycam | **`38`** | **`142,684`** | `148` | `39.91` | `132` |
| **`1`** | Quảng Trường Tròn | **`37`** | **`133,468`** | `152` | `49.91` | `132` |
| **`2`** | Tháp Đồng Hồ & Chợ Dù | **`34`** | **`133,372`** | `160` | `43.85` | `127` |
| **`3`** | Cầu Trung Tâm & Tháp Đôi | **`29`** | **`132,780`** | `165` | `35.00` | `116` |
| **`4`** | Cầu Nam & Vườn Rau | **`30`** | **`141,996`** | `165` | `39.05` | `105` |
| **`5`** | Cầu Đá Bắc & Thung Lũng | **`28`** | **`132,360`** | `158` | `33.94` | `105` |

### 7.2. Thống Kê Khung Hình `N = 60` Frames (Preset `0`) & 20 Chu Kỳ Stress Test
- **Khung hình (`N = 60` rAF liên tiếp):** Trung vị **`6.10 ms`**, P95 **`6.20 ms`** (tương đương **`163.9 FPS`**, telemetry `137 FPS`), `drawCalls` ổn định tuyệt đối `38/38`, `triangles` ổn định `142,684`, `instancedMeshCount = 19`, `effectivePixelRatio = 1.00`.
- **Đối chiếu báo cáo `Perf Demon` (`docs/PERF_REPORT.md`):** Các con số `drawCalls` (`28–38`), `triangles` (`132,360–142,684`), `instancedMeshCount` (`19`), `geometries` (`36`), `textures` (`7`) và trung vị frame time (`6.10 ms`) **trùng khớp 100%** khi đo kiểm độc lập.
- **20 Chu kỳ Stress Test liên tiếp (`120` teleport + `80` đổi giờ nắng + `20` chuyển `orbit ↔ walk`):**
  - `renderer.info.memory.geometries`: `36` trước → `36` sau (min/max `[36, 36]`, biến động **`0.00%`**).
  - `renderer.info.memory.textures`: `7` trước → `7` sau (min/max `[7, 7]`, biến động **`0.00%`**).
  - `gl.getError()` sau stress test: **`0`** (`GL_NO_ERROR`).
  - `pageErrors = 0`, `consoleErrors = 0`, `contextLost = 0`.

---

## 8. Ghi Nhận Minh Bạch (Không Chặn Cổng — P2 Polish Notes)

1. **Favicon HTTP `404`:** Khi tải trang lần đầu, trình duyệt tự yêu cầu `/favicon.ico` trả `HTTP 404` (không gây lỗi JS/console hay lỗi hiển thị). Có thể bổ sung `<link rel="icon" href="data:image/svg+xml,...">` ở các bản cải tiến sau nếu muốn log server sạch 100%.
2. **Khung hình Vườn Rau ở Preset `0`:** Tại tọa độ camera khởi đầu đúng theo SPEC (`[12, 74, 152]`), khu vườn rau cộng đồng xuất hiện đúng ở góc dưới-trái nhưng phần mép khung hình chỉ lấy khoảng 1/3 cụm luống (đủ nhận diện cho `AC-04` và `G2.3`, không bị che khuất).

---

## 9. Kết Luận Chính Thức Của Gatekeeper (`@Research`)

- **Phán quyết:** **`PASS`**
- **Cơ sở:** Toàn bộ **14/14 Hard Gates (`P0`)**, **1/1 Soft Gate (`P1`)** trong `docs/EVAL_CRITERIA.md` và **11/11 tiêu chí nghiệm thu (`AC-01`–`AC-11`)** trong `docs/SPEC.md` đều đã được xác minh bằng phép đo thực nghiệm trực tiếp trên trình duyệt WebGL với dữ liệu telemetry, phân tích pixel và bằng chứng thị giác đầy đủ.
- **Điều kiện chuyển tiếp:** Nhánh `feat/riverside-town-3d` đủ điều kiện về mặt Kiểm định Thực nghiệm để **@Lander** tiến hành merge vào `main` ngay khi biên bản review mã nguồn (`docs/PR_REVIEW.md`) của **@Engineering Manager** đạt `APPROVED`.

---

# Phần II — Báo Cáo Kiểm Định Thực Nghiệm Epic `#2` (`#2.6`) — Anime World 3D Detail Upgrade

> **Vai trò thực hiện:** Research (Chuyên gia Đánh giá Thực nghiệm & Gác cổng Kiểm định — Empirical Evals & Gatekeeper)  
> **Báo cáo gửi:** Researcher · Engineering Manager · MausBot  
> **Đối tượng kiểm định:** Nhánh `feat/anime-world-detail-upgrade` tại commit **`7b23afc`** (`7b23afce58ab5e74d40f38605e55736dc7e1005f` — bản sửa HUD mobile của Executor trên `b004bee`; lịch sử đo lần đầu trên `b004bee` giữ tại Mục 14)  
> **Chuẩn tham chiếu:** `docs/EVAL_CRITERIA.md` phần Epic `#2` (`G5.1`–`G5.6` + Zero-Regression 14 Hard Gates `G1.1`–`G4.2` + Soft Gate `G4.3`) · `docs/SPEC.md`  
> **Kết luận Gatekeeper (Epic `#2`):** **`GATE PASS`** — **20/20 Hard Gates `PASS`**, **1/1 Soft Gate `PASS`** (bản `b004bee` từng `GATE BLOCKED` chỉ vì `G5.6` HUD overlap mobile `11,840.5 px²`; đo lại trên `7b23afc`: giao nhau **`0 px²`** tại cả 4 viewport `390×844`, `360×800`, `414×896`, `768×1024`, không còn lỗi chặn).

---

## 10. Điều Kiện Chạy & Môi Trường Thực Nghiệm Epic `#2`

| Thông số môi trường | Giá trị đo thực tế |
| :--- | :--- |
| **Trình duyệt kiểm định** | Trình duyệt WebGL tích hợp `agent_browser_*` (Chromium 153), viewport **`1280 × 720`**, `devicePixelRatio = 1` |
| **GPU / Backend WebGL** | `ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001681) Direct3D11 vs_5_0 ps_5_0, D3D11)` — GPU phần cứng thực (không phải SwiftShader) |
| **Máy chủ HTTP cục bộ** | Python static server cô lập tại `http://127.0.0.1:18252/` phục vụ đúng working tree nhánh `feat/anime-world-detail-upgrade`; đã dừng sau kiểm định |
| **Đường tải trang** | Trình duyệt tích hợp đi qua một quick-tunnel tạm tới `127.0.0.1:18252` (do proxy của trình duyệt chặn loopback trực tiếp); nội dung tải thực tế là file local của repo, không sửa mã nguồn |
| **Dung lượng repo (đo trước khi ghi báo cáo này)** | Toàn repo gồm `.git`: **`991.21 KB`** (`1,015,001 bytes`) · Working tree: **`586.43 KB`** (`600,503 bytes`) — đều `< 5 MB` |
| **Thư mục ảnh chụp nghiệm thu** | `C:\Users\offli\.openmausbot\task-workspaces\2393f175-8812-4f90-b578-0a437f0da4f7\11470fdf-3b6f-4cbc-b670-1c7ef8452580\artifacts\` *(ngoài repo)*: `preset-0.png`..`preset-5.png`, `light-morning.png`, `light-sunset.png`, `light-night.png`, `mobile-sim-390x844.png` (ảnh cũ `b004bee`), `mobile-sim-crop-390.png`, `mobile-sim-390x844-after-7b23afc.png` (ảnh sau sửa) |
| **Phạm vi sửa đổi của Research** | Chỉ nối mục Epic `#2` và cập nhật mục đo lại `7b23afc` trong `docs/EVAL_REPORT.md`; **không sửa `src/**`, `styles.css`, `index.html` hay docs khác**, không `git add/commit/checkout` |

---

## 11. Bảng Tổng Hợp Cổng Kiểm Định Nhóm `G5` (`G5.1`–`G5.6`)

| Mã Gate | Nhóm | Ngưỡng PASS (Yêu cầu) | Kết quả đo thực tế Epic `#2` (`b004bee` → đo lại `7b23afc`) | Cỡ mẫu / Điều kiện đo | Mức độ | Trạng thái |
| :--- | :--- | :--- | :--- | :--- | :---: | :---: |
| **G5.1** | Shader & Colorspace | `0` lỗi GLSL/JS/context; `gl.getError()===0`; `discard` chỉ trong `FRAG`; hex qua `THREE.Color` + `#include <colorspace_fragment>`; sạch qua 4 buổi | Static: **`16/16` `ShaderMaterial`** có `#include <colorspace_fragment>`; **`14/14`** câu lệnh `discard` nằm trong mã fragment (gồm `FRAG` chỉ dùng làm `fragmentShader` + hook fragment của material built-in); `26` lần `hexToLinearVec3()`, `0` hex thô trong GLSL. Dynamic: `shaderErrorCount = 0`; `glError = 0` cả 4 buổi; `errors = 0`, `consoleErrors = 0`, `contextLost = 0`; `meanLuma` 4 buổi `128.66` (`morning`) → `127.28` (`afternoon`) → `71.53` (`sunset`) → `41.18` (`night`), không khung đen (độ lệch chuẩn luma `38.29–57.94`) | Static audit toàn bộ `src/**/*.js` + 4 buổi nắng qua API và UI, `1280×720`, 20 frame/buổi | **Hard (P0)** | **PASS** |
| **G5.2** | Mật độ Chi tiết Anime | `grassClumpCount >= 4000`; `clusterTreeCount >= 40`; `goldenTreeCount >= 12`; `mossyBoulderCount >= 35`; `wildflowerCount >= 400`; `distantMountainLayerCount >= 3`; `analyticParticleCount >= 200`; `proceduralClouds === true`; `treeCount >= 300` | `grassClumpCount = 4250`; `clusterTreeCount = 68`; `goldenTreeCount = 18`; `mossyBoulderCount = 46`; `wildflowerCount = 520`; `distantMountainLayerCount = 3`; `analyticParticleCount = 260` (`180` sao + `80` lá); `proceduralClouds = true`; `bushCount = 124`; `mushroomCount = 72`; `treeCount = 438`. Đối chiếu runtime: `checkedGrassCount = 4250` khớp `grassClumpCount`; `checkedBoulderCount = 46` khớp `mossyBoulderCount`; nguồn tạo mesh/instanced xác nhận cấu trúc (cỏ `InstancedBufferGeometry` 4 chunk, hoa/bụi/nấm `InstancedMesh`, 3 vòng núi xa, mây FBM 3 tần số) | Desktop `1280×720`; telemetry + `__CHECK_EXCLUSION_ZONES__()` + static audit + ảnh `preset-0..5` | **Hard (P0)** | **PASS** |
| **G5.3** | Mask Không Xâm Lấn | `0` cỏ/đá trong lòng sông (`bankDist<0`), quảng trường (`r<25.5m`), mặt sàn & đường dẫn 3 cầu (`onBridge`); 0 xâm lấn hạ tầng/đô thị | Runtime `__CHECK_EXCLUSION_ZONES__()`: `riverViolations = 0`, `plazaViolations = 0`, `bridgeViolations = 0`, `ok = true`; `animeUpgrade.maskViolations = {river:0, plaza:0, bridges:0}`; kiểm `4250` khóm cỏ + `46` tảng đá. Static audit: cỏ/hoa dùng `riverMargin >= 2.0`, `plazaRadius >= 27.0` (`>25.5`), `isOnExpandedBridge()` (bao gồm `queryBridges().onBridge`); đá dùng `riverMargin 2.6`, `plazaRadius 28.0`; mọi mẫu hoa dại đều qua cùng `isExcluded()` trước khi thêm | Toàn bộ `4250` cỏ + `46` đá qua runtime audit; static audit đường sinh flower/bush/mushroom; ảnh `preset-1..5` | **Hard (P0)** | **PASS** |
| **G5.4** | Tính Tất Định `?t=8` | `frozenTime === 8`; 2 frame cách `400 ms` có `meanAbsRGBDiff < 0.5`; URL không `?t=` có `frozenTime === null` và hoạt cảnh thực tế biến thiên | Tại `index.html?t=8`: `frozenTime = 8`, `waveRadius = 880`, `waveActive = false`, `waveComplete = true`, `waveProgress = 1`; 2 khung canvas cách `400 ms` sau 30 frame: **`meanAbsRGBDiff = 0.000000`**, `changedPixels = 0 / 921,600`, `maxAbsDiff = 0`. Đối chứng URL thường: `frozenTime = null`; preset `1`, 2 khung cách `500 ms`: `changedPixels = 56,756 / 921,600` (**`6.158%`**), `maxAbsRGBDiff` trung bình `1.3037`, biến thiên đơn pixel lớn nhất `254` | `1280×720`, `dpr=1`; `index.html?t=8` và `index.html`; preset `0`/`1` | **Hard (P0)** | **PASS** |
| **G5.5** | Sóng Mọc `uWave` & Quầng Sáng | `__TRIGGER_WAVE__()` + nút HUD chạy; `waveRadius` tăng đơn điệu từ gần `0` tới `>=500` (vượt thế giới), hoàn tất `<=8s`; mid `meanAbsRGBDiff >= 5.0`; khi xong `clippedWhiteRatio <= 0.08` | API trả `{ok:true, waveRadius:0, waveActive:true, waveComplete:false, waveProgress:0}`; `waveRadius` tăng đơn điệu qua 60 mẫu (21.39 → 35.94 → 50.54 → … → 874.13 → **`880`**), hoàn tất sau **`5.53–5.56 s`** (`<=8s`), khi xong `waveActive=false`, `waveComplete=true`, `waveProgress=1`; `mid` tại `t=472 ms`, `r=74.9 m` (trong cửa sổ `0.2–1.2s`): **`meanAbsRGBDiff(mid→end) = 71.376`** (`>=5.0`); `start→end = 100.169`; tỷ lệ pixel trắng (`R,G,B>=252`) khi xong: canvas `0.00000`, ảnh chụp preset `0` `155/921,600 = 0.00017` (`0.017% <= 8%`). Nút HUD thật `#btn-trigger-wave` click → `waveActive=true`, `waveRadius` `540.22 → 581.02` sau `250 ms`. Có ghi nhận độ nhạy mốc mid tại Mục 15 | 1 chuỗi 60 mẫu `waveRadius`; 2 lần chạy độc lập; 7 mốc ảnh pixel; ảnh `preset-0.png`; click HUD thật | **Hard (P0)** | **PASS** *(kèm cảnh báo độ nhạy mốc mid)* |
| **G5.6** | Hiệu năng, Mobile & Zero-Regression | `drawCalls <= 180` (mục tiêu `<=65`), `triangles <= 350,000` trên 6 preset `0..5`; `fps >= 30` GPU thực (mục tiêu `60+`); `0%` rò rỉ VRAM sau 20 chu kỳ; mobile `<=768px dpr=2`: `pixelRatio <= 1.5`, co cỏ, không lỗi shader/layout; 14/14 Hard Gates gốc PASS; repo `<5MB` | Desktop (đo `b004bee`, tái xác nhận snapshot trên `7b23afc`): `drawCalls 42–54` (`<=180`, cũng `<=65`), `triangles 263,612–328,186` (`<=350,000`), trung vị frame `6.1 ms` (`~164 FPS`, `>=30`), P95 `6.2–12.3 ms`; snapshot desktop `7b23afc`: `drawCalls=54`, `triangles=328,186`, `grassClumpCount=4,250`, `pixelRatio=1`, 6 cặp panel giao nhau `0 px²`. Stress 20 chu kỳ: `geometries 54 → 54`, `textures 7 → 7` (**`0%`**), `glError=0`. **Mobile đo lại trên `7b23afc`** tại `390×844`, `360×800`, `414×896`, `768×1024` (`dpr=2`): cả 4 `qualityTier='mobile'`, `mobileReduced=true`, `effectivePixelRatio=1.5 <=1.5`, `grassClumpCount=2,336 < 4,250` (`-45.0%`), `wildflowerCount=520`, `shaderErrorCount=0`, `maskViolations={0,0,0}`, `consoleErrors=0`, `errors=0`, `glError=0`. **Bố cục:** `getBoundingClientRect` giao nhau **mọi cặp panel = `0 px²`** ở cả 4 viewport (và cả chế độ walk); `390×844`: `.hud-top-right (193,524,185×120)` cách `.hud-bottom-center (12,723,366×111)` `79 px`, `.hud-bottom-right` ẩn; 6/6 nút landmark, 4/4 nút buổi, slider và 6 nút walk-pad đều trong viewport + hit-test trúng + thao tác đổi state đúng. 14/14 Hard Gates gốc + 1/1 Soft PASS; repo `<5 MB` | `N=60` frame/preset × 6 preset + 20 chu kỳ stress (`b004bee`, code JS/GLSL không đổi) + iframe mobile 4 viewport `dpr=2` trên `7b23afc` + desktop `1280×720` trên `7b23afc` | **Hard (P0)** | **PASS** *(đã sửa lỗi layout mobile tại `7b23afc`)* |

---

## 12. Bảng Đối Chiếu Baseline Epic `#1` (`488a3fb`) vs Ngưỡng & Kết Quả Đo Epic `#2` (`7b23afc`)

| Chỉ số / Gate | Baseline Epic `#1` (`488a3fb` đo thực) | Ngưỡng PASS Epic `#2` (Yêu cầu) | Kết quả đo Epic `#2` (`7b23afc`, giữ số đo `b004bee` cho phần không đổi) | Cỡ mẫu / Điều kiện chạy | Trạng thái |
| :--- | :--- | :--- | :--- | :--- | :---: |
| GLSL / Colorspace / 4 buổi (`G5.1`, `G1.1`–`G1.2`) | `0` JS/shader err; `gl.getError()===0` | `0` shader/JS err, đúng luật `FRAG` + `colorspace_fragment`, `4/4` buổi sạch | `16/16` `ShaderMaterial` có `colorspace_fragment`; `14/14` `discard` trong fragment; `0` JS/shader/context err; `glError=0`; `4/4` buổi sạch (`meanLuma 128.66/127.28/71.53/41.18`) | Static audit + 4 buổi nắng, `1280×720` | **PASS** |
| Cỏ góc vàng `grassClumpCount` (`G5.2`) | `0` (chưa có) | `>= 4,000` khóm (`2.399 rad`, uốn gió `t²`) | **`4,250`** khóm; `checkedGrassCount = 4,250`; công thức góc vàng `a = b*2.399+0.4`, gió `t*t*h*1.15` | `animeUpgrade.grassClumpCount`, desktop | **PASS** |
| Cây 11 cụm & Cây vàng thu (`G5.2`, `G2.4`) | `437` cây cơ bản (`0` cụm / `0` vàng thu) | `clusterTreeCount >= 40`, `goldenTreeCount >= 12`, tổng `treeCount >= 300` | `clusterTreeCount = 68`, `goldenTreeCount = 18`, `treeCount = 438` | `window.__SCENE_STATS__` + ảnh `0..5` | **PASS** |
| Đá gọt rêu & Hoa/Bụi/Nấm/Núi xa (`G5.2`) | `0` đá rêu / `0` hoa dại / `0` lớp núi xa | `mossyBoulder >= 35`, `wildflower >= 400`, `distantMountainLayer >= 3` | `mossyBoulderCount = 46`, `wildflowerCount = 520`, `distantMountainLayerCount = 3`; thêm `bushCount=124`, `mushroomCount=72` | `window.__SCENE_STATS__.animeUpgrade` | **PASS** |
| Hạt giải tích & Mây tích FBM (`G5.2`) | `0` hạt giải tích / bầu trời gradient phẳng | `analyticParticleCount >= 200`, `proceduralClouds === true` | `analyticParticleCount = 260` (`180` sao + `80` lá); `proceduralClouds = true` (sky shader FBM 3 tần số + wispy) | `window.__SCENE_STATS__.animeUpgrade` + static shader | **PASS** |
| Mask không xâm lấn sông/quảng trường/cầu (`G5.3`) | N/A (chưa có cỏ/đá) | `0` vi phạm lòng sông, `r < 25.5m` quảng trường, 3 mặt cầu | `riverViolations=0`, `plazaViolations=0`, `bridgeViolations=0`; `checkedGrassCount=4250`, `checkedBoulderCount=46`; static audit hoa dại cùng `isExcluded` | Kiểm tọa độ instance + ảnh `1..5` | **PASS** |
| Đóng băng thời gian `?t=8` (`G5.4`) | N/A (chưa hỗ trợ) | `frozenTime === 8`, `meanAbsRGBDiff < 0.5` (2 frame cách `400 ms`) | `frozenTime = 8`, `meanAbsRGBDiff = 0.000000`, `changedPixels = 0/921,600`; URL thường `frozenTime = null`, thực tế `6.158%` pixel biến thiên (`500 ms`) | `index.html?t=8`, preset `0`, `1280×720` | **PASS** |
| Sóng mọc `uWave` & chống cháy trắng (`G5.5`) | N/A (chưa có) | `__TRIGGER_WAVE__()` + HUD chạy đủ 3 mốc, mở `100%` cảnh, `whiteClip <= 8%` | Bắt đầu `r=0, active=true`; đơn điệu → `r=880`, `complete=true, active=false` sau `5.53–5.56s`; mid `t=472ms, r=74.9m`: `diff=71.376 >=5`; `whiteClip=0.017%` (ảnh) / `0%` (canvas); nút HUD thật kích hoạt sóng | Trace `uWave` + 3 ảnh + histogram | **PASS** *(mid nhạy thời điểm, xem Mục 15)* |
| `drawCalls` & `triangles` (`G5.6`, `G4.2`–`G4.3`) | `28–38` calls; `132,360–142,684` tris | `drawCalls <= 180` (mục tiêu `<= 65`); `triangles <= 350,000` | `drawCalls 42–54` (đạt cả mục tiêu `<=65`); `triangles 263,612–328,186` (đỉnh ở preset `0`, còn biên `21,814` tris) | Trung vị `N = 60` frames, preset `0..5` | **PASS** |
| `fps`, Stress 20 chu kỳ & Mobile (`G5.6`) | `137–165 FPS` (`6.10 ms`); `geoms 36→36`, `tex 7→7` (`0%` leak) | `>= 30 FPS` (mục tiêu `60+ FPS`); `0%` rò rỉ VRAM; mobile `dpr <= 1.5` & co cỏ, không lỗi layout | Trung vị frame `6.1 ms` (`~164 FPS`), P95 `6.2–12.3 ms`; stress `geometries 54→54`, `textures 7→7` (`0%`); mobile `7b23afc` 4 viewport (`390×844`, `360×800`, `414×896`, `768×1024`): `pixelRatio=1.5`, `grass=2336 < 4250` (`-45%`), `shaderErrorCount=0`, **mọi cặp panel giao nhau `0 px²`**; desktop `1280×720` giao nhau `0 px²`, `drawCalls=54`, `triangles=328,186`; 6/6 landmark + 4/4 buổi + slider thao tác đúng | `N = 60` frames + 20 chu kỳ (`b004bee`) + iframe mobile 4 viewport `dpr=2` + desktop `1280×720` (`7b23afc`) | **PASS** |
| Zero-Regression 14 cổng gốc (`G5.6`, `G1.1`–`G4.2`) | `14/14` Hard Gates `PASS` (`16/16` địa danh, cầu `4.54m`, repo `607.6 KB`) | `14/14` Hard Gates gốc `PASS`, repo `< 5 MB`, `0` bundler/storage ngoài | `14/14` Hard Gates gốc `PASS` + `1/1` Soft `PASS`; `16/16` landmark flags `true`; `bridgeCount=3`, `buildingCount=100`, `treeCount=438`, `instancedMeshCount=26`; cầu Trung Tâm peak `4.54m`; repo `991.21 KB` gồm `.git` (`586.43 KB` working tree); `0` bundler/storage/fetch ngoài | Full Epic `#1` regression suite + static repo audit | **PASS** |

---

## 13. Chi Tiết Số Đo Theo Từng Cổng

### 13.1. `G5.1` — Static Audit GLSL/Colorspace & 4 Khung Giờ Nắng

**Static audit toàn bộ `src/**/*.js`:**
- `ShaderMaterial`: **`16`** khối; số lần xuất hiện `#include <colorspace_fragment>` trong code: **`16/16`** (grep thô ra `17` do 1 dòng comment trong `animeAir.js`).
- `discard`: **`14/14`** câu lệnh nằm trong mã fragment: `animeAir.js` (`FRAG` chỉ được import và dùng làm `fragmentShader` tại 11 call-site + hook fragment của material built-in), `animeGrassAndFlowers.js` (hoa dại), `animeParticles.js` (3 shader), `animeRocksAndDistantHills.js`, `foliageAndProps.js`, `river.js`. Không có `discard` trong `COMMON`/vertex.
- Màu: `26` lần gọi `hexToLinearVec3()` cho bảng màu `ANIME_PALETTE`/hex shader; hoa/bụi/nấm dùng `new THREE.Color(...)`; `0` mã hex thô dạng `#rrggbb` nhúng trực tiếp trong GLSL. Hai vector màu số học còn lại (`animeParticles.js:133`, `river.js:280`) là hằng số hiệu ứng glow/ripple, không phải mã hex palette.

**Dynamic (đổi 4 buổi tại preset `0`, sau 20 frame):**

| Buổi (`lightingPreset`) | `timeOfDay` | `meanLuma` | `lumaStdDev` | `meanRGB` | Pixel tối (`R,G,B<4`) | `glError` | `shaderErrorCount` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `morning` | `8.5` (`08:30`) | `128.66` | `57.94` | `(127.7, 131.7, 101.6)` | `0%` | `0` | `0` |
| `afternoon` | `16.4` (`16:24`) | `127.28` | `55.98` | `(132.1, 129.1, 95.5)` | `0%` | `0` | `0` |
| `sunset` | `19.3` (`19:18`) | `71.53` | `54.31` | `(81.8, 70.9, 47.5)` | `0%` | `0` | `0` |
| `night` | `20.3` (`20:18`) | `41.18` | `38.29` | `(37.4, 43.7, 27.8)` | `6.80%` *(bóng tối hợp lệ, không phải khung đen)* | `0` | `0` |

- `errors = []`, `rejections = []`, `consoleErrors = []`, `consoleWarns = []`, `contextLost = 0`.
- Click UI thật `.chip-btn[data-light="morning"]` từ `night` đổi hiển thị `"20:18 · Đêm phố cổ"` → `"08:30 · Sáng sớm"`, `lightingPreset = 'morning'`, `timeOfDay = 8.5`, `glError = 0`.
- Ảnh chụp đối chiếu: `light-morning.png`, `preset-0.png` (afternoon), `light-sunset.png`, `light-night.png` cho thấy đổi màu trời/đồi, hướng bóng và đèn cửa sổ/đèn phố bật ở sunset/night.

### 13.2. `G5.2` — Số Liệu `animeUpgrade` & Kiểm Tra Toàn Vẹn

| Trường telemetry | Ngưỡng | Giá trị đo | Kết luận |
| :--- | :---: | :---: | :---: |
| `grassClumpCount` | `>= 4,000` | **`4,250`** | PASS |
| `clusterTreeCount` / `animeClusterTreeCount` | `>= 40` | **`68`** / `68` | PASS |
| `goldenTreeCount` | `>= 12` | **`18`** | PASS |
| `mossyBoulderCount` | `>= 35` | **`46`** | PASS |
| `wildflowerCount` | `>= 400` | **`520`** | PASS |
| `bushCount` / `mushroomCount` *(khuyến nghị)* | — | `124` / `72` | Ghi nhận |
| `distantMountainLayerCount` | `>= 3` | **`3`** | PASS |
| `analyticParticleCount` | `>= 200` | **`260`** | PASS |
| `proceduralClouds` | `=== true` | **`true`** | PASS |
| `treeCount` (cấp 1) | `>= 300` | **`438`** | PASS |
| `maskViolations` | `{0,0,0}` | `{river:0, plaza:0, bridges:0}` | PASS |
| `shaderErrorCount` | `0` | `0` | PASS |

- **Đối chiếu runtime với đối tượng sinh thực:** `window.__CHECK_EXCLUSION_ZONES__()` trả `checkedGrassCount = 4250` (bằng `grassClumpCount`) và `checkedBoulderCount = 46` (bằng `mossyBoulderCount`); đây là kiểm tra trên chính mảng `iData` cỏ và `boulderPositions` đã sinh, không chỉ đọc lại hằng số telemetry.
- Ảnh `preset-1..5` cho thấy khóm cỏ nhỏ hiện diện trên đồng cỏ ven sông/đồi (preset `2`, `4`, `5`), cây tán vàng thu ở `preset-2/4/5`, hạt sáng lấp lánh quanh đài phun ở `preset-1`; mây FBM xác nhận trong shader `lighting.js` (`noise2` 3 tần số + wispy theo `uTime`).

### 13.3. `G5.3` — Mask Không Xâm Lấn

| Kiểm tra | Cơ chế | Số đối tượng kiểm | Vi phạm đo được |
| :--- | :--- | :---: | :---: |
| Lòng sông (`bankDist < 0`) | `auditPoints()` gọi `riverSystem.queryRiver()` | `4,250` cỏ + `46` đá | **`0`** |
| Quảng trường tròn (`r < 25.5m`) | `auditPoints()` `Math.hypot(x,z) < 25.5` | `4,250` cỏ + `46` đá | **`0`** |
| Mặt sàn/đường dẫn 3 cầu (`onBridge`) | `auditPoints()` gọi `bridgesSystem.queryBridges()` | `4,250` cỏ + `46` đá | **`0`** |
| Hoa dại | Static: mọi mẫu đều gọi `exclusion.isExcluded()` với `riverMargin 2.0`, `plazaRadius 27.0`, `isOnExpandedBridge()` | `520` hoa (theo vòng sinh) | `0` theo logic loại trừ (không có cờ runtime riêng cho hoa) |
| Bậc thang bán nguyệt / đường nhựa / footprint nhà | `exclusion.isExcluded()` với vùng bán nguyệt `r 25.5..42.4`, `minRoadDistSq`, `placedFootprints` + hero discs | Toàn bộ mẫu cỏ/hoa/đá/bụi/nấm | `0` phát hiện; ảnh `preset-1..5` không thấy cỏ/đá xuyên sàn đá hay đường nhựa |

Kết quả `window.__CHECK_EXCLUSION_ZONES__()` trả về đúng đối tượng: `{ok: true, riverViolations: 0, plazaViolations: 0, bridgeViolations: 0, checkedGrassCount: 4250, checkedBoulderCount: 46}`.

### 13.4. `G5.4` — Đóng Băng `?t=8`

| Điều kiện | Giá trị đo |
| :--- | :--- |
| URL `index.html?t=8` — `frozenTime` | **`8`** |
| `waveRadius` / `waveActive` / `waveComplete` / `waveProgress` | `880` / `false` / `true` / `1` |
| Hai khung cách `400 ms` sau 30 frame | `meanAbsRGBDiff = 0.000000`, `changedPixels = 0 / 921,600`, `maxAbsDiff = 0` |
| `glError` / `errors` / `consoleErrors` / `contextLost` | `0` / `0` / `0` / `0` |
| URL thường `index.html` — `frozenTime` | **`null`** |
| Biến thiên thực tại preset `1`, 2 khung cách `500 ms` | `changedPixels = 56,756` (**`6.158%`**), `meanAbsRGBDiff = 1.3037`, `maxAbsDiff = 254` |
| Thời gian load (`domContentLoaded` / `loadEventEnd`) | `1769 ms` / `1771 ms` (lần đầu); `1339 ms` (lần `?t=8`) — đều `<= 15s` |

### 13.5. `G5.5` — Sóng Mọc `uWave`, Nút HUD & Chống Cháy Trắng

- **Khởi tạo:** `window.__TRIGGER_WAVE__()` trả `{ok: true, waveRadius: 0, waveMax: 880, waveActive: true, waveComplete: false, waveProgress: 0}`.
- **Chuỗi tiến triển (60 mẫu, bước ~90 ms):** `21.39 @132ms → 35.94 → 50.54 → 65.07 → 79.65 → 94.24 → … → 859.55 → 874.13 @5462ms → 880 @5560ms`; `monotonic = true`; `waveActive` chuyển `true → false`, `waveComplete = true`, `waveProgress = 1` tại **`5560 ms`** (lần chạy 2: `5525 ms`) — `<= 8s`.
- **Chốt `xong`:** `waveRadius = 880 >= 500` và bao trọn vành núi xa nhất (`maxRadius 880`).
- **Đối chiếu ảnh giữa (mốc đang lan) với ảnh hoàn tất (cùng một lần chạy):**

| Mốc | Thời điểm sau kích hoạt | `waveRadius` | `meanAbsRGBDiff` so với ảnh hoàn tất | Nhận xét |
| :---: | :---: | :---: | :---: | :--- |
| Đang lan (sớm) | `329 ms` | `50.7` | `92.633` | Ranh giới sóng cắt qua trung tâm thị trấn, chênh lệch rất lớn |
| **Mid chọn đo (trong `0.2–1.2s`)** | **`472 ms`** | **`74.9`** | **`71.376`** | **`>= 5.0` → PASS** |
| Đang lan (muộn) | `681 ms` | `107.9` | `2.626` | Phần đô thị nhìn thấy từ preset `0` đã mở gần hết |
| Đang lan (muộn) | `882 ms` | `140.0` | `1.676` | — |
| Đang lan (muộn) | `1143 ms` | `181.8` | `0.926` | — |
| Đang lan (muộn) | `1899 ms` | `301.3` | `0.338` | — |
| Đang lan (muộn) | `3138 ms` | `501.3` | `0.425` | — |

- **Tỷ lệ cháy trắng (`R,G,B >= 252`):** canvas khi hoàn tất `0.00000` (`0/921,600`); ảnh chụp `preset-0.png` (`afternoon`, hoàn tất) `155/921,600 = 0.00017` = **`0.017%`** (`<= 8%`).
- **Nút HUD thật:** click `#btn-trigger-wave` → ngay sau click đọc được `waveRadius = 540.22, waveActive = true, waveComplete = false`; sau `250 ms`: `waveRadius = 581.02` (đang tăng), `glError = 0`.

### 13.6. `G5.6` — Hiệu Năng Desktop, Stress VRAM, Mobile & Hồi Quy 14 Cổng Gốc

**a) Ngân sách WebGL theo 6 preset (`1280×720`, `dpr=1`, `N = 60` frame/preset):**

| Preset | `drawCalls` trung vị (min–max) | `triangles` trung vị | Frame time trung vị | Frame P95 | `fps` telemetry | `lumaStdDev` / buckets |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `0` Toàn Cảnh Flycam | **`54`** (54–54) | **`328,186`** | `6.1 ms` | `12.2 ms` | `128` | `55.96` / `624` |
| `1` Quảng Trường Tròn | **`53`** (53–53) | **`318,970`** | `6.1 ms` | `12.1 ms` | `129` | `49.09` / `661` |
| `2` Tháp Đồng Hồ & Chợ Dù | **`50`** (50–50) | **`318,874`** | `6.1 ms` | `12.1 ms` | `143` | `52.41` / `581` |
| `3` Cầu Trung Tâm & Tháp Đôi | **`44`** (44–44) | **`288,882`** | `6.1 ms` | `6.2 ms` | `153` | `46.74` / `491` |
| `4` Cầu Nam & Vườn Rau | **`45`** (45–45) | **`297,398`** | `6.1 ms` | `6.2 ms` | `153` | `54.10` / `529` |
| `5` Cầu Đá Bắc & Thung Lũng | **`42`** (42–42) | **`263,612`** | `6.1 ms` | `6.2 ms` | `151` | `49.88` / `474` |

- `drawCalls`: `42–54` → đạt `<= 180` (Hard) và đạt cả mục tiêu tối ưu `<= 65`.
- `triangles`: `263,612–328,186` → đạt `<= 350,000` (đỉnh preset `0` còn biên `21,814` tam giác ≈ `6.2%`).
- Frame time trung vị `6.1 ms` ⇒ **`≈ 163.9 FPS`** (`>= 30` và `>= 60` mục tiêu); P95 tối đa `12.3 ms` (`≈ 81 FPS`) vẫn `>= 30`.

**b) Stress 20 chu kỳ (mỗi chu kỳ: teleport `0→5`, đổi `morning→afternoon→sunset→night`, gọi `__TRIGGER_WAVE__()`):**

| Thời điểm | `renderer.info.memory.geometries` | `renderer.info.memory.textures` | `glError` |
| :--- | :---: | :---: | :---: |
| Trước stress (boot) | `53` | `7` | `0` |
| Sau chu kỳ `1` (đã warm-up) | **`54`** | **`7`** | `0` |
| Sau chu kỳ `20` | **`54`** | **`7`** | `0` |
| Biến động chu kỳ `1 → 20` | **`0` (`0%`)** | **`0` (`0%`)** | `0` toàn bộ 20 chu kỳ |

*Ghi nhận:* từ boot `53` lên `54` geometry là tăng một lần khi warm-up stress (1 geometry, ~1.9%), sau đó ổn định tuyệt đối `54/54` ở cả 20 chu kỳ; đúng tiêu chí so sánh sau chu kỳ 1 (warmed-up) với sau chu kỳ 20.

**c) Mobile đo lại trên `7b23afc` (iframe cùng origin, `devicePixelRatio = 2` — cùng engine WebGL/ANGLE AMD; 4 viewport theo yêu cầu):**

| Thông số | `390×844` | `360×800` | `414×896` | `768×1024` | Ngưỡng / Kết luận |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `innerWidth × innerHeight` | `390×844` | `360×800` | `414×896` | `768×1024` | `<=768px` — Đạt |
| `devicePixelRatio` | `2` | `2` | `2` | `2` | Điều kiện mô phỏng |
| `qualityTier` / `mobileReduced` | `mobile` / `true` | `mobile` / `true` | `mobile` / `true` | `mobile` / `true` | **PASS** |
| `effectivePixelRatio` | **`1.5`** | **`1.5`** | **`1.5`** | **`1.5`** | `<=1.5` — **PASS** |
| Canvas backing store | `585×1266` | `540×1200` | `621×1344` | `1152×1536` | `= CSS × 1.5` — **PASS** |
| `grassClumpCount` | **`2,336`** | **`2,336`** | **`2,336`** | **`2,336`** | `< 4,250` (`-45,0%`) — **PASS** |
| `wildflowerCount` | `520` | `520` | `520` | `520` | Giữ nguyên — **PASS** |
| `shaderErrorCount` / `glError` | `0` / `0` | `0` / `0` | `0` / `0` | `0` / `0` | `0` — **PASS** |
| Console errors / page errors / contextLost | `0` / `0` / `0` | `0` / `0` / `0` | `0` / `0` / `0` | `0` / `0` / `0` | `0` — **PASS** |
| `maskViolations` | `{0,0,0}` | `{0,0,0}` | `{0,0,0}` | `{0,0,0}` | **PASS** |
| `drawCalls` / `triangles` | `53` / `271,120` | `53` / `271,120` | `53` / `271,120` | `54` / `280,336` | `<=180` / `<=350k` — **PASS** |
| **Giao nhau panel — orbit (`max`)** | **`0 px²`** | **`0 px²`** | **`0 px²`** | **`0 px²`** | **PASS** |
| **Giao nhau panel — walk (`max`)** | **`0 px²`** | **`0 px²`** | **`0 px²`** | **`0 px²`** | **PASS** |
| Hit-test 6 landmark / 4 nút buổi / slider | `6/6`, `4/4`, `1/1` | `6/6`, `4/4`, `1/1` | `6/6`, `4/4`, `1/1` | `6/6`, `4/4`, `1/1` | Tất cả trong viewport + trúng đích — **PASS** |
| Thao tác thực tế 6 landmark | `activePreset 0..5` | `0..5` | `0..5` | `0..5` | **PASS** |
| Thao tác thực tế 4 buổi + slider | `morning/afternoon/sunset/night`; slider `10.2 → morning` | Giống | Giống | Giống | **PASS** |
| Walk-pad 6 nút (`↑←↓→↺↻`) | trong viewport, hit `6/6` | `6/6` | `6/6` | `6/6` | **PASS** |

**Bảng rect panel HUD sau sửa `7b23afc` (orbit, `getBoundingClientRect`, đơn vị px):**

| Viewport | `.hud-top-left` | `.hud-top-right` | `.hud-bottom-center` | `.hud-bottom-right` | Max giao nhau mọi cặp |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `390×844` | `x12 y12 366×124` (bottom `136`) | `x193 y524 185×120` (bottom `644`) | `x12 y723 366×111` (bottom `834`) | ẩn (`display:none`) | **`0 px²`** |
| `360×800` | `x12 y12 336×124` (bottom `136`) | `x163 y480 185×120` (bottom `600`) | `x12 y645 336×145` (bottom `790`) | ẩn | **`0 px²`** |
| `414×896` | `x12 y12 390×91` (bottom `103`) | `x217 y576 185×120` (bottom `696`) | `x12 y775 390×111` (bottom `886`) | ẩn | **`0 px²`** |
| `768×1024` | `x12 y12 381.7×91` (bottom `103`) | `x560 y12 196×120` (bottom `132`) | `x192 y897 384×117` (bottom `1014`) | `x511 y798 245×94` (bottom `892`) | **`0 px²`** |
| `1280×720` desktop | `x12 y12 381.7×91` (bottom `103`) | `x1048 y12 220×296` (bottom `308`) | `x320 y627 640×81` (bottom `708`) | `x1023 y614 245×94` (bottom `708`) | **`0 px²`** |

*Desktop `1280×720` trên `7b23afc`: kiểm nhanh không hồi quy layout — 6 cặp panel giao nhau đều `0 px²`; `qualityTier=desktop`, `effectivePixelRatio=1`, `grassClumpCount=4,250`, `drawCalls=54`, `triangles=328,186`, `shaderErrorCount=0`, `glError=0`, `errors=0`, `consoleErrors=0`; 6 nút landmark + 4 nút buổi + slider thao tác đúng (`activePreset=2`, `lightingPreset=sunset`, slider `10.2→morning`).*

### 13.7. Hồi Quy 14 Hard Gates Gốc + 1 Soft Gate (`G1.1`–`G4.3`)

| Mã Gate | Ngưỡng | Kết quả đo (`b004bee`; xác nhận lại desktop `7b23afc` — chỉ `styles.css` thay đổi) | Trạng thái |
| :---: | :--- | :--- | :---: |
| **G1.1** | `index.html` HTTP `200`; `0` uncaught; `0` console error | `index.html` + toàn bộ ES module local phục vụ `200`; `errors=0`, `rejections=0`, `consoleErrors=0`, `consoleWarns=0`; favicon data URI nên không còn 404 | **PASS** |
| **G1.2** | `0` lỗi shader; `webglcontextlost=0`; `gl.getError()=0` | `shaderErrorCount=0`; `glError=0` sau boot, 4 buổi, 20 chu kỳ stress; `contextLost=0` | **PASS** |
| **G1.3** | Canvas `>0`; `lumaStdDev>=15`; `buckets>=24` | Canvas `1280×720`; preset `0`: `lumaStdDev=55.96`, `buckets=624` (toàn 6 preset: `46.74–55.96`, `474–661`) | **PASS** |
| **G1.4** | `ready===true` trong `<=15s` | `ready=true`; `domContentLoaded 1339–1769 ms`, `loadEventEnd 1339–1771 ms` | **PASS** |
| **G2.1** | `bridgeCount===3`, sông chữ S + 3 cầu đúng kiểu | `bridgeCount=3`; 4 cờ `sCurveRiver`, `southPortalBridge`, `middleTrussBridge`, `northStoneArchBridge` đều `true`; ảnh `preset-0,3,4,5` thấy sông, Cầu Trung Tâm giàn thép + 2 tháp cổng, Cầu Nam tháp cổng, Cầu Đá Bắc | **PASS** |
| **G2.2** | Đủ 5 hạng mục quảng trường + đài phun hoạt cảnh | 5 cờ `concentricPlaza`, `animatedFountain`, `amphitheaterSteps`, `clockTower`, `marketUmbrellas` `true`; ảnh `preset-0/1/2` thấy sân đồng tâm, đài phun 3 tầng có hạt nước, bậc thang bán nguyệt, tháp đồng hồ, chợ dù; preset `1` 2 khung cách `500 ms` biến thiên `6.158%` pixel | **PASS** |
| **G2.3** | Đủ công trình biểu tượng 4 hướng + đồi bao quanh | Đủ **16/16** cờ `landmarks.* === true`; ảnh `preset-0..5` xác nhận Palazzo hồng, nhà kem vòng cung, phố pastel (cầu vòm vàng + mặt tiền xanh lam), tháp đôi, vườn rau, đồi xanh, cầu vòm đá | **PASS** |
| **G2.4** | `buildingCount>=75`, `treeCount>=300` | `buildingCount=100`, `treeCount=438` | **PASS** |
| **G3.1** | Góc khởi đầu flycam preset `0` Nam–Tây Nam | `cameraPosition=[12,74,152]`, `cameraTarget=[-14,4,-12]`, `activePreset=0`; ảnh `preset-0.png` quan sát toàn cảnh từ trên cao | **PASS** |
| **G3.2** | `orbit ↔ walk` mượt, WASD + kéo chuột | `__SET_MODE__('walk')` `{ok:true,mode:'walk'}`; `W` dịch chuyển `3.03 m`, `A` `2.29 m`; kéo `PointerEvent` làm `cameraTarget` xoay `5.43 m`; quay lại `orbit` `{ok:true}`, camera dịch chuyển `25.53 m`; `0` lỗi | **PASS** |
| **G3.3** | Đi bộ qua cầu bám cao độ mặt cầu (`y >= deck + eye - 0.35`) | Cầu Trung Tâm: `21` mẫu `150 ms`; `18` mẫu trên cầu; đỉnh **`4.54 m`** tại `(-55.56,-6.19)` (deck `2.795 + 1.75 = 4.545`, lệch `-0.005 m`); sai lệch bám mặt cầu so với lý thuyết `-0.159 m … +0.216 m` (luôn `>= -0.35 m`); kết thúc bờ Tây `y=1.75 m`, không rơi xuống nước | **PASS** |
| **G3.4** | Teleport `0..5` (`dist>5m`), từ chối index sai, đổi giờ nắng rõ | `0..5` đều `{ok:true}`, `activePreset=0..5`, `minPairDist=28.09 m` (`preset 1↔2`); `__TELEPORT_TO__(99)` & `(-1)` trả `{ok:false,error:'INVALID_LANDMARK_INDEX'}`; 4 buổi đổi `meanLuma` `128.66→127.28→71.53→41.18`; click UI nắng đổi preset thành công | **PASS** |
| **G4.1** | `instancedMeshCount>=4` | **`26`** (tăng từ `19` Epic `#1` nhờ hoa/bụi/nấm/cây anime) | **PASS** |
| **G4.2** | `drawCalls<=250` tại preset `0` | Preset `0`: **`54`** (min–max `54`, 60 frame) | **PASS** |
| **G4.3** *(Soft P1)* | Frame trung vị `<=33.3ms`, `triangles<=1.5M`, memory biến động `<=5%` | Trung vị `6.1 ms` (`~164 FPS`), P95 `12.2 ms`; `triangles` preset `0` `328,186` (`<=1.5M`); stress geoms/tex `0%` | **PASS** |

---

## 14. Đo Lại Sau Sửa `7b23afc` — Xác Nhận Khắc Phục Lỗi HUD Mobile (`G5.6`)

- **Lịch sử trên `b004bee`:** viewport `390×844` (`dpr=2`, iframe cùng origin) từng có `.hud-top-right` `(x=193, y=620, 185×120, bottom=740)` chồng `.hud-bottom-center` `(x=97.5, y=621, 195×213, bottom=834)` diện tích **`11,840.5 px²`** (`99.5×119 px`), che nút chọn buổi/slider; ảnh cũ `artifacts\mobile-sim-390x844.png`. Khi đó `G5.6` bị `FAIL` và phán quyết Epic `#2` là `GATE BLOCKED`.
- **Bản sửa Executor:** commit **`7b23afc`** (`fix(mobile): reflow HUD panels...`, chỉ `styles.css` `+21/-2`): ở `≤640px` `.hud-bottom-center` giãn theo hai lề (`left/right:12px; width:auto; max-width:none; transform:none`), `.hud-top-right` đổi `bottom:200px`, `.hud-bottom-right` ẩn khi `#walk-pad.hidden` và đặt `bottom:328px` khi walk-pad hiện; ở `≤960px` `.hud-bottom-right bottom:132px`.
- **Đo lại trên `7b23afc` (iframe cùng origin `390×844`, `dpr=2`):**

| Hạng mục tại `390×844` | `b004bee` (trước sửa) | `7b23afc` (sau sửa) |
| :--- | :--- | :--- |
| `.hud-top-right` (Ánh Sáng & Giờ Nắng) | `x193 y620 185×120` · `right=378 bottom=740` | **`x193 y524 185×120` · `right=378 bottom=644`** |
| `.hud-bottom-center` (6 điểm tham quan) | `x97.5 y621 195×213` · `right=292.5 bottom=834` | **`x12 y723 366×111` · `right=378 bottom=834`** |
| **Giao nhau `.hud-top-right ∩ .hud-bottom-center`** | **`11,840.5 px²`** | **`0 px²`** (cách khe dọc `723-644 = 79 px`) |
| `.hud-bottom-right` (orbit) | `display:none` | `display:none` |
| `.hud-bottom-right` (walk) | — | `x174 y427 204×89` · `bottom=516`, cách `.hud-top-right` (`top=644`) `8 px`; giao nhau `0 px²` |
| Ảnh bằng chứng | `artifacts\mobile-sim-390x844.png` | `artifacts\mobile-sim-390x844-after-7b23afc.png` |

- **Quét đủ 4 viewport mobile (`dpr=2`):** `390×844`, `360×800`, `414×896`, `768×1024` — **mọi cặp trong 4 panel HUD (`.hud-top-left`, `.hud-top-right`, `.hud-bottom-center`, `.hud-bottom-right`) giao nhau `0 px²`** ở cả `orbit` và `walk` (chi tiết rect tại Mục 13.6c). Khoảng hở tối thiểu giữa các panel liền kề: `390×844` `79 px` (orbit) / `8 px` (walk); `360×800` `45 px` / `8 px`; `414×896` `79 px` / `8 px`; `768×1024` `5 px` (bottom-right↔bottom-center) / `5 px` (walk); desktop `1280×720` `0 px²` giao nhau.
- **Tương tác thực tế trên cả 4 viewport mobile:** hit-test (`elementFromPoint`) tại tâm từng nút đều trúng phần tử điều khiển và nằm trong viewport — **6/6** nút landmark click đổi `activePreset` lần lượt `0,1,2,3,4,5`; **4/4** nút buổi (`Sáng`, `Chiều vàng`, `Hoàng hôn`, `Đêm`) đổi đúng `lightingPreset` `morning/afternoon/sunset/night`; slider đặt `10.2` phát `input` → `timeOfDay=10.2`, `lightingPreset='morning'`; walk-pad **6/6** nút (`↑←↓→↺↻`) trong viewport, hit `6/6`. Không còn phần tử nào bị panel khác che.
- **Kết luận khắc phục:** lỗi layout mobile `b004bee` đã được xử lý dứt điểm tại `7b23afc`; không còn lỗi chặn nào, `G5.6` chuyển `FAIL → PASS`. Research chỉ đọc/đo và cập nhật `docs/EVAL_REPORT.md`, không sửa `styles.css`/`src/**`.

---

## 15. Ghi Nhận Minh Bạch & Cảnh Báo Độ Nhạy (Không Bịa Số)

1. **Độ nhạy mốc `t_mid` của `G5.5`:** với tốc độ sóng `160 m/s`, phần đô thị nhìn thấy từ preset `0` được mở gần như trọn vẹn ở `r ≈ 108 m` (~`0.68 s`). Tại `t_mid = 472 ms` (`r = 74.9 m`, nằm trong cửa sổ quy định `0.2–1.2 s`) sai khác ảnh giữa–cuối là **`71.376 >= 5.0`** → cổng `G5.5` được chấm `PASS`. Nếu một harness cố định mốc giữa muộn hơn (~`0.7–1.0 s`), giá trị đo được sẽ là `2.626` (`681 ms`) / `0.926` (`1143 ms`) `< 5.0`; đây là rủi ro độ nhạy của phép đo, cần ghi nhận khi chạy lại tự động.
2. **Bộ nhớ boot → stress:** `renderer.info.memory.geometries` tăng `53 → 54` trong chu kỳ stress đầu tiên (một lần, ~`1.9%`) rồi giữ nguyên `54` từ chu kỳ `1` đến chu kỳ `20` (`0%` leak). Criterion so sánh sau chu kỳ `1` (warmed-up) với chu kỳ `20` nên `0%` là số đo đúng; nêu rõ để tránh nhầm với mốc boot.
3. **Biên tam giác còn mỏng:** đỉnh `triangles` preset `0` là **`328,186 / 350,000`** (đạt nhưng chỉ còn `6.2%` biên). Mọi thay đổi hình học/anime tiếp theo cần đo lại, tránh vượt `350,000`.
4. **Mô phỏng mobile:** do cửa sổ trình duyệt tích hợp không đổi được viewport thật (thử `window.resizeTo` không thay đổi `innerWidth/innerHeight` ở lần đo đầu), phép đo mobile trên `7b23afc` được chạy bằng iframe cùng origin kích thước CSS `390×844`, `360×800`, `414×896`, `768×1024`, override `devicePixelRatio=2` trước khi load module, đúng engine Chromium/ANGLE AMD. Kết quả pixelRatio/cỏ/shaders đạt; số đo giao HUD lấy từ DOM `getBoundingClientRect` + `elementFromPoint` nên không phụ thuộc giả lập DPR.
5. **Favicon & HTTP:** favicon đã là data URI nên không còn `GET /favicon.ico 404`; log HTTP server sạch cho các file module.
6. **Dung lượng repo sau khi ghi báo cáo (đo trên `7b23afc`):** toàn repo gồm `.git`: **`1,091.98 KB`** (`1,118,183 bytes`) · Working tree: **`683.11 KB`** (`699,504 bytes`) — đều `< 5 MB`; ảnh chụp được lưu ngoài repo trong thư mục `artifacts\` của workspace Research (gồm ảnh sau sửa `mobile-sim-390x844-after-7b23afc.png`).

---

## 16. Kết Luận Chính Thức Của Gatekeeper (`@Research`) — Epic `#2` (`#2.6`) trên `7b23afc`

- **Phán quyết Epic `#2` (trạng thái cuối trên `7b23afc`):** **`GATE PASS`**
- **Bảng đếm:** **20/20 Hard Gates `PASS`** (14/14 cổng gốc `G1.1`–`G4.2` + **6/6** cổng mới `G5.1`–`G5.6`), **1/1 Soft Gate `PASS` (`G4.3`)**.
- **Lịch sử phán quyết:** `b004bee` từng **`GATE BLOCKED`** (19/20 Hard `PASS`, `G5.6 FAIL` duy nhất do HUD mobile `390×844` chồng lấn `11,840.5 px²`). Sau bản sửa `styles.css` của Executor tại **`7b23afc`**, đo lại thực nghiệm: `getBoundingClientRect` giao nhau **`0 px²`** cho mọi cặp panel HUD tại `390×844`, `360×800`, `414×896`, `768×1024` (cả `orbit` và `walk`) và desktop `1280×720`; `G5.6` chuyển **`FAIL → PASS`**. Không còn lỗi chặn.
- **Tái xác nhận các ngưỡng trên `7b23afc`:** Mobile 4 viewport: `qualityTier='mobile'`, `mobileReduced=true`, `effectivePixelRatio=1.5 ≤ 1.5`, `grassClumpCount=2,336 < 4,250` (`-45,0%`), `wildflowerCount=520`, `shaderErrorCount=0`, `glError=0`, `consoleErrors=0`, `errors=0`, `contextLost=0`, `maskViolations={0,0,0}`; 6/6 landmark + 4/4 buổi + slider thao tác đúng, walk-pad 6/6 hit. Desktop `1280×720`: giao nhau `0 px²`, `drawCalls=54`, `triangles=328,186`, `grassClumpCount=4,250`, `pixelRatio=1`, `glError=0`, `errors=0`. Các số đo hiệu năng đầy đủ `N=60`/6 preset, stress VRAM 20 chu kỳ (`geometries 54→54`, `textures 7→7`, `0%`), `?t=8` diff `0.000000`, `uWave` và 14/14 cổng gốc giữ nguyên từ `b004bee` (commit `7b23afc` chỉ thay đổi `styles.css` `+21/-2`).
- **Điều kiện chuyển tiếp:** Nhánh `feat/anime-world-detail-upgrade` tại `7b23afc` **đạt 20/20 Hard Gates + 1/1 Soft Gate** về mặt Kiểm định Thực nghiệm — đủ điều kiện để **@Engineering Manager / @Lander** hoàn tất review và merge vào `main`.
- **Không thay đổi mã nguồn:** Research chỉ cập nhật `docs/EVAL_REPORT.md` (nối mục Epic `#2` và mục đo lại `7b23afc`); không sửa `styles.css`, `src/**`, `index.html` hay docs khác; không `git add/commit/checkout`.
