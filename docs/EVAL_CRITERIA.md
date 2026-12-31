# Tiêu Chí Nghiệm Thu Thực Nghiệm — Riverside Town 3D (Three.js)

> **Phiên bản tài liệu:** `v2.0.0` (Cập nhật cho **Epic `#2` — Nâng cấp Chi tiết Anime World 3D** trên nhánh `feat/anime-world-detail-upgrade`; bảo toàn đầy đủ lịch sử & 14 Hard Gates + 1 Soft Gate của **Epic `#1`** đã `PASS` và merge tại `main` `488a3fb`).  
> **Vai trò tài liệu:** Cổng kiểm định định lượng (Empirical Eval Gatekeeper) do **Research** ban hành làm chuẩn nghiệm thu duy nhất cho toàn dự án `riverside-town-3d`.  
> **Đối tượng áp dụng:** Executor / Forge (triển khai), Perf Demon (tối ưu hiệu năng), Probe & Research (kiểm thử thực nghiệm), Engineering Manager & Lander (quyết định merge).  
> **Nguyên tắc cổng chất lượng:** Mọi **Hard Gate (`P0`)** — bao gồm **14 Hard Gates gốc (`G1.1`–`G4.2`)** và **6 Hard Gates mới của Epic `#2` (`G5.1`–`G5.6`)** (tổng **20 Hard Gates `P0`**) — bắt buộc phải đạt `PASS` bằng phép đo thực tế (không suy đoán, không chấp nhận tự báo cáo thiếu bằng chứng). Chỉ cần `>= 1` Hard Gate không đạt, trạng thái kết luận là **`GATE BLOCKED`**.

---

## 1. Bảng Tổng Hợp Các Cổng Kiểm Định (Master Gate Matrix)

| Mã Gate | Nhóm | Chỉ tiêu kiểm định | Điều kiện PASS (Ngưỡng định lượng) | Mức độ | Cách đo thực nghiệm |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **G1.1** | Kỹ thuật & WebGL | Tải trang & lỗi JS | `index.html` HTTP `200`; `uncaughtExceptions === 0`; `consoleErrors === 0` | **Hard (P0)** | Headless browser (`pageerror` & `console` listener) |
| **G1.2** | Kỹ thuật & WebGL | WebGL Shader & Context | `0` lỗi biên dịch/link GLSL shader; `webglcontextlost === 0` | **Hard (P0)** | Console WebGL hook + `gl.getError()` |
| **G1.3** | Kỹ thuật & WebGL | Render khung hình thực tế | Canvas `<canvas>` tồn tại, kích thước `> 0`, không đen/trắng trống (`uniqueColorBuckets >= 24`, `pixelLumaStdDev >= 15`) | **Hard (P0)** | Đọc pixel/ảnh chụp canvas sau warm-up |
| **G1.4** | Kỹ thuật & WebGL | Trạng thái khởi tạo Telemetry | `window.__SCENE_STATS__` tồn tại và `ready === true` trong `<= 15s` | **Hard (P0)** | Poll `window.__SCENE_STATS__.ready` |
| **G2.1** | Địa danh (Ảnh gốc) | Sông uốn chữ S & 3 cây cầu | Sông uốn chữ S rõ nét + `bridgeCount === 3` (2 cầu có tháp cổng cam mái xanh ngọc — cầu giữa có giàn thép; 1 cầu đá 3 vòm phía Bắc) | **Hard (P0)** | Telemetry `bridgeCount`, `landmarks` + kiểm định thị giác tại góc nhìn `0`, `2`, `4` |
| **G2.2** | Địa danh (Ảnh gốc) | Quảng trường trung tâm | Đủ 5 hạng mục: sân tròn lát gạch đồng tâm, đài phun nước có hoạt cảnh, bậc thang đá bán nguyệt, tháp đồng hồ mái chóp xanh ngọc, khu chợ dù sắc màu | **Hard (P0)** | Telemetry `landmarks` + kiểm tra biến thiên vị trí/hạt nước giữa 2 frame + ảnh chụp góc nhìn `1` |
| **G2.3** | Địa danh (Ảnh gốc) | Công trình biểu tượng 4 hướng | Đủ: Palazzo hồng đối xứng phía Bắc, tòa nhà kem vòng cung phía Đông, phố cổ pastel phía Nam (có **cầu vòm vàng nối nhà** + **mặt tiền xanh lam cổ điển**), **tháp đôi chóp xanh** bờ Tây, **vườn rau ô vuông** góc Tây Nam, đồi xanh bao quanh | **Hard (P0)** | Telemetry `landmarks` + kiểm định thị giác đa góc nhìn (`0`..`5`) |
| **G2.4** | Địa danh (Ảnh gốc) | Mật độ đô thị & cây xanh | `buildingCount >= 75` và `treeCount >= 300` | **Hard (P0)** | Đọc trực tiếp từ `window.__SCENE_STATS__` |
| **G3.1** | Điều khiển & Tham quan | Camera khởi đầu Flycam | Góc nhìn mặc định (index `0`) tái hiện đúng góc nhìn flycam trên cao từ phía **Nam–Tây Nam** hướng về Bắc–Đông Bắc bao quát sông, 3 cầu, quảng trường, phố cổ và đồi | **Hard (P0)** | Đối chiếu ảnh chụp khởi đầu vs ảnh tham chiếu + kiểm tra tọa độ camera |
| **G3.2** | Điều khiển & Tham quan | Chuyển chế độ Orbit ↔ Walk | Chuyển đổi mượt giữa `orbit` (Orbit/Bay) và `walk` (Đi bộ WASD + chuột xoay nhìn) không lỗi JS, không kẹt camera | **Hard (P0)** | Chuyển mode qua UI/API + mô phỏng phím `W/A/S/D` + drag chuột, xác nhận `cameraPosition` dịch chuyển hợp lệ |
| **G3.3** | Điều khiển & Tham quan | Bám cao độ mặt cầu khi đi bộ | Ở chế độ `walk`, khi di chuyển dọc qua ít nhất 1 cầu bắc qua sông, cao độ chân/mắt người đi bộ bám đúng mặt cầu (`y >= bridgeDeckY + eyeHeight - 0.35`, không tụt xuống mặt nước) | **Hard (P0)** | Sample `cameraPosition.y` dọc tuyến đi bộ từ bờ sang giữa nhịp cầu |
| **G3.4** | Điều khiển & Tham quan | Dịch chuyển nhanh 6 điểm & ánh sáng | `window.__TELEPORT_TO__(0..5)` và nút UI tương ứng đưa camera tới đủ **6 điểm tham quan** khác biệt; đổi được **giờ nắng / preset ánh sáng** thấy rõ thay đổi hướng nắng/màu trời | **Hard (P0)** | Gọi `window.__TELEPORT_TO__(i)` cho `i = 0..5` (xác nhận khoảng cách vị trí giữa các điểm `> 5m`) + kích hoạt đổi preset ánh sáng (đo thay đổi hướng nắng/luminance ảnh) |
| **G4.1** | Hiệu năng (Perf Demon) | Dùng `InstancedMesh` | `instancedMeshCount >= 4` (áp dụng cho cây cối, chi tiết kiến trúc/mái/cửa sổ, đèn đường, dù chợ/luống rau...) | **Hard (P0)** | Đọc `window.__SCENE_STATS__.instancedMeshCount` & duyệt scene graph |
| **G4.2** | Hiệu năng (Perf Demon) | Ngân sách Draw Calls toàn cảnh | `drawCalls <= 250` (`renderer.info.render.calls`) tại góc nhìn toàn cảnh khởi đầu (preset `0`) ở viewport `1280×720` | **Hard (P0)** | Đọc `window.__SCENE_STATS__.drawCalls` sau khi render ổn định `>= 30` frames |
| **G4.3** | Hiệu năng (Perf Demon) | Mục tiêu độ mượt khung hình | Trung vị frame time `<= 33.3 ms` (`>= 30 FPS` trên phần cứng GPU/WebGL tiêu chuẩn) và `triangles <= 1,500,000` | **Soft (P1)** | Ghi nhận thống kê 120 frames; cảnh báo nếu vượt ngưỡng (lưu ý: môi trường SwiftShader CPU không dùng làm căn cứ đánh rớt FPS, chỉ dùng đo `drawCalls` & `triangles`) |

---

## 2. Chi Tiết Tiêu Chí Theo Từng Cổng

### 2.1. Cổng 1 — Kỹ thuật & WebGL (`G1.1` – `G1.4`)
1. **Không lỗi thực thi (`G1.1`)**:
   - Mở `index.html` qua HTTP local server (ví dụ Vite / `http-server` / `python -m http.server`).
   - Ghi nhận toàn bộ sự kiện `pageerror`, `unhandledrejection`, và `console.error` trong suốt chu kỳ khởi tạo + 6 lần teleport + chuyển đổi Orbit/Walk + đổi giờ nắng.
   - Bắt buộc `0` lỗi uncaught JS và `0` lỗi 404 asset ảnh hưởng hiển thị.
2. **An toàn WebGL (`G1.2`)**:
   - Không có thông báo `THREE.WebGLProgram: Shader Error`, `INVALID_OPERATION`, `GL_INVALID_FRAMEBUFFER_OPERATION`, hoặc `webglcontextlost`.
3. **Kiểm chứng khung hình không trống (`G1.3`)**:
   - Không chấp nhận canvas toàn màu đen (`#000000`), toàn trắng (`#FFFFFF`) hoặc một màu nền đơn sắc.
   - Ảnh chụp canvas ở viewport `1280×720` phải có độ lệch chuẩn độ sáng `pixelLumaStdDev >= 15` và tối thiểu `24` cụm màu phân biệt (phản ánh bầu trời, nước sông, cây xanh, mái ngói cam, tường pastel).
4. **Sẵn sàng Telemetry (`G1.4`)**:
   - `window.__SCENE_STATS__.ready === true` chỉ được bật **sau khi** toàn bộ địa hình, sông, 3 cầu, công trình, cây cối, ánh sáng và ít nhất 1 khung hình WebGL đầu tiên đã được render xong.

---

### 2.2. Cổng 2 — Độ Trung Thực Địa Danh So Với Ảnh Gốc (`G2.1` – `G2.4`)

Mỗi hạng mục dưới đây được đối chiếu trực tiếp từ bức ảnh tham chiếu (góc nhìn flycam từ Nam–Tây Nam nhìn lên thung lũng sông phía Bắc):

#### A. Thủy văn & Hệ thống 3 cây cầu (`bridgeCount === 3`)
- **Dòng sông chữ S:** Chảy uốn lượn mềm mại từ thung lũng phía Bắc, lượn qua trung tâm thị trấn và thoát ra góc dưới bên trái (Tây Nam); bề mặt nước có phản xạ/sóng động nhẹ và bờ kè đá hai bên.
- **Cầu 1 (Cầu Nam — tiền cảnh trái):** Cầu vòm nối bờ Tây sang quảng trường/phố cổ phía Nam, có **2 tháp cổng màu cam/terracotta mái chóp xanh ngọc** ở hai đầu cầu.
- **Cầu 2 (Cầu Giữa — trung tâm):** Cầu bắc ngang trước tháp đồng hồ và tòa tháp đôi bờ Tây, kết hợp **giàn thép (steel truss)** ở nhịp giữa cùng **2 tháp cổng màu cam/terracotta mái chóp xanh ngọc** ở hai đầu.
- **Cầu 3 (Cầu Bắc — thượng nguồn):** **Cầu đá 3 vòm** cổ điển bắc qua khúc sông phía Bắc (không có tháp cổng lớn, có lan can/đèn cầu).

#### B. Trung tâm Quảng trường (Bờ Đông)
- **Mặt sân tròn lát gạch đồng tâm:** Quảng trường hình tròn rộng với hoa văn vòng tròn đồng tâm và nan hướng tâm rõ nét.
- **Đài phun nước hoạt cảnh:** Nằm đúng tâm quảng trường tròn, có bồn nước màu xanh ngọc và hiệu ứng tia nước/hạt nước chuyển động liên tục theo thời gian (`delta > 0`).
- **Bậc thang đá bán nguyệt:** Bậc thềm đá uốn cong hình bán nguyệt (kiểu khán đài ngoài trời) ôm phía Bắc–Đông Bắc của quảng trường.
- **Tháp đồng hồ:** Nằm ở rìa Tây quảng trường (nhìn ra Cầu Giữa), thân tháp màu kem/vàng cát, có mặt đồng hồ dễ nhận diện và **mái chóp xanh ngọc**.
- **Khu chợ dù sắc màu:** Tập hợp các quầy chợ/dù che nhiều màu rực rỡ (vàng, cam, đỏ, xanh dương, trắng...) nằm ở rìa Tây Nam quảng trường giữa tháp đồng hồ và dãy phố cổ phía Nam.

#### C. Công trình biểu tượng & Cảnh quan xung quanh
- **Tòa Palazzo hồng phía Bắc:** Khối công trình 3 tầng màu hồng phấn/terracotta sáng, bố cục **đối xứng** đặt ngay phía Bắc bậc thang bán nguyệt, có hàng cột vòm tầng trệt và khối nhấn trung tâm sắc xanh xám.
- **Tòa nhà kem vòng cung phía Đông:** Tòa nhà 3 tầng màu kem/vàng nhạt có mặt tiền **uốn cong theo vòng cung** ôm lấy rìa Đông quảng trường, có hàng vòm tầng trệt.
- **Phố cổ pastel phía Nam (tiền cảnh):** Dãy nhà phố châu Âu nhiều màu pastel (hồng, vàng, xanh mint, cam đất, xanh lam) mái ngói đỏ/cam, trong đó **bắt buộc nhận diện được**:
  - **Cầu vòm vàng nối nhà** (skybridge màu vàng bắc qua con hẻm dẫn vào quảng trường).
  - **Mặt tiền xanh lam cổ điển** (ngôi nhà 3 tầng màu xanh lam/periwinkle với đầu hồi cong và viền cửa trắng nổi bật ở tiền cảnh).
- **Cụm tháp đôi chóp xanh bờ Tây:** Tòa nhà nổi bật bên bờ Tây đối diện Cầu Giữa có **2 tháp nhọn mái xanh ngọc** song song (kèm dãy nhà pastel cong men theo bờ Tây).
- **Vườn rau ô vuông góc Tây Nam:** Khu vườn canh tác chia ô vuông/chữ nhật gọn gàng có luống đất và hàng rau xanh nằm ở góc dưới bên trái (sát bờ sông và phía Nam cụm phố cổ).
- **Quy mô thị trấn & Thiên nhiên bao quanh:**
  - Tổng số tòa nhà `buildingCount >= 75` phân bố hợp lý hai bên bờ sông (phía Tây, trung tâm, phía Đông và cụm dân cư phía Bắc).
  - Tổng số cây `treeCount >= 300` trải dọc bờ sông, công viên, sườn đồi và trục đường.
  - Hệ thống đồi xanh uốn lượn (kèm mảng đồng cỏ/ruộng bậc thang hoặc sườn nho) bao bọc đường chân trời Bắc–Đông–Tây, không để lộ rìa thế giới trống rỗng trong góc nhìn tiêu chuẩn.

---

### 2.3. Cổng 3 — Trải Nghiệm Tham Quan & Điều Khiển (`G3.1` – `G3.4`)

1. **Góc nhìn khởi đầu (`G3.1`):**
   - Mở trang lần đầu phải vào ngay góc nhìn Flycam (index `0`) từ phía Nam–Tây Nam nhìn về Bắc–Đông Bắc, bao quát cùng lúc: khúc sông Tây Nam + vườn rau + Cầu Nam + phố cổ pastel tiền cảnh + quảng trường tròn + tháp đồng hồ + Cầu Giữa + Palazzo hồng + tòa nhà kem vòng cung + Cầu Bắc + dãy đồi xanh phía xa.
2. **Hai chế độ di chuyển (`G3.2` & `G3.3`):**
   - **Chế độ `Orbit/Bay` (`orbit`):** Xoay góc nhìn quanh mục tiêu, zoom in/out, pan mượt mà; có giới hạn không để camera chui xuống dưới mặt đất/mặt nước.
   - **Chế độ `Walk/Đi bộ` (`walk`):** Điều khiển bằng `W/A/S/D` (hoặc phím mũi tên) kết hợp kéo chuột / Pointer Lock để quay đầu nhìn 360°.
   - **Kiểm định bám cao độ mặt cầu (`G3.3`):** Hệ thống tính cao độ mặt đất (`getTerrainHeight` / raycast / bridge deck height query) phải ưu tiên bề mặt sàn cầu khi người chơi đứng trong vùng hình chiếu của bất kỳ cây cầu nào trong 3 cầu. Khi đi bộ từ bờ Đông sang bờ Tây qua cầu, cao độ `camera.position.y` phải tăng/bám liên tục theo mặt cầu (trên mặt nước), tuyệt đối không bị rơi xuống lòng sông hoặc xuyên qua vòm cầu.
3. **6 điểm dịch chuyển nhanh (`G3.4`):**
   - Phải cung cấp cả API `window.__TELEPORT_TO__(index)` (nhận số nguyên `0..5`) và bộ nút UI tương ứng để người dùng bấm chọn.
   - Bộ 6 điểm tham quan chuẩn đề xuất (cho phép tinh chỉnh tọa độ theo hệ trục của scene nhưng phải phủ đúng 6 khu vực):
     - `0`: **Toàn cảnh Flycam** (góc nhìn gốc Nam–Tây Nam, mặc định lúc tải trang)
     - `1`: **Quảng trường Trung tâm & Đài phun nước** (thấy rõ sân gạch đồng tâm, đài phun nước, bậc thang bán nguyệt, Palazzo hồng, tòa nhà kem vòng cung, tháp đồng hồ)
     - `2`: **Cầu Giữa (Giàn thép & Tháp cổng) + Tháp đôi bờ Tây**
     - `3`: **Phố cổ Pastel phía Nam & Khu chợ dù** (thấy rõ cầu vòm vàng nối nhà, mặt tiền xanh lam cổ điển, dù chợ)
     - `4`: **Cầu Đá 3 Vòm phía Bắc & Thung lũng sông**
     - `5`: **Cầu Nam, Vườn rau Tây Nam & Lối đi bộ ven sông**
4. **Đổi ánh sáng giờ nắng (`G3.4`):**
   - UI có bộ chọn giờ nắng / thời điểm trong ngày (tối thiểu 3 mức, ví dụ: **Sáng sớm**, **Chiều nắng [mặc định giống ảnh gốc]**, **Hoàng hôn** — có thể bổ sung **Đêm**).
   - Khi chuyển giờ nắng: vị trí `DirectionalLight` (mặt trời), cường độ/nhiệt độ màu ánh sáng, màu nền bầu trời/sương mù và bóng đổ thay đổi rõ rệt và đồng bộ với `window.__SCENE_STATS__.lightingPreset`.

---

### 2.4. Cổng 4 — Hiệu Năng WebGL cho Perf Demon (`G4.1` – `G4.3`)

- **Bắt buộc Instancing (`G4.1`):** Tối thiểu `4` đối tượng `THREE.InstancedMesh` hoạt động trong scene (`instancedMeshCount >= 4`), ưu tiên gom các nhóm lặp mật độ cao: thân/tán cây xanh, nhà phố lặp hoặc cửa sổ/mái ngói, đèn đường/lan can, dù chợ hoặc luống cây vườn rau.
- **Ngân sách lệnh vẽ (`G4.2`):** Tại góc nhìn toàn cảnh khởi đầu (preset `0`, viewport `1280×720`), `renderer.info.render.calls` (`drawCalls`) phải đạt **`<= 250`**.
  - *Mục tiêu tối ưu khuyến nghị của Perf Demon:* `drawCalls <= 150` để dư biên an toàn khi bổ sung chi tiết.
- **Ngân sách hình học & khung hình (`G4.3` — Soft Target):**
  - Tổng số tam giác hiển thị (`triangles`): mục tiêu `<= 1,500,000` (tối ưu `<= 800,000`).
  - Không rò rỉ bộ nhớ GPU: khi chuyển qua lại giữa 6 preset và đổi giờ nắng 20 lần liên tiếp, số `geometries` và `textures` trong `renderer.info.memory` không tăng vô hạn (biến động `<= 5%`).

---

## 3. Hợp Đồng Telemetry Chuẩn (`window.__SCENE_STATS__` & `window.__TELEPORT_TO__`)

Để Research và Probe có thể chạy đánh giá tự động nhất quán, ứng dụng **bắt buộc** gắn hai giao diện sau lên đối tượng toàn cục `window`:

### 3.1. Schema `window.__SCENE_STATS__`

Cập nhật mỗi khung hình (hoặc ngay khi thay đổi trạng thái) theo cấu trúc JSON sau:

```ts
interface SceneStats {
  /** Bắt buộc === true sau khi toàn bộ scene & frame đầu tiên đã render xong */
  ready: boolean;

  /** Tổng số cầu bắc qua sông — Hard Gate: === 3 */
  bridgeCount: number;

  /** Tổng số tòa nhà trong thị trấn (bao gồm cả tòa nhà trong InstancedMesh nếu có) — Hard Gate: >= 75 */
  buildingCount: number;

  /** Tổng số cây xanh (tính theo số instance thực tế, không phải số mesh) — Hard Gate: >= 300 */
  treeCount: number;

  /** Số lượng THREE.InstancedMesh đang hiện diện trong scene — Hard Gate: >= 4 */
  instancedMeshCount: number;

  /** Số draw calls hiện tại lấy trực tiếp từ renderer.info.render.calls — Hard Gate: <= 250 ở preset 0 */
  drawCalls: number;

  /** Số tam giác hiện tại lấy từ renderer.info.render.triangles */
  triangles: number;

  /** FPS trượt trung bình (moving average 30–60 frames) */
  fps: number;

  /** Chế độ điều khiển hiện tại */
  mode: 'orbit' | 'walk';

  /** Chỉ số điểm tham quan hiện hành (0..5) */
  activePreset: number;

  /** Tên preset ánh sáng giờ nắng hiện hành (vd: 'morning' | 'afternoon' | 'sunset' | 'night') */
  lightingPreset: string;

  /** Tọa độ camera & hướng nhìn hiện tại [x, y, z] để kiểm chứng chuyển động và bám mặt cầu */
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];

  /** Cờ xác nhận sự hiện diện các địa danh trọng yếu (true khi đã tạo và thêm vào scene) */
  landmarks: {
    sCurveRiver: boolean;
    southPortalBridge: boolean;      // Cầu Nam có 2 tháp cổng cam mái xanh ngọc
    middleTrussBridge: boolean;      // Cầu Giữa có giàn thép + 2 tháp cổng cam mái xanh ngọc
    northStoneArchBridge: boolean;   // Cầu đá 3 vòm phía Bắc
    concentricPlaza: boolean;        // Quảng trường tròn lát gạch đồng tâm
    animatedFountain: boolean;       // Đài phun nước có hoạt cảnh
    amphitheaterSteps: boolean;      // Bậc thang đá bán nguyệt
    clockTower: boolean;             // Tháp đồng hồ mái chóp xanh ngọc
    marketUmbrellas: boolean;        // Khu chợ dù sắc màu
    northPinkPalazzo: boolean;       // Tòa Palazzo hồng đối xứng phía Bắc
    eastCurvedCreamBuilding: boolean;// Tòa nhà kem vòng cung phía Đông
    southYellowArchBridge: boolean;  // Cầu vòm vàng nối nhà phố cổ phía Nam
    southClassicBlueFacade: boolean; // Mặt tiền xanh lam cổ điển phía Nam
    westTwinSpireBuilding: boolean;  // Tòa nhà tháp đôi chóp xanh bờ Tây
    southwestGardenPlots: boolean;   // Vườn rau ô vuông góc Tây Nam
    surroundingHills: boolean;       // Đồi xanh bao quanh thung lũng
  };

  /** (Khuyến nghị) Thông số bộ nhớ từ renderer.info.memory */
  memory?: {
    geometries: number;
    textures: number;
  };
}
```

### 3.2. Hàm Dịch Chuyển Nhanh `window.__TELEPORT_TO__(index)`

```ts
/**
 * Dịch chuyển camera tới điểm tham quan thứ `index` (0..5).
 * Trả về true nếu index hợp lệ và đã thực thi, false nếu ngoài phạm vi.
 */
window.__TELEPORT_TO__ = (index: number): boolean => { /* ... */ };
```

> **Lưu ý kiểm định:** Sau khi gọi `window.__TELEPORT_TO__(i)`, `window.__SCENE_STATS__.activePreset` phải cập nhật về `i` và vị trí camera phải tới đúng tọa độ đích (tức thời hoặc hoàn tất chuyển cảnh trong `<= 1.5s`) để script chụp ảnh kiểm chứng từng góc nhìn.

---

## 4. Quy Trình Thực Nghiệm & Báo Cáo Kiểm Định (Empirical Eval Protocol)

### 4.1. Điều kiện chạy chuẩn (Test Harness)
- **Viewport chuẩn:** `1280 × 720`, `devicePixelRatio = 1` (để ổn định phép đo pixel và draw calls).
- **Thời gian khởi động (Warm-up):** Chờ `window.__SCENE_STATS__.ready === true`, sau đó chờ thêm `30` khung hình (`requestAnimationFrame`) trước khi đọc `drawCalls` và chụp ảnh góc nhìn `0`.
- **Chuỗi kịch bản đo tự động (Eval Suite):**
  1. **Phase 1 — Boot & Hard WebGL Check:** Kiểm tra `G1.1`–`G1.4` và đọc snapshot `window.__SCENE_STATS__` tại preset `0`.
  2. **Phase 2 — Landmark & Multi-angle Visual Capture:** Lần lượt gọi `window.__TELEPORT_TO__(0)` đến `window.__TELEPORT_TO__(5)`, chờ camera ổn định, chụp 6 ảnh nghiệm thu và xác minh `landmarks.*`, `bridgeCount`, `buildingCount`, `treeCount`. Chụp 2 frame cách nhau `500ms` tại preset `1` để kiểm chứng hoạt cảnh đài phun nước.
  3. **Phase 3 — Navigation & Bridge Walk Test:** Chuyển sang chế độ `walk`, đặt/di chuyển người chơi lên lối vào một cây cầu và giữ phím tiến (`W`) đi qua nhịp cầu; ghi log chuỗi `cameraPosition` để chứng minh cao độ bám đúng mặt cầu (`G3.3`), sau đó chuyển lại `orbit`.
  4. **Phase 4 — Lighting Preset Test:** Chuyển đổi qua từng preset giờ nắng trên UI; xác nhận `lightingPreset` đổi giá trị và độ sáng/tông màu khung hình thay đổi thực tế.
  5. **Phase 5 — Performance & Stability Check:** Trở về preset `0`, lấy mẫu `drawCalls`, `triangles`, `instancedMeshCount`, `fps` trên cỡ mẫu `N = 60` frames (ghi rõ môi trường phần cứng GPU hay phần mềm SwiftShader).

### 4.2. Quy tắc Phân Định Kết Quả (Gate Verdict)
- **`PASS`:** 100% Hard Gates (`G1.1`–`G1.4`, `G2.1`–`G2.4`, `G3.1`–`G3.4`, `G4.1`–`G4.2`) đều đạt ngưỡng định lượng và có ảnh chụp + telemetry kiểm chứng thực tế.
- **`GATE BLOCKED`:** Bất kỳ Hard Gate nào thất bại, hoặc thiếu `window.__SCENE_STATS__` / `window.__TELEPORT_TO__`, hoặc thiếu bằng chứng đo thực tế trên trình duyệt có WebGL.

### 4.3. Mẫu Bảng Báo Cáo Nghiệm Thu (Baseline vs Kết Quả Đo)

Mọi lần chạy kiểm định của **Probe / Perf Demon / Research** báo cáo về **Researcher** phải điền đủ bảng chuẩn sau:

| Chỉ số / Gate | Ngưỡng Baseline (Yêu cầu) | Kết quả đo thực tế | Cỡ mẫu / Điều kiện chạy | Trạng thái |
| :--- | :--- | :--- | :--- | :---: |
| Uncaught JS / Shader Errors (`G1.1`, `G1.2`) | `0` / `0` | *(chưa đo)* | 1 phiên full suite, 1280×720 | PENDING |
| Canvas Non-blank (`G1.3`) | `lumaStdDev >= 15`, `buckets >= 24` | *(chưa đo)* | Preset `0` sau 30 frames | PENDING |
| Telemetry Ready (`G1.4`) | `ready === true` (`<= 15s`) | *(chưa đo)* | Boot từ cold load | PENDING |
| `bridgeCount` (`G2.1`) | `=== 3` | *(chưa đo)* | `window.__SCENE_STATS__` | PENDING |
| `buildingCount` (`G2.4`) | `>= 75` | *(chưa đo)* | `window.__SCENE_STATS__` | PENDING |
| `treeCount` (`G2.4`) | `>= 300` | *(chưa đo)* | `window.__SCENE_STATS__` | PENDING |
| Landmarks Visual Audit (`G2.1`–`G2.3`) | Đủ 16/16 địa danh khớp ảnh gốc | *(chưa đo)* | 6 ảnh chụp preset `0..5` | PENDING |
| Navigation Orbit ↔ Walk + Bridge Height (`G3.1`–`G3.3`) | Chuyển mượt, bám mặt cầu | *(chưa đo)* | Trace `cameraPosition` qua cầu | PENDING |
| Teleport 6 điểm + Đổi giờ nắng (`G3.4`) | `0..5` hoạt động + đổi ánh sáng | *(chưa đo)* | Test từng preset + UI click | PENDING |
| `instancedMeshCount` (`G4.1`) | `>= 4` | *(chưa đo)* | `window.__SCENE_STATS__` | PENDING |
| `drawCalls` toàn cảnh (`G4.2`) | `<= 250` | *(chưa đo)* | Trung vị `N = 60` frames, preset `0` | PENDING |
| `triangles` & `fps` (`G4.3` — Soft) | `<= 1.5M` tris / `>= 30 FPS` | *(chưa đo)* | `N = 60` frames (ghi rõ GPU/SwiftShader) | PENDING |

**Kết luận Gatekeeper (Epic `#1`):** `PASS` (đã nghiệm thu thực tế tại `docs/EVAL_REPORT.md` — 14/14 Hard Gates + 1/1 Soft Gate đạt ngưỡng, merge vào `main` tại commit `488a3fb`).

---

## 5. Epic `#2` — Cổng Kiểm Định Chi Tiết Anime World 3D (`G5.1` – `G5.6`)

> **Phạm vi áp dụng:** Nhánh `feat/anime-world-detail-upgrade` (tách từ `main` `488a3fb`), tham chiếu trực tiếp bộ kỹ năng `anime-world-3d.skill` (`SKILL.md`, `references/video-specs.md`, `assets/starter/src/*.ts`).  
> **Nguyên tắc không suy thoái (Zero-Regression Policy):** Nhóm cổng **`G5.1`–`G5.6`** chạy **song hành** với toàn bộ 14 Hard Gates (`G1.1`–`G4.2`) + 1 Soft Gate (`G4.3`) của Epic `#1`. Mọi nâng cấp shader/hình học anime không được phá vỡ kiến trúc Native ES Module (`importmap` Three.js `0.165.0`, không bundler/build), tổng dung lượng repo `< 5 MB`, `0` tham chiếu storage/network ngoài sandbox, `16/16` địa danh, `3` cầu, `100` công trình, chế độ `Orbit ↔ Walk` bám cầu và `4` khung giờ nắng.

### 5.1. Bảng Tổng Hợp Cổng Kiểm Định Nhóm `G5` (Anime World 3D Detail Gates)

| Mã Gate | Nhóm | Chỉ tiêu kiểm định | Điều kiện PASS (Ngưỡng định lượng) | Mức độ | Cách đo thực nghiệm |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **G5.1** | Shader & Colorspace | Biên dịch GLSL, Linear Colorspace & Đồng bộ 4 buổi | `0` lỗi biên dịch/link GLSL; `gl.getError() === 0`; `consoleErrors === 0`; `webglcontextlost === 0`; tuân thủ luật cứng (`discard` chỉ trong `FRAG`, mọi màu hex qua `THREE.Color` + `#include <colorspace_fragment>`); không NaN/chớp đen khi đổi 4 buổi (`morning`/`afternoon`/`sunset`/`night`) | **Hard (P0)** | Static audit mã GLSL + Headless WebGL hook (`console`, `pageerror`, `gl.getError()`) qua toàn bộ 4 khung giờ nắng |
| **G5.2** | Mật độ Chi tiết Anime | Định lượng thực thể Anime trong `animeUpgrade` | `grassClumpCount >= 4000`; `clusterTreeCount >= 40` (tổng `treeCount >= 300`); `goldenTreeCount >= 12`; `mossyBoulderCount >= 35`; `wildflowerCount >= 400`; `distantMountainLayerCount >= 3`; `analyticParticleCount >= 200`; `proceduralClouds === true` | **Hard (P0)** | Đọc `window.__SCENE_STATS__.animeUpgrade` + kiểm tra trực tiếp `instanceCount`/mesh thực trong scene graph + đối chiếu ảnh chụp cận & trung cảnh |
| **G5.3** | Mask Không Xâm Lấn | Chống cỏ & đá mọc đè sông, quảng trường, cầu, đường | `0` bụi cỏ và `0` tảng đá rơi vào: (a) lòng sông (`bankDist < 0`), (b) Quảng trường Tròn gạch đồng tâm (`r < 25.5m`), (c) mặt sàn & đường dẫn 3 cây cầu; không xâm lấn lộ liễu lên bậc thang bán nguyệt, mặt đường nhựa và footprint 100 tòa nhà | **Hard (P0)** | Kiểm tra toán học toàn bộ tọa độ instance cỏ (`iData`) và đá (`boulder` matrices) đối chiếu hàm `queryRiver`/`queryBridges`/bán kính `25.5m` + kiểm định ảnh chụp góc nhìn `1`, `2`, `3`, `4`, `5` |
| **G5.4** | Tính Tất Định (`?t=8`) | Đóng băng thời gian tái lập được để so sánh pixel | Mở `?t=8` cho `animeUpgrade.frozenTime === 8`; 2 ảnh chụp cách nhau `400 ms` tại preset `0` (`1280×720`, `dpr = 1`) có **`meanAbsRGBDiff < 0.5`**; URL không có `?t=` cho `frozenTime === null` và vẫn hoạt cảnh bình thường | **Hard (P0)** | Mở trang kèm `?t=8`, chờ `ready === true` + 30 frames, chụp `frameA` và `frameB` cách `400 ms`, tính sai khác tuyệt đối RGB trung bình trên toàn bộ `1280×720` pixel |
| **G5.5** | Sóng Mọc `uWave` & Quầng Sáng | API/HUD phát lại sóng từ `(0,0,0)` & chống cháy trắng | Tồn tại `window.__TRIGGER_WAVE__()` + nút/phím HUD phát lại sóng lan từ `(0,0,0)`; `waveRadius` tăng đơn điệu từ gần `0` tới vượt toàn bộ bán kính thế giới và hoàn tất mở trọn `100%` cảnh (`waveComplete === true`, `waveActive === false`, không cắt sót vật thể); khi hoàn tất không bị cháy trắng (`clippedWhiteRatio <= 0.08`) | **Hard (P0)** | Gọi `window.__TRIGGER_WAVE__()` (và click nút HUD), lấy mẫu `waveRadius`/`waveActive` + chụp ảnh tại 3 mốc (đầu/giữa/xong); đo `meanAbsRGBDiff >= 5.0` giữa mốc sóng và mốc xong; đo tỷ lệ pixel `R,G,B >= 252` |
| **G5.6** | Hiệu năng, Mobile & Zero-Regression | Ngân sách WebGL chặt, co Mobile, `0%` rò rỉ VRAM & 14 cổng gốc | `drawCalls <= 180` (mục tiêu Perf Demon `<= 65`) và `triangles <= 350,000` trên cả 6 preset `0..5`; `fps >= 30` trên GPU thực (mục tiêu `>= 60 FPS` ở `1280×720`); `0%` rò rỉ VRAM (`geometries`/`textures` không đổi sau 20 chu kỳ stress); mobile viewport (`<= 768px`, `dpr = 2`) có `pixelRatio <= 1.5` & co mật độ cỏ; **14/14 Hard Gates gốc (`G1.1`–`G4.2`) vẫn `PASS`** (gồm `16/16` địa danh & đi bộ qua cầu `G3.3`), repo `< 5 MB` | **Hard (P0)** | Chạy full regression suite 6 preset + stress test 20 chu kỳ + mô phỏng mobile viewport (`390×844`, `dpr = 2`) + kiểm tra đi bộ qua Cầu Trung Tâm (`G3.3`) |

---

### 5.2. Chi Tiết Phương Pháp Đo & Điều Kiện Chặn Cổng (`G5.1` – `G5.6`)

#### 1. `G5.1` — An toàn GLSL, Colorspace & Cel-Shading Đa Khung Giờ
- **Kiểm tra tĩnh mã nguồn (Static Shader Audit):**
  - Mọi shader dùng sóng mọc `uWave` hoặc alpha cutout lá phải đặt `discard` **chỉ trong `FRAG` / `fragmentShader`**, tuyệt đối không khai báo trong khối `COMMON` dùng chung cho vertex shader.
  - Mọi mã màu hex truyền vào GLSL (cỏ `#6CAD42/#AAD152/#4B8033`, đất `#DAC388/#ECDAA2`, vỏ cây `#6E5A48/#9E866B`, tán lá `#5E9E37`, cây vàng thu `#C9A227`, đá `#9B9F9F/#CDC3AD`, rêu `#4B8033/#88B64C`, hoa dại...) phải chuyển đổi qua `new THREE.Color(hex)` ra không gian màu Linear (hoặc truyền uniform `THREE.Color`) và mọi `ShaderMaterial` xuất màu hiển thị đều kết thúc bằng `#include <colorspace_fragment>`.
- **Kiểm tra động trên WebGL Runtime:**
  - Chạy lần lượt 4 preset ánh sáng (`morning`, `afternoon`, `sunset`, `night`) thông qua `window.__SET_TIME_OF_DAY__()` và UI: xác nhận `0` thông báo `Shader Error` / `INVALID_OPERATION` / `gl.getError() !== 0`, vùng bóng đổ giữ sắc thái xanh lam vẽ tay (`uShade` thích ứng theo giờ nắng, không pha đen bết) và mây tích FBM trên vòm trời đổi sắc mượt theo khung giờ.

#### 2. `G5.2` — Định lượng Hệ thống Chi tiết Anime & Cấu trúc 3 Lớp Gần–Giữa–Xa
- **Ngưỡng bắt buộc trong `window.__SCENE_STATS__.animeUpgrade` (desktop `1280×720`):**
  - `grassClumpCount >= 4000`: Cỏ dạng khóm sinh bằng `InstancedBufferGeometry`, bố cục góc vàng (`a = b * 2.399 + 0.4`, `r ∝ sqrt((b + 0.35) / blades)`), uốn gió bậc hai `t²` (`t = 0` ở gốc, `t = 1` ở ngọn).
  - `clusterTreeCount >= 40`: Cây anime thân cành phân nhánh có vỏ vân dọc và tán `11` cụm lá dùng pháp tuyến giả hướng tâm cụm (`aClusterNormal` / `aN`) giúp khối tán tròn mượt, không lốm đốm nhiễu; vẫn bảo toàn tổng `treeCount >= 300` (cho phép LOD nhẹ hơn cho rừng đồi xa `r > 165m` để bảo vệ ngân sách tam giác).
  - `goldenTreeCount >= 12`: Cây tán vàng thu điểm nhấn (`#C9A227`) nhìn rõ trên khung hình toàn cảnh và ven sông/quảng trường.
  - `mossyBoulderCount >= 35`: Đá tảng `Icosahedron` gọt mặt phẳng kèm hiệu ứng bong lớp (flake) / vết nứt và rêu xanh chỉ phủ lên các mặt hướng lên trên (`smoothstep(0.46, 0.62, look)`).
  - `wildflowerCount >= 400`: Khóm hoa dại (trắng/vàng/lam) điểm xuyết trong thảm cỏ (kèm báo cáo thêm `bushCount` và `mushroomCount` cho lớp sinh thái Gần–Giữa).
  - `distantMountainLayerCount >= 3`: Tối thiểu `3` lớp núi/đồi xa nhạt dần theo sương khí quyển tạo chiều sâu rõ rệt cho đường chân trời.
  - `analyticParticleCount >= 200`: Hệ hạt giải tích tính trực tiếp trên GPU theo công thức lực cản & trọng lực (`drag = 1.3`, `g = -5.5`, `q = (1 - exp(-k*age))/k`, `p = from + go*q + (0, g*(age - q)/k, 0)`) gồm hạt sao 4 cánh và lá bay; có thể tua tới/lui tức thời theo `uTime`.
  - `proceduralClouds === true`: Vòm trời mây tích FBM đa tần số trôi động theo `uTime`.
- **Chống báo cáo giả (Telemetry Integrity Check):** Script kiểm định phải đối chiếu các con số trong `window.__SCENE_STATS__.animeUpgrade` với đối tượng hình học thực trong scene hoặc xác nhận biến thiên thị giác thực tế trên ảnh chụp ở các góc nhìn `0..5`.

#### 3. `G5.3` — Kiểm định Mask Không Xâm Lấn (Spatial Non-Intrusion)
- **Tác nhân bị kiểm tra:** Toàn bộ vị trí khóm cỏ (`grass`), hoa dại (`wildflower`) và tảng đá rêu (`mossyBoulder`).
- **4 vùng cấm xâm lấn cứng (Hard Exclusion Zones):**
  1. **Lòng sông chữ S:** Tại mọi điểm `(x, z)` có `riverSystem.queryRiver(x, z).bankDist < 0` (nằm trong mặt nước sông, `dist < halfWidth`) → **tỷ lệ xâm lấn bắt buộc `0%`** (`0` cỏ, `0` đá).
  2. **Sân gạch đồng tâm Quảng trường Tròn:** Trong hình tròn tâm `(0, 0)` bán kính `r < 25.5m` (bao gồm đài phun nước trung tâm) → **`0` cỏ, `0` đá**.
  3. **Mặt sàn & đường dẫn 3 cây cầu:** Mọi điểm `(x, z)` mà `bridgesSystem.queryBridges(x, z).onBridge === true` (Cầu Nam `[-92, 58]`, Cầu Trung Tâm `[-54, -8]`, Cầu Đá Bắc `[-34, -95]`) → **`0` cỏ, `0` đá**.
  4. **Hạ tầng đô thị & kiến trúc:** Bậc thang đá bán nguyệt (`r = 26..39m`, góc `-112°..+20°`), mặt đường nhựa và footprint `100` công trình (`placedFootprints`) không có khóm cỏ/tảng đá xuyên cắt phá vỡ thẩm mỹ khi soi ở preset `1`, `2`, `3`, `4`, `5`.
- **Tính đồng bộ JS ↔ GLSL:** Hàm mask nền đất/lối mòn/bờ sông trong shader địa hình (`terrain.js`) và logic rải instance cỏ/đá (`animeGrassAndFlowers.js`, `animeRocksAndDistantHills.js`) phải dùng chung tham số vùng cấm để tránh hiện tượng cỏ mọc trên phần nền đã tô đất/gạch hoặc để khoảng trống lệch biên bất thường.

#### 4. `G5.4` — Tính Tất Định của Tham số `?t=8` (Deterministic Time Freeze)
- **Yêu cầu URL query:** Khi tải `index.html?t=8` (và tổng quát `?t=<so_thuc_khong_am>`):
  - `window.__SCENE_STATS__.animeUpgrade.frozenTime === 8`.
  - Mọi bộ đếm thời gian (`uTime` trong `animeAir`, mặt nước, mây FBM, gió cỏ `t²`, hạt giải tích, đài phun nước, xe cộ, người đi bộ) đều đọc giá trị cố định `t = 8.0` thay vì cộng dồn `clock.getDelta()`.
  - Tại `t = 8.0`, sóng mọc thế giới `uWave` phải đã mở xong hoặc đạt biên đủ bao trọn toàn cảnh để khung hình chụp so sánh hiển thị đầy đủ 100% thị trấn.
- **Công thức đo sai khác điểm ảnh (Pixel Determinism Test):**
  - Đợi `ready === true` và render ổn định `>= 30` frames ở preset `0` (`1280×720`, `dpr = 1`).
  - Chụp ảnh PNG/RGBA `A`, đợi `400 ms`, chụp ảnh PNG/RGBA `B`.
  - Tính:
    $$\text{meanAbsRGBDiff} = \frac{1}{3 \cdot W \cdot H} \sum_{i=1}^{W \cdot H} \left(|R_{A,i} - R_{B,i}| + |G_{A,i} - G_{B,i}| + |B_{A,i} - B_{B,i}|\right)$$
  - **Ngưỡng PASS:** `meanAbsRGBDiff < 0.5` (thang `0..255`).
- **Kiểm tra đối chứng chế độ thời gian thực:** Khi mở URL mặc định (không có `?t=`), `frozenTime === null`, và 2 ảnh cách nhau `500 ms` tại preset `1` phải có biến thiên pixel thực tế (`changedPixels > 0`) chứng minh hoạt cảnh vẫn chạy bình thường.

#### 5. `G5.5` — Kiểm định Hiệu ứng Sóng Mọc Thế Giới `uWave` & Quầng Sáng Nhẹ
- **Giao diện kích hoạt bắt buộc:**
  - Hàm toàn cục `window.__TRIGGER_WAVE__()` trả về `{ ok: true, waveRadius: number, waveActive: boolean }`.
  - Nút điều khiển trên HUD (và/hoặc phím tắt ghi chú rõ trên HUD) cho phép người dùng bấm phát lại sóng mà không cần reload trang.
- **Kịch bản đo 3 mốc của `uWave`:**
  1. **Tâm phát sóng:** Sóng lan dạng hình tròn từ tâm Đài phun nước `(0, 0, 0)` (công thức `d = length(w.xz)`).
  2. **Mốc đang lan (`t_mid` sau kích hoạt `0.2s..1.2s`):** `animeUpgrade.waveActive === true`, `waveRadius` tăng đơn điệu giữa 2 lần đọc cách nhau `250 ms`; ảnh chụp mốc giữa có `meanAbsRGBDiff >= 5.0` so với ảnh hoàn tất và thấy rõ ranh giới lan tỏa + vành mép phát sáng mềm.
  3. **Mốc kết thúc (`<= 8s` sau kích hoạt):** `animeUpgrade.waveActive === false`, `animeUpgrade.waveComplete === true`, `waveRadius >= 500` (hoặc vượt bán kính render xa nhất của thế giới), khôi phục đầy đủ `100%` cảnh (địa hình, công trình, cỏ, cây, đá, núi xa, bầu trời).
- **Kiểm định chống cháy trắng (Anti-Blowout):**
  - Ở trạng thái hiển thị bình thường (`afternoon`, `waveComplete === true`, preset `0`), tỷ lệ pixel có `R >= 252 && G >= 252 && B >= 252` phải `<= 8%` tổng khung hình (đảm bảo quầng sáng nhẹ/hạt sao tạo cảm giác trong trẻo, không làm cháy trắng tường pastel hay bầu trời).

#### 6. `G5.6` — Ngân sách Hiệu năng Nâng Cao, Co Mobile & 0% Suy Thoái Epic `#1`
- **Ngân sách Desktop chuẩn (`1280×720`, `dpr = 1`, đo trung vị `N = 60` frames trên từng preset `0..5`):**
  - `drawCalls <= 180` (**Hard P0**; *mục tiêu tối ưu của Perf Demon: `<= 65`*).
  - `triangles <= 350,000` (**Hard P0**).
  - `fps >= 30` trên GPU phần cứng (**Hard P0**; *mục tiêu `>= 60 FPS` ở `1280×720` và `60 FPS` ở `1080p` trên máy đích*). Trên máy chỉ có phần mềm SwiftShader CPU, không đánh rớt FPS nhưng bắt buộc ghi rõ nhãn môi trường và vẫn kiểm định cứng `drawCalls`, `triangles`, `VRAM`.
- **Kiểm định Rò rỉ Bộ nhớ GPU (20-Cycle Stress Test):**
  - Chạy liên tiếp `20` chu kỳ gồm: chuyển preset `0 → 5`, chuyển `morning → afternoon → sunset → night`, và gọi `window.__TRIGGER_WAVE__()`.
  - So sánh `renderer.info.memory.geometries` và `renderer.info.memory.textures` sau chu kỳ `1` (warmed-up) và sau chu kỳ `20`: **bắt buộc biến động `0%`** (`deltaGeometries === 0`, `deltaTextures === 0`).
- **Kiểm định Co Mật độ Mobile (`<= 768px`, ví dụ `390×844`, `devicePixelRatio = 2`):**
  - `renderer.getPixelRatio() <= 1.5` (hoặc được báo cáo rõ trong `window.__SCENE_STATS__.animeUpgrade.effectivePixelRatio <= 1.5`).
  - Mật độ cỏ tự động giảm so với desktop (`mobileGrassClumpCount < desktopGrassClumpCount`, vẫn giữ hình ảnh mượt và không lỗi shader/layout).
- **Bảo toàn kiến trúc & 14/14 Hard Gates gốc:**
  - Chạy lại trọn bộ `G1.1`–`G4.2` (bao gồm `16/16` địa danh, `bridges === 3`, `buildings >= 75` [baseline `100`], `trees >= 300`, đi bộ qua Cầu Trung Tâm đạt `y >= bridgeDeckY + eyeHeight - 0.35`, `window.__TELEPORT_TO__(99)` trả `ok: false`).
  - Kiểm tra dung lượng toàn bộ repo `< 5 MB` (không commit ảnh chụp test/binary thừa vào repo), `0` bundler/build step, `0` gọi `localStorage`/`sessionStorage`/network ngoài sandbox.

---

### 5.3. Mở Rộng Hợp Đồng Telemetry Cho Epic `#2` (Tương Thích Ngược 100%)

Toàn bộ thuộc tính cấp 1 của `window.__SCENE_STATS__` (Mục 3.1) **giữ nguyên 100%**. Bổ sung nhánh con `animeUpgrade` và hàm `window.__TRIGGER_WAVE__()`:

```ts
interface AnimeUpgradeStats {
  /** Số khóm cỏ góc vàng InstancedBufferGeometry hiện hoạt — Hard Gate desktop: >= 4000 */
  grassClumpCount: number;

  /** Số cây anime thân cành vỏ vân dọc + tán 11 cụm pháp tuyến giả — Hard Gate: >= 40 */
  clusterTreeCount: number;

  /** Số cây tán vàng thu điểm nhấn (#C9A227) — Hard Gate: >= 12 */
  goldenTreeCount: number;

  /** Số tảng đá Icosahedron gọt mặt phẳng + flake + rêu mặt trên — Hard Gate: >= 35 */
  mossyBoulderCount: number;

  /** Số khóm hoa dại (trắng/vàng/lam) trong thảm cỏ — Hard Gate: >= 400 */
  wildflowerCount: number;

  /** (Khuyến nghị) Số bụi cây cụm lá & nấm ven đá/gốc cây cho lớp Gần–Giữa */
  bushCount?: number;
  mushroomCount?: number;

  /** Số lớp dãy núi xa nhiều tầng mờ sương — Hard Gate: >= 3 */
  distantMountainLayerCount: number;

  /** Tổng số hạt giải tích (drag=1.3, g=-5.5: sao 4 cánh + lá bay) — Hard Gate: >= 200 */
  analyticParticleCount: number;

  /** Xác nhận vòm trời mây tích FBM động đang bật — Hard Gate: === true */
  proceduralClouds: boolean;

  /** Trạng thái sóng mọc thế giới uWave lan từ (0, 0, 0) */
  waveRadius: number;
  waveActive: boolean;
  waveComplete: boolean;

  /** Giá trị ?t=<seconds> đang đóng băng (number) hoặc null nếu chạy thời gian thực */
  frozenTime: number | null;

  /** (Khuyến nghị cho G5.6 Mobile Check) Pixel ratio thực tế & cờ co mật độ mobile */
  effectivePixelRatio?: number;
  mobileReduced?: boolean;

  /** (Khuyến nghị cho G5.3 Automated Mask Check) Số vi phạm vùng cấm tự kiểm khi khởi tạo — phải === 0 */
  maskViolations?: {
    river: number;
    plaza: number;
    bridges: number;
  };
}

// Gắn vào window.__SCENE_STATS__.animeUpgrade
// Và bổ sung API phát lại sóng mọc thế giới:
window.__TRIGGER_WAVE__ = (): { ok: boolean; waveRadius: number; waveActive: boolean } => { /* ... */ };
```

---

### 5.4. Quy Trình Thực Nghiệm Mở Rộng (Phase 6 — Anime Upgrade Eval Suite)

Bổ sung **Phase 6** nối tiếp Phase 1–5 (Mục 4.1) khi nghiệm thu nhánh `feat/anime-world-detail-upgrade`:
1. **Phase 6A — Static GLSL & Repo Hygiene Audit (`G5.1`, `G5.6`):** Quét toàn bộ file `src/**/*.js` xác minh `discard` chỉ nằm trong `FRAG`/`fragmentShader`, `#include <colorspace_fragment>` có mặt trong mọi `ShaderMaterial` xuất màu, `0` `localStorage`/`sessionStorage`, dung lượng repo `< 5 MB`.
2. **Phase 6B — Deterministic `?t=8` Capture (`G5.4`, `G5.2`):** Mở `index.html?t=8` (`1280×720`, `dpr = 1`), xác minh `frozenTime === 8`, chụp 2 frame cách `400 ms` đo `meanAbsRGBDiff < 0.5`; đọc trọn bộ `window.__SCENE_STATS__.animeUpgrade` và chụp 6 góc nhìn chuẩn `0..5` lưu ngoài repo để đối chiếu thị giác với `starter-output.png` và `tree.png`.
3. **Phase 6C — Spatial Non-Intrusion Verification (`G5.3`):** Kiểm tra toàn bộ tọa độ cỏ & đá không vi phạm lòng sông (`bankDist < 0`), sân gạch Quảng trường Tròn (`r < 25.5m`), mặt sàn 3 cây cầu (`queryBridges.onBridge`) và soi cận cảnh tại preset `1`–`5`.
4. **Phase 6D — World Wave `uWave` & Lighting Cycle (`G5.5`, `G5.1`):** Mở URL không có `?t=`, gọi `window.__TRIGGER_WAVE__()` (và bấm nút HUD), ghi nhận chuỗi `waveRadius`/`waveActive` tại 3 mốc (đầu/giữa/xong), chụp kiểm chứng, đo tỷ lệ pixel cháy trắng `<= 8%`; chuyển đủ 4 buổi ánh sáng (`morning`, `afternoon`, `sunset`, `night`) kiểm tra `gl.getError() === 0`.
5. **Phase 6E — 20-Cycle Stress, Mobile Viewport & Full Epic `#1` Regression (`G5.6`, `G1.1`–`G4.3`):** Chạy 20 chu kỳ stress xác nhận `0%` rò rỉ `geometries`/`textures`; mở viewport mobile `390×844` (`dpr = 2`) xác nhận `pixelRatio <= 1.5` & co mật độ cỏ; chạy lại đủ bài kiểm định đi bộ qua Cầu Trung Tâm (`G3.3`) và `16/16` địa danh (`G2.1`–`G2.4`).

---

### 5.5. Bảng So Sánh Baseline Epic `#1` (`488a3fb`) vs Ngưỡng & Kết Quả Đo Epic `#2` (`#2.6`)

Mọi báo cáo nghiệm thu cho **Epic `#2`** gửi về **Researcher** phải điền đủ bảng đối chứng sau (so sánh trực tiếp với số liệu đo thực tế đã chốt của Epic `#1` trên GPU `AMD Radeon(TM) Graphics D3D11`, `1280×720`, `dpr = 1`):

| Chỉ số / Gate | Baseline Epic `#1` (`488a3fb` đo thực) | Ngưỡng PASS Epic `#2` (Yêu cầu) | Kết quả đo Epic `#2` | Cỡ mẫu / Điều kiện chạy | Trạng thái |
| :--- | :--- | :--- | :--- | :--- | :---: |
| GLSL / Colorspace / 4 buổi (`G5.1`, `G1.1`–`G1.2`) | `0` JS/shader err; `gl.getError()===0` | `0` shader/JS err, đúng luật `FRAG` + `colorspace_fragment`, `4/4` buổi sạch | *(chưa đo)* | Static audit + 4 buổi nắng, `1280×720` | PENDING |
| Cỏ góc vàng `grassClumpCount` (`G5.2`) | `0` (chưa có) | `>= 4,000` khóm (`2.399 rad`, uốn gió `t²`) | *(chưa đo)* | `animeUpgrade.grassClumpCount`, desktop | PENDING |
| Cây 11 cụm & Cây vàng thu (`G5.2`, `G2.4`) | `437` cây cơ bản (`0` cụm / `0` vàng thu) | `clusterTreeCount >= 40`, `goldenTreeCount >= 12`, tổng `treeCount >= 300` | *(chưa đo)* | `window.__SCENE_STATS__` + ảnh `0..5` | PENDING |
| Đá gọt rêu & Hoa/Bụi/Nấm/Núi xa (`G5.2`) | `0` đá rêu / `0` hoa dại / `0` lớp núi xa | `mossyBoulder >= 35`, `wildflower >= 400`, `distantMountainLayer >= 3` | *(chưa đo)* | `window.__SCENE_STATS__.animeUpgrade` | PENDING |
| Hạt giải tích & Mây tích FBM (`G5.2`) | `0` hạt giải tích / bầu trời gradient phẳng | `analyticParticleCount >= 200`, `proceduralClouds === true` | *(chưa đo)* | `window.__SCENE_STATS__.animeUpgrade` | PENDING |
| Mask không xâm lấn sông/quảng trường/cầu (`G5.3`) | N/A (chưa có cỏ/đá) | `0` vi phạm lòng sông, `r < 25.5m` quảng trường, 3 mặt cầu | *(chưa đo)* | Kiểm tọa độ instance + ảnh `1..5` | PENDING |
| Đóng băng thời gian `?t=8` (`G5.4`) | N/A (chưa hỗ trợ) | `frozenTime === 8`, `meanAbsRGBDiff < 0.5` (2 frame cách `400 ms`) | *(chưa đo)* | `index.html?t=8`, preset `0`, `1280×720` | PENDING |
| Sóng mọc `uWave` & chống cháy trắng (`G5.5`) | N/A (chưa có) | `__TRIGGER_WAVE__()` + HUD chạy đủ 3 mốc, mở `100%` cảnh, `whiteClip <= 8%` | *(chưa đo)* | Trace `uWave` + 3 ảnh + histogram | PENDING |
| `drawCalls` & `triangles` (`G5.6`, `G4.2`–`G4.3`) | `28–38` calls; `132,360–142,684` tris | `drawCalls <= 180` (mục tiêu `<= 65`); `triangles <= 350,000` | *(chưa đo)* | Trung vị `N = 60` frames, preset `0..5` | PENDING |
| `fps`, Stress 20 chu kỳ & Mobile (`G5.6`) | `137–165 FPS` (`6.10 ms`); `geoms 36→36`, `tex 7→7` (`0%` leak) | `>= 30 FPS` (mục tiêu `60+ FPS`); `0%` rò rỉ VRAM; mobile `dpr <= 1.5` & co cỏ | *(chưa đo)* | `N = 60` frames + 20 chu kỳ + `390×844` | PENDING |
| Zero-Regression 14 cổng gốc (`G5.6`, `G1.1`–`G4.2`) | `14/14` Hard Gates `PASS` (`16/16` địa danh, cầu `4.54m`, repo `607.6 KB`) | `14/14` Hard Gates gốc `PASS`, repo `< 5 MB`, `0` bundler/storage ngoài | *(chưa đo)* | Full Epic `#1` regression suite | PENDING |

**Kết luận Gatekeeper (Epic `#2`):** `PENDING` (chờ bản triển khai `#2.1`–`#2.5` trên nhánh `feat/anime-world-detail-upgrade` để chạy kiểm định `#2.6` và chốt `PASS` hoặc `GATE BLOCKED`).
