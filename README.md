# TryOneMore: học tiếng Anh mỗi ngày

App học tiếng Anh cho người Việt, bắt đầu từ A1. Không cần đăng nhập, tiến độ lưu trong `localStorage`
(có tải bản sao lưu và khôi phục từ file). Kiến trúc tham khảo từ project NihonGo.

## Chạy

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # chấm câu, lịch ôn, chuỗi ngày, sao lưu
npm run coverage # so từ đã dạy với danh sách A1 của CEFR-J (-- --list: in từ còn thiếu)
npm run check    # kiểm tra nội dung bài học
npm run build    # check + kiểm kiểu + bản production trong dist/
npm run lint
```

## Có gì

- **Bài học**: 61 bài A1 (892 từ), mỗi bài 6 bước: Từ vựng → Ngữ pháp → Luyện tập → Viết câu → Bài đọc → Nghe chép.
- **Ôn tập ngắt quãng**: trả lời đúng thì hẹn lại sau 1, 3, 7, 14, 30, 60 ngày; sai thì ôn lại trong ngày.
- **Từ vựng**: tìm bằng tiếng Anh hoặc tiếng Việt không dấu, gắn sao.
- Phát âm bằng giọng đọc của trình duyệt (Web Speech API), ưu tiên giọng Mỹ.

## Nguồn dữ liệu

- **Cấp độ từ**: The CEFR-J Wordlist Version 1.5. Compiled by Yukio Tono, Tokyo University of Foreign Studies.
  Lấy từ http://www.cefr-j.org/download.html qua [olp-en-cefrj](https://github.com/openlanguageprofiles/olp-en-cefrj).
  Dùng miễn phí kể cả thương mại, bắt buộc ghi nguồn (đang ghi ở chân trang, đừng xoá).
- **Phiên âm**: [CMUdict](https://github.com/cmusphinx/cmudict), giấy phép ở `docs/licenses/cmudict.txt`, đổi sang IPA bằng `scripts/ipa.mjs`.
- Nghĩa tiếng Việt, ví dụ, mẹo, ngữ pháp, bài đọc và câu hỏi: tự soạn.

## Cấu trúc

```
src/data/courses/a1/   nội dung, mỗi bài một file JSON (quy cách: docs/CONTENT.md)
src/services/          logic thuần: textCheck (chấm câu), srs, progress, quiz, speech
src/hooks/             useProgress (tiến độ), useHashRoute (chuyển trang bằng #/...)
src/components/        phần dùng chung: QuizSession, SentenceDrill, WordRow...
src/features/          các trang
scripts/               check-content.mjs, coverage.mjs, ipa.mjs (tra phiên âm)
tests/                 test cho services
```
