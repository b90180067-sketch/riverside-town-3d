# Đặc tả Kỹ thuật — Cảnh 3D Thị trấn Bên Sông (`riverside-town-3d`)

> **Vai trò biên soạn:** Formalizer (Chuẩn hóa Yêu cầu & Đặc tả Kỹ thuật)  
> **Phiên bản:** `2.0.0` *(bảo toàn toàn bộ đặc tả nền `v1.0.0` Mục 1–9 và bổ sung đặc tả nâng cấp Anime World 3D từ Mục 10 trở đi)*  
> **Liên kết Issue:**
> - **Epic `#1` (`#1.1` → `#1.5`):** `MERGED` tại commit `488a3fb` trên nhánh `main`  
> - **Epic `#2` (`#2.1` → `#2.6`):** `CLAIMED` trong `docs/ISSUES.md`  
> **Nhánh triển khai hiện hành:** `feat/anime-world-detail-upgrade` (tách từ `main` `488a3fb`; không merge trực tiếp vào `main`; chỉ duy nhất `Lander` merge sau review & kiểm định xanh)  
> **Nguồn tham chiếu:**
> - Ảnh chụp toàn cảnh từ trên cao thị trấn châu Âu bên sông (`image.png`) — nền kiến trúc & bố cục `v1.0.0`  
> - Bộ kỹ năng `anime-world-3d.skill` (`SKILL.md`, `references/video-specs.md`, `assets/starter/src/*.ts`, `starter-output.png`, `tree.png`) — nâng cấp chi tiết mỹ thuật, shader & sinh thái `v2.0.0`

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

## 10. Nâng cấp Chi tiết Anime World 3D — Phạm vi & Kiến trúc Module (`v2.0.0` · Epic `#2`)

### 10.1. Bất biến Bảo toàn Nền tảng `v1.0.0` (Backward-Compatibility Invariants)
Mọi thay đổi thuộc Epic `#2` (`#2.1`–`#2.6`) **bắt buộc** giữ nguyên 100% các bất biến sau:
1. **Runtime không cần build:** Chạy trực tiếp bằng **HTML5 + Three.js `0.165.0` Native ES Modules (`importmap`)** tại `index.html`, không thêm bundler/transpiler/TypeScript compile step, tổng dung lượng toàn bộ repo `< 5.0 MB`, `0` lời gọi network/storage ngoài CDN `three@0.165.0` trong `importmap`.
2. **Bảo toàn 100% bố cục & địa danh:** Giữ nguyên toàn bộ tọa độ và hình học của **16/16 địa danh**, `3` cây cầu parabol (`SouthBridge`, `CentralBridge`, `NorthStoneBridge`), `>= 85` (`~100`) công trình kiến trúc pastel Địa Trung Hải trong `GeometryBatcher`, hệ đi bộ `Orbit ↔ Walk` bám cao độ `getWalkableHeight(x, z)`, `6` điểm dừng (`LANDMARK_PRESETS[0..5]`), `8` ô tô chạy vòng lặp, `34` người đi bộ và `4` khung giờ ánh sáng (`morning`, `afternoon`, `sunset`, `night`).
3. **Tương thích ngược hợp đồng kiểm định:** Giữ nguyên 100% các khóa gốc của `window.__SCENE_STATS__` (bao gồm cả 16 cờ boolean gắn trên mảng `landmarks`), `window.__TELEPORT_TO__`, `window.__SET_MODE__` và `window.__SET_TIME_OF_DAY__`.

### 10.2. Kiến trúc Module Mới & Module Nâng cấp trong `src/`
```text
riverside-town-3d/src/
├── config/
│   ├── constants.js                  [NÂNG CẤP] Thêm ANIME_PALETTE, ANIME_LIGHT_TINTS (4 khung giờ), cấu hình cỏ/sóng/LOD
│   └── layoutData.js                 [GIỮ NGUYÊN] Tọa độ 16 địa danh, sông, 3 cầu, vườn rau, đường vành đai
├── systems/
│   ├── animeAir.js                   [MỚI #2.1] ANIME_UNIFORMS dùng chung, hexToLinearVec3(), COMMON & FRAG GLSL, hàm dirtPath/mask đồng bộ JS↔GLSL
│   ├── lighting.js                   [NÂNG CẤP #2.1] Đồng bộ ANIME_UNIFORMS theo 4 khung giờ, Sky Dome mây tích FBM trôi động, quầng nắng nhẹ
│   ├── textures.js                   [NÂNG CẤP #2.1] Bổ sung inject sóng mọc uWave (onBeforeCompile) cho vật liệu kiến trúc batchedGroup
│   ├── batcher.js / controls.js / navigation.js [GIỮ NGUYÊN]
├── world/
│   ├── terrain.js                    [NÂNG CẤP #2.2] ShaderMaterial địa hình vẽ tay 2 tông cỏ + lối mòn đất mép nham nhở + vườn nho + sóng uWave
│   ├── animeGrassAndFlowers.js       [MỚI #2.2/#2.4] Thảm cỏ góc vàng InstancedBufferGeometry uốn gió t², hoa dại 3 màu, bụi cây cụm lá, nấm nhỏ, mask loại trừ 6 lớp
│   ├── foliageAndProps.js            [NÂNG CẤP #2.3] Cây anime 11-cụm lá aClusterNormal (xanh + >=12 cây vàng thu #C9A227), liễu rủ anime ven sông, LOD rừng đồi xa r>165m
│   ├── animeRocksAndDistantHills.js  [MỚI #2.3/#2.4] Đá tảng Icosahedron gọt mặt phẳng + flake 3 tần số + vết nứt + rêu hướng lên; 3 lớp dãy núi xa mờ sương
│   ├── animeParticles.js             [MỚI #2.4] Hệ hạt giải tích GPU (drag=1.3, g=-5.5): sao 4 cánh phép thuật + lá bay + quầng sáng mềm không cháy trắng
│   ├── river.js / bridges.js / plaza.js / clockTowerMarket.js / heroBuildings.js / townBlocks.js / gardenAndRoads.js
│                                     [NÂNG CẤP NHẸ #2.4] Đồng bộ thời gian đóng băng ?t và cắt sóng uWave trên mặt nước sông
├── ui/
│   └── hud.js                        [NÂNG CẤP #2.4] Thêm nút "Sóng mọc" (phím G) phát lại hiệu ứng uWave + badge trạng thái khi ?t đang đóng băng
└── main.js                           [NÂNG CẤP #2.1-#2.5] Đọc ?t=<seconds>, vòng đời uWave, window.__TRIGGER_WAVE__, window.__CHECK_EXCLUSION_ZONES__, mở rộng __SCENE_STATS__.animeUpgrade
```

### 10.3. Bảng Giao diện Export Chuẩn cho Các Module Mới

| Module | Hàm / Hằng số export bắt buộc | Đầu vào | Đầu ra |
| :--- | :--- | :--- | :--- |
| `src/systems/animeAir.js` | `ANIME_UNIFORMS`, `WAVE_CONFIG`, `hexToLinearVec3(hex)`, `COMMON`, `FRAG`, `dirtPathDistJS(x, z)`, `patchMaterialWithWave(mat)` | Tham số tọa độ hoặc `THREE.Material` | Uniform object chia sẻ, chuỗi GLSL chuẩn và hàm khoảng cách đường mòn đồng bộ JS↔GLSL |
| `src/world/animeGrassAndFlowers.js` | `buildAnimeGrassAndEcosystem(scene, deps)` | `{ riverSystem, terrainSystem, bridgesSystem, roadCurve, placedFootprints, qualityTier }` | `{ grassClumpCount, wildflowerCount, bushCount, mushroomCount, instancedMeshCount, checkExclusions(), setQualityTier(tier) }` |
| `src/world/animeRocksAndDistantHills.js` | `buildAnimeRocksAndDistantHills(scene, deps)` | `{ riverSystem, terrainSystem, bridgesSystem, roadCurve, placedFootprints }` | `{ mossyBoulderCount, distantMountainLayerCount, boulderPositions, instancedMeshCount, checkExclusions() }` |
| `src/world/animeParticles.js` | `buildAnimeParticles(scene, deps)` | `{ goldenTreePositions, plazaCenter }` | `{ analyticParticleCount, softGlowEnabled, update(elapsed) }` |

---

## 11. Đặc tả Toán học & GLSL Chuẩn (`src/systems/animeAir.js` & Shaders)

### 11.1. Uniform Dùng chung (`ANIME_UNIFORMS`)
Mọi `ShaderMaterial` mới đều nhận tham chiếu trực tiếp cùng một bảng uniform (tránh cập nhật lặp nhiều nơi, `0` cấp phát mỗi frame):

```js
export const WAVE_CONFIG = {
  origin: [0, 0, 0],     // Tâm Đài phun nước Quảng trường Tròn
  speed: 110.0,          // m/s — mở trọn khu thị trấn (165m) trong 1.5s, toàn đồi núi (460m) trong 4.2s
  maxRadius: 600.0,      // >= bán kính địa hình (500m) + lề an toàn; uWave >= maxRadius coi như hoàn tất 100%
  glowBandWidth: 4.5,    // Bề rộng dải sáng xanh-vàng tại mặt sóng đang lan (m)
};

export const ANIME_UNIFORMS = {
  uTime:          { value: 0.0 },
  uWave:          { value: 600.0 },                          // Khi mở trang thường có thể chạy 0 -> 600; khi ?t=8 nhận min(600, t*110) = 600
  uWaveMax:       { value: WAVE_CONFIG.maxRadius },
  uWaveOrigin:    { value: new THREE.Vector3(0, 0, 0) },
  uWaveGlowColor: { value: new THREE.Color(0.55, 1.0, 0.28) },
  uSun:           { value: new THREE.Vector3(-0.60, 0.70, 0.38).normalize() },
  uShade:         { value: new THREE.Color(0.24, 0.35, 0.56) }, // Linear RGB: bóng tối pha xanh lam
  uSunTint:       { value: new THREE.Color(1.15, 1.07, 0.90) }, // Linear RGB: nắng ấm Địa Trung Hải
  uFogColor:      { value: new THREE.Color(0xd9d7ce) },
  uFogDensity:    { value: 0.00145 },
  uNightFactor:   { value: 0.0 },
};
```

### 11.2. Luật cứng GLSL & Không gian Màu (Hard GLSL Invariants)
Mọi shader trong dự án phải tuân thủ nghiêm ngặt 4 luật cứng sau; bất kỳ vi phạm nào đều là lỗi chặn review PR:
1. **`discard` chỉ hợp lệ trong `FRAG`, cấm tuyệt đối trong `COMMON`:**
   - `COMMON` chỉ chứa khai báo uniform và các hàm thuần toán (`hash1`, `noise2`, `cel`, `sunlit`, `dirtPathDist`). Vertex shader **chỉ** ghép `COMMON`.
   - `FRAG = COMMON + ...` chứa hàm `finish(vec3 col, vec3 w)` có lệnh `if (uWave < uWaveMax - 0.5 && d > uWave) discard;`. Chỉ fragment shader mới ghép `FRAG`.
2. **Chuyển đổi màu Linear & kết thúc bằng `#include <colorspace_fragment>`:**
   - Không viết trực tiếp giá trị sRGB thô vào shader cho màu sơn. Mọi mã hex từ bảng màu phải đi qua `hexToLinearVec3(hex)`:
     ```js
     export function hexToLinearVec3(hex) {
       const c = new THREE.Color(hex); // Three.js r165 tự chuyển hex sRGB -> Linear RGB
       return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`;
     }
     ```
   - Mọi `ShaderMaterial` mới (trời, đất, cỏ, cây, lá, đá, hoa, núi xa, hạt) **bắt buộc** kết thúc `fragmentShader` bằng `#include <colorspace_fragment>` (và hỗ trợ `#include <tonemapping_fragment>` hoặc giữ luminance peak `<= 1.08` để không cháy trắng).
3. **Đồng bộ hàm đường mòn & mask giữa JS và GLSL:**
   - Các tuyến lối mòn đất vẽ tay (`dirtPathDist(vec2 xz)` trong `COMMON` và `dirtPathDistJS(x, z)` trong `animeAir.js`) dùng **cùng 1 công thức giải tích & cùng bộ hằng số** (ví dụ lối mòn ven bờ sông Bắc từ `(-44, -125)` lên `(-22, -210)` với `pathX_north(z) = -33.0 + sin(z * 0.045) * 9.0` và lối mòn dạo sườn đồi Tây-Nam từ `(-74, 118)` tới `(-128, 195)` với `pathX_south(z) = -102.0 + sin(z * 0.05) * 8.0`). Thay đổi bất kỳ tham số nào ở JS bắt buộc sửa tương ứng ở GLSL trong cùng commit.
4. **Không lỗi biên dịch im lặng (`shaderErrorCount === 0`):**
   - Sau khi compile lần đầu (`renderer.compile(scene, camera)` hoặc sau frame 1), không được xuất hiện bất kỳ lỗi GLSL/WebGL nào trong console (`gl.getError() === 0`).

### 11.3. Công thức GLSL Cốt lõi (`COMMON` & `FRAG`)
```glsl
// --- COMMON (dùng được ở cả Vertex & Fragment Shader, KHÔNG chứa discard) ---
uniform float uTime, uWave, uWaveMax, uFogDensity, uNightFactor;
uniform vec3 uSun, uShade, uSunTint, uFogColor, uWaveOrigin, uWaveGlowColor;

float hash1(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash1(i), hash1(i + vec2(1.0, 0.0)), f.x),
    mix(hash1(i + vec2(0.0, 1.0)), hash1(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

// Đổ bóng hoạt hình: tích vô hướng n·L ép qua smoothstep(-0.15, 0.65)
float cel(vec3 n) {
  return smoothstep(-0.15, 0.65, dot(normalize(n), normalize(uSun)));
}

// Màu sơn x ánh sáng: vùng tối pha xanh lam uShade, vùng nắng pha ấm uSunTint
vec3 sunlit(vec3 paint, float light) {
  return paint * mix(uShade, uSunTint, light);
}

// --- FRAG (CHỈ dùng trong Fragment Shader) ---
vec3 finish(vec3 col, vec3 w) {
  float d = length(w.xz - uWaveOrigin.xz);
  if (uWave < uWaveMax - 0.5 && d > uWave) discard;
  float dist = length(w - cameraPosition);
  float fogFactor = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
  col = mix(col, uFogColor, clamp(fogFactor, 0.0, 0.92));
  float waveEdge = smoothstep(4.5, 0.0, uWave - d) * step(uWave, uWaveMax - 0.5);
  return col + uWaveGlowColor * waveEdge;
}
```

---

## 12. Đặc tả Kỹ thuật Từng Hệ thống Nâng cấp (`#2.1` → `#2.4`)

### 12.1. `#2.1` — Ánh sáng Cel-Shading 4 Buổi & Vòm Trời Mây Tích FBM (`lighting.js`)
- **Đồng bộ 4 khung giờ (`morning: 8.5`, `afternoon: 16.4`, `sunset: 19.3`, `night: 20.3`):**
  Trong `lighting.js`, mỗi lần `setTimeOfDay()` chạy sẽ nội suy tuyến tính và ghi thẳng vào `ANIME_UNIFORMS`:

  | Khung giờ (`hour`) | `uShade` (Linear RGB — bóng tối) | `uSunTint` (Linear RGB — nắng sáng) | Mây tích (`cloudColor`) | Đĩa nắng & quầng |
  | :--- | :--- | :--- | :--- | :--- |
  | **Sáng (`8.5`)** | `(0.22, 0.34, 0.58)` — lam trong mát | `(1.12, 1.08, 0.96)` — trắng vàng tươi | `(0.95, 0.97, 1.00)` | `uSunStrength = 1.0` |
  | **Chiều vàng (`16.4`, Default)** | `(0.24, 0.33, 0.54)` — lam tím dịu | `(1.16, 1.06, 0.88)` — vàng mật Địa Trung Hải | `(0.97, 0.95, 0.93)` | `uSunStrength = 1.0` |
  | **Hoàng hôn (`19.3`)** | `(0.22, 0.21, 0.42)` — chàm tím hoàng hôn | `(1.22, 0.72, 0.52)` — cam rực | `(0.96, 0.72, 0.58)` | `uSunStrength = 0.85` |
  | **Đêm (`20.3–20.5`)** | `(0.09, 0.13, 0.26)` — xanh đêm sâu | `(0.34, 0.42, 0.62)` — ánh trăng lạnh | `(0.18, 0.24, 0.36)` | `uSunStrength = 0.15` |

- **Vòm trời mây tích FBM trôi động (`AtmosphericSkyDome`):**
  - Hình học: `SphereGeometry(960, 32, 20)` (`BackSide`, `depthWrite: false`, đủ lớn bao trọn cả 3 lớp núi xa ở `r <= 820m`).
  - Công thức nền trời tuyến tính chuẩn `video-specs.md` nội suy theo `uNightFactor` và màu khung giờ:
    - Chuyển sắc đứng ban ngày: `mix(uSkyZenith, uSkyHorizonMid, exp(-up * 2.8))` (giá trị chuẩn ban ngày: zenith `(0.020, 0.225, 0.640)` → mid `(0.090, 0.470, 0.870)` pha hòa màu khung giờ của `KEYFRAMES`).
    - Sương chân trời: `mix(c, uSkyMist, exp(-up * 5.2) * 0.95)`.
    - Quầng nắng mềm: `mix(c, uSunHaloColor, pow(toward, 7.0) * 0.40 * uSunStrength)` (ban ngày `uSunHaloColor = vec3(1.02, 0.99, 0.88)`).
    - Đĩa nắng: `mix(c, vec3(2.4, 2.15, 1.75), smoothstep(0.9993, 0.9996, toward) * uSunStrength)` (cân chỉnh cường độ không gây cháy trắng dưới `ACESFilmicToneMapping`).
  - **Mây tích 3 tần số FBM trôi động:**
    ```glsl
    vec2 q = d.xz / (up + 0.25) * 2.2 + vec2(uTime * 0.010, uTime * 0.004);
    float f = noise2(q) * 0.55 + noise2(q * 2.7) * 0.30 + noise2(q * 7.0) * 0.15;
    float cloudMask = smoothstep(0.55, 0.72, f) * smoothstep(0.02, 0.16, d.y);
    c = mix(c, uCloudColor, cloudMask * (1.0 - uNightFactor * 0.55));
    ```
  - Đồng bộ sóng mọc `uWave`: khi `uWave < uWaveMax`, nền trời hiện dần từ tối `vec3(0.012)` lên đầy đủ bằng `smoothstep(30.0, 260.0, uWave)`.

### 12.2. `#2.2` — Địa hình Vẽ tay & Thảm Cỏ Khóm Góc Vàng (`terrain.js` & `animeGrassAndFlowers.js`)

#### A. Shader Địa hình Vẽ tay (`terrain.js`)
- Giữ nguyên lưới `PlaneGeometry(1000, 1000, 144, 144)` và hàm cao độ `getTerrainHeight(x, z)` (không đổi cao độ dù `0.01m` để bảo toàn 100% `getWalkableHeight` và chân công trình).
- Chuyển vật liệu `ValleyTerrain` sang `ShaderMaterial` dùng chung `ANIME_UNIFORMS` + thuộc tính `attribute vec4 aZoneMask` (tính sẵn 1 lần khi build lưới: `x = townCobbleWeight`, `y = vineyardStripeWeight`, `z = riverbedWeight`, `w = elevForestWeight`):
  - **Cỏ 2 tông vẽ tay:**
    ```glsl
    float tone = noise2(w.xz * 0.6) * 0.6 + noise2(w.xz * 2.3) * 0.4;
    vec3 green = mix(HEX_GRASS_DARK, HEX_GRASS_LIGHT, smoothstep(0.28, 0.72, tone));
    // HEX_GRASS_DARK = #6CAD42, HEX_GRASS_LIGHT = #AAD152
    ```
  - **Đất lối mòn mép nham nhở tự nhiên:**
    ```glsl
    vec3 earth = mix(HEX_EARTH_DARK, HEX_EARTH_LIGHT, noise2(w.xz * 1.4));
    // HEX_EARTH_DARK = #DAC388, HEX_EARTH_LIGHT = #ECDAA2
    float pathDist = dirtPathDist(w.xz);
    float soil = 1.0 - smoothstep(1.8, 3.4, pathDist + (noise2(w.xz * 0.9) - 0.5) * 2.0);
    vec3 groundPaint = mix(green, earth, soil);
    ```
  - Pha trộn `aZoneMask`: giữ nền đá vôi ấm `#D2C4AA` trong lõi phố (`aZoneMask.x`), sọc ruộng bậc thang vườn nho `#85A353`/`#465436` trên sườn đồi `r ∈ [165, 375]` (`aZoneMask.y`), đáy sông rêu tối `#2C3627` (`aZoneMask.z`), và tán rừng sẫm trên đỉnh núi (`aZoneMask.w`).
  - Kết xuất cuối: `gl_FragColor = vec4(finish(sunlit(finalPaint, cel(vNormal)), w), 1.0); #include <colorspace_fragment>`.

#### B. Thảm Cỏ Khóm Góc Vàng (`animeGrassAndFlowers.js`)
- **Hình học 1 khóm cỏ (`InstancedBufferGeometry`):**
  - `blades = 5` lá/khóm (tối ưu ngân sách tam giác), `rows = 3` tầng/lá (`5` tam giác/lá → `25` tam giác/khóm), bán kính khóm `wide = 0.28 m`.
  - Phân bố **góc vàng** cho lá thứ `b ∈ [0, blades - 1]`:
    $$a = b \cdot 2.399 + 0.4 \quad (\text{rad}), \qquad r = \text{wide} \cdot \sqrt{\frac{b + 0.35}{\text{blades}}}$$
  - Mỗi lá là dải tam giác: hàng `i = 0..rows-1` có 2 đỉnh `s ∈ {-1, +1}`, hàng chóp `i = rows` có 1 đỉnh `s = 0`; `position = (s, i / rows, 0)`, `aRoot = (cos(a)*r, a, sin(a)*r)`.
- **Phân bố khóm trên lưới jitter & Mask loại trừ 6 lớp (Bắt buộc):**
  - Vùng phủ ưu tiên: hành lang xanh quanh thị trấn (`r ∈ [27.0 m, 185.0 m]`), công viên ven sông, rìa vườn rau, dải xanh quanh đường vành đai và chân đồi mặt tiền trong góc nhìn Flycam/Walk (`z ∈ [-170, 150]`, `x ∈ [-170, 155]`).
  - Tọa độ khóm trên lưới có độ lệch ngẫu nhiên (chống lộ ô lưới):
    $$x = ((k \bmod \text{side}) + \text{rnd}()) \cdot \text{cell} - \text{halfSize}, \quad z = (\lfloor k / \text{side} \rfloor + \text{rnd}()) \cdot \text{cell} - \text{halfSize}$$
  - Mỗi khóm lưu `iData = (x, z, rotY, scaleH)` với `rotY = rnd() * 2π`, `scaleH = 0.65 + rnd() * 0.70`, và `iBaseY = terrainSystem.getTerrainHeight(x, z)`.
  - **Số lượng khóm mục tiêu:**
    - **Desktop (`qualityTier = 'desktop'`):** `4,500 .. 5,200` khóm (đạt chắc chắn cổng `G5.2`: `grassClumpCount >= 4000`, tổng `~115,000–130,000` triangles, chia thành `1` hoặc `4` chunk không gian theo góc phần tư `XZ` với `boundingSphere` chính xác để frustum-cull hiệu quả ở góc nhìn cận!).
    - **Mobile (`qualityTier = 'mobile'`, khi `innerWidth < 768`):** tự động co `instanceCount` còn `~55%` (`~2,600` khóm) bằng `geo.instanceCount = activeCount` (không cấp phát lại buffer!).
  - **6 lớp loại trừ cứng (áp dụng trên CPU trước khi đẩy vào `iData`):**
    1. **Lòng sông & kè đá:** `riverSystem.queryRiver(x, z).bankDist < 1.8` → loại bỏ.
    2. **Quảng trường Tròn:** `Math.hypot(x, z) < 26.8` → loại bỏ (bảo đảm `0` khóm trong `r < 25.5m` của `G5.3`).
    3. **Khán đài bán nguyệt 7 bậc:** `r ∈ [25.5, 41.8]` và `theta ∈ [-114°, +22°]` → loại bỏ.
    4. **Mặt sàn & mố 3 cây cầu:** `bridgesSystem.queryBridges(x, z).onBridge` (kiểm tra thêm lề `±1.5m`) → loại bỏ.
    5. **Đường nhựa vành đai & lối mòn đất:** khoảng cách tới `roadCurve` `< 4.6 m` HOẶC `dirtPathDistJS(x, z) < 3.0 m` → loại bỏ.
    6. **Công trình, Chợ Dù & Vườn Rau:** chạm bất kỳ `placedFootprints` (pad `+1.2m`), `CLOCK_TOWER_SPEC`, `MINT_PAVILION_SPEC`, hộp `UmbrellaMarket` (`x ∈ [-35.5, -13.5], z ∈ [9.0, 25.5]`), hộp `GARDEN_SPEC` (`|x + 48| < 20.5 && |z - 98| < 18.5`) → loại bỏ.
- **Gió uốn bậc hai `t²` & tô bóng cỏ:**
  ```glsl
  // Vertex Shader
  t = position.y;
  float a = aRoot.y + iData.z;
  float h = 0.62 * iData.w;
  vec3 p = vec3(aRoot.x, 0.0, aRoot.z) + vec3(-sin(a), 0.0, cos(a)) * position.x * 0.042 * (1.0 - t);
  p += vec3(cos(a), 0.0, sin(a)) * t * t * 0.25;
  p.y = iBaseY + t * h;
  p.xz += iData.xy;
  vec2 push = vec2(noise2(iData.xy * 0.15 + uTime * 0.6), noise2(iData.yx * 0.15 + uTime * 0.5)) - 0.5;
  p += vec3(push.x, 0.0, push.y) * t * t * h;
  w = p;

  // Fragment Shader
  vec3 paint = mix(HEX_GRASS_ROOT, HEX_GRASS_TIP, t); // #4B8033 -> #AAD152
  gl_FragColor = vec4(finish(sunlit(paint, 0.55 + 0.45 * t), w), 1.0);
  #include <colorspace_fragment>
  ```

### 12.3. `#2.3` — Cây Anime 11 Cụm Lá (`aClusterNormal`), Cây Vàng Thu & Đá Tảng Gọt Phủ Rêu

#### A. Cây Anime 11 Cụm Lá & Hệ LOD 2 Tầng (`foliageAndProps.js`)
- **Phân tầng LOD theo khoảng cách từ tâm thị trấn `(0, 0, 0)`:**
  1. **Tầng Gần & Trung cảnh (`r <= 165.0 m`, khoảng `60–75` cây trong thị trấn, quảng trường, công viên, ven đường):** Dựng bằng **Cây Anime 11 Cụm Lá**:
     - **Thân & 4 cành phân nhánh (gộp thành 1 `BufferGeometry` mẫu → 1 `InstancedMesh` duy nhất):**
       - Thân chính: hình trụ 8 cạnh từ `(0, 0, 0)` lên `(0, 3.0, 0)`, bán kính gốc `r0 = 0.40`, cổ thân `r1 = 0.31`.
       - 4 cành phân nhánh: từ `(0, 3.0, 0)` tới 4 cụm `[CLUSTERS[0], CLUSTERS[1], CLUSTERS[3], CLUSTERS[5]]`, bán kính `r0 = 0.26 → r1 = 0.08`.
       - Shader vỏ cây vân dọc: `paint = mix(#6E5A48, #9E866B, step(0.55, noise2(vec2(atan(n.x, n.z) * 7.0, w.y * 0.8))))`, chiếu qua `finish(sunlit(paint, cel(n)), w)`.
     - **Tán 11 cụm `CLUSTERS` chuẩn (`video-specs.md`):**
       ```js
       const CLUSTERS = [
         [ 0.10, 5.70,  0.00, 2.00, 1.55],
         [ 2.35, 4.85,  0.35, 1.55, 1.08],
         [ 1.00, 4.70,  2.15, 1.50, 1.00],
         [-1.45, 4.95,  1.85, 1.45, 1.10],
         [-2.50, 4.75, -0.35, 1.55, 1.02],
         [-0.95, 5.00, -2.20, 1.45, 1.10],
         [ 1.45, 4.80, -1.90, 1.50, 1.05],
         [ 1.20, 6.55,  0.95, 1.35, 1.10],
         [-1.25, 6.60,  0.55, 1.40, 1.15],
         [ 0.15, 6.50, -1.30, 1.35, 1.05],
         [ 0.05, 7.35,  0.05, 1.30, 0.95],
       ];
       ```
     - **Toàn bộ lá của tất cả cây 11-cụm vẽ trong `1 InstancedMesh` duy nhất:**
       - Hình học lá: `PlaneGeometry(0.76, 0.94)` (`DoubleSide`), cắt hình chiếc lá ở fragment shader: `if (abs(vUv.x - 0.5) * 2.0 > sin(vUv.y * 3.14159) * 0.85) discard;`.
       - Mật độ: `16–18` lá/cụm × `11` cụm = `176–198` lá/cây → tổng `~12,000–14,000` lá (`~24,000–28,000` triangles, `1` draw call!).
       - **Pháp tuyến giả hướng tâm cụm (`aClusterNormal`):** Với mỗi lá trong cụm, vector hướng từ tâm cụm ra vị trí lá `d = (s*cos(a), u, s*sin(a))` được xoay theo `treeYaw` của cây chứa nó và ghi vào `InstancedBufferAttribute('aClusterNormal', 3)`. Trong vertex shader dùng trực tiếp `vNormal = normalize(aClusterNormal)` (KHÔNG nhân với góc xoay ngẫu nhiên của tấm lá) → cả cụm lá được chiếu sáng mượt như một khối cầu mềm, hoàn toàn hết nhiễu lốm đốm!
       - **Điểm nhấn Cây Vàng Thu (`goldenTreeCount >= 12`, chuẩn `14–16` cây):** Phân bổ có chủ ý tại các điểm nhấn thị giác (cạnh khán đài Đông-Bắc, lối vào Chợ Dù, đầu Cầu Trung tâm, công viên bờ Tây đối diện Tháp Đôi, rìa vườn rau Nam), gắn màu lá qua `aLeafTint` (`#C9A227` / `#D6AF30`), các cây xanh còn lại dùng `#5E9E37` pha biến thiên nhẹ `#529232`–`#6DAC3E`.
       - Gió lá nhẹ: vertex shader cộng dịch chuyển nhỏ `sin(uTime * 1.8 + w.x * 0.5 + w.z * 0.4) * 0.06` ở phần đỉnh lá (`vUv.y`).
  2. **Liễu rủ Anime ven sông (`~76` cây):** Thân phân nhánh nhẹ (`1 InstancedMesh`, vỏ `#6E5A48/#9E866B`) + tán rủ anime với `aClusterNormal` hướng tâm tán, màu xanh liễu cel-shaded `#5C7E42`/`#7BA052` và đung đưa nhẹ theo `uTime` (`1 InstancedMesh`).
  3. **Tầng Xa (`r > 165.0 m`, `~295` cây rừng đồi vườn nho):** Giữ nguyên LOD `InstancedMesh` thân trụ + tán `IcosahedronGeometry(2.3, 1)` (`castShadow = false`) nhưng chuyển vật liệu sang `ShaderMaterial` cel-shading dùng chung `ANIME_UNIFORMS` (`sunlit(vColor, cel(vNormal))` + `finish`) để rừng đồi hòa hợp tuyệt đối với phong cách anime và sóng `uWave`.

#### B. Đá Tảng Gọt Mặt Phẳng + Flake 3 Tần số + Vết Nứt + Rêu Hướng Lên (`animeRocksAndDistantHills.js`)
- **Số lượng bắt buộc:** `mossyBoulderCount >= 35` (chuẩn `40–48` tảng đá rải theo cụm tự nhiên 1 đá lớn + 1–2 đá con dọc bờ sông ngoài kè, rìa công viên, chân đồi, cạnh gốc cây lớn và lối mòn đất; không bao giờ đặt trên sông, Quảng trường Tròn `r < 25.5m`, mặt cầu, đường nhựa hay trong tòa nhà).
- **Hình học 4 biến thể đá gọt (dùng `InstancedMesh` theo 4 mẫu để giảm draw call & tam giác):**
  - Biến thể Hero (10–12 tảng tiền cảnh gần đường đi/quảng trường/bờ sông): `IcosahedronGeometry(1, 3)` (`1,280` tris/tảng).
  - Biến thể Trung cảnh (30–36 tảng còn lại): `IcosahedronGeometry(1, 2)` (`320` tris/tảng).
  - **Thuật toán gọt mặt phẳng (`planes`) & bong lớp (`flakes`):**
    1. Gọt đỉnh bằng 5–6 mặt phẳng cắt `(n_k, d_k)` chuẩn từ `rocks.ts` & `video-specs.md`: ví dụ `(-0.97, 0.24, 0.08, 0.80)`, `(0, 1, 0, 0.62)`, `(0.70, 0.30, 0.65, 0.75)`, `(0.20, 0.40, -0.90, 0.80)`, `(0.90, 0.10, -0.40, 0.85)`:
       ```js
       const over = v.dot(u) - d;
       if (over > 0) v.addScaledVector(u, -over);
       ```
    2. **Bong lớp đá 3 tần số (`flakes` theo `video-specs.md`):** Hàm `flakes(x, y, fx, fy)` tính tại 3 cặp tần số `(4, 6)`, `(9, 15)`, `(19, 34)` tạo bậc gọt sắc cạnh:
       ```js
       d -= 0.200 * s * (flakeHigh - 0.10);
       d -= 0.060 * s * (flakeHigh - 0.10) * flakeDetail;
       ```
    3. Kéo tỉ lệ khối đá `(1.38, 0.90, 1.10)` cho khối chính (và `(0.93, 0.64, 0.88)` / `(0.80, 0.35, 0.75)` cho đá phụ), gọi `computeVertexNormals()`.
- **Shader Đá, Vết Nứt & Rêu Mặt Hướng Lên:**
  ```glsl
  float k = noise2(w.xz * 2.0 + w.y);
  vec3 stone = mix(HEX_STONE_DARK, HEX_STONE_LIGHT, k); // #9B9F9F -> #CDC3AD
  // Vết nứt đá tuyến tính mảnh dựa trên ridge noise
  float crackField = abs(noise2(w.xz * 4.5 + vec2(w.y * 2.2)) - 0.5);
  float crack = 1.0 - smoothstep(0.015, 0.045, crackField);
  stone = mix(stone, stone * 0.55, crack * 0.65);
  // Rêu xanh chỉ bám trên bề mặt hướng lên trời
  float look = normalize(vNormal).y * 0.7 + noise2(w.xz * 3.0) * 0.3;
  float moss = smoothstep(0.46, 0.62, look);
  vec3 mossCol = mix(HEX_MOSS_DARK, HEX_MOSS_LIGHT, k); // #4B8033 -> #88B64C
  vec3 paint = mix(stone, mossCol, moss);
  gl_FragColor = vec4(finish(sunlit(paint, cel(vNormal)), w), 1.0);
  #include <colorspace_fragment>
  ```

### 12.4. `#2.4` — Sinh thái 3 Lớp (Gần–Giữa–Xa), Hệ Hạt Giải tích, Sóng Mọc `uWave` & Quầng Sáng Mềm

#### A. Sinh thái 3 Lớp Gần–Giữa–Xa
1. **Lớp Gần (trong cỏ, ven đá, gốc cây — `animeGrassAndFlowers.js`):**
   - **Hoa dại 3 màu (`wildflowerCount >= 400`, chuẩn `480–600` bông):** Rải theo khóm nhỏ 6–14 bông xen giữa thảm cỏ và sát mép lối mòn đất (trừ 6 lớp loại trừ), dùng `1 InstancedMesh` chéo 2 quad (`4` tris/bông), `instanceColor` gồm 3 màu chủ đạo theo `tree.png`: trắng kem `#F6F2E4` (`50%`), vàng hoa cúc `#F2C94C` (`28%`), lam dịu `#7CAEE8` (`22%`), gió uốn đồng bộ theo `uTime` và `finish(..., w)`.
   - **Bụi cây cụm lá (`bushCount >= 100`, chuẩn `110–140` bụi):** Đặt dưới gốc cây lớn, cạnh đá tảng và rìa đồi; dựng từ cụm 3 khối bán cầu gộp với `aClusterNormal` hướng tâm cụm (cel-shading `#4E8A35`–`#72AD42`), `1 InstancedMesh`.
   - **Nấm nhỏ (`mushroomCount >= 50`, chuẩn `60–80` cây nấm):** Đặt thành cụm 2–4 cây sát chân đá rêu và gốc cây anime (mũ đỏ cam `#D65A38` hoặc kem `#E8D4B4` + thân trắng ngà `#EFE8D8`), `1 InstancedMesh` thân+mũ gộp (`~36` tris/nấm).
2. **Lớp Giữa:** Toàn bộ thị trấn pastel Địa Trung Hải, 3 cầu, sông chữ S, cây anime 11 cụm, cây vàng thu, vườn rau và đồi bậc thang vườn nho (`r ∈ [0, 440 m]`).
3. **Lớp Xa (`distantMountainLayerCount >= 3`, chuẩn `3` lớp dãy núi — `animeRocksAndDistantHills.js`):**
   - 3 vành núi silhouette đồng tâm uốn lượn ngoài thung lũng (`r = 520 m`, `r = 640 m`, `r = 780 m`, cao độ đỉnh `95..185 m` ưu tiên phía Bắc/Tây-Bắc/Đông-Bắc trong tầm nhìn Flycam, giữ khe mở nhẹ tại thung lũng sông).
   - Shader riêng hòa sương tầng bậc (`layerFog = 0.42`, `0.62`, `0.80` pha dần về `uFogColor` + `uSkyHorizon` theo độ cao và khung giờ, có hỗ trợ sóng `uWave`) tạo chiều sâu tranh nền anime nhiều lớp rõ rệt mà chỉ tốn `<= 3,600` triangles và `1–3` draw calls.

#### B. Hệ Hạt Giải tích GPU (`animeParticles.js`)
- **Tổng số hạt:** `analyticParticleCount >= 200` (chuẩn `260` hạt: `180` hạt sao 4 cánh phép thuật quanh Đài phun nước `(0, 1.8, 0)`, Chợ Dù `(-24, 1.5, 18)` và lối dạo ven sông + `80` hạt lá vàng/xanh bay chậm từ tán các cây vàng thu & cây lớn).
- **Công thức giải tích không cộng dồn trạng thái (tua tới lui / đóng băng `?t=8` hoàn toàn chính xác):**
  - Mỗi hạt lưu sẵn `aFrom = (x0, y0, z0, phaseOffset)` và `aGo = (vx0, vy0, vz0, life)`.
  - Với lực cản `k = drag = 1.3` và trọng lực `g = -5.5` (cho hạt sao bùng nở) hoặc `drag = 1.3, g = -1.2` + dao động ngang sin (cho lá bay):
    $$\text{age} = \text{mod}(uTime - aFrom.w,\; T_{\text{cycle}}), \qquad \text{decay} = e^{-k \cdot \text{age}}, \qquad q = \frac{1 - \text{decay}}{k}$$
    $$\vec{p}(\text{age}) = \vec{x}_0 + \vec{v}_0 \cdot q + \left(0,\; g \cdot \frac{\text{age} - q}{k},\; 0\right)$$
  - Fragment shader hạt sao 4 cánh (tránh cháy trắng, dùng `AdditiveBlending`, `depthWrite: false`):
    ```glsl
    vec2 c = abs(gl_PointCoord - 0.5);
    float star = smoothstep(0.022, 0.0, c.x * c.y) * smoothstep(0.5, 0.0, c.x + c.y);
    float halo = smoothstep(0.48, 0.0, length(c)) * 0.32; // quầng sáng mềm quanh lõi sao
    vec3 col = mix(vec3(0.75, 1.0, 0.35), vec3(1.0, 0.92, 0.58), uNightFactor * 0.5);
    gl_FragColor = vec4(col * (star + halo) * fade * 0.85, (star + halo) * fade);
    #include <colorspace_fragment>
    ```
- **Hiệu ứng quầng sáng mềm không cháy trắng (`softGlowEnabled: true`):**
  - Không dùng multi-pass `EffectComposer` + `UnrealBloomPass` nặng (tránh giảm FPS và phá ngân sách draw call trên GPU tích hợp / headless WebGL2).
  - Thay vào đó, thực hiện **Soft Selective Halo** trực tiếp bằng additive shader nhẹ (`<= 2` draw calls): (1) quầng halo tích hợp ngay trong fragment shader hạt sao 4 cánh; (2) quầng nắng chân trời trong `AtmosphericSkyDome` (`pow(toward, 7.0)`); (3) vòng sáng lan nhẹ ở mép sóng `uWave` và hào quang mềm quanh đèn đường khi hoàng hôn/đêm (`nightFactor > 0.1`), đồng thời giữ `renderer.toneMapping = THREE.ACESFilmicToneMapping` với `exposure <= 1.06` bảo đảm không một vùng ảnh nào bị cháy trắng bệt (`clipped white`).

#### C. Sóng Mọc Thế giới `uWave` & Điều khiển HUD
- **Điểm phát sóng:** Tâm Đài phun nước Quảng trường Tròn `(0, 0, 0)`.
- **Hành vi mặc định khi tải trang:**
  - Nếu **có `?t=<seconds>`**: không tự chạy sóng theo thời gian thực; đặt `uTime = frozenTime`, `uWave = Math.min(WAVE_CONFIG.maxRadius, frozenTime * WAVE_CONFIG.speed)`. Tại `?t=8`, `uWave = 600.0` (đã mở trọn 100% cảnh).
  - Nếu **không có `?t`** (chạy realtime): có thể khởi đầu ở `uWave = WAVE_CONFIG.maxRadius` (hoặc tùy chọn chạy intro `0 -> 600` trong `5.5s` nếu có `?wave=1`, mặc định mở sẵn toàn cảnh khi tải để không làm trễ chụp ảnh AC-04, và cung cấp **nút `"Sóng mọc"`** trên HUD + phím tắt **`G`** + API **`window.__TRIGGER_WAVE__()`** để kích hoạt sóng lan từ `0 → 600m` bất cứ lúc nào!).
  - *Giải trình mặc định:* Khởi đầu `uWave = WAVE_CONFIG.maxRadius` ở tải trang bình thường (và `uWave = min(600, t * 110)` khi có `?t=<seconds>`) bảo đảm cả kiểm định gốc `G1`–`G4` (chụp ngay sau `ready === true`) lẫn `?t=8` (`G5.4`) đều thấy trọn 100% thị trấn, trong khi `window.__TRIGGER_WAVE__()` / nút HUD `"Sóng mọc"` / phím `G` cho phép phát lại trọn vẹn hiệu ứng sóng mọc lan từ `(0,0,0)` tới `100%` (`G5.5`).
- **Phạm vi đồng bộ sóng:** Toàn bộ `ShaderMaterial` mới (`terrain`, `grass`, `flowers`, `bushes`, `mushrooms`, `trees`, `willows`, `rocks`, `distantHills`, `sky`) + mặt nước sông (`river.js`) + vật liệu kiến trúc trong `textures.js` (qua `patchMaterialWithWave` bằng `onBeforeCompile` chèn `uWave` clip/glow ở fragment shader) đều tham gia sóng mọc đồng bộ, nên khi phát sóng cả thị trấn mọc dần từ Đài phun nước ra tận dãy núi xa!

---

## 13. Cơ chế Đóng băng Thời gian Tất định (`?t=<seconds>`)

Để kiểm định hồi quy hình ảnh (visual regression) và so sánh khung hình lặp lại chính xác (`G5.4`):
1. **Phân tích URL trong `src/main.js`:**
   ```js
   const rawT = new URLSearchParams(window.location.search).get('t');
   const parsedT = rawT !== null && rawT.trim() !== '' ? Number(rawT) : NaN;
   const frozenTime = Number.isFinite(parsedT) ? Math.max(0, parsedT) : null;
   ```
2. **Hành vi khi `frozenTime !== null`:**
   - Trong `animate()`: đặt `dt = 0`, `elapsedTotal = frozenTime`.
   - `ANIME_UNIFORMS.uTime.value = frozenTime`.
   - `ANIME_UNIFORMS.uWave.value = Math.min(WAVE_CONFIG.maxRadius, frozenTime * WAVE_CONFIG.speed)` (trừ khi vừa gọi `window.__TRIGGER_WAVE__({ startRadius })` để kiểm thử 1 bán kính cụ thể).
   - **Tất định cho mọi đối tượng chuyển động:**
     - `riverVisuals.update(frozenTime)`
     - `plazaSystem.update(frozenTime)` (tia nước đài phun tính trực tiếp từ `frozenTime`)
     - `gardenRoadsSystem`: khởi tạo vị trí xe 1 lần tại `elapsed = frozenTime` bằng hàm tất định `c.t = (c.t0 + frozenTime * c.speed * c.dir) mod 1`, trong loop truyền `dt = 0`.
     - `foliageSystem`: khởi tạo vị trí người đi bộ 1 lần tại `elapsed = frozenTime`, trong loop truyền `dt = 0`.
     - `animeParticles`: tính thuần giải tích trên GPU từ `uTime = frozenTime`.
   - **Yêu cầu nghiệm thu (`G5.4`):** Tại `?t=8`, `window.__SCENE_STATS__.animeUpgrade.frozenTime === 8`, và chụp 2 ảnh canvas liên tiếp cách nhau `400 ms` phải cho `meanAbsRGBDiff < 0.5` (kỳ vọng `0.0`).

---

## 14. Mở rộng Hợp đồng Kiểm định Tự động (`v2.0.0`)

### 14.1. Schema `window.__SCENE_STATS__.animeUpgrade`
Giữ nguyên 100% toàn bộ khóa `v1.0.0` (Mục 7.1) và bổ sung khóa con `animeUpgrade`:

```ts
interface AnimeUpgradeStats {
  version: '2.0.0';
  celShadingEnabled: boolean;        // true
  proceduralClouds: boolean;         // true (G5.2)
  grassClumpCount: number;           // >= 4000 trên desktop (G5.2)
  wildflowerCount: number;           // >= 400 (G5.2)
  bushCount: number;                 // >= 100
  mushroomCount: number;             // >= 50
  animeClusterTreeCount: number;     // >= 55 (cây 11-cụm aClusterNormal trong r <= 165m)
  goldenTreeCount: number;           // >= 12 (cây vàng thu #C9A227 — G5.2)
  mossyBoulderCount: number;         // >= 35 (đá gọt mặt phủ rêu — G5.2)
  distantMountainLayerCount: number; // >= 3 (lớp dãy núi xa mờ sương — G5.2)
  analyticParticleCount: number;     // >= 200 (hạt sao 4 cánh + lá bay giải tích — G5.2)
  softGlowEnabled: boolean;          // true
  waveRadius: number;                // giá trị hiện tại của uWave (0..600)
  waveMax: number;                   // 600.0
  waveActive: boolean;               // true khi uWave < uWaveMax - 0.5
  waveProgress: number;              // clamp(waveRadius / waveMax, 0, 1)
  frozenTime: number | null;         // null nếu realtime; số >= 0 nếu mở với ?t=<seconds>
  qualityTier: 'desktop' | 'mobile'; // tier mật độ hiện hành
  shaderErrorCount: number;          // bắt buộc === 0 (G5.1)
}
```

### 14.2. Các Hàm Điều khiển Kiểm định Mới trên `window`
1. **`window.__TRIGGER_WAVE__(options?)`** *(Bắt buộc cho `G5.5`)*:
   - Tham số tùy chọn: `options?: { startRadius?: number, speed?: number, instantComplete?: boolean }`.
   - Hành vi:
     - Nếu `options?.instantComplete === true`: đặt `uWave = WAVE_CONFIG.maxRadius`, `waveActive = false`, render 1 frame & cập nhật telemetry.
     - Ngược lại: đặt `uWave = options?.startRadius ?? 0.0`, đặt tốc độ `options?.speed ?? WAVE_CONFIG.speed`, đánh dấu `waveActive = true` (cho phép sóng chạy mượt từ `startRadius` → `600.0` ngay cả khi đang realtime; nếu đang ở chế độ `frozenTime` mà có truyền `startRadius`, giữ đúng `uWave = startRadius` và render 1 frame để chụp kiểm chứng mặt sóng!).
     - Trả về `{ ok: true, waveRadius, waveMax, waveActive, waveProgress }`.
2. **`window.__CHECK_EXCLUSION_ZONES__()`** *(Bắt buộc cho `G5.3`)*:
   - Quét toàn bộ tọa độ thực tế đã sinh của thảm cỏ (`grassClumpCount`) và đá tảng (`mossyBoulderCount`) đối chiếu với `riverSystem`, bán kính Quảng trường Tròn `r < 25.5 m` và `bridgesSystem`.
   - Trả về:
     ```ts
     {
       ok: boolean,               // true khi tất cả violation === 0
       riverViolations: number,   // số cỏ/đá có bankDist < 0.8m
       plazaViolations: number,   // số cỏ/đá có hypot(x, z) < 25.5m
       bridgeViolations: number,  // số cỏ/đá rơi vào OBB sàn 3 cây cầu
       checkedGrassCount: number,
       checkedBoulderCount: number
     }
     ```

---

## 15. Ngân sách Hiệu năng Mở rộng & Tối ưu WebGL (Cho `Perf Demon` — `#2.5`)

### 15.1. Phân bổ Ngân sách Tam giác & Draw Calls (Worst-case Preset `0` — Desktop `1280×720`)

| Thành phần | Draw Calls mục tiêu | Tam giác ước tính (max) | Chiến lược tối ưu bắt buộc |
| :--- | :---: | :---: | :--- |
| Kiến trúc `batchedGroup` + Cầu + Đường + Quảng trường + Sông + Xe + Người + Đèn (`v1.0.0`) | `28–36` | `~68,000` | Giữ nguyên `GeometryBatcher` & `InstancedMesh` hiện có; không tạo thêm `PointLight`. |
| Địa hình vẽ tay (`144×144`) + Vòm trời mây FBM | `2` | `~43,000` | 1 `ShaderMaterial` địa hình + 1 `ShaderMaterial` trời (`depthWrite: false`). |
| Thảm cỏ khóm góc vàng (`4,500–5,200` khóm, `5` lá × `rows=3` = `25` tris/khóm) | `1–4` | `~125,000` | `InstancedBufferGeometry`, tối đa `4` chunk không gian cho frustum culling; `castShadow = false`; mobile giảm còn `~55%`. |
| Cây Anime 11-cụm (`60–70` cây trong `r <= 165m`) + Liễu rủ (`76`) + Rừng đồi LOD (`295`) | `6` | `~64,000` | **Gộp toàn bộ lá 11-cụm vào 1 `InstancedMesh`**, thân+cành vào 1 `InstancedMesh`; cây đồi `r > 165m` dùng LOD `detail=1` và `castShadow = false`. |
| Đá tảng gọt mặt phủ rêu (`40–48` tảng, `4` biến thể) | `4` | `~21,000` | 10–12 đá Hero `detail=3` + 30–36 đá phụ `detail=2`; flake 3 tần số & rêu/nứt trên shader, không dùng `detail=5`. |
| Hoa dại (`>= 450`) + Bụi cây (`~120`) + Nấm (`~70`) | `3` | `~8,500` | Mỗi loại đúng `1 InstancedMesh`, `castShadow = false`. |
| 3 Lớp dãy núi xa + Hệ hạt giải tích (sao 4 cánh + lá bay) | `3–5` | `~3,600` | 3 vành núi low-poly (`~1,200` tris/vành) + 2 `THREE.Points` giải tích GPU (`0` tris). |
| **TỔNG CỘNG (Desktop Preset `0`)** | **`47–60` (`<= 65` Target / `<= 180` Gate)** | **`~333,100` max (mục tiêu `<= 295,000` / Gate `<= 350,000`)** | **Đạt chắc chắn mọi cổng `G5.6` với biên an toàn cao.** |

### 15.2. Quy tắc Hiệu năng & Kiểm định Rò rỉ VRAM (Bắt buộc)
1. **Zero Per-Frame Heap Allocation:** Tuyệt đối không khởi tạo `new THREE.Vector3()`, `new THREE.Matrix4()`, `new THREE.Color()`, mảng hay object tạm trong `requestAnimationFrame`.
2. **Co giãn Mobile Responsive:** Khi `window.innerWidth < 768` (hoặc cảm ứng màn nhỏ), tự động đặt `renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))`, giảm `grassClumpCount` còn `~55%` bằng `instanceCount` (không tạo lại geometry) và duy trì `fps >= 30`.
3. **Stress Test 20 Chu kỳ — `0%` Rò rỉ VRAM:** Thực thi kịch bản chạy liên tiếp **20 chu kỳ** (mỗi chu kỳ quay qua `window.__TELEPORT_TO__(0..5)` + đổi 4 buổi ánh sáng `morning/afternoon/sunset/night` + gọi `window.__TRIGGER_WAVE__()`):
   - `window.__SCENE_STATS__.memory.geometries` ở chu kỳ 20 `===` chu kỳ 1 (chênh lệch `0`).
   - `window.__SCENE_STATS__.memory.textures` ở chu kỳ 20 `===` chu kỳ 1 (chênh lệch `0`).

---

## 16. Trường hợp Biên & Tiêu chí Nghiệm thu Epic `#2` (`G5.1`–`G5.6`)

### 16.1. Trường hợp Biên Bổ sung cho `v2.0.0`
| Tình huống biên | Hành vi bắt buộc |
| :--- | :--- |
| **Tham số `?t=` sai định dạng (`?t=abc`, `?t=-5`, `?t=`)** | Không ném exception; `?t=` hoặc `?t=abc` fallback về realtime (`frozenTime = null`); `?t=-5` kẹp về `0`. |
| **Kích hoạt `window.__TRIGGER_WAVE__()` khi sóng cũ đang chạy** | Đặt lại `uWave` về `startRadius` (`0`) mượt mà không tạo thêm timer/mesh/geometry mới (`0` rò rỉ VRAM). |
| **Chuyển buổi ánh sáng sang Đêm (`night`) khi có hạt sao & mây** | Mây giảm độ sáng theo `uNightFactor`, đĩa nắng hạ `uSunStrength = 0.15`, hạt sao 4 cánh vẫn tỏa ánh dịu không bị cháy trắng hoặc tắt hẳn. |
| **Màn hình resize từ Desktop (`1280×720`) xuống Mobile (`390×844`) và ngược lại** | Cập nhật lại `pixelRatio` (`<= 1.5` mobile / `<= 2.0` desktop) và chuyển `geo.instanceCount` của cỏ theo `qualityTier` tại chỗ mà không cấp phát buffer mới. |
| **Bật `patchMaterialWithWave` trên vật liệu chia sẻ (`MeshStandardMaterial`)** | Không làm hỏng `vertexColors`, `map`, `emissiveIntensity` (đèn phố/cửa sổ đêm) hay shadow map của kiến trúc Địa Trung Hải. |

### 16.2. Tiêu chí Nghiệm thu Bổ sung (`AC-12` → `AC-17` tương ứng `G5.1`–`G5.6`)
- [ ] **AC-12 (`G5.1` — Sạch GLSL & Colorspace):** `0` lỗi console, `0` lỗi biên dịch/link GLSL (`shaderErrorCount === 0`, `gl.getError() === 0`); toàn bộ `ShaderMaterial` tuân thủ `discard` chỉ ở `FRAG` và kết thúc bằng `#include <colorspace_fragment>`.
- [ ] **AC-13 (`G5.2` — Định lượng Sinh thái Anime):** `window.__SCENE_STATS__.animeUpgrade` trên desktop `1280×720` thỏa đồng thời: `proceduralClouds === true`, `grassClumpCount >= 4000`, `goldenTreeCount >= 12`, `mossyBoulderCount >= 35`, `wildflowerCount >= 400`, `distantMountainLayerCount >= 3`, `analyticParticleCount >= 200`, `softGlowEnabled === true`.
- [ ] **AC-14 (`G5.3` — Không Xâm lấn Mask):** `window.__CHECK_EXCLUSION_ZONES__()` trả về `{ ok: true, riverViolations: 0, plazaViolations: 0, bridgeViolations: 0 }` và kiểm tra trực quan ở Preset `1` (Quảng trường), `3` (Cầu Trung tâm), `4` (Cầu Nam), `5` (Cầu Bắc) xác nhận cỏ & đá không đè lên sông, sàn gạch quảng trường hay mặt cầu.
- [ ] **AC-15 (`G5.4` — Tất định `?t=8`):** Tải trang với `?t=8`: `window.__SCENE_STATS__.animeUpgrade.frozenTime === 8`, `waveProgress === 1`, và 2 ảnh chụp canvas cách nhau `400 ms` có `meanAbsRGBDiff < 0.5`.
- [ ] **AC-16 (`G5.5` — Sóng mọc `uWave`):** Nút HUD `"Sóng mọc"` (phím `G`) và `window.__TRIGGER_WAVE__()` hoạt động; khi đặt `startRadius: 80` thấy rõ ranh giới sóng phát sáng lan từ `(0,0,0)` cắt cảnh ngoài bán kính, và sau khi hoàn tất `waveActive === false`, `waveRadius >= waveMax`, mở trọn 100% cảnh.
- [ ] **AC-17 (`G5.6` — Hiệu năng & Bảo toàn 14 Cổng gốc):** Ở cả 6 presets (`0..5`) và 4 buổi ánh sáng: `drawCalls <= 180` (mục tiêu `<= 65`), `triangles <= 350,000`, `fps >= 30` (mục tiêu `60+ FPS` ở `1280×720`), `0%` rò rỉ VRAM sau 20 chu kỳ stress test, tổng repo `< 5 MB`, và 100% `AC-01` → `AC-11` (bao gồm `16/16` địa danh & đi bộ qua cầu `G3.3`) tiếp tục đạt xanh.

---

## 17. Phân công Trách nhiệm Thực thi (Mapping cho Engineering Manager)

### 17.1. Epic `#1` — Nền tảng Thị trấn Bên Sông (`MERGED` tại `488a3fb`)
| Thành viên | Sub-issue | Trạng thái |
| :--- | :--- | :--- |
| **Executor** | `#1.1` → `#1.4` | `MERGED (488a3fb)` |
| **Perf Demon / Research / Engineering Manager / Lander** | `#1.5` | `MERGED (488a3fb)` |

### 17.2. Epic `#2` — Nâng cấp Chi tiết Anime World 3D (`feat/anime-world-detail-upgrade`)
| Thành viên | Sub-issue | Trách nhiệm trực tiếp theo đặc tả `v2.0.0` |
| :--- | :--- | :--- |
| **Executor** | `#2.1` | Dựng `src/systems/animeAir.js`, nâng cấp `src/systems/lighting.js` (Cel-shading `sunlit` + `cel` 4 buổi, vòm trời mây tích FBM trôi động) và `src/systems/textures.js` (`patchMaterialWithWave`). |
| **Executor** | `#2.2` | Nâng cấp `src/world/terrain.js` (shader địa hình vẽ tay 2 tông cỏ + lối mòn đất mép nham nhở) và dựng phần thảm cỏ khóm góc vàng `t²` + 6 lớp loại trừ trong `src/world/animeGrassAndFlowers.js`. |
| **Executor** | `#2.3` | Nâng cấp `src/world/foliageAndProps.js` (cây 11-cụm `aClusterNormal`, `>= 12` cây vàng thu `#C9A227`, liễu rủ anime, LOD đồi xa `r > 165m`) và dựng đá gọt mặt phẳng + flake + vết nứt + rêu hướng lên trong `src/world/animeRocksAndDistantHills.js`. |
| **Executor** | `#2.4` | Hoàn thiện sinh thái 3 lớp (hoa dại, bụi cây, nấm, 3 lớp núi xa), dựng `src/world/animeParticles.js` (hạt giải tích `drag=1.3, g=-5.5` + quầng sáng mềm), tích hợp sóng `uWave`, `?t=<seconds>`, nút HUD `"Sóng mọc"` (`G`), `window.__TRIGGER_WAVE__`, `window.__CHECK_EXCLUSION_ZONES__` và `window.__SCENE_STATS__.animeUpgrade` trong `src/main.js` & `src/ui/hud.js`. |
| **Perf Demon** | `#2.5` | Kiểm toán & tối ưu toàn bộ shader/instancing mới: đạt `drawCalls <= 65` (gate `<= 180`), `triangles <= 350,000`, `0` heap allocation/frame, co mật độ cỏ & `pixelRatio <= 1.5` trên mobile, stress test 20 chu kỳ `0%` rò rỉ VRAM (Mục 15). |
| **Research** | `#2.6` | Chạy bộ kiểm định thực nghiệm toàn diện `G1`–`G4` (14 cổng gốc) + `G5.1`–`G5.6` (`AC-12`–`AC-17`), xác minh `?t=8` (`meanAbsRGBDiff < 0.5`), mask loại trừ & ảnh chụp đối chiếu. |
| **Engineering Manager** | `#2.6` | Review kiến trúc module, kiểm tra tuân thủ Luật cứng GLSL & SPEC `v2.0.0`, ký duyệt PR trên nhánh `feat/anime-world-detail-upgrade`. |
| **Lander** | `#2.6` | Thực hiện merge duy nhất vào nhánh `main` sau khi toàn bộ kiểm định và review đạt xanh. |
