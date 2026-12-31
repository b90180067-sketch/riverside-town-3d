# Backlog & Theo dõi Issue — Cảnh 3D Thị trấn Bên Sông (Three.js)

> **Cổng kiểm soát (Claim Gate):** Backlog (trực thuộc Researcher)  
> **Trạng thái cổng:** `MERGED (e9d050a)` — **ĐÃ ĐÓNG CỔNG CLAIM.** Epic `#1` đã `MERGED (488a3fb)`; Epic `#2` đã hoàn tất và `MERGED (e9d050a)` vào `main`, không còn hạng mục mở.  
> **Nhánh làm việc hiện tại (Working Branch):** `main` tại merge commit `e9d050a` (parents `488a3fb` + `4891651`); nhánh `feat/anime-world-detail-upgrade` đã land; nhánh Epic `#1` cũ: `feat/riverside-town-3d` (đã land)  
> **Quy tắc bảo vệ nhánh `main`:** Nghiêm cấm push/merge trực tiếp vào `main`. Mọi thay đổi phải đi qua PR trên nhánh feature qua nhánh Engineering (Engineering Manager review + Perf Demon tối ưu + Research eval xanh). **Chỉ duy nhất Lander được phép merge vào `main`** sau khi toàn bộ tiêu chí kiểm định đạt chuẩn.

---

## Issue chính `#1` — Tái hiện cảnh 3D Thị trấn Bên Sông bằng Three.js có thể tự do tham quan

| Thuộc tính | Giá trị |
| :--- | :--- |
| **ID** | `#1` |
| **Trạng thái** | `MERGED (488a3fb)` |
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
- **Trạng thái:** `MERGED (488a3fb)`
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
- **Trạng thái:** `MERGED (488a3fb)`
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
- **Trạng thái:** `MERGED (488a3fb)`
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
- **Trạng thái:** `MERGED (488a3fb)`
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
- **Trạng thái:** `MERGED (488a3fb)`
- **Owners:** `Perf Demon`, `Research`, `Engineering Manager`, `Lander`
- **Ưu tiên:** `P0`
- **Phạm vi công việc & Phân trách:**
  - **Perf Demon:** Tối ưu hình học và vật liệu WebGL (`InstancedMesh` cho cây cối, mái/nhà lặp, đèn, xe; giới hạn `draw calls` và `devicePixelRatio`; tối ưu shadow map cho bóng đổ mượt, giữ FPS ổn định).
  - **Research:** Chạy kiểm định thực nghiệm theo bộ tiêu chí — xác minh `window.__SCENE_STATS__` (số draw calls, triangles, FPS, trạng thái camera/presets), kiểm tra `0` lỗi console/WebGL và đối chiếu trực quan với ảnh gốc.
  - **Engineering Manager:** Review mã nguồn, kiến trúc module và PR trên nhánh `feat/riverside-town-3d`.
  - **Lander:** Kiểm tra toàn bộ check xanh và thực hiện merge duy nhất vào nhánh `main`.
- **Tiêu chí nghiệm thu:** `window.__SCENE_STATS__` đầy đủ và đạt ngưỡng hiệu năng, `0` lỗi console, PR được Engineering Manager duyệt và Lander merge thành công vào `main`.

---

## Issue chính `#2` — Nâng cấp Chi tiết Cảnh 3D Thị trấn Bên Sông theo phong cách Anime World 3D (`anime-world-3d.skill`)

| Thuộc tính | Giá trị |
| :--- | :--- |
| **ID** | `#2` |
| **Trạng thái** | `MERGED (e9d050a)` |
| **Loại / Nhãn** | `enhancement`, `anime-world-3d`, `cel-shading`, `glsl-shaders`, `instancing`, `three.js` |
| **Độ ưu tiên** | `P0` (Yêu cầu trực tiếp từ người dùng `thuanhoang`) |
| **Mức độ nghiêm trọng / Độ phức tạp** | Cao — Nâng cấp toàn diện vật liệu/shader vẽ tay anime, sinh thái 3 lớp, hạt giải tích và sóng hiện cảnh nhưng bảo toàn 100% kiến trúc & địa danh nền |
| **Nhánh làm việc** | `feat/anime-world-detail-upgrade` (tách từ `main` `488a3fb`) → đã land vào `main` tại `e9d050a` |
| **Phụ thuộc đầu vào** | Bộ kỹ năng `anime-world-3d.skill` (`SKILL.md`, `references/video-specs.md`, `assets/starter/src/*.ts`), Định hướng mỹ thuật & bảng màu giao thoa (Researcher — `docs/STRATEGY.md`), Đặc tả kỹ thuật `v2.0.0` (Formalizer — `docs/SPEC.md`), Bộ cổng kiểm định `G5.1`–`G5.6` (Research — `docs/EVAL_CRITERIA.md`) |
| **Kiểm tra trùng lặp** | Không trùng lặp — Nâng cấp trực tiếp trên nền sản phẩm Epic `#1` (`488a3fb`), không tạo repo mới và không thay đổi phạm vi đã merge của `#1` |
| **Quy tắc Claim** | Đã thông qua cổng Backlog; 6 sub-issue (`#2.1`–`#2.6`) có ranh giới module/trách nhiệm tách biệt, chặn mọi claim mơ hồ hoặc vượt phạm vi. **Cổng claim đã đóng:** Epic `#2` hoàn tất & đã land, không còn hạng mục mở để nhận. |

### Mục tiêu, Phạm vi & Ràng buộc Bảo toàn Kiến trúc
- **Mục tiêu:** Nâng cấp chất lượng mỹ thuật và chiều sâu cảnh 3D Thị trấn Bên Sông bằng các kỹ thuật cốt lõi từ `anime-world-3d.skill` (cel-shading pha bóng xanh lam, trời mây FBM động, đất/cỏ vẽ tay + cỏ khóm góc vàng uốn gió `t²`, cây 11 cụm lá pháp tuyến giả + cây vàng thu điểm nhấn, đá gọt phủ rêu & bong lớp flake, sinh thái 3 lớp Gần–Giữa–Xa, hạt giải tích có cản & trọng lực, sóng mọc thế giới `uWave` từ `(0,0,0)` và chế độ đóng băng thời gian `?t=8`).
- **Bảo toàn nền tảng:** Giữ nguyên kiến trúc chạy trực tiếp bằng **HTML5 + Three.js 0.165.0 Native ES Module (`importmap`)** không cần bundler/build; tổng dung lượng repo `< 5 MB`; `0` tham chiếu storage/network ngoài sandbox.
- **Bảo toàn 100% tính năng & địa danh Epic `#1`:** Toàn bộ **16/16 địa danh**, **3 cây cầu parabol**, **100 công trình pastel**, hệ điều hướng **`Orbit ↔ Walk`** bám mặt cầu, **6 điểm dừng (`0..5`)** và **4 buổi ánh sáng** (`morning`, `afternoon`, `sunset`, `night`).
- **Luật cứng kỹ thuật:** `discard` chỉ đặt trong fragment shader (`FRAG`, không nằm ở `COMMON`), mọi màu hex qua `THREE.Color` (Linear) kèm `#include <colorspace_fragment>`, hàm mask sông/đường/quảng trường đồng bộ tuyệt đối giữa JS và GLSL.

### Điều kiện hoàn thành (Definition of Done) — ✅ ĐÃ ĐỦ
- [x] Toàn bộ 6 hạng mục con (`#2.1` → `#2.6`) hoàn tất trên nhánh `feat/anime-world-detail-upgrade` mà không đụng chạm trực tiếp nhánh `main` — `#2.1`–`#2.4` hoàn tất trong `b004bee` (delta sửa HUD mobile `7b23afc`), đã land tại `e9d050a`.
- [x] Đạt 100% toàn bộ cổng kiểm định cũ (`G1`–`G4`, gồm 16/16 địa danh & đi bộ qua cầu `G3.3`) và cổng mới (`G5.1`–`G5.6`), `0` lỗi console/GLSL, đầy đủ `window.__SCENE_STATS__.animeUpgrade` — `docs/EVAL_REPORT.md` kết luận **GATE PASS 20/20 Hard + 1/1 Soft**; `#2.5` `docs/PERF_REPORT.md` **PASS**.
- [x] PR qua review của **Engineering Manager** (`docs/PR_REVIEW.md` **APPROVED**, gồm delta `7b23afc` **APPROVED**) và được duy nhất **Lander** merge vào `main` tại merge commit `e9d050a` (parents `488a3fb` + `4891651`).

---

## Danh sách Hạng mục con Epic `#2` (Sub-issues)

### `#2.1` — Hệ ánh sáng Anime Cel-Shading pha bóng xanh lam, vòm trời mây tích FBM động & đồng bộ 4 buổi nắng
- **Trạng thái:** `MERGED (e9d050a)` — hoàn tất trong `b004bee` → `7b23afc` → `e9d050a`; `G5.1` PASS (`docs/EVAL_REPORT.md`)
- **Owner:** `Executor`
- **Ưu tiên:** `P0`
- **Phạm vi công việc:**
  - Triển khai hệ ánh sáng Anime Cel-Shading dùng `sunlit` + `cel` (`smoothstep` trên `n·L`) với vùng tối pha xanh lam (`uShade`) và ánh nắng ấm (`uSunTint`) thay vì pha đen.
  - Dựng vòm trời procedural theo `sky.ts`: chuyển sắc đỉnh trời–chân trời, sương chân trời, quầng sáng hướng nắng, đĩa nắng và lớp mây tích FBM trôi động (hiện dần theo sóng `uWave`).
  - Đồng bộ mượt bảng màu trời, mây, `uShade`, `uSunTint` và hướng nắng với đầy đủ **4 khung giờ** hiện có (`morning`, `afternoon`, `sunset`, `night`).
- **Tiêu chí nghiệm thu:** `0` lỗi biên dịch GLSL/colorspace (`G5.1`), mây tích trôi động (`proceduralClouds === true`), chuyển đổi 4 khung giờ mượt và hài hòa với kiến trúc pastel Địa Trung Hải.

---

### `#2.2` — Shader địa hình vẽ tay 2 tông cỏ–đất & thảm cỏ khóm góc vàng uốn gió bậc hai (`InstancedBufferGeometry`)
- **Trạng thái:** `MERGED (e9d050a)` — hoàn tất trong `b004bee` → `7b23afc` → `e9d050a`; `G5.2`/`G5.3` PASS (`docs/EVAL_REPORT.md`)
- **Owner:** `Executor`
- **Ưu tiên:** `P0`
- **Phạm vi công việc:**
  - Nâng cấp shader địa hình (`land.ts`): mặt cỏ vẽ tay 2 tông (`#6CAD42`/`#AAD152`) kết hợp lối mòn đất (`#DAC388`/`#ECDAA2`) có mép nham nhở tự nhiên theo nhiễu 2D.
  - Triển khai thảm cỏ khóm (`grass.ts`) bằng `InstancedBufferGeometry`: phân bố góc vàng (`a = b*2.399 + 0.4`, bán kính `r ∝ sqrt(b)`), lá dải tam giác uốn gió bậc hai `t²` (gốc đứng yên, ngọn lệch mạnh nhất).
  - Áp dụng bộ mask đồng bộ JS–GLSL để cỏ **tuyệt đối không mọc** trên lòng sông, sân gạch đồng tâm Quảng trường Tròn (`r < 25.5m`), bậc thang amphitheater, mặt sàn 3 cây cầu, đường nhựa và footprint toàn bộ tòa nhà.
- **Tiêu chí nghiệm thu:** `grassClumpCount >= 4000` (`G5.2`), không thấy quy luật ô lưới, vượt qua kiểm định mask không xâm lấn (`G5.3`) và `0` lỗi shader.

---

### `#2.3` — Cây Anime 11 cụm lá pháp tuyến giả, điểm nhấn cây vàng thu, liễu rủ ven sông & đá tảng gọt mặt phủ rêu
- **Trạng thái:** `MERGED (e9d050a)` — hoàn tất trong `b004bee` → `7b23afc` → `e9d050a`; `G5.2`/`G5.3` PASS (`docs/EVAL_REPORT.md`)
- **Owner:** `Executor`
- **Ưu tiên:** `P0`
- **Phạm vi công việc:**
  - Dựng cây anime (`trees.ts`): thân cành phân nhánh có vân vỏ dọc (`#6E5A48`/`#9E866B`) + tán **11 cụm lá** dùng pháp tuyến giả hướng tâm cụm (`aClusterNormal`) để đổ bóng khối cầu mềm mịn, không nhiễu.
  - Bố trí **cây vàng thu điểm nhấn (`#C9A227`)**, **liễu rủ anime ven sông** và hệ **LOD tối ưu** cho rừng đồi xa (`r > 165m`) để giữ nhẹ tam giác.
  - Dựng đá tảng (`rocks.ts`) từ `Icosahedron` gọt mặt phẳng (`planes`), bổ sung họa tiết **bong lớp flake & vết nứt** và lớp **rêu xanh phủ mặt hướng lên** (`smoothstep(0.46, 0.62, look)`), tuân thủ mask tránh lòng sông, quảng trường, mặt cầu và đường đi.
- **Tiêu chí nghiệm thu:** `goldenTreeCount >= 12`, `mossyBoulderCount >= 35` (`G5.2`), tán cây đọc rõ khối cầu mềm, rêu chỉ xuất hiện ở mặt hướng lên, đá không chặn lối đi hay xâm lấn mặt cầu/quảng trường (`G5.3`).

---

### `#2.4` — Sinh thái 3 lớp Gần–Giữa–Xa, hệ hạt giải tích, sóng mọc thế giới `uWave`, `?t=8` & quầng sáng nhẹ
- **Trạng thái:** `MERGED (e9d050a)` — hoàn tất trong `b004bee` → `7b23afc` → `e9d050a`; `G5.2`, `G5.4`, `G5.5` PASS (`docs/EVAL_REPORT.md`)
- **Owner:** `Executor`
- **Ưu tiên:** `P0`
- **Phạm vi công việc:**
  - Bổ sung sinh thái **3 lớp Gần–Giữa–Xa**: khóm hoa dại trắng/vàng/lam trong cỏ, bụi cây cụm lá, nấm nhỏ ven đá/gốc cây và dãy núi xa nhiều lớp mờ dần theo sương chân trời.
  - Triển khai **hệ hạt giải tích** trên GPU (`drag = 1.3`, `g = -5.5`, công thức nghiệm `q = (1 - exp(-k*age))/k`): hạt sao 4 cánh vàng chanh và lá bay, có thể tua thời gian chính xác.
  - Tích hợp **sóng mọc thế giới `uWave`** lan từ tâm Đài phun nước `(0, 0, 0)` (kèm nút HUD/phím tắt kích hoạt lại + API `window.__TRIGGER_WAVE__()`) và tham số URL **`?t=<seconds>`** (mặc định kiểm thử `?t=8`) đóng băng thời gian lặp lại tất định.
  - Bổ sung hiệu ứng **quầng sáng nhẹ (soft bloom / glow)** giúp hạt và viền sóng phát sáng rõ nhưng không cháy trắng.
  - Mở rộng `window.__SCENE_STATS__.animeUpgrade` theo đúng đặc tả `SPEC.md v2.0.0` (giữ tương thích 100% schema cũ).
- **Tiêu chí nghiệm thu:** `wildflowerCount >= 400`, `distantMountainLayerCount >= 3`, `analyticParticleCount >= 200` (`G5.2`); `?t=8` đạt `frozenTime === 8` và `meanAbsRGBDiff < 0.5` giữa 2 frame cách nhau `400ms` (`G5.4`); `uWave` lan từ `(0,0,0)` và mở trọn 100% cảnh (`G5.5`).

---

### `#2.5` — Tối ưu hiệu năng WebGL cho Shader & Instancing mới (Ngân sách Draw Calls, Mobile Scaling & VRAM)
- **Trạng thái:** `MERGED (e9d050a)` — **PASS**; `docs/PERF_REPORT.md` xác nhận `PASS` trên `b004bee` → `7b23afc` → `e9d050a`
- **Owner:** `Perf Demon`
- **Ưu tiên:** `P0`
- **Phạm vi công việc:**
  - Tối ưu toàn bộ shader, `InstancedBufferGeometry` và `InstancedMesh` mới để bảo đảm `drawCalls <= 180` (mục tiêu `<= 65`) và `triangles <= 350,000`.
  - Kiểm tra và loại bỏ cấp phát bộ nhớ động trong vòng lặp render (`0` cấp phát heap mỗi frame).
  - Tự động co mật độ cỏ/hạt trên màn hình nhỏ và giới hạn `pixelRatio <= 1.5` trên thiết bị di động.
  - Chạy **stress test 20 chu kỳ** (chuyển cảnh/đổi buổi/phát lại sóng `uWave`/resize) xác nhận `0%` rò rỉ VRAM (geometries/textures/programs).
- **Tiêu chí nghiệm thu:** Đạt `drawCalls <= 180` (mục tiêu `<= 65`), `triangles <= 350,000`, `fps >= 30` (mục tiêu `60+ FPS` ở `1280×720`), `0` heap alloc/frame và `0%` rò rỉ VRAM sau 20 chu kỳ (`G5.6`).

---

### `#2.6` — Kiểm định thực nghiệm toàn diện (`G1`–`G5`), Review PR kỹ thuật và Landing vào `main`
- **Trạng thái:** `MERGED (e9d050a)` — eval `docs/EVAL_REPORT.md` **GATE PASS 20/20 Hard + 1/1 Soft**; review `docs/PR_REVIEW.md` **APPROVED** + delta `7b23afc` **APPROVED**; landing `e9d050a`
- **Owners:** `Research`, `Engineering Manager`, `Lander`
- **Ưu tiên:** `P0`
- **Phạm vi công việc & Phân trách:**
  - **Research:** Chạy bộ kiểm định thực nghiệm đầy đủ `G1.1`–`G4.3` (14 cổng gốc, bảo toàn 16/16 địa danh & đi bộ qua cầu `G3.3`) và `G5.1`–`G5.6` (GLSL/colorspace, số liệu `animeUpgrade`, mask không xâm lấn, tất định `?t=8`, sóng `uWave`, hiệu năng & VRAM).
  - **Engineering Manager:** Review toàn diện mã nguồn, tuân thủ luật cứng GLSL/sandbox/no-bundler và phê duyệt PR trên nhánh `feat/anime-world-detail-upgrade`.
  - **Lander:** Xác minh toàn bộ kiểm tra xanh và thực hiện **merge duy nhất vào nhánh `main`**.
- **Tiêu chí nghiệm thu:** 100% cổng `G1`–`G5` đạt `PASS`, `0` lỗi console/WebGL, PR được Engineering Manager phê duyệt và Lander merge sạch vào `main`.

---

## Bảng tổng hợp trạng thái (Triage Matrix)

| ID | Hạng mục | Owner(s) | Nhánh | Trạng thái |
| :--- | :--- | :--- | :--- | :--- |
| `#1` | Cảnh 3D Thị trấn Bên Sông (Three.js) — Epic | Toàn đội (Gate: Backlog) | `feat/riverside-town-3d` → `main` | `MERGED (488a3fb)` |
| `#1.1` | Địa hình thung lũng, sông chữ S & 3 cây cầu | Executor | `feat/riverside-town-3d` → `main` | `MERGED (488a3fb)` |
| `#1.2` | Quảng trường tròn `(0,0,0)`, đài phun nước, amphitheater, tháp đồng hồ & chợ dù | Executor | `feat/riverside-town-3d` → `main` | `MERGED (488a3fb)` |
| `#1.3` | Quần thể nhà phố pastel Địa Trung Hải, vườn rau & đường vành đai có xe | Executor | `feat/riverside-town-3d` → `main` | `MERGED (488a3fb)` |
| `#1.4` | Điều hướng 2 chế độ (Bay / Đi bộ), 6 điểm teleport, nắng chiều & HUD | Executor | `feat/riverside-town-3d` → `main` | `MERGED (488a3fb)` |
| `#1.5` | Tối ưu WebGL (`InstancedMesh`), kiểm định `window.__SCENE_STATS__`, review & merge | Perf Demon, Research, Engineering Manager, Lander | `feat/riverside-town-3d` → `main` | `MERGED (488a3fb)` |
| `#2` | Nâng cấp Chi tiết Cảnh 3D theo `anime-world-3d.skill` — Epic | Toàn đội (Gate: Backlog) | `feat/anime-world-detail-upgrade` → `main` | `MERGED (e9d050a)` |
| `#2.1` | Hệ ánh sáng Anime Cel-Shading pha bóng xanh lam, vòm trời mây FBM động & đồng bộ 4 buổi nắng | Executor | `feat/anime-world-detail-upgrade` → `main` | `MERGED (e9d050a)` — `b004bee` → `7b23afc` → `e9d050a` |
| `#2.2` | Shader địa hình vẽ tay 2 tông cỏ–đất & thảm cỏ khóm góc vàng uốn gió `t²` kèm mask không xâm lấn | Executor | `feat/anime-world-detail-upgrade` → `main` | `MERGED (e9d050a)` — `b004bee` → `7b23afc` → `e9d050a` |
| `#2.3` | Cây anime 11 cụm lá pháp tuyến giả, cây vàng thu `#C9A227`, liễu rủ, LOD đồi xa & đá gọt phủ rêu/flake | Executor | `feat/anime-world-detail-upgrade` → `main` | `MERGED (e9d050a)` — `b004bee` → `7b23afc` → `e9d050a` |
| `#2.4` | Sinh thái 3 lớp Gần–Giữa–Xa, hạt giải tích (`drag=1.3, g=-5.5`), sóng `uWave`, `?t=8` & quầng sáng nhẹ | Executor | `feat/anime-world-detail-upgrade` → `main` | `MERGED (e9d050a)` — `b004bee` → `7b23afc` → `e9d050a` |
| `#2.5` | Tối ưu hiệu năng WebGL (`drawCalls <= 180`/mục tiêu `<= 65`, `triangles <= 350k`, `0` heap alloc, mobile scaling, 0% VRAM leak) | Perf Demon | `feat/anime-world-detail-upgrade` → `main` | `MERGED (e9d050a)` — `docs/PERF_REPORT.md` PASS |
| `#2.6` | Kiểm định thực nghiệm toàn diện (`G1`–`G5`), Review PR kỹ thuật & Landing vào `main` | Research, Engineering Manager, Lander | `feat/anime-world-detail-upgrade` → `main` | `MERGED (e9d050a)` — eval `GATE PASS 20/20 Hard + 1/1 Soft` (`docs/EVAL_REPORT.md`), review `APPROVED` + delta `7b23afc` `APPROVED` (`docs/PR_REVIEW.md`), landing `e9d050a` |

> **Trạng thái cổng claim (Backlog):** `CLOSED` — **Epic `#2` đã hoàn tất & land vào `main` tại `e9d050a`**, toàn bộ `#2.1`–`#2.6` đạt `MERGED (e9d050a)`, **không còn hạng mục mở**; Epic `#1` giữ nguyên lịch sử `MERGED (488a3fb)`.
