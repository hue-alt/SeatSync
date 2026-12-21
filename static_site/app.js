const API_BASE_URL = 'http://localhost:3000/api';
const eventElement = document.getElementById('events-list');

function chooseEvents(events){
    eventElement.innerHTML = '';
    for(let i = 0; i < events.length; i++){
        const event = events[i];
        const currentevent = document.createElement('article');
        currentevent.className = 'card';
        const title = document.createElement('h3');
        const category = document.createElement('p');
        category.className = 'badge';
        const date = document.createElement('p');
        const venue = document.createElement('p');
        const price = document.createElement('p');
        price.className = 'price';
        const link = document.createElement('a');
        link.className = 'card-link';
        link.href = `booking.html?id=${event.id}`;
        title.textContent = event.title;
        category.textContent = `Kategoria: ${event.category}`;
        date.textContent = `Data: ${new Date(event.date).toLocaleString()}`;
        venue.textContent = `Miejsce: ${event.venue}`;
        price.textContent = `Cena: ${event.basePrice} zł`;
        link.textContent = 'Wybierz miejsca';
        currentevent.appendChild(title);
        currentevent.appendChild(category);
        currentevent.appendChild(date);
        currentevent.appendChild(venue);
        currentevent.appendChild(price);
        currentevent.appendChild(link);
        eventElement.appendChild(currentevent);
    }
}

const categoryMap = {
    Filmy: 'Kino',
    Koncerty: 'Koncert',
    'Stand-up': 'Stand-up',
    Teatr: 'Teatr',
};

let searchInput = document.getElementById('search');
let buttons = document.querySelectorAll('.filter-button');
if(eventElement && searchInput){
    let activeCategory = '';
    async function loadEvents(category = '', search = ''){
        eventElement.textContent = 'Ładowanie wydarzeń...';
        const apiParams = new URLSearchParams();
        if(category){
            apiParams.set('category', category);
        }
        if(search){
            apiParams.set('q', search);
        }
        const queryString = apiParams.toString();
        const url = queryString ? `${API_BASE_URL}/events?${queryString}` : `${API_BASE_URL}/events`;

        try {
            const response = await fetch(url);
            if(!response.ok){
                throw new Error(`HTTP ${response.status}`);
            }
            const events = await response.json();
            chooseEvents(events);
        } catch (error) {
            console.error('Błąd podczas pobierania wydarzeń:', error);
            eventElement.textContent = 'Nie udało się połączyć z serwerem. Sprawdź, czy backend działa.';
        }
    }

    for(let i = 0; i < buttons.length; i++){
        const button = buttons[i];
        button.addEventListener('click', () => {
            const label = button.textContent.trim();
            activeCategory = label === 'Wszystkie' ? '' : categoryMap[label];
            loadEvents(activeCategory, searchInput.value.trim());
        });
    }

    loadEvents();

    searchInput.addEventListener('input', () => {
        loadEvents(activeCategory, searchInput.value.trim());
    });
}

//login form handling
const CURRENT_USER_STORAGE_KEY = 'seatsync_current_user';
const DRAFT_STORAGE_KEY = 'seatsync_draft';
const TOKEN_STORAGE_KEY = 'seatsync_token';

function readJsonStorage(key, fallback){
    const raw = localStorage.getItem(key);
    if(!raw){
        return fallback;
    }
    return JSON.parse(raw);
}

function writeJsonStorage(key, value){
    localStorage.setItem(key, JSON.stringify(value));
}

function getCurrentUser(){
    if(!localStorage.getItem(TOKEN_STORAGE_KEY)){
        return null;
    }
    return readJsonStorage(CURRENT_USER_STORAGE_KEY, null);
}

function renderHeaderAuth(onAuthChange){
    const actionsContainer = document.querySelector('.header .actions');
    const currentUser = getCurrentUser();
    const kontaktLink = actionsContainer.querySelector('a[href="#kontakt"]');
    actionsContainer.innerHTML = '';
    actionsContainer.appendChild(kontaktLink);

    if(currentUser){
        const userName = document.createElement('span');
        userName.className = 'nav-link';
        userName.textContent = currentUser.name;

        const logoutButton = document.createElement('button');
        logoutButton.type = 'button';
        logoutButton.className = 'nav-link';
        logoutButton.textContent = 'Wyloguj';
        logoutButton.style.backgroundColor = 'transparent';
        logoutButton.style.cursor = 'pointer';
        logoutButton.style.fontFamily = 'inherit';

        logoutButton.addEventListener('click', () => {
            localStorage.removeItem(CURRENT_USER_STORAGE_KEY);
            localStorage.removeItem(TOKEN_STORAGE_KEY);
            renderHeaderAuth(onAuthChange);
            if(onAuthChange){
                onAuthChange();
            }
        });

        actionsContainer.append(userName, logoutButton);
    }else{
        const loginLink = document.createElement('a');
        loginLink.className = 'nav-link';
        loginLink.href = 'login.html';
        loginLink.textContent = 'Logowanie';
        actionsContainer.appendChild(loginLink);
    }
}

renderHeaderAuth();
function getSafeRedirectUrl(){
    const params = new URLSearchParams(window.location.search);
    const redirect = params.get('redirect');
    if(redirect && !redirect.startsWith('//') && !redirect.includes('://')){
        return redirect;
    }
    return null;
}

const loginForm = document.querySelector('.account .panel .form');
const loginEmailInput = document.getElementById('email');
const loginPasswordInput = document.getElementById('password');
if(loginForm && loginEmailInput && loginPasswordInput){
    const loginerror = document.createElement('p');
    loginerror.className = 'login-error';
    loginForm.appendChild(loginerror);
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        loginerror.textContent = '';
        const enteredEmail = loginEmailInput.value.trim().toLowerCase();
        const enteredPassword = loginPasswordInput.value;
        try {
            const response = await fetch(`${API_BASE_URL}/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    email: enteredEmail,
                    password: enteredPassword
                })
            });

            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                throw new Error(data.error || 'Nieprawidłowy adres e-mail lub hasło.');
            }

            localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
            writeJsonStorage(CURRENT_USER_STORAGE_KEY, data.user);

            window.location.href = getSafeRedirectUrl() || 'index.html';
        } catch (error) {
            loginerror.textContent = error.message || 'Nie udało się połączyć z serwerem.';
        }
    });
}
//register form handling
const registerForm = document.querySelector('#register .form');
const registerNameInput = document.getElementById('signup-name');
const registerEmailInput = document.getElementById('signup-email');
const registerPasswordInput = document.getElementById('new-password');
const registerConfirmInput = document.getElementById('confirm');
if(registerForm && registerNameInput && registerEmailInput && registerPasswordInput && registerConfirmInput){
    const registererror = document.createElement('p');
    registererror.className = 'register-error';
    registerForm.appendChild(registererror);
    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        registererror.textContent = '';
        const enteredName = registerNameInput.value.trim();
        const enteredEmail = registerEmailInput.value.trim().toLowerCase();
        const enteredPassword = registerPasswordInput.value;
        const enteredConfirm = registerConfirmInput.value;
        if (!enteredName || !enteredEmail || !enteredPassword) {
            registererror.textContent = 'Wszystkie pola są wymagane.';
            return;
        }
        if (enteredPassword.length < 6) {
            registererror.textContent = 'Hasło musi mieć co najmniej 6 znaków.';
            return;
        }
        if (enteredPassword !== enteredConfirm) {
            registererror.textContent = 'Hasła nie są takie same.';
            return;
        }
        try {
            const response = await fetch(`${API_BASE_URL}/auth/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    name: enteredName,
                    email: enteredEmail,
                    password: enteredPassword
                })
            });

            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                throw new Error(data.error || 'Nie udało się zarejestrować użytkownika.');
            }

            localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
            writeJsonStorage(CURRENT_USER_STORAGE_KEY, data.user);
            renderHeaderAuth();
            registerForm.reset();

            const safeRedirect = getSafeRedirectUrl();
            if (safeRedirect) {
                window.location.href = safeRedirect;
                return;
            }
            registererror.textContent = 'Konto zostało utworzone i zalogowano!';
        } catch (error) {
            registererror.textContent = error.message || 'Nie udało się połączyć z serwerem.';
        }
    });
}
const params = new URLSearchParams(window.location.search);
const eventId = params.get('id');
const seatsContainer = document.querySelector('.seats');

async function fetchEventForBooking(targetEventId){
    const url = targetEventId
        ? `${API_BASE_URL}/events/${encodeURIComponent(targetEventId)}`
        : `${API_BASE_URL}/events`;
    const response = await fetch(url);
    if(!response.ok){
        throw new Error(`HTTP ${response.status}`);
    }
    const payload = await response.json();
    if(Array.isArray(payload)){
        return payload[0] || null;
    }
    return payload;
}

async function initBookingPage(){
    seatsContainer.textContent = 'Ładowanie sali...';

    let currentEvent;
    try {
        currentEvent = await fetchEventForBooking(eventId);
    } catch (error) {
        console.error('Błąd podczas ładowania wydarzenia:', error);
        seatsContainer.textContent = 'Nie udało się załadować sali. Sprawdź, czy serwer działa.';
        return;
    }

    if(!currentEvent){
        seatsContainer.textContent = 'Nie znaleziono wybranego wydarzenia.';
        return;
    }

    const subtitleEl = document.querySelector('.booking .subtitle');
    subtitleEl.textContent = `Wybierz swoje miejsca na wydarzenie "${currentEvent.title}"`;
    const summaryEventEl = document.querySelector('.summary p');
    summaryEventEl.textContent = `Wydarzenie: ${currentEvent.title}`;

    function getDraftSeatsForEvent(){
        const drafts = readJsonStorage(DRAFT_STORAGE_KEY, {});
        const savedSeats = drafts[currentEvent.id] || [];
        return savedSeats.filter(seatId => !currentEvent.occupiedSeats.includes(seatId));
    }

    function saveDraftSeatsForEvent(seats){
        const drafts = readJsonStorage(DRAFT_STORAGE_KEY, {});
        if(seats.length === 0){
            delete drafts[currentEvent.id];
        }else{
            drafts[currentEvent.id] = seats;
        }
        writeJsonStorage(DRAFT_STORAGE_KEY, drafts);
    }

    let selectedSeats = getDraftSeatsForEvent();

    function applySeatSelectionStyle(seatEl, isSelected){
        if(isSelected && seatEl.classList.contains('vip')){
            seatEl.style.backgroundColor = 'var(--vip-border)';
            seatEl.style.borderColor = 'var(--vip-text)';
            seatEl.style.color = '#ffffff';
        }else{
            seatEl.style.backgroundColor = '';
            seatEl.style.borderColor = '';
            seatEl.style.color = '';
        }
    }

    function renderSeatGrid(){
        const occupiedSeats = currentEvent.occupiedSeats;
        seatsContainer.innerHTML = '';

        for(let i = 0; i < currentEvent.rows.length; i++){
            const currentRow = currentEvent.rows[i];
            const isVipRow = currentEvent.vipRows.includes(currentRow);
            const currentRowElement = document.createElement('div');
            currentRowElement.className = 'row';
            currentRowElement.style.gridTemplateColumns = `110px repeat(${currentEvent.cols}, auto)`;
            const rowLabel = document.createElement('span');
            rowLabel.className = 'row-label';
            if(isVipRow){
                rowLabel.textContent = `Rząd ${currentRow} (VIP)`;
                rowLabel.style.color = 'var(--vip-border)';
                rowLabel.style.fontWeight = '700';
            }else{
                rowLabel.textContent = `Rząd ${currentRow}`;
            }
            currentRowElement.appendChild(rowLabel);

            for(let j = 1; j <= currentEvent.cols; j++){
                const seatId = `${currentRow}${j}`;
                const seatElement = document.createElement('button');
                seatElement.type = 'button';
                seatElement.className = 'seat';
                seatElement.textContent = seatId;
                seatElement.dataset.seatId = seatId;
                if(isVipRow){
                    seatElement.classList.add('vip');
                }
                if(occupiedSeats.includes(seatId)){
                    seatElement.classList.add('occupied');
                    seatElement.disabled = true;
                }else if(selectedSeats.includes(seatId)){
                    seatElement.classList.add('selected');
                    applySeatSelectionStyle(seatElement, true);
                }else{
                    seatElement.classList.add('available');
                }
                currentRowElement.appendChild(seatElement);
            }
            seatsContainer.appendChild(currentRowElement);
        }
    }

    let listofselectedSeats = document.querySelector('.summary .seat-list');
    let ticketype = document.getElementById('ticket-type');
    let totalprice = document.querySelector('.summary .total strong');
    let button_submit = document.querySelector('.summary .form button[type="submit"]');

    function countTotalPrice(){
        listofselectedSeats.innerHTML = '';
        let total = 0;

        if(selectedSeats.length === 0){
            const emptyItem = document.createElement('li');
            emptyItem.textContent = 'Brak wybranych miejsc';
            listofselectedSeats.appendChild(emptyItem);
            totalprice.textContent = '0 zł';
            button_submit.disabled = true;
        }else{
            for(let i = 0; i < selectedSeats.length; i++){
                const seatId = selectedSeats[i];
                const row = seatId[0];
                const col = seatId.slice(1);

                let seatPrice = currentEvent.basePrice;
                if(currentEvent.vipRows.includes(row)){
                    seatPrice = seatPrice + currentEvent.vipSurcharge;
                }
                if(ticketype.value === 'student'){
                    seatPrice = seatPrice * 0.7;
                }
                seatPrice = Math.round(seatPrice * 100) / 100;
                total = total + seatPrice;

                const item = document.createElement('li');
                item.textContent = `Rząd ${row}, miejsce ${col} — ${seatPrice} zł`;
                listofselectedSeats.appendChild(item);
            }
            totalprice.textContent = `${Math.round(total * 100) / 100} zł`;
            button_submit.disabled = false;
        }
        return Math.round(total * 100) / 100;
    }

    seatsContainer.addEventListener('click', (e) => {
        const currentseat = e.target.closest('.seat');
        if(currentseat && !currentseat.disabled){
            const seatId = currentseat.dataset.seatId;
            if(selectedSeats.includes(seatId)){
                selectedSeats = selectedSeats.filter(id => id !== seatId);
                currentseat.classList.remove('selected');
                currentseat.classList.add('available');
                applySeatSelectionStyle(currentseat, false);
            }else{
                selectedSeats.push(seatId);
                currentseat.classList.remove('available');
                currentseat.classList.add('selected');
                applySeatSelectionStyle(currentseat, true);
            }
            saveDraftSeatsForEvent(selectedSeats);
            countTotalPrice();
        }
    });

    ticketype.addEventListener('change', countTotalPrice);

    const bookingForm = document.querySelector('.summary .form');
    const buyerNameInput = document.getElementById('name');
    const buyerEmailInput = document.getElementById('email');
    const termsCheckbox = document.getElementById('terms');

    function redirectToLoginWithDraft(){
        saveDraftSeatsForEvent(selectedSeats);
        const redirectTarget = encodeURIComponent(`booking.html?id=${currentEvent.id}`);
        bookingMessage.textContent = 'Zaloguj się, aby potwierdzić rezerwację — przekierowanie...';
        window.location.href = `login.html?redirect=${redirectTarget}`;
    }

    async function refreshSeatMap(){
        const updatedEvent = await fetchEventForBooking(currentEvent.id);
        if(updatedEvent){
            currentEvent = updatedEvent;
        }
        selectedSeats = selectedSeats.filter(seatId => !currentEvent.occupiedSeats.includes(seatId));
        saveDraftSeatsForEvent(selectedSeats);
        renderSeatGrid();
        countTotalPrice();
    }

    function syncBookingAuthUI(){
        const currentUser = getCurrentUser();
        const authStatusEl = bookingForm.previousElementSibling;
        const redirectTarget = encodeURIComponent(`booking.html?id=${currentEvent.id}`);

        if(currentUser){
            if(!buyerNameInput.value){
                buyerNameInput.value = currentUser.name;
            }
            if(!buyerEmailInput.value){
                buyerEmailInput.value = currentUser.email;
            }
            authStatusEl.textContent = `Zalogowano jako ${currentUser.name} (${currentUser.email}).`;
        }else{
            authStatusEl.innerHTML = `Rezerwujesz jako gość — <a class="link" href="login.html?redirect=${redirectTarget}">zaloguj się</a>, aby potwierdzić bilety.`;
        }
    }

    bookingForm.noValidate = true;
    const bookingMessage = document.createElement('p');
    bookingMessage.className = 'booking-message';
    bookingForm.appendChild(bookingMessage);

    bookingForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        bookingMessage.textContent = '';

        const currentUser = getCurrentUser();
        const token = localStorage.getItem(TOKEN_STORAGE_KEY);
        if(!currentUser || !token){
            redirectToLoginWithDraft();
            return;
        }
        if(selectedSeats.length === 0){
            bookingMessage.textContent = 'Wybierz co najmniej jedno miejsce.';
            return;
        }
        const buyerName = buyerNameInput.value.trim();
        const buyerEmail = buyerEmailInput.value.trim();
        const termsAccepted = termsCheckbox.checked;
        if(!buyerName || !buyerEmail){
            bookingMessage.textContent = 'Podaj imię i nazwisko oraz adres e-mail.';
            return;
        }
        if(!termsAccepted){
            bookingMessage.textContent = 'Zaakceptuj regulamin zakupu biletów.';
            return;
        }

        button_submit.disabled = true;
        try {
            const response = await fetch(`${API_BASE_URL}/bookings`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    eventId: currentEvent.id,
                    seats: selectedSeats,
                    ticketType: ticketype.value,
                }),
            });

            const data = await response.json().catch(() => ({}));

            if(response.status === 401){
                localStorage.removeItem(TOKEN_STORAGE_KEY);
                localStorage.removeItem(CURRENT_USER_STORAGE_KEY);
                redirectToLoginWithDraft();
                return;
            }

            if(response.status === 409){
                const conflictList = Array.isArray(data.conflicts) && data.conflicts.length > 0
                    ? data.conflicts.join(', ')
                    : 'wybrane miejsca';
                await refreshSeatMap();
                bookingMessage.textContent = `Konflikt miejsc (${conflictList}) — zostały już zajęte przez innego użytkownika. Odświeżono mapę sali.`;
                return;
            }

            if(!response.ok){
                throw new Error(data.error || 'Nie udało się potwierdzić rezerwacji.');
            }

            const booking = data.booking || {};
            const bookedSeats = Array.isArray(booking.seats) ? booking.seats : selectedSeats.slice();
            selectedSeats = [];
            saveDraftSeatsForEvent(selectedSeats);
            termsCheckbox.checked = false;
            await refreshSeatMap();
            bookingMessage.textContent = `Rezerwacja potwierdzona! Kod: ${booking.code}. Miejsca: ${bookedSeats.join(', ')}.`;
        } catch (error) {
            bookingMessage.textContent = error.message || 'Nie udało się połączyć z serwerem.';
            button_submit.disabled = selectedSeats.length === 0;
        }
    });

    renderSeatGrid();
    countTotalPrice();
    syncBookingAuthUI();
    renderHeaderAuth(syncBookingAuthUI);
}

if(seatsContainer){
    initBookingPage();
}