document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");

  function escapeHtml(value) {
    const element = document.createElement("div");
    element.textContent = value;
    return element.innerHTML;
  }

  // Function to fetch activities from API
  async function fetchActivities() {
    try {
      const response = await fetch("/activities", { cache: "no-store" });
      const activities = await response.json();

      // Clear loading message
      activitiesList.innerHTML = "";
      activitySelect.innerHTML = '<option value="">-- Select an activity --</option>';

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        const spotsLeft = details.max_participants - details.participants.length;

        activityCard.innerHTML = `
          <h4>${escapeHtml(name)}</h4>
          <p>${escapeHtml(details.description)}</p>
          <p><strong>Schedule:</strong> ${escapeHtml(details.schedule)}</p>
          <p><strong>Availability:</strong> ${spotsLeft} spots left</p>
          <div class="participants-section">
            <h5>Participants</h5>
            ${details.participants.length ? '<ul class="participants-list"></ul>' : '<p class="no-participants">No participants yet</p>'}
          </div>
        `;

        if (details.participants.length) {
          const participantsList = activityCard.querySelector(".participants-list");

          details.participants.forEach((participant) => {
            const participantItem = document.createElement("li");
            participantItem.className = "participant-item";

            const participantName = document.createElement("span");
            participantName.textContent = participant;

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.className = "delete-participant";
            deleteButton.textContent = "🗑";
            deleteButton.title = `Unregister ${participant}`;
            deleteButton.setAttribute("aria-label", `Unregister ${participant}`);
            deleteButton.dataset.activity = name;
            deleteButton.dataset.email = participant;

            participantItem.append(participantName, deleteButton);
            participantsList.appendChild(participantItem);
          });
        }

        activitiesList.appendChild(activityCard);

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });
    } catch (error) {
      activitiesList.innerHTML = "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  function addParticipantToCard(activityName, participantEmail) {
    const cards = activitiesList.querySelectorAll(".activity-card");
    const activityCard = Array.from(cards).find(
      (card) => card.querySelector("h4")?.textContent === activityName
    );

    if (!activityCard) {
      return;
    }

    let participantsList = activityCard.querySelector(".participants-list");
    const noParticipants = activityCard.querySelector(".no-participants");

    if (noParticipants) {
      noParticipants.remove();
      const section = activityCard.querySelector(".participants-section");
      participantsList = document.createElement("ul");
      participantsList.className = "participants-list";
      section.appendChild(participantsList);
    }

    if (!participantsList) {
      return;
    }

    const participantItem = document.createElement("li");
    participantItem.className = "participant-item";

    const participantName = document.createElement("span");
    participantName.textContent = participantEmail;

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-participant";
    deleteButton.textContent = "🗑";
    deleteButton.title = `Unregister ${participantEmail}`;
    deleteButton.setAttribute("aria-label", `Unregister ${participantEmail}`);
    deleteButton.dataset.activity = activityName;
    deleteButton.dataset.email = participantEmail;

    participantItem.append(participantName, deleteButton);
    participantsList.appendChild(participantItem);

    const availability = Array.from(activityCard.querySelectorAll("p")).find((paragraph) =>
      paragraph.textContent.startsWith("Availability:")
    );

    if (availability) {
      const matches = availability.textContent.match(/(\d+) spots left/);
      if (matches) {
        availability.textContent = `Availability: ${Math.max(0, Number(matches[1]) - 1)} spots left`;
      }
    }
  }

  activitiesList.addEventListener("click", async (event) => {
    const deleteButton = event.target.closest(".delete-participant");
    if (!deleteButton) {
      return;
    }

    const { activity, email } = deleteButton.dataset;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/unregister?email=${encodeURIComponent(email)}`,
        { method: "DELETE" }
      );
      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "success";
        await fetchActivities();
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to unregister participant.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error unregistering participant:", error);
    }
  });

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
          cache: "no-store",
        }
      );

      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "success";
        signupForm.reset();
        addParticipantToCard(activity, email);
        await fetchActivities();
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");

      // Hide message after 5 seconds
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to sign up. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error signing up:", error);
    }
  });

  // Initialize app
  fetchActivities();
});
