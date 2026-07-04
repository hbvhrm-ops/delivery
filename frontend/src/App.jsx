import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import AdminTerminal from './terminals/AdminTerminal';
import RiderTerminal from './terminals/RiderTerminal';
import CustomerTerminal from './terminals/CustomerTerminal';
import LoginTerminal from './terminals/LoginTerminal';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<LoginTerminal />} />
        <Route path="/admin" element={<AdminTerminal />} />
        <Route path="/rider" element={<RiderTerminal />} />
        <Route path="/customer" element={<CustomerTerminal />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
