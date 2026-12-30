# Biên Bản Review PR Kỹ Thuật — Cảnh 3D Thị Trấn Bên Sông (`#1.5`)

> **Người review:** Engineering Manager (Quản lý Kỹ thuật — Build, Review PR & Landing)  
> **Nhánh review:** `feat/riverside-town-3d` → `main`  
> **Commit cơ sở (`main`):** `093a588` (`chore: initialize repository on main`)  
> **Phạm vi commit ứng dụng được review:** `daa2e8a` (Docs/Spec) → `9865d93` (`Executor` — `#1.1`..`#1.4`) → `e8214b0` (`Perf Demon` — `#1.5`)  
> **Phạm vi mã nguồn:** `20` file ứng dụng (`index.html`, `styles.css`, `18` ES Modules trong `src/**`) + bộ tài liệu đặc tả & báo cáo hiệu năng trong `docs/**`  
> **Phán quyết chính thức:** **`APPROVED`** *(Phê duyệt kỹ thuật; ủy quyền cho **Lander** merge vào `main` ngay sau khi cổng kiểm định thực nghiệm `docs/EVAL_REPORT.md` của **Research** xác nhận `PASS`)*

---

## 1. Tóm Tắt Điều Hành & Bảng Kiểm Tra Cổng Kỹ Thuật (PR Gate Summary)

Bản dựng và gói tối ưu trên nhánh `feat/riverside-town-3d` tuân thủ nghiêm ngặt quy trình Claim Gate (`docs/ISSUES.md`), định hướng thẩm mỹ (`docs/STRATEGY.md`), đặc tả kỹ thuật (`docs/SPEC.md`) và hợp đồng kiểm định (`docs/EVAL_CRITERIA.md`). Không phát hiện lỗi kiến trúc, vi phạm sandbox, rò rỉ tài nguyên hay sai lệch toán học điều hướng nào gây chặn (`0` blocking issues).

| Hạng mục kiểm định PR | Chuẩn yêu cầu (`ISSUES` / `SPEC` / `EVAL`) | Kết quả rà soát thực tế | Đánh giá |
| :--- | :--- | :--- | :---: |
| **Cổng Backlog & Quyền sở hữu** | Issue `#1` (`#1.1`–`#1.5`) đã `CLAIMED` qua Backlog | Toàn bộ hạng mục đã `CLAIMED` hợp lệ, phân tách rõ `Executor` và `Perf Demon` | **PASS** |
| **Kỷ luật nhánh `main`** | `main` giữ nguyên tại `093a588`, không commit/merge tắt | `git rev-parse --short main` === `093a588`; lịch sử `feat/riverside-town-3d` tuyến tính, sạch | **PASS** |
| **Kiến trúc ES Module không bundler** | HTML5 + `<script type="importmap">` nạp `three@0.165.0` | Khai báo chuẩn tại `index.html:8-15`, chạy trực tiếp trên HTTP server tĩnh, không cần build step | **PASS** |
| **Cú pháp & Tài nguyên nhị phân** | `0` lỗi cú pháp JS; `0` file `.glb`/`.png` nặng trong repo | `18/18` file `src/**/*.js` đạt `0` lỗi qua kiểm tra cú pháp; `0` file nhị phân ngoài (`100%` procedural) | **PASS** |
| **Ngân sách dung lượng gói (`AC-02`)** | Tổng thư mục dự án `< 5.0 MB` | Mã nguồn + tài liệu `~0.34 MB` (tính cả `.git` `~0.55 MB`), thấp hơn **~9 lần** trần `5.0 MB` | **PASS** |
| **An toàn Sandbox (`SPEC` Mục 8)** | `0` lệnh gọi storage, cookie hoặc network ngoài CDN cho phép | `0` tham chiếu `localStorage`, `sessionStorage`, `indexedDB`, `cookie`, `fetch`, `XHR`, `WebSocket` | **PASS** |
| **Xử lý biên & Phục hồi lỗi** | Bọc `requestPointerLock()`, fallback Walk, `webglcontextlost`, `resize`, `dt <= 0.05` | Đủ `try/catch` + `.catch()`, Drag-to-look + On-screen Walk Pad, khôi phục context, kẹp `dt <= 0.05` | **PASS** |
| **Không gian 3D & 16 Địa danh** | Gốc `(0,0,0)`, sông chữ S, 3 cầu, quảng trường, `H1..H6`, chợ `12` dù, vườn `16` ô, `8` xe | Khớp tọa độ `SPEC.md` Mục 3 & 4.3; `100` công trình (`>= 85`), `437` cây (`>= 320`), `3` cầu, `6` presets | **PASS** |
| **Toán học OBB Cầu & Va chạm Walk** | Bám mặt cầu parabol (`~4.55m` giữa Cầu Trung Tâm), chặn rơi sông & xuyên nhà | OBB trực chuẩn chính xác, trượt `X`/`Z` mượt, khóa lan can cầu `onWalkDeck`, chặn sông & đài phun | **PASS** |
| **Hợp đồng Telemetry & Điều khiển** | `window.__SCENE_STATS__` + `__TELEPORT_TO__` + `__SET_MODE__` + `__SET_TIME_OF_DAY__` | Tương thích kép cả schema `SPEC.md` lẫn `EVAL_CRITERIA.md`; `ready = true` chỉ bật sau render frame đầu | **PASS** |
| **Tối ưu Hiệu năng WebGL (`e8214b0`)** | `drawCalls <= 180`, `triangles <= 350k`, `instancedMeshCount >= 8`, loop `0` alloc | `drawCalls: 28–38`, `triangles: 132.4k–142.7k`, `19` `InstancedMesh`, `-42%` shadow tris, `0` alloc/frame | **PASS** |

---

## 2. Chi Tiết Rà Soát Theo 4 Trụ Cột Kỹ Thuật

### 2.1. Kiến trúc Module & Chất lượng Mã nguồn (`20` File Ứng dụng)
- **Tổ chức phân lớp sạch sẽ:**
  - **Cấu hình & Bố cục khai báo (`src/config/constants.js`, `src/config/layoutData.js`):** Tách biệt hoàn toàn bảng màu chuẩn `PALETTE`, thông số camera `CAMERA_CONFIG`, 4 mốc ánh sáng `LIGHTING_PRESETS`, 6 điểm dừng `LANDMARK_PRESETS` và dữ liệu hình học khai báo (7 điểm neo sông, thông số 3 cầu, quảng trường, tháp đồng hồ, 12 vị trí dù, 16 luống vườn rau, vòng đường vành đai và `H1..H6`).
  - **Hệ thống nền tảng (`src/systems/*`):**
    - `batcher.js` (`GeometryBatcher`): Chuẩn hóa mọi hình học tĩnh về dạng non-indexed với đúng 4 thuộc tính (`position`, `normal`, `uv`, `color`) trước khi gộp bằng `mergeGeometries` theo `10` nhóm vật liệu (`Batch_stucco`, `Batch_roofTile`, `Batch_verdigris`, `Batch_stone`, `Batch_slate`, `Batch_truss`, `Batch_wood`, `Batch_windowDark`, `Batch_windowLit`, `Batch_asphalt`). Toàn bộ `BufferGeometry` trung gian và `primitiveCache` đều được gọi `.dispose()` ngay sau khi gộp (`batcher.js:169-184`), ngăn ngừa rò rỉ bộ nhớ ngay từ khâu khởi tạo.
    - `textures.js`: Sinh thủ tục 100% bằng HTML5 `CanvasTexture` với `SRGBColorSpace` và `anisotropy = 4` (sàn gạch đồng tâm & 12 nan hoa `1024×1024`, vữa stucco, ngói đất nung, đá xây, mặt đường nhựa kẻ vạch đứt và mặt đồng hồ động `createClockFaceHandle`).
    - `lighting.js`, `navigation.js`, `controls.js` và `src/ui/hud.js` có ranh giới trách nhiệm rõ ràng, giao tiếp qua callback và interface gọn, không phụ thuộc vòng.
  - **Thế giới 3D (`src/world/*`):** 9 module độc lập (`terrain.js`, `river.js`, `bridges.js`, `plaza.js`, `clockTowerMarket.js`, `heroBuildings.js`, `townBlocks.js`, `gardenAndRoads.js`, `foliageAndProps.js`) sử dụng bộ sinh số giả ngẫu nhiên tất định (`mulberry32` với seed cố định `202607` và `998877`), bảo đảm cảnh vật tái tạo đồng nhất 100% ở mọi phiên chạy kiểm định.
- **Tải ES Module & Fallback lỗi khởi tạo (`index.html`):**
  - Chỉ sử dụng chuẩn `importmap` tới `three@0.165.0` trên `cdn.jsdelivr.net`.
  - Cơ chế báo lỗi `#error-banner` kết hợp `onerror` trên thẻ `<script type="module">` và timeout bảo vệ `8,000 ms` kiểm tra `!window.__SCENE_STATS__`, hiển thị hướng dẫn tiếng Việt rõ ràng khi người dùng mở trực tiếp qua `file://` hoặc mất kết nối CDN, đồng thời không kích hoạt nhầm trong môi trường viewer nhúng.

### 2.2. An toàn Sandbox & Xử lý Trường hợp Biên (`SPEC.md` Mục 8)
- **Tuân thủ tuyệt đối ranh giới Sandbox:**
  - Quét tĩnh toàn bộ 20 file ứng dụng xác nhận **`0` lệnh gọi** tới `localStorage`, `sessionStorage`, `indexedDB`, `document.cookie`, `fetch`, `XMLHttpRequest`, `WebSocket`, `navigator.sendBeacon`, `eval` hay `new Function`. Toàn bộ trạng thái HUD, chế độ đi bộ và giờ nắng được quản lý hoàn toàn trong bộ nhớ RAM.
- **Bọc an toàn `PointerLock` & Điều khiển thay thế đầy đủ (`src/systems/controls.js`, `src/ui/hud.js`):**
  - `requestSafePointerLock()` (`controls.js:85-98`) và `safeExitPointerLock()` (`controls.js:76-83`) bọc đồng thời `try / catch` đồng bộ lẫn `.catch(() => {})` cho Promise bất đồng bộ theo chuẩn Web API mới, đảm bảo không bao giờ phát sinh `UnhandledPromiseRejection` khi iframe sandbox từ chối khóa chuột.
  - Chế độ `walk` hoạt động trọn vẹn không cần `PointerLock` nhờ cơ chế **kéo chuột xoay nhìn (`Drag-to-look`)** mặc định ngay trên canvas (kẹp góc ngẩng/cúi `walkPitch ∈ [-1.3, +1.3] rad ≈ ±74.5°`) kết hợp cụm phím ảo **On-screen Walk Pad** (`↑ ↓ ← →`, `↺ ↻`) hỗ trợ cảm ứng/chuột qua Pointer Events (`pointerdown`/`pointerup`/`pointerleave`/`pointercancel`).
- **Xử lý đầy đủ các chế độ lỗi và biên tương tác:**
  - **Mất ngữ cảnh WebGL (`main.js:294-305`):** Lắng nghe `webglcontextlost` với `e.preventDefault()`, dựng cờ `contextLost = true` tạm dừng vòng lặp `animate()`, bật thông báo `#context-notice` và tự động tiếp tục render khi nhận `webglcontextrestored`.
  - **Chuyển tab nền (`main.js:330`):** Kẹp `const dt = Math.min(clock.getDelta(), 0.05)` giữ bước mô phỏng tối đa `50 ms`, chống nhảy xuyên collider khi quay lại tab.
  - **Resize & Responsive (`main.js:284-291`, `styles.css:479-511`):** Cập nhật ma trận chiếu camera, giữ trần `pixelRatio <= 2` và bố cục HUD tự co gọn ở các ngưỡng `< 960px` và `< 640px`.
  - **Đi chéo, xung đột phím & mất focus (`controls.js:264-381, 463`, `hud.js:145-163`):** Vector vận tốc mặt phẳng `XZ` được `.normalize()` tránh tăng tốc `√2` khi nhấn `W+A`; khi `#time-slider` đang focus, phím mũi tên được nhường riêng cho thanh trượt (`!sliderFocused`) mà không làm hỏng phím tắt `1`–`6`, `V`, `H`; sự kiện `window.blur` tự động xóa toàn bộ cờ giữ phím và trạng thái kéo chuột.

### 2.3. Tuân thủ Đặc tả Không gian 3D, Toán học Điều hướng & Gói Tối ưu Hiệu năng
- **Độ chính xác tọa độ & 6 Điểm dừng `LANDMARK_PRESETS`:**
  - Gốc `(0, 0, 0)` đặt đúng tâm Quảng trường Tròn (`R = 26.0m`) và Đài phun nước xanh ngọc 3 tầng (`r_plinth = 5.8m`, `220` hạt nước chuyển động theo quỹ đạo parabol + vòng sóng lan `rippleRing`).
  - Khán đài bán nguyệt `7` bậc (`R = 26..39m`, `θ ∈ [-112°, +20°]`, mỗi bậc `0.45m` lên đỉnh `+3.15m`, `3` cầu thang phụ và `9` cây bồn đỉnh), Tháp Đồng Hồ `(-30, 0, 4)` cao `25.5m` (cột thu lôi `26.4m`, 4 mặt đồng hồ xoay kim thực tế theo `timeOfDay`), Nhà vòm xanh bạc hà `(-36.5, 0, 10)`, Chợ dù `12` tán 5 màu, Vườn rau Tây Nam `(-48, 0, 98)` (`4×4 = 16` luống gỗ, `256` khóm rau), Đường vành đai khép kín với `8` ô tô chạy 2 chiều và toàn bộ 6 công trình điểm nhấn `H1..H6` đều khớp tọa độ trong `SPEC.md` Mục 3.
  - Mảng `LANDMARK_PRESETS` (`constants.js:116-198`) khớp **100% từng giá trị tọa độ** `orbit.position`, `orbit.target`, `walk.position`, `walk.lookAt` cho cả 6 điểm dừng `0..5` theo bảng `SPEC.md` Mục 4.3; nhấn phím `1` / bấm nút `Toàn Cảnh Flycam` từ chế độ `walk` tự động chuyển mượt về `orbit` đúng quy định.
- **Kiểm chứng toán học OBB Mặt cầu & Giải va chạm trượt (`bridges.js`, `navigation.js`):**
  - Tại tâm mỗi cây cầu, hệ trục cục bộ `(dirX, dirZ) = (nx, nz)` (vuông góc dòng sông, hướng Tây → Đông) và `(latX, latZ) = (tx, tz)` lập thành hệ cơ sở trực chuẩn 2D. Góc xoay `ry = Math.atan2(-dirZ, dirX)` trong Three.js ánh xạ chính xác vector cục bộ `(+1, 0, 0)` sang `(cos(ry), 0, -sin(ry)) = (dirX, 0, dirZ)`, đảm bảo hình học 3 cây cầu khớp tuyệt đối với vùng truy vấn OBB `queryBridges(x, z)`.
  - Hàm parabol mặt cầu `deckHeightAt(b, s)` đạt đỉnh `yPeak = 2.80m` tại `s = 0` trên Cầu Trung Tâm (`eyeY = 2.80 + 1.75 = 4.55m`, khớp chuẩn `AC-08`), nối liền hai bờ bằng dốc thoải `rampLen = 2.2m` về `y = 0.0m`.
  - Bộ giải đi bộ `resolveWalkMovement` (`navigation.js:123-140`) xử lý trượt độc lập từng trục `X` và `Z`, kết hợp ràng buộc lan can bên cầu (`prevBr.onBridge -> br.onWalkDeck`), vùng cấm lòng sông (`rv.dist < rv.halfWidth + 0.65` ngoài mặt cầu), hình trụ đài phun nước và OBB công trình, đảm bảo người chơi không thể rơi xuống sông ở`-3.5m` hay xuyên khối nhà.
- **Hợp đồng Telemetry tương thích kép (`src/main.js:35-99, 241-281`):**
  - `window.__SCENE_STATS__` đồng bộ đầy đủ các trường của cả `SPEC.md` Mục 7.1 lẫn `EVAL_CRITERIA.md` Mục 3.1 (`ready`, `mode`, `timeOfDay`, `lightingPreset`, `activeLandmark`, `activePreset`, `bridgeCount: 3`, `buildingCount: 100`, `treeCount: 437`, `umbrellaCount: 12`, `carCount: 8`, `instancedMeshCount: 19`, `drawCalls`, `triangles`, `fps`, `camera`, `cameraPosition`, `cameraTarget`, `memory`, và `landmarks` vừa là mảng 6 phần tử vừa mang đủ 16 cờ boolean địa danh).
  - `window.__TELEPORT_TO__(99)` trả về `{ ok: false, error: 'INVALID_LANDMARK_INDEX' }` an toàn, không ném ngoại lệ.
- **Đánh giá Gói tối ưu Hiệu năng của `Perf Demon` (`commit e8214b0`):**
  - **Tách Shadow Pass thông minh (`foliageAndProps.js:186-254`):** Chia tán cây thường theo đúng biên frustum bóng đổ mặt trời `SHADOW_RADIUS = 165.0m` thành `InstancedTownTreeCanopies` (`castShadow = true`) và `InstancedHillTreeCanopies` (`castShadow = false`) dùng chung geometry & material, kết hợp `openEnded = true` trên các ống trụ khuất hai đầu và gộp `ClockTowerDials` → giảm **`42.02%`** tam giác Shadow Pass (`55,132 → 31,964`) mà không phát sinh thêm geometry trong VRAM (`geometries = 36`, `textures = 7` bất biến qua 20 chu kỳ stress test).
  - **Sửa triệt để Frustum Culling cho `InstancedMesh` động:** Gán `boundingSphere` bao trùm cố định cho 5 mesh ô tô trên đường vành đai (`Sphere((0, 8, 0), 220)`), 2 mesh người đi bộ (`Sphere((-24, 3, 0), 68)`) và hệ hạt đài phun nước (`Sphere((0, 3.2, 0), 5.0)`), cùng `.computeBoundingSphere()` cho toàn bộ mesh tĩnh.
  - **Zero-Allocation Render Loop:** Triệt tiêu toàn bộ cấp phát mảng/vector ngắn hạn mỗi khung hình (`syncCameraArrays`, bỏ `getTangentAt` trong `updateCars`, truyền biến đích `out` vào `queryRiver`/`queryBridges`/`resolveWalkMovement`, dirty-check DOM HUD & canvas minimap), giữ `drawCalls` chỉ **`28–38`** (`<= 180`) và `triangles` **`132,360–142,684`** (`<= 350,000`) trên mọi góc nhìn `0..5`.
  - **Vá biên hiển thị thời gian (`constants.js:97-113`):** `formatTimeVietnam` quy đổi qua `totalMin = Math.round(hour * 60)` xử lý chính xác trường hợp phút làm tròn chạm `60` (`16.995 → "17:00 · Chiều vàng"`).

### 2.4. Ghi chú Kỹ thuật Không Chặn (Non-Blocking Observations)
1. **Tinh chỉnh chiều dài nhịp cầu (`src/config/layoutData.js:41-77`):** `BRIDGE_SPECS` đặt chiều dài nhịp `38.0m / 35.0m / 34.0m` (nhỉnh hơn `+2.0m` so với con số danh nghĩa `36.0m / 33.0m / 32.0m` trong bảng Mục 3.5) kèm `rampLen = 2.2m`. Đây là quyết định kỹ thuật hợp lý giúp hai đầu mố cầu ăn sâu chắc chắn vào bờ kè đá, loại bỏ hoàn toàn khe hở theo tiêu chí `AC-05`.
2. **Collider hai trụ cổng vòm vàng `H3` (`src/world/heroBuildings.js:244-322`):** Hai khối nhà kề bên cổng vòm vàng (`westX = -18`, `eastX = +1`) đã có box collider chặn hai bên (`x <= -12.1` và `x >= -3.6`), để mở lối đi bộ xuyên tâm cổng rộng rãi tại `x = -8.0` (khoảng thông thủy giữa hai trụ vòm là `4.8m`). Phần chân trụ mỏng `1.85m` áp sát tường nhà kề chưa tách box collider riêng nhưng không ảnh hưởng hành trình đi bộ bình thường qua cổng; có thể bổ sung nếu nâng cấp chi tiết va chạm ở phiên bản sau.

---

## 3. Phán Quyết Phê Duyệt & Quyết Định Điều Phối (`Landing Gate`)

- **Trạng thái Review PR của Engineering Manager:** **`APPROVED`**
- **Điều kiện chuyển giao cho `Lander`:**
  1. Biên bản kỹ thuật này (`docs/PR_REVIEW.md`) đã xác nhận **`APPROVED`** trên nhánh `feat/riverside-town-3d`.
  2. Chờ báo cáo kiểm định thực nghiệm độc lập `docs/EVAL_REPORT.md` từ **`@Research`** đạt kết luận Gatekeeper **`PASS`** trên cùng nhánh `feat/riverside-town-3d`.
  3. Ngay khi đủ cả 2 biên bản (`PR_REVIEW.md` = `APPROVED` và `EVAL_REPORT.md` = `PASS`), **`@Lander`** là thành viên duy nhất được phép thực hiện merge nhánh `feat/riverside-town-3d` vào `main` theo đúng kỷ luật bảo vệ nhánh `main` (tại thời điểm kết thúc bước review `#1.5` này, `main` được giữ nguyên vẹn tại `093a588`).
