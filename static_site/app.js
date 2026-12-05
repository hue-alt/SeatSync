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
    for(let i = 0; i < buttons.length; i++){
        const button = buttons[i];
        button.addEventListener('click', () => {
            const label = button.textContent.trim();
            if(label === 'Wszystkie'){
                chooseEvents(eventsData);
                return;
            }
            const selectedCategory = categoryMap[label];
            const filtered = eventsData.filter(event => event.category === selectedCategory);
            chooseEvents(filtered);
        });
    }

    chooseEvents(eventsData);

    searchInput.addEventListener('input', () => {
        const search = searchInput.value.trim().toLowerCase();
        if(search === ''){
            chooseEvents(eventsData);
            return;
        }
        const temparray = eventsData.filter(event => event.title.toLowerCase().includes(search) ||
            event.category.toLowerCase().includes(search) ||
            event.venue.toLowerCase().includes(search) ||
            new Date(event.date).toLocaleString().toLowerCase().includes(search));
        chooseEvents(temparray);
    });
}

//login form handling
const USERS_STORAGE_KEY = 'seatsync_users';
const CURRENT_USER_STORAGE_KEY = 'seatsync_current_user';
const DRAFT_STORAGE_KEY = 'seatsync_draft';
const OCCUPIED_STORAGE_KEY = 'seatsync_occupied';
const BOOKINGS_STORAGE_KEY = 'seatsync_bookings';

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

function getStoredUsers(){
    return readJsonStorage(USERS_STORAGE_KEY, []);
}

function getCurrentUser(){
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

function initDemoResetButton(){
    const footer = document.querySelector('.footer');
    const resetButton = document.createElement('button');
    resetButton.type = 'button';
    resetButton.textContent = 'Resetuj dane demo';
    resetButton.style.padding = '6px 12px';
    resetButton.style.backgroundColor = 'transparent';
    resetButton.style.color = '#ffffff';
    resetButton.style.border = '1px solid rgba(255, 255, 255, 0.6)';
    resetButton.style.borderRadius = '2px';
    resetButton.style.font = 'inherit';
    resetButton.style.cursor = 'pointer';

    resetButton.addEventListener('click', () => {
        localStorage.removeItem(USERS_STORAGE_KEY);
        localStorage.removeItem(CURRENT_USER_STORAGE_KEY);
        localStorage.removeItem(DRAFT_STORAGE_KEY);
        localStorage.removeItem(OCCUPIED_STORAGE_KEY);
        localStorage.removeItem(BOOKINGS_STORAGE_KEY);
        window.location.reload();
    });

    footer.appendChild(resetButton);
}

renderHeaderAuth();
initDemoResetButton();

const loginForm = document.querySelector('.account .panel .form');
const loginEmailInput = document.getElementById('email');
const loginPasswordInput = document.getElementById('password');
if(loginForm && loginEmailInput && loginPasswordInput){
    const loginerror = document.createElement('p');
    loginerror.className = 'login-error';
    loginForm.appendChild(loginerror);
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        loginerror.textContent = '';
        const enteredEmail = loginEmailInput.value.trim().toLowerCase();
        const enteredPassword = loginPasswordInput.value;
        const users = getStoredUsers();
        const foundUser = users.find((user) => user.email.toLowerCase() === enteredEmail && user.password === enteredPassword);
        if(foundUser){
            const activeUser = {
                id: foundUser.id,
                name: foundUser.name,
                email: foundUser.email,
            };
            writeJsonStorage(CURRENT_USER_STORAGE_KEY, activeUser);

            const params = new URLSearchParams(window.location.search);
            const redirect = params.get('redirect');
            if(redirect && !redirect.startsWith('//') && !redirect.includes('://')){
                window.location.href = redirect;
            }else{
                window.location.href = 'index.html';
            }
        }else{
            loginerror.textContent = 'Nieprawidłowy adres e-mail lub hasło.';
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
    registerForm.addEventListener('submit', (e) => {
        e.preventDefault();
        registererror.textContent = '';
        const enteredName = registerNameInput.value.trim();
        const enteredEmail = registerEmailInput.value.trim().toLowerCase();
        const enteredPassword = registerPasswordInput.value;
        const enteredConfirm = registerConfirmInput.value;
        if(!enteredName || !enteredEmail || !enteredPassword){
            registererror.textContent = 'Wszystkie pola są wymagane.';
            return;
        }
        if(enteredPassword !== enteredConfirm){
            registererror.textContent = 'Hasła nie są takie same.';
            return;
        }
        const users = getStoredUsers();
        const foundUser = users.find((user) => user.email.toLowerCase() === enteredEmail);
        if(foundUser){
            registererror.textContent = 'Użytkownik o tym adresie e-mail już istnieje.';
            return;
        }
        const newUser = {
            id: `user-${Date.now()}`,
            name: enteredName,
            email: enteredEmail,
            password: enteredPassword,
        };
        users.push(newUser);
        localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
        registerForm.reset();
        registererror.textContent = 'Konto zostało utworzone! Możesz się teraz zalogować.';
    });
}
const params = new URLSearchParams(window.location.search);
const eventId = params.get('id');
const currentEvent = eventsData.find(event => event.id === eventId);
const seatsContainer = document.querySelector('.seats');
if(seatsContainer && currentEvent){
    const subtitleEl = document.querySelector('.booking .subtitle');
    subtitleEl.textContent = `Wybierz swoje miejsca na wydarzenie "${currentEvent.title}"`;
    const summaryEventEl = document.querySelector('.summary p');
    summaryEventEl.textContent = `Wydarzenie: ${currentEvent.title}`;

    function mergeUniqueSeats(firstList, secondList){
        const merged = firstList.slice();
        for(let i = 0; i < secondList.length; i++){
            if(!merged.includes(secondList[i])){
                merged.push(secondList[i]);
            }
        }
        return merged;
    }

    function getOccupiedSeatsForEvent(){
        const storedOccupied = readJsonStorage(OCCUPIED_STORAGE_KEY, {});
        const extraOccupied = storedOccupied[currentEvent.id] || [];
        return mergeUniqueSeats(currentEvent.occupiedSeats, extraOccupied);
    }

    function getDraftSeatsForEvent(){
        const drafts = readJsonStorage(DRAFT_STORAGE_KEY, {});
        const savedSeats = drafts[currentEvent.id] || [];
        const occupied = getOccupiedSeatsForEvent();
        return savedSeats.filter(seatId => !occupied.includes(seatId));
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
        const occupiedSeats = getOccupiedSeatsForEvent();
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

    bookingForm.addEventListener('submit', (e) => {
        e.preventDefault();
        bookingMessage.textContent = '';
        const currentUser = getCurrentUser();
        const redirectTarget = encodeURIComponent(`booking.html?id=${currentEvent.id}`);
        if(!currentUser){
            saveDraftSeatsForEvent(selectedSeats);
            bookingMessage.textContent = 'Zaloguj się, aby potwierdzić rezerwację — przekierowanie...';
            window.location.href = `login.html?redirect=${redirectTarget}`;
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
        const storedOccupied = readJsonStorage(OCCUPIED_STORAGE_KEY, {});
        const currentExtra = storedOccupied[currentEvent.id] || [];
        storedOccupied[currentEvent.id] = mergeUniqueSeats(currentExtra, selectedSeats);
        writeJsonStorage(OCCUPIED_STORAGE_KEY, storedOccupied);
        const totalAmount = countTotalPrice();
        const bookingCode = `SS-${String(Date.now()).slice(-6)}`;
        const bookedSeats = selectedSeats.slice();
        const bookings = readJsonStorage(BOOKINGS_STORAGE_KEY, []);
        bookings.push({
            code: bookingCode,
            eventId: currentEvent.id,
            eventTitle: currentEvent.title,
            seats: bookedSeats,
            ticketType: ticketype.value,
            totalPrice: totalAmount,
            userId: currentUser.id,
            userName: buyerName,
            userEmail: buyerEmail,
            createdAt: new Date().toISOString(),
        });
        writeJsonStorage(BOOKINGS_STORAGE_KEY, bookings);
        selectedSeats = [];
        saveDraftSeatsForEvent(selectedSeats);
        termsCheckbox.checked = false;
        renderSeatGrid();
        countTotalPrice();
        bookingMessage.textContent = `Rezerwacja potwierdzona! Kod: ${bookingCode}. Miejsca: ${bookedSeats.join(', ')}.`;
    });

    renderSeatGrid();
    countTotalPrice();
    syncBookingAuthUI();
    renderHeaderAuth(syncBookingAuthUI);
}