import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { fetchProducts, fetchChains, createOrder, type Product, type ChainCoin } from '../api/client'

type Cart = Record<number, number>

// chainCode/coinCode → logo 映射（label 从后端获取）
const CHAIN_LOGO: Record<string, string> = {
  'erc20': '/images/eth.png',
  'eth-erc20': '/images/eth.png',
  'polygon-erc20': '/images/polygon.png',
  'bsc-erc20': '/images/bsc.png',
  'trc20': '/images/tron.png',
}

const COIN_LOGO: Record<string, string> = {
  'usdt': '/images/usdt.png',
  'usdc': '/images/usdc.png',
}

export default function ProductList() {
  const [products, setProducts] = useState<Product[]>([])
  const [chainCoins, setChainCoins] = useState<ChainCoin[]>([])
  const [loading, setLoading] = useState(true)
  const [cart, setCart] = useState<Cart>({})
  const [selectedChain, setSelectedChain] = useState('')
  const [selectedCoin, setSelectedCoin] = useState('')
  const [paying, setPaying] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    Promise.all([fetchProducts(), fetchChains()])
      .then(([prods, chains]) => {
        setProducts(prods)
        setChainCoins(chains)
        // 默认选中第一个链和第一个币种
        if (chains.length > 0) {
          setSelectedChain(chains[0].chain_code)
          setSelectedCoin(chains[0].coin_code)
        }
      })
      .catch(() => {
        setProducts([])
        setChainCoins([])
      })
      .finally(() => setLoading(false))
  }, [])

  // 从 chainCoins 提取去重的链和币种列表
  const uniqueChains = Array.from(new Map(chainCoins.map(c => [c.chain_code, c])).values())
  const availableCoins = chainCoins
    .filter(c => c.chain_code === selectedChain)
    .filter((c, i, arr) => arr.findIndex(x => x.coin_code === c.coin_code) === i)

  // 切换链时，如果当前币种在新链上不可用，自动选第一个
  const handleChainChange = (chainCode: string) => {
    setSelectedChain(chainCode)
    const coinsOnChain = chainCoins.filter(c => c.chain_code === chainCode)
    if (coinsOnChain.length > 0 && !coinsOnChain.some(c => c.coin_code === selectedCoin)) {
      setSelectedCoin(coinsOnChain[0].coin_code)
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
      const order = await createOrder(productId, selectedChain, selectedCoin)
      if (order.payUrl) {
        window.location.href = order.payUrl
      } else {
        navigate(`/order/${order.orderNo}`)
      }
    } catch (e: any) {
      alert('Failed to create order: ' + e.message)
    } finally {
      setPaying(false)
    }
  }

  if (loading) return <div className="loading">Loading</div>

  const selectedCoinInfo = chainCoins.find(c => c.chain_code === selectedChain && c.coin_code === selectedCoin)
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
                  const logo = CHAIN_LOGO[c.chain_code] || ''
                  return (
                    <button
                      key={c.chain_code}
                      className={`selector-chip${selectedChain === c.chain_code ? ' active' : ''}`}
                      onClick={() => handleChainChange(c.chain_code)}
                    >
                      {logo && <img src={logo} alt={c.chain_label} />}
                      {c.chain_label}
                    </button>
                  )
                })}
              </div>
              <div className="selector-row">
                {availableCoins.map((c) => {
                  const logo = COIN_LOGO[c.coin_code] || ''
                  return (
                    <button
                      key={c.coin_code}
                      className={`selector-chip${selectedCoin === c.coin_code ? ' active' : ''}`}
                      onClick={() => setSelectedCoin(c.coin_code)}
                    >
                      {logo && <img src={logo} alt={c.coin_label} />}
                      {c.coin_label}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
          <button
            className="btn-pay"
            disabled={totalAmount === 0 || paying || !selectedChain || !selectedCoin}
            onClick={handlePay}
          >
            {paying ? 'Processing...' : 'Pay with Crypto'}
          </button>
        </div>
      </div>
    </>
  )
}
