const photo = (id, width = 1600) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=80`

export const homestays = [
  {
    id: 1,
    name: 'Đà Lạt Pine Hill',
    city: 'Đà Lạt',
    district: 'TP Đà Lạt',
    address: '12 Trần Phú',
    summary: 'Nhà gỗ trên đồi thông, sáng sớm có sương và rất ít tiếng xe.',
    description:
      'Một căn nhà thấp, sàn gỗ và cửa sổ lớn nhìn ra hàng thông. Buổi sáng lạnh vừa đủ để ngồi trong phòng với tách trà.',
    image: photo('photo-1449158743715-0a90ebb6d2d8'),
  },
  {
    id: 2,
    name: 'Hội An Riverside',
    city: 'Hội An',
    district: 'Minh An',
    address: '45 Bạch Đằng',
    summary: 'Nhà ven sông Hoài, đèn lồng tắt sớm và phố vẫn gần trong gang tấc.',
    description:
      'Mặt nước ở ngay trước hiên. Bên trong là tường vôi ấm, đồ gỗ sẫm và một khoảng sân nhỏ để phơi nắng.',
    image: photo('photo-1559592413-7cec4d0cae2b'),
  },
  {
    id: 3,
    name: 'Phú Quốc Sunset',
    city: 'Phú Quốc',
    district: 'Dương Đông',
    address: '88 Trần Hưng Đạo',
    summary: 'Nhà sát biển Dương Đông, chiều xuống là sân thượng nhìn hoàng hôn.',
    description:
      'Gió mặn đi xuyên phòng. Ít đồ đạc, nhiều vải lanh sáng màu, và lối ra biển chỉ một quãng đi bộ.',
    image: photo('photo-1499793983690-e29da59ef1c2'),
  },
  {
    id: 4,
    name: 'Hà Nội Old Quarter',
    city: 'Hà Nội',
    district: 'Hoàn Kiếm',
    address: '10 Hàng Bạc',
    summary: 'Căn gác trong phố cổ, yên hơn mặt phố một tầng cầu thang.',
    description:
      'Tường gạch để trần, cửa gỗ cao và một bàn nhỏ cạnh cửa sổ. Phù hợp khách muốn ở giữa phố mà vẫn đóng cửa lại được.',
    image: photo('photo-1528127269322-539801943592'),
  },
]

export const rooms = [
  {
    id: 1,
    homestayId: 1,
    name: 'P101',
    type: 'Standard',
    price: 450000,
    capacity: 2,
    status: 'available',
    amenities: ['Wi-Fi', 'Điều hòa', 'Nóng lạnh'],
    summary: 'Phòng tiêu chuẩn hai người, cửa sổ nhìn hàng thông.',
    description:
      'Giường đôi, chăn len mỏng và bàn gỗ cạnh cửa sổ. Buổi sáng sương dừng trên kính, trong phòng vẫn ấm. Phù hợp cặp đôi hoặc hai người bạn muốn một đêm yên ở Đà Lạt.',
    images: [
      photo('photo-1631049307264-da0ec9d70304'),
      photo('photo-1616594039964-ae9021a400a0'),
      photo('photo-1505693416388-ac5ce068fe85'),
    ],
  },
  {
    id: 2,
    homestayId: 1,
    name: 'P102',
    type: 'Deluxe',
    price: 700000,
    capacity: 3,
    status: 'available',
    amenities: ['Wi-Fi', 'Điều hòa', 'Nóng lạnh', 'Tivi'],
    summary: 'Phòng rộng hơn, ghế đọc và góc trà nhìn đồi.',
    description:
      'Thêm một giường phụ và góc ngồi bọc vải be. Ánh chiều chiếu xiên qua rèm lanh. Hợp nhóm ba người hoặc gia đình nhỏ muốn ở lại lâu hơn một đêm.',
    images: [
      photo('photo-1611892440504-42a792e24d32'),
      photo('photo-1590490360182-c33d57733427'),
      photo('photo-1566665797739-1674de7a421a'),
    ],
  },
  {
    id: 3,
    homestayId: 1,
    name: 'P103',
    type: 'Suite',
    price: 1200000,
    capacity: 4,
    status: 'available',
    amenities: ['Wi-Fi', 'Điều hòa', 'Bếp', 'Hồ bơi'],
    summary: 'Suite tầng trên, bếp nhỏ và lối ra hồ bơi.',
    description:
      'Phòng khách và giường tách nhẹ bằng kệ gỗ. Bếp đủ để pha cà phê và một bữa sáng đơn giản. Hồ bơi nằm phía sau nhà, khuất khỏi đường.',
    images: [
      photo('photo-1582719478250-c89cae4dc85b'),
      photo('photo-1578683010236-d716f9a3f461'),
      photo('photo-1596394516093-501ba68a0ba6'),
    ],
  },
  {
    id: 4,
    homestayId: 2,
    name: 'H201',
    type: 'Standard',
    price: 500000,
    capacity: 2,
    status: 'available',
    amenities: ['Wi-Fi', 'Điều hòa', 'Nóng lạnh'],
    summary: 'Phòng hai người mở ra hiên sông.',
    description:
      'Cửa lá sách, tường vôi vàng nhạt và giường gỗ thấp. Tối đến nghe thuyền trên sông rõ hơn tiếng phố. Vừa đủ cho hai người.',
    images: [
      photo('photo-1590490360182-c33d57733427'),
      photo('photo-1631049307264-da0ec9d70304'),
      photo('photo-1618221195710-dd6b41faaea6'),
    ],
  },
  {
    id: 5,
    homestayId: 2,
    name: 'H202',
    type: 'Deluxe',
    price: 800000,
    capacity: 4,
    status: 'available',
    amenities: ['Wi-Fi', 'Điều hòa', 'Tivi'],
    summary: 'Phòng gia đình bốn người, trần cao và sàn mát.',
    description:
      'Hai giường, tủ áo gỗ và một khoảng trống giữa phòng để đặt vali. Cửa sổ phía sau nhìn mái ngói, yên hơn mặt sông.',
    images: [
      photo('photo-1566665797739-1674de7a421a'),
      photo('photo-1611892440504-42a792e24d32'),
      photo('photo-1505693416388-ac5ce068fe85'),
    ],
  },
  {
    id: 6,
    homestayId: 3,
    name: 'PQ301',
    type: 'Deluxe',
    price: 900000,
    capacity: 3,
    status: 'available',
    amenities: ['Wi-Fi', 'Điều hòa', 'Hồ bơi', 'Bãi đỗ xe'],
    summary: 'Phòng hướng biển, rèm sáng và gió xuyên suốt.',
    description:
      'Giường lớn, ghế mây và cửa kính kéo ra ban công hẹp. Hồ bơi nằm giữa sân, bãi đỗ xe khuất phía sau nhà.',
    images: [
      photo('photo-1578683010236-d716f9a3f461'),
      photo('photo-1582719478250-c89cae4dc85b'),
      photo('photo-1616594039964-ae9021a400a0'),
    ],
  },
  {
    id: 7,
    homestayId: 3,
    name: 'PQ302',
    type: 'Suite',
    price: 1500000,
    capacity: 5,
    status: 'available',
    amenities: ['Wi-Fi', 'Điều hòa', 'Hồ bơi', 'Bãi đỗ xe'],
    summary: 'Suite rộng nhất, đủ cho cả nhóm năm người.',
    description:
      'Phòng ngủ chính tách khỏi không gian nghỉ chung. Vải sáng, gỗ nhạt và lối đi thẳng ra hồ. Dành cho nhóm bạn hoặc gia đình muốn ở cạnh nhau.',
    images: [
      photo('photo-1596394516093-501ba68a0ba6'),
      photo('photo-1578683010236-d716f9a3f461'),
      photo('photo-1611892440504-42a792e24d32'),
    ],
  },
  {
    id: 8,
    homestayId: 4,
    name: 'HN401',
    type: 'Standard',
    price: 600000,
    capacity: 2,
    status: 'available',
    amenities: ['Wi-Fi', 'Điều hòa', 'Nóng lạnh'],
    summary: 'Gác gỗ hai người trong phố cổ, cửa sổ ra ngõ.',
    description:
      'Trần thấp vừa phải, đèn giấy và bàn nhỏ. Đóng cửa là phố cũ lại phía sau. Hợp khách một hoặc hai người ở ngắn ngày.',
    images: [
      photo('photo-1505693416388-ac5ce068fe85'),
      photo('photo-1616594039964-ae9021a400a0'),
      photo('photo-1618221195710-dd6b41faaea6'),
    ],
  },
]

export const roomTypes = ['Standard', 'Deluxe', 'Suite']

export function getHomestay(id) {
  return homestays.find((item) => item.id === Number(id))
}

export function getRoom(id) {
  const room = rooms.find((item) => item.id === Number(id))
  if (!room) return null
  return { ...room, homestay: getHomestay(room.homestayId) }
}

export function lowestPrice(homestayId) {
  const prices = rooms
    .filter((room) => room.homestayId === homestayId)
    .map((room) => room.price)
  return Math.min(...prices)
}
