# Báo cáo sửa lỗi vật thể, bố cục & nâng cấp đồ họa — Riverside Town 3D

- **Ngày:** 2026-12-31
- **Nền:** `main` `a38966d`
- **Nhánh triển khai:** `fix/objects-graphics-upgrade`
- **Phạm vi:** rà soát toàn bộ vật thể tĩnh/động, vị trí phân bố, va chạm đi bộ và nâng cấp hình ảnh theo phong cách anime cel-shading; giữ nguyên toàn bộ API/telemetry công khai (`window.__SCENE_STATS__`, `__TELEPORT_TO__`, `__SET_MODE__`, `__SET_TIME_OF_DAY__`, `__TRIGGER_WAVE__`, `__CHECK_EXCLUSION_ZONES__`).

## 1. Lỗi vật thể & vị trí đã phát hiện và sửa

| # | Lỗi trước sửa | Bằng chứng / nguyên nhân | Cách sửa | Kết quả đo sau sửa |
|---|---|---|---|---|
| 1 | **Hình học khóm cỏ nối sai đỉnh giữa các lá** | `createClumpBaseGeometry`: mỗi lá có 5 đỉnh nhưng chỉ số tam giác lại trỏ sang đỉnh của lá kế tiếp (`k+3`, `k+5`, `k+6`), tạo mặt nối xuyên lá; 25 tam giác/khóm. | Mỗi lá sở hữu đúng 3 đỉnh (đáy trái/phải + ngọn), 1 tam giác/lá; shader giữ góc vàng, vuốt `(1-t)` và gió `t²`. | 5 tam giác/khóm; 4.000 khóm = 20.000 tam giác (giảm 80.000 tam giác so với gốc), hết mặt nối sai. |
| 2 | **Nhà trên đồi lơ lửng / lún / đặt trên trụ đá cao** | Nhà đồi lấy `terrainHeight(center) - 1.2`, trong khi lưới địa hình cũ 128×128 (ô ~7,8 m) không phẳng dưới chân; bản sửa trung gian dùng trụ stone cao lộ liễu. | `terrain.js` cắt **nền bằng (plateau)** bán kính phẳng rộng dưới từng nhà (`HILLSIDE_FARMHOUSES`) và chuyển địa hình sang lưới **không đều 180×180** (ô 3,24 m trong lõi, 16,25 m ngoài đồi); nhà đặt đúng cao độ nền + móng thấp 1,5 m. | 10 nhà đồi nằm trên mặt bằng, có bóng đổ; không còn trụ cao hay góc lơ lửng; bán kính phẳng phủ trọn footprint. |
| 3 | **Tháp Đồng Hồ chồng lấn nhà Mint** | Hộp Clock (`-30, 4`, 6,2×6,2) và Mint (`-36,5, 10`, 9,5×8,5) giao nhau ~1,25 m × 1,35 m ở góc. | Dời Mint sang `(-40,5, 9,8)` kích thước 9,0×8,0; cập nhật exclusion, collider, footprint. | Khoảng hở mặt đứng ~2,1 m; audit OBB 0 chồng lấn. |
| 4 | **H3/H4/H5 chồng khối** | H3 east (`x=1`, rộng 9) chồng H4 (`x=9,5`, rộng 14,5) ~3,25 m × 5,25 m; H4 chồng H5/turret. | Dời H4 `9,5 → 14,0`; H5 `26,0 → 31,8`; cập nhật footprint OBB và danh sách nhà curated. | 0 chồng lấn giữa H3/H4/H5 (audit OBB + ảnh 0..5). |
| 5 | **H2 hai cánh chồng nhau** | Hai hộp cánh H2 giao nhau tại tâm; SAT trước sửa báo `H2a × H2b`. | Điều chỉnh tâm/góc hai cánh (`51,5,-25,-0.66π` và `56,-7,2,-0.37π`), khối trụ knuckle nối liền. | 0 giao nhau giữa hai cánh; knuckle liền mạch. |
| 6 | **Đường vành đai cắt chéo mặt cầu** | Đo trên spline cũ: cầu Nam lệch **32,2°**, cầu Bắc lệch **16,1°** so với trục cầu → dải nhựa, xe và lối đi lệch khỏi mặt cầu. | `systems/spatial.js::createRingRoadCurve()` dựng anchor đường đúng theo trục từng cầu; `gardenAndRoads.js` dùng curve dựng sẵn trước khi đặt nhà. | Độ lệch trục Bắc/Nam = **0,00° / 0,00°**; xe & dải đường nằm giữa mặt cầu. |
| 7 | **Nhà phố nằm trên đường vành đai** | `townBlocks.js` cũ không kiểm tra đường; ước lượng vòng tròn cho thấy 9 nhà sát/đè đường (ví dụ `-71,7,-87,6`; `-85,6,-84,6`; `15,2,-107,7`; `39,3,-107,8`). | Viết lại `canPlace()` kiểm tra **OBB chính xác** (8 điểm chu vi) với: tim đường + bó vỉa 1,4 m, bờ sông 3,9 m, quảng trường/bậc thang, 3 cầu + dốc dẫn, công trình hero/clock/mint/chợ/vườn, điểm ngắm Walk và mọi nhà đã đặt (SAT có khoảng hở 1,1 m). | 83 nhà phố mặt đất + 10 nhà đồi = 93 nhà thị trấn (tổng 103 công trình); audit **0 xung đột đường, 0 chồng nhà–nhà, 0 chồng nhà–công trình**. |
| 8 | **Collider nhà xoay ngược chiều** | `navigation.js` lưu `cos/sin` của `-yaw` nhưng khi đổi world→local lại trừ `dz*sin`, khiến OBB collider bị xoay ngược dấu so với hình học. | Lưu `cos(yaw)/sin(yaw)` đúng quy ước `local +X → (cos yaw, -sin yaw)` của batcher. | Đi bộ qua Cầu Trung Tâm: `y` từ 2,74 m lên đỉnh **4,55 m** (= deck 2,80 + eye 1,75), không tụt xuống nước. |
| 9 | **Người đi bộ giữa làn xe trên Cầu Trung Tâm** | `lat = ±(1,2..2,4 m)` nằm trong lòng đường xe; vỉa hè ở `±(halfW−0,6)=±3,5 m`. | Chuyển 8 người đi bộ cầu sang vỉa hè `±3,48 m` (jitter ±0,14 m). | Không còn người đi bộ trong làn xe; ảnh preset 3 xác nhận. |
| 10 | **Cây/cỏ/đá/đèn sai vị trí; cây đồi trong nhà** | Cây liễu chỉ né cầu + 2 mốc cố định; cây đồi không né nhà đồi; đèn đặt cứng có thể nằm trong đường/công trình; exclusion road lấy mẫu điểm thưa. | Dùng chung `createExclusionChecker` + road sampler chính xác cho cây công viên, liễu, rừng đồi, đèn, cỏ, hoa, bụi, nấm, đá; cây đồi né footprint nhà với pad 4,4 m; thêm khoảng cách cây–đèn. | Audit mask: 4.000 khóm cỏ + 46 đá **0 vi phạm** sông/quảng trường/cầu/đường/chân công trình. Cây liễu/đèn không còn nằm trong sông/cầu/nhà (ảnh 0..5). |
| 11 | **Điểm ngắm 3/4/5 bị mái nhà che khuất** | Ảnh gốc: preset 3 bị mái tháp cổng lấp gần nửa khung; preset 4 có mái nhà kho vườn chắn giữa; preset 5 có mái nhà sát cầu chắn góc phải. | Đặt lại camera orbit: preset 3 `[-88,27,24] → [-64,4,-10]`; preset 4 `[-18,28,126] → [-72,2,72]`; preset 5 `[-17,27,-62] → [-39,3,-97]`. | Cả 3 điểm ngắm thoáng, thấy trọn cầu + công trình chính; 6 vị trí vẫn cách nhau >5 m. |
| 12 | **Bờ sông bị lưới địa hình cắt thành mảng cỏ nhô lên mặt nước** | Lưới cũ 128×128 có ô 7,8 m trong khi mái bờ kè chỉ rộng 2,4 m → tam giác địa hình xuyên qua nước gần chân tường kè. | Lưới thích ứng 180×180 (ô 3,24 m vùng lõi) + shader bờ đá/sỏi ẩm; giữ tường kè đá. | Ảnh preset 3/5 sạch mảng cỏ xuyên nước; bờ sông mượt. |
| 13 | **Đêm quá tối, nhà gần như silhouette đen** | Preset 20:30 cũ: `sunIntensity 0.42`, `hemi 0.42`, exposure 0.88. | Nâng trăng/ánh sáng trời đêm (`sunIntensity 1.15`, `hemi 0.86`, exposure 1.0), thêm đĩa trăng + quầng trăng, sao nhấp nháy, tăng đèn điểm và nâng đèn lồng tường/cửa hiên. | Luma trung bình khung đêm **66,82** (std 48,83, 138 cụm màu), nhà/cầu/sông vẫn đọc rõ, đèn ấm nổi bật. |

## 2. Nâng cấp đồ họa đã triển khai

### Vật liệu & ánh sáng
- **Bump-map thủ tục** cho vữa (`stucco`), ngói (`roofTile`), đá (`stone`), gỗ (`wood`) và gạch quảng trường (`plaza`), tăng chiều sâu bề mặt mà không thêm tam giác.
- **Địa hình nhận bóng đổ thật** qua `ShaderMaterial` có `lights: true` + shadow chunks, pha bóng xanh lam; bổ sung nét cọ cỏ, đồng cỏ nắng, mạch lát đá, hàng nho ruộng bậc, dải sỏi ẩm ven sông.
- **Bầu trời:** mây tích FBM 3 tần số có đỉnh sáng chân mây lạnh, dải sương chân trời, sao đêm nhấp nháy, trăng tròn + quầng dịu; 4 preset giờ đồng bộ màu trời/sương/nước/ánh sáng cel.

### Mặt nước & chi tiết thiên nhiên
- **Sông shader mới:** dải sáng dài, gợn ngang, streak noise, phản chiếu trời ấm, đốm lấp lánh, bọt bờ động và tối dần về đêm.
- **176 khóm sậy & đuôi nheo** dọc bờ tự nhiên ngoài kè đá, **44 lá sen** + hoa sen nhỏ, **3 thuyền gỗ** neo gần bờ (đều là instanced/batched, không thêm nhiều draw call).
- **101 bóng tiếp địa mềm** dưới tán cây/liễu/đá giúp vật thể “bám đất”.
- Hệ hạt giải tích tăng lên **344**: 180 sao phát sáng, 80 lá bay, 20 chim én lượn vòng và 64 đom đóm (chủ yếu hiện lúc hoàng hôn/đêm).

### Kiến trúc & đường phố
- **93 nhà thị trấn** (83 mặt đất + 10 đồi) được bổ sung: cửa gỗ khung đá, bậc thềm, cửa chớp sơn màu, bệ cửa trắng, ô cửa sổ 2 mặt bên, mái hiên vải, hộp hoa, ban công sắt có chậu cây, gờ mái ngói, ống khói + nắp, đèn tường phát sáng, bệ lát quanh nhà.
- **6 công trình biểu tượng** được chi tiết hóa cả mặt trước, mặt hông và mặt sau: cửa kính/cửa gỗ có khung, cửa chớp, ban công, dải hoa, biểu ngữ, phào chỉ, cửa sổ tháp, đèn lồng, mái/cuốn nóc.
- **Tháp Đồng Hồ:** cửa vào khung trắng, biểu ngữ hai bên, 4 chóp góc, quả cầu vàng + chong chóng gió, đèn tường.
- **Nhà Mint & Chợ Dù:** trụ ốp trắng, cửa chính khung trắng, bệ cửa, chậu cây hai bên, gờ mái vòm, diềm vải quanh 12 dù, 4 dây đèn thả qua lối đi chợ.
- **Quảng trường:** ghế đá có tựa + tay vịn, 8 chậu hoa lớn sau bậc thang, vòi phun đồng quanh tầng tháp, đỉnh vàng đài phun nước, bump-map lát gạch.
- **Cầu:** đá đỉnh lan can, cờ đuôi nheo trên tháp cổng, đèn lồng vàng hai mặt, thân trụ/cắt nước/vòm giữ nguyên kết cấu.
- **Vườn rau:** cây trồng nhiều màu (xanh, tím, cam, vàng), bù nhìn, cột rào + chậu hoa góc vườn, nhà kho có cửa sổ/khung/gờ nóc.
- **HUD:** panel kính tối tinh tế hơn, nhãn “Nắng & Giờ” gọn một dòng, vignette điện ảnh nhẹ ở viền, giữ nguyên bố cục mobile chống chồng lấn.

## 3. Kết quả kiểm định thực tế

Môi trường: Chromium/WebGL trên **AMD Radeon(TM) Graphics (ANGLE D3D11)**, viewport 1280×720, DPR 1, `?t=8` (trừ bài kiểm tra sóng & đi bộ dùng thời gian thực).

### 3.1 Boot, shader & hình ảnh

| Hạng mục | Kết quả đo |
|---|---|
| Console errors / uncaught | **0** |
| `animeUpgrade.shaderErrorCount` | **0** |
| `gl.getError()` | **0** |
| Canvas `1280×720` | 146 cụm màu, luma TB 126,05, std 55,04, tỷ lệ pixel trắng ≥252 = **0** |
| Tất định `?t=8` | Hai khung cách 400 ms trùng hash `1981162229`; luma TB 126,05 → 126,05 |
| 4 khung giờ | morning: luma 128,48 / std 56,97 / 147 cụm; afternoon: 126,05 / 55,04 / 146; sunset: 68,70 / 51,55 / 115; night: **66,82** / 48,83 / 138; pixel trắng = 0 cả 4 |

### 3.2 Số lượng & bố cục

| Chỉ số | Baseline `a38966d` | Sau nâng cấp |
|---|---|---|
| `buildingCount` | 100 | **103** (93 town + 8 hero + 2 clock/mint) |
| `bridgeCount` | 3 | **3** |
| `treeCount` | 438 (đo ban đầu) / docs 437 | **433** (76 cluster + 15 thu vàng + liễu + 298 đồi) |
| `instancedMeshCount` | 26 | **30** |
| `grassClumpCount` | 4.250 (25 tri/khóm, sai topology) | **4.000** (5 tri/khóm, đúng topology) |
| `mossyBoulderCount` / `wildflowerCount` | 46 / 520 | **46 / 520** |
| `bushCount` / `mushroomCount` | 124 / 72 | **124 / 72** |
| `analyticParticleCount` | 260 | **344** |
| Sậy / lá sen / thuyền / bóng tiếp địa | 0 | **176 / 44 / 3 / 101** |
| Audit đối tượng (`__CHECK_OBJECT_PLACEMENT__`) | — | 96 nhóm, chồng lấn **0**, xung đột đường **0**, sông **0**, cầu **0**, lệch trục cầu Bắc/Nam **0°/0°** |
| Audit vùng cấm (`__CHECK_EXCLUSION_ZONES__`) | chỉ 3 loại | 4.000 cỏ + 46 đá: sông **0**, quảng trường **0**, cầu **0**, đường **0**, chân công trình **0** |
| HUD mobile 390×844 (iframe) | đã từng 11.840 px² overlap trước Epic #2 | chồng lấn **0 px²**; `qualityTier=mobile`, `pixelRatio=1`, cỏ **2.197** |

### 3.3 6 điểm ngắm & hiệu năng

| Preset | Vị trí camera | Draw calls | Tam giác |
|---|---|---:|---:|
| 0 — Toàn cảnh Flycam | `(12, 74, 152)` → `(-14, 4, -12)` | 62 | 310.890 |
| 1 — Quảng trường | `(22, 18, 30)` → `(0, 2, -2)` | 61 | 301.674 |
| 2 — Tháp Đồng Hồ & Chợ Dù | `(-6, 17, 32)` → `(-30, 9, 4)` | 58 | 301.578 |
| 3 — Cầu Trung Tâm & Tháp Đôi | `(-88, 27, 24)` → `(-64, 4, -10)` | 61 | 301.674 |
| 4 — Cầu Nam & Vườn Rau | `(-18, 28, 126)` → `(-72, 2, 72)` | 56 | 305.154 |
| 5 — Cầu Đá Bắc & Thung Lũng | `(-17, 27, -62)` → `(-39, 3, -97)` | 50 | 290.171 |

- **60 frame liên tiếp tại preset 0:** trung vị **9,50 ms** (≈105 FPS), trung bình 9,73 ms, p95 11,8 ms; HUD tức thời 102–128 FPS tùy điểm ngắm.
- **Ngân sách:** drawCalls tối đa 62 ≤ 65 (mục tiêu Perf Demon) và ≤ 180/250 (hard gate); tam giác tối đa 310.890 ≤ 350.000.
- **Bộ nhớ:** textures **13** không đổi qua 20 chu kỳ đổi preset + giờ nắng; geometries ổn định **62** từ chu kỳ 5→20 sau khi mọi geometry được nạp lần đầu (60→62 ở lượt xem đầu, sau đó 0 tăng thêm).
- `__TELEPORT_TO__(99)` trả `{ok:false,error:'INVALID_LANDMARK_INDEX'}`; `__SET_MODE__('bogus')` trả `{ok:false,error:'INVALID_MODE'}`.

### 3.4 Tương tác

| Bài kiểm tra | Kết quả đo |
|---|---|
| Sóng mọc `__TRIGGER_WAVE__({startRadius:0})` | Bán kính tăng đơn điệu 0 → 164 → 325 → 488 → 650 → 813 → **880** trong **5,58 s**; `waveComplete=true`, `waveActive=false`; tỷ lệ pixel trắng = 0 |
| Đi bộ qua Cầu Trung Tâm (giữ `W` 3 s từ preset 3 Walk) | Các mốc `(-41, 2,74, -1,5)` → `(-47,8, 4,03, -3,69)` → `(-53,5, 4,52, -5,53)` → `(-60,1, 4,32, -7,64)`; `minY=2,90`, `maxY=4,55` (= deck 2,80 + eye 1,75); không rơi xuống nước |
| Mobile 390×844 | 0 vùng HUD chồng nhau; không lỗi console |

## 4. Ảnh kiểm chứng

Ảnh chụp 6 điểm ngắm, khung đêm và bản xem trước được lưu ngoài repo tại thư mục `preview/` của workspace tác vụ (không đưa file ảnh lớn vào repo để giữ repo nhẹ, dưới 5 MB).
