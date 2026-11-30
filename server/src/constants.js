export const CATEGORIES = ['breakfast', 'lunch', 'dinner', 'drinks', 'snacks', 'desserts']

export const ORDER_STATUSES = ['pending', 'preparing', 'out_for_delivery', 'delivered', 'cancelled']

// which status an order is allowed to move to next
export const STATUS_TRANSITIONS = {
  pending: ['preparing', 'cancelled'],
  preparing: ['out_for_delivery', 'cancelled'],
  out_for_delivery: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
}

export const INQUIRY_TYPES = ['contact', 'catering', 'chef']
export const INQUIRY_STATUSES = ['new', 'read']

export const MAX_ITEM_QUANTITY = 20
