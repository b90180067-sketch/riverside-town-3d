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

---

# Biên Bản Review PR Kỹ Thuật (Tiếp) — Epic `#2`: Nâng Cấp Chi Tiết Anime World 3D (`#2.6`)

> **Người review:** Engineering Manager (Quản lý Kỹ thuật — Build, Review PR & Landing)  
> **Nhánh review:** `feat/anime-world-detail-upgrade` → `main`  
> **Commit cơ sở (`main`):** `488a3fb` (`Merge branch 'feat/riverside-town-3d' into main`)  
> **Commit đầu nhánh được review:** `b004bee` (`feat(anime-world): implement Epic #2 (#2.1-#2.4) anime shaders, foliage, rocks, particles, uWave & ?t=8`)  
> **Commit tài liệu đặc tả:** `752b4ce` (`docs(anime-upgrade): add Epic #2 triage, strategy, v2.0.0 spec, and G5 eval criteria (#2)`)  
> **Ngày review:** `2026-12-31` (Asia/Bangkok)  
> **Phạm vi rà soát:** thay đổi mã nguồn của `b004bee` so với `488a3fb` (`15` tệp ứng dụng bị sửa/thêm trong đó `4` module mới; `22` ES Module trong `src/**`; `3.995` dòng thêm / `380` dòng xoá toàn nhánh, gồm cả tài liệu) — **chỉ kiểm tra tĩnh**, không chạy trình duyệt/đo runtime  
> **Phán quyết kỹ thuật:** **`APPROVED`** — **`0` lỗi chặn / `6` ghi chú không chặn** *(hiệu lực cho Lander merge có điều kiện đối chiếu báo cáo `#2.5`/`#2.6a` đạt xanh)*

## 1. Tóm Tắt Điều Hành & Bảng Kiểm Tra Cổng Kỹ Thuật (Epic `#2`)

Mã nguồn Epic `#2` (`#2.1`–`#2.4`) được tổ chức nhất quán quanh một nguồn sự thật chung cho ánh sáng/GLSL/sóng (`src/systems/animeAir.js`), giữ nguyên kiến trúc Native ES Module không bundler và toàn bộ giao kèo telemetry/điều hướng của Epic `#1`. Rà soát tĩnh **không phát hiện lỗi chặn** về luật cứng GLSL/WebGL2, sandbox, cú pháp, phụ thuộc vòng hay hồi quy giao kèo công khai. Các kết quả đo thực nghiệm `G5.1`–`G5.6` và ngân sách hiệu năng `#2.5` **chưa được chạy trong lượt review tĩnh này** và phải được Lander đối chiếu với `docs/PERF_REPORT.md` + `docs/EVAL_REPORT.md` trước khi merge.

| Hạng mục kiểm định PR | Chuẩn yêu cầu (`ISSUES` / `SPEC v2.0.0` / `EVAL_CRITERIA`) | Kết quả rà soát thực tế (tĩnh) | Đánh giá |
| :--- | :--- | :--- | :---: |
| **Cổng Backlog & Quyền sở hữu** | Issue `#2` và `#2.1`–`#2.6` đã `CLAIMED` qua Backlog | `docs/ISSUES.md` ghi nhận đủ `#2.1`–`#2.6` `CLAIMED`, ranh giới module/trách nhiệm rõ ràng | **PASS** |
| **Kỷ luật nhánh `main`** | `main` giữ nguyên `488a3fb`; chỉ Lander được merge | `git rev-parse --short main` === `488a3fb`; `HEAD` nhánh feature === `b004bee`; nhánh docs `752b4ce`; cây làm việc sạch trước khi review | **PASS** |
| **Không bundler / Native ES Module** | HTML5 + `importmap` `three@0.165.0`; không build step/TypeScript | `index.html` giữ nguyên `importmap` chỉ tới `cdn.jsdelivr.net/npm/three@0.165.0`; `22/22` tệp `src/**/*.js` là ES Module hợp lệ; không thêm bundler/`package.json`/`node_modules` | **PASS** |
| **Sandbox & Tài nguyên ngoài** | `0` mạng/storage/cookie/eval ngoài CDN cho phép; `100%` procedural | Quét tĩnh toàn bộ `src/**`: `0` lệnh gọi `localStorage`, `sessionStorage`, `indexedDB`, `document.cookie`, `fetch(`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`, `eval(`, `new Function`; chỉ thêm favicon SVG dạng `data:` nội tuyến trong `index.html`, không phát sinh request mạng | **PASS** |
| **Dung lượng gói (`AC-02`, `G5.6`)** | Tổng repo `< 5.0 MB`; không binary nặng | `git ls-files` tính tổng `600.503 bytes` (`~0.573 MB`); tính cả `.git` `1.015.001 bytes` (`~0.968 MB`), thấp hơn trần `~5–8×`; `0` tệp ảnh/mô hình/archives được theo dõi | **PASS** |
| **Cú pháp JS** | `0` lỗi cú pháp toàn bộ mã nguồn | `node --check` trên **`22/22`** tệp `src/**/*.js`: **`0` lỗi** (Node `v24.21.0`) | **PASS** |
| **Luật cứng GLSL — `discard`** | `discard` chỉ trong `FRAG`/fragment shader; `COMMON` và vertex shader tuyệt đối không chứa `discard` | `COMMON` (`animeAir.js:71-125`) chỉ có uniform + hàm toán học, không `discard`; `FRAG` (`animeAir.js:128-138`) chứa `finish()` với `discard`; toàn bộ vertex shader mới chỉ ghép `COMMON` (không ghép `FRAG`); các lệnh `discard` cutout/river/particles đều nằm trong `fragmentShader` | **PASS** |
| **Luật cứng GLSL — Colorspace & Linear** | Mọi `ShaderMaterial` kết thúc `#include <colorspace_fragment>`; màu hex qua `hexToLinearVec3`/`THREE.Color`; hỗ trợ tone mapping | `16` khai báo `new THREE.ShaderMaterial(...)` trong mã nguồn (`18` material runtime do `3` lớp núi dùng chung mẫu vòng lặp) đều kết thúc bằng `#include <tonemapping_fragment>` + `#include <colorspace_fragment>`; màu bảng mã đi qua `hexToLinearVec3()` hoặc `THREE.Color`; các giá trị `vec3` viết trực tiếp chỉ là hằng số hiệu ứng phi bảng mã (đĩa nắng, lõi hạt, foam) — chấp nhận được | **PASS** |
| **Luật cứng GLSL — Đồng bộ JS↔GLSL** | `dirtPathDistJS(x,z)` và `dirtPathDist(vec2 xz)` cùng công thức & hằng số | Đối chiếu thủ công `animeAir.js:51-68` với `animeAir.js:110-124`: cả 3 tuyến mòn (`-56 + sin(z*0.045)*9.0`, `-98 + sin(z*0.048)*8.5`, `112 + sin(x*0.05)*7.5`) trùng khớp tuyệt đối về miền kẹp `clamp` và hằng số | **PASS** |
| **Kiến trúc `#2.1`–`#2.4` & chất lượng code** | Module hoá theo `SPEC` Mục 10.2; tận dụng `InstancedMesh`/`InstancedBufferGeometry`, giải phóng geometry tạm | `4` module mới (`animeAir.js`, `animeGrassAndFlowers.js`, `animeRocksAndDistantHills.js`, `animeParticles.js`) tách trách nhiệm rõ; `layoutData.js`, `batcher.js`, `controls.js`, `navigation.js` giữ nguyên; các geometry tạm đều `.dispose()` sau `mergeGeometries`; không phụ thuộc vòng | **PASS** |
| **Rủi ro hồi quy Epic `#1`** | Bảo toàn `16/16` địa danh, `3` cầu, `6` preset, `4` khung giờ, `Orbit↔Walk`, telemetry & API cũ | Không sửa `layoutData.js`, `batcher.js`, `controls.js`, `navigation.js`; giữ đủ khóa cấp 1 `window.__SCENE_STATS__`, `16` cờ boolean trên `landmarks`, `__TELEPORT_TO__`, `__SET_MODE__`, `__SET_TIME_OF_DAY__`; mặc định `uWave = maxRadius` nên luồng tải trang thường không cắt/không tô glow; các tệp `river.js`/`gardenAndRoads.js` chỉ thêm đồng bộ sóng & chế độ `?t` | **PASS (tĩnh)** |
| **Kiểm định thực nghiệm `G5.1`–`G5.6` & hiệu năng `#2.5`** | `EVAL_REPORT.md` & `PERF_REPORT.md` cập nhật cho Epic `#2` đạt toàn bộ Hard Gates `PASS` | **Chưa thực hiện trong lượt review tĩnh này**; tại thời điểm review hai tệp báo cáo vẫn đang là bản `#1.5` (các owner đang cập nhật song song). Lander bắt buộc đối chiếu trước khi merge | **DEFERRED → LANDER GATE** |

## 2. Chi Tiết Rà Soát Mã Nguồn Mới & Nâng Cấp

### 2.1. `#2.1` — Lớp không khí Anime dùng chung, Cel-Shading & Vòm trời mây FBM
- **`src/systems/animeAir.js` (mới, `203` dòng):**
  - `WAVE_CONFIG`, `ANIME_UNIFORMS`, `hexToLinearVec3()`, `COMMON`, `FRAG`, `dirtPathDistJS()` và `patchMaterialWithWave()` được gom về một đầu mối, tránh lệch tham số giữa các shader.
  - `ANIME_UNIFORMS` dùng tham chiếu uniform dùng chung (`uTime`, `uWave`, `uWaveMax`, `uSun`, `uShade`, `uSunTint`, `uFogColor`, `uNightFactor`…), cập nhật một lần lan toạ tới mọi vật liệu — không cấp phát loại mới mỗi frame.
  - `patchMaterialWithWave(material)`: chèn biến thể `vAnimeWorldPos` và clip/glow `uWave` **chỉ vào fragment shader** của vật liệu Three.js dựng sẵn; hỗ trợ cả `USE_INSTANCING`; có cờ `userData.animeWavePatched` chống vá lặp; giữ nguyên các chunk `#include` gốc nên không làm mất `map`, `vertexColors`, `emissiveIntensity` hay nhánh tone mapping/colorspace; có `customProgramCacheKey` ổn định.
- **`src/systems/lighting.js` (nâng cấp):**
  - Giữ bảng `KEYFRAMES` và ánh xạ `4` khung giờ (`morning: 8.5`, `afternoon: 16.4`, `sunset: 19.3`, `night: 20.3`) qua `LIGHTING_PRESETS`/`hourToLightingPreset()`; mỗi lần `setTimeOfDay()` nội suy tuyến tính đồng bộ `sunLight`, `hemiLight`, sky colors, `fog`, exposure, `ANIME_UNIFORMS.uSun/uShade/uSunTint/uFogColor/uFogDensity/uNightFactor` và `riverVisuals.waterUniforms`.
  - `AtmosphericSkyDome`: `SphereGeometry(960, 32, 20)` mở rộng đủ bao 3 lớp núi xa (bán kính tới `~780m`, `camera.far = 1800`); shader sky dùng `COMMON` + gradient đỉnh/chân trời, sương, quầng/đĩa nắng và mây tích FBM 3 tần số trôi theo `uTime`, có phối sáng theo `uNightFactor`/`uWave`.
  - Giữ đúng `1` đèn đổ bóng `2048×2048` frustum `[-165,165]`, `4` `PointLight` chiến lược bật/tắt theo `nightFactor`, `lampGlowMat`/`windowLitMat`/`carHeadlightMat`/`carTaillightMat` phát sáng theo hoàng hôn/đêm.
- **`src/systems/textures.js` (nâng cấp nhẹ):**
  - Bọc `patchMaterialWithWave` cho toàn bộ vật liệu trong `createMaterialLibrary()`; `main.js` bổ sung lượt duyệt scene để vá các `MeshStandardMaterial`/`MeshBasicMaterial` tạo trực tiếp ngoài thư viện (cột đèn, người đi bộ).

### 2.2. `#2.2` — Địa hình vẽ tay & Thảm cỏ khóm góc vàng (`terrain.js`, `animeGrassAndFlowers.js`)
- **`src/world/terrain.js`:**
  - `getTerrainHeight(x, z)` (dòng `31-73`) **giữ nguyên công thức** so với `488a3fb` — bảo toàn `getWalkableHeight`, cao độ chân công trình, đi bộ qua cầu và `getTerrainHeight` cho mọi hệ thống mới.
  - Chuyển `ValleyTerrain` sang `ShaderMaterial` dùng `FRAG` (có `finish()`/`discard`/fog) + `ANIME_UNIFORMS`; thuộc tính `aZoneMask` 4 kênh (`townCobble`, `vineyardStripe`, `riverbed`, `elevForest`) và `aHedgerow` tính sẵn một lần khi dựng lưới; shader vẽ 2 tông cỏ, lối mòn đất mép nham nhở bằng `dirtPathDist` + nhiễu, nền đá vôi lõi phố, sọc vườn nho/forest, đáy sông rêu; kết thúc `#include <tonemapping_fragment>` + `#include <colorspace_fragment>`.
  - **Ghi chú:** lưới đổi `segments` `144 → 128` và `receiveShadow` `true → false` (xem Mục 3, ghi chú NB-1).
- **`src/world/animeGrassAndFlowers.js` (mới, `798` dòng):**
  - `createExclusionChecker()` gom `6` lớp loại trừ cứng: bờ sông/kè, Quảng trường Tròn, khán đài bán nguyệt, 3 cầu + dốc dẫn mở rộng, đường nhựa (mẫu polyline `260` điểm) + lối mòn đất, và cụm Chợ Dù/Vườn Rau/Hero Buildings/town footprints; `auditPoints()` đúng ngữ nghĩa `G5.3` (`bankDist < 0`, `r < 25.5`, `queryBridges().onBridge`).
  - Cỏ: `InstancedBufferGeometry` `blades=5`, `rows=3` → `25` tam giác/khóm; góc vàng `a = b*2.399 + 0.4`, `r = wide * sqrt((b+0.35)/5)`; uốn gió bậc hai `t²`; `iData(x,z,rotY,scaleH)` + `iBaseY`; chia `4` chunk góc phần tư với `boundingSphere` tính tay bao trùm; `instanceCount` desktop giới hạn `4250` (xem NB-3), mobile co `55%` không cấp phát lại buffer; mỗi chunk gắn `aRoot`, `iData`, `iBaseY` kiểu `InstancedBufferAttribute`.
  - Hoa dại: `1 InstancedMesh`, `2` quad chéo/hoa (`4` tam giác), tối đa `520` bông, `3` màu trắng/vàng/lam theo tỷ lệ `50/28/22`, pha sắc qua `aFlowerTint`, có cuống + cánh hoa cắt bằng `discard` trong `FRAG`, gió uốn theo `uv.y²`.
  - Bụi cây: `1 InstancedMesh`, `3` khối cầu gộp với pháp tuyến hướng tâm cụm, mục tiêu tới `124` bụi; nấm: `1 InstancedMesh`, thân trụ + mũ nón gộp có `aIsCap`, `2` màu mũ, mục tiêu `72` cây; tất cả dùng `cel/sunlit/finish` + colorspace chunk.
  - Toàn bộ shader mới dùng `COMMON` cho vertex, `FRAG` cho fragment, đúng luật `discard`.

### 2.3. `#2.3` — Cây Anime 11 cụm lá, cây vàng thu, liễu rủ, rừng đồi LOD & đá gọt phủ rêu
- **`src/world/foliageAndProps.js` (nâng cấp lớn):**
  - `CLUSTERS` đúng `11` cụm theo `SPEC 12.3`; thân chính + `4` cành phân nhánh gộp thành `1` geometry mẫu (`mergeGeometries`, đã dispose geometry tạm) → `1 InstancedMesh` thân (`InstancedAnimeClusterTrunks`); toàn bộ `16` lá/cụm × `11` cụm × `~68` cây gom vào **`1 InstancedMesh` duy nhất** (`InstancedAnimeClusterLeaves`), có `aClusterNormal` xoay theo `treeYaw` (không nhân xoay lá ngẫu nhiên) và `aLeafTint`; mảnh lá 3 thuỳ cắt bằng `discard` trong `FRAG`.
  - Cây vàng thu: `2` cây khán đài + `14` điểm nhấn curated (lọc bờ sông/cầu) + xác suất `8%` ở tầng trồng bổ sung → mục tiêu `>=12` cây (`#C9A227/#D8B032`).
  - Liễu rủ: thân trụ `InstancedMesh` + tán `4` khối lobe pháp tuyến hướng tâm (`InstancedWillowCanopies`), đung đưa theo `uTime`; tầng đồi `r > 165m`: giữ LOD thân + tán `IcosahedronGeometry(2.3, 1)` nhưng chuyển sang `ShaderMaterial` cel (`barkMat`, `hCrownMat`), `castShadow = false`.
  - Giữ nguyên `36+` cột đèn và `34` người đi bộ với `boundingSphere` cố định; `updatePedestrians(_dt, elapsed)` thuần theo `elapsed` (tất định khi `?t=8`); vật liệu `MeshStandardMaterial` của cột đèn/người đi bộ được vá `uWave` ở lượt duyệt scene trong `main.js`.
  - Trả về đủ `treeCount`, `clusterTreeCount`, `goldenTreeCount`, `clusterTreePositions`, `goldenTreePositions`, `lampPositions`, `instancedMeshCount`, `update`.
- **`src/world/animeRocksAndDistantHills.js` (mới, `508` dòng):**
  - `4` biến thể đá (`detail=3` hero + `3` mẫu `detail=2`), `IcosahedronGeometry` gọt phẳng bằng `6` mặt phẳng, flake 3 tần số `(4,6),(9,15),(19,34)` với `hash2` tất định, kéo tỉ lệ `(1.38,0.90,1.10)`/`(0.93,0.64,0.88)`/`(0.80,0.35,0.75)`/`(1.18,0.78,1.02)`, `computeVertexNormals()`; mục tiêu tới `46` tảng (`>=35` hard gate), `4` `InstancedMesh`; đăng ký collider tròn cho đá trong bán kính đi bộ `<=162m`.
  - Shader đá: stone 2 tông + crack ridge + moss chỉ hướng lên `smoothstep(0.46,0.62,look)` đúng công thức `SPEC 12.3`; `discard`/`finish` chỉ trong `FRAG`.
  - `3` vành núi xa đồng tâm `r = 520 / 640 / 780m`, `baseY` âm, đỉnh `85..152 / 120..198 / 155..242m`, `96 × 4` phân đoạn (~`1.152` tam giác/vành), shader riêng có `layerFog = 0.42/0.62/0.80` pha sương + `sunlit/cel` + colorspace, `DoubleSide`; tổng `<= 3.600` tam giác như ngân sách.
  - Bảo toàn loại trừ qua `createExclusionChecker()` dùng chung; `checkExclusions()` trả đúng cấu trúc `{ riverViolations, plazaViolations, bridgeViolations, checkedBoulderCount }`.

### 2.4. `#2.4` — Sinh thái 3 lớp, Hệ hạt giải tích, Sóng mọc `uWave`, `?t=<seconds>` & Quầng sáng mềm
- **`src/world/animeParticles.js` (mới, `331` dòng):**
  - `180` hạt sao 4 cánh (cụm Đài phun `80`, Chợ Dù `50`, lối dạo cầu Trung Tâm `25`, bờ Nam `25`) + `80` hạt lá vàng/xanh = **`260` hạt giải tích GPU**, vượt gate `>=200`.
  - Công thức giải tích thuần trên vertex shader: `age = mod(uTime - phase, T)`, `decay = exp(-k*age)`, `q = (1 - decay)/k`, `p = from + go*q + (0, g*(age - q)/k, 0)`; hạt sao dùng `drag=1.3, g=-5.5`; lá dùng `drag=1.3, g=-1.25` + dao động ngang sin; **không cộng dồn trạng thái CPU**, tua/đóng băng `?t=8` tất định.
  - Fragment hạt sao có lõi 4 cánh + halo mềm additive (`depthWrite:false`), hệ số năng lượng thấp chống cháy trắng; lá có mask hình lá xoay theo `vSpin`; `3` shader đều kết thúc tonemapping/colorspace; `lampHaloPoints` chỉ bật khi `uNightFactor > 0.05`.
  - Không dùng `EffectComposer`/`UnrealBloomPass`; `softGlowEnabled: true` được hiện thực bằng halo trong shader hạt + quầng nắng sky + halo đèn đêm.
- **`src/main.js` (nâng cấp):**
  - `parseFrozenTimeFromUrl()`: đọc `?t=<seconds>` qua `URLSearchParams`, `?t=abc`/`?t=` → `null`, `?t=-5` → kẹp `0`; `computeViewportQuality()` trả `qualityTier` + `effectivePixelRatio` (`<=1.5` mobile `<=768px`, `<=2.0` desktop).
  - Khởi tạo `animeUpgradeStats` tương thích ngược, gọi `buildAnimeRocksAndDistantHills` → `buildAnimeGrassAndEcosystem` → `buildAnimeParticles` trước khi chốt `batchedGroup`; vá `uWave` qua `scene.traverse` cho mọi vật liệu dựng sẵn.
  - Thiết lập `uTime`/`uWave` đúng nhánh: có `?t=` thì `uTime = frozenTime`, `uWave = min(max, frozenTime*speed)`, `wavePinnedInFrozen = true`; `?wave=1` chạy intro từ `0`; mặc định realtime `uWave = maxRadius`; đặt tất định vị trí ban đầu của sông, đài phun, xe, người đi bộ, hạt tại `initialElapsed`.
  - Vòng lặp `animate()`: frozen → `uTime = frozenTime`, `controls.update(0)`, không cộng dồn; realtime → cập nhật `uTime`, controls, river, plaza, cars, foliage, hạt; tiến `uWave` theo `rawDt * waveSpeed`, chốt `maxRadius` khi đủ; `syncTelemetryFromRender()` cập nhật `animeUpgrade` mỗi frame.
  - API mới: `window.__TRIGGER_WAVE__(options?)` (hỗ trợ `instantComplete`, `startRadius`, `speed`, trả `{ ok, waveRadius, waveMax, waveActive, waveComplete, waveProgress }`), `window.__CHECK_EXCLUSION_ZONES__()` gộp audit cỏ + đá trả `{ ok, riverViolations, plazaViolations, bridgeViolations, checkedGrassCount, checkedBoulderCount }`; giữ nguyên `__TELEPORT_TO__`, `__SET_MODE__`, `__SET_TIME_OF_DAY__`.
  - Resize: cập nhật `pixelRatio` theo tier, gọi `grassEcosystem.setQualityTier()` và đồng bộ telemetry; pre-compile shader + kiểm tra `LINK_STATUS`/`gl.getError()` ghi `shaderErrorCount`.
- **`src/world/gardenAndRoads.js`, `src/world/river.js`, `src/ui/hud.js`, `index.html`, `styles.css`:**
  - `gardenAndRoads`: thêm `t0` để tính vị trí xe tất định theo `elapsed` (`t = (t0 + elapsed*speed*dir) mod 1`) khi có `elapsed`, giữ nguyên hành vi cũ khi `elapsed === null`.
  - `river.js`: mặt nước nhận chung `uWave*` từ `ANIME_UNIFORMS`, có `discard` + viền glow `waveEdge` trong `fragmentShader`, bổ sung `#include <tonemapping_fragment>` + `#include <colorspace_fragment>` (sửa luôn thiếu sót colorspace của bản `#1.5`).
  - `hud.js`/`index.html`/`styles.css`: nút `Sóng mọc (G)`, badge `frozen-badge` khi có `?t=`, phím `G` trong `keydown`, cập nhật dòng hướng dẫn phím tắt; không thêm asset ngoài (favicon là `data:` nội tuyến).

## 3. Ghi Chú Kỹ Thuật Không Chặn (Non-Blocking Observations)

1. **Lưới địa hình & nhận bóng (`src/world/terrain.js:77,216`):** `segments` giảm `144 → 128` so với yêu cầu giữ nguyên lưới `144×144` tại `SPEC 12.2`, và `terrainMesh.receiveShadow` chuyển `true → false` do vật liệu chuyển sang `ShaderMaterial` tự viết. Hàm `getTerrainHeight()` giữ nguyên 100% nên không ảnh hưởng va chạm/đi bộ; đây là sai lệch mỹ thuật/đổ bóng cần được `EVAL_REPORT.md` `#2.6a` xác nhận không làm giảm chất lượng ảnh/gate hình ảnh.
2. **Hằng số sóng `WAVE_CONFIG` (`src/systems/animeAir.js:13-18`):** `speed: 160.0`, `maxRadius: 880.0` khác giá trị minh hoạ `110.0`/`600.0` tại `SPEC 11.1`; lý do hợp lý là bao trọn 3 vành núi xa tới `r ≈ 780m` (và `?t=8` vẫn đạt `waveRadius = 880 = waveMax`). `EVAL_CRITERIA` `G5.5` chỉ yêu cầu `waveRadius >= 500`/mở toàn cảnh; **Lander cần xác nhận** script eval không hard-code `waveMax === 600` và telemetry `waveMax` thực tế là `880`.
3. **Trần số khóm cỏ desktop (`src/world/animeGrassAndFlowers.js:332`):** `MAX_DESKTOP_CLUMPS = 4250`, thấp hơn khoảng mục tiêu `4.500–5.200` của `SPEC 12.2`/`15.1` dù vẫn trên Hard Gate `grassClumpCount >= 4000`. Rà soát tĩnh xác nhận logic phát sinh đủ điều kiện để chạm trần, nhưng **số đếm thực tế chỉ được chứng minh bằng runtime** (`animeUpgrade.grassClumpCount`) — Lander đối chiếu báo cáo `#2.6a`/`#2.5` xác nhận `>= 4000` desktop và mobile giảm `~55%`.
4. **Hiệu chỉnh số học mỹ thuật & điểm cây vàng curated:** Một số tham số hình ảnh được tinh chỉnh so với công thức minh hoạ trong `SPEC 12.2/12.3` (cỏ: `h = 0.74*iData.w`, bề rộng lưỡi `0.058`, đẩy gió `*1.15` thay vì `0.62/0.042/0.25`; flake đá nhân giảm `0.42/0.65`; trần đá `46` tảng nằm trong khoảng `40–48`). Ngoài ra `curatedGoldenSpots` (`foliageAndProps.js:181-213`) chỉ lọc bờ sông/cầu mà không gọi `hitsTownStructure()` như tầng trồng ngẫu nhiên — cần xác nhận thị giác ở `G2`/`G5.2` rằng không có cây vàng nào giao cắt công trình/đường nhựa đáng kể.
5. **Phụ thuộc một chiều giữa hai module thế giới (`animeRocksAndDistantHills.js:4` import `createExclusionChecker` từ `animeGrassAndFlowers.js`):** Không tạo vòng lặp module và chỉ dùng lúc build (mỗi bên tự lấy mẫu lại `260` điểm đường nhựa), nên chấp nhận được trong phạm vi Epic `#2`; có thể tách thành `animeExclusion.js` dùng chung ở phiên bản sau để giảm coupling nội bộ.
6. **Cạnh đảo trong `smoothstep` (ghi chú hardening GLSL):** Một số biểu thức dùng `smoothstep(edge_cao, edge_thấp, x)` (ví dụ `finish()` `smoothstep(4.5, 0.0, uWave - d)` theo đúng `SPEC 11.3`, halo hạt `smoothstep(0.48, 0.0, …)` theo `SPEC 12.4`, và vài chỗ trong foliage/flower). Trên WebGL2/ANGLE (three `r165`) các GPU mục tiêu tính đúng như kỳ vọng và không vi phạm luật cứng đã nêu, nhưng theo đặc tả GLSL ES `edge0 >= edge1` là hành vi không xác định — nên chuẩn hoá `1.0 - smoothstep(0.0, 4.5, …)` khi có dịp refactor; không phải lỗi chặn của PR này.

## 4. Phán Quyết & Điều Kiện Chuyển Giao Cho `Lander`

- **Phán quyết kỹ thuật của Engineering Manager:** **`APPROVED`**
- **Số lỗi chặn (blocking):** **`0`**
- **Số ghi chú không chặn (non-blocking):** **`6`** (Mục 3)
- **Lưu ý phạm vi review:** Đây là phê duyệt **trên cơ sở rà soát tĩnh** tại commit `b004bee` (`22/22` file JS đạt `node --check`, kiểm tra luật cứng GLSL/sandbox/importmap/dung lượng). Lượt này **không chạy trình duyệt/WebGL runtime**, không tự đo `shaderErrorCount`, `fps`, `drawCalls`, `triangles`, VRAM, `meanAbsRGBDiff` hay ảnh chụp đối chiếu.

### Điều kiện Lander bắt buộc kiểm tra trước khi merge vào `main`:
1. **Đủ 2 báo cáo chuyên môn cho Epic `#2`:** tại thời điểm review, `docs/PERF_REPORT.md` và `docs/EVAL_REPORT.md` vẫn mang nội dung của Epic `#1.5`. Lander chỉ được merge khi **`PERF_REPORT.md` (`#2.5` — Perf Demon)** và **`EVAL_REPORT.md` (`#2.6a` — Research/Gatekeeper)** đã được cập nhật cho nhánh `feat/anime-world-detail-upgrade`, xác nhận **tất cả Hard Gates `PASS`**: `G1.1`–`G4.2` (14 cổng gốc, `16/16` địa danh, đi bộ cầu Trung Tâm `y ≈ 4,55m`, `__TELEPORT_TO__(99)` trả `ok:false`) và `G5.1`–`G5.6` (`0` shader/console error, `grassClumpCount >= 4000`, `clusterTreeCount`/`treeCount`/`goldenTreeCount >= 12`/`mossyBoulderCount >= 35`/`wildflowerCount >= 400`/`distantMountainLayerCount >= 3`/`analyticParticleCount >= 200`, `__CHECK_EXCLUSION_ZONES__().ok === true` với `0/0/0` vi phạm, `?t=8` có `frozenTime === 8` và `meanAbsRGBDiff < 0.5`, `uWave` hoạt động đủ 3 mốc + chống cháy trắng `<= 8%`, `drawCalls <= 180` và `triangles <= 350,000` trên cả 6 preset, `0%` rò rỉ `geometries`/`textures` sau 20 chu kỳ, mobile `pixelRatio <= 1.5` + giảm cỏ, repo `< 5 MB`).
2. **Không có sửa đổi mã nguồn phát sinh sau review:** xác nhận nhánh vẫn tại `b004bee` (hoặc nếu có commit mới sau `b004bee` phải rà lại diff và yêu cầu EM review bổ sung); xác nhận `main` vẫn là `488a3fb` trước merge.
3. **Cây làm việc sạch & đúng phạm vi tài liệu:** chỉ nhận các thay đổi dự kiến (`docs/PR_REVIEW.md` bản này + `docs/PERF_REPORT.md` + `docs/EVAL_REPORT.md` do owner cập nhật); không merge file rác/ảnh chụp test vào repo; **chỉ duy nhất `@Lander`** thực hiện thao tác ghi/merge vào `main` sau khi điều kiện 1 và 2 đạt.
4. **Đối chiếu 6 ghi chú không chặn:** chấp nhận nếu báo cáo eval `#2.6a` xác nhận không suy giảm hình ảnh/đổ bóng do `terrain.receiveShadow = false`/`segments = 128` (NB-1), `waveMax` thực đo `880` không làm fail script `G5.5` (NB-2), `grassClumpCount` runtime thực tế `>= 4000` (NB-3), và không có cây vàng curated giao cắt công trình nghiêm trọng (NB-4); NB-5/NB-6 là ghi chú kiến trúc/hardening cho sau merge.

---

## 5. Rà soát delta `7b23afc` — Sửa HUD mobile (CSS-only)

> **Người review:** Engineering Manager (Quản lý Kỹ thuật — Build, Review PR & Landing)  
> **Commit được rà soát:** `7b23afce58ab5e74d40f38605e55736dc7e1005f` (`fix(mobile): reflow HUD panels to remove overlap at <=640px landmarks/lighting/walk-pad (G5.6)`)  
> **Nhánh:** `feat/anime-world-detail-upgrade` — `7b23afc` = `b004bee` + `styles.css` (`21` dòng thêm, `2` dòng xoá; `1` tệp duy nhất)  
> **Ngày review:** `2026-12-31` (Asia/Bangkok)  
> **Phán quyết cho delta `7b23afc`:** **`APPROVED`** — **`0` lỗi chặn**, không phát sinh ghi chú không chặn mới ngoài ghi chú tương thích trình duyệt cũ bên dưới

### 5.1. Phạm Vi Delta & Bằng Chứng Kiểm Tra
- `git diff --name-status b004bee..7b23afc` → **chỉ `M styles.css`**; `git diff --numstat` → `21` thêm / `2` xoá. `git diff --name-status 7b23afc..HEAD` rỗng tại thời điểm review (HEAD = `7b23afc`; `main` giữ nguyên `488a3fb`).
- Delta **không sửa** `src/**`, `index.html`, `docs/**` trong commit này → không đổi logic WebGL/shader/telemetry/importmap/asset, không phát sinh gọi mạng/storage, không thêm dependency hay bundler; toàn bộ phê duyệt luật cứng ở Mục 1–3 giữ nguyên hiệu lực.
- Cây làm việc tại thời điểm review ghi nhận `docs/EVAL_REPORT.md`, `docs/PERF_REPORT.md`, `docs/PR_REVIEW.md` đang `M` (chưa commit) do Research/Perf Demon/EM cập nhật song song; **không đụng** 3 tệp báo cáo/other docs, chỉ ghi nối vào `docs/PR_REVIEW.md`; `styles.css` và `src/**` sạch so với `7b23afc`.
- Kiểm tra CSS tĩnh: cân bằng ngoặc `{`/`}` `76/76`; chỉ có đúng `2` selector `:has()` tại `styles.css:546,550`; toàn bộ delta nằm trong `@media (max-width: 960px)` (1 khai báo) và `@media (max-width: 640px)` (`4` khối rule + comment).

### 5.2. Nội Dung Thay Đổi & Đánh Giá Layout
1. **`@media (max-width: 960px)` — `styles.css:511-513`:** `.hud-bottom-right` đổi `bottom: 66px → 132px`. Ở khoảng `641–960px` (bao gồm mốc kiểm tra `768×1024`), thanh landmark được phép rộng `calc(100vw - 24px)` và có thể xuống 2 hàng; nhấc panel phải lên `132px` giúp nó nằm trên thanh landmark, không đè nút; minimap đã ẩn từ baseline nên `.hud-top-right` thấp, không va chạm panel phải. Không đổi rule nào cho desktop `>960px`.
2. **`@media (max-width: 640px)` — `.hud-bottom-center` (`styles.css:521-529`):** thêm `left: 12px; right: 12px; width: auto; max-width: none; transform: none;` để thanh landmark cố định theo 2 lề thay vì co thành cột hẹp giữa màn hình. Nhờ đó 6 nút bám theo bề ngang `100vw - 24px` và wrap thành 3–5 hàng gọn; đây là nguyên nhân gốc của lỗi chồng lấn được xử lý đúng ở layout, không cần JS.
3. **`@media (max-width: 640px)` — `.hud-top-right` (`styles.css:532-537`):** `top: auto; bottom: 200px; right: 12px; width: 185px;` (thay `bottom: 104px`). Thẻ ánh sáng được neo đáy cách đáy `200px`, cao ước tính `~120px` (minimap đã ẩn), tức cạnh trên tại `~320px` từ đáy — chừa khoảng hở `~11px` trên thanh landmark 5 hàng cao `~179px` + `10px` offset đáy đúng như comment; khi viewport rộng hơn `360px` thanh landmark càng thấp hàng hơn nên biên an toàn tăng.
4. **`@media (max-width: 640px)` — ẩn/định vị `.hud-bottom-right` bằng `:has()` (`styles.css:545-552`):**
   - `.hud-bottom-right:has(#walk-pad.hidden) { display: none; }`: ở chế độ `orbit`, `#walk-pad` mang class `hidden` (do `hud.js:78` toggle) và `.controls-hint` đã `display:none` ở `<=640px`; panel phải vốn rỗng nên ẩn hẳn, loại bỏ hộp rỗng chồng lấn thanh landmark/ánh sáng.
   - `.hud-bottom-right:has(#walk-pad:not(.hidden)) { bottom: 328px; }`: khi vào chế độ `walk`, `hud.js:78` gỡ `hidden` khỏi `#walk-pad`, selector kích hoạt tức thời giúp cụm pad nằm trên thẻ ánh sáng (`200px + ~120px = 320px`, cách `8px`), không đè nút điều hướng hay thanh landmark.
   - **Độ ưu tiên & an toàn:** rule `:has()` chứa `#walk-pad` có specificity cao hơn `.hud-bottom-right`/`.hud-bottom-right` trong `@media 960` nên thắng đúng thứ tự cascade; trạng thái `hidden` do JS quản lý qua `classList.toggle` nên CSS phản ánh đúng chuyển đổi `Orbit ↔ Walk`.
   - **Tương thích Chromium mục tiêu:** `:has()` được hỗ trợ chính thức từ Chromium `105+` (và mọi trình duyệt Chromium hiện hành dùng cho eval/G5.6), hoàn toàn an toàn trên môi trường đích. Trên trình duyệt rất cũ không hiểu `:has()` (ngoài mục tiêu), riêng 2 rule này bị bỏ qua; các rule còn lại vẫn được áp và không gây lỗi JS/WebGL — ghi nhận là hạn chế tương thích ngoài phạm vi, **không chặn**.

### 5.3. Kết Luận Kiểm Tra Hồi Quy
- **Desktop `1280×720` (`>960px`):** không có media query nào trong delta áp dụng → layout HUD giữ nguyên 100% so với `b004bee`; `0` rủi ro hồi quy.
- **Tablet `768×1024` (`641–960px`):** chỉ thay đổi duy nhất `.hud-bottom-right.bottom` `66 → 132px`; thanh landmark ở `bottom:10px`, panel phải nhấc lên nằm trên thanh landmark; thẻ ánh sáng ẩn minimap ở `top:12px` nên còn khoảng trống dọc lớn; không hồi quy layout/chức năng, không ảnh hưởng vùng canvas WebGL.
- **Mobile `<=640px` (mốc eval `390×844`):** thanh landmark full-width 2 lề, thẻ ánh sáng `bottom:200px`, panel phải ẩn khi orbit / `bottom:328px` khi walk; đúng chuỗi xếp dọc từ trên xuống: top-left → khoảng trống cảnh → top-right (đáy 200px) → walk pad (đáy 328px khi walk) → landmarks (đáy 10px). Không phát hiện chồng lấn logic từ CSS; **xác nhận thực nghiệm cuối cùng** (đo bounding boxes/ảnh chụp mobile) do Research thực hiện lại trong `docs/EVAL_REPORT.md` trên `7b23afc`.
- **Ghi chú không chặn mới (1):** phụ thuộc `:has()` trên trình duyệt cũ ngoài danh sách Chromium mục tiêu như nêu tại Mục 5.2.4; không cần thay đổi để merge.

### 5.4. Điều Kiện Merge Cập Nhật Cho `Lander`
1. **Mã nguồn/Nhánh:** `HEAD` của `feat/anime-world-detail-upgrade` phải là `7b23afc` **hoặc** commit tài liệu kế tiếp chỉ thay đổi `docs/**` (không chạm `src/**`, `styles.css`, `index.html`); xác nhận bằng `git diff --name-only 7b23afc..HEAD` chỉ còn các tệp `docs/*.md`. Nếu có bất kỳ thay đổi mã nguồn/CSS nào sau `7b23afc`, EM cần rà soát bổ sung trước khi merge.
2. **Cổng kiểm định bắt buộc:** Lander đối chiếu `docs/EVAL_REPORT.md` (Research đo lại song song trên `7b23afc`) đạt kết luận **`20/20 Hard Gates PASS` / `GATE PASS`** (gồm `G5.6` xác nhận hết chồng lấn HUD mobile và 14 cổng gốc Epic `#1` vẫn xanh) và `docs/PERF_REPORT.md` (`#2.5`) đạt **`PASS`**; hai báo cáo này đang được cập nhật/chưa commit tại thời điểm review, **không được coi là đã đạt** cho tới khi đọc bản cuối.
3. **Kỷ luật `main`:** `main` vẫn giữ `488a3fb` trước merge; **chỉ duy nhất `@Lander`** thực hiện merge vào `main`; ghi nhận phán quyết: `b004bee` = **APPROVED** (Mục 1–4) và delta `7b23afc` = **APPROVED** (Mục 5) — phê duyệt kỹ thuật có hiệu lực cho nhánh tới `7b23afc` cùng các commit docs-only nối tiếp, với điều kiện cổng báo cáo tại mục 2 đạt xanh.
