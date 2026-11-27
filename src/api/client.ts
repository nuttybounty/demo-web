const BASE = '/api'

export interface Product {
  id: number
  name: string
  description: string
  price: string
  blockChain: string
  tokenSymbol: string
  imageUrl: string
}

export interface Order {
  id: number
  orderNo: string
  productId: number
  amount: string
  blockChain: string
  tokenSymbol: string
  payOrderId: string
  accessSign: string
  receiptAddress: string
  payUrl: string
  payTxId: string
  status: string
  productName?: string
  createdAt: string
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(BASE + path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  const json = await res.json()
  if (json.error) throw new Error(json.error)
  return json.data
}

export interface ChainCoin {
  block_chain: string
  token_symbol: string
  chain_label: string
  coin_label: string
  contract_address: string
  decimals: number
}

export async function fetchProducts(): Promise<Product[]> {
  return request('/products')
}

export async function fetchChains(): Promise<ChainCoin[]> {
  return request('/chains')
}

/** HashNut 为商户配置的支付页（v4.1）。checkoutPage 是下单时传的代码 */
export interface CheckoutPage {
  checkoutPage: string
  name: string
  isDefault: boolean
}

/** 该链商户可用的支付页；未配置时为空数组 */
export async function fetchCheckoutPages(blockChain: string): Promise<CheckoutPage[]> {
  const pages = await request<CheckoutPage[] | null>(`/checkout-pages?blockChain=${encodeURIComponent(blockChain)}`)
  return pages ?? []
}

/**
 * 创建订单。checkoutPage 可选：不传则使用商户默认支付页（再无则为 HashNut 内置数字货币页）。
 * 返回的 payUrl 指向 HashNut 支付页，直接跳转即可。
 */
export async function createOrder(
  productId: number,
  blockChain: string,
  tokenSymbol: string,
  checkoutPage?: string,
): Promise<Order> {
  return request('/orders', {
    method: 'POST',
    body: JSON.stringify({ productId, blockChain, tokenSymbol, ...(checkoutPage ? { checkoutPage } : {}) }),
  })
}

export async function fetchOrder(orderNo: string): Promise<Order> {
  return request(`/orders/${orderNo}`)
}

export async function confirmPaid(orderNo: string, payTxId: string): Promise<void> {
  return request(`/orders/${orderNo}/confirm`, {
    method: 'POST',
    body: JSON.stringify({ payTxId }),
  })
}
