import { useEffect, useState, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import { fetchOrder, confirmPaid, type Order } from '../api/client'

export default function OrderDetail() {
  const { id } = useParams<{ id: string }>()
  const [order, setOrder] = useState<Order | null>(null)
  const [error, setError] = useState('')
  const [txId, setTxId] = useState('')
  const [confirming, setConfirming] = useState(false)

  const load = useCallback(() => {
    if (!id) return
    fetchOrder(id).then(setOrder).catch((e) => setError(e.message))
  }, [id])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    if (!order || (order.status !== 'paying' && order.status !== 'pending')) return
    const timer = setInterval(load, 5000)
    return () => clearInterval(timer)
  }, [order?.status, load])

  const handleConfirm = async () => {
    if (!id || !txId.trim()) return
    setConfirming(true)
    try {
      await confirmPaid(id, txId.trim())
      load()
    } catch (e: any) {
      alert('Confirm failed: ' + e.message)
    } finally {
      setConfirming(false)
    }
  }

  if (error) return <div className="error">{error}</div>
  if (!order) return <div className="loading">Loading order</div>

  const isPaying = order.status === 'paying'
  const isPaid = order.status === 'paid'

  return (
    <div className="order-page-wrapper">
      <div className="order-card">
        <div className="order-header">
          <h2>Order Details</h2>
          <span className={`status-badge status-${order.status}`}>
            {order.status.toUpperCase()}
          </span>
        </div>
        <div className="order-body">
          <div className="field">
            <span className="label">Order No</span>
            <span className="value">{order.orderNo}</span>
          </div>
          {order.productName && (
            <div className="field">
              <span className="label">Product</span>
              <span className="value">{order.productName}</span>
            </div>
          )}
          <div className="field">
            <span className="label">Amount</span>
            <span className="value">{order.amount} {order.tokenSymbol.toUpperCase()}</span>
          </div>
          <div className="field">
            <span className="label">Chain</span>
            <span className="value">{order.blockChain}</span>
          </div>
          {order.payTxId && (
            <div className="field">
              <span className="label">Tx Hash</span>
              <span className="value" style={{ fontSize: 12 }}>{order.payTxId}</span>
            </div>
          )}
        </div>
      </div>

      {isPaying && (
        <div className="payment-section">
          <div className="payment-box">
            <p>
              Transfer <strong>{order.amount} {order.tokenSymbol.toUpperCase()}</strong> on{' '}
              <strong>{order.blockChain}</strong> to:
            </p>
            {order.receiptAddress && (
              <div className="address-box">{order.receiptAddress}</div>
            )}
            {order.payUrl && (
              <div className="payment-actions">
                <a href={order.payUrl} className="btn btn-primary btn-lg btn-full" target="_blank" rel="noopener noreferrer">
                  Pay with Crypto
                </a>
              </div>
            )}
            <div className="divider-text">or confirm manually</div>
            <div className="confirm-section">
              <input
                placeholder="Paste transaction hash (0x...)"
                value={txId}
                onChange={(e) => setTxId(e.target.value)}
              />
              <button
                className="btn btn-outline btn-full"
                disabled={confirming || !txId.trim()}
                onClick={handleConfirm}
              >
                {confirming ? 'Confirming...' : 'I have paid'}
              </button>
            </div>
          </div>
        </div>
      )}

      {isPaid && (
        <div className="success-banner">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
            <polyline points="22 4 12 14.01 9 11.01"/>
          </svg>
          Payment Successful!
        </div>
      )}

      <Link to="/" className="back-link">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>
        </svg>
        Return to Store
      </Link>
    </div>
  )
}
