import { getHomestay, getRoom, homestays as staticHomestays, rooms as staticRooms } from '../data/listings.js'

const fallbackHomestayImage = (id) => {
  const idx = Math.abs(Number(id || 1) - 1) % staticHomestays.length
  return staticHomestays[idx].image
}

const fallbackRoomImages = (id) => {
  const idx = Math.abs(Number(id || 1) - 1) % staticRooms.length
  return staticRooms[idx].images
}

export function mapHomestayFromApi(item) {
  const id = Number(item.homestay_id ?? item.id)
  const fallback = getHomestay(id)
  return {
    id,
    ownerId: item.owner_id,
    ownerName: item.owner_name,
    name: item.name,
    city: item.city,
    district: item.district || '',
    address: item.address,
    description: item.description || fallback?.description || '',
    summary: fallback?.summary || item.description || `${item.address}, ${item.city}`,
    image: item.image_url || item.image || fallback?.image || fallbackHomestayImage(id),
    imageUrl: item.image_url || '',
    status: item.status || 'active',
    roomCount: Number(item.room_count ?? 0),
    lowestPrice: item.lowest_price !== null && item.lowest_price !== undefined ? Number(item.lowest_price) : null,
    avgRating: item.avg_rating !== null && item.avg_rating !== undefined ? Number(item.avg_rating) : null,
    reviewCount: Number(item.review_count ?? 0),
  }
}

export function mapRoomFromApi(item) {
  const id = Number(item.room_id ?? item.id)
  const homestayId = Number(item.homestay_id ?? item.homestayId)
  const fallbackRoom = getRoom(id)
  const fallbackStay = getHomestay(homestayId)

  return {
    id,
    homestayId,
    roomTypeId: item.room_type_id,
    name: item.room_name ?? item.name,
    type: item.room_type ?? item.type ?? 'Standard',
    price: Number(item.price),
    capacity: Number(item.capacity),
    status: item.status || 'available',
    amenities: Array.isArray(item.amenities) && item.amenities.length > 0
      ? item.amenities
      : fallbackRoom?.amenities || [],
    summary:
      fallbackRoom?.summary ||
      `${item.room_type || 'Phòng'} tối đa ${item.capacity} khách tại ${item.homestay_name || ''}`.trim(),
    description:
      fallbackRoom?.description ||
      item.room_type_description ||
      `Phòng ${item.room_name} thuộc ${item.homestay_name}, sức chứa ${item.capacity} khách.`,
    imageUrl: item.image_url || '',
    images: item.image_url
      ? [item.image_url, ...(fallbackRoom?.images || fallbackRoomImages(id))]
      : fallbackRoom?.images || fallbackRoomImages(id),
    homestay: {
      id: homestayId,
      name: item.homestay_name || fallbackStay?.name || '',
      city: item.city || fallbackStay?.city || '',
      district: item.district || fallbackStay?.district || '',
      address: item.address || fallbackStay?.address || '',
      description: item.homestay_description || fallbackStay?.description || '',
    },
  }
}
