class StaffLocatorBoard {

    constructor() {

        // Reference the staff directory elements
        this.list = document.getElementById('staff-list');

        this.message = document.getElementById('staff-message');

        this.refresh = document.getElementById('staff-refresh');

        // Load staff when the staff tab is opened
        document.getElementById('nav-staff')
            .addEventListener('click', () => this.load());

        // Reload staff when Refresh is clicked
        this.refresh.addEventListener(
            'click',
            () => this.load()
        );

    }

    // Retrieve public staff information
    async load() {

        // Prevent multiple simultaneous requests
        if (this.refresh.disabled) {
            return;
        }

        this.refresh.disabled = true;

        // Remove previously displayed information
        this.list.replaceChildren();

        this.message.textContent = 'Loading staff...';

        try {

            const response = await fetch('/api/staff', {
                cache: 'no-store'
            });

            if (!response.ok) {
                throw new Error('Staff request failed');
            }

            const profiles = await response.json();

            // Ensure the server returned an array
            if (!Array.isArray(profiles)) {
                throw new Error('Invalid staff list');
            }

            // Create one card for each staff member
            const cards = profiles.map(
                person => this.createCard(person)
            );

            this.list.replaceChildren(...cards);

            // Handle an empty database
            this.message.textContent = cards.length
                ? ''
                : 'No staff profiles yet.';

        } catch (error) {

            this.message.textContent =
                'Cannot load staff. Please try Refresh.';

        } finally {

            this.refresh.disabled = false;

        }

    }

    // Create a staff profile card
    createCard(person) {

        const labels = {
            InOffice: 'In office',
            InLecture: 'In a lecture',
            InTransit: 'In transit'
        };

        // Check privacy settings
        const hidden =
            person.privacyMode === true ||
            person.currentStatus === 'PrivacyMode_DoNotDisturb';

        const known = Object.hasOwn(
            labels,
            person.currentStatus
        );

        const status = hidden
            ? 'Do not disturb'
            : known
                ? labels[person.currentStatus]
                : 'Unknown';

        // Main profile container
        const card = document.createElement('article');

        card.className = 'staff-profile';

        // Staff information container
        const details = document.createElement('div');

        details.className = 'staff-details';

        // Staff name
        const name = document.createElement('h4');

        name.textContent =
            person.name || 'Unnamed staff member';

        // Department
        const department = document.createElement('p');

        department.textContent =
            person.department || 'Department unknown';

        // Availability badge
        const badge = document.createElement('span');

        badge.className = 'status-badge';

        badge.textContent = status;

        // Public location
        const location = document.createElement('p');

        location.textContent = hidden
            ? 'Location hidden'
            : known && person.location
                ? 'Location: ' + person.location
                : 'Location unknown';

        // Assemble the profile card
        details.append(
            name,
            department,
            badge,
            location
        );

        card.append(details);

        return card;

    }

}