# Backlog & Theo dõi Issue — Cảnh 3D Thị trấn Bên Sông (Three.js)

> **Cổng kiểm soát (Claim Gate):** Backlog (trực thuộc Researcher)  
> **Trạng thái cổng:** `CLAIMED` — Đã phân loại, lọc trùng lặp và mở khóa triển khai  
> **Nhánh làm việc (Working Branch):** `feat/riverside-town-3d`  
> **Quy tắc bảo vệ nhánh `main`:** Nghiêm cấm push/merge trực tiếp vào `main`. Mọi thay đổi phải đi qua PR trên `feat/riverside-town-3d` qua nhánh Engineering (Engineering Manager review + Perf Demon tối ưu + Research eval xanh). **Chỉ duy nhất Lander được phép merge vào `main`** sau khi toàn bộ tiêu chí kiểm định đạt chuẩn.

---

## Issue chính `#1` — Tái hiện cảnh 3D Thị trấn Bên Sông bằng Three.js có thể tự do tham quan

| Thuộc tính | Giá trị |
| :--- | :--- |
| **ID** | `#1` |
| **Trạng thái** | `CLAIMED` |
| **Loại / Nhãn** | `feature`, `3d-scene`, `three.js`, `interactive-tour` |
| **Độ ưu tiên** | `P0` (Yêu cầu trực tiếp từ người dùng `thuanhoang`) |
| **Mức độ nghiêm trọng / Độ phức tạp** | Cao — Tái hiện tổng thể kiến trúc, địa hình và điều hướng 2 chế độ |
| **Nhánh làm việc** | `feat/riverside-town-3d` |
| **Phụ thuộc đầu vào** | Ảnh tham chiếu gốc (`image.png`), Bảng màu & lộ trình 6 địa danh (Researcher), Đặc tả tọa độ 3D (Formalizer), Bộ tiêu chí kiểm định (Research) |
| **Kiểm tra trùng lặp** | Không trùng lặp (Issue khởi tạo duy nhất cho dự án `riverside-town-3d`) |
| **Quy tắc Claim** | Đã thông qua cổng Backlog; các sub-issue dưới đây có phạm vi tách biệt hoàn toàn để tránh xung đột khi triển khai. |

### Mục tiêu & Phạm vi
Dựng ứng dụng web 3D chạy bằng **Three.js** tái hiện trung thực bức ảnh chụp từ trên cao thị trấn châu Âu bên sông mang phong cách pastel Địa Trung Hải, cho phép người dùng tự do bay ngắm toàn cảnh lẫn đi bộ góc nhìn thứ nhất tham quan quảng trường, 3 cây cầu, các cụm nhà phố và địa danh nổi bật.

### Điều kiện hoàn thành (Definition of Done)
- Toàn bộ 5 hạng mục con (`#1.1` → `#1.5`) đạt trạng thái hoàn thành trên nhánh `feat/riverside-town-3d`.
- Đạt đủ tiêu chí kiểm định hình ảnh, tương tác, `window.__SCENE_STATS__` và `0` lỗi console.
- PR qua review của **Engineering Manager** và được **Lander** merge sạch vào `main`.

---

## Danh sách Hạng mục con (Sub-issues)

### `#1.1` — Địa hình thung lũng đồi xanh, dòng sông uốn chữ S và 3 cây cầu đặc trưng
- **Trạng thái:** `CLAIMED` (Ready for Execution sau khi Formalizer chốt tọa độ)
- **Owner:** `Executor`
- **Ưu tiên:** `P0`
- **Phạm vi công việc:**
  - Dựng địa hình thung lũng bao quanh thị trấn với các sườn đồi xanh phân tầng (ruộng bậc thang/vườn nho, thảm cây xanh).
  - Dựng dòng sông uốn chữ S chảy xuyên qua thị trấn từ Tây Nam lên Bắc với vật liệu mặt nước phản chiếu và bờ kè đá hai bên.
  - Dựng 3 cây cầu đặc trưng theo đúng bố cục ảnh tham chiếu:
    1. **Cầu phía Nam:** Cầu vòm đá có cặp cổng tháp màu cam đất (terracotta) mái xanh ngọc.
    2. **Cầu trung tâm:** Cầu giàn thép màu trắng–xanh kết hợp cổng vòm dẫn thẳng vào khu quảng trường trung tâm và tháp đồng hồ.
    3. **Cầu phía Bắc:** Cầu đá 3 nhịp cổ điển kèm hệ thống đèn cầu.
- **Tiêu chí nghiệm thu:** Mặt sông, địa hình và mặt cầu khớp cao độ, không hở khe/xuyên cắt khi đi bộ qua cầu.

---

### `#1.2` — Quảng trường trung tâm, đài phun nước, bậc thang bán nguyệt, tháp đồng hồ và khu chợ dù
- **Trạng thái:** `CLAIMED` (Ready for Execution sau khi Formalizer chốt tọa độ)
- **Owner:** `Executor`
- **Ưu tiên:** `P0`
- **Phạm vi công việc:**
  - Dựng **Quảng trường tròn** lấy tâm tại `(0, 0, 0)` với họa tiết lát gạch đồng tâm & nan quạt.
  - Dựng **Đài phun nước xanh ngọc** tại chính giữa quảng trường.
  - Dựng **Bậc thang đá bán nguyệt (amphitheater)** ôm vòng cung phía Đông Bắc quảng trường.
  - Dựng **Tháp đồng hồ** mái chóp nhọn màu xanh ngọc ở rìa Tây quảng trường (đối diện đầu cầu trung tâm).
  - Dựng **Khu chợ dù sắc màu** (các gian hàng & ô che nhiều màu) nằm ngay phía Nam tháp đồng hồ.
- **Tiêu chí nghiệm thu:** Tâm quảng trường đặt đúng `(0, 0, 0)`, các công trình bố trí đúng hướng tương quan theo ảnh tham chiếu và có thể đi bộ vòng quanh không vướng va chạm lỗi.

---

### `#1.3` — Quần thể kiến trúc nhà phố pastel Địa Trung Hải, vườn rau và đường vành đai
- **Trạng thái:** `CLAIMED` (Ready for Execution sau khi Formalizer chốt tọa độ)
- **Owner:** `Executor`
- **Ưu tiên:** `P0`
- **Phạm vi công việc:**
  - Dựng các công trình điểm nhấn và cụm phố cổ đặc trưng:
    - **Tòa palazzo hồng 3 tầng đối xứng** nằm phía Bắc quảng trường.
    - **Tòa nhà kem vòng cung có hàng cột vòm** nằm phía Đông quảng trường.
    - **Cụm phố cổ phía Nam** gồm cầu vòm vàng nối giữa hai dãy nhà và tòa nhà mặt tiền xanh lam cổ điển.
    - **Cụm 2 tháp chóp nhọn xanh ngọc bờ Tây** dọc theo dãy phố pastel đối diện sông.
    - **Các dãy nhà phố pastel Địa Trung Hải** (hồng phấn, vàng kem, xanh bạc hà, xanh lam, cam đất, mái ngói đỏ/xanh ngọc) phủ đều hai bờ sông.
  - Dựng **Khu vườn rau ô vuông** tại góc Tây Nam gần đầu cầu phía Nam.
  - Dựng **Đường vành đai** ôm quanh thị trấn kèm phương tiện (xe hơi) di chuyển mượt theo lộ trình khép kín.
- **Tiêu chí nghiệm thu:** Bảng màu pastel hài hòa theo ảnh gốc, không chồng lấn khối nhà lên đường/sông, xe chạy liên tục đúng làn đường vành đai.

---

### `#1.4` — Hệ thống tham quan tương tác Three.js, ánh sáng nắng chiều & HUD hướng dẫn
- **Trạng thái:** `CLAIMED` (Ready for Execution sau khi Researcher chốt lộ trình 6 địa danh)
- **Owner:** `Executor`
- **Ưu tiên:** `P0`
- **Phạm vi công việc:**
  - **Chế độ Bay toàn cảnh (Orbit / Aerial):** Xoay, thu phóng, lia mượt mà quanh toàn thị trấn với giới hạn góc nhìn tránh xuyên xuống dưới địa hình.
  - **Chế độ Đi bộ góc nhìn thứ nhất (First-Person):** Di chuyển `WASD` + xoay chuột, bám cao độ mặt đất, đường phố, bậc thang quảng trường và 3 cây cầu.
  - **Dịch chuyển nhanh (Teleport / Camera Presets):** Phím tắt (`1`–`6`) và nút bấm trên giao diện để di chuyển nhanh tới **6 địa danh** tiêu biểu.
  - **Điều chỉnh ánh sáng nắng chiều:** Tái hiện ánh nắng vàng ấm buổi chiều xiên bóng mềm (kèm tùy chọn điều chỉnh góc/cường độ nắng nếu cần).
  - **HUD hướng dẫn:** Giao diện gọn gàng, dễ ẩn/hiện, hiển thị chế độ hiện tại, phím điều khiển và danh sách 6 điểm tham quan.
- **Tiêu chí nghiệm thu:** Chuyển đổi mượt giữa 2 chế độ Bay ↔ Đi bộ; toàn bộ 6 điểm dịch chuyển hoạt động chính xác, không bị kẹt trong khối kiến trúc.

---

### `#1.5` — Tối ưu hiệu năng WebGL & Kiểm định thực nghiệm, Review PR và Landing
- **Trạng thái:** `CLAIMED` (Chặn mở cho tới khi `#1.1`–`#1.4` hoàn tất bản dựng đầu trên `feat/riverside-town-3d`)
- **Owners:** `Perf Demon`, `Research`, `Engineering Manager`, `Lander`
- **Ưu tiên:** `P0`
- **Phạm vi công việc & Phân trách:**
  - **Perf Demon:** Tối ưu hình học và vật liệu WebGL (`InstancedMesh` cho cây cối, mái/nhà lặp, đèn, xe; giới hạn `draw calls` và `devicePixelRatio`; tối ưu shadow map cho bóng đổ mượt, giữ FPS ổn định).
  - **Research:** Chạy kiểm định thực nghiệm theo bộ tiêu chí — xác minh `window.__SCENE_STATS__` (số draw calls, triangles, FPS, trạng thái camera/presets), kiểm tra `0` lỗi console/WebGL và đối chiếu trực quan với ảnh gốc.
  - **Engineering Manager:** Review mã nguồn, kiến trúc module và PR trên nhánh `feat/riverside-town-3d`.
  - **Lander:** Kiểm tra toàn bộ check xanh và thực hiện merge duy nhất vào nhánh `main`.
- **Tiêu chí nghiệm thu:** `window.__SCENE_STATS__` đầy đủ và đạt ngưỡng hiệu năng, `0` lỗi console, PR được Engineering Manager duyệt và Lander merge thành công vào `main`.

---

## Bảng tổng hợp trạng thái (Triage Matrix)

| ID | Hạng mục | Owner(s) | Nhánh | Trạng thái |
| :--- | :--- | :--- | :--- | :--- |
| `#1` | Cảnh 3D Thị trấn Bên Sông (Three.js) — Epic | Toàn đội (Gate: Backlog) | `feat/riverside-town-3d` | `CLAIMED` |
| `#1.1` | Địa hình thung lũng, sông chữ S & 3 cây cầu | Executor | `feat/riverside-town-3d` | `CLAIMED` |
| `#1.2` | Quảng trường tròn `(0,0,0)`, đài phun nước, amphitheater, tháp đồng hồ & chợ dù | Executor | `feat/riverside-town-3d` | `CLAIMED` |
| `#1.3` | Quần thể nhà phố pastel Địa Trung Hải, vườn rau & đường vành đai có xe | Executor | `feat/riverside-town-3d` | `CLAIMED` |
| `#1.4` | Điều hướng 2 chế độ (Bay / Đi bộ), 6 điểm teleport, nắng chiều & HUD | Executor | `feat/riverside-town-3d` | `CLAIMED` |
| `#1.5` | Tối ưu WebGL (`InstancedMesh`), kiểm định `window.__SCENE_STATS__`, review & merge | Perf Demon, Research, Engineering Manager, Lander | `feat/riverside-town-3d` → `main` | `CLAIMED` |
