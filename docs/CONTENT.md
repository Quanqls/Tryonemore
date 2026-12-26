# Quy cách nội dung bài học

Thêm bài: tạo file mới trong thư mục của cấp, ví dụ `src/data/courses/a2/A2-21.json` (chép từ bài trước rồi sửa), chạy `npm run check`. App tự nhận file mới,
thứ tự bài theo tên file. Kiểu dữ liệu đầy đủ: `Lesson` trong `src/types/index.ts`.

- **id bài** trùng tên file và không trùng giữa các cấp. **id từ** (`a1-...`, `a2-...`) không đổi sau khi phát hành, vì tiến độ người học lưu theo id này.
- **Từ vựng**: 10–16 từ mỗi bài, chọn từ `npm run coverage -- a2 --list`. `en` và `vi` không trùng từ nào khác ở mọi cấp, nếu không câu trắc nghiệm sẽ có hai đáp án đúng.
  Nghĩa gần giống nhau cũng tránh (start / begin). Không tránh được thì chú thích trong ngoặc, ví dụ `thông minh (đồng nghĩa: clever)`.
- **ipa**: giọng Mỹ, không kèm dấu `/ /`. Tra bằng `node scripts/ipa.mjs <từ>`, xem lại các từ có nhiều cách đọc.
- **tip**: lỗi người Việt hay mắc (âm cuối, mạo từ, từ dễ nhầm). Không có gì đáng nói thì bỏ.
- **grammar**: 1–2 điểm mỗi bài, ví dụ dùng từ đã học.
- **writing.accept**: các cách viết khác cũng đúng. Không cần ghi dạng rút gọn (I'm / I am), hoa thường hay dấu câu, máy tự bỏ qua.
- **reading.lines**: khoảng 5 dòng ngắn. Các dòng này cũng là đề của bước Nghe chép, nên viết số bằng chữ (ten, không phải 10).
- **questions.answer**: vị trí đáp án đúng, đếm từ 0.
- **Hình cho từ** (không bắt buộc): đặt file vào `public/words/<id từ>.webp` (tỉ lệ 4:3) rồi thêm id vào `src/data/word-images.json`.
  `clear`: nhìn hình là đoán ra đúng một từ, được dùng cho câu "Chọn hình đúng". `other`: chỉ để minh hoạ. Từ không có hình thì app tự hiện ô màu ghi chữ.
