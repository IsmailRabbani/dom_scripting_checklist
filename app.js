document.addEventListener('DOMContentLoaded', () => {
    const STORAGE_KEY = 'rsvp-invitees';

    const form = document.getElementById('registrar');
    const input = form.querySelector('input');
    const formMessage = document.getElementById('formMessage');

    const mainDiv = document.querySelector('.main');
    const ul = document.getElementById('invitedList');

    const div = document.createElement('div');
    const filterLabel = document.createElement('label');
    const filterCheckBox = document.createElement('input');

    filterLabel.textContent = "Hide Those Who Haven't Responded";
    filterCheckBox.type = 'checkbox';
    div.appendChild(filterLabel);
    div.appendChild(filterCheckBox);
    mainDiv.insertBefore(div, ul);

    const STATUS_OPTIONS = [
        { value: 'not-responded', label: 'Not Responded' },
        { value: 'attending', label: 'Attending' },
        { value: 'not-coming', label: 'Not Coming' }
    ];

    function showMessage(text) {
        formMessage.textContent = text;
    }

    function clearMessage() {
        formMessage.textContent = '';
    }

    function getNames() {
        const names = [];
        const lis = ul.children;
        for (let i = 0; i < lis.length; i += 1) {
            names.push(lis[i].querySelector('span').textContent);
        }
        return names;
    }

    function isDuplicate(name) {
        return getNames().some((existing) => existing.toLowerCase() === name.toLowerCase());
    }

    // "responded" is kept as the class name for "attending" so the
    // existing .responded CSS styling (border/label color) still applies.
    function classNameForStatus(status) {
        if (status === 'attending') return 'responded';
        if (status === 'not-coming') return 'not-coming';
        return '';
    }

    function applyFilter() {
        const isChecked = filterCheckBox.checked;
        const lis = ul.children;
        for (let i = 0; i < lis.length; i += 1) {
            const li = lis[i];
            const select = li.querySelector('select');
            if (isChecked) {
                li.style.display = li.className === 'responded' ? '' : 'none';
                // The status is redundant once we're only showing attendees,
                // so hide the control to cut down on visual clutter.
                select.style.display = 'none';
            } else {
                li.style.display = '';
                select.style.display = '';
            }
        }
    }

    filterCheckBox.addEventListener('change', applyFilter);

    function createLI(text, status, notes) {
        function createElement(elementName, property, value) {
            const element = document.createElement(elementName);
            if (property) {
                element[property] = value;
            }
            return element;
        }

        function appendToLI(elementName, property, value) {
            const element = createElement(elementName, property, value);
            li.appendChild(element);
            return element;
        }

        const li = document.createElement('li');
        appendToLI('span', 'textContent', text);

        const select = appendToLI('select');
        STATUS_OPTIONS.forEach((opt) => {
            const option = document.createElement('option');
            option.value = opt.value;
            option.textContent = opt.label;
            select.appendChild(option);
        });
        select.value = status || 'not-responded';
        li.className = classNameForStatus(select.value);
        // Hide the select immediately if we're loading into an active filter.
        if (filterCheckBox.checked) {
            select.style.display = 'none';
        }

        appendToLI('textarea', 'placeholder', 'Notes...').value = notes || '';
        appendToLI('button', 'textContent', 'edit');
        appendToLI('button', 'textContent', 'remove');
        return li;
    }

    function saveInvitees() {
        const invitees = [];
        const lis = ul.children;
        for (let i = 0; i < lis.length; i += 1) {
            const li = lis[i];
            invitees.push({
                name: li.querySelector('span').textContent,
                status: li.querySelector('select').value,
                notes: li.querySelector('textarea').value
            });
        }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(invitees));
    }

    function loadInvitees() {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return;

        let invitees;
        try {
            invitees = JSON.parse(raw);
        } catch (e) {
            return;
        }

        invitees.forEach((invitee) => {
            const li = createLI(invitee.name, invitee.status, invitee.notes);
            ul.appendChild(li);
        });
    }

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = input.value.trim();

        if (text === '') {
            showMessage('Please enter a name before submitting.');
            return;
        }

        if (isDuplicate(text)) {
            showMessage(`"${text}" has already been invited.`);
            return;
        }

        clearMessage();
        input.value = '';
        const li = createLI(text, 'not-responded', '');
        ul.appendChild(li);
        saveInvitees();
    });

    ul.addEventListener('change', (e) => {
        if (e.target.tagName === 'SELECT') {
            const li = e.target.closest('li');
            li.className = classNameForStatus(e.target.value);
            saveInvitees();
        } else if (e.target.tagName === 'TEXTAREA') {
            saveInvitees();
        }
    });

    ul.addEventListener('click', (e) => {
        if (e.target.tagName === 'BUTTON') {
            const button = e.target;
            const li = button.parentNode;
            const listUl = li.parentNode;
            const action = button.textContent;
            const nameActions = {
                remove: () => {
                    listUl.removeChild(li);
                    saveInvitees();
                },
                edit: () => {
                    const span = li.firstElementChild;
                    const editInput = document.createElement('input');
                    editInput.type = 'text';
                    editInput.value = span.textContent;
                    li.insertBefore(editInput, span);
                    li.removeChild(span);
                    button.textContent = 'save';
                },
                save: () => {
                    const editInput = li.firstElementChild;
                    const newName = editInput.value.trim();

                    if (newName === '') {
                        showMessage('Name cannot be blank.');
                        return;
                    }

                    const span = document.createElement('span');
                    span.textContent = newName;
                    li.insertBefore(span, editInput);
                    li.removeChild(editInput);
                    button.textContent = 'edit';
                    clearMessage();
                    saveInvitees();
                }
            };
            nameActions[action]();
        }
    });

    loadInvitees();
    applyFilter();
});
