# Đặc tả Kỹ thuật — Cảnh 3D Thị trấn Bên Sông (`riverside-town-3d`)

> **Vai trò biên soạn:** Formalizer (Chuẩn hóa Yêu cầu & Đặc tả Kỹ thuật)  
> **Phiên bản:** `1.0.0`  
> **Liên kết Issue:** Epic `#1` (`#1.1` → `#1.5`) trong `docs/ISSUES.md`  
> **Nhánh triển khai:** `feat/riverside-town-3d` (không merge trực tiếp vào `main`; chỉ `Lander` merge sau review & kiểm định xanh)  
> **Nguồn tham chiếu:** Ảnh chụp toàn cảnh từ trên cao thị trấn châu Âu bên sông (`image.png`)

---

## 1. Phạm vi & Mục tiêu Chuẩn hóa

### 1.1. Mục tiêu sản phẩm
Xây dựng ứng dụng web 3D tương tác chạy trực tiếp bằng **HTML5 + Three.js ES Module** (không cần bước build/bundler bắt buộc), tái hiện bố cục không gian, kiến trúc pastel Địa Trung Hải, dòng sông chữ S, 3 cây cầu đặc trưng và thung lũng đồi núi vườn nho từ bức ảnh gốc. Người dùng có thể:
1. Mở trực tiếp ở góc nhìn **Bay Toàn Cảnh (Orbit / Aerial Mode)** trùng khớp phối cảnh Flycam của bức ảnh tham chiếu.
2. Chuyển sang **Đi Bộ Tham Quan (First-Person Walk Mode)** ở độ cao mắt người (`+1.75m`) để dạo quanh quảng trường, chợ dù, phố cổ, vườn rau và đi bộ qua cả 3 cây cầu mà không xuyên sàn hay rơi xuống sông.
3. Dịch chuyển nhanh qua **6 địa danh tiêu biểu** (phím `1`–`6` hoặc HUD) và điều chỉnh **thời điểm nắng trong ngày** (Sáng → Chiều vàng gốc → Hoàng hôn lên đèn phố).

### 1.2. Ngoài phạm vi (Out of Scope)
- Không sử dụng file mô hình 3D nặng (`.glb`/`.gltf`/`.fbx`) hoặc ảnh texture độ phân giải cao từ bên ngoài làm vượt ngân sách `< 5 MB`; toàn bộ hình học và vật liệu được dựng theo thủ tục (procedural geometry + `CanvasTexture`).
- Không mô phỏng vật lý cứng phức tạp (Rapier/Cannon); sử dụng bộ giải cao độ liên tục `getWalkableHeight(x, z)` kết hợp hình bao va chạm 2D (Circle / OBB / River Bank Mask).
- Không có chế độ nhiều người chơi, âm thanh streaming hay nội thất bên trong các tòa nhà.

---

## 2. Hệ Tọa độ & Quy ước Không gian 3D Thống nhất

### 2.1. Quy ước trục (Three.js Right-Handed Coordinate System)
- **Tỉ lệ:** `1.0 unit = 1.0 meter (m)`.
- **Trục `X`:** Tây (`-X`) → Đông (`+X`).
- **Trục `Z`:** Bắc (`-Z`) → Nam (`+Z`).
- **Trục `Y`:** Cao độ hướng lên (`+Y`).
  - `y = 0.00 m`: Cao độ chuẩn nền **Quảng trường Tròn** và khu phố trung tâm hai bờ sông.
  - `y = -3.50 m`: Cao độ **mặt nước sông** trung bình.
  - `y = -5.50 m`: Cao độ **đáy lòng sông** tối thiểu.
  - `y = +0.00 m .. +115.00 m`: Địa hình đồi núi vành đai ngoài (`r = 170m .. 460m`).
- **Góc phương vị chuẩn mặt phẳng `XZ`:** `theta = Math.atan2(z, x)` (radian):
  - Đông (`+X`): `0°` (`0 rad`)
  - Nam (`+Z`): `+90°` (`+π/2 rad`)
  - Bắc (`-Z`): `-90°` (`-π/2 rad`)
  - Tây (`-X`): `±180°` (`±π rad`)

### 2.2. Bảng màu chuẩn (Reference Palette)
Mọi vật liệu phải trích xuất từ bảng màu thống nhất dưới đây (khai báo tập trung tại `src/config/constants.js`) để tái hiện sắc thái nắng chiều Địa Trung Hải của ảnh gốc:

| Nhóm vật liệu | Token | Mã Hex | Ghi chú sử dụng |
| :--- | :--- | :--- | :--- |
| Đá sáng quảng trường | `PLAZA_STONE` | `#E4D9C6` | Vành sáng quảng trường, bậc khán đài, phào cửa |
| Gạch terracotta lát sàn | `PLAZA_TERRA` | `#BC6F4E` | Vành đồng tâm & 12 nan hoa quảng trường |
| Đồng xanh ngọc (Verdigris) | `VERDIGRIS` | `#4D9E8F` | Mái chóp Tháp Đồng Hồ, 2 tháp bờ Tây, chóp cổng cầu, đài phun nước |
| Xanh bạc hà nhạt | `MINT_PASTEL` | `#9ECDBB` | Nhà vòm chân Tháp Đồng Hồ, một số mặt tiền phố |
| Hồng đất / Palazzo | `PINK_PALAZZO` | `#E29E94` | Palazzo Hồng 3 tầng, tháp cổng cầu Nam & cầu Trung tâm |
| Hồng đất đậm / Gạch | `TERRACOTTA_WALL` | `#D4826B` | Tòa nhà 2 tháp bờ Tây, nhà góc bo tròn |
| Vàng kem kiến trúc | `CREAM_WALL` | `#EFE0BC` | Tháp Đồng Hồ, Tòa nhà Kem uốn cong, nhà phố |
| Vàng mù tạt / Cầu vòm | `OCHRE_YELLOW` | `#E3B85B` | Cầu vòm vàng phố Nam, nhà phố vàng |
| Xanh lam cổ điển | `PASTEL_BLUE` | `#8EB4CE` | Tòa nhà cổ điển 3 vòm phố Nam, nhà phố xanh |
| Cam đào pastel | `PEACH_WALL` | `#E4A882` | Nhà phố pastel xen kẽ |
| Mái ngói đất nung | `ROOF_TILE` | `#B85A3F` | Mái dốc 2/4 chiều đa số nhà phố |
| Mái đá xám xanh | `ROOF_SLATE` | `#5E6D75` | Mái phụ một số tòa nhà cổ phía Nam & bờ Tây |
| Đá cầu cổ điển | `BRIDGE_STONE` | `#CFC9BC` | Thân vòm Cầu Nam, Cầu Trung tâm, Cầu Đá Bắc |
| Giàn thép cầu trung tâm | `TRUSS_STEEL` | `#B9D4CF` | Khung giàn thép trắng/xanh ngọc Cầu Trung tâm |
| Nhựa đường vành đai | `ROAD_ASPHALT` | `#5A5E63` | Đường nhựa vành đai & mặt xe chạy trên cầu |
| Nước sông sâu/nông | `RIVER_DEEP` / `RIVER_SHALLOW` | `#39574F` / `#648E84` | Shader mặt nước phản chiếu bầu trời & tán cây |
| Cỏ đồi & Vườn nho | `HILL_GRASS` / `VINEYARD` | `#6D8C46` / `#85A353` | Địa hình đồi núi và dải ruộng bậc thang |

---

## 3. Đặc tả Không gian & Tọa độ Chi tiết Mọi Địa danh

### 3.1. Quảng trường Tròn & Đài phun nước (`#1.2`)
- **Tâm chuẩn:** `(0, 0, 0)`.
- **Quảng trường Tròn (`CentralPlaza`):**
  - Hình học: Đĩa tròn bán kính `R = 26.0 m`, đặt ở `y = 0.02 m` (tránh z-fighting với mặt đất nền `y = 0.00 m`).
  - Họa tiết lát gạch (tạo bằng `CanvasTexture` `1024 × 1024` độ phân giải sắc nét):
    - Vòng lõi quanh bồn nước (`r = 5.2 m .. 7.5 m`): đá sáng `PLAZA_STONE`.
    - 4 dải vành khuyên đồng tâm xen kẽ ở các bán kính `7.5..10.5m` (`PLAZA_TERRA`), `10.5..15.0m` (`PLAZA_STONE`), `15.0..18.5m` (`PLAZA_TERRA`), `18.5..24.5m` (`PLAZA_STONE`), viền ngoài `24.5..26.0m` (`PLAZA_TERRA`).
    - **12 nan hoa xuyên tâm (radial spokes)** góc cách nhau `30°`, bề rộng `0.85 m`, màu `PLAZA_TERRA` nối từ `r = 5.2 m` tới `r = 26.0 m`.
  - Chi tiết trang trí: 8 ghế đá cong đặt dọc vòng ngoài phía Nam & Tây (`r = 23.0 m`), 8 cột đèn cổ điển cách đều quanh vòng ngoài (`r = 25.2 m`, cao `4.2 m`).
- **Đài phun nước nhiều tầng màu xanh ngọc (`CentralFountain`):**
  - Vị trí tâm: `(0, 0, 0)`.
  - Bậc đế tròn đá sáng: bán kính `5.8 m`, cao `0.22 m`.
  - Thành bồn tròn đá sáng: bán kính ngoài `5.2 m`, bán kính trong `4.65 m`, cao `0.70 m` (tính từ `y = 0`).
  - Mặt nước trong bồn: đĩa tròn bán kính `4.65 m` tại `y = 0.58 m`, màu `#3EB5A8`, `roughness = 0.12`, gợn sóng nhẹ.
  - Thân trụ & 3 tầng đĩa tràn đồng xanh ngọc (`VERDIGRIS`):
    - Tầng 1: bồn bát rộng `r = 2.10 m` tại `y = 1.65 m`.
    - Tầng 2: bồn bát rộng `r = 1.35 m` tại `y = 2.95 m`.
    - Tầng 3: chóp đỉnh & vòi phun tại `y = 4.10 m .. 4.85 m`.
  - Hiệu ứng tia nước: 8 tia nước cong dạng đường parabol mảnh hoặc particle điểm (trắng bán trong suốt) phun từ đỉnh và tràn qua các tầng, chuyển động liên tục trong render loop.
  - Va chạm đi bộ: hình trụ tròn bán kính `5.8 m` tại `(0, 0)`.

### 3.2. Khán đài Bậc thang Đá Bán nguyệt (`Amphitheater`) (`#1.2`)
- **Vị trí & Cung góc:** Đồng tâm `(0, 0, 0)`, ôm cung **Đông-Bắc** của quảng trường:
  - Góc phương vị `theta = atan2(z, x)` trải từ `-112°` (`-1.955 rad`, phía Bắc-Tây-Bắc) qua `-45°` (Đông-Bắc) đến `+20°` (`+0.349 rad`, phía Đông-Đông-Nam) — tổng góc mở `132°`.
- **Kích thước bậc:**
  - Bán kính trong `R_in = 26.0 m`, bán kính ngoài `R_out = 39.0 m` (độ sâu tổng `13.0 m`).
  - Số bậc: **7 bậc đá cong** (`n = 7`, nằm trong chuẩn `6–8 bậc`).
  - Mỗi bậc: độ sâu mặt bậc `1.85 m`, chiều cao mỗi bậc `0.45 m` → tổng cao độ đỉnh bậc thứ 7 là `y = +3.15 m`.
  - Vật liệu: đá sáng `PLAZA_STONE` cho mặt đứng và mặt nằm, có viền bóng cạnh nhẹ.
  - **3 lối cầu thang nhỏ** cắt ngang bậc ngồi ở góc `-90°`, `-45°`, `0°` (mỗi lối rộng `2.2 m`, bậc phụ cao `0.225 m`).
  - Phía sau đỉnh bậc (`r = 39.0 m .. 41.5 m`, `y = 3.15 m`): tường chắn đá thấp cao `0.75 m` (`y = 3.90 m`) và bồn đất trồng **9 cây tán xanh** xếp đều theo vòng cung, giữ khoảng trống lối đi bộ tối thiểu `6.0 m` tới Palazzo Hồng (Bắc) và Tòa Kem (Đông).
- **Bám cao độ đi bộ:** Người đi bộ có thể bước trực tiếp từ quảng trường (`y = 0`) lên từng bậc khán đài tới `y = +3.15 m`.

### 3.3. Tháp Đồng Hồ, Nhà Vòm Bạc Hà & Khu Chợ Dù (`#1.2`)
- **Tháp Đồng Hồ (`ClockTower`):**
  - Tọa độ tâm: `(-30.0, 0.0, 4.0)`.
  - Kích thước thân vuông: `6.2 m × 6.2 m`, tổng chiều cao tính đến đỉnh chóp kim loại: `25.5 m` (đáp ứng `~25m`).
  - Phân tầng kiến trúc:
    1. *Tầng đế (`y = 0.0 .. 4.2 m`)*: tường ốp đá sáng nhạt + 4 cửa vòm cao `3.2 m` rộng `2.2 m` trên 4 mặt.
    2. *Thân tháp (`y = 4.2 .. 14.5 m`)*: tường vữa vàng kem (`CREAM_WALL`), bo góc đá sáng (quoins), 2 tầng cửa sổ hẹp mỗi mặt.
    3. *Tầng đồng hồ (`y = 14.5 .. 18.6 m`)*: gờ phào đá nhô `0.35 m`, gắn **4 mặt đồng hồ tròn** quay đủ 4 hướng (`±X`, `±Z`), đường kính `2.4 m`, `CanvasTexture` nền trắng kem với 12 vạch giờ La Mã/đậm, kim giờ và kim phút cập nhật theo thanh giờ nắng trong HUD.
    4. *Tầng chuông vòm (`y = 18.6 .. 21.4 m`)*: 4 ô cửa vòm mở mỗi mặt, cột góc đá sáng, lan can đá thấp bao quanh, bên trong treo 1 chuông đồng hình nón cụt tối màu (`#5B4631`).
    5. *Mái chóp nhọn (`y = 21.4 .. 25.5 m`)*: hình chóp tứ giác màu đồng xanh ngọc (`VERDIGRIS`), đỉnh gắn quả cầu đồng và cột thu lôi nhọn (`y = 25.5 .. 26.2 m`).
- **Nhà Vòm Xanh Bạc Hà sát chân tháp (`MintMarketPavilion`):**
  - Tọa độ tâm: `(-36.5, 0.0, 10.0)` (sát phía Tây-Nam chân Tháp Đồng Hồ, hướng về kè sông Đông và chợ dù).
  - Kích thước: rộng `9.5 m`, sâu `8.5 m`, cao `8.2 m` (2 tầng).
  - Đặc điểm nhận diện: tường pastel xanh bạc hà (`MINT_PASTEL`), 3 cửa vòm kính mặt Nam & Đông, mái vòm cong màu bạc-xanh nhạt (`#A8C2BC`), mái hiên bạt đỏ rượu (`#9E463B`) phía góc Tây-Nam.
- **Khu Chợ Dù Sắc Màu (`UmbrellaMarket`):**
  - Vùng bố trí: trải từ chân Tháp Đồng Hồ sang rìa Tây-Nam quảng trường, `x ∈ [-34.0, -15.0]`, `z ∈ [8.5, 24.5]`.
  - Số lượng: **12 dù chợ** (trong chuẩn `10–14` chiếc), xếp thành 2 dãy dọc lối đi chợ rộng `3.6 m` ở giữa để người đi bộ đi xuyên qua thoải mái.
  - Hình học mỗi dù: trụ giữa cao `2.65 m`, tán chóp vuông `3.0 m × 3.0 m` (dùng `InstancedMesh` kết hợp `setColorAt`), phối xen kẽ 5 màu sắc rực rỡ: Đỏ (`#C84336`), Vàng (`#E5B53B`), Xanh dương (`#3B6FA8`), Trắng kem (`#F2ECE0`), Cam đất (`#D9783E`).
  - Quầy hàng & Người đi bộ: bên dưới mỗi dù có bàn gỗ sạp hàng (`2.0 m × 0.8 m × 0.85 m`) bày sọt rau/hoa quả màu sắc; bố trí `25–35` người đi bộ đơn giản hóa (capsule/low-poly, dùng `InstancedMesh`) tập trung quanh khu chợ và quảng trường.

### 3.4. Dòng Sông Uốn Chữ S (`SCurveRiver`) (`#1.1`)
- **Đường tâm sông (`RIVER_SPLINE`):** Sử dụng `THREE.CatmullRomCurve3(points, false, 'centripetal', 0.5)` đi qua đúng các điểm neo sau:
  1. `(-15, -3.5, -230)` — Thung lũng phía Bắc
  2. `(-26, -3.5, -162)` — Điểm dẫn cong Bắc
  3. `(-34, -3.5, -95)` — Tâm **Cầu Đá Phía Bắc**
  4. `(-54, -3.5, -8)` — Tâm **Cầu Trung tâm**
  5. `(-92, -3.5, 58)` — Tâm **Cầu Nam**
  6. `(-118, -3.5, 132)` — Điểm dẫn cong Tây-Nam
  7. `(-145, -3.5, 220)` — Cửa sông phía Tây-Nam
- **Hàm bề rộng sông `getRiverHalfWidth(t)` (`t ∈ [0, 1]` dọc spline):**
  - Đoạn Bắc (`t = 0.0 .. 0.35`): bề rộng tổng `22.0 m` (`halfWidth = 11.0 m`).
  - Đoạn Trung tâm (`t = 0.35 .. 0.65`): mở rộng tuyến tính mượt lên `25.0 m` (`halfWidth = 12.5 m`).
  - Đoạn Nam (`t = 0.65 .. 1.0`): mở rộng đến `28.0 m` (`halfWidth = 14.0 m`).
- **Mặt cắt lòng sông & Bờ kè:**
  - Mặt nước: dải `BufferGeometry` chạy dọc theo spline (`180` phân đoạn dọc × `8` phân đoạn ngang) tại `y = -3.50 m`.
  - Vật liệu mặt nước: `THREE.ShaderMaterial` (hoặc `onBeforeCompile` trên `MeshStandardMaterial`) tính gợn sóng đa tần (2 lớp sin/noise chuyển động ngược chiều nhẹ theo `uTime`), phản chiếu Fresnel bầu trời & specular theo hướng mặt trời `uSunDir`, độ tối xanh rêu gần hai bờ.
  - Kè bờ:
    - Đoạn đi qua khu thị trấn (`z ∈ [-115, 78]`): bờ tường kè đá nghiêng/thẳng đứng từ `y = -4.2 m` lên `y = 0.15 m`, kèm mép đá sáng rộng `0.8 m`.
    - Đoạn Bắc (`z < -115`) và đoạn Nam (`z > 78`): bờ đất cỏ thoải tự nhiên từ `y = -3.8 m` lên `y = 0.0 m`, trồng **rặng liễu rủ (weeping willows)** và bụi cây xanh ven mép nước.

### 3.5. Ba Cây Cầu Bắc Qua Sông (`Bridges`) (`#1.1`)
Mọi cây cầu đều căn góc xoay `yaw` **vuông góc với vector tiếp tuyến sông** tại tâm cầu để nối liền bờ Đông ↔ bờ Tây mà không hở khe. Cao độ mặt cầu `y_bridge(s)` theo khoảng cách `s ∈ [-L/2, +L/2]` tính từ tâm cầu tuân theo cung parabol mượt:
$$y_{\text{bridge}}(s) = y_{\text{end}} + (y_{\text{peak}} - y_{\text{end}}) \cdot \left(1 - \left(\frac{2s}{L}\right)^2\right)$$

| Thuộc tính | 1. Cầu Nam (`SouthBridge`) | 2. Cầu Trung tâm (`CentralBridge`) | 3. Cầu Đá Phía Bắc (`NorthStoneBridge`) |
| :--- | :--- | :--- | :--- |
| **Tâm `(x, z)`** | `(-92.0, 58.0)` | `(-54.0, -8.0)` | `(-34.0, -95.0)` |
| **Chiều dài nhịp `L`** | `36.0 m` (băng qua sông rộng `27m` + 2 đầu mố) | `33.0 m` (nối bờ Tây thẳng vào Tháp Đồng Hồ) | `32.0 m` (băng qua sông rộng `22m` + mố cầu) |
| **Bề rộng lòng cầu `W`** | `8.6 m` (lòng đường `5.6m` + 2 vỉa hè `1.5m`) | `8.2 m` (lối đi rộng có vỉa hè hai bên) | `7.2 m` (lòng đường `4.8m` + 2 vỉa hè `1.2m`) |
| **Cao độ đầu / đỉnh (`y_end` / `y_peak`)** | `0.15 m` / `2.60 m` | `0.15 m` / `2.80 m` | `0.10 m` / `2.20 m` |
| **Kết cấu gầm cầu** | 2 nhịp vòm bê tông/đá sáng (`BRIDGE_STONE`) + 1 trụ giữa cắm xuống `y = -5.5 m` | 2 nhịp vòm đá sáng hai bên + **nhịp giữa giàn thép** | **3 nhịp vòm tròn cổ điển** (nhịp giữa rộng `10.5m`, 2 nhịp biên `7.5m`), 2 trụ đá cắm xuống `y = -5.5 m` |
| **Điểm nhấn kiến trúc bắt buộc** | **2 Tháp Cổng (Gatehouse Towers)** tại `s = ±15.5 m`: đế `4.8×4.8m`, cao `10.5m` tính từ mặt cầu, tường hồng đất `PINK_PALAZZO`, khoét vòm xuyên qua cao `4.8m × rộng 3.4m`, **mái chóp tứ giác xanh ngọc** (`VERDIGRIS`) | **2 Tháp Cổng hồng đất mái chóp xanh ngọc** đặt tại `s = ±9.5 m` (khoét vòm xuyên qua cho người đi bộ) + **Khung giàn thép (Warren/Pratt Truss)** dài `16.0 m`, cao `4.6 m`, màu trắng/xanh ngọc (`TRUSS_STEEL`) bắc nối giữa hai tháp cổng | Lan can đá cổ cao `1.05 m`, trụ đá đầu cầu và **6 cột đèn đường cổ điển** (3 mỗi bên tại `s = -9, 0, +9 m`), phát sáng vàng ấm khi hoàng hôn |

### 3.6. Các Công trình Điểm nhấn & Khu phố Pastel (`#1.3`)

#### A. Công trình điểm nhấn đơn lẻ (Hero Landmarks)
Mỗi công trình có hàm tạo hình riêng trong `src/world/heroBuildings.js`, bảo đảm tỉ lệ khối, màu tường, hệ cửa vòm và mái khớp ảnh gốc:

| ID | Tên công trình | Tọa độ tâm `(x, y, z)` | Kích thước `(W × H × D)` | Hướng mặt tiền (`yaw`) | Đặc tả kiến trúc kiểm chứng được |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `H1` | **Palazzo Hồng 3 tầng đối xứng** | `(8.0, 0.0, -56.0)` | `34.0 × 13.5 × 16.0 m` | Hướng Nam (`+Z`) | Mặt tiền đối xứng màu `PINK_PALAZZO`; tầng trệt có **7 nhịp hiên vòm (arcade)** tối bên trong; tầng 2–3 chia đều lưới cửa sổ khung trắng; khối giữa rộng `9.0 m` nhô `1.2 m` có **vòm kính trung tâm cao 2 tầng** màu `#5D7E96`; mái thấp viền lan can đá trắng (`balustrade`) và vòm mái kính nhẹ giữa nóc. |
| `H2` | **Tòa nhà Kem uốn cong 3 tầng** | `(56.0, 0.0, -16.0)` | 2 cánh tạo góc cong `145°` (tổng dài `28.0 m`, cao `12.5 m`, sâu `11.5 m`) | Quay về Tây-Tây-Nam (nhìn vào quảng trường) | Tường màu `CREAM_WALL`; tầng trệt có **hàng cột vòm trắng** (8 nhịp arcade) rất rõ nét; tầng 2–3 dãy cửa sổ khung trắng thẳng hàng; mái ngói xám-đỏ thấp. |
| `H3` | **Cầu vòm vàng nối giữa hai tòa nhà** | `(-8.0, 0.0, 56.0)` | Nhịp cầu rộng `8.5 m`, sâu `6.0 m`, cao trần vòm `4.2 m`, đỉnh tường `8.8 m` | Trục Đông-Tây (cổng đi xuyên Bắc-Nam) | Khối hành lang tầng 2 màu `OCHRE_YELLOW` bắc ngang nối liền khối nhà hồng-vàng phía Tây `(-18, 0, 56)` và khối nhà vàng phía Đông `(0, 0, 56)`; khoét lỗ vòm rộng `4.4 m × cao 4.2 m` thông suốt lối đi bộ từ phố Nam vào quảng trường. |
| `H4` | **Tòa nhà xanh lam nhạt mặt tiền cổ điển** | `(9.5, 0.0, 62.0)` | `14.5 × 13.0 × 12.0 m` | Hướng Nam (`+Z`) | Tường màu `PASTEL_BLUE`; mặt tiền chia 3 gian có **3 vòm tối tầng trệt** (vòm giữa cao `4.2m`, 2 vòm bên `3.2m`); tầng 2 có ban công trung tâm lan can tối; đỉnh mặt tiền có đầu hồi cổ điển uốn bậc viền trắng (`pediment`). |
| `H5` | **Nhà hồng góc bo tròn (Corner Turret)** | `(26.0, 0.0, 66.0)` | `14.0 × 12.2 × 13.0 m` + khối trụ góc `r = 3.2 m` | Góc Đông-Nam | Thân nhà tường `TERRACOTTA_WALL` / `PINK_PALAZZO` 3 tầng; góc Tây-Nam/Đông-Nam có khối trụ tròn nhô ra có cửa sổ vòm cong; mái ngói đỏ đất nung `ROOF_TILE`. |
| `H6` | **Tòa nhà 2 tháp chóp nhọn xanh ngọc (Bờ Tây)** | `(-86.0, 0.0, -16.0)` | Thân chính `18.0 × 11.5 × 13.0 m` + 2 tháp cao `19.5 m` & `17.5 m` | Hướng Đông-Đông-Nam (đối diện Cầu Trung tâm) | Thân gạch màu `TERRACOTTA_WALL` 3 tầng có cửa vòm; 2 tháp vuông `4.4 × 4.4 m` đặt lệch 2 đầu khối nhà, đội **2 mái chóp nhọn đồng xanh ngọc (`VERDIGRIS`)** tạo điểm đối xứng thị giác qua sông với Tháp Đồng Hồ. |

#### B. Cụm Phố Cổ Phía Nam Quảng trường (`SouthOldTown`)
- **Vùng tọa độ:** `x ∈ [-42.0, 45.0]`, `z ∈ [32.0, 88.0]` (chừa lối đi bộ rộng `4.5 m` xuyên dưới Cầu vòm vàng `H3` và lối dạo ven rìa Nam quảng trường từ `z = 26 m` tới `z = 32 m`).
- **Mật độ & Cấu trúc:** Gồm `14–18` nhà phố Địa Trung Hải `2–4` tầng (`cao 7.5 m .. 13.5 m`), bao gồm `H3`, `H4`, `H5` cộng thêm các nhà phố liền kề:
  - Dãy Tây-Nam (`x: -40..-14, z: 42..72`): nhà hồng-vàng mái xám xanh `ROOF_SLATE` có ô cửa mái skylight, sát lối nối Cầu Nam.
  - Dãy Đông-Nam (`x: 16..44, z: 32..56`): tòa nhà hồng-kem góc có **mái chóp vuông xanh ngọc (`VERDIGRIS`)** tại `(27.0, 0.0, 40.0)` và tòa nhà xanh bạc hà mặt tiền cửa chớp tại `(38.0, 0.0, 52.0)`.
- **Bảng màu:** Luân phiên từ bộ pastel (`PINK_PALAZZO`, `CREAM_WALL`, `OCHRE_YELLOW`, `PASTEL_BLUE`, `MINT_PASTEL`, `PEACH_WALL`), mái ngói `ROOF_TILE` chiếm `~75%`, `VERDIGRIS` chiếm `~15%`, `ROOF_SLATE` chiếm `~10%`.

#### C. Khu Vườn Rau Cộng đồng (`AllotmentGarden`)
- **Vùng tọa độ:** Góc Tây-Nam bờ Đông tại tâm `(-48.0, 0.0, 98.0)`, kích thước tổng `36.0 m × 32.0 m` (`x ∈ [-66.0, -30.0]`, `z ∈ [82.0, 114.0]`).
- **Khoảng cách an toàn với sông:** Tại `z = 98`, bờ Đông sông ở `x ≈ -92 m` → cách mép Tây vườn rau `26 m` (vùng đệm là thảm cỏ, lối đi dạo ven sông và hàng cây liễu).
- **Cấu trúc ô bàn cờ:**
  - Nền đất nện nâu sáng (`#B89F7D`) chia mạng lưới `4 cột × 4 hàng` = **16 luống rau khung gỗ** (mỗi luống `6.2 m × 5.2 m`, lối đi giữa rộng `1.6 m`).
  - Khung viền gỗ nâu (`#6E4F35`, cao `0.30 m`), bên trong lớp đất tối (`#4C3A2B`) phủ các hàng rau xanh phân sắc độ (dùng `InstancedMesh` cho khóm rau bắp cải/luống lá và cọc giàn leo).
  - Thêm **2 giàn gỗ pergola** nhỏ và **1 chòi vườn mái bạt/gỗ** tại `(-56.0, 0.0, 112.0)`.

#### D. Bờ Tây Sông & Khu Phố Đông-Bắc (`WestBank` & `NorthEastQuarter`)
- **Bờ Tây Sông (`x ∈ [-150.0, -68.0]`, `z ∈ [-125.0, 52.0]`):**
  - Khoảng `32–42` nhà phố pastel `2–3` tầng xếp uốn lượn theo 2 vòng cung đồng tâm bám đường cong bờ sông (giữ khoảng lùi tối thiểu `6.5 m` tính từ mép bờ Tây sông làm đường dạo ven sông & hàng cây xanh).
  - Đảm bảo không có khối nhà nào giao cắt với lòng sông hoặc đầu Tây của 3 cây cầu.
- **Khu Phố Đông-Bắc & Rìa Đông (`x ∈ [28.0, 128.0]`, `z ∈ [-145.0, 35.0]`):**
  - Khoảng `28–36` nhà phố pastel `2–3` tầng tiếp nối phía sau Palazzo Hồng (`H1`) và Tòa nhà Kem (`H2`), bám uốn lượn theo đường vành đai phía Đông.
- **Tổng số công trình kiến trúc (`buildingCount`):** Đạt từ `85` đến `120` công trình toàn thị trấn (bao gồm `6` Hero Landmarks + Tháp Đồng Hồ + Nhà vòm bạc hà + các nhà phố hai bờ + nhà nông trại nhỏ trên sườn đồi).

#### E. Đường Nhựa Vành đai & Ô tô Di chuyển (`RingRoad & Traffic`)
- **Mạng lưới đường nhựa (`ROAD_ASPHALT`, rộng `7.5 m`, vạch đứt trắng giữa làn):**
  - **Tuyến vành đai Đông-Nam (`EAST_RING_SPLINE`):** Chạy từ rìa Nam `(20, 0.05, 130)` ôm cong sang Đông `(88, 0.05, 72)` → `(118, 0.05, 10)` → `(110, 0.05, -62)` → `(68, 0.05, -112)` → nối qua đầu Đông Cầu Đá Bắc `(-14, 0.05, -95)`.
  - **Tuyến vành đai Tây (`WEST_RING_SPLINE`):** Chạy từ đầu Tây Cầu Đá Bắc `(-54, 0.05, -95)` ôm sang Tây `(-128, 0.05, -72)` → `(-158, 0.05, -12)` → `(-146, 0.05, 58)` → nối qua Cầu Nam `(-92, 2.6, 58)` sang khu phố Nam và khép vòng về `(20, 0.05, 130)`.
- **Ô tô di chuyển (`AnimatedCars`):**
  - Số lượng: **8 ô tô low-poly** (thân xe + cabin kính + 4 bánh + 2 đèn pha trước + 2 đèn hậu đỏ), dài `4.0 m × rộng 1.8 m × cao 1.45 m`, nhiều màu sơn (trắng, đỏ rượu, bạc, xanh navy, vàng cát).
  - Chuyển động: Di chuyển liên tục dọc theo vòng lặp khép kín `RingRoad` (kèm qua Cầu Nam & Cầu Đá Bắc) với vận tốc `7.0 .. 11.0 m/s`, tự động tính `y = getWalkableHeight(x, z)` để leo dốc qua cầu mượt mà và xoay thân xe theo tangent spline.
  - Khi thanh giờ nắng `hour >= 18.0` hoặc `hour <= 6.5`, đèn pha và đèn hậu tự bật vật liệu phát sáng (`emissiveIntensity >= 1.5`).

### 3.7. Địa hình Đồi núi Xanh & Ruộng Bậc thang / Vườn nho (`ValleyTerrain`) (`#1.1`)
- **Miền địa hình:** Lưới mặt đất tổng thể kích thước `1000 m × 1000 m` (bán kính hiệu dụng `500 m`, `segments = 160 × 160`).
- **Hàm cao độ địa hình chuẩn `getTerrainHeight(x, z)`:**
  - **Vùng lòng chảo thị trấn (`r = hypot(x, z) <= 155 m`):** Cao độ phẳng `y = 0.0 m`, ngoại trừ hành lang dọc sông `RIVER_SPLINE` được khoét trũng mượt xuống `y = -5.5 m` tại tâm sông và vát lên `0.0 m` tại `dist = riverHalfWidth + 2.5 m`.
  - **Vùng chuyển tiếp chân đồi (`155 m < r <= 190 m`):** Tăng mượt bằng hàm `smoothstep(155, 190, r)`.
  - **Vùng đồi núi bao quanh (`190 m < r <= 460 m`):**
    - Cao độ tăng dần từ `0 m` lên `45 m .. 115 m` bằng tổng 3 tầng sóng sin/simplex noise đa tần (tạo dáng đồi tròn mềm mại, không gồ gai nhọn).
    - **Khe thung lũng dòng sông:** Nhân hệ số suy giảm (valley carving) dọc theo hành lang sông mở rộng ở phía Bắc quanh `(-15, -230)` và phía Tây-Nam quanh `(-145, 220)` (bán kính ảnh hưởng `55 m`) để dòng sông chảy lọt qua giữa hai dãy đồi xanh giống ảnh gốc.
- **Ruộng bậc thang & Vườn nho (Terraced Vineyards):**
  - Trên các sườn đồi ở vùng `r ∈ [175 m, 360 m]` (đặc biệt dày ở phía Bắc, Tây-Bắc và Đông-Bắc trong tầm nhìn ảnh gốc), áp dụng texture/vertex color dải sọc xanh olive & xanh non song song theo đường đồng mức, kết hợp `300–500` tán cây rừng và hàng cây ranh giới (`InstancedMesh`) cùng `6–8` nhà nông trại mái đỏ nhỏ rải rác trên sườn đồi.

---

## 4. Kiến trúc Kỹ thuật Three.js ES Module

### 4.1. Cấu hình tải không cần bước build (`index.html`)
- Sử dụng chuẩn HTML5 + Native ES Modules với `<script type="importmap">`:
```html
<script type="importmap">
{
  "imports": {
    "three": "https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js",
    "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.165.0/examples/jsm/"
  }
}
</script>
```
- Không yêu cầu Webpack, Vite, TypeScript compile step hay `node_modules` để chạy.
- Hỗ trợ chạy bằng bất kỳ static HTTP server nào (`npx serve .`, `python -m http.server`) hoặc publish trực tiếp dưới dạng web tĩnh.
- **Chế độ báo lỗi thân thiện:** Nếu mở qua `file://` bị trình duyệt chặn CORS ES Module hoặc mất kết nối CDN, thẻ `<noscript>` / `window.onerror` hiển thị thông báo rõ nguyên nhân và hướng dẫn khởi chạy cục bộ thay vì trang trắng.

### 4.2. Cấu trúc Thư mục & Phân tách Module
```text
riverside-town-3d/
├── index.html                      # Entrypoint HTML5 + importmap + HUD container
├── styles.css                      # Phong cách HUD glassmorphism gọn nhẹ, responsive
├── docs/
│   ├── ISSUES.md                   # Danh sách Issue & Claim Gate
│   └── SPEC.md                     # File đặc tả kỹ thuật này
└── src/
    ├── main.js                     # Bootstrap WebGLRenderer, Scene, Camera, loop, __SCENE_STATS__, __TELEPORT_TO__
    ├── config/
    │   ├── constants.js            # Palette màu, thông số camera Flycam, 6 presets, cấu hình ánh sáng
    │   └── layoutData.js           # Dữ liệu tọa độ khai báo (sông, cầu, hero buildings, cụm phố, dù, vườn)
    ├── systems/
    │   ├── textures.js             # Procedural CanvasTexture (gạch quảng trường, đồng hồ, ngói, đường, vườn nho)
    │   ├── navigation.js           # getWalkableHeight(x, z), kiểm tra va chạm 2D, teleport chuyển cảnh
    │   ├── controls.js             # Bộ điều khiển kép: Orbit/Aerial ↔ First-Person Walk
    │   └── lighting.js             # Sun DirectionalLight, HemisphereLight, Sky dome, Fog, đèn phố hoàng hôn
    ├── world/
    │   ├── terrain.js              # (#1.1) Địa hình thung lũng, đồi bậc thang, getTerrainHeight(x, z)
    │   ├── river.js                # (#1.1) Sông chữ S, mặt nước shader động, kè đá & bờ cỏ
    │   ├── bridges.js              # (#1.1) 3 cây cầu + getBridgeHeight(x, z) & kiểm tra OBB sàn cầu
    │   ├── plaza.js                # (#1.2) Quảng trường tròn (0,0,0), đài phun nước 3 tầng, khán đài 7 bậc
    │   ├── clockTowerMarket.js     # (#1.2) Tháp Đồng Hồ 25m, Nhà vòm bạc hà, 12 dù chợ & sạp hàng
    │   ├── heroBuildings.js        # (#1.3) 6 công trình điểm nhấn (H1..H6)
    │   ├── townBlocks.js           # (#1.3) Các dãy nhà phố pastel (Nam, Bờ Tây, Đông-Bắc)
    │   ├── gardenAndRoads.js       # (#1.3) Vườn rau 16 luống, đường vành đai & 8 ô tô chạy vòng lặp
    │   └── foliageAndProps.js      # (#1.3/#1.5) Cây xanh, liễu rủ, cột đèn, người đi bộ (InstancedMesh)
    └── ui/
        └── hud.js                  # (#1.4) Thanh 6 điểm tham quan, nút Orbit↔Walk, slider giờ nắng, minimap, FPS
```

### 4.3. Góc nhìn khởi đầu & 6 Điểm Tham quan (`LANDMARK_PRESETS`)
- **Camera khởi đầu (Preset `0` — Phím `1`):** Khớp trực tiếp góc chụp Flycam bức ảnh gốc:
  - `fov = 45°`, `near = 0.25`, `far = 1400`.
  - `orbit.position = [12, 74, 152]`, `orbit.target = [-14, 4, -12]`.

| Index | Phím | Tên hiển thị (`name`) | Orbit `position` → `target` | Walk `position (x, z)` → `lookAt (x, y, z)` (`yawDeg`, `pitchDeg`) | Nội dung khung hình kiểm chứng |
| :---: | :---: | :--- | :--- | :--- | :--- |
| `0` | `1` | **Toàn Cảnh Flycam** | `[12, 74, 152]` → `[-14, 4, -12]` | `[14, 102]` → `[-14, 4, -12]` (`yaw -166°`, `pitch +1°`) | Toàn thị trấn giống hệt góc chụp ảnh gốc (vườn rau dưới trái, phố Nam tiền cảnh, quảng trường giữa, sông chữ S & đồi núi hậu cảnh). |
| `1` | `2` | **Quảng Trường Tròn** | `[22, 18, 30]` → `[0, 2, -2]` | `[0, 17]` → `[0, 2.5, -2]` (`yaw 180°`, `pitch +2°`) | Đài phun nước xanh ngọc 3 tầng chính giữa `(0,0,0)`, sàn lát đồng tâm/nan hoa, khán đài 7 bậc & Palazzo Hồng phía sau. |
| `2` | `3` | **Tháp Đồng Hồ & Chợ Dù** | `[-6, 17, 32]` → `[-30, 9, 4]` | `[-18, 22]` → `[-30, 9, 4]` (`yaw -146°`, `pitch +18°`) | Cụm 12 dù chợ sắc màu, Nhà vòm xanh bạc hà và toàn thân Tháp Đồng Hồ cao 25.5m mái xanh ngọc. |
| `3` | `4` | **Cầu Trung Tâm & Tháp Đôi** | `[-32, 19, 20]` → `[-64, 5, -10]` | `[-41, -1.5]` → `[-86, 6, -16]` (`yaw -108°`, `pitch +5°`) | Đầu cầu Trung tâm nhìn xuyên 2 tháp cổng hồng, giàn thép trắng-xanh ngọc sang thẳng Tòa nhà 2 tháp xanh ngọc bờ Tây. |
| `4` | `5` | **Cầu Nam & Vườn Rau** | `[-50, 24, 114]` → `[-82, 3, 64]` | `[-68, 76]` → `[-92, 4, 58]` (`yaw -127°`, `pitch +4°`) | Cặp tháp cổng hồng Cầu Nam bắc qua sông, rặng liễu ven bờ và khu vườn rau 16 ô khung gỗ. |
| `5` | `6` | **Cầu Đá Bắc & Thung Lũng** | `[-8, 26, -54]` → `[-34, 2, -105]` | `[-18, -90]` → `[-34, 2.5, -95]` (`yaw -107°`, `pitch +2°`) | Cầu Đá 3 nhịp cổ điển kèm đèn đường, mặt sông chữ S uốn về thung lũng Bắc & sườn đồi vườn nho. |

> **Quy ước hướng nhìn Walk:** Tính trực tiếp từ `lookAt` với `dx = lookAt.x - pos.x`, `dz = lookAt.z - pos.z`, `yaw = Math.atan2(dx, dz)` (`0°` → `+Z` Nam, `+90°` → `+X` Đông, `±180°` → `-Z` Bắc, `-90°` → `-X` Tây; vector tiến `forward = (Math.sin(yaw), 0, Math.cos(yaw))`). Khi `index === 0` được gọi từ chế độ Walk bằng phím `1` hoặc click HUD, ứng dụng chuyển mượt sang `orbit` để hiện đúng góc Flycam; nếu gọi qua `window.__TELEPORT_TO__(index)` giữ nguyên chế độ hiện hành trừ khi truyền `{ mode }` tùy chọn.

---

## 5. Đặc tả Chế độ Tham quan Kép, Ánh sáng & HUD (Cho `Executor` — `#1.4`)

### 5.1. Chế độ 1 — Bay Toàn Cảnh (`mode = 'orbit'`)
- Sử dụng `OrbitControls` từ `three/addons/controls/OrbitControls.js`.
- Tham số bắt buộc:
  - `enableDamping = true`, `dampingFactor = 0.06`.
  - `minDistance = 8.0`, `maxDistance = 320.0`.
  - `minPolarAngle = 0.12` (~`7°`), `maxPolarAngle = Math.PI * 0.465` (~`83.7°`, cấm xuyên xuống dưới mặt đất).
  - `screenSpacePanning = false` (pan song song mặt đất `XZ`).
  - Trong vòng lặp update: kẹp `controls.target.x ∈ [-180, 180]`, `controls.target.z ∈ [-200, 180]`, và `controls.target.y = Math.max(0.5, getTerrainHeight(tx, tz) + 0.5)`.
  - Camera `position.y` luôn bị kẹp `>= getWalkableHeight(cx, cz) + 2.0`.

### 5.2. Chế độ 2 — Đi Bộ Tham Quan (`mode = 'walk'`)
- **Cao độ mắt người:** `EYE_HEIGHT = 1.75 m` tính từ bề mặt đi bộ tại chân người (`camera.position.y = getWalkableHeight(px, pz) + 1.75`).
- **Di chuyển:**
  - Bàn phím: `W/S` hoặc `ArrowUp/ArrowDown` (tiến/lùi), `A/D` hoặc `ArrowLeft/ArrowRight` (sang trái/phải), giữ `Shift` chạy nhanh.
  - Vận tốc chuẩn: đi bộ `6.0 m/s`, chạy nhanh (`Shift`) `12.0 m/s`, có gia tốc khởi động/dừng mượt (`damping`).
- **Xoay góc nhìn kép (Hỗ trợ cả PointerLock lẫn Non-PointerLock):**
  1. *Kéo chuột (Drag-to-look)*: Hoạt động mặc định ngay khi vào chế độ Walk (nhấn giữ chuột trái + kéo trên canvas để xoay yaw/pitch, pitch giới hạn `[-75°, +75°]`).
  2. *PointerLock tùy chọn*: Nút `"Khóa chuột (FPS)"` hoặc nhấp đúp trên canvas kích hoạt `canvas.requestPointerLock()`; nhấn `Esc` thoát khóa chuột mà không thoát chế độ Walk.
  3. *Nút điều khiển trên màn hình (On-screen Pad)*: Cụm nút mũi tên `↑ ↓ ← →` và xoay trái/phải nhỏ gọn hiển thị ở góc dưới-phải khi đang ở chế độ Walk (phục vụ thiết bị cảm ứng, touchpad hoặc môi trường không dùng PointerLock).
- **Hàm cao độ bề mặt đi bộ `getWalkableHeight(x, z)`:**
  1. Kiểm tra nếu `(x, z)` nằm trong **OBB mặt cầu** của 1 trong 3 cây cầu (với bề rộng cho phép `W_walk = W_bridge - 0.9 m` để không đi sát mép lan can): trả về `y_bridge(s)` theo công thức parabol tại Mục 3.5.
  2. Nếu `(x, z)` nằm trong cung **Khán đài bán nguyệt** (`r ∈ [26, 39]`, `theta ∈ [-112°, +20°]`): trả về cao độ bậc đá tương ứng `floor((r - 26) / 1.857) * 0.45` (nội suy mượt theo bước chân `lerp` để camera không giật cục khi leo bậc!).
  3. Ngược lại: trả về `Math.max(0.0, getTerrainHeight(x, z))`.
- **Chuyển đổi vị trí khi bật `Orbit → Walk`:**
  - Nếu `controls.target` hiện tại nằm ở vùng đi bộ hợp lệ (không trong sông, không trong collider nhà, trong bán kính `155 m`), đặt chân người chơi tại `(target.x, target.z)` quay theo hướng camera; nếu không hợp lệ, tự động rơi về điểm an toàn gần nhất hoặc Preset `1` (`Quảng Trường Tròn: [0, 17]`).
- **Xử lý va chạm & Bất biến di chuyển (Walk Invariants):**
  - Người đi bộ (bán kính thân `R_player = 0.55 m`) trượt mượt dọc theo bề mặt va chạm (slide resolution theo trục `X` và `Z` độc lập), không bị khựng chết.
  - **Cấm rơi xuống sông:** Nếu điểm tiếp theo nằm trong hành lang sông (`distToRiverCenter < riverHalfWidth + 0.6 m`) VÀ KHÔNG thuộc OBB sàn của 1 trong 3 cây cầu → chặn bước di chuyển vào sông.
  - **Cấm bước ra khỏi mép bên cầu:** Khi đang ở trên OBB cầu, chỉ cho phép đi dọc theo hướng cầu vào bờ ở 2 đầu (`|s| >= L/2`), chặn vượt qua 2 lan can bên (`|lateral| > W_walk / 2`).
  - **Cấm xuyên kiến trúc & biên thế giới:** Đẩy trượt ra ngoài các AABB/OBB tòa nhà, hình trụ Đài Phun Nước (`r = 5.8 m`), Tháp Đồng Hồ và giữ `hypot(x, z) <= 165.0 m`.

### 5.3. Hệ thống Ánh sáng & Thanh trượt Giờ nắng (`src/systems/lighting.js`)
- Biến điều khiển `timeOfDay ∈ [6.0, 20.5]` (giờ trong ngày), **mặc định khởi đầu `16.4` (Chiều vàng gốc ~ 16:24)** khớp bức ảnh tham chiếu:
  - **Sáng (`hour = 8.5`):** Nắng từ hướng Đông (`azimuth ≈ 105°`, `elevation ≈ 32°`), màu nắng sáng ấm nhẹ `#FFF3DA`, bầu trời xanh trong `#7FB5E6`, sương nhẹ `#D8E7F2`, đèn phố tắt (`emissive = 0`).
  - **Chiều vàng gốc (`hour = 16.4` — Default):** Nắng chiếu xiên từ hướng Tây / Tây-Tây-Nam (`azimuth ≈ 258°`, `elevation ≈ 24°`), đổ bóng dài mềm về phía Đông / Đông-Đông-Bắc giống hệt ảnh gốc; `DirectionalLight` màu `#FFE1B0` (`intensity = 2.6`), `HemisphereLight` (`sky #B9D6EC`, `ground #8D7C68`, `intensity = 0.95`), `FogExp2('#D9D7CE', 0.00145)`, tone mapping `THREE.ACESFilmicToneMapping`, `toneMappingExposure = 1.05`.
  - **Hoàng hôn lên đèn (`hour = 19.3`):** Nắng thấp sát chân trời Tây (`elevation ≈ 5°`), màu cam đỏ `#FF8E53` (`intensity = 1.1`), bầu trời chuyển tím-cam hoàng hôn, bật vật liệu phát sáng ấm (`#FFD27D`) cho toàn bộ **cột đèn đường, đèn Cầu Đá Bắc, đèn quảng trường, cửa sổ các tòa nhà chọn lọc và đèn pha ô tô**, cộng tối đa `4` `PointLight` cục bộ chiến lược (tại Đài phun nước, Tháp Đồng Hồ, Cầu Trung tâm, Cầu Đá Bắc) để không làm giảm FPS.

### 5.4. Giao diện HUD (`src/ui/hud.js`)
- Thiết kế gọn nhẹ dạng translucent panel, có nút thu gọn/mở rộng (`H` hoặc nút icon) để ngắm toàn màn hình không vướng UI:
  1. **Thanh góc trên-trái:** Tiêu đề thị trấn + bộ đếm **FPS** + chế độ hiện tại (`Bay Toàn Cảnh` / `Đi Bộ Tham Quan`) + nút chuyển đổi `Orbit ↔ Walk` (phím `V` hoặc click).
  2. **Thanh dưới-giữa:** **6 nút chọn nhanh địa danh** (`1`–`6`) có highlight nút đang chọn.
  3. **Bảng góc trên-phải:** Thanh trượt **Giờ nắng** (`6:00` → `20:30`) kèm 3 nút chọn nhanh (`Sáng` / `Chiều vàng` / `Hoàng hôn`), nút bật/tắt nhãn địa danh 3D (hoặc **bản đồ nhỏ 2D Canvas `140×140px`** hiển thị dòng sông chữ S, 3 cầu, quảng trường và mũi tên vị trí + hướng nhìn của người dùng theo thời gian thực).
  4. **Góc dưới-phải:** Hộp hướng dẫn phím tắt ngắn gọn (`WASD`, `Kéo chuột`, `1–6`, `V`, `H`) + cụm nút điều khiển cảm ứng/không PointerLock khi ở chế độ Walk.

---

## 6. Ngân sách & Mục tiêu Hiệu năng (Cho `Perf Demon` — `#1.5`)

Tất cả các chỉ số dưới đây là **ngưỡng định lượng bắt buộc** được kiểm tra tự động qua `window.__SCENE_STATS__` và DevTools/Playwright:

| Hạng mục đo | Giới hạn tối đa / tối thiểu (Hard Gate) | Mục tiêu tối ưu (Target) | Biện pháp kỹ thuật bắt buộc |
| :--- | :--- | :--- | :--- |
| **Draw Calls** (`renderer.info.render.calls`) | `<= 180` (ở mọi preset `0..5`) | `<= 120` | Bắt buộc dùng `THREE.InstancedMesh` cho mọi đối tượng lặp; gộp hình học tĩnh cùng vật liệu (`mergeGeometries`) trong cụm nhà phố. |
| **Triangles** (`renderer.info.render.triangles`) | `<= 350,000` | `<= 250,000` | Tán cây low-poly dạng icosahedron/sphere `detail <= 1`, cột trụ `6–12` cạnh, lưới địa hình `<= 160 × 160`. |
| **Số lượng `InstancedMesh`** (`instancedMeshCount`) | `>= 8` | `>= 10` | Bắt buộc instancing cho: (1) thân cây thường, (2) tán cây thường, (3) tán liễu rủ, (4) cột đèn đường, (5) người đi bộ thân/đầu, (6) dù chợ/khung sạp, (7) khóm rau vườn cộng đồng, (8) mái/cửa sổ lặp hoặc bụi cây đồi. |
| **Khung hình (`fps`)** | `>= 30 FPS` (máy phổ thông / GPU tích hợp) | `>= 55 FPS` | Không cấp phát object (`new Vector3`, `new Matrix4`) trong `requestAnimationFrame`; dùng `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))`. |
| **Shadow Map** | `2048 × 2048` (`PCFSoftShadowMap`), duy nhất `1` đèn đổ bóng (`sunLight`) | `2048 × 2048`, frustum bó `[-165, 165]` | Tắt `castShadow` cho cỏ/vườn rau/cây đồi xa (`r > 165 m`); `shadow.bias = -0.0005`, `shadow.normalBias = 0.04` chống shadow acne. |
| **Đèn cục bộ (`PointLight`)** | `<= 4` đèn khi hoàng hôn, `0` đèn vào ban ngày | `0` ban ngày / `<= 4` hoàng hôn | Hiệu ứng cửa sổ sáng và bóng đèn cột dùng `emissive` trên vật liệu chia sẻ thay vì tạo hàng chục `PointLight`. |
| **Dung lượng gói triển khai** | `< 5.0 MB` (không tính CDN Three.js) | `< 500 KB` | 100% procedural `CanvasTexture` + ES Modules nhẹ, không lưu file `.png`/`.glb` nặng trong repo. |
| **Thời gian sẵn sàng (`ready`)** | `<= 3,000 ms` sau khi module nạp xong | `<= 1,500 ms` | Khởi tạo đồng bộ tối ưu, không chờ tải nhiều file rời rạc. |

---

## 7. Hợp đồng Kiểm định Tự động (`Research` & `Probe`)

Ứng dụng bắt buộc gắn hai đối tượng/hàm toàn cục sau lên `window` trong `src/main.js`:

### 7.1. Object `window.__SCENE_STATS__`
Chỉ gán `ready: true` sau khi toàn bộ cảnh vật đã thêm vào `scene` và ít nhất **1 frame render đầu tiên** hoàn tất không có ngoại lệ. Các trường động (`mode`, `drawCalls`, `triangles`, `fps`, `activeLandmark`, `timeOfDay`, `camera`) cập nhật liên tục trong render loop:

```ts
interface LandmarkStat {
  index: number;           // 0..5
  id: string;              // 'overview' | 'plaza' | 'clock-market' | 'central-bridge' | 'south-bridge-garden' | 'north-bridge-valley'
  name: string;            // Tên tiếng Việt hiển thị trên HUD
  position: [number, number, number];
}

interface SceneStats {
  ready: boolean;                // true ngay sau frame render đầu tiên hoàn tất
  mode: 'orbit' | 'walk';        // Chế độ điều khiển hiện hành
  timeOfDay: number;             // Giờ nắng hiện hành (6.0..20.5, mặc định 16.4)
  activeLandmark: number;        // Chỉ số preset gần nhất (0..5)
  buildingCount: number;         // Tổng số tòa nhà & công trình kiến trúc (>= 85)
  bridgeCount: 3;                // Cố định đúng 3 cây cầu
  treeCount: number;             // Tổng số cây được render (bao gồm cả instances, >= 250)
  umbrellaCount: number;         // Số dù chợ (10..14, chuẩn 12)
  carCount: number;              // Số ô tô đang chạy trên đường vành đai (>= 6)
  instancedMeshCount: number;    // Số lượng THREE.InstancedMesh trong scene (>= 8)
  drawCalls: number;             // renderer.info.render.calls
  triangles: number;             // renderer.info.render.triangles
  fps: number;                   // Số nguyên FPS trượt trung bình (EMA / cửa sổ 500ms)
  camera: {
    position: [number, number, number];
    target: [number, number, number];
  };
  landmarks: LandmarkStat[];     // Mảng đúng 6 phần tử theo Mục 4.3
}
```

### 7.2. Hàm điều khiển kiểm thử tự động
1. **`window.__TELEPORT_TO__(index, options?)`** *(Bắt buộc)*:
   - Tham số: `index: number` (`0..5`), `options?: { instant?: boolean, mode?: 'orbit' | 'walk' }`.
   - Hành vi:
     - Nếu `index` ngoài `[0, 5]` hoặc không phải số nguyên: trả về `{ ok: false, error: 'INVALID_LANDMARK_INDEX' }` và không ném exception ra console.
     - Nếu `options?.mode` được truyền (`'orbit'` hoặc `'walk'`), chuyển chế độ trước khi đặt camera.
     - Mặc định khi gọi từ script kiểm thử (`options?.instant !== false`): đặt vị trí camera & target ngay lập tức (bỏ qua lerp), gọi `controls.update()`, render 1 frame và cập nhật ngay `window.__SCENE_STATS__`.
     - Trả về `{ ok: true, index, mode, landmark: landmarks[index], camera: stats.camera }`.
2. **`window.__SET_MODE__(mode)`** *(Hỗ trợ kiểm định tự động)*:
   - Nhận `'orbit' | 'walk'`, chuyển chế độ mượt, cập nhật HUD và `window.__SCENE_STATS__.mode`, trả về `{ ok: true, mode }`.
3. **`window.__SET_TIME_OF_DAY__(hour)`** *(Hỗ trợ kiểm định tự động)*:
   - Kẹp `hour` vào `[6.0, 20.5]`, cập nhật ngay ánh sáng, bầu trời, đèn phố hoàng hôn, thanh trượt HUD và `window.__SCENE_STATS__.timeOfDay`.

---

## 8. Trường hợp Biên & Chế độ Lỗi (Edge Cases & Error Modes)

| Tình huống biên / Chế độ lỗi | Hành vi bắt buộc của hệ thống |
| :--- | :--- |
| **Resize cửa sổ trình duyệt / màn hình dọc mobile** | Cập nhật `camera.aspect`, `camera.updateProjectionMatrix()`, `renderer.setSize(w, h)` và giữ `pixelRatio <= 2`; thanh HUD tự co gọn (`flex-wrap`) không che khuất tâm khung hình. |
| **Tab trình duyệt bị chuyển sang nền (background tab)** | Kẹp `dt = Math.min(clock.getDelta(), 0.05)` để ô tô, tia nước đài phun và bước đi bộ không nhảy vọt xuyên tường khi quay lại tab. |
| **Trình duyệt từ chối `requestPointerLock()`** | Bắt lỗi im lặng (không gây unhandled promise rejection), giữ nguyên chế độ kéo chuột (drag-to-look) + nút điều hướng trên màn hình hoạt động bình thường. |
| **Mất ngữ cảnh WebGL (`webglcontextlost`)** | Ngăn hành vi mặc định (`e.preventDefault()`), tạm dừng vòng lặp render, hiển thị thông báo nhẹ trên HUD và tự khôi phục khi nhận `webglcontextrestored`. |
| **Đi bộ băng qua ranh giới bờ đất ↔ đầu cầu** | Ở 2 đầu mỗi cây cầu (`s = ±L/2`), `y_bridge(±L/2) = 0.10..0.15 m` và được nối bằng dốc chuyển tiếp dài `1.5 m` về `y = 0.0 m`, đồng thời camera nội suy cao độ `lerp(currentY, targetY, 0.25)` để không bị giật khung hình. |
| **Đi bộ leo bậc thang khán đài bán nguyệt** | Bậc cao `0.45 m`, dùng hàm nội suy dọc theo `y` (`lerp`) giúp người chơi bước lên cả 7 bậc mượt mà; tường chắn đỉnh bậc (`r = 39 m`) chặn nhảy rơi tự do ra phía sau bồn cây. |
| **Người dùng nhấn đồng thời phím `W+A` (đi chéo)** | Chuẩn hóa vector hướng di chuyển trên mặt phẳng `XZ` (`dir.normalize()`) để tốc độ đi chéo không vượt quá `1.0×` tốc độ thẳng. |
| **Đang mở input / slider trên HUD rồi bấm phím `1`–`6`** | Phím tắt `1`–`6`, `V`, `H` vẫn hoạt động trừ khi focus đang ở ô nhập text; tránh xung đột sự kiện `keydown` với slider (chỉ dùng `ArrowLeft/Right` cho slider khi slider đang focus). |

---

## 9. Tiêu chí Nghiệm thu Kiểm chứng được (Testable Acceptance Criteria)

Bản dựng trên nhánh `feat/riverside-town-3d` chỉ đạt yêu cầu giao **Engineering Manager review** và **Lander merge vào `main`** khi vượt qua **100%** các tiêu chí sau:

### 9.1. Kiểm định Tải & Cấu trúc (`#1.1`–`#1.5`)
- [ ] **AC-01:** Tải `index.html` qua HTTP tĩnh trả về `0` lỗi Console (`console.error === 0`, `pageerror === 0`) và `0` cảnh báo WebGL shader compile error.
- [ ] **AC-02:** `window.__SCENE_STATS__.ready === true` trong vòng `<= 3,000 ms`; tổng dung lượng toàn bộ mã nguồn dự án `< 5 MB`.
- [ ] **AC-03:** `window.__SCENE_STATS__` chứa đủ các khóa bắt buộc với giá trị hợp lệ: `bridgeCount === 3`, `buildingCount >= 85`, `treeCount >= 250`, `umbrellaCount` trong `[10, 14]`, `carCount >= 6`, `instancedMeshCount >= 8`, `landmarks.length === 6`.

### 9.2. Kiểm định Không gian & Đối chiếu Ảnh gốc (`#1.1`, `#1.2`, `#1.3`)
- [ ] **AC-04:** Chụp ảnh ở Preset `0` (`window.__TELEPORT_TO__(0)`): nhìn rõ đồng thời Quảng trường Tròn + Đài phun nước xanh ngọc ở trung tâm, Khán đài bán nguyệt Đông-Bắc, Tháp Đồng Hồ + Chợ Dù ở Tây quảng trường, dòng sông chữ S cùng 3 cây cầu (Cầu Nam 2 tháp cổng hồng, Cầu Trung tâm giàn thép + 2 tháp cổng, Cầu Đá 3 nhịp phía Bắc), Palazzo Hồng, Tòa Kem, cụm phố cổ phía Nam (cầu vòm vàng, nhà xanh lam 3 vòm, nhà hồng góc bo tròn), Vườn rau cộng đồng góc dưới-trái, Tòa 2 tháp bờ Tây và dãy đồi núi vườn nho phía sau.
- [ ] **AC-05:** Không có hiện tượng tòa nhà mọc giữa lòng sông, cầu hở khe so với bờ đất hoặc z-fighting nhấp nháy trên mặt quảng trường/đường nhựa khi lia camera.
- [ ] **AC-06:** Ô tô trên đường vành đai di chuyển liên tục (vị trí thay đổi sau `1s`) và bám sát mặt đường/mặt cầu.

### 9.3. Kiểm định Tương tác Tham quan & HUD (`#1.4`)
- [ ] **AC-07:** Gọi lần lượt `window.__TELEPORT_TO__(0)` đến `window.__TELEPORT_TO__(5)` đều trả về `{ ok: true }`, cập nhật `activeLandmark` và đưa camera đến đúng từng địa danh không bị vật thể che kín tầm nhìn.
- [ ] **AC-08:** Chuyển sang `mode = 'walk'` (`window.__SET_MODE__('walk')` hoặc nút HUD / phím `V`):
  - Giữ `W` tiến tới từ `(-41, -1.5)` hướng Tây đi qua toàn bộ **Cầu Trung tâm**: cao độ camera tăng mượt lên `~4.55 m` (`2.80 + 1.75 m`) ở giữa cầu rồi hạ xuống `~1.90 m` ở đầu bờ Tây, không rơi xuống mặt nước (`y = -3.5 m`).
  - Thử bước thẳng vào Đài phun nước `(0, 0)` hoặc bước xuống lòng sông ngoài vùng cầu: vị trí bị chặn lại ở biên an toàn.
- [ ] **AC-09:** Kéo thanh trượt giờ nắng (hoặc gọi `window.__SET_TIME_OF_DAY__(8.5)`, `16.4`, `19.3`): góc bóng đổ thay đổi rõ rệt và ở `19.3` (Hoàng hôn) đèn đường, đèn Cầu Đá Bắc và đèn xe tự động phát sáng.

### 9.4. Kiểm định Hiệu năng (`#1.5` — `Perf Demon`)
- [ ] **AC-10:** Ở tất cả 6 điểm preset (`0..5`), `window.__SCENE_STATS__.drawCalls <= 180` và `triangles <= 350000`.
- [ ] **AC-11:** Duy trì `window.__SCENE_STATS__.fps >= 30` (trên GPU phần cứng tăng tốc) và `renderer.getPixelRatio() <= 2`.

---

## 10. Phân công Trách nhiệm Thực thi (Mapping cho Engineering Manager)

| Thành viên | Sub-issue | Trách nhiệm trực tiếp theo đặc tả |
| :--- | :--- | :--- |
| **Executor** | `#1.1` → `#1.4` | Dựng toàn bộ file `index.html`, `styles.css`, `src/config/*`, `src/world/*`, `src/systems/*`, `src/ui/hud.js` theo đúng tọa độ Mục 3, điều khiển kép Mục 5 và xuất đủ hợp đồng Mục 7. |
| **Perf Demon** | `#1.5` | Rà soát & tối ưu `InstancedMesh`, gộp geometry cụm nhà phố, cân chỉnh shadow frustum/bias, kiểm soát `drawCalls <= 180`, `triangles <= 350,000`, `fps >= 30`, gói `< 5 MB` (Mục 6). |
| **Research** | `#1.5` | Chạy kiểm định tự động `AC-01` → `AC-11`, xác minh `window.__SCENE_STATS__`, chụp screenshot đối chiếu 6 góc `window.__TELEPORT_TO__(0..5)` với ảnh gốc. |
| **Engineering Manager** | `#1.5` | Review kiến trúc module, tính tuân thủ SPEC và ký duyệt PR trên nhánh `feat/riverside-town-3d`. |
| **Lander** | `#1.5` | Thực hiện merge duy nhất vào nhánh `main` sau khi toàn bộ AC và review đạt xanh. |
