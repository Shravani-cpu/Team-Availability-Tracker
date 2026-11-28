
const teamGrid = document.getElementById("teamGrid");
const totalCount = document.getElementById("totalCount");
const availableCount = document.getElementById("availableCount");
const unavailableCount = document.getElementById("unavailableCount");
const availabilityRate = document.getElementById("availabilityRate");

const searchInput = document.getElementById("searchInput");
const filterSelect = document.getElementById("filterSelect");
const memberLabel = document.getElementById("memberLabel");
const emptyState = document.getElementById("emptyState");

let teamMembers = [];


// Generate initials from a name
function getInitials(name) {
    return name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(word => word[0])
        .join("")
        .toUpperCase();
}


// Load users from Flask
async function loadUsers() {
    try {
        const response = await fetch("/get_users");

        if (!response.ok) {
            throw new Error("Unable to fetch team members");
        }

        teamMembers = await response.json();

        renderTeam();
        updateStatistics();

    } catch (error) {
        teamGrid.innerHTML = `
            <div class="loading-state">
                <p>⚠️ Unable to load team members.</p>
                <p>Please check your database connection.</p>
            </div>
        `;

        console.error(error);
    }
}


// Render team cards
function renderTeam() {

    const searchTerm = searchInput.value.trim().toLowerCase();
    const filterValue = filterSelect.value;

    const filteredMembers = teamMembers.filter(member => {

        const matchesSearch =
            member.name.toLowerCase().includes(searchTerm) ||
            member.email.toLowerCase().includes(searchTerm) ||
            (member.role || "").toLowerCase().includes(searchTerm);

        const matchesFilter =
            filterValue === "all" ||
            (filterValue === "available" && Boolean(member.is_available)) ||
            (filterValue === "unavailable" && !Boolean(member.is_available));

        return matchesSearch && matchesFilter;
    });


    teamGrid.innerHTML = "";


    if (filteredMembers.length === 0) {
        emptyState.hidden = false;
        memberLabel.textContent = "0 Members";
        return;
    }

    emptyState.hidden = true;
    memberLabel.textContent = `${filteredMembers.length} Members`;


    filteredMembers.forEach(member => {

        const isAvailable = Boolean(member.is_available);

        const card = document.createElement("article");
        card.className = "member-card";

        card.innerHTML = `
            <div class="member-top">

                <div class="member-avatar">
                    ${getInitials(member.name)}
                </div>

                <div class="member-info">
                    <h3></h3>
                    <p></p>
                </div>

            </div>

            <div class="member-role"></div>

            <div class="member-divider"></div>

            <div class="member-bottom">

                <span class="status-badge ${isAvailable ? "available" : "unavailable"}">
                    ${isAvailable ? "● Available" : "● Unavailable"}
                </span>

                <div class="availability-control">

                    <small>${isAvailable ? "Online" : "Offline"}</small>

                    <label class="toggle" title="Change availability">
                        <input
                            type="checkbox"
                            ${isAvailable ? "checked" : ""}
                            aria-label="Toggle availability for ${member.name}"
                        >

                        <span class="toggle-slider"></span>
                    </label>

                </div>

            </div>
        `;

        // Safely populate text fields
        card.querySelector(".member-info h3").textContent = member.name;
        card.querySelector(".member-info p").textContent = member.email;
        card.querySelector(".member-role").textContent = member.role || "Team Member";


        // Toggle functionality
        const toggleInput = card.querySelector(".toggle input");

        toggleInput.addEventListener("change", async () => {

            await updateAvailability(
                member.id,
                toggleInput.checked,
                toggleInput,
                member
            );

        });

        teamGrid.appendChild(card);

    });

}


// Update dashboard statistics
function updateStatistics() {

    const total = teamMembers.length;

    const available = teamMembers.filter(
        member => Boolean(member.is_available)
    ).length;

    const unavailable = total - available;

    const rate = total > 0
        ? Math.round((available / total) * 100)
        : 0;


    totalCount.textContent = total;
    availableCount.textContent = available;
    unavailableCount.textContent = unavailable;
    availabilityRate.textContent = `${rate}%`;

}


// Update availability in database
async function updateAvailability(id, newStatus, toggleInput, member) {

    toggleInput.disabled = true;

    const previousStatus = Boolean(member.is_available);

    try {

        const response = await fetch("/update_availability", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                id: id,
                is_available: newStatus
            })

        });


        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Update failed");
        }


        // Update local state only after server confirmation
        member.is_available = newStatus;

        renderTeam();
        updateStatistics();


    } catch (error) {

        // Restore the previous toggle value
        toggleInput.checked = previousStatus;

        alert("Unable to update availability. Please try again.");

        console.error(error);

    } finally {

        toggleInput.disabled = false;

    }

}


// Search functionality
searchInput.addEventListener("input", renderTeam);


// Filter functionality
filterSelect.addEventListener("change", renderTeam);


// Initial loading
loadUsers();
