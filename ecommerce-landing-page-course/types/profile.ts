export type User = {
  id: string
  email: string
  name: string
  image?: string | null
  phone?: string | null
  emailVerified?: boolean
  role?: string
  birthday?: string | null
  gender?: string | null
  createdAt?: string
  updatedAt?: string
}

export type ProfileAddress = {
  id: number
  userId: string
  fullName: string
  phone: string
  addressLine1: string
  addressLine2?: string | null
  city: string
  district: string
  ward: string
  postalCode?: string | null
  isDefault: boolean
  createdAt: string
  updatedAt: string
}

export type ProfileResponse = {
  user: User
  addresses: ProfileAddress[]
}

export type UpdateProfileDto = {
  name?: string
  phone?: string
  image?: string
  birthday?: string
  gender?: string
}

export type CreateAddressDto = {
  fullName: string
  phone: string
  addressLine1: string
  addressLine2?: string
  city: string
  district: string
  ward: string
  postalCode?: string
  isDefault?: boolean
}

export type UpdateAddressDto = Partial<CreateAddressDto>

export type Order = {
  id: number
  orderNumber?: string
  totalAmount?: number | string
  status?: string
  paymentStatus?: string
  createdAt?: string
  orderItems?: OrderItem[]
  items?: OrderItem[]
}

export type OrderItem = {
  id: number
  productId: number
  productName?: string
  quantity: number
}

export type OrderHistoryPage = {
  items: Order[]
  page: number
  pageSize: number
  totalItems: number
  totalPages: number
}

export type AuthMeResponse = {
  success: boolean
  authenticated: boolean
  user?: User | null
}
