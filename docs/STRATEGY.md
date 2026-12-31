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

## 5. Tiêu Chí Nghiệm Thu Chiến Lược (Definition of Done cho Đội Triển Khai — Epic `#1`)

1. **Độ trung thực nhận diện tại Điểm 1**: Đặt cạnh ảnh gốc, người xem nhận diện được ngay bố cục sông chữ S, 3 cây cầu đúng kiểu dáng, Quảng trường Tròn + bậc thang bán nguyệt, Palazzo Hồng, Tháp Đồng Hồ, Cổng Vòm Vàng, Vườn Rau Ô Vuông, Cụm Tháp Đôi bờ Tây và đồi xanh bao quanh.
2. **Tuân thủ bảng màu**: Không dùng màu RGB thô chói gắt; toàn bộ mặt tiền, mái ngói, chóp đồng, gạch quảng trường, nước sông và đồi cây bám sát dải mã Hex mục 3 dưới ánh sáng Golden Hour ấm áp.
3. **Trải nghiệm tham quan tự chủ & mượt mà**: Chuyển đổi tức thì giữa **6 Điểm Dừng Tham Quan** không giật cục, kết hợp điều khiển tự do mượt mà, không rơi khỏi bản đồ và không phát sinh lỗi console khi vận hành.

---

# PHẦN II — EPIC `#2`: ĐỊNH HƯỚNG MỸ THUẬT & CHIẾN LƯỢC NÂNG CẤP CHI TIẾT ANIME WORLD 3D (`feat/anime-world-detail-upgrade`)

> **Trạng thái Epic `#1`:** `MERGED (488a3fb)` trên `main` — giữ nguyên toàn bộ bố cục đô thị, tọa độ địa danh và điều hướng nền tảng.  
> **Nhánh triển khai Epic `#2`:** `feat/anime-world-detail-upgrade` (tách từ `main` `488a3fb`; tuyệt đối không ghi trực tiếp vào `main`, chỉ duy nhất `Lander` merge sau khi đạt đủ Gate `G1`–`G5` và qua review của `Engineering Manager`).  
> **Nguồn kỹ thuật & thẩm mỹ tham chiếu:** Bộ kỹ năng `anime-world-3d.skill` (`SKILL.md`, `references/video-specs.md`, mã mẫu `assets/starter/src/*.ts` và ảnh đích `starter-output.png`, `tree.png`).

---

## 6. Tầm Nhìn Thẩm Mỹ: Giao Thoa Anime Painterly 3D × Địa Trung Hải Pastel

### 6.1. Triết lý kết hợp hài hòa hai ngôn ngữ thị giác
Thị trấn Bên Sông ở Epic `#1` đã định hình thành công khối kiến trúc **Địa Trung Hải Pastel** (tường vữa hồng san hô, vàng đất, kem ấm, xanh lam phấn, bạc hà, mái ngói đất nung và chóp đồng oxy hóa xanh ngọc). Về bản chất mỹ thuật, bảng màu kiến trúc châu Âu ven sông này có sự đồng điệu tự nhiên với bối cảnh phim hoạt hình Nhật Bản vẽ tay (tinh thần thị trấn châu Âu nắng ấm, mây tích trắng và đồng cỏ xanh mướt).

Để nâng cấp chiều sâu chi tiết theo `anime-world-3d.skill` mà **không phá vỡ nhận diện kiến trúc gốc**, chiến lược mỹ thuật Epic `#2` áp dụng nguyên tắc **Phân vùng Chất liệu Cộng hưởng (Harmonized Dual-Material Zoning)**:

1. **Hệ Sinh Thái Thiên Nhiên & Khí Quyển — Phong cách *Anime Painterly Cel-Shaded* (`ShaderMaterial` thủ tục 100%)**:
   - Đưa công thức gốc `Màu = Màu sơn (paint) × Ánh sáng cel (sunlit)` vào toàn bộ bầu trời mây tích FBM, mặt đất 2 tông cỏ – lối mòn đất, thảm cỏ khóm góc vàng đung đưa theo gió `t²`, cây tán 11 cụm lá dùng pháp tuyến giả hướng tâm (`aClusterNormal`), thân cành vỏ vân dọc, đá tảng gọt mặt phẳng phủ rêu hướng thượng, thảm hoa dại/bụi/nấm, dãy núi xa mờ sương và hạt phép thuật giải tích.
   - **Bóng tối pha xanh lam (`uShade`), không pha đen**: Thay vì làm xỉn màu lá cây và thảm cỏ bằng bóng xám đen vật lý, vùng khuất nắng của thiên nhiên ngả sang sắc lam-chàm trong trẻo của bầu trời, tạo cảm giác tranh màu bột (gouache/watercolor) giàu sức sống khi hạ camera xuống tầm đi bộ (`Walk Mode`).
2. **Hệ Kiến Trúc Đô Thị & Hạ Tầng Lịch Sử — Bảo toàn *Mediterranean Pastel Heritage* đồng bộ ánh sáng khí quyển**:
   - Giữ nguyên tỷ lệ hình học, màu sơn pastel chuẩn Mục 3 và hệ gộp hình học tĩnh (`GeometryBatcher` + bóng đổ `PCFSoftShadowMap` `2048×2048`) của toàn bộ `16/16` địa danh, `3` cây cầu parabol, `~100` công trình kiến trúc, sân gạch đồng tâm Quảng trường Tròn và tuyến đường nhựa vành đai.
   - Đồng bộ hóa vector mặt trời `uSun`, sắc nắng `uSunTint`, ánh sáng bán cầu `HemisphereLight` (ngả lam dịu ở mặt đất khuất bóng để ăn khớp `uShade`) và màu sương mù chân trời `FogExp2` giữa hai hệ vật liệu để phố cổ pastel và thiên nhiên anime hòa làm một bức tranh thống nhất ở mọi khung giờ.

### 6.2. Tách biệt Bằng chứng Kỹ thuật (`anime-world-3d.skill`) & Giả thuyết Thiết kế Giao thoa

| Hạng mục | Bằng chứng thực nghiệm từ `anime-world-3d.skill` (`[VIDEO]` / `[STARTER]`) | Giả thuyết thiết kế khi đưa vào Thị trấn Bên Sông (`1000m × 1000m`) | Tiêu chí kiểm chứng thực nghiệm (`Research`) |
| :--- | :--- | :--- | :--- |
| **Đổ bóng & Màu sắc** | `cel(n) = smoothstep(-0.15, 0.65, dot(n, uSun))`; `sunlit = paint * mix(uShade, uSunTint, light)`; màu Hex phải qua `THREE.Color` ra Linear + `#include <colorspace_fragment>`. | Nếu cố định một cặp `uShade`/`uSunTint` ban trưa cho cả 4 khung giờ, cảnh hoàng hôn và đêm phố cổ sẽ bị lệch tông sáng rời rạc với đèn phố `#FFD27D`. Cần nội suy `uShade`/`uSunTint` theo 4 khung giờ. | `G5.1` (`0` lỗi GLSL/colorspace) + `G3.4` (chuyển mượt 4 buổi `morning`/`afternoon`/`sunset`/`night`). |
| **Thảm cỏ góc vàng** | Bụi cỏ `7` lá xếp góc vàng `b * 2.399 + 0.4`, `r ∝ sqrt(b)`, gió uốn `t²` (`InstancedBufferGeometry`), starter trải trên diện tích nhỏ `56m × 56m`. | Trải đều cỏ trên toàn bản đồ `1000m × 1000m` sẽ gây quá tải đỉnh hoặc mọc xuyên qua sân quảng trường, mặt cầu và lòng sông. Cần tập trung mật độ cao (`>= 4,000` khóm) quanh vùng tham quan & ven sông kèm **Mask loại trừ đô thị – thủy văn**. | `G5.2` (`grassClumpCount >= 4000`), `G5.3` (`0` xâm lấn sông/quảng trường `r < 25.5m`/3 cầu), `G5.6` (`triangles <= 350,000`). |
| **Cây 11 cụm lá & Cây vàng thu** | Tán cây gồm `11` cụm cầu elip (`CLUSTERS`), mỗi lá mang pháp tuyến hướng từ tâm cụm ra ngoài (`aClusterNormal`) nên đọc thành khối tròn mềm; starter có `420 × 11 = 4,620` lá/cây và điểm nhấn cây vàng `#C9A227`. | Nếu áp `4,620` tấm lá riêng lẻ cho toàn bộ `> 380` cây trong thung lũng sẽ vượt ngưỡng `350,000` tam giác (`~1.75M` tris). Cần phân tầng **Hero/Near Anime Trees** (trong thị trấn & điểm dừng `r <= 165m`) kết hợp **Cluster-Instanced LOD** cho rừng đồi xa (`r > 165m`). | `G5.2` (`goldenTreeCount >= 12`), `G2.4` (`treeCount >= 300`), `G5.6` (`drawCalls <= 180`, `triangles <= 350,000`). |
| **Sóng mọc thế giới `uWave` & `?t=8`** | Starter dùng `uWave = t * 14` trên bán kính mặt đất `80m` → tại `?t=8`, `uWave = 112m > 80m` nên cảnh đã mở trọn 100% và đứng yên để chụp ảnh đối chiếu. | Thị trấn Bên Sông có bán kính địa hình & núi xa tới `~750m`; nếu giữ tốc độ `14 m/s`, tại `?t=8` cảnh mới mở `112m` (mất đồi nho và núi xa). Do đó vận tốc/đường cong sóng phải mở trọn toàn thung lũng (`uWave >= 950m`) trước `t = 6.0s`. | `G5.4` (`?t=8` tất định `meanAbsRGBDiff < 0.5`, mở đủ 100% cảnh) & `G5.5` (`window.__TRIGGER_WAVE__()` hoạt động). |

### 6.3. Các bất biến kiến trúc bắt buộc bảo toàn (`Zero-Regression Invariants`)
1. **Nền tảng chạy trực tiếp không bước build**: Giữ nguyên **HTML5 + Three.js `0.165.0` Native ES Module (`importmap`)**, tổng dung lượng repo `< 5 MB`, `0` phụ thuộc bundler/TypeScript build runtime, `0` truy cập storage hay network ngoài sandbox.
2. **Bảo toàn tuyệt đối di sản không gian Epic `#1`**: Giữ nguyên `100%` toàn bộ `16/16` địa danh cốt lõi, `3` cây cầu mặt sàn parabol, `~100` công trình kiến trúc pastel (`buildingCount >= 85`), chế độ kép `Orbit ↔ Walk` bám cao độ mặt cầu (`G3.3`), `6` điểm dừng tham quan (`0..5`) và `4` khung giờ ánh sáng (`morning`, `afternoon`, `sunset`, `night`).

---

## 7. Thứ Tự Ưu Tiên Chiến Lược Cho Epic `#2` (`P0` / `P1` / `P2`)

### `P0` — Khí quyển Anime Cel-Shading, Địa hình & Cỏ Góc Vàng Có Mask + Kỷ luật Hiệu năng (`#2.1`, `#2.2`, `#2.5`)
Mục tiêu: Chuyển hóa ngay lập tức chất cảm toàn thung lũng sang tranh vẽ Anime trong trẻo mà vẫn giữ khung hình mượt và không phá vỡ mặt bằng phố cổ.
1. **Ánh sáng Cel-Shading & Bầu trời Mây tích FBM (`#2.1`)**: Thiết lập hệ hàm GLSL dùng chung (`COMMON` / `FRAG` tách bạch luật `discard`), hàm `cel(n)` + `sunlit(paint, light)` pha bóng xanh lam `uShade`, và vòm trời chuyển sắc hàm mũ `exp(-up * 2.8)` kèm mây tích FBM 3 tầng nhiễu trôi động đồng bộ mượt qua 4 buổi nắng.
2. **Địa hình 2 tông sơn & Thảm cỏ khóm góc vàng (`#2.2`)**: Nâng cấp vật liệu mặt đất với 2 tông cỏ vẽ tay + đường mòn đất mép nham nhở tự nhiên ở ven sông/công viên/chân đồi; phủ `>= 4,000` khóm cỏ phân bố góc vàng (`2.399 rad`) uốn gió bậc hai `t²` bằng `InstancedBufferGeometry` với **Mask cấm mọc** tuyệt đối trên sông, sân gạch quảng trường, bậc thang bán nguyệt, 3 cây cầu, đường nhựa, vườn rau và chân công trình.
3. **Ngân sách hiệu năng cứng ngay từ kiến trúc (`#2.5`)**: Kiểm soát tổng `drawCalls <= 180` (mục tiêu tối ưu `<= 65`–`120`), `triangles <= 350,000`, `0` cấp phát bộ nhớ trên heap trong vòng lặp frame, tự động giảm mật độ cỏ và kẹp `pixelRatio <= 1.5` trên màn hình nhỏ/di động, `0%` rò rỉ VRAM sau 20 chu kỳ đổi cảnh/thời gian.

### `P1` — Cây Tán Cụm Pháp Tuyến Giả, Điểm Nhấn Thu Vàng & Đá Gọt Phủ Rêu (`#2.3`)
Mục tiêu: Tạo hình khối hội họa đặc trưng nhất của `anime-world-3d.skill` ở tầm nhìn trung cảnh và đi bộ gần.
1. **Cây Anime 11 cụm lá & Vỏ cây vân dọc**: Thân chính và nhánh phân cành có shader vỏ cây vân dọc sắc nét; tán lá gồm 11 cụm cầu elip sử dụng pháp tuyến giả hướng tâm cụm (`aClusterNormal`) để ánh sáng ôm tròn từng chùm tán mềm mại, loại bỏ hoàn toàn hiện tượng lốm đốm nhiễu sáng.
2. **Điểm nhấn Cây Vàng Thu (`#C9A227`, `>= 12` cây) & Liễu rủ ven sông + LOD đồi xa**: Phối `>= 12` cây tán vàng thu tại các nút giao thị giác ven sông, đầu cầu và rìa quảng trường; nâng cấp liễu rủ bờ sông chữ S sang chất liệu cel-painterly và áp dụng LOD gọn nhẹ cho rừng cây ngoài bán kính `r > 165m`.
3. **Đá tảng `Icosahedron` gọt mặt phẳng + Flake + Rêu hướng thượng (`>= 35` tảng)**: Đặt các cụm đá tảng lớn – nhỏ ven bờ cỏ sông Bắc & Tây-Nam, lối dạo công viên và chân đồi nho với mặt vát phẳng sắc khối, gờ bong lớp đá (flake/vết nứt đa tần) và lớp rêu xanh non chỉ phủ trên các mặt hướng lên trời (`smoothstep(0.46, 0.62, look)`).

### `P2` — Sinh Thái Chiều Sâu 3 Lớp, Hạt Giải Tích & Sóng Hiện Cảnh `uWave` (`#2.4`, `#2.6`)
Mục tiêu: Hoàn thiện chiều sâu không gian từ ngọn cỏ dưới chân tới dãy núi mờ cuối chân trời cùng hiệu ứng mở màn giàu cảm xúc.
1. **Sinh thái 3 lớp Gần – Giữa – Xa**: Bổ sung `>= 400` khóm hoa dại (trắng, vàng, lam) mọc thành vạt tự nhiên trong thảm cỏ, bụi cây cụm lá thấp, nấm nhỏ nép cạnh gốc cây/tảng đá rêu, và `>= 3` lớp dãy núi xa xếp tầng mờ sương bao quanh thung lũng.
2. **Hạt phép thuật giải tích (`>= 200` hạt)**: Quỹ đạo tính trực tiếp bằng nghiệm giải tích có lực cản và trọng lực (`drag = 1.3, g = -5.5`), gồm hạt sao 4 cánh lấp lánh và lá bay nhẹ quanh đài phun nước, tán cây vàng, bờ sông — tua/đóng băng chính xác tại mọi thời điểm `t` và phát quầng sáng êm không cháy trắng.
3. **Sóng mọc thế giới `uWave` từ `(0, 0, 0)` & Đóng băng `?t=8` (`#2.4`, `#2.6`)**: Hiệu ứng sóng bán kính `uWave` bung mở toàn cảnh từ tâm Đài phun nước `(0, 0, 0)` (kèm nút HUD/phím kích hoạt lại & `window.__TRIGGER_WAVE__()`) và cơ chế `?t=8` đóng băng thời gian lặp lại 100% phục vụ kiểm định thực nghiệm `G5.1`–`G5.6`.

---

## 8. Bảng Màu Mở Rộng Giao Thoa: Anime World 3D × Địa Trung Hải Pastel

### 8.1. Bảng mã Hex vật liệu thiên nhiên Anime Painterly (Chuẩn hóa từ `video-specs.md`)
Toàn bộ mã Hex dưới đây bắt buộc chuyển qua `THREE.Color` sang không gian màu **Linear** trước khi đưa vào GLSL shader, kết hợp `#include <colorspace_fragment>` ở cuối mỗi fragment shader để đồng nhất gamma/sRGB với hệ vật liệu kiến trúc Pastel Mục 3:

| Hạng mục chi tiết Anime | Mã Hex Tối / Gốc | Mã Hex Sáng / Ngọn | Quy tắc pha trộn GLSL (`anime-world-3d`) | Vai trò giao thoa với kiến trúc Địa Trung Hải |
| :--- | :---: | :---: | :--- | :--- |
| **1. Mặt đất cỏ 2 tông** *(Painted Ground)* | `#6CAD42` | `#AAD152` | `mix(#6CAD42, #AAD152, smoothstep(0.28, 0.72, tone))` với `tone` nhiễu 2 tần số (`0.6` & `2.3`) | Nâng độ tươi ấm của thảm cỏ công viên & chân đồi, làm nổi bật tường kem `#F4EACD` và hồng `#E29E8C`. |
| **2. Lối mòn đất tự nhiên** *(Organic Dirt Path)* | `#DAC388` | `#ECDAA2` | `mix(#DAC388, #ECDAA2, noise2(w.xz * 1.4))`, biên nham nhở bởi `(noise2(w.xz * 0.9) - 0.5) * 2.0` | Tạo dải đất cát vàng ấm dọc lối dạo bờ sông tự nhiên & sườn đồi, chuyển tiếp êm với đá quảng trường `#E4D9C6`. |
| **3. Khóm cỏ góc vàng** *(Golden-Angle Grass)* | `#4B8033` *(gốc)* | `#AAD152` *(ngọn)* | `paint = mix(#4B8033, #AAD152, t)`, ánh sáng `0.55 + 0.45 * t` (`t ∈ [0, 1]` từ gốc lên ngọn) | Gốc xanh đậm `#4B8033` tạo lớp neo tối tự nhiên (contact AO) trên nền đất cỏ `#6CAD42..#AAD152` mà không cần SSAO nặng. |
| **4. Vỏ cây vân dọc** *(Stylized Bark)* | `#6E5A48` | `#9E866B` | `step(0.55, noise2(vec2(atan(n.x, n.z) * 7.0, w.y * 0.8)))` tạo mảng vân dọc rạch ròi | Tông nâu xám ấm trung tính, hài hòa với khung gỗ vườn rau `#6E4F35` và mái ngói terracotta `#C47D56`. |
| **5. Tán lá xanh cụm 11 khối** *(Main Canopy)* | `#48822D` *(bóng cụm)* | `#5E9E37` *(màu sơn chuẩn)* | Màu sơn `#5E9E37` (biến thiên nhẹ `#68A842` cho liễu rủ, `#4A7E2E` cho bách) qua `sunlit(paint, cel(aClusterNormal))` | Tạo các đám tán tròn mọng sáng như tranh Ghibli dọc hai bờ sông chữ S và vành đai đồi nho. |
| **6. Cây vàng thu điểm nhấn** *(Golden Accent)* | `#9E7B1B` *(vùng khuất)* | `#C9A227` *(màu sơn chuẩn)* | Tán lá 11 cụm màu `#C9A227` (`goldenTreeCount >= 12`) chiếu qua `sunlit` | Điểm nhấn tương phản bổ túc đắt giá bên cạnh mái chóp đồng xanh ngọc `#4D9E8F`/`#588B94` và mặt sông xanh rêu. |
| **7. Đá tảng gọt & Bong lớp** *(Carved Boulder)* | `#9B9F9F` | `#CDC3AD` | `mix(#9B9F9F, #CDC3AD, k)` (`k = noise2(w.xz * 2.0 + w.y)`) kèm giảm bậc độ sâu flake 3 tần số | Sắc xám lam `#9B9F9F` pha đá vôi kem `#CDC3AD` ăn khớp tự nhiên với kè đá sông và Cầu Đá Bắc `#CFC9BC`. |
| **8. Rêu phủ mặt đá** *(Upward Rock Moss)* | `#4B8033` | `#88B64C` | `moss = smoothstep(0.46, 0.62, look)` với `look = n.y * 0.7 + noise2(w.xz * 3.0) * 0.3` | Hòa nhập chân tảng đá vào thảm cỏ `#4B8033/#AAD152`, chỉ phủ đúng mặt trên đón sương nắng. |
| **9. Hoa dại, Bụi & Nấm** *(Micro-Ecology)* | `#7BB2F0` / `#D96236` | `#FAF8F0` / `#F4C430` | Hoa trắng `#FAF8F0` (nhụy `#F2C14E`), vàng `#F4C430`, lam `#7BB2F0`; nấm mũ cam đất `#D96236` thân kem `#F5EFE0` | Điểm xuyết nhịp điệu sắc màu tầm thấp tương ứng với sắc dù chợ phiên mà vẫn tinh tế, tự nhiên. |
| **10. Dãy núi xa mờ sương** *(Distant Ridges)* | `#587A76` *(lớp gần)* | `#89ADC2` → `#B8D0DF` *(lớp xa)* | `>= 3` tầng silhouette núi xa pha dần vào màu sương chân trời theo khoảng cách | Khép kín đường chân trời phía sau đồi nho (`r > 460m`), mở rộng cảm nhận thung lũng sâu hàng cây số. |
| **11. Hạt sao 4 cánh & Viền sóng** *(Magic & Wave)* | `#8CD147` *(lá bay)* | `#D9FF7A` *(sao 4 cánh)* | Sao 4 cánh linear `vec3(0.75, 1.0, 0.35)`, mép sóng `uWave` cộng sáng `vec3(0.50, 1.00, 0.20)` | Phát quầng sáng dịu nhẹ không cháy trắng, tôn vẻ lung linh quanh Đài phun nước và rặng cây ven sông. |

### 8.2. Ma trận thích ứng `uShade` (Bóng xanh lam) & `uSunTint` (Sắc nắng) theo 4 Khung Giờ
Công thức cốt lõi `sunlit(paint, light) = paint * mix(uShade, uSunTint, light)` được đồng bộ trực tiếp với bộ điều khiển thời gian `lighting.js` qua 4 buổi chuẩn:

| Khung giờ (`lightingPreset`) | Giờ chuẩn (`hour`) | Bóng tối pha lam `uShade` (Linear RGB / Sắc thái) | Nắng chiếu `uSunTint` (Linear RGB / Sắc thái) | Sắc thái Vòm trời FBM, Mây tích & Hòa quyện Phố Pastel |
| :--- | :---: | :--- | :--- | :--- |
| **`morning`** *(Sáng sớm)* | `08:30` (`8.5`) | `vec3(0.24, 0.36, 0.58)` *(Lam trời mai trong vắt)* | `vec3(1.12, 1.08, 0.95)` *(Nắng sớm trắng vàng dịu)* | Đỉnh trời xanh lam đậm `vec3(0.020, 0.225, 0.640)` chuyển xuống chân trời sáng `vec3(0.55, 0.78, 0.85)`; mây tích trắng tinh `vec3(0.96, 0.98, 1.00)` trôi chậm từ Đông sang Tây. |
| **`afternoon`** *(Chiều vàng — Mặc định)* | `16:24` (`16.4`) | `vec3(0.22, 0.33, 0.55)` *(Lam chàm dịu chuẩn Anime)* | `vec3(1.18, 1.06, 0.88)` *(Nắng chiều mật ong Địa Trung Hải)* | Nắng Tây-Tây-Nam chiếu xiên tôn trọn mặt tiền hồng/kem bờ Đông; mây tích trắng ngà ấm `vec3(0.98, 0.95, 0.89)` cân bằng hoàn hảo giữa chất tươi Anime và nắng vàng ảnh gốc. |
| **`sunset`** *(Hoàng hôn lên đèn)* | `19:18` (`19.3`) | `vec3(0.18, 0.21, 0.44)` *(Tím lam chiều tà, không đen)* | `vec3(1.22, 0.74, 0.46)` *(Cam san hô rực chân trời Tây)* | Bầu trời chuyển chàm – hồng cam ở chân trời; mây tích nhuộm cam đào `vec3(0.98, 0.72, 0.58)`; đèn đường, đèn Cầu Đá Bắc, cửa sổ và đèn xe bật sáng vàng ấm `#FFD27D`. |
| **`night`** *(Đêm phố cổ)* | `20:18` (`20.3`) | `vec3(0.07, 0.11, 0.24)` *(Chàm đêm sâu vẫn rõ khối lá/đá)* | `vec3(0.36, 0.46, 0.68)` *(Ánh trăng lam bạc dịu)* | Vòm trời đêm xanh thẫm điểm mây bạc mờ `vec3(0.20, 0.28, 0.44)`; hạt sao 4 cánh lấp lánh như đom đóm ven sông tương phản ấm áp với ánh đèn vàng của phố cổ và 3 cây cầu. |

---

## 9. Quy Hoạch Chiều Sâu 3 Lớp (Gần – Giữa – Xa) & Bản Đồ Vùng Cấm Mọc

### 9.1. Bố cục chiều sâu thị giác 3 lớp (3-Tier Spatial Depth)
1. **Lớp Gần (`Foreground` — Tầm mắt đi bộ & Tiền cảnh 6 Điểm Dừng, khoảng cách tới camera `< 55m`)**:
   - **Thảm cỏ khóm góc vàng & Hoa dại theo vạt**: Phủ dày dọc hai dải công viên bờ sông chữ S, bãi cỏ quanh Vườn rau Tây-Nam, vành đai xanh sau Khán đài bán nguyệt và lối dẫn lên chân đồi. Hoa dại trắng, vàng, lam không rải nhiễu đều đơn điệu mà gom thành các cụm tự nhiên (noise patches) xen giữa cỏ như ảnh tham chiếu `tree.png`.
   - **Cụm đá gọt phủ rêu & Nấm nhỏ**: Ghép theo nhóm tỷ lệ chính – phụ (1 tảng đá lớn `s = 1.1..1.5` kèm 1–2 tảng phụ `s = 0.45..0.75` và vài cây nấm nhỏ dưới chân bóng mát) đặt dọc bờ sông tự nhiên phía Bắc (`z < -110m`), khúc sông Tây-Nam (`z > 75m`), rìa Vườn rau và các mô đất ven đường dạo.
   - **Hạt giải tích tầm gần**: Các luồng hạt sao 4 cánh và lá bay nhẹ bố trí tại Đài phun nước `(0, 0, 0)`, dưới các cây vàng thu lớn ven sông và hai đầu Cầu Trung tâm.
2. **Lớp Giữa (`Midground` — Lòng chảo Thị trấn & Sườn đồi Vườn nho `r ∈ [0, 360m]`)**:
   - **Hòa phối Cây Xanh `#5E9E37` & `>= 12` Cây Vàng Thu `#C9A227`**:
     - Giữ các hàng cây xanh tán tròn 11 cụm và liễu rủ ôm mềm mại theo dòng sông chữ S để nâng đỡ khối kiến trúc pastel.
     - Đặt **`12–18` cây vàng thu điểm nhấn (`#C9A227`)** tại các tiêu điểm khung hình chiến lược (thấy rõ từ Điểm dừng `0` Flycam lẫn các Điểm dừng `1..5`): (a) 2 cây mở khung đầu Đông & Tây Cầu Trung tâm; (b) 2 cây gần đầu Cầu Nam & rìa Bắc Vườn rau ô vuông; (c) 3 cây vòng ngoài sau Khán đài bán nguyệt & cạnh Tòa Kem vòng cung; (d) 3 cây ven sông hướng lên Cầu Đá Bắc; (e) 3–6 cây điểm xuyết trên triền đồi thấp bờ Tây và Đông-Bắc.
   - **Chiến lược LOD hai vành đai**:
     - *Vành đai trong (`r <= 165m` — Vùng bóng đổ & Đi bộ)*: Cây anime chi tiết cao với thân phân cành vỏ vân dọc và tán 11 cụm pháp tuyến giả hướng tâm (`aClusterNormal`), bật nhận/đổ bóng hợp lý.
     - *Vành đai đồi nho (`165m < r <= 420m`)*: Rừng cây sườn đồi dùng biến thể cụm gộp instancing nhẹ (tắt `castShadow`, vẫn giữ nguyên shader `sunlit` + `cel` với pháp tuyến hướng tâm cụm) để đồng nhất 100% phong cách màu vẽ mà tiết kiệm hàng trăm nghìn tam giác.
3. **Lớp Xa (`Background` — Dãy núi chân trời & Bầu trời mây tích `r ∈ [420m, 760m]`)**:
   - Xây dựng tối thiểu **`3` lớp dãy núi xa (`distantMountainLayerCount >= 3`)** dạng vành khuyên/dải đỉnh núi uốn lượn bao quanh hướng Bắc, Đông và Tây (chừa khe cửa sông Tây-Nam hợp lý), mỗi lớp xa hơn cao hơn và nhạt dần theo sương khí quyển, nối liền mạch vào tầng mây tích FBM của vòm trời.

### 9.2. Bản đồ Vùng Cấm Mọc (`Urban & Hydrological Exclusion Masks` — Chuẩn `G5.3`)
Để thế giới thiên nhiên Anime tôn vinh chứ không lấn át quy hoạch đô thị Địa Trung Hải, mọi thuật toán sinh vị trí cỏ (`grass`), hoa dại (`wildflowers`), bụi/nấm và đá rêu (`boulders`) phải tuân thủ **6 vùng loại trừ cứng** (đồng bộ nhất quán giữa logic khởi tạo JS và mask đường/đất trong GLSL):

1. **Lòng sông chữ S & Kè đá (`River Channel Mask`)**: Cấm mọc tại mọi điểm có `distToRiverCenter < riverHalfWidth + bankMargin` (tuyệt đối `0` bụi cỏ hay tảng đá trồi giữa mặt nước sông).
2. **Quảng trường Tròn & Đài phun nước (`Concentric Plaza Mask`)**: Cấm mọc hoàn toàn bên trong bán kính `r < 26.2m` tính từ `(0, 0, 0)` (bảo đảm sạch tuyệt đối vùng kiểm định `r < 25.5m` của `G5.3`, giữ trọn họa tiết gạch đồng tâm & 12 nan hoa).
3. **Khán đài Bậc thang Bán nguyệt (`Amphitheater Steps Mask`)**: Cấm mọc trên mặt bậc đá cung `r ∈ [26.0m, 39.5m]`, góc `theta ∈ [-112°, +20°]` (chỉ cho phép cây/cỏ ở bồn cây phía sau tường chắn `r > 39.5m`).
4. **Mặt sàn & Dốc dẫn 3 Cây Cầu (`Bridge OBB Mask`)**: Cấm mọc trên toàn bộ hình hộp định hướng (OBB) mặt cầu và mố cầu của Cầu Nam, Cầu Trung tâm và Cầu Đá Bắc.
5. **Đường nhựa vành đai, Lối chợ dù & Vườn rau (`Roads & Garden Mask`)**: Cấm mọc trên mặt đường nhựa `RingRoad` (bề rộng `7.5m` + lề đệm), lối đi bộ giữa Khu chợ dù và bên trong 16 ô luống gỗ Vườn rau Tây-Nam.
6. **Chân công trình kiến trúc (`Building Footprints Mask`)**: Cấm mọc bên trong bán kính/hình bao `placedFootprints` của toàn bộ `~100` tòa nhà, Tháp Đồng Hồ và Nhà vòm bạc hà.

---

## 10. Kịch Bản Sóng Hiện Cảnh `uWave` Từ Tâm `(0, 0, 0)` & Tính Tất Định `?t=8`

### 10.1. Nhịp điệu lan truyền sóng `uWave` từ Đài phun nước trung tâm
Thay vì nạp cảnh tĩnh đơn thuần, hiệu ứng **`uWave`** (bán kính mặt sóng phẳng `d = length(w.xz)` tính từ gốc `(0, 0, 0)`) biến khoảnh khắc mở cảnh thành một màn trình diễn thị giác đặt **Đài phun nước Quảng trường Tròn** làm trái tim khởi nguồn của toàn bộ thung lũng:

| Pha thời gian | Bán kính sóng `uWave` | Không gian được đánh thức | Hiệu ứng thị giác đi kèm |
| :--- | :---: | :--- | :--- |
| **Pha 1 (`0.0s → 0.7s`)** | `0 m → 45 m` | Đài phun nước `(0,0,0)` → sân gạch Quảng trường Tròn → Khán đài bán nguyệt → Tháp Đồng Hồ & Khu chợ dù. | Vành sáng xanh lục non (`vec3(0.5, 1.0, 0.2)`) quét tròn qua mặt sân; tia nước và hạt sao 4 cánh quanh đài phun bừng sáng. |
| **Pha 2 (`0.7s → 2.0s`)** | `45 m → 165 m` | Toàn bộ khu phố cổ Pastel hai bờ sông, 3 cây cầu, Vườn rau Tây-Nam, cỏ khóm góc vàng, hoa dại và các cây vàng thu ven sông. | Bầu trời mây tích sáng dần lên (`smoothstep` theo `uWave`); thảm cỏ, rặng liễu và 12+ cây vàng thu bung nở ôm lấy dòng sông chữ S. |
| **Pha 3 (`2.0s → 4.2s`)** | `165 m → 460 m` | Các triền đồi bậc thang vườn nho, rừng cây sườn đồi và những tảng đá phủ rêu ngoại vi. | Vành sáng sóng leo lượn theo đường đồng mức sườn đồi xanh bao quanh lòng chảo thị trấn. |
| **Pha 4 (`4.2s → 5.5s`)** | `460 m → 950 m+` | `>= 3` lớp dãy núi xa mờ sương và toàn bộ đường chân trời `360°`, sau đó khóa ở trạng thái mở hoàn toàn (`uWave >= 1200 m`). | Viền phát sáng mép sóng tắt êm khi vượt qua rìa núi xa, để lại 100% thế giới hoàn chỉnh, không cắt xén bất kỳ chi tiết nào. |

### 10.2. Điều khiển tương tác & Chế độ đóng băng thời gian `?t=8`
- **Tương tác phát lại sóng (`Replayable World Wave`)**: Cung cấp nút bấm trực quan trên HUD (kèm phím tắt nhanh và hàm toàn cục `window.__TRIGGER_WAVE__()`) cho phép người dùng kích hoạt lại làn sóng `uWave` lan từ `(0, 0, 0)` bất cứ lúc nào ở bất kỳ góc nhìn hay khung giờ nắng nào, và đảm bảo kết thúc luôn trở về trạng thái mở trọn 100% cảnh (`G5.5`).
- **Đóng băng thời gian tất định `?t=8` (`Deterministic Snapshot Mode`)**: Khi URL có tham số `?t=8` (hoặc `?t=<seconds>` bất kỳ), toàn bộ đồng hồ mô phỏng (`uTime`, gió cỏ, mây tích trôi, hạt giải tích, sóng nước sông, tia đài phun, xe chạy, người đi bộ và bán kính `uWave`) được khóa cứng tại đúng thời điểm `t = 8.0s` (lúc `uWave` đã hoàn tất mở 100% cảnh). Hai ảnh chụp cách nhau `400ms` ở `?t=8` phải trùng khớp tuyệt đối (`meanAbsRGBDiff < 0.5`, đáp ứng `G5.4`), tạo chuẩn đo lường lặp lại 100% cho `Research`.

---

## 11. Tiêu Chí Nghiệm Thu Chiến Lược Bổ Sung Cho Epic `#2`

1. **Hòa quyện mỹ thuật không đứt gãy**: Đặt ở góc nhìn Flycam (Điểm dừng `0`) và góc đi bộ tầm mắt (Điểm dừng `1..5`), chất liệu thiên nhiên vẽ tay Anime (trời mây tích, cỏ góc vàng, cây 11 cụm + điểm nhấn thu vàng `#C9A227`, đá rêu, hoa dại, núi xa, hạt sao) tôn bật vẻ duyên dáng của thị trấn Địa Trung Hải Pastel mà không gây chói cháy trắng hay lệch tông bóng đổ qua cả 4 khung giờ.
2. **Không xâm lấn không gian đô thị (`G5.3`)**: `0` bụi cỏ, bông hoa hay tảng đá mọc sai vị trí dưới lòng sông, trên sân gạch đồng tâm Quảng trường Tròn (`r < 25.5m`), trên bậc thang bán nguyệt, mặt sàn 3 cây cầu hay xuyên tường nhà phố.
3. **Đạt chuẩn định lượng & Hiệu năng thực nghiệm (`G5.1`–`G5.6` + `G1`–`G4`)**: `0` lỗi GLSL/console, đạt đủ định mức hệ sinh thái trong `window.__SCENE_STATS__.animeUpgrade`, hỗ trợ đầy đủ `?t=8` tất định và `window.__TRIGGER_WAVE__()`, giữ vững `drawCalls <= 180` (hướng tới mục tiêu `<= 65`–`120`), `triangles <= 350,000`, `>= 30 FPS` (mục tiêu `60 FPS`) và bảo toàn `16/16` địa danh cùng trải nghiệm đi bộ qua cầu mượt mà.
