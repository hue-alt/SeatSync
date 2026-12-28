import { useDispatch, useSelector } from 'react-redux';
import { clearNotification } from '../store/slices/bookingSlice';

export default function NotificationBanner() {
    const dispatch = useDispatch();
    const notification = useSelector((state) => state.booking.notification);

    if (!notification) {
        return null;
    }

    let bannerClass = 'notification-banner';
    if (notification.type === 'error') {
        bannerClass = 'notification-banner error';
    }

    return (
        <div className={bannerClass}>
            <p>{notification.message}</p>
            <button
                type="button"
                className="notification-close"
                onClick={() => dispatch(clearNotification())}
            >
                X
            </button>
        </div>
    );
}
