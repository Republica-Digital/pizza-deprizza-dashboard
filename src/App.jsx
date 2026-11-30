import {BrowserRouter,Routes,Route,Navigate} from 'react-router-dom'
import {Dashboard} from './pages/Dashboard'
import {AuthGate} from './components/editor/Auth'
export default function App(){return <BrowserRouter><AuthGate><Routes><Route path="/dashboard/pizza-deprizza/*" element={<Dashboard/>}/><Route path="*" element={<Navigate to="/dashboard/pizza-deprizza/overview" replace/>}/></Routes></AuthGate></BrowserRouter>}
