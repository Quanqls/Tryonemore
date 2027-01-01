# TryOneMore: học tiếng Anh mỗi ngày

App học tiếng Anh cho người Việt, bắt đầu từ A1. Không cần đăng nhập: tiến độ lưu trong `localStorage`
(có tải bản sao lưu và khôi phục từ file). Đăng nhập Google thì tiến độ đồng bộ giữa các máy. Kiến trúc tham khảo từ project NihonGo.

## Chạy

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # chấm câu, lịch ôn, chuỗi ngày, sao lưu, đồng bộ
npm run coverage # so từ đã dạy với danh sách A1 của CEFR-J (-- a2: cấp A2, thêm --list: in từ còn thiếu)
npm run check    # kiểm tra nội dung bài học
npm run build    # check + kiểm kiểu + bản production trong dist/
npm run lint
```

## Đăng nhập và đồng bộ

Chưa cấu hình thì app vẫn chạy bình thường, chỉ không có nút Đăng nhập. Để bật:

1. Tạo project mới ở [Firebase Console](https://console.firebase.google.com). Đừng dùng chung với NihonGo: cả hai
   đều lưu ở `users/{uid}` nên sẽ ghi đè lên nhau.
2. **Authentication → Sign-in method**: bật Google.
3. **Firestore Database**: tạo database, rồi dán nội dung `firestore.rules` vào tab Rules và bấm Publish.
4. **Project settings → Your apps**: thêm Web app, chép `.env.example` thành `.env.local` và điền 4 giá trị.
   Chạy lại `npm run dev`.
5. Khi deploy: khai báo 4 biến đó ở Cloudflare, mục **Build variables** (Vite cần lúc build, không phải lúc chạy),
   và thêm tên miền của app vào **Authentication → Settings → Authorized domains**.

Mỗi tài khoản là một document `users/{uid}`, tiến độ lưu thành một chuỗi JSON. Cách gộp khi học trên nhiều máy:
xem đầu file `src/services/sync.ts`.

## Có gì

- **Bài học**: 61 bài A1 (892 từ), 20 bài A2 (300 từ) và 6 bài mỗi cấp cho B1, B2, C1, C2 và kho từ vựng bổ sung cho A1–C2 (B1–C2 mỗi cấp hơn 600 từ; phần lớn từ kho lấy từ bộ Oxford 5000 – venglish.org), chọn cấp ở trang Giáo trình. Mỗi bài 6 bước: Học từ → Ngữ pháp → Luyện tập → Viết câu → Bài đọc → Nghe chép.
- **Giao tiếp**: 13 tình huống thật (gọi đồ, hỏi đường, khám bệnh, phỏng vấn…), mỗi tình huống 4 chặng: nói theo mẫu → đóng vai nhìn chữ → đóng vai tự nhớ → nói như thật (chỉ nghe). Có Phản xạ nhanh và đóng vai 40 hội thoại trong bài học.
  Chấm bằng nhận giọng nói của trình duyệt (Chrome, Edge, Safari), không tốn phí; trình duyệt không có thì thu âm rồi tự so. Cách chấm: đầu file `src/services/talk.ts`.
- **Nghe chép chính tả**: 12 bài nghe (2 bài mỗi cấp A1–C2), nghe từng câu rồi chép lại, chấm từng từ và trả lời câu hỏi nghe hiểu (`src/data/dictation.json`, `src/features/DictationPage.tsx`).
- **Dịch câu mỗi ngày**: 79 ngày (đánh số 022–100), mỗi ngày một chủ đề ngữ pháp với ~26 câu dịch Việt → Anh kèm hình minh họa SVG, từ vựng cần biết, bài nghe và phần ngữ pháp (`src/data/dich/`, `src/features/DichPage.tsx`). Đánh dấu câu đã dịch xong để nhận XP.
- **Cài như app (PWA)**: mở được khi mất mạng, tự cập nhật bản mới (`scripts/sw.js`, `src/services/update.ts`). Service worker chỉ có ở bản build, thử bằng `npm run build && npm run preview`.
- **Ôn tập ngắt quãng**: trả lời đúng thì hẹn lại sau 1, 3, 7, 14, 30, 60 ngày; sai thì ôn lại trong ngày.
- **Tự luyện**: chọn nhóm từ (đã học, hay sai, gắn sao, chưa học) rồi luyện kiểu lật thẻ, trắc nghiệm, nghe, gõ từ, ghép cặp hoặc trộn lẫn.
- **XP, cấp và huy hiệu**: tính từ tiến độ đã lưu (`src/services/stats.ts`), không lưu riêng. Lật thẻ là tự chấm nên không có XP và không đổi lịch ôn.
- **Hình minh hoạ**: 536/1.192 từ có hình, từ chưa có thì hiện ô màu ghi chữ. Cách thêm hình: `docs/CONTENT.md`.
- **Tra từ**: tìm bằng tiếng Anh hoặc tiếng Việt không dấu, gắn sao.
- Phát âm bằng giọng đọc của trình duyệt (Web Speech API), ưu tiên giọng Mỹ.

## Nguồn dữ liệu

- **Cấp độ từ**: The CEFR-J Wordlist Version 1.5. Compiled by Yukio Tono, Tokyo University of Foreign Studies.
  Lấy từ http://www.cefr-j.org/download.html qua [olp-en-cefrj](https://github.com/openlanguageprofiles/olp-en-cefrj).
  Dùng miễn phí kể cả thương mại, bắt buộc ghi nguồn (đang ghi ở chân trang, đừng xoá).
- **Phiên âm**: [CMUdict](https://github.com/cmusphinx/cmudict), giấy phép ở `docs/licenses/cmudict.txt`, đổi sang IPA bằng `scripts/ipa.mjs`.
- **Hình minh hoạ từ**: ảnh AI của project NihonGo, đã chọn tay cho khớp nghĩa tiếng Anh.
- **Bề mặt hành tinh**: [Solar System Scope](https://www.solarsystemscope.com/textures/), CC BY 4.0, đã thu nhỏ; Trái Đất ghép thêm lớp mây. Bắt buộc ghi nguồn (đang ghi ở chân trang, đừng xoá).
- Nghĩa tiếng Việt, ví dụ, mẹo, ngữ pháp, bài đọc và câu hỏi: tự soạn.

## Cấu trúc

```
src/data/courses/      a1/, a2/: nội dung, mỗi bài một file JSON (quy cách: docs/CONTENT.md)
src/data/talk.json     tình huống giao tiếp và câu hỏi phản xạ
src/data/banks/        Kho từ vựng A1–C2: a1.json…c2.json (có phiên âm, nghĩa, từ loại; bổ sung từ bộ Oxford 5000 – venglish.org)
src/data/dich/         Dịch câu mỗi ngày: index.json (79 ngày) + mỗi ngày một tệp JSON (câu dịch, SVG, từ vựng, nghe, ngữ pháp)
src/services/          logic thuần: talk (chấm câu nói), textCheck (chấm câu), srs, progress, quiz, speech, stats (XP, cấp, huy hiệu),
                       images, sync (gộp tiến độ), firebase
src/hooks/             useProgress (tiến độ), useCloud (đăng nhập, đồng bộ), useHashRoute (chuyển trang bằng #/...)
src/components/        phần dùng chung: QuizSession, FlashSession, MatchSession, SentenceDrill, Biscuit (linh vật)...
src/features/          các trang
public/words/          hình minh hoạ từ, tên file là id của từ
scripts/               check-content.mjs, coverage.mjs, build-sw.mjs + sw.js (chạy khi mất mạng), ipa.mjs (tra phiên âm)
tests/                 test cho services
```
