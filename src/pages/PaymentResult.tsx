import { useEffect, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { fetchOrder, type Order } from '../api/client'

export default function PaymentResult() {
  const [params] = useSearchParams()
  const [order, setOrder] = useState<Order | null>(null)

  const state = Number(params.get('state') || '0')
  const payOrderId = params.get('payOrderId') || ''
  const merchantOrderId = params.get('merchantOrderId') || ''
  const chain = params.get('chain') || ''
  const payTxId = params.get('payTxId') || ''

  const isSuccess = state === 3 || state === 4

  useEffect(() => {
    if (merchantOrderId) {
      fetchOrder(merchantOrderId).then(setOrder).catch(() => {})
    }
  }, [merchantOrderId])

  const displayAmount = order ? `${order.amount} ${order.tokenSymbol.toUpperCase()}` : ''

  return (
    <div className="order-page-wrapper">
      <div className="order-card">
        {isSuccess ? (
          <div className="success-banner">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
              <polyline points="22 4 12 14.01 9 11.01"/>
            </svg>
            Payment Successful!
          </div>
        ) : (
          <div className="order-header">
            <h2>Payment Result</h2>
            <span className="status-badge status-failed">STATE: {state}</span>
          </div>
        )}

        <div className="order-body">
          {merchantOrderId && (
            <div className="field">
              <span className="label">Order No</span>
              <span className="value">{merchantOrderId}</span>
            </div>
          )}
          {displayAmount && (
            <div className="field">
              <span className="label">Amount</span>
              <span className="value">{displayAmount}</span>
            </div>
          )}
          {chain && (
            <div className="field">
              <span className="label">Chain</span>
              <span className="value">{chain}</span>
            </div>
          )}
          {payOrderId && (
            <div className="field">
              <span className="label">Pay Order ID</span>
              <span className="value" style={{ fontSize: 12 }}>{payOrderId}</span>
            </div>
          )}
          {payTxId && (
            <div className="field">
              <span className="label">Tx Hash</span>
              <span className="value" style={{ fontSize: 12 }}>{payTxId}</span>
            </div>
          )}
        </div>
      </div>

      <Link to="/" className="back-link">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>
        </svg>
        Return to Store
      </Link>
    </div>
  )
}
