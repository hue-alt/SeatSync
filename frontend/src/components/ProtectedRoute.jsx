import { Navigate, useLocation } from 'react-router-dom';
export default function ProtectedRoute(props) {
    const currentLocation = useLocation();
    if(!props.user) {
        return (
            <div className="protected-route">
                <Navigate to="/login" state={{ from: currentLocation }} replace />
            </div>
        );
    }
    return props.children;
}
