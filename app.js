const STORAGE_KEY = "shore-smp-ticket-app";

const seedUsers = [
  { id: "owner", name: "Shore Owner", role: "owner" },
  { id: "admin", name: "Admin Alex", role: "admin" },
  { id: "member", name: "Member Sam", role: "normal" },
];

const defaultState = {
  users: seedUsers,
  sessionUserId: null,
  giveaways: [],
  tickets: [
    {
      id: "ticket-1",
      type: "giveaway",
      title: "Claimed giveaway prize",
      description: "I won the $50 giveaway and would like to claim my prize.",
      ownerId: "member",
      status: "open",
      messages: [
        { authorId: "member", text: "I won the recent $50 giveaway." },
      ],
    },
  ],
};

function loadState() {
  try {
    const savedState = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return {
      ...defaultState,
      ...savedState,
      giveaways: Array.isArray(savedState?.giveaways) ? savedState.giveaways : [],
    };
  } catch {
    return structuredClone(defaultState);
  }
}

let state = loadState();

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function currentUser() {
  return state.users.find((user) => user.id === state.sessionUserId) || null;
}

function escapeHtml(value) {
  const element = document.createElement("span");
  element.textContent = value;
  return element.innerHTML;
}

function canReadTickets(user) {
  return user && ["owner", "admin"].includes(user.role);
}

function app() {
  const user = currentUser();
  if (!user) {
    renderLogin();
    return;
  }

  document.querySelector("#app").innerHTML = `
    <div class="shell">
      <aside class="sidebar">
        <div class="brand">Shore SMP</div>
        <nav class="nav">
          <button data-view="tickets" class="active">Tickets</button>
          <button data-view="giveaways">Giveaways</button>
          ${canReadTickets(user) ? '<button data-view="admin">Staff Panel</button>' : ""}
          ${user.role === "owner" ? '<button data-view="ranks">Ranks</button>' : ""}
        </nav>
        <div class="profile">
          <strong>${escapeHtml(user.name)}</strong>
          <span class="role role-${escapeHtml(user.role)}">${escapeHtml(user.role)}</span>
          <button class="secondary" data-action="logout">Log out</button>
        </div>
      </aside>
      <main class="main" id="main"></main>
    </div>
  `;

  document.querySelectorAll("[data-view]").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll("[data-view]").forEach((item) => item.classList.remove("active"));
      button.classList.add("active");
      renderView(button.dataset.view);
    });
  });
  document.querySelector("[data-action='logout']").addEventListener("click", () => {
    state.sessionUserId = null;
    saveState();
    app();
  });

  renderView("tickets");
}

function renderLogin() {
  document.querySelector("#app").innerHTML = `
    <div class="login">
      <form class="login-card" id="login-form">
        <h1>Shore SMP</h1>
        <p>Ticket and giveaway claim center</p>
        <div class="field">
          <label for="name">Display name</label>
          <input id="name" name="name" required maxlength="40" placeholder="Enter your name" />
        </div>
        <div class="field">
          <label for="role">Demo role</label>
          <select id="role" name="role">
            <option value="normal">Normal member</option>
            <option value="admin">Admin</option>
            <option value="owner">Owner</option>
          </select>
        </div>
        <button class="primary" type="submit" style="width: 100%">Enter ticket center</button>
      </form>
    </div>
  `;

  document.querySelector("#login-form").onsubmit = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = form.get("name").trim();
    const role = form.get("role");
    let user = state.users.find((item) => item.name.toLowerCase() === name.toLowerCase());
    if (!user) {
      user = { id: `user-${Date.now()}`, name, role };
      state.users.push(user);
    } else {
      if (role === "owner" || role === "admin") user.role = role;
    }
    state.sessionUserId = user.id;
    saveState();
    app();
  };
}

function renderView(view) {
  if (view === "ranks") return renderRanks();
  if (view === "admin") return renderAdmin();
  if (view === "giveaways") return renderGiveaways();
  renderTickets();
}

function renderGiveaways() {
  const user = currentUser();
  const giveaways = [...state.giveaways].reverse();
  document.querySelector("#main").innerHTML = `
    <div class="header">
      <div>
        <h1>Giveaways</h1>
        <p>See what’s up for grabs in Shore SMP.</p>
      </div>
      ${canReadTickets(user) ? '<button class="primary" data-action="new-giveaway">Create giveaway</button>' : ""}
    </div>
    <div class="grid">
      ${giveaways.length ? giveaways.map(giveawayCard).join("") : '<div class="empty">No giveaways yet. Check back soon!</div>'}
    </div>
  `;

  const createButton = document.querySelector("[data-action='new-giveaway']");
  if (createButton) createButton.addEventListener("click", renderNewGiveaway);
}

function giveawayCard(giveaway) {
  return `
    <article class="card giveaway-card">
      <div class="giveaway-glow"></div>
      <div class="card-head">
        <span class="badge giveaway-badge">Shore SMP Giveaway</span>
        <span class="badge ${giveaway.status === "active" ? "giveaway-active" : "closed"}">${escapeHtml(giveaway.status)}</span>
      </div>
      <h2 class="giveaway-title">${escapeHtml(giveaway.title)}</h2>
      <p class="giveaway-prize">${escapeHtml(giveaway.prize)}</p>
      <p>${escapeHtml(giveaway.description)}</p>
      <div class="giveaway-footer">Created by ${escapeHtml(giveaway.creatorName)}</div>
    </article>
  `;
}

function renderNewGiveaway() {
  if (!canReadTickets(currentUser())) return renderGiveaways();

  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";
  backdrop.innerHTML = `
    <form class="card modal" id="new-giveaway-form">
      <div class="card-head">
        <h2>Create a giveaway</h2>
        <button type="button" class="secondary" data-close>Close</button>
      </div>
      <div class="field">
        <label for="giveaway-title">Giveaway name</label>
        <input id="giveaway-title" name="title" required maxlength="70" placeholder="Weekend giveaway" />
      </div>
      <div class="field">
        <label for="giveaway-prize">Prize</label>
        <input id="giveaway-prize" name="prize" required maxlength="100" placeholder="What can members win?" />
      </div>
      <div class="field">
        <label for="giveaway-description">Details and rules</label>
        <textarea id="giveaway-description" name="description" required maxlength="1000" placeholder="How to enter and when the winner will be picked"></textarea>
      </div>
      <button class="primary" type="submit">Publish giveaway</button>
    </form>
  `;
  document.body.appendChild(backdrop);
  backdrop.querySelector("[data-close]").addEventListener("click", () => backdrop.remove());
  backdrop.addEventListener("click", (event) => {
    if (event.target === backdrop) backdrop.remove();
  });
  backdrop.querySelector("#new-giveaway-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const creator = currentUser();
    if (!canReadTickets(creator)) return;
    const form = new FormData(event.currentTarget);
    state.giveaways.push({
      id: `giveaway-${Date.now()}`,
      title: form.get("title").trim(),
      prize: form.get("prize").trim(),
      description: form.get("description").trim(),
      creatorId: creator.id,
      creatorName: creator.name,
      status: "active",
    });
    saveState();
    backdrop.remove();
    renderGiveaways();
  });
}

function visibleTickets() {
  const user = currentUser();
  if (canReadTickets(user)) return state.tickets;
  return state.tickets.filter((ticket) => ticket.ownerId === user.id);
}

function renderTickets() {
  const user = currentUser();
  const tickets = visibleTickets();
  document.querySelector("#main").innerHTML = `
    <div class="header">
      <h1>${canReadTickets(user) ? "All tickets" : "My tickets"}</h1>
      <button class="primary" data-action="new-ticket">New ticket</button>
    </div>
    <div class="grid">
      ${tickets.length ? tickets.map(ticketCard).join("") : '<div class="empty">No tickets yet.</div>'}
    </div>
  `;

  document.querySelector("[data-action='new-ticket']").addEventListener("click", renderNewTicket);
  document.querySelectorAll("[data-ticket]").forEach((card) => {
    card.addEventListener("click", () => renderTicket(card.dataset.ticket));
  });
}

function ticketCard(ticket) {
  const owner = state.users.find((user) => user.id === ticket.ownerId);
  const typeLabel = ticket.type === "giveaway" ? "Giveaway claim" : "Support";
  return `
    <article class="card ticket-card" data-ticket="${ticket.id}">
      <div class="card-head">
        <h3>${escapeHtml(ticket.title)}</h3>
        <span class="badge ${ticket.type === "support" ? "support" : ""}">${typeLabel}</span>
      </div>
      <p>${escapeHtml(ticket.description)}</p>
      <div class="row">
        <span>${escapeHtml(owner?.name || "Unknown member")}</span>
        <span class="badge ${ticket.status === "closed" ? "closed" : ""}">${escapeHtml(ticket.status)}</span>
      </div>
    </article>
  `;
}

function renderNewTicket() {
  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";
  backdrop.innerHTML = `
    <form class="card modal" id="new-ticket-form">
      <div class="card-head">
        <h2>Create ticket</h2>
        <button type="button" class="secondary" data-close>Close</button>
      </div>
      <div class="field">
        <label for="ticket-type">Ticket type</label>
        <select id="ticket-type" name="type">
          <option value="giveaway">Giveaway prize claim</option>
          <option value="support">Support</option>
        </select>
      </div>
      <div class="field">
        <label for="ticket-title">Title</label>
        <input id="ticket-title" name="title" required maxlength="70" placeholder="Short summary" />
      </div>
      <div class="field">
        <label for="ticket-description">Details</label>
        <textarea id="ticket-description" name="description" required maxlength="1000" placeholder="Explain what you need help with"></textarea>
      </div>
      <button class="primary" type="submit">Submit ticket</button>
    </form>
  `;
  document.body.appendChild(backdrop);
  backdrop.querySelector("[data-close]").addEventListener("click", () => backdrop.remove());
  backdrop.addEventListener("click", (event) => {
    if (event.target === backdrop) backdrop.remove();
  });
  backdrop.querySelector("#new-ticket-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const ticket = {
      id: `ticket-${Date.now()}`,
      type: form.get("type"),
      title: form.get("title").trim(),
      description: form.get("description").trim(),
      ownerId: currentUser().id,
      status: "open",
      messages: [{ authorId: currentUser().id, text: form.get("description").trim() }],
    };
    state.tickets.unshift(ticket);
    saveState();
    backdrop.remove();
    renderTickets();
  });
}

function renderTicket(ticketId) {
  const ticket = state.tickets.find((item) => item.id === ticketId);
  const user = currentUser();
  if (!ticket || (ticket.ownerId !== user.id && !canReadTickets(user))) {
    renderTickets();
    return;
  }

  const owner = state.users.find((item) => item.id === ticket.ownerId);
  document.querySelector("#main").innerHTML = `
    <div class="header">
      <div>
        <button class="secondary" data-action="back">Back</button>
        <h1 style="margin-top: 12px">${escapeHtml(ticket.title)}</h1>
      </div>
      ${canReadTickets(user) ? `<button class="danger" data-action="close">${ticket.status === "open" ? "Close ticket" : "Reopen ticket"}</button>` : ""}
    </div>
    <div class="card">
      <div class="card-head">
        <strong>${escapeHtml(owner?.name || "Unknown member")}</strong>
        <span class="badge ${ticket.type === "support" ? "support" : ""}">${ticket.type === "giveaway" ? "Giveaway claim" : "Support"}</span>
      </div>
      <div class="messages">
        ${ticket.messages.map((message) => {
          const author = state.users.find((item) => item.id === message.authorId);
          return `
            <div class="message ${message.authorId === user.id ? "mine" : ""}">
              <div class="message-meta">${escapeHtml(author?.name || "Unknown")} · ${escapeHtml(author?.role || "")}</div>
              ${escapeHtml(message.text)}
            </div>
          `;
        }).join("")}
      </div>
      ${ticket.status === "open" ? `
        <form id="reply-form">
          <div class="field">
            <label for="reply">Reply</label>
            <textarea id="reply" name="reply" required maxlength="1000"></textarea>
          </div>
          <button class="primary" type="submit">Send reply</button>
        </form>
      ` : '<p>This ticket is closed.</p>'}
    </div>
  `;

  document.querySelector("[data-action='back']").addEventListener("click", renderTickets);
  const closeButton = document.querySelector("[data-action='close']");
  if (closeButton) {
    closeButton.addEventListener("click", () => {
      ticket.status = ticket.status === "open" ? "closed" : "open";
      saveState();
      renderTicket(ticketId);
    });
  }
  const replyForm = document.querySelector("#reply-form");
  if (replyForm) {
    replyForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const reply = new FormData(event.currentTarget).get("reply").trim();
      if (!reply) return;
      ticket.messages.push({ authorId: user.id, text: reply });
      saveState();
      renderTicket(ticketId);
    });
  }
}

function renderAdmin() {
  const user = currentUser();
  if (!canReadTickets(user)) return renderTickets();
  const openCount = state.tickets.filter((ticket) => ticket.status === "open").length;
  document.querySelector("#main").innerHTML = `
    <div class="header">
      <h1>Staff Panel</h1>
    </div>
    <div class="grid">
      <div class="card">
        <h2>${openCount}</h2>
        <p>Open tickets</p>
      </div>
      <div class="card">
        <h2>${state.tickets.length}</h2>
        <p>Total tickets</p>
      </div>
      <div class="card">
        <h3>Ticket access</h3>
        <p>Owners and admins can read and reply to all tickets. Normal members can only view their own.</p>
      </div>
    </div>
  `;
}

function renderRanks() {
  if (currentUser()?.role !== "owner") return renderTickets();
  document.querySelector("#main").innerHTML = `
    <div class="header">
      <h1>Rank management</h1>
    </div>
    <div class="card">
      <div class="table">
        ${state.users.map((user) => `
          <div class="table-row">
            <div class="rank-user">
              <span class="rank-avatar">${escapeHtml(user.name.slice(0, 1).toUpperCase())}</span>
              <span class="rank-user-details">
                <strong>${escapeHtml(user.name)}</strong>
                <span class="role role-${escapeHtml(user.role)}">${escapeHtml(user.role)}</span>
              </span>
            </div>
            ${user.id === "owner" ? '<span class="rank-locked">Server owner</span>' : `
              <select data-user-role="${user.id}">
                <option value="normal" ${user.role === "normal" ? "selected" : ""}>Normal member</option>
                <option value="admin" ${user.role === "admin" ? "selected" : ""}>Admin</option>
                <option value="owner" ${user.role === "owner" ? "selected" : ""}>Owner</option>
              </select>
            `}
          </div>
        `).join("")}
      </div>
    </div>
  `;

  document.querySelectorAll("[data-user-role]").forEach((select) => {
    select.addEventListener("change", () => {
      const user = state.users.find((item) => item.id === select.dataset.userRole);
      if (user) {
        if (user.id === currentUser().id) {
          select.value = user.role;
          return;
        }
        user.role = select.value;
        saveState();
        renderRanks();
      }
    });
  });
}

app();
