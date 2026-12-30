# Chiến Lược Sản Phẩm & Định Hướng Trải Nghiệm Tham Quan 3D — Riverside Town (`Three.js`)

## 1. Tầm Nhìn Trải Nghiệm & Định Hướng Thẩm Mỹ

### 1.1. Tầm nhìn sản phẩm
Tái hiện bức ảnh thị trấn châu Âu ven sông thành một **không gian 3D tương tác sống động trên trình duyệt bằng `Three.js`**, nơi người dùng vừa có thể chiêm ngưỡng toàn cảnh thung lũng như một bức tranh diorama rực nắng chiều từ đúng góc chụp flycam gốc, vừa có thể **trực tiếp hạ độ cao, dạo bước qua quảng trường, băng qua các cây cầu và khám phá từng góc phố** một cách mượt mà, trực quan ngay tức thì mà không bị gián đoạn bởi thời gian tải nặng.

### 1.2. Định hướng thẩm mỹ (Art Direction)
- **Phong cách chủ đạo**: *Stylized-Realistic European Pastoral Diorama* — giữ tỷ lệ kiến trúc châu Âu Địa Trung Hải chân thực, hình khối gãy gọn, bề mặt vật liệu vữa trát (stucco/plaster), đá vôi, ngói đất nung và đồng oxy hóa có độ nhám tự nhiên (`roughness 0.55–0.92`), tuyệt đối tránh cảm giác bóng nhựa.
- **Ánh sáng & Khí quyển (Golden Hour Atmosphere)**:
  - Nguồn nắng chính chiếu xiên từ hướng **Tây – Tây Nam (WSW)** với sắc vàng ấm chiều tà (`#FFE3B3`), tạo tương phản rõ giữa mặt tường đón nắng rực rỡ và mặt khuất bóng xanh tím/nâu ấm dịu (`HemisphereLight` bầu trời `#9CC0E0` / mặt đất `#7D6B58`).
  - Sương mù khí quyển nhẹ ở xa (`Fog` / `FogExp2` tông `#D8E4EC`) giúp tách lớp tiền cảnh phố cổ, trung cảnh dòng sông chữ S và hậu cảnh những dải đồi nho xanh trải dài tới chân trời.
- **Tách biệt Bằng chứng quan sát (Observed Ground Truth) & Giả thuyết trải nghiệm (Design Hypotheses)**:
  - *Bằng chứng từ ảnh gốc (`1344×756`)*: Thị trấn xoay quanh hai trục không gian chính — **Quảng trường Tròn lát gạch đồng tâm có đài phun nước ở trung tâm** và **dòng sông uốn chữ S dọc rìa Tây có 3 cây cầu đặc trưng** (cầu vòm tháp đôi hồng phía Nam, cầu giàn thép trung tâm, cầu đá hai nhịp vòm phía Bắc), bao bọc bởi thung lũng đồi cây và ruộng nho bậc thang.
  - *Giả thuyết trải nghiệm & tiêu chí kiểm chứng*: Người dùng phổ thông dễ bị mất phương hướng nếu chỉ có camera tự do (`Free-fly / Orbit`). Do đó, kết hợp **Điều khiển tự do (Orbit + WASD/Chuột)** với **Kịch bản 6 Điểm Dừng Tham Quan định sẵn (Guided Tour Viewpoints)** sẽ giúp người dùng khám phá trọn vẹn mọi góc đẹp nhất chỉ bằng 1 cú nhấp chuột, đồng thời duy trì tốc độ khung hình mục tiêu **60 FPS** (tối thiểu **≥ 30 FPS** ổn định trên trình duyệt chuẩn).

---

## 2. Thứ Tự Ưu Tiên Triển Khai (`P0` / `P1` / `P2`)

### `P0` — Địa danh nhận diện cốt lõi & Điều khiển tham quan mượt mà (Bắt buộc hoàn chỉnh trước tiên)
Mục tiêu: Ngay khi mở cảnh ở góc nhìn mặc định, người dùng nhận ra ngay bức ảnh gốc và có thể di chuyển tham quan trơn tru khắp thị trấn.

1. **Bố cục địa hình thung lũng & Dòng sông chữ S**:
   - Lòng sông uốn lượn chữ S từ thung lũng phía Bắc xuống tiền cảnh Tây Nam, chia cảnh thành Bờ Đông (trung tâm quảng trường) và Bờ Tây (khu phố vòng cung đối diện), bao quanh bởi các dải đồi nhiều lớp.
2. **Hệ thống địa danh định danh cốt lõi (Core Landmarks)**:
   - **Quảng trường Tròn & Đài phun nước trung tâm `(0, 0, 0)`** cùng **Bậc thang bán nguyệt (Amphitheater Steps)** mở lên phía Bắc.
   - **Palazzo Hồng 3 tầng** bề thế phía Bắc bậc thang bán nguyệt (có hàng hiên vòm tầng trệt và điểm nhấn khung vòm xanh lam ở trục giữa) và **Tòa nhà vòng cung Kem Ấm** ôm rìa Đông quảng trường.
   - **Tháp Đồng Hồ (Clock Tower)** thân vàng kem ấm, mặt đồng hồ tròn sáng và mái chóp nhọn xanh ngọc đứng ở rìa Tây quảng trường sát bờ sông.
   - **Bộ 3 Cây Cầu qua sông**:
     1. *Cầu phía Nam*: Cầu vòm một nhịp lớn với 2 tháp cổng vuông hồng san hô lợp chóp xanh ngọc ở hai đầu cầu.
     2. *Cầu Giàn Trung Tâm*: Cầu trụ vòm kết hợp hai tháp cổng hồng và nhịp **giàn khung thép xanh lam-ngọc** ở giữa nối khu Tháp Đồng Hồ sang Bờ Tây.
     3. *Cầu Đá Vòm Phía Bắc*: Cầu đá xám cổ điển hai nhịp vòm tròn ở thượng nguồn.
   - **Cụm Tháp Đôi Mái Chóp Xanh Ngọc Bờ Tây** (khối kiến trúc gạch đỏ cam nổi bật với hai tháp chóp nhọn turquoise hướng ra sông) cùng các dãy nhà phố pastel 2–4 tầng lợp mái ngói terracotta uốn theo hai bờ sông và sườn đồi.
3. **Điều khiển tham quan & UI Chuyển điểm nhìn (Seamless Navigation)**:
   - Khởi đầu tại **Điểm 1 (Góc Ảnh Gốc)**; hỗ trợ xoay/thu phóng (`OrbitControls`) và di chuyển khám phá (`WASD` / phím mũi tên + kéo chuột), có giới hạn cao độ/biên an toàn để camera không xuyên xuống dưới mặt đất hoặc mặt nước.
   - Thanh điều hướng trực quan cho phép chọn trực tiếp **6 Điểm Dừng Tham Quan** với chuyển cảnh nội suy mượt (`smooth camera transition`) và nút trở về toàn cảnh nhanh.

### `P1` — Chi tiết kiến trúc đặc trưng, Dòng nước phản chiếu, Chợ dù, Vườn rau & Đồi nho
Mục tiêu: Gia tăng chiều sâu thẩm mỹ và độ giàu chi tiết khi người dùng hạ camera xuống tầm mắt người đi bộ tại từng điểm dừng.

1. **Chi tiết kiến trúc Địa Trung Hải đặc trưng**:
   - **Cổng Vòm Vàng (Yellow Archway Gate)** bắc ngang lối đi bộ vào quảng trường từ khu phố cổ phía Nam; tòa nhà mặt tiền **Xanh Lam Phấn** có ban công vòm chính diện; khối tháp lồi bán nguyệt (**Bay Turret**) xanh lam gắn trên nhà hồng phía Nam.
   - Hệ cửa vòm tầng trệt (arcades), ô cửa sổ xếp nhịp đều, gờ phào chỉ kem sáng, ban công nhỏ và độ cao mái ngói nhấp nhô tự nhiên giữa các căn nhà liền kề.
2. **Dòng sông xanh rêu phản chiếu**:
   - Vật liệu/shader mặt nước có sắc xanh rêu trầm sâu, gợn sóng lăn tăn nhẹ theo dòng chảy và phản chiếu ánh sáng bầu trời, bóng cây ven bờ cùng sắc màu pastel của hai dãy phố.
3. **Chợ Phiên Dù Sắc Màu (Colorful Umbrella Market)**:
   - Tổ hợp dù/lều chợ nhiều màu (đỏ cam, vàng nắng, xanh lam, trắng kem) kèm sạp hàng bố trí nhộn nhịp ngay khoảng sân phía Nam – Tây Nam chân Tháp Đồng Hồ.
4. **Vườn Rau Ô Vuông Ven Sông (Square-Grid Vegetable Garden)**:
   - Khu vườn cộng đồng ở góc tiền cảnh Nam – Tây Nam sát bờ sông với các ô luống gỗ vuông vức như bàn cờ, luống rau xanh đa sắc độ, giàn leo và chòi nghỉ nhỏ.
5. **Đồi Nho & Thảm Thực Vật Phân Tầng**:
   - Các sườn đồi bao quanh có hàng luống nho chạy song song theo đường đồng mức (dùng `InstancedMesh` để tối ưu hiệu năng), rặng liễu và cây tán tròn phủ dọc mép sông, hàng cây xanh dọc tuyến đường nhựa vòng ngoài phía Đông – Đông Nam.

### `P2` — Sinh khí sống động & Tương tác ánh sáng (Living World Ambience)
Mục tiêu: Thổi hồn sống động để thị trấn thở và chuyển động tinh tế trong thời gian thực mà không làm giảm FPS.

1. **Tia nước & Gợn sóng Đài phun nước**: Hạt nước/tia nước phun lên từ tháp trung tâm đài phun `(0, 0, 0)` kết hợp vòng gợn nước lan nhẹ trong lòng hồ tròn.
2. **Kim đồng hồ hoạt động**: Kim giờ và kim phút trên cả 4 mặt (hoặc mặt chính) của Tháp Đồng Hồ chuyển động thực tế.
3. **Người đi dạo (Pedestrians)**: Các nhân vật stylized low-poly dạo bước hoặc đứng trò chuyện tại Quảng trường Tròn, bậc thang bán nguyệt, dưới các tán dù chợ phiên và trên Cầu Giàn Trung Tâm.
4. **Xe chạy tuyến đường vòng ngoài**: Ô tô nhỏ di chuyển êm ái dọc tuyến đường nhựa vành đai phía Đông – Đông Nam và nhánh đường ven rìa Tây (tách biệt hoàn toàn khỏi khu quảng trường đi bộ).
5. **Đổi góc nắng vàng (Golden Hour Sun Control)**: Nút/thanh trượt cho phép người tham quan thay đổi góc nắng chiều (từ nắng chiều cao sang hoàng hôn vàng rực) để chiêm ngưỡng sự thay đổi bóng đổ trên mặt tiền phố pastel và mặt sông.

---

## 3. Bảng Màu Chuẩn Trích Xuất Từ Ảnh Gốc (Empirical Hex Palette)

Bảng màu dưới đây được trích xuất thực nghiệm từ các vùng điểm ảnh đặc trưng của ảnh gốc (`1344×756`), tách rõ **Mã Hex Albedo chuẩn** (khuyến nghị gắn cho `MeshStandardMaterial` dưới nắng ấm để giữ đúng sắc độ) cùng dải màu **Đón nắng (`Sunlit`)** và **Trong bóng (`Shadow`)** để đội 3D cân chỉnh ánh sáng.

| Hạng mục vật liệu / bề mặt | Mã Hex Chuẩn (Base Albedo) | Đón nắng (Sunlit Hex) | Trong bóng (Shadow Hex) | Thông số PBR gợi ý | Vị trí tiêu biểu trong cảnh |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **1. Mặt tiền Hồng San Hô** *(Coral Pink)* | `#E29E8C` | `#F2C4B0` | `#A9806F` | `roughness: 0.82`, `metalness: 0.0` | Palazzo Hồng phía Bắc quảng trường, cụm nhà hồng phía Nam (`#CF8677`), tháp cổng cầu |
| **2. Mặt tiền Vàng Đất** *(Ochre Yellow)* | `#D8AE68` | `#E6C387` | `#B69777` | `roughness: 0.80`, `metalness: 0.0` | Cổng Vòm Vàng phố Nam (`#D5AA5F`), các dãy nhà phố bờ Đông & bờ Tây |
| **3. Mặt tiền Xanh Lam Phấn** *(Powder Blue)* | `#91A1B8` | `#A8B7CC` | `#738A97` | `roughness: 0.80`, `metalness: 0.0` | Tòa nhà mặt tiền lam phấn tiền cảnh phía Nam, tháp lồi bán nguyệt (`#57708A`), nhà bờ Tây |
| **4. Mặt tiền Xanh Bạc Hà** *(Mint Green)* | `#C8D8C0` | `#DDE2C0` | `#759695` | `roughness: 0.82`, `metalness: 0.0` | Nhà đầu hồi xanh bạc hà góc Đông Nam, dải cửa hàng ven sông cạnh Tháp Đồng Hồ |
| **5. Mặt tiền Kem Ấm** *(Warm Cream)* | `#F4EACD` | `#FAF4E4` | `#CECCB1` | `roughness: 0.78`, `metalness: 0.0` | Tòa nhà vòng cung phía Đông quảng trường, thân Tháp Đồng Hồ (`#DBBE8B`), gờ phào cửa sổ |
| **6. Mái ngói Đất Nung** *(Terracotta)* | `#C47D56` | `#D09876` | `#8E5D42` | `roughness: 0.75`, `metalness: 0.02` | Toàn bộ hệ mái dốc nhà phố hai bờ sông (nên pha biến thiên `±8%` độ sáng giữa các mái) |
| **7. Mái chóp Đồng Oxy Hóa Xanh Ngọc** *(Turquoise)* | `#588B94` | `#7B9AA7` | `#476B73` | `roughness: 0.52`, `metalness: 0.22` | Chóp Tháp Đồng Hồ, Cụm Tháp Đôi bờ Tây (`#548794`), mái tháp cầu & giàn thép cầu giữa |
| **8. Gạch Quảng Trường & Bậc Đá** *(Plaza Pavers)* | `#C89B80` / `#C7BEA9` | `#D5B297` | `#9E9788` | `roughness: 0.88`, `metalness: 0.0` | Sân gạch đất nung ấm (`#C89B80`) xen kẽ các vòng tròn đồng tâm & bậc thang đá xám kem (`#C7BEA9`) |
| **9. Mặt sông Xanh Rêu Phản Chiếu** *(Moss River)* | `#3A462B` | `#5E727D` *(phản chiếu)* | `#313718` | `roughness: 0.12`, `metalness: 0.15` | Lòng sông chữ S xanh rêu sâu, sẫm màu dưới bóng liễu ven bờ và ánh xanh xám nơi phản chiếu trời |
| **10. Đồi Cây Xanh & Đồi Nho** *(Hills & Vineyards)* | `#465436` / `#748458` | `#7E8A67` | `#3B472C` | `roughness: 0.90`, `metalness: 0.0` | Tán rừng sườn đồi đậm (`#465436`), luống đồi nho đón nắng (`#748458`), rặng liễu ven sông (`#5C6E46`) |

### Nhóm màu điểm nhấn phụ trợ (Supporting Accents & Lighting)
- **Dù chợ phiên sắc màu**: Đỏ cam `#D95338` · Cam nghệ `#E58A3C` · Vàng nắng `#E8B84B` · Xanh dương `#3F7CAC` · Trắng kem `#F5F2EB`.
- **Đường nhựa vòng ngoài & Đá cầu**: Nhựa đường xám ấm `#6E6D6A` · Đá cầu cổ xám nhạt `#B9B2A6`.
- **Ánh sáng & Bầu trời**: Nắng chiều chính `#FFE3B3` · Bầu trời trên cao `#8BB5D9` · Chân trời & sương thung lũng `#DCE4EC`.

---

## 4. Quy Ước Tọa Độ & Kịch Bản 6 Điểm Dừng Tham Quan (Tour Stops)

### 4.1. Quy ước hệ tọa độ chuẩn thế giới (`1 đơn vị = 1 mét`)
- **Gốc tọa độ `(0, 0, 0)`**: Đặt chính xác tại **tâm Đài phun nước Quảng trường Tròn** ở cao độ mặt sân quảng trường (`y = 0`).
- **Trục `X` (Đông – Tây)**:
  - `+X` (**Hướng Đông**): Về phía Tòa nhà vòng cung Kem Ấm, dãy phố sườn đồi Đông và đường nhựa vành đai.
  - `-X` (**Hướng Tây**): Về phía Tháp Đồng Hồ, dòng sông chữ S và khu phố Bờ Tây.
- **Trục `Z` (Bắc – Nam)**:
  - `-Z` (**Hướng Bắc / Hậu cảnh ảnh gốc**): Về phía Bậc thang bán nguyệt, Palazzo Hồng, Cầu Giàn Trung Tâm, Cầu Đá Vòm Phía Bắc và thượng nguồn thung lũng.
  - `+Z` (**Hướng Nam / Tiền cảnh ảnh gốc**): Về phía Chợ Phiên Dù Sắc Màu, Cổng Vòm Vàng, Phố Cổ Phía Nam, Cầu phía Nam và Vườn Rau Ô Vuông.
- **Trục `Y` (Cao độ)**: Mặt sân quảng trường `y = 0` · Mặt nước sông `y ≈ -2.8` · Mặt cầu `y ≈ +1.8` đến `+2.5` · Đỉnh chóp Tháp Đồng Hồ `y ≈ +22`.

---

### 4.2. Lộ trình chi tiết 6 Điểm Dừng Tham Quan (Viewpoints / Tour Stops)

#### Điểm 1: Toàn cảnh Flycam Góc Ảnh Gốc *(Original Aerial Vista)*
- **Vị trí & Hướng nhìn tham chiếu**:
  - `camera.position`: `(-28, 92, 148)` (trên cao phía Nam – Tây Nam thị trấn)
  - `camera.lookAt`: `(4, 4, -22)` (hướng Bắc – Đông Bắc xuyên qua tâm thị trấn về phía thung lũng)
  - `FOV`: `45°`
- **Thành phần khung hình bắt buộc**: Bao quát trọn vẹn bố cục chữ S của dòng sông, cả **3 cây cầu** xếp lớp theo chiều sâu, Vườn Rau Ô Vuông ở góc trái dưới, Quảng trường Tròn & Palazzo Hồng ở trung tâm phải, Cụm Tháp Đôi bờ Tây bên trái và vòng cung đồi nho xanh ôm trọn thị trấn dưới nắng chiều Tây Nam.
- **Cảm xúc & Dẫn chuyện**: Điểm chạm đầu tiên gây ấn tượng thị giác mạnh ("bức ảnh bước ra không gian 3D"), mời gọi người dùng bắt đầu hành trình hạ độ cao xuống lòng thị trấn.

#### Điểm 2: Quảng trường Tròn & Đài phun nước *(Circular Plaza & Amphitheater)*
- **Vị trí & Hướng nhìn tham chiếu**:
  - `camera.position`: `(4, 3.2, 18)` (đứng giữa các vòng gạch đồng tâm phía Nam đài phun nước)
  - `camera.lookAt`: `(0, 7.5, -36)` (nhìn qua Đài phun nước `(0, 0, 0)` hướng thẳng lên Bậc thang bán nguyệt và mặt tiền đối xứng của Palazzo Hồng)
  - `FOV`: `52°`
- **Thành phần khung hình bắt buộc**: Hồ nước tròn và tháp phun nước ngay tiền cảnh, họa tiết vòng gạch đất nung – đá xám kem đồng tâm dưới chân, các bậc thang bán nguyệt uốn vòng cung, mặt tiền Palazzo Hồng có hàng cột vòm phía Bắc và một phần Tòa nhà vòng cung Kem Ấm bên phải.
- **Cảm xúc & Dẫn chuyện**: Trải nghiệm tỷ lệ con người giữa trái tim sinh hoạt cộng đồng thoáng đãng, cảm nhận sự ấm áp của nắng chiều hắt lên mặt tiền hồng san hô và tiếng/hình ảnh tia nước đài phun.

#### Điểm 3: Chân Tháp Đồng Hồ & Chợ Phiên Dù Sắc Màu *(Clock Tower & Umbrella Market)*
- **Vị trí & Hướng nhìn tham chiếu**:
  - `camera.position`: `(-10, 3.0, 26)` (rìa Nam khu chợ phiên, nhìn chéo hướng Bắc – Tây Bắc)
  - `camera.lookAt`: `(-22, 10.5, -4)` (ngước nhìn cụm dù chợ phiên dẫn mắt lên thân Tháp Đồng Hồ và mái chóp xanh ngọc)
  - `FOV`: `55°`
- **Thành phần khung hình bắt buộc**: Những tán dù chợ phiên rực rỡ (đỏ, cam, vàng, xanh, trắng) cùng quầy hàng và người dạo chợ ở tiền cảnh; khối Tháp Đồng Hồ vàng kem có mặt đồng hồ tròn rõ nét và mái chóp đồng oxy hóa turquoise vươn cao bên cạnh dải cửa hàng xanh bạc hà ven sông.
- **Cảm xúc & Dẫn chuyện**: Không khí phiên chợ châu Âu nhộn nhịp, đầy màu sắc đời thường đối lập thú vị với nét cổ kính trang nhã của tháp chuông đồng hồ.

#### Điểm 4: Trên Cầu Giàn Trung Tâm ngắm dọc dòng sông chữ S & hai bờ phố pastel *(Central Truss Bridge River Vista)*
- **Vị trí & Hướng nhìn tham chiếu**:
  - `camera.position`: `(-44, 5.2, -16)` (đứng trên mặt Cầu Giàn Trung Tâm, giữa nhịp giàn thép xanh ngọc)
  - `camera.lookAt`: `(-34, 4.0, -78)` (nhìn dọc theo khúc uốn chữ S của dòng sông hướng về Cầu Đá Vòm Phía Bắc và hai dãy phố pastel soi bóng xuống mặt nước; người dùng có thể xoay nhẹ sang hai bên để ngắm cả hạ nguồn lẫn thượng nguồn)
  - `FOV`: `54°`
- **Thành phần khung hình bắt buộc**: Kết cấu thanh giàn thép xanh ngọc và tháp cổng hồng của cây cầu tạo khung tiền cảnh tự nhiên; mặt sông xanh rêu lấp lánh phản chiếu hai bờ nhà phố pastel thấp thoáng sau rặng cây ven bờ; xa hơn là Cầu Đá Vòm Phía Bắc và triền đồi xanh mở ra cuối thung lũng.
- **Cảm xúc & Dẫn chuyện**: Khoảnh khắc thư thái nhất của chuyến tham quan — đứng giữa làn gió sông, phóng tầm mắt dọc hành lang nước xanh rêu nối liền hai bờ kiến trúc rực rỡ.

#### Điểm 5: Phố Cổ Phía Nam, Cổng Vòm Vàng & Vườn Rau Ô Vuông ven sông *(Southern Old Quarter, Yellow Arch & Riverside Garden)*
- **Vị trí & Hướng nhìn tham chiếu**:
  - `camera.position`: `(-26, 13.5, 76)` (góc nhìn ban công cao / dạo phố từ rìa Nam – Tây Nam nhìn về cụm phố cổ phía Nam và vườn rau)
  - `camera.lookAt`: `(-4, 4.5, 42)` (thu trọn Vườn Rau Ô Vuông bên trái, cụm nhà Hồng tháp tròn lam – Cổng Vòm Vàng – tòa nhà Xanh Lam Phấn ở trung tâm)
  - `FOV`: `50°`
- **Thành phần khung hình bắt buộc**: Các ô luống rau xanh kẻ ô bàn cờ và giàn gỗ ven sông ở tiền cảnh trái; Cổng Vòm Vàng nối hai khối nhà mở lối thông vào chợ phiên; mặt tiền Xanh Lam Phấn có vòm hiên trang nhã và khối nhà Hồng có tháp cửa sổ bán nguyệt xanh lam.
- **Cảm xúc & Dẫn chuyện**: Nét duyên dáng mộc mạc giao thoa giữa đời sống nông nghiệp ven sông và lối kiến trúc phố cổ đan cài nhiều lớp cao độ, ngõ vòm bí ẩn kích thích tò mò khám phá.

#### Điểm 6: Bờ Tây & Cụm Tháp Đôi Mái Chóp Xanh Ngọc nhìn ngược về trung tâm thị trấn *(West Bank Twin Turquoise Spires Lookback)*
- **Vị trí & Hướng nhìn tham chiếu**:
  - `camera.position`: `(-82, 16.0, -34)` (từ triền phố cao phía sau/bên cạnh Cụm Tháp Đôi bờ Tây)
  - `camera.lookAt`: `(0, 6.0, 4)` (nhìn ngược qua hai mái chóp xanh ngọc bờ Tây và dòng sông về phía Cầu Giàn Trung Tâm, Tháp Đồng Hồ, Palazzo Hồng và Quảng trường Tròn)
  - `FOV`: `48°`
- **Thành phần khung hình bắt buộc**: Cặp tháp gạch đỏ cam đội **mái chóp nhọn xanh ngọc turquoise** nổi bật ở tiền cảnh Bờ Tây; bên dưới là dòng sông và Cầu Giàn Trung Tâm dẫn thẳng mắt người xem sang bờ Đông nơi Tháp Đồng Hồ, Palazzo Hồng và Quảng trường Tròn tắm trong ánh nắng chiều trực diện.
- **Cảm xúc & Dẫn chuyện**: Cái kết trọn vẹn cho vòng tham quan 360° — đổi hoàn toàn điểm nhìn sang bờ đối diện để chiêm ngưỡng toàn bộ mặt tiền bờ Đông rực sáng nhất dưới ánh mặt trời chiều hướng Tây.

---

## 5. Tiêu Chí Nghiệm Thu Chiến Lược (Definition of Done cho Đội Triển Khai)

1. **Độ trung thực nhận diện tại Điểm 1**: Đặt cạnh ảnh gốc, người xem nhận diện được ngay bố cục sông chữ S, 3 cây cầu đúng kiểu dáng, Quảng trường Tròn + bậc thang bán nguyệt, Palazzo Hồng, Tháp Đồng Hồ, Cổng Vòm Vàng, Vườn Rau Ô Vuông, Cụm Tháp Đôi bờ Tây và đồi xanh bao quanh.
2. **Tuân thủ bảng màu**: Không dùng màu RGB thô chói gắt; toàn bộ mặt tiền, mái ngói, chóp đồng, gạch quảng trường, nước sông và đồi cây bám sát dải mã Hex mục 3 dưới ánh sáng Golden Hour ấm áp.
3. **Trải nghiệm tham quan tự chủ & mượt mà**: Chuyển đổi tức thì giữa **6 Điểm Dừng Tham Quan** không giật cục, kết hợp điều khiển tự do mượt mà, không rơi khỏi bản đồ và không phát sinh lỗi console khi vận hành.
