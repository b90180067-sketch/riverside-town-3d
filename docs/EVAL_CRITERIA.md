# Tiêu Chí Nghiệm Thu Thực Nghiệm — Riverside Town 3D (Three.js)

> **Vai trò tài liệu:** Cổng kiểm định định lượng (Empirical Eval Gatekeeper) do **Research** ban hành làm chuẩn nghiệm thu duy nhất cho toàn dự án `riverside-town-3d`.  
> **Đối tượng áp dụng:** Executor / Forge (triển khai), Perf Demon (tối ưu hiệu năng), Probe & Research (kiểm thử thực nghiệm), Engineering Manager & Lander (quyết định merge).  
> **Nguyên tắc cổng chất lượng:** Mọi **Hard Gate (`P0`)** bắt buộc phải đạt `PASS` bằng phép đo thực tế (không suy đoán, không chấp nhận tự báo cáo thiếu bằng chứng). Chỉ cần `>= 1` Hard Gate không đạt, trạng thái kết luận là **`GATE BLOCKED`**.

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

**Kết luận Gatekeeper:** `PENDING` (chờ bản dựng thực tế để thực thi kiểm định và chốt `PASS` hoặc `GATE BLOCKED`).
