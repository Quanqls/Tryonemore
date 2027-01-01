import benThanh from '@/assets/vietnam/ben-thanh.webp'
import haLong from '@/assets/vietnam/ha-long.webp'
import hoiAn from '@/assets/vietnam/hoi-an.webp'
import hue from '@/assets/vietnam/hue.webp'
import muCangChai from '@/assets/vietnam/mu-cang-chai.webp'
import trangAn from '@/assets/vietnam/trang-an.webp'

const file = (name: string) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(name.replaceAll(' ', '_'))}`

/**
 * Ảnh danh lam thắng cảnh sau sáu thẻ ở trang giới thiệu, từ Bắc vào Nam.
 * Tất cả lấy từ Wikimedia Commons, giấy phép CC BY-SA 4.0: phải ghi tên tác giả, nói rõ đã cắt và nén,
 * và bản đã cắt vẫn giữ giấy phép đó. Dòng ghi công nằm ngay dưới sáu thẻ, đừng xoá.
 */
export const PLACES = [
  { src: haLong, name: 'Vịnh Hạ Long', by: 'Taewangkorea', page: file('Ha Long Bay in 2019.jpg') },
  { src: muCangChai, name: 'Mù Cang Chải', by: 'Mebayluon Paragliding', page: file('Rice terraces of Lim Mong valley seen from a paraglider, Mu Cang Chai.jpg') },
  { src: trangAn, name: 'Tràng An', by: 'GieohatchoHaiLy', page: file('Trang An, Ninh Binh.jpg') },
  { src: hue, name: 'Ngọ Môn, Huế', by: 'Bùi Thụy Đào Nguyên', page: file('Ngọ môn, Huế.jpg') },
  { src: hoiAn, name: 'Phố cổ Hội An', by: 'Steffen Schmitz', page: file('Hội An, Ancient Town, 2020-01 CN-11.jpg') },
  { src: benThanh, name: 'Chợ Bến Thành', by: 'Ngô Trung', page: file('Ben Thanh market at night.JPG') },
]
