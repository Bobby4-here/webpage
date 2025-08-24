document.addEventListener('DOMContentLoaded', () => {
    const attendanceForm = document.getElementById('attendance-form');
    const attendeesList = document.getElementById('attendees-list');

    // Make sure db is initialized
    if (!window.db) {
        console.error("Firestore is not initialized. Make sure you have your firebase-config.js file with the correct credentials.");
        return;
    }
    const db = window.db;
    const { collection, getDocs, doc, setDoc, query, where } = window;

    const attendeesCollection = collection(db, "attendees");

    async function fetchAndRenderAttendees() {
        attendeesList.innerHTML = '<li>Loading...</li>';

        const q = query(attendeesCollection, where("attending", "==", "yes"));
        const querySnapshot = await getDocs(q);

        attendeesList.innerHTML = ''; // Clear loading message

        if (querySnapshot.empty) {
            attendeesList.innerHTML = '<li>No one has confirmed yet.</li>';
            return;
        }

        querySnapshot.forEach((doc) => {
            const attendee = doc.data();
            const li = document.createElement('li');
            li.textContent = attendee.name;
            attendeesList.appendChild(li);
        });
    }

    attendanceForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const nameInput = document.getElementById('name');
        const attendingSelect = document.getElementById('attending');
        const name = nameInput.value.trim();

        if (!name) {
            alert('Please enter your name.');
            return;
        }

        try {
            // Use the user's name as the document ID for simplicity
            // This assumes names are unique.
            const userDocRef = doc(db, "attendees", name.toLowerCase());

            await setDoc(userDocRef, {
                name: name,
                attending: attendingSelect.value,
                timestamp: new Date()
            });

            console.log("Attendance submitted for:", name);
            nameInput.value = ''; // Clear the input
            await fetchAndRenderAttendees();

        } catch (error) {
            console.error("Error writing document: ", error);
            alert("There was an error submitting your attendance. Please try again.");
        }
    });

    // Initial render
    fetchAndRenderAttendees();
});
