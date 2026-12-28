import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { clearSelection, showNotification } from '../store/slices/bookingSlice';

function formatTime(totalSeconds) {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    const minText = String(minutes).padStart(2, '0');
    const secText = String(seconds).padStart(2, '0');
    return `${minText}:${secText}`;
}

export default function ReservationTimer() {
    const dispatch = useDispatch();
    const lockExpiresAt = useSelector((state) => state.booking.lockExpiresAt);

    const [secondsLeft, setSecondsLeft] = useState(() => {
        if (!lockExpiresAt) {
            return 0;
        }
        const diff = Math.ceil((lockExpiresAt - Date.now()) / 1000);
        if (diff < 0) {
            return 0;
        }
        return diff;
    });

    useEffect(() => {
        if (!lockExpiresAt) {
            return;
        }

        const intervalId = setInterval(() => {
            const remaining = Math.ceil((lockExpiresAt - Date.now()) / 1000);

            if (remaining <= 0) {
                setSecondsLeft(0);
                clearInterval(intervalId);
                dispatch(clearSelection());
                dispatch(
                    showNotification({
                        type: 'error',
                        message: 'Czas blokady miejsc (05:00) minął. Wybierz fotele ponownie.',
                    })
                );
            } else {
                setSecondsLeft(remaining);
            }
        }, 1000);

        return () => {
            clearInterval(intervalId);
        };
    }, [lockExpiresAt, dispatch]);

    if (!lockExpiresAt) {
        return null;
    }

    return (
        <p className="badge">
            Pozostały czas blokady: {formatTime(secondsLeft)}
        </p>
    );
}
