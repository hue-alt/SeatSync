import { useSelector } from 'react-redux';
import { Navigate, useLocation } from 'react-router-dom';

export default function ProtectedRoute(props) {
    const user = useSelector((state) => state.auth.user);
    const currentLocation = useLocation();

    if (!user) {
        return (
            <div className="protected-route">
                <Navigate to="/login" state={{ from: currentLocation }} replace />
            </div>
        );
    }

    return props.children;
}
