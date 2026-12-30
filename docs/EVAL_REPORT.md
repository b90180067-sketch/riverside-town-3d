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
