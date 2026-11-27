import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { fetchProducts, fetchChains, fetchCheckoutPages, createOrder, type Product, type ChainCoin, type CheckoutPage } from '../api/client'

type Cart = Record<number, number>

// blockChain → logo 映射（label 从后端获取）
const CHAIN_LOGO: Record<string, string> = {
  'ETH': '/images/eth.png',
  'POLYGON': '/images/polygon.png',
  'BSC': '/images/bsc.png',
  'TRON': '/images/tron.png',
}

const COIN_LOGO: Record<string, string> = {
  'usdt': '/images/usdt.png',
  'usdc': '/images/usdc.png',
}

// 商户配置了支付页、但没有设默认页时，不传 checkoutPage 会落到 HashNut 内置的数字货币页。
// 用空代码表示这个选项，下单时不传 checkoutPage。
const BUILTIN_CRYPTO_PAGE: CheckoutPage = { checkoutPage: '', name: 'Crypto (HashNut)', isDefault: true }

export default function ProductList() {
  const [products, setProducts] = useState<Product[]>([])
  const [chainCoins, setChainCoins] = useState<ChainCoin[]>([])
  const [loading, setLoading] = useState(true)
  const [cart, setCart] = useState<Cart>({})
  const [selectedChain, setSelectedChain] = useState('')
  const [selectedCoin, setSelectedCoin] = useState('')
  const [paying, setPaying] = useState(false)
  // 支付页选项（v4.1）：为空时不显示选择行，下单走商户默认页
  const [pageOptions, setPageOptions] = useState<CheckoutPage[]>([])
  const [selectedPage, setSelectedPage] = useState('')
  const navigate = useNavigate()

  // 支付页按链配置（每条链一个 API Key），切换链时重新拉取
  useEffect(() => {
    if (!selectedChain) return
    let alive = true
    fetchCheckoutPages(selectedChain)
      .catch(() => [] as CheckoutPage[]) // 查询失败不影响下单，只是不显示选择
      .then((pages) => {
        if (!alive) return
        const options = pages.length === 0
          ? []
          : pages.some((p) => p.isDefault) ? pages : [BUILTIN_CRYPTO_PAGE, ...pages]
        setPageOptions(options)
        setSelectedPage(options.find((p) => p.isDefault)?.checkoutPage ?? '')
      })
    return () => { alive = false }
  }, [selectedChain])

  useEffect(() => {
    Promise.all([fetchProducts(), fetchChains()])
      .then(([prods, chains]) => {
        setProducts(prods)
        setChainCoins(chains)
        // 默认选中第一个链和第一个币种
        if (chains.length > 0) {
          setSelectedChain(chains[0].block_chain)
          setSelectedCoin(chains[0].token_symbol)
        }
      })
      .catch(() => {
        setProducts([])
        setChainCoins([])
      })
      .finally(() => setLoading(false))
  }, [])

  // 从 chainCoins 提取去重的链和币种列表
  const uniqueChains = Array.from(new Map(chainCoins.map(c => [c.block_chain, c])).values())
  const availableCoins = chainCoins
    .filter(c => c.block_chain === selectedChain)
    .filter((c, i, arr) => arr.findIndex(x => x.token_symbol === c.token_symbol) === i)

  // 切换链时，如果当前币种在新链上不可用，自动选第一个
  const handleChainChange = (blockChain: string) => {
    setSelectedChain(blockChain)
    const coinsOnChain = chainCoins.filter(c => c.block_chain === blockChain)
    if (coinsOnChain.length > 0 && !coinsOnChain.some(c => c.token_symbol === selectedCoin)) {
      setSelectedCoin(coinsOnChain[0].token_symbol)
    }
  }

  const addToCart = (id: number) => {
    setCart((prev) => ({ ...prev, [id]: (prev[id] || 0) + 1 }))
  }
  const removeFromCart = (id: number) => {
    setCart((prev) => {
      const qty = (prev[id] || 0) - 1
      if (qty <= 0) {
        const next = { ...prev }
        delete next[id]
        return next
      }
      return { ...prev, [id]: qty }
    })
  }

  const totalAmount = products.reduce((sum, p) => {
    const qty = cart[p.id] || 0
    return sum + qty * parseFloat(p.price)
  }, 0)

  const handlePay = async () => {
    const entry = Object.entries(cart).find(([, qty]) => qty > 0)
    if (!entry) return
    const productId = parseInt(entry[0])
    setPaying(true)
    try {
      const order = await createOrder(productId, selectedChain, selectedCoin, selectedPage || undefined)
      if (order.payUrl) {
        window.location.href = order.payUrl
      } else {
        navigate(`/order/${order.orderNo}`)
      }
    } catch (e) {
      alert('Failed to create order: ' + (e instanceof Error ? e.message : String(e)))
    } finally {
      setPaying(false)
    }
  }

  if (loading) return <div className="loading">Loading</div>

  const selectedCoinInfo = chainCoins.find(c => c.block_chain === selectedChain && c.token_symbol === selectedCoin)
  const coinLabel = selectedCoinInfo?.coin_label || selectedCoin.toUpperCase()

  return (
    <>
      <div className="main-content">
        {/* Left Panel */}
        <div className="left-panel">
          <div>
            <h2>Demo Store</h2>
            <p>This page is for demonstration purposes only and does not represent a real product purchase.</p>
            <p>To integrate HashNut payment into your own application, please contact <strong>team@hashnut.com</strong></p>
          </div>
        </div>

        {/* Right Panel */}
        <div className="right-panel">
          <div className="product-grid">
            {products.map((p) => (
              <div key={p.id} className="store-item">
                <div className="item-name">{p.name}</div>
                <div className="item-image">
                  <img src={p.imageUrl} alt={p.name} />
                </div>
                <div className="item-footer">
                  <span className="item-price">${p.price}</span>
                  <div className="qty-control">
                    <button className="qty-btn" type="button" onClick={() => removeFromCart(p.id)}>
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="M3 8H13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </button>
                    <span className="qty-num">{cart[p.id] || 0}</span>
                    <button className="qty-btn" type="button" onClick={() => addToCart(p.id)}>
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="M8 3V13M3 8H13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Checkout Bar */}
      <div className="checkout-bar">
        <div className="checkout-inner">
          <div className="checkout-left-col">
            <a href="https://docs.hashnut.io/" target="_blank" rel="noopener noreferrer">Privacy Policy</a>
          </div>
          <div className="checkout-center">
            <h2 className="checkout-total">TOTAL {totalAmount.toFixed(2)} {coinLabel}</h2>
            <div className="checkout-selectors">
              <div className="selector-row">
                {uniqueChains.map((c) => {
                  const logo = CHAIN_LOGO[c.block_chain] || ''
                  return (
                    <button
                      key={c.block_chain}
                      className={`selector-chip${selectedChain === c.block_chain ? ' active' : ''}`}
                      onClick={() => handleChainChange(c.block_chain)}
                    >
                      {logo && <img src={logo} alt={c.chain_label} />}
                      {c.chain_label}
                    </button>
                  )
                })}
              </div>
              <div className="selector-row">
                {availableCoins.map((c) => {
                  const logo = COIN_LOGO[c.token_symbol] || ''
                  return (
                    <button
                      key={c.token_symbol}
                      className={`selector-chip${selectedCoin === c.token_symbol ? ' active' : ''}`}
                      onClick={() => setSelectedCoin(c.token_symbol)}
                    >
                      {logo && <img src={logo} alt={c.coin_label} />}
                      {c.coin_label}
                    </button>
                  )
                })}
              </div>
              {pageOptions.length > 0 && (
                <div className="selector-row">
                  {pageOptions.map((p) => (
                    <button
                      key={p.checkoutPage || 'builtin'}
                      className={`selector-chip${selectedPage === p.checkoutPage ? ' active' : ''}`}
                      onClick={() => setSelectedPage(p.checkoutPage)}
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          <button
            className="btn-pay"
            disabled={totalAmount === 0 || paying || !selectedChain || !selectedCoin}
            onClick={handlePay}
          >
            {paying ? 'Processing...' : pageOptions.length > 0 ? 'Pay' : 'Pay with Crypto'}
          </button>
        </div>
      </div>
    </>
  )
}
