import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import ProductList from './pages/ProductList'
import OrderDetail from './pages/OrderDetail'
import PaymentResult from './pages/PaymentResult'

function App() {
  return (
    <BrowserRouter>
      {/* Header */}
      <header className="header">
        <div className="header-inner" style={{ justifyContent: 'center' }}>
          <Link to="/" className="header-logo" style={{ margin: '0 auto' }}>
            HashNut Demo Shop
          </Link>
        </div>
      </header>

      <Routes>
        <Route path="/" element={<ProductList />} />
        <Route path="/order/:id" element={<OrderDetail />} />
        <Route path="/payment-result" element={<PaymentResult />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
