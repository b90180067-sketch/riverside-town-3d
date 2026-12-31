# Riverside Town 3D — Thị Trấn Bên Sông (Three.js)

Cảnh 3D tương tác thị trấn châu Âu bên sông, lấy cảm hứng từ ảnh flycam, dựng hoàn toàn bằng mã nguồn mở **Three.js 0.165.0 ES Modules** (importmap + CDN, không cần bundler).

## Điểm nổi bật

- **Đã sửa lỗi vật thể & bố cục:** không còn nhà chồng lấn, nhà nằm trên đường vành đai/mặt cầu, công trình lơ lửng trên đồi, cỏ/đá/cây/đèn sai chỗ, nhà kho đè luống vườn, đường vành đai lệch khỏi mặt cầu, người đi bộ đứng giữa làn xe, hay collider xoay ngược chiều; bổ sung collider cho tháp H2, turret H5, trụ vòm H3, ghế đá, đèn, hàng rào/luống vườn; cờ telemetry 16 địa danh được suy ra từ hệ thống dựng thực tế.
- **Đồ họa anime cel-shading siêu chi tiết:** vật liệu bump-map thủ tục (vữa, ngói, đá, gỗ, gạch quảng trường), địa hình 2 tông cỏ với nét cọ, ruộng bậc thang và nhận bóng đổ thật; sông nhiều lớp sóng – dải sáng – bọt bờ; mây FBM, trăng, sao đêm; cửa chớp, bệ cửa, ban công, hoa giấy, mái ngói, ống khói, đèn tường, biểu ngữ, tháp chuông, chợ dù có diềm vải & dây đèn.
- **Sinh thái & chi tiết nhỏ:** 4.000 khóm cỏ góc vàng, 76 cây tán cụm (15 cây thu vàng), 433 cây tổng cộng, 46 tảng đá rêu, 520 hoa dại, 124 bụi, 72 nấm, 176 khóm sậy, 44 lá sen, 3 thuyền gỗ, 101 bóng tiếp địa mềm, 20 chim én lượn và 64 đom đóm.
- **Hiệu năng tốt:** 30 `InstancedMesh` + gom geometry theo material; tối đa **62 draw calls** và **310.960 tam giác** ở 1280×720 trên cả 6 điểm ngắm; ~9,9 ms/frame (trung vị 60 frame) trên GPU AMD Radeon tích hợp.

## Chạy cục bộ

```bash
python -m http.server 4173
# Mở http://127.0.0.1:4173/
```

Hoặc `npx serve .`. Trang cần mạng để tải Three.js từ jsDelivr và nên chạy qua HTTP (không mở trực tiếp `file://`).

Tham số URL hữu ích:
- `?t=8` — đóng băng thời gian tại 8 giây để chụp ảnh so sánh tất định.
- `?wave=1` — chạy hiệu ứng sóng mọc thế giới từ quảng trường.

## Điều khiển

| Thao tác | Chức năng |
|---|---|
| Chuột trái kéo / cuộn / chuột phải kéo | Xoay / thu phóng / pan ở chế độ Bay |
| `1`–`6` hoặc nút địa danh | Dịch chuyển nhanh 6 điểm ngắm |
| `V` hoặc nút **Đi Bộ** | Chuyển Orbit ↔ Walk; `W A S D`, `Shift`, chuột để nhìn |
| `G` | Phát lại sóng mọc thế giới |
| `H` | Ẩn/hiện HUD |
| Thanh trượt / 4 chip | Giờ nắng: Sáng, Chiều vàng, Hoàng hôn, Đêm |

## Kiến trúc mã nguồn

```text
index.html / styles.css          HUD, importmap, loading/error states
src/main.js                      Khởi tạo renderer, scene graph, telemetry & API kiểm định
src/config/
  constants.js                   Bảng màu, camera, 6 điểm ngắm, ánh sáng
  layoutData.js                  Sông, cầu, quảng trường, công trình, vườn, đồi
src/systems/
  spatial.js                     OBB/SAT, khoảng cách tim đường, đường vành đai thẳng trục cầu
  textures.js                    Texture & bump-map thủ tục (vữa, ngói, đá, gỗ, plaza)
  animeAir.js                    UNIFORM dùng chung, cel-shading, sóng uWave, sương
  lighting.js                    Mặt trời/moon, 4 preset giờ, bầu trời mây + sao
  batcher.js                     Gom geometry theo vật liệu (giảm draw calls)
  navigation.js                  Collider & cao độ đi bộ (cầu, bậc thang)
  controls.js                    Orbit/Walk/teleport/HUD sync
src/world/
  terrain.js                     Địa hình lưới thích ứng, ruộng bậc, tiếp địa đồi, shader có bóng đổ
  river.js                       Sông chữ S, mặt nước shader, tường kè
  bridges.js                     3 cây cầu, tháp cổng, giàn thép, cờ & đèn
  plaza.js                       Quảng trường, đài phun nước, bậc thang, ghế & chậu hoa
  clockTowerMarket.js            Tháp đồng hồ, nhà Mint, chợ dù + dây đèn
  heroBuildings.js               6 công trình biểu tượng + chi tiết mặt tiền 4 phía
  townBlocks.js                  Nhà phố & đồi (validator OBB nghiêm ngặt, terrace)
  gardenAndRoads.js              Vườn rau, bù nhìn, hàng rào, đường vành đai, xe
  foliageAndProps.js             Cây, liễu, rừng đồi, đèn đường, người đi bộ
  animeGrassAndFlowers.js        Cỏ góc vàng, hoa dại, bụi, nấm, exclusion checker
  animeRocksAndDistantHills.js   Đá rêu gọt mặt phẳng, 3 lớp núi xa
  animeParticles.js              Hạt sao, lá bay, chim én, đom đóm, halo đèn
  ambientDetails.js              Sậy, sen, thuyền, bóng tiếp địa mềm
src/ui/hud.js                    HUD, minimap, phím tắt
```

## API kiểm định & telemetry

- `window.__SCENE_STATS__` — trạng thái scene, FPS, drawCalls, triangles, bộ nhớ, đếm địa danh/động thực vật, `animeUpgrade`, `objectPlacementAudit`.
- `window.__TELEPORT_TO__(0..5, { instant: true })` — chuyển 6 điểm ngắm; trả `{ ok: true, ... }`.
- `window.__SET_MODE__('orbit' | 'walk')`, `window.__SET_TIME_OF_DAY__('morning' | 'afternoon' | 'sunset' | 'night' | hour)`.
- `window.__TRIGGER_WAVE__({ startRadius, speed })` — điều khiển sóng mọc.
- `window.__CHECK_EXCLUSION_ZONES__()` — kiểm tra 4.000 khóm cỏ, 46 tảng đá, 433 cây, 59 cây liễu và 30 đèn với sông, quảng trường, cầu, đường và chân công trình.
- `window.__CHECK_OBJECT_PLACEMENT__()` — kiểm tra chồng lấn OBB giữa 96 nhóm công trình, xung đột đường/sông/cầu, độ lệch trục đường–cầu và việc dải đường/làn xe có nằm trên mặt cầu khi qua sông.

## Kiểm định gần nhất (2026-12-31, 1280×720, DPR 1)

- 0 lỗi console/WebGL; `shaderErrorCount = 0`; `gl.getError() = 0`.
- 103 công trình, 3 cầu, 433 cây, 30 `InstancedMesh`.
- `__CHECK_OBJECT_PLACEMENT__`: 96 nhóm, **0 chồng lấn**, **0 xung đột đường/sông/cầu**, độ lệch đường–cầu bắc/nam **0°**, **0** mẫu đường/làn xe trên nước ngoài cầu (|lat| tối đa 1,55 m ≤ nửa mặt cầu), cây/đèn **0** vi phạm.
- `__CHECK_EXCLUSION_ZONES__`: 0 vi phạm sông/quảng trường/cầu/đường/chân công trình (cả cỏ, đá, cây và đèn).
- 6 preset: drawCalls 50–62, tam giác 290.281–310.960, trung vị frame 9,9 ms (≈101 FPS).
- Ảnh `?t=8`: hai khung cách 400 ms trùng hash pixel tuyệt đối.
- Mobile 390×844: `qualityTier = mobile`, `pixelRatio = 1`, cỏ giảm còn 2.197 khóm, 0 vùng HUD chồng lấn.

Xem báo cáo đầy đủ tại [`docs/UPGRADE_OBJECTS_GRAPHICS.md`](docs/UPGRADE_OBJECTS_GRAPHICS.md).
