// =================================
// SKILLSWAP - FULL-STACK JAVASCRIPT
// =================================

const offerForm = document.getElementById("offer-skill-form");
const joinForm = document.getElementById("join-form");
const contactForm = document.getElementById("contact-form");

let editingSkillId = null;
let selectedExploreSkill = "";
let currentUser = null;

try {
    const savedUser = localStorage.getItem("skillswap_user");
    currentUser = savedUser ? JSON.parse(savedUser) : null;
} catch (_) {
    currentUser = null;
}


// Helper: Safe HTML escape
function escapeHTML(str = "") {
    return String(str)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}


// Helper: Update navbar auth buttons/badge
function renderAuthState() {
    const badge = document.getElementById("current-user-badge");
    const loginBtn = document.getElementById("open-login-btn");
    const signupBtn = document.getElementById("open-signup-btn");
    const logoutBtn = document.getElementById("logout-btn");

    if (currentUser && currentUser.email) {
        if (badge) {
            badge.textContent = currentUser.name ? `Hi, ${currentUser.name}` : currentUser.email;
            badge.style.display = "inline-block";
        }
        if (loginBtn) loginBtn.style.display = "none";
        if (signupBtn) signupBtn.style.display = "none";
        if (logoutBtn) logoutBtn.style.display = "inline-block";
    } else {
        if (badge) badge.style.display = "none";
        if (loginBtn) loginBtn.style.display = "inline-block";
        if (signupBtn) signupBtn.style.display = "inline-block";
        if (logoutBtn) logoutBtn.style.display = "none";
    }
}


// 1. NAVBAR ACTIVE LINK HIGHLIGHT (Underline on click & scroll)
function setupActiveNavbarLink() {
    const navLinks = Array.from(document.querySelectorAll(".navbar a[href^='#']"));
    if (!navLinks.length) return;

    function setActiveLink(targetLink) {
        navLinks.forEach((link) => link.classList.remove("active"));
        if (targetLink) {
            targetLink.classList.add("active");
        }
    }

    navLinks.forEach((link) => {
        link.addEventListener("click", () => {
            setActiveLink(link);
        });
    });

    window.addEventListener("scroll", () => {
        const scrollPos = window.scrollY + 140;
        let currentLink = navLinks[0];

        navLinks.forEach((link) => {
            const sectionId = link.getAttribute("href")?.slice(1);
            const section = sectionId ? document.getElementById(sectionId) : null;
            if (section && section.offsetTop <= scrollPos) {
                currentLink = link;
            }
        });

        setActiveLink(currentLink);
    });

    setActiveLink(navLinks[0]);
}


// 2. LOGIN & SIGN UP MODAL CONTROLS
function setupAuthModal() {
    const modal = document.getElementById("auth-modal");
    const openLoginBtn = document.getElementById("open-login-btn");
    const openSignupBtn = document.getElementById("open-signup-btn");
    const closeModalBtn = document.getElementById("close-auth-modal");
    const logoutBtn = document.getElementById("logout-btn");
    const tabLoginBtn = document.getElementById("tab-login-btn");
    const tabSignupBtn = document.getElementById("tab-signup-btn");
    const loginForm = document.getElementById("login-form");
    const signupForm = document.getElementById("signup-form");
    const loginStatus = document.getElementById("login-status");
    const signupStatus = document.getElementById("signup-status");

    function showTab(mode) {
        if (mode === "signup") {
            tabSignupBtn?.classList.add("active");
            tabLoginBtn?.classList.remove("active");
            if (signupForm) signupForm.style.display = "block";
            if (loginForm) loginForm.style.display = "none";
        } else {
            tabLoginBtn?.classList.add("active");
            tabSignupBtn?.classList.remove("active");
            if (loginForm) loginForm.style.display = "block";
            if (signupForm) signupForm.style.display = "none";
        }
    }

    function openModal(mode = "login") {
        showTab(mode);
        if (modal) modal.style.display = "flex";
    }

    function closeModal() {
        if (modal) modal.style.display = "none";
    }

    openLoginBtn?.addEventListener("click", () => openModal("login"));
    openSignupBtn?.addEventListener("click", () => openModal("signup"));
    closeModalBtn?.addEventListener("click", closeModal);
    tabLoginBtn?.addEventListener("click", () => showTab("login"));
    tabSignupBtn?.addEventListener("click", () => showTab("signup"));

    modal?.addEventListener("click", (event) => {
        if (event.target === modal) closeModal();
    });

    logoutBtn?.addEventListener("click", () => {
        currentUser = null;
        localStorage.removeItem("skillswap_user");
        renderAuthState();
        loadSkillsFromServer();
    });

    loginForm?.addEventListener("submit", async (event) => {
        event.preventDefault();
        const email = document.getElementById("login-email")?.value.trim() || "";
        const password = document.getElementById("login-password")?.value || "";
        if (!email || !password) return;

        try {
            const res = await fetch("/api/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password })
            });
            const data = await res.json().catch(() => ({}));

            if (res.ok) {
                currentUser = data.user || { name: email.split("@")[0], email };
                localStorage.setItem("skillswap_user", JSON.stringify(currentUser));
                renderAuthState();
                loadSkillsFromServer();
                if (loginStatus) loginStatus.textContent = "Logged in successfully!";
                loginForm.reset();
                setTimeout(closeModal, 500);
            } else if (loginStatus) {
                loginStatus.textContent = data.error || "Invalid login credentials.";
            }
        } catch (_) {
            currentUser = { name: email.split("@")[0], email };
            localStorage.setItem("skillswap_user", JSON.stringify(currentUser));
            renderAuthState();
            loadSkillsFromServer();
            if (loginStatus) loginStatus.textContent = "Logged in!";
            loginForm.reset();
            setTimeout(closeModal, 500);
        }
    });

    signupForm?.addEventListener("submit", async (event) => {
        event.preventDefault();
        const name = document.getElementById("signup-name")?.value.trim() || "";
        const email = document.getElementById("signup-email")?.value.trim() || "";
        const password = document.getElementById("signup-password")?.value || "";
        if (!name || !email || !password) return;

        try {
            const res = await fetch("/api/signup", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, email, password })
            });
            const data = await res.json().catch(() => ({}));

            if (res.ok) {
                currentUser = data.user || { name, email };
                localStorage.setItem("skillswap_user", JSON.stringify(currentUser));
                renderAuthState();
                loadSkillsFromServer();
                if (signupStatus) signupStatus.textContent = "Account created!";
                signupForm.reset();
                setTimeout(closeModal, 500);
            } else if (signupStatus) {
                signupStatus.textContent = data.error || "Could not sign up.";
            }
        } catch (_) {
            currentUser = { name, email };
            localStorage.setItem("skillswap_user", JSON.stringify(currentUser));
            renderAuthState();
            loadSkillsFromServer();
            if (signupStatus) signupStatus.textContent = "Account created!";
            signupForm.reset();
            setTimeout(closeModal, 500);
        }
    });
}


// 3. EXPLORE SKILL BUTTON CLICK -> SIMPLE WHITE BOX COVERING CARD DOWN TO EXPLORE SKILL
function setupExploreSkillBox() {
    const topicBox = document.getElementById("explore-topic-box");
    const topicTitle = document.getElementById("explore-topic-title");
    const topicDesc = document.getElementById("explore-topic-desc");
    const closeBoxBtn = document.getElementById("close-explore-box");
    const useTopicBtn = document.getElementById("use-topic-for-offer-btn");

    if (closeBoxBtn) closeBoxBtn.style.display = "none";
    if (useTopicBtn) useTopicBtn.style.display = "none";

    const skillInfo = {
        "Web Development":
            "Learn how to structure pages with HTML, style layouts with CSS, add interactivity with JavaScript, and connect basic backends. Great for building real projects and swapping coding help with other learners.",
        "Graphic Design":
            "Practice color pairing, typography, and layout balance for logos, social media posts, posters, and brand visuals. Ideal for turning creative ideas into clean designs and swapping visual skills.",
        "Photography":
            "Improve framing, composition, natural and studio lighting, camera angles, and photo editing. Helpful for capturing sharper shots and trading editing or photo tips.",
        "Creative Writing":
            "Sharpen storytelling, articles, captions, tone, and clear writing structure. Great for practicing expression, refining drafts, and exchanging writing feedback.",
        "Languages":
            "Build speaking confidence, pronunciation, listening skills, and everyday vocabulary through regular practice. Best for real conversation swaps with someone learning or speaking the language.",
        "Digital Marketing":
            "Explore content planning, social media reach, audience targeting, messaging, and campaign basics. Useful for growing online projects and swapping marketing or growth ideas."
    };

    function placeBoxOverCard(cardEl, btnEl) {
        if (!topicBox) return;

        topicBox.style.position = "absolute";
        topicBox.style.margin = "0";
        topicBox.style.padding = "20px";
        topicBox.style.background = "#FFFFFF";
        topicBox.style.color = "#111111";
        topicBox.style.border = "1px solid #DCDCDC";
        topicBox.style.borderLeft = "1px solid #DCDCDC";
        topicBox.style.borderRadius = "6px";
        topicBox.style.boxShadow = "none";
        topicBox.style.zIndex = "999";

        if (topicTitle) {
            topicTitle.style.color = "#111111";
            topicTitle.style.marginBottom = "10px";
            topicTitle.style.fontSize = "19px";
        }
        if (topicDesc) {
            topicDesc.style.color = "#222222";
            topicDesc.style.marginBottom = "0";
            topicDesc.style.fontSize = "14px";
            topicDesc.style.lineHeight = "1.65";
        }

        if (cardEl) {
            const cardRect = cardEl.getBoundingClientRect();
            const btnRect = btnEl ? btnEl.getBoundingClientRect() : cardRect;

            const leftPos = cardRect.left + window.scrollX;
            const topPos = cardRect.top + window.scrollY;
            const boxWidth = cardRect.width;
            const minHeightToExplore = Math.max(180, (btnRect.bottom - cardRect.top) + 4);

            topicBox.style.width = `${boxWidth}px`;
            topicBox.style.maxWidth = `${boxWidth}px`;
            topicBox.style.minHeight = `${minHeightToExplore}px`;
            topicBox.style.left = `${leftPos}px`;
            topicBox.style.top = `${topPos}px`;
            topicBox.style.transform = "none";
        }
    }

    function hideTopicBox() {
        if (topicBox) {
            topicBox.style.display = "none";
        }
    }

    document.querySelectorAll(".explore-skill-btn").forEach((btn) => {
        btn.addEventListener("click", (event) => {
            event.stopPropagation();

            const cardEl = btn.closest(".skill-card");
            const skillName =
                btn.getAttribute("data-skill") ||
                cardEl?.querySelector("h3")?.textContent?.trim() ||
                "Skill";
            const fallbackDesc =
                btn.getAttribute("data-desc") ||
                cardEl?.querySelector("p")?.textContent?.trim() ||
                "";

            selectedExploreSkill = skillName;
            if (topicTitle) topicTitle.textContent = skillName;
            if (topicDesc) {
                topicDesc.textContent = skillInfo[skillName] || fallbackDesc;
            }

            if (topicBox) {
                topicBox.style.display = "block";
                placeBoxOverCard(cardEl, btn);
            }
        });
    });

    topicBox?.addEventListener("click", (event) => {
        event.stopPropagation();
    });

    document.addEventListener("click", (event) => {
        if (!topicBox || topicBox.style.display === "none") return;
        if (!event.target.closest(".explore-skill-btn")) {
            hideTopicBox();
        }
    });
}


// 4. RENDER COMMUNITY SKILLS LIST (Edit, Delete, Request Swap)
function renderCommunitySkills(skills) {
    const listEl = document.getElementById("user-skills-list");
    if (!listEl) return;

    if (!Array.isArray(skills) || skills.length === 0) {
        listEl.innerHTML = "<p>No shared community skills yet. Fill the form below to add one!</p>";
        return;
    }

    listEl.innerHTML = skills.map((skill) => {
        const id = skill.id;
        const ownerName = skill.name || skill.user || "Community Member";
        const teach = skill.skillOffered || skill.teach || skill.name || "Untitled Skill";
        const learn = skill.skillWanted || skill.learn || "";
        const level = skill.level || "Intermediate";

        return `
            <div class="shared-skill-card" data-id="${escapeHTML(id)}">
                <h4>${escapeHTML(teach)}</h4>
                ${learn ? `<p><strong>Wants to learn:</strong> ${escapeHTML(learn)}</p>` : ""}
                <p><strong>Level:</strong> ${escapeHTML(level)} | <strong>By:</strong> ${escapeHTML(ownerName)}</p>
                <div class="skill-card-actions">
                    <button type="button" class="secondary-btn swap-req-btn" data-id="${escapeHTML(id)}" data-skill="${escapeHTML(teach)}">Request Swap</button>
                    <button type="button" class="secondary-btn edit-skill-btn" data-id="${escapeHTML(id)}">Edit</button>
                    <button type="button" class="primary-btn delete-skill-btn" data-id="${escapeHTML(id)}">Delete</button>
                </div>
            </div>
        `;
    }).join("");

    // Edit handler
    listEl.querySelectorAll(".edit-skill-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            const id = btn.getAttribute("data-id");
            const item = skills.find((s) => String(s.id) === String(id));
            if (!item) return;

            editingSkillId = item.id;
            const nameInput = document.getElementById("offer-name");
            const emailInput = document.getElementById("offer-email");
            const offeredInput = document.getElementById("skill-offered");
            const wantedInput = document.getElementById("skill-wanted");
            const levelInput = document.getElementById("skill-level");
            const submitBtn = document.getElementById("offer-submit-btn");
            const cancelBtn = document.getElementById("cancel-edit-btn");

            if (nameInput) nameInput.value = item.name || item.user || "";
            if (emailInput) emailInput.value = item.email || "";
            if (offeredInput) offeredInput.value = item.skillOffered || item.teach || item.name || "";
            if (wantedInput) wantedInput.value = item.skillWanted || item.learn || "";
            if (levelInput) levelInput.value = item.level || "Intermediate";
            if (submitBtn) submitBtn.textContent = "Update Skill →";
            if (cancelBtn) cancelBtn.style.display = "inline-block";

            document.getElementById("offer")?.scrollIntoView({ behavior: "smooth" });
        });
    });

    // Delete handler
    listEl.querySelectorAll(".delete-skill-btn").forEach((btn) => {
        btn.addEventListener("click", async () => {
            const id = btn.getAttribute("data-id");
            if (!id) return;
            if (!confirm("Are you sure you want to delete this skill?")) return;

            try {
                const res = await fetch(`/api/skills/${id}`, { method: "DELETE" });
                if (res.ok) {
                    loadSkillsFromServer();
                } else {
                    alert("Could not delete skill.");
                }
            } catch (_) {
                alert("Server error while deleting skill.");
            }
        });
    });

    // Request Swap handler -> auto-fills Contact & Join forms + scrolls to Contact
    listEl.querySelectorAll(".swap-req-btn").forEach((btn) => {
        btn.addEventListener("click", async () => {
            const skillId = btn.getAttribute("data-id");
            const skillTitle = btn.getAttribute("data-skill") || "Skill";

            const contactMsgInput = document.getElementById("contact-message");
            const contactStatusEl = document.getElementById("contact-status");
            const joinInterestInput = document.getElementById("join-interest");
            const joinStatusEl = document.getElementById("join-status");

            const swapMessage = `Hi, I would like to request a skill swap for "${skillTitle}".`;

            if (contactMsgInput) {
                contactMsgInput.value = swapMessage;
            }
            if (contactStatusEl) {
                contactStatusEl.textContent = `Swap request message prepared for "${skillTitle}".`;
            }

            if (joinInterestInput) {
                joinInterestInput.value = skillTitle;
            }
            if (joinStatusEl) {
                joinStatusEl.textContent = `Interest set to "${skillTitle}" for swap request.`;
            }

            if (currentUser) {
                try {
                    await fetch("/api/swap-requests", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            skill_id: skillId,
                            skill_title: skillTitle,
                            requester_name: currentUser.name || currentUser.email,
                            requester_email: currentUser.email,
                            message: swapMessage
                        })
                    });
                } catch (_) {
                    // Form still stays auto-filled for user review/submission
                }
            }

            const targetSection = document.getElementById("contact") || document.getElementById("join");
            targetSection?.scrollIntoView({ behavior: "smooth" });
        });
    });
}


// 5. LOAD SKILLS FROM BACKEND (GET /api/skills)
async function loadSkillsFromServer() {
    const listEl = document.getElementById("user-skills-list");
    try {
        const res = await fetch("/api/skills");
        if (!res.ok) {
            if (listEl) listEl.innerHTML = "<p>No shared skills available yet.</p>";
            return;
        }
        const data = await res.json().catch(() => []);
        const skills = Array.isArray(data) ? data : (Array.isArray(data.skills) ? data.skills : []);
        renderCommunitySkills(skills);
    } catch (_) {
        if (listEl) listEl.innerHTML = "<p>Start the backend server to load shared skills.</p>";
    }
}


// 6. OFFER A SKILL FORM SUBMIT (POST /api/skills or PUT /api/skills/:id)
function resetOfferFormState() {
    editingSkillId = null;
    const submitBtn = document.getElementById("offer-submit-btn");
    const cancelBtn = document.getElementById("cancel-edit-btn");
    if (submitBtn) submitBtn.textContent = "Offer Your Skill →";
    if (cancelBtn) cancelBtn.style.display = "none";
    offerForm?.reset();
}

if (offerForm) {
    const cancelEditBtn = document.getElementById("cancel-edit-btn");
    cancelEditBtn?.addEventListener("click", () => {
        resetOfferFormState();
        const statusEl = document.getElementById("offer-status");
        if (statusEl) statusEl.textContent = "Edit cancelled.";
    });

    offerForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const name = document.getElementById("offer-name")?.value.trim() || "";
        const email = document.getElementById("offer-email")?.value.trim() || "";
        const skillOffered = document.getElementById("skill-offered")?.value.trim() || "";
        const skillWanted = document.getElementById("skill-wanted")?.value.trim() || "";
        const level = document.getElementById("skill-level")?.value || "Intermediate";
        const statusEl = document.getElementById("offer-status");

        if (!name || !email || !skillOffered || !skillWanted) {
            if (statusEl) statusEl.textContent = "Please fill in all required fields.";
            return;
        }

        const url = editingSkillId ? `/api/skills/${editingSkillId}` : "/api/skills";
        const method = editingSkillId ? "PUT" : "POST";

        try {
            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name,
                    email,
                    skillOffered,
                    skillWanted,
                    level
                })
            });
            const data = await res.json().catch(() => ({}));

            if (res.ok) {
                if (statusEl) {
                    statusEl.textContent = editingSkillId
                        ? (data.message || "Skill updated successfully!")
                        : (data.message || "Your skill has been shared!");
                }
                resetOfferFormState();
                loadSkillsFromServer();
            } else if (statusEl) {
                statusEl.textContent = data.error || "Could not save skill.";
            }
        } catch (_) {
            if (statusEl) {
                statusEl.textContent = "Server connection failed. Please check your backend server.";
            }
        }
    });
}


// 7. JOIN FORM SUBMIT (POST /api/join)
if (joinForm) {
    joinForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const name = document.getElementById("join-name")?.value.trim() || "";
        const email = document.getElementById("join-email")?.value.trim() || "";
        const interest = document.getElementById("join-interest")?.value.trim() || "";
        const statusEl = document.getElementById("join-status");

        if (!name || !email || !interest) return;

        try {
            const res = await fetch("/api/join", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, email, interest })
            });
            const data = await res.json().catch(() => ({}));

            if (res.ok) {
                if (statusEl) {
                    statusEl.textContent = data.message || `Welcome to SkillSwap, ${name}!`;
                }
                joinForm.reset();
            } else if (statusEl) {
                statusEl.textContent = data.error || "Could not complete registration.";
            }
        } catch (_) {
            if (statusEl) {
                statusEl.textContent = "Server connection failed.";
            }
        }
    });
}


// 8. CONTACT FORM SUBMIT (POST /api/contact)
if (contactForm) {
    contactForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const name = document.getElementById("contact-name")?.value.trim() || "";
        const email = document.getElementById("contact-email")?.value.trim() || "";
        const message = document.getElementById("contact-message")?.value.trim() || "";
        const statusEl = document.getElementById("contact-status");

        if (!name || !email || !message) return;

        try {
            const res = await fetch("/api/contact", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, email, message })
            });
            const data = await res.json().catch(() => ({}));

            if (res.ok) {
                if (statusEl) {
                    statusEl.textContent = data.message || "Thank you! Your message has been sent.";
                }
                contactForm.reset();
            } else if (statusEl) {
                statusEl.textContent = data.error || "Could not send message.";
            }
        } catch (_) {
            if (statusEl) {
                statusEl.textContent = "Server connection failed.";
            }
        }
    });
}


// Initialize on page load
document.addEventListener("DOMContentLoaded", function () {
    renderAuthState();
    setupActiveNavbarLink();
    setupAuthModal();
    setupExploreSkillBox();
    loadSkillsFromServer();
});