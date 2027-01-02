import React from 'react'

/** Nguồn dữ liệu: giấy phép yêu cầu ghi, đừng xoá */
export const Credits: React.FC = () => (
  <footer className="footer">
    <p>TryOneMore, học tiếng Anh mỗi ngày.</p>
    <p>
      Cấp độ từ vựng: <a href="http://www.cefr-j.org/download.html">CEFR-J Wordlist 1.5</a> (Yukio Tono, TUFS). Phiên âm:{' '}
      <a href="https://github.com/cmusphinx/cmudict">CMUdict</a> (Carnegie Mellon University). Hình minh hoạ do AI vẽ. Bề mặt hành tinh: <a href="https://www.solarsystemscope.com/textures/">Solar System Scope</a> (<a href="https://creativecommons.org/licenses/by/4.0/deed.vi">CC BY 4.0</a>, đã chỉnh).
    </p>
  </footer>
)
