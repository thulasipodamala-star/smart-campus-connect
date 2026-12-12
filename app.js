// Frontend demo only. Replace these localStorage helpers with API calls when a backend is added.
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const STORAGE = {
  users: "campus-connect-users",
  session: "campus-connect-session",
  posts: "campus-connect-posts",
  projects: "campus-connect-projects",
  resources: "campus-connect-resources",
  events: "campus-connect-events",
  rsvps: "campus-connect-rsvps",
  connections: "campus-connect-connections",
  mentorship: "campus-connect-mentorship-requests",
  careerAdvice: "campus-connect-career-advice",
  assistantChats: "campus-connect-assistant-chats"
};

const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[character]);

const engineeringDepartments = [
  "Computer Science and Engineering (CSE)",
  "Artificial Intelligence and Machine Learning (CSE-AIML)",
  "Data Science (CSE-DS)",
  "Artificial Intelligence and Data Science (AI & DS)",
  "Electronics and Communication Engineering (ECE)",
  "Electrical and Electronics Engineering (EEE)",
  "Mechanical Engineering",
  "Civil Engineering"
];
const departmentOptionMarkup = engineeringDepartments
  .map((department) => `<option value="${escapeHTML(department)}">${escapeHTML(department)}</option>`)
  .join("");
const setDepartmentOptions = (selector, prompt, promptValue = "") => {
  const select = $(selector);
  const previous = select.value;
  select.innerHTML = `<option value="${escapeHTML(promptValue)}">${escapeHTML(prompt)}</option>${departmentOptionMarkup}`;
  select.value = engineeringDepartments.includes(previous) ? previous : promptValue;
};

const toast = (message) => {
  const element = $("#toast");
  element.textContent = message;
  element.classList.add("show");
  window.clearTimeout(toast.timer);
  toast.timer = window.setTimeout(() => element.classList.remove("show"), 2800);
};

const readStored = (key, fallback) => {
  try {
    const stored = localStorage.getItem(key);
    return stored === null ? fallback : JSON.parse(stored);
  } catch (error) {
    console.error(`Could not read ${key} from localStorage.`, error);
    toast("Saved demo data could not be read. Check browser storage and reload.");
    return fallback;
  }
};

const writeStored = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error(`Could not save ${key} to localStorage.`, error);
    toast("Could not save your changes. Browser storage may be full or unavailable.");
    return false;
  }
};

const openModal = (modal) => {
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");
  const firstInput = $("input:not(.hidden), select:not(.hidden), textarea", modal);
  if (firstInput) window.setTimeout(() => firstInput.focus(), 30);
};

const closeModal = (modal) => {
  if (!modal) return;
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  if (!$(".modal-backdrop.open")) document.body.classList.remove("modal-open");
};

const showInfo = (title, message, eyebrow = "CAMPUS CONNECT") => {
  $("#infoTitle").textContent = title;
  $("#infoMessage").textContent = message;
  $("#infoEyebrow").textContent = eyebrow;
  openModal($("#infoModal"));
};

const showFormMessage = (element, message, type = "error") => {
  element.textContent = message;
  element.classList.toggle("is-error", type === "error");
  element.classList.toggle("is-success", type === "success");
};

const formatTimestamp = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Just now";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date);
};

// Keep the mobile menu and its expanded state in sync.
const menuToggle = $("#menuToggle");
const mainNav = $("#mainNav");
menuToggle.addEventListener("click", () => {
  const isOpen = mainNav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
  menuToggle.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
});

$$(".nav-link, .main-nav a").forEach((link) => {
  link.addEventListener("click", () => {
    mainNav.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation");
  });
});

const authModal = $("#authModal");
let authMode = "login";
let currentStudent = readStored(STORAGE.session, null);
if (!currentStudent || typeof currentStudent !== "object" || Array.isArray(currentStudent)) {
  currentStudent = null;
} else {
  currentStudent = {
    id: String(currentStudent.id || currentStudent.email || ""),
    name: String(currentStudent.name || ""),
    email: String(currentStudent.email || ""),
    department: String(currentStudent.department || ""),
    year: String(currentStudent.year || ""),
    skills: Array.isArray(currentStudent.skills) ? currentStudent.skills : [],
    role: "student"
  };
  writeStored(STORAGE.session, currentStudent);
}
let students = readStored(STORAGE.users, []);
if (!Array.isArray(students)) students = [];

const setAuthMode = (mode) => {
  authMode = mode;
  const isRegister = mode === "register";
  $("#authTitle").textContent = isRegister ? "Find your people." : "Welcome back.";
  $("#authSubtitle").textContent = isRegister
    ? "Create your student profile and join the campus conversation."
    : "Log in to pick up where you left off.";
  $("#authSubmit").innerHTML = `${isRegister ? "Create my account" : "Log in"} <span>→</span>`;
  $("#authPassword").autocomplete = isRegister ? "new-password" : "current-password";
  $("#authName").classList.toggle("hidden", !isRegister);
  $("#authDepartment").classList.toggle("hidden", !isRegister);
  $("#authYear").classList.toggle("hidden", !isRegister);
  $("#authSkills").classList.toggle("hidden", !isRegister);
  $("#authName").required = isRegister;
  $("#authDepartment").required = isRegister;
  $("#authYear").required = isRegister;
  $("#authSkills").required = false;
  $("#authMessage").textContent = "";
  $$(".auth-tab").forEach((tab) => tab.classList.toggle("active", tab.dataset.authTab === mode));
};

const renderStudentSession = () => {
  const signedIn = Boolean(currentStudent);
  $$(".header-actions [data-open-auth]").forEach((button) => button.classList.toggle("hidden", signedIn));
  $("#signedInMenu").classList.toggle("hidden", !signedIn);
  $("#dashboardNavLink").classList.toggle("hidden", !signedIn);
  $("#signedInName").textContent = signedIn ? currentStudent.name : "";
  const initials = signedIn ? currentStudent.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() : "";
  $("#signedInAvatar").textContent = initials;
  $("#profileDropdownName").textContent = signedIn ? currentStudent.name : "";
  $("#profileTrigger").setAttribute("aria-label", signedIn ? `Open profile menu for ${currentStudent.name}` : "Open profile menu");
  $("#profileDropdown").classList.add("hidden");
  $("#profileTrigger").setAttribute("aria-expanded", "false");
  renderChatForCurrentUser();
  if (!signedIn) return;

  $("#dashboardWelcomeName").textContent = currentStudent.name.split(" ")[0];
  $("#dashboardStudentName").textContent = currentStudent.name;
  $("#dashboardDepartment").textContent = currentStudent.department || "Department not set";
  $("#dashboardYear").textContent = currentStudent.year || "Academic year not set";
  $("#dashboardAvatar").textContent = initials;
  $("#dashboardProfileAvatar").textContent = initials;
  const skills = Array.isArray(currentStudent.skills) ? currentStudent.skills : [];
  $("#dashboardSkills").innerHTML = skills.length
    ? skills.map((skill) => `<span class="dashboard-skill">${escapeHTML(skill)}</span>`).join("")
    : `<span class="dashboard-no-skills">No skills added yet.</span>`;
  renderPersonalDashboard();
};

$("#profileTrigger").addEventListener("click", () => {
  const dropdown = $("#profileDropdown");
  const isOpen = dropdown.classList.toggle("hidden") === false;
  $("#profileTrigger").setAttribute("aria-expanded", String(isOpen));
});

document.addEventListener("click", (event) => {
  if (event.target.closest(".signed-in-menu")) return;
  $("#profileDropdown").classList.add("hidden");
  $("#profileTrigger").setAttribute("aria-expanded", "false");
});

$$("[data-open-auth]").forEach((button) => {
  button.addEventListener("click", () => {
    setAuthMode(button.dataset.openAuth);
    openModal(authModal);
  });
});

$$("[data-auth-tab]").forEach((tab) => tab.addEventListener("click", () => setAuthMode(tab.dataset.authTab)));

$("#authForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const name = $("#authName").value.trim();
  const email = $("#authEmail").value.trim().toLowerCase();
  const password = $("#authPassword").value;
  const department = $("#authDepartment").value.trim();
  const year = $("#authYear").value;
  const skills = $("#authSkills").value.split(",").map((skill) => skill.trim()).filter(Boolean);
  const message = $("#authMessage");

  if (!$("#authEmail").checkValidity()) return showFormMessage(message, "Enter a valid college email address.");
  if (password.length < 8) return showFormMessage(message, "Use a password with at least 8 characters.");

  if (authMode === "register") {
    if (!name || !department || !year) return showFormMessage(message, "Complete your name, department, and study year.");
    if (students.some((student) => student.email === email)) return showFormMessage(message, "An account with this email already exists. Try logging in.");
    const student = { id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()), name, email, password, department, year, skills, role: "student" };
    const nextStudents = [...students, student];
    if (!writeStored(STORAGE.users, nextStudents)) return showFormMessage(message, "Your account could not be saved. Check browser storage and try again.");
    students = nextStudents;
    currentStudent = { id: student.id, name, email, department, year, skills, role: "student" };
  } else {
    const student = students.find((record) => record.email === email && record.password === password);
    if (!student) return showFormMessage(message, "We couldn't find a matching demo account. Check your details or create an account.");
    currentStudent = { id: student.id, name: student.name, email: student.email, department: student.department, year: student.year, skills: Array.isArray(student.skills) ? student.skills : [], role: "student" };
  }

  if (!writeStored(STORAGE.session, currentStudent)) {
    currentStudent = null;
    return showFormMessage(message, "Your demo session could not be saved. Check browser storage and try again.");
  }
  closeModal(authModal);
  $("#authForm").reset();
  renderStudentSession();
  renderProjects();
  renderResources();
  renderEvents();
  renderAlumniModule();
  navigateToPage("studentDashboard");
  toast(`Welcome, ${currentStudent.name.split(" ")[0]}!`);
});

$("#logoutButton").addEventListener("click", () => {
  try {
    localStorage.removeItem(STORAGE.session);
    currentStudent = null;
    renderStudentSession();
    renderProjects();
    renderResources();
    renderEvents();
    renderAlumniModule();
    renderRoute();
    toast("You have logged out of this demo.");
  } catch (error) {
    console.error("Could not clear the demo session.", error);
    toast("Could not log out. Check browser storage permissions.");
  }
});

$$("[data-close-modal]").forEach((button) => button.addEventListener("click", () => closeModal(button.closest(".modal-backdrop"))));
$$(".modal-backdrop").forEach((modal) => {
  modal.addEventListener("click", (event) => {
    if (event.target === modal) closeModal(modal);
  });
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  $$(".modal-backdrop.open").forEach(closeModal);
  closeChat();
  $("#profileDropdown").classList.add("hidden");
  $("#profileTrigger").setAttribute("aria-expanded", "false");
  mainNav.classList.remove("open");
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "Open navigation");
});

// The forum keeps discussion content and interactions in localStorage for this demo.
const discussionCategories = ["Java", "Python", "AI/ML", "Web Development", "Projects", "General"];
const seedPosts = [
  { id: "seed-1", name: "Priya S.", initials: "PS", title: "Starting a Data Structures study group", description: "Anyone else taking Data Structures this semester? Looking to start a tiny study group before midterms 👀", category: "Java", postedAt: new Date(Date.now() - 12 * 60000).toISOString(), comments: [{ name: "Mina", text: "I’m in!" }, { name: "Leo", text: "What days work for everyone?" }, { name: "Priya S.", text: "Thinking Tuesday afternoon." }, { name: "Sam", text: "Count me in too." }], likes: 4, likedBy: [] },
  { id: "seed-2", name: "Noah B.", initials: "NB", title: "Open studio this Friday", description: "The ceramics club still has a few spots for Friday’s open studio. Absolutely beginner-friendly!", category: "General", postedAt: new Date(Date.now() - 38 * 60000).toISOString(), comments: [{ name: "Ava M.", text: "Do we need to bring anything?" }, { name: "Noah B.", text: "Just yourself—we have supplies!" }], likes: 2, likedBy: [] },
  { id: "seed-3", name: "Ava M.", initials: "AM", title: "Free coffee in the design studio", description: "Shoutout to whoever left free coffee in the design studio. You made a very long Tuesday better ☕", category: "Projects", postedAt: new Date(Date.now() - 60 * 60000).toISOString(), comments: [{ name: "Jo", text: "The real campus hero." }, { name: "Maya", text: "Paying it forward next week!" }, { name: "Ava M.", text: "You’re all lovely." }, { name: "Kim", text: "Coffee for the win." }, { name: "Rae", text: "Was it the studio on 2?" }, { name: "Ava M.", text: "Yep, that one!" }, { name: "Alex", text: "Thanks for the heads up." }], likes: 7, likedBy: [] }
];
let discussions = readStored(STORAGE.posts, seedPosts);
if (!Array.isArray(discussions)) discussions = seedPosts;
// Convert earlier one-line demo discussions into the new forum post shape.
discussions = discussions.map((post) => {
  const description = String(post.description || post.text || "");
  const firstLine = String(post.title || description).split(/[.!?]/)[0].trim();
  return {
    ...post,
    title: post.title || (firstLine.length > 80 ? `${firstLine.slice(0, 77)}...` : firstLine) || "Campus discussion",
    description,
    category: discussionCategories.includes(post.category) ? post.category : "General",
    authorId: post.authorId || null,
    comments: Array.isArray(post.comments) ? post.comments : [],
    likes: Math.max(0, Number(post.likes) || 0),
    likedBy: Array.isArray(post.likedBy)
      ? post.likedBy
      : (post.liked && currentStudent ? [currentStudent.id || currentStudent.email] : [])
  };
});

const expandedDiscussionIds = new Set();
const getStudentId = () => currentStudent && (currentStudent.id || currentStudent.email);
const getStudentInitials = (name) => name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
const requireStudent = (action) => {
  if (currentStudent) return true;
  toast(`Log in to ${action}.`);
  setAuthMode("login");
  openModal(authModal);
  return false;
};
const saveDiscussions = () => writeStored(STORAGE.posts, discussions);

const renderDiscussions = () => {
  const query = $("#discussionSearch").value.trim().toLowerCase();
  const category = $("#discussionCategory").value;
  const matching = discussions
    .filter((post) => category === "all" || post.category === category)
    .filter((post) => `${post.title} ${post.description} ${post.category} ${post.name}`.toLowerCase().includes(query))
    .sort((first, second) => new Date(second.postedAt) - new Date(first.postedAt));
  $("#discussionStatus").textContent = matching.length
    ? `${matching.length} discussion${matching.length === 1 ? "" : "s"} · latest first`
    : "No discussions match your search or category.";
  $("#discussionList").innerHTML = matching.length ? matching.map((post) => {
    const liked = Boolean(getStudentId() && post.likedBy.includes(getStudentId()));
    const canDelete = Boolean(currentStudent && post.authorId && post.authorId === getStudentId());
    const expanded = expandedDiscussionIds.has(post.id);
    return `
      <article class="discussion-item" data-post-id="${escapeHTML(post.id)}">
        <span class="discussion-avatar">${escapeHTML(post.initials || getStudentInitials(post.name || "Student"))}</span>
        <div class="discussion-copy">
          <div class="discussion-title-row"><h4>${escapeHTML(post.title)}</h4><span class="forum-category">${escapeHTML(post.category)}</span></div>
          <p class="discussion-description">${escapeHTML(post.description)}</p>
          <div class="discussion-byline"><strong>${escapeHTML(post.name || "Campus student")}</strong> · <time datetime="${escapeHTML(post.postedAt)}">${escapeHTML(formatTimestamp(post.postedAt))}</time></div>
          <div class="discussion-actions">
            <button type="button" class="reply-toggle" aria-expanded="${expanded}">↩ ${post.comments.length} comment${post.comments.length === 1 ? "" : "s"}</button>
            <button type="button" class="like-toggle" aria-pressed="${liked}">${liked ? "♥" : "♡"} ${post.likes} like${post.likes === 1 ? "" : "s"}</button>
            ${canDelete ? `<button type="button" class="delete-post">Delete post</button>` : ""}
          </div>
          <div class="reply-area${expanded ? "" : " hidden"}">
            ${expanded ? `${post.comments.map((comment) => `<p class="reply-confirmation"><strong>${escapeHTML(comment.name)}:</strong> ${escapeHTML(comment.text)}${comment.postedAt ? ` <time datetime="${escapeHTML(comment.postedAt)}">${escapeHTML(formatTimestamp(comment.postedAt))}</time>` : ""}</p>`).join("")}
            <form class="reply-form"><label class="sr-only" for="comment-${escapeHTML(post.id)}">Write a comment</label><input id="comment-${escapeHTML(post.id)}" type="text" maxlength="300" placeholder="Write a kind comment..." required><button type="submit">Comment</button></form>` : ""}
          </div>
        </div>
      </article>`;
  }).join("") : `<p class="forum-empty">Try another search or choose a different category.</p>`;
};

$("#discussionSearch").addEventListener("input", renderDiscussions);
$("#discussionCategory").addEventListener("change", renderDiscussions);
$("#postForm").addEventListener("submit", (event) => {
  event.preventDefault();
  if (!requireStudent("create a discussion")) return;
  const title = $("#postTitle").value.trim();
  const description = $("#postDescription").value.trim();
  const category = $("#postCategory").value;
  if (!title || !description || !discussionCategories.includes(category)) {
    return toast("Add a title, description, and category before posting.");
  }
  const post = {
    id: `post-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    authorId: getStudentId(),
    name: currentStudent.name,
    initials: getStudentInitials(currentStudent.name),
    title,
    description,
    category,
    postedAt: new Date().toISOString(),
    comments: [],
    likes: 0,
    likedBy: []
  };
  const nextDiscussions = [post, ...discussions];
  if (!writeStored(STORAGE.posts, nextDiscussions)) return;
  discussions = nextDiscussions;
  $("#postForm").reset();
  $("#discussionSearch").value = "";
  $("#discussionCategory").value = "all";
  renderDiscussions();
  renderPersonalDashboard();
  toast("Your discussion has been posted.");
});

$("#discussionList").addEventListener("click", (event) => {
  const item = event.target.closest(".discussion-item");
  if (!item) return;
  const post = discussions.find((entry) => entry.id === item.dataset.postId);
  if (!post) return;
  if (event.target.closest(".reply-toggle")) {
    if (!requireStudent("comment")) return;
    if (expandedDiscussionIds.has(post.id)) expandedDiscussionIds.delete(post.id);
    else expandedDiscussionIds.add(post.id);
    renderDiscussions();
    if (expandedDiscussionIds.has(post.id)) $(`#comment-${CSS.escape(post.id)}`, $("#discussionList")).focus();
    return;
  }
  if (event.target.closest(".like-toggle")) {
    if (!requireStudent("like a discussion")) return;
    const studentId = getStudentId();
    const alreadyLiked = post.likedBy.includes(studentId);
    const nextDiscussions = discussions.map((entry) => entry.id === post.id ? {
      ...entry,
      likedBy: alreadyLiked ? entry.likedBy.filter((id) => id !== studentId) : [...entry.likedBy, studentId],
      likes: Math.max(0, entry.likes + (alreadyLiked ? -1 : 1))
    } : entry);
    if (!writeStored(STORAGE.posts, nextDiscussions)) return;
    discussions = nextDiscussions;
    renderDiscussions();
    return;
  }
  if (event.target.closest(".delete-post")) {
    if (!currentStudent || post.authorId !== getStudentId()) return;
    const nextDiscussions = discussions.filter((entry) => entry.id !== post.id);
    if (!writeStored(STORAGE.posts, nextDiscussions)) return;
    discussions = nextDiscussions;
    expandedDiscussionIds.delete(post.id);
    renderDiscussions();
    renderPersonalDashboard();
    toast("Your discussion was deleted.");
  }
});

$("#discussionList").addEventListener("submit", (event) => {
  if (!event.target.matches(".reply-form")) return;
  event.preventDefault();
  if (!requireStudent("comment")) return;
  const item = event.target.closest(".discussion-item");
  const post = discussions.find((entry) => entry.id === item.dataset.postId);
  const text = $("input", event.target).value.trim();
  if (!post || !text) return;
  const nextDiscussions = discussions.map((entry) => entry.id === post.id ? {
    ...entry,
    comments: [...entry.comments, { authorId: getStudentId(), name: currentStudent.name, text, postedAt: new Date().toISOString() }]
  } : entry);
  if (!writeStored(STORAGE.posts, nextDiscussions)) return;
  discussions = nextDiscussions;
  expandedDiscussionIds.add(post.id);
  renderDiscussions();
  renderPersonalDashboard();
  toast("Your comment has been added.");
});
renderDiscussions();

// Projects retain their original visual language and store student actions locally.
const seedProjects = [
  { id: "project-1", title: "Study Spot — find your focus", description: "A little tool to find the perfect study spot around campus.", category: "Product Design", department: "Computer Science and Engineering (CSE)", technologies: "Figma, Research", author: "Maya Lin", initials: "ML", study: "Interaction Design, '26", visual: "orbit", visualCaption: "DESIGN / 2026", likes: 24 },
  { id: "project-2", title: "Little Green Campus", description: "Helping student clubs turn unused spaces into community gardens.", category: "Sustainability", department: "Civil Engineering", technologies: "Gardening, Community design", author: "Jordan Taylor", initials: "JT", study: "Environmental Science, '27", visual: "plant", likes: 18 },
  { id: "project-3", title: "Campus FM: your student sound", description: "Stories, sounds, and the songs getting us through the semester.", category: "Community", department: "Electronics and Communication Engineering (ECE)", technologies: "Audio, Storytelling", author: "Alex Rivera", initials: "AS", study: "Media Studies, '25", visual: "sound", likes: 31 }
];
let projects = readStored(STORAGE.projects, seedProjects);
if (!Array.isArray(projects)) projects = seedProjects;
projects = projects.map((project, index) => ({
  ...project,
  id: String(project.id || `project-${index}`),
  title: String(project.title || "Untitled project"),
  description: String(project.description || ""),
  category: String(project.category || "General"),
  department: String(project.department || ""),
  technologies: String(project.technologies || ""),
  githubUrl: String(project.githubUrl || ""),
  demoUrl: String(project.demoUrl || ""),
  author: String(project.author || "Campus student"),
  initials: String(project.initials || "CC"),
  authorId: project.authorId || null,
  likes: Math.max(0, Number(project.likes) || 0),
  likedBy: Array.isArray(project.likedBy)
    ? project.likedBy
    : (project.liked && currentStudent ? [currentStudent.id || currentStudent.email] : []),
  bookmarkedBy: Array.isArray(project.bookmarkedBy) ? project.bookmarkedBy : []
}));

const projectVisual = (project) => {
  if (project.visual === "plant") return `<div class="project-visual visual-plant"><span class="plant-pot"></span><span class="plant-stem"></span><span class="plant-leaf leaf-a"></span><span class="plant-leaf leaf-b"></span><span class="plant-leaf leaf-c"></span><span class="visual-caption">GROWING TOGETHER</span></div>`;
  if (project.visual === "sound") return `<div class="project-visual visual-sound"><span class="soundwave wave-one"></span><span class="soundwave wave-two"></span><span class="soundwave wave-three"></span><span class="soundwave wave-four"></span><span class="soundwave wave-five"></span><span class="soundwave wave-six"></span><span class="soundwave wave-seven"></span><span class="sound-label">CAMPUS<br>FM</span></div>`;
  return `<div class="project-visual visual-orbit"><span class="orbit-sun"></span><span class="orbit-ring"></span><span class="orbit-caption">${escapeHTML(project.visualCaption || "JUST SHARED")}</span></div>`;
};

const renderProjects = () => {
  const query = $("#projectSearch").value.trim().toLowerCase();
  const category = $("#projectCategory").value;
  const department = $("#projectDepartmentFilter").value;
  const studentId = getStudentId();
  const matching = projects
    .filter((project) => `${project.title} ${project.description} ${project.department} ${project.study} ${project.technologies} ${project.author} ${project.category}`.toLowerCase().includes(query))
    .filter((project) => category === "all" || project.category.toLowerCase() === category)
    .filter((project) => department === "all" || project.department === department)
    .sort((first, second) => (Date.parse(second.createdAt) || 0) - (Date.parse(first.createdAt) || 0));
  $("#projectGrid").innerHTML = matching.map((project) => {
    const liked = Boolean(studentId && project.likedBy.includes(studentId));
    const bookmarked = Boolean(studentId && project.bookmarkedBy.includes(studentId));
    const canManage = Boolean(studentId && project.authorId === studentId);
    return `
    <article class="project-card project-${project.visual === "plant" ? "peach" : project.visual === "sound" ? "yellow" : "purple"}" data-project-id="${escapeHTML(project.id)}">
      ${projectVisual(project)}
      <div class="project-meta"><span class="category-pill">${escapeHTML(project.category.toUpperCase())}</span><div class="project-reactions">
        <button class="project-likes" type="button" aria-label="${liked ? "Unlike" : "Like"} ${escapeHTML(project.title)}" aria-pressed="${liked}">${liked ? "♥" : "♡"} ${project.likes}</button>
        <button class="project-bookmark" type="button" aria-label="${bookmarked ? "Remove bookmark from" : "Bookmark"} ${escapeHTML(project.title)}" aria-pressed="${bookmarked}">${bookmarked ? "★ Saved" : "☆ Save"}</button>
      </div></div>
      <h3>${escapeHTML(project.title)}</h3><p>${escapeHTML(project.description)}</p>
      <p class="project-technologies"><strong>Department:</strong> ${escapeHTML(project.department || "Not specified")}</p>
      <p class="project-technologies"><strong>Technologies:</strong> ${escapeHTML(project.technologies || "Not specified")}</p>
      <div class="project-author"><span class="author-avatar author-1">${escapeHTML(project.initials)}</span><span><strong>${escapeHTML(project.author)}</strong><small>${escapeHTML(project.study || project.category)}</small></span></div>
      <div class="project-card-actions">
        <button class="project-details-button" type="button">View details</button>
        ${canManage ? `<button class="project-edit-button" type="button">Edit</button><button class="project-delete-button" type="button">Delete</button>` : ""}
      </div>
    </article>`;
  }).join("");
  $("#projectEmpty").classList.toggle("hidden", matching.length > 0);

  const categories = [...new Set(projects.map((project) => project.category).filter(Boolean))].sort();
  const previous = $("#projectCategory").value;
  $("#projectCategory").innerHTML = `<option value="all">All categories</option>${categories.map((item) => `<option value="${escapeHTML(item.toLowerCase())}">${escapeHTML(item)}</option>`).join("")}`;
  $("#projectCategory").value = categories.some((item) => item.toLowerCase() === previous) ? previous : "all";
  setDepartmentOptions("#projectDepartmentFilter", "All departments", "all");
};

$("#projectSearch").addEventListener("input", renderProjects);
$("#projectCategory").addEventListener("change", renderProjects);
$("#projectDepartmentFilter").addEventListener("change", renderProjects);

// Resource metadata stays in localStorage. Uploaded binary files are stored in IndexedDB.
const RESOURCE_DATABASE = "campus-connect-resource-files";
const RESOURCE_STORE = "files";
const MAX_RESOURCE_FILE_SIZE = 10 * 1024 * 1024;
const allowedResourceTypes = ["pdf", "doc", "docx", "ppt", "pptx"];
let resourceDatabasePromise = null;

const openResourceDatabase = () => {
  if (!("indexedDB" in window)) return Promise.reject(new Error("This browser does not support IndexedDB file storage."));
  if (!resourceDatabasePromise) {
    resourceDatabasePromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(RESOURCE_DATABASE, 1);
      request.addEventListener("upgradeneeded", () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(RESOURCE_STORE)) {
          database.createObjectStore(RESOURCE_STORE, { keyPath: "id" });
        }
      });
      request.addEventListener("success", () => resolve(request.result));
      request.addEventListener("error", () => reject(request.error || new Error("Could not open browser file storage.")));
      request.addEventListener("blocked", () => reject(new Error("Browser file storage is blocked by another tab. Close other Campus Connect tabs and try again.")));
    });
  }
  return resourceDatabasePromise;
};

const storeResourceFile = async (id, file) => {
  const database = await openResourceDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(RESOURCE_STORE, "readwrite");
    transaction.objectStore(RESOURCE_STORE).put({
      id,
      fileName: file.name,
      fileType: file.type || "",
      blob: file
    });
    transaction.addEventListener("complete", () => resolve());
    transaction.addEventListener("error", () => reject(transaction.error || new Error("Could not save this file in browser storage.")));
    transaction.addEventListener("abort", () => reject(transaction.error || new Error("Saving this file was cancelled.")));
  });
};

const readResourceFile = async (id) => {
  const database = await openResourceDatabase();
  return new Promise((resolve, reject) => {
    const request = database.transaction(RESOURCE_STORE, "readonly").objectStore(RESOURCE_STORE).get(id);
    request.addEventListener("success", () => resolve(request.result || null));
    request.addEventListener("error", () => reject(request.error || new Error("Could not read this file from browser storage.")));
  });
};

const removeResourceFile = async (id) => {
  const database = await openResourceDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(RESOURCE_STORE, "readwrite");
    transaction.objectStore(RESOURCE_STORE).delete(id);
    transaction.addEventListener("complete", () => resolve());
    transaction.addEventListener("error", () => reject(transaction.error || new Error("Could not remove this file from browser storage.")));
    transaction.addEventListener("abort", () => reject(transaction.error || new Error("Removing this file was cancelled.")));
  });
};

const resourceFileExtension = (fileName) => {
  const parts = String(fileName || "").toLowerCase().split(".");
  return parts.length > 1 ? parts.pop() : "";
};
const resourceSizeLabel = (bytes) => {
  if (!bytes) return "Reference resource";
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const seedResources = [
  { id: "resource-1", title: "Psych 101 — Week 4: Memory & Learning", subject: "Psychology", topic: "Memory and learning", department: "Artificial Intelligence and Machine Learning (CSE-AIML)", semester: "Fall 2026", description: "Lecture summary and key definitions.", author: "Maya L." },
  { id: "resource-2", title: "Organic Chemistry — Reaction cheat sheet", subject: "Chemistry", topic: "Organic reactions", department: "Mechanical Engineering", semester: "Fall 2026", description: "A quick reference for common reactions.", author: "Sam K." },
  { id: "resource-3", title: "Intro to Econ — Midterm review guide", subject: "Economics", topic: "Midterm review", department: "Artificial Intelligence and Data Science (AI & DS)", semester: "Fall 2026", description: "Practice prompts and a midterm topic checklist.", author: "Jordan T." },
  { id: "resource-4", title: "Linear Algebra — Problem set walkthrough", subject: "Mathematics", topic: "Linear algebra", department: "Data Science (CSE-DS)", semester: "Fall 2026", description: "Worked examples from the first problem set.", author: "Chris W." }
];
const storedResources = readStored(STORAGE.resources, seedResources);
const legacyResourceFiles = [];
let resources = (Array.isArray(storedResources) ? storedResources : seedResources).map((resource, index) => {
  const legacyFileData = typeof resource.fileData === "string" ? resource.fileData : "";
  const id = String(resource.id || `resource-${index}`);
  const recordedUploadDate = resource.activityTimestamp === undefined
    ? resource.uploadedAt || resource.createdAt || ""
    : resource.activityTimestamp;
  if (legacyFileData) legacyResourceFiles.push({ id, fileName: resource.fileName || "study-resource", fileData: legacyFileData });
  return {
    ...resource,
    id,
    title: String(resource.title || "Untitled resource"),
    subject: String(resource.subject || ""),
    topic: String(resource.topic || resource.category || ""),
    department: String(resource.department || "General"),
    semester: String(resource.semester || ""),
    description: String(resource.description || resource.details || ""),
    author: String(resource.author || "Campus student"),
    authorId: resource.authorId || null,
    activityTimestamp: String(recordedUploadDate || ""),
    uploadedAt: resource.uploadedAt || resource.createdAt || new Date().toISOString(),
    fileId: resource.fileId || (legacyFileData ? id : ""),
    fileName: String(resource.fileName || ""),
    fileType: String(resource.fileType || resourceFileExtension(resource.fileName) || "reference").toLowerCase(),
    fileSize: Math.max(0, Number(resource.fileSize) || 0),
    ...(legacyFileData ? { legacyFileData } : {})
  };
});

const saveResourceMetadata = (items) => writeStored(STORAGE.resources, items.map((resource) => {
  const { legacyFileData, fileData, ...metadata } = resource;
  return metadata;
}));

const updateResourceFilter = (selector, label, values) => {
  const filter = $(selector);
  const previous = filter.value;
  filter.innerHTML = `<option value="all">All ${escapeHTML(label)}</option>${values.map((value) => `<option value="${escapeHTML(value)}">${escapeHTML(value)}</option>`).join("")}`;
  filter.value = values.includes(previous) ? previous : "all";
};

const renderResources = () => {
  const query = $("#resourceSearch").value.trim().toLowerCase();
  const department = $("#resourceDepartmentFilter").value;
  const semester = $("#resourceSemesterFilter").value;
  const fileType = $("#resourceFileTypeFilter").value;
  const matching = resources
    .filter((resource) => `${resource.title} ${resource.subject} ${resource.topic} ${resource.department} ${resource.description}`.toLowerCase().includes(query))
    .filter((resource) => department === "all" || resource.department === department)
    .filter((resource) => semester === "all" || resource.semester === semester)
    .filter((resource) => fileType === "all" || resource.fileType === fileType)
    .sort((first, second) => new Date(second.uploadedAt) - new Date(first.uploadedAt));
  $("#notesCount").textContent = `${matching.length} of ${resources.length} resources`;
  $("#resourceStatus").textContent = matching.length ? `${matching.length} resource${matching.length === 1 ? "" : "s"} found` : "No resources match these search and filter options.";
  $("#notesList").innerHTML = matching.length ? matching.map((resource, index) => {
    const canDelete = Boolean(currentStudent && resource.authorId === getStudentId());
    const fileType = resource.fileType === "reference" ? "Reference" : resource.fileType.toUpperCase();
    const iconClass = ["file-lilac", "file-yellow", "file-peach", "file-mint"][index % 4];
    return `
      <article class="resource-card" data-resource-id="${escapeHTML(resource.id)}">
        <div class="resource-card-top"><span class="file-icon ${iconClass}">${escapeHTML(fileType === "Reference" ? "Aa" : fileType)}</span><span class="resource-type-pill">${escapeHTML(fileType)}</span></div>
        <h4>${escapeHTML(resource.title)}</h4>
        <p class="resource-subject"><strong>${escapeHTML(resource.subject)}</strong> · ${escapeHTML(resource.topic)}</p>
        <p class="resource-description">${escapeHTML(resource.description)}</p>
        <div class="resource-tags"><span>${escapeHTML(resource.department)}</span><span>${escapeHTML(resource.semester)}</span></div>
        <div class="resource-byline"><strong>${escapeHTML(resource.author)}</strong><span>Uploaded ${escapeHTML(formatTimestamp(resource.uploadedAt))}</span></div>
        <div class="resource-file-row"><span>${escapeHTML(resource.fileName || "No file attached")} · ${escapeHTML(resourceSizeLabel(resource.fileSize))}</span>
          ${resource.fileId || resource.legacyFileData ? `<button class="resource-download-button" type="button">Download</button>` : `<button class="resource-preview-button" type="button">Details</button>`}
          ${canDelete ? `<button class="resource-delete-button" type="button">Delete</button>` : ""}
        </div>
      </article>`;
  }).join("") : `<p class="resource-empty">Try a different search or update your filters.</p>`;
  setDepartmentOptions("#resourceDepartmentFilter", "All departments", "all");
  updateResourceFilter("#resourceSemesterFilter", "semesters", [...new Set(resources.map((resource) => resource.semester).filter(Boolean))].sort());
};

$("#resourceSearch").addEventListener("input", renderResources);
["#resourceDepartmentFilter", "#resourceSemesterFilter", "#resourceFileTypeFilter"].forEach((selector) => $(selector).addEventListener("change", renderResources));

$("#notesList").addEventListener("click", async (event) => {
  const card = event.target.closest(".resource-card");
  if (!card) return;
  const resource = resources.find((entry) => entry.id === card.dataset.resourceId);
  if (!resource) return;

  if (event.target.closest(".resource-download-button")) {
    try {
      let blob;
      if (resource.legacyFileData) {
        const response = await fetch(resource.legacyFileData);
        if (!response.ok) throw new Error("The older uploaded file could not be opened.");
        blob = await response.blob();
      } else {
        const storedFile = await readResourceFile(resource.id);
        if (!storedFile || !storedFile.blob) throw new Error("This file is missing from browser storage.");
        blob = storedFile.blob;
      }
      const downloadUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = resource.fileName;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
      toast(`Downloading ${resource.fileName}.`);
    } catch (error) {
      console.error("Could not download the study resource.", error);
      toast(error.message || "The file could not be downloaded.");
    }
    return;
  }

  if (event.target.closest(".resource-preview-button")) {
    showInfo(resource.title, `${resource.subject} · ${resource.topic}\n${resource.department} · ${resource.semester}\n\n${resource.description}\n\nThis sample reference has no attached file.`, "STUDENT-SHARED RESOURCE");
    return;
  }

  if (event.target.closest(".resource-delete-button")) {
    if (!currentStudent || resource.authorId !== getStudentId()) return;
    const nextResources = resources.filter((entry) => entry.id !== resource.id);
    if (!saveResourceMetadata(nextResources)) return;
    resources = nextResources;
    renderResources();
    renderPersonalDashboard();
    if (resource.fileId) {
      try {
        await removeResourceFile(resource.fileId);
      } catch (error) {
        console.error("The resource was removed, but its file could not be cleared from browser storage.", error);
        toast("Resource removed. Its file could not be cleared from browser storage.");
        return;
      }
    }
    toast("Your study resource was deleted.");
  }
});

const migrateLegacyResourceFiles = async () => {
  if (!legacyResourceFiles.length) return;
  try {
    for (const legacyFile of legacyResourceFiles) {
      const response = await fetch(legacyFile.fileData);
      if (!response.ok) throw new Error(`Could not read the older file ${legacyFile.fileName}.`);
      const file = new File([await response.blob()], legacyFile.fileName);
      await storeResourceFile(legacyFile.id, file);
    }
    const migratedResources = resources.map((resource) => {
      const { legacyFileData, ...metadata } = resource;
      return metadata;
    });
    if (!saveResourceMetadata(migratedResources)) throw new Error("Could not update resource metadata after moving the older files.");
    resources = migratedResources;
    renderResources();
    toast("Older study files were moved to browser file storage.");
  } catch (error) {
    console.error("Could not move older resource files to IndexedDB.", error);
    toast("An older attachment could not be moved. Its saved data is still available; reload to retry.");
  }
};

// The existing share dialog serves projects and study resources.
let shareType = "project";
let editingProjectId = null;
let editingProjectAdmin = false;
let adminMaterialDraft = false;
let selectedProjectId = null;

const isValidWebUrl = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};
const isValidGitHubRepositoryUrl = (value) => {
  if (!isValidWebUrl(value)) return false;
  const url = new URL(value);
  return ["github.com", "www.github.com"].includes(url.hostname.toLowerCase())
    && url.pathname.split("/").filter(Boolean).length >= 2;
};

const openProjectForm = (project = null, fromAdminPreview = false) => {
  shareType = "project";
  editingProjectId = project ? project.id : null;
  editingProjectAdmin = Boolean(project && fromAdminPreview);
  $("#shareForm").reset();
  setDepartmentOptions("#shareProjectDepartment", "Select department");
  $("#shareTitle").textContent = project ? "Edit your project." : "Share your project.";
  $("#shareSubtitle").textContent = project
    ? "Update the details students see on your project card."
    : "Tell the campus community what you have been building.";
  $("#shareNameLabel").textContent = "Project title";
  $("#shareDetailsLabel").textContent = "Project description";
  $("#shareName").placeholder = "Give your project a name";
  $("#shareDetails").placeholder = "What does it do, and what should students know?";
  $(".share-project-fields").classList.remove("hidden");
  $(".share-note-fields").classList.add("hidden");
  $("#shareCategoryField").classList.remove("hidden");
  $("#shareTechnologies").required = true;
  $("#shareProjectDepartment").required = true;
  $("#shareGithub").required = true;
  $("#shareDemo").required = false;
  $("#shareSubject").required = false;
  $("#shareTopic").required = false;
  $("#shareDepartment").required = false;
  $("#shareSemester").required = false;
  $("#shareFile").required = false;
  $("#shareCategoryLabel").textContent = "Project category";
  $("#shareCategory").placeholder = "e.g. Web Development";
  $("#shareName").value = project ? project.title : "";
  $("#shareDetails").value = project ? project.description : "";
  $("#shareTechnologies").value = project ? project.technologies : "";
  $("#shareGithub").value = project ? project.githubUrl : "";
  $("#shareDemo").value = project ? project.demoUrl : "";
  $("#shareCategory").value = project ? project.category : "";
  $("#shareProjectDepartment").value = project
    ? project.department
    : engineeringDepartments.includes(currentStudent.department) ? currentStudent.department : "";
  $("#shareMessage").textContent = "";
  $("#shareSubmit").textContent = project ? "Save project changes" : "Share with campus";
  openModal($("#shareModal"));
};

const setProjectDetailLink = (selector, value) => {
  const link = $(selector);
  const safeUrl = value && isValidWebUrl(value) ? new URL(value).href : "";
  link.classList.toggle("hidden", !safeUrl);
  if (safeUrl) link.href = safeUrl;
  else link.removeAttribute("href");
};

const openProjectDetails = (project) => {
  selectedProjectId = project.id;
  $("#projectDetailTitle").textContent = project.title;
  $("#projectDetailCategory").textContent = project.category;
  $("#projectDetailDescription").textContent = project.description;
  $("#projectDetailDepartment").textContent = project.department || "Not specified";
  $("#projectDetailTechnologies").textContent = project.technologies || "Not specified";
  $("#projectDetailAuthor").textContent = project.study ? `${project.author} · ${project.study}` : project.author;
  setProjectDetailLink("#projectDetailGithub", project.githubUrl);
  setProjectDetailLink("#projectDetailDemo", project.demoUrl);
  const canManage = Boolean(currentStudent && project.authorId === getStudentId());
  $(".project-detail-owner-actions").classList.toggle("hidden", !canManage);
  openModal($("#projectDetailModal"));
};

const deleteStudentProject = (project) => {
  if (!currentStudent || project.authorId !== getStudentId()) return;
  const nextProjects = projects.filter((entry) => entry.id !== project.id);
  if (!writeStored(STORAGE.projects, nextProjects)) return;
  projects = nextProjects;
  closeModal($("#projectDetailModal"));
  renderProjects();
  renderPersonalDashboard();
  toast("Your project was deleted.");
};

$$("[data-open-share]").forEach((button) => {
  button.addEventListener("click", () => {
    const requestedType = button.dataset.openShare;
    adminMaterialDraft = false;
    if (requestedType === "project") {
      if (!requireStudent("share a project")) return;
      openProjectForm();
      return;
    }

    const fromAdminPreview = button.dataset.adminShare === "true";
    if (!fromAdminPreview && !requireStudent("upload a study resource")) return;
    adminMaterialDraft = fromAdminPreview;
    shareType = requestedType;
    editingProjectId = null;
    $("#shareForm").reset();
    $("#shareTitle").textContent = "Upload study resources.";
    $("#shareSubtitle").textContent = "Add useful notes or slides for students in your department.";
    $("#shareNameLabel").textContent = "Resource title";
    $("#shareDetailsLabel").textContent = "Description";
    $("#shareName").placeholder = "e.g. Cell Biology — Lecture 5 notes";
    $("#shareDetails").placeholder = "Describe what this resource covers.";
    $(".share-project-fields").classList.add("hidden");
    $(".share-note-fields").classList.remove("hidden");
    $("#shareCategoryField").classList.add("hidden");
    $("#shareTechnologies").required = false;
    $("#shareProjectDepartment").required = false;
    $("#shareGithub").required = false;
    $("#shareDemo").required = false;
    $("#shareSubject").required = true;
    $("#shareTopic").required = true;
    setDepartmentOptions("#shareDepartment", "Select department");
    $("#shareDepartment").required = true;
    $("#shareSemester").required = true;
    $("#shareCategory").required = false;
    $("#shareFile").required = true;
    $("#shareMessage").textContent = "";
    $("#shareFile").value = "";
    $("#shareSubmit").textContent = "Upload resource";
    openModal($("#shareModal"));
  });
});

$("#shareForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const title = $("#shareName").value.trim();
  const details = $("#shareDetails").value.trim();
  const category = $("#shareCategory").value.trim();
  const formMessage = $("#shareMessage");
  const wasEditingProject = shareType === "project" && Boolean(editingProjectId);
  if (shareType === "project" && !editingProjectAdmin && !requireStudent("share a project")) return;
  if (shareType === "note" && !adminMaterialDraft && !requireStudent("upload a study resource")) return;
  if (!title || !details) return showFormMessage(formMessage, "Complete the title and description.");
  if (shareType === "project" && !category) return showFormMessage(formMessage, "Add a project category.");
  if (shareType === "project" && !engineeringDepartments.includes($("#shareProjectDepartment").value)) {
    return showFormMessage(formMessage, "Choose a department for your project.");
  }
  if (shareType === "project") {
    const githubUrl = $("#shareGithub").value.trim();
    const demoUrl = $("#shareDemo").value.trim();
    if (!$("#shareTechnologies").value.trim()) return showFormMessage(formMessage, "Add the technologies used in your project.");
    if ((!githubUrl && !editingProjectId) || (githubUrl && !isValidGitHubRepositoryUrl(githubUrl))) {
      return showFormMessage(formMessage, "Add a valid GitHub repository URL, such as https://github.com/you/project.");
    }
    if (demoUrl && !isValidWebUrl(demoUrl)) return showFormMessage(formMessage, "Enter a valid live demo link starting with http:// or https://.");
  } else {
    const requiredResourceFields = [
      $("#shareSubject").value.trim(),
      $("#shareTopic").value.trim(),
      $("#shareDepartment").value.trim(),
      $("#shareSemester").value.trim()
    ];
    const file = $("#shareFile").files[0];
    if (requiredResourceFields.some((value) => !value)) {
      return showFormMessage(formMessage, "Complete the subject, topic, department, and semester.");
    }
    if (!file) return showFormMessage(formMessage, "Choose a PDF, DOC, DOCX, PPT, or PPTX file to upload.");
    const extension = resourceFileExtension(file.name);
    if (!allowedResourceTypes.includes(extension)) {
      return showFormMessage(formMessage, "This file type is not supported. Choose PDF, DOC, DOCX, PPT, or PPTX.");
    }
    if (file.size === 0) return showFormMessage(formMessage, "The selected file is empty. Choose another file.");
    if (file.size > MAX_RESOURCE_FILE_SIZE) return showFormMessage(formMessage, "Choose a file smaller than 10 MB.");
    const expectedMimeTypes = {
      pdf: ["application/pdf"],
      doc: ["application/msword"],
      docx: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
      ppt: ["application/vnd.ms-powerpoint"],
      pptx: ["application/vnd.openxmlformats-officedocument.presentationml.presentation"]
    };
    if (file.type && !expectedMimeTypes[extension].includes(file.type.toLowerCase())) {
      return showFormMessage(formMessage, "The selected file type does not match its file extension.");
    }
  }
  const submitButton = $("#shareSubmit");
  submitButton.disabled = true;
  submitButton.setAttribute("aria-busy", "true");
  submitButton.textContent = "Saving…";

  try {
    if (shareType === "project") {
      const technologies = $("#shareTechnologies").value.trim();
      const githubUrl = $("#shareGithub").value.trim();
      const demoUrl = $("#shareDemo").value.trim();
      const existingProject = editingProjectId
        ? projects.find((project) => project.id === editingProjectId)
        : null;
      if (editingProjectId && !existingProject) return showFormMessage(formMessage, "This project no longer exists. Close the form and try again.");
      if (editingProjectId && !editingProjectAdmin && existingProject.authorId !== getStudentId()) {
        return showFormMessage(formMessage, "You can only edit projects you shared.");
      }

      const timestamp = new Date().toISOString();
      const project = existingProject ? {
        ...existingProject,
        title,
        description: details,
        category,
        department: $("#shareProjectDepartment").value,
        technologies,
        githubUrl,
        demoUrl,
        updatedAt: timestamp
      } : {
        id: `project-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        authorId: getStudentId(),
        title,
        description: details,
        category,
        department: $("#shareProjectDepartment").value,
        technologies,
        githubUrl,
        demoUrl,
        author: currentStudent.name,
        initials: getStudentInitials(currentStudent.name),
        study: [currentStudent.department, currentStudent.year].filter(Boolean).join(" · "),
        visual: "orbit",
        likes: 0,
        likedBy: [],
        bookmarkedBy: [],
        createdAt: timestamp
      };
      const nextProjects = existingProject
        ? projects.map((entry) => entry.id === project.id ? project : entry)
        : [project, ...projects];
      if (!writeStored(STORAGE.projects, nextProjects)) return;
      projects = nextProjects;
      $("#projectSearch").value = "";
      $("#projectCategory").value = "all";
      $("#projectDepartmentFilter").value = "all";
      renderProjects();
      renderPersonalDashboard();
      renderAdminDashboard();
    } else {
      const file = $("#shareFile").files[0];
      const resourceId = `resource-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const uploadedAt = new Date().toISOString();
      const resource = {
        id: resourceId,
        title,
        subject: $("#shareSubject").value.trim(),
        topic: $("#shareTopic").value.trim(),
        department: $("#shareDepartment").value.trim(),
        semester: $("#shareSemester").value.trim(),
        description: details,
        author: currentStudent ? currentStudent.name : "Campus admin (preview)",
        authorId: getStudentId(),
        uploadedAt,
        activityTimestamp: uploadedAt,
        fileId: resourceId,
        fileName: file.name,
        fileType: resourceFileExtension(file.name),
        fileSize: file.size
      };
      await storeResourceFile(resource.fileId, file);
      const nextResources = [resource, ...resources];
      if (!saveResourceMetadata(nextResources)) {
        try {
          await removeResourceFile(resource.fileId);
        } catch (cleanupError) {
          console.error("Could not clean up an uploaded file after metadata could not be saved.", cleanupError);
          toast("Resource details could not be saved, and the uploaded file could not be cleared from browser storage.");
        }
        return;
      }
      resources = nextResources;
      $("#resourceSearch").value = "";
      $("#resourceDepartmentFilter").value = "all";
      $("#resourceSemesterFilter").value = "all";
      $("#resourceFileTypeFilter").value = "all";
      renderResources();
      renderPersonalDashboard();
      renderAdminDashboard();
    }
    closeModal($("#shareModal"));
    $("#shareForm").reset();
    editingProjectId = null;
    editingProjectAdmin = false;
    adminMaterialDraft = false;
    toast(shareType === "project"
      ? (wasEditingProject ? "Your project changes have been saved." : "Your project has been shared with campus.")
      : "Your study resource has been uploaded.");
  } catch (error) {
    console.error("Could not process the shared item.", error);
    showFormMessage(formMessage, error.message || "The item could not be saved. Try again.");
  } finally {
    submitButton.disabled = false;
    submitButton.removeAttribute("aria-busy");
    submitButton.innerHTML = editingProjectId ? "Save project changes" : "Share with campus <span>→</span>";
  }
});

$("#projectDetailEdit").addEventListener("click", () => {
  const project = projects.find((entry) => entry.id === selectedProjectId);
  if (!project || !currentStudent || project.authorId !== getStudentId()) return;
  closeModal($("#projectDetailModal"));
  openProjectForm(project);
});

$("#projectDetailDelete").addEventListener("click", () => {
  const project = projects.find((entry) => entry.id === selectedProjectId);
  if (project) deleteStudentProject(project);
});

$("#projectGrid").addEventListener("click", (event) => {
  const card = event.target.closest(".project-card");
  if (!card) return;
  const project = projects.find((entry) => entry.id === card.dataset.projectId);
  if (!project) return;

  if (event.target.closest(".project-details-button")) {
    openProjectDetails(project);
    return;
  }
  if (event.target.closest(".project-edit-button")) {
    if (!currentStudent || project.authorId !== getStudentId()) return;
    openProjectForm(project);
    return;
  }
  if (event.target.closest(".project-delete-button")) {
    deleteStudentProject(project);
    return;
  }
  if (event.target.closest(".project-likes")) {
    if (!requireStudent("like a project")) return;
    const studentId = getStudentId();
    const alreadyLiked = project.likedBy.includes(studentId);
    const nextProjects = projects.map((entry) => entry.id === project.id ? {
      ...entry,
      likedBy: alreadyLiked ? entry.likedBy.filter((id) => id !== studentId) : [...entry.likedBy, studentId],
      likes: Math.max(0, entry.likes + (alreadyLiked ? -1 : 1))
    } : entry);
    if (!writeStored(STORAGE.projects, nextProjects)) return;
    projects = nextProjects;
    renderProjects();
    return;
  }
  if (event.target.closest(".project-bookmark")) {
    if (!requireStudent("bookmark a project")) return;
    const studentId = getStudentId();
    const alreadyBookmarked = project.bookmarkedBy.includes(studentId);
    const nextProjects = projects.map((entry) => entry.id === project.id ? {
      ...entry,
      bookmarkedBy: alreadyBookmarked
        ? entry.bookmarkedBy.filter((id) => id !== studentId)
        : [...entry.bookmarkedBy, studentId]
    } : entry);
    if (!writeStored(STORAGE.projects, nextProjects)) return;
    projects = nextProjects;
    renderProjects();
  }
});

// Demo event administration uses an explicit allowlist; it is not secure authentication.
const EVENT_ADMIN_EMAILS = ["events-admin@campusconnect.edu"];
const eventCategories = ["Technical", "Cultural", "Workshops", "Hackathons", "Sports"];
const isEventAdmin = () => Boolean(currentStudent
  && EVENT_ADMIN_EMAILS.includes(String(currentStudent.email || "").toLowerCase()));
const makeEventDate = (daysFromNow, hour, minute = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
};
const seedEvents = [
  { id: "event-build-night", title: "Build Night: Ideas to Impact", description: "Bring a half-formed idea. Leave with a team, a plan, and a prototype.", dateTime: makeEventDate(5, 18, 30), venue: "Student Hub, Studio 2", category: "Technical", organizer: "Campus Innovation Club" },
  { id: "event-mindful-monday", title: "Mindful Monday: a campus reset", description: "A no-pressure lunch break with good food and a little breathing room.", dateTime: makeEventDate(8, 12), venue: "The Greenhouse", category: "Workshops", organizer: "Student Wellness Center" },
  { id: "event-open-mic", title: "Open Mic on the Quad", description: "Bring a song, a poem, or just your best listening ears.", dateTime: makeEventDate(10, 19), venue: "Library Quad", category: "Cultural", organizer: "Campus Arts Collective" },
  { id: "event-hackathon", title: "Campus Hackathon: Build for Good", description: "Team up for a weekend of creative problem-solving and student-made prototypes.", dateTime: makeEventDate(14, 9), venue: "Engineering Hall", category: "Hackathons", organizer: "Developer Society" },
  { id: "event-soccer-cup", title: "Intramural Soccer Cup", description: "Cheer on campus teams in a friendly afternoon tournament.", dateTime: makeEventDate(18, 16), venue: "North Campus Field", category: "Sports", organizer: "Campus Recreation" }
];
const storedEvents = readStored(STORAGE.events, seedEvents);
let events = (Array.isArray(storedEvents) ? storedEvents : seedEvents).map((event, index) => ({
  ...event,
  id: String(event.id || `event-${index}`),
  title: String(event.title || "Campus event"),
  description: String(event.description || ""),
  dateTime: String(event.dateTime || ""),
  venue: String(event.venue || ""),
  category: eventCategories.includes(event.category) ? event.category : "Technical",
  imageUrl: String(event.imageUrl || ""),
  organizer: String(event.organizer || "Campus organizer")
}));
let rsvps = readStored(STORAGE.rsvps, {});
if (!rsvps || typeof rsvps !== "object" || Array.isArray(rsvps)) rsvps = {};
const rsvpKey = () => currentStudent ? currentStudent.email : "campus-guest";
const eventRsvpKey = () => currentStudent
  ? String(currentStudent.id || currentStudent.email || "").toLowerCase()
  : "";
const getRegisteredEventIds = () => {
  if (!currentStudent) return [];
  const email = String(currentStudent.email || "");
  const keys = [...new Set([eventRsvpKey(), email, email.toLowerCase()])];
  const storedIds = keys.flatMap((key) => Array.isArray(rsvps[key]) ? rsvps[key] : []);
  return [...new Set(storedIds
    .map((storedId) => events.find((item) => item.id === storedId || item.title === storedId)?.id)
    .filter(Boolean))];
};
const saveStudentEventRegistrations = (registeredIds) => {
  const key = eventRsvpKey();
  const nextRsvps = { ...rsvps, [key]: registeredIds };
  const legacyEmails = new Set([String(currentStudent.email || ""), String(currentStudent.email || "").toLowerCase()]);
  legacyEmails.forEach((email) => {
    if (email && email !== key) delete nextRsvps[email];
  });
  if (!writeStored(STORAGE.rsvps, nextRsvps)) return false;
  rsvps = nextRsvps;
  return true;
};
const eventArtworkSource = (category) => {
  const palettes = {
    Technical: ["#e8e1ff", "#7357cf", "#382766"],
    Cultural: ["#fff0e8", "#db9870", "#734a5a"],
    Workshops: ["#e8f4ec", "#65a485", "#315e4b"],
    Hackathons: ["#e7e9ff", "#6867bd", "#34345f"],
    Sports: ["#fff3d4", "#d9a83b", "#76521c"]
  };
  const [background, accent, foreground] = palettes[category] || palettes.Technical;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 340"><rect width="760" height="340" fill="${background}"/><circle cx="570" cy="170" r="152" fill="${accent}" opacity=".28"/><circle cx="570" cy="170" r="105" fill="${accent}" opacity=".55"/><path d="M0 278 Q190 185 360 282 T760 245 V340 H0Z" fill="${foreground}" opacity=".18"/><text x="54" y="146" fill="${foreground}" font-family="Arial,sans-serif" font-size="28" font-weight="700" letter-spacing="5">CAMPUS</text><text x="54" y="188" fill="${foreground}" font-family="Arial,sans-serif" font-size="42" font-weight="700">TOGETHER</text><text x="56" y="220" fill="${foreground}" font-family="Arial,sans-serif" font-size="15" letter-spacing="3">CONNECT · CREATE · CELEBRATE</text></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
};
const eventImageUrl = (event) => isValidWebUrl(event.imageUrl) ? event.imageUrl : eventArtworkSource(event.category);
const getUpcomingEvents = () => events
  .filter((event) => Number.isFinite(Date.parse(event.dateTime)) && Date.parse(event.dateTime) >= Date.now())
  .sort((first, second) => Date.parse(first.dateTime) - Date.parse(second.dateTime));
const formatEventDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date to be confirmed" : new Intl.DateTimeFormat(undefined, {
    weekday: "short", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit"
  }).format(date);
};

const renderMyRegisteredEvents = () => {
  const signedIn = Boolean(currentStudent);
  $("#myRegisteredSignIn").classList.toggle("hidden", signedIn);
  const registeredIds = getRegisteredEventIds();
  const registered = getUpcomingEvents().filter((event) => registeredIds.includes(event.id));
  $("#myRegisteredEvents").innerHTML = registered.map((event) => `
    <article class="registered-event-row" data-registered-event-id="${escapeHTML(event.id)}">
      <img src="${escapeHTML(eventImageUrl(event))}" alt="" loading="lazy">
      <div class="registered-event-copy"><strong>${escapeHTML(event.title)}</strong><span>${escapeHTML(formatEventDate(event.dateTime))} · ${escapeHTML(event.venue)}</span></div>
      <button class="registered-event-cancel" type="button" data-event-id="${escapeHTML(event.id)}">Cancel registration</button>
    </article>`).join("");
  $("#myRegisteredEmpty").classList.toggle("hidden", !signedIn || registered.length > 0);
};

const renderEventPeek = () => {
  const nextEvent = getUpcomingEvents()[0];
  if (!nextEvent) {
    $("#eventPeekDate").textContent = "SOON";
    $("#eventPeekTitle").textContent = "No upcoming events";
    $("#eventPeekVenue").textContent = "Check back for campus updates.";
    return;
  }
  const date = new Date(nextEvent.dateTime);
  $("#eventPeekDate").innerHTML = `${escapeHTML(new Intl.DateTimeFormat(undefined, { month: "short" }).format(date).toUpperCase())}<br><strong>${date.getDate()}</strong>`;
  $("#eventPeekTitle").textContent = nextEvent.title;
  $("#eventPeekVenue").textContent = `${formatEventDate(nextEvent.dateTime)} · ${nextEvent.venue}`;
};

const renderEvents = () => {
  const query = $("#eventSearch").value.trim().toLowerCase();
  const category = $("#eventCategory").value;
  const registeredIds = getRegisteredEventIds();
  const matching = getUpcomingEvents()
    .filter((event) => category === "all" || event.category === category)
    .filter((event) => `${event.title} ${event.description} ${event.venue} ${event.organizer} ${event.category}`.toLowerCase().includes(query));
  $("#eventStatus").textContent = `${matching.length} upcoming event${matching.length === 1 ? "" : "s"}`;
  $("#eventGrid").innerHTML = matching.map((event, index) => {
    const registered = registeredIds.includes(event.id);
    return `
      <article class="event-card${index === 0 ? " event-featured" : ""}" data-event-id="${escapeHTML(event.id)}" data-event-date="${escapeHTML(event.dateTime)}">
        <div class="event-art"><img class="event-image" src="${escapeHTML(eventImageUrl(event))}" data-category="${escapeHTML(event.category)}" alt="Event artwork for ${escapeHTML(event.title)}" loading="lazy"></div>
        <div class="event-card-content">
          <div class="event-topline"><span class="category-pill event-category">${escapeHTML(event.category)}</span><time class="event-date-inline" datetime="${escapeHTML(event.dateTime)}">${escapeHTML(formatEventDate(event.dateTime))}</time></div>
          <h3>${escapeHTML(event.title)}</h3><p>${escapeHTML(event.description)}</p>
          <div class="event-details"><span class="event-location"><strong>Venue</strong>${escapeHTML(event.venue)}</span><span class="event-organizer"><strong>Organized by</strong>${escapeHTML(event.organizer)}</span></div>
          <div class="event-bottom">
            <button class="button button-small button-event rsvp-button${registered ? " is-joined" : ""}" type="button" data-event-id="${escapeHTML(event.id)}" data-event-action="register" aria-pressed="${registered}"${registered ? " disabled" : ""}>${registered ? "Registered ✓" : "Register for event"}</button>
            ${isEventAdmin() ? `<div class="event-admin-actions"><button type="button" class="event-edit-button" data-event-id="${escapeHTML(event.id)}">Edit</button><button type="button" class="event-delete-button" data-event-id="${escapeHTML(event.id)}">Delete</button></div>` : ""}
          </div>
        </div>
      </article>`;
  }).join("");
  $("#eventEmpty").classList.toggle("hidden", matching.length > 0);
  $("#eventCreateButton").classList.toggle("hidden", !isEventAdmin());
  renderMyRegisteredEvents();
  renderEventPeek();
};

$("#eventSearch").addEventListener("input", renderEvents);
$("#eventCategory").addEventListener("change", renderEvents);
$("#eventGrid").addEventListener("error", (event) => {
  if (!event.target.matches(".event-image")) return;
  event.target.src = eventArtworkSource(event.target.dataset.category);
}, true);

const eventAdminForm = $("#eventAdminForm");
let editingEventId = null;
const openEventAdminForm = (eventToEdit = null) => {
  if (!isEventAdmin()) {
    toast("Only an approved event administrator can manage events.");
    return;
  }
  editingEventId = eventToEdit ? eventToEdit.id : null;
  eventAdminForm.reset();
  $("#eventAdminMessage").textContent = "";
  $("#eventAdminTitle").textContent = eventToEdit ? "Edit event" : "Create an event";
  $("#eventAdminSubmit").textContent = eventToEdit ? "Save event changes" : "Create event";
  if (eventToEdit) {
    $("#eventTitle").value = eventToEdit.title;
    $("#eventDescription").value = eventToEdit.description;
    const localDate = new Date(eventToEdit.dateTime);
    $("#eventDateTime").value = new Date(localDate.getTime() - localDate.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    $("#eventVenue").value = eventToEdit.venue;
    $("#eventFormCategory").value = eventToEdit.category;
    $("#eventOrganizer").value = eventToEdit.organizer;
    $("#eventImageUrl").value = eventToEdit.imageUrl;
  }
  openModal($("#eventAdminModal"));
};

$("#eventCreateButton").addEventListener("click", () => openEventAdminForm());

eventAdminForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const message = $("#eventAdminMessage");
  if (!isEventAdmin()) return showFormMessage(message, "Only an approved event administrator can manage events.");
  const title = $("#eventTitle").value.trim();
  const description = $("#eventDescription").value.trim();
  const dateValue = $("#eventDateTime").value;
  const date = new Date(dateValue);
  const venue = $("#eventVenue").value.trim();
  const category = $("#eventFormCategory").value;
  const organizer = $("#eventOrganizer").value.trim();
  const imageUrl = $("#eventImageUrl").value.trim();
  if (!title || !description || !dateValue || !venue || !organizer || !eventCategories.includes(category)) {
    return showFormMessage(message, "Complete the title, description, date, venue, category, and organizer.");
  }
  if (Number.isNaN(date.getTime()) || date.getTime() <= Date.now()) {
    return showFormMessage(message, "Choose a future date and time for this event.");
  }
  if (imageUrl && !isValidWebUrl(imageUrl)) {
    return showFormMessage(message, "Enter an image URL starting with http:// or https://, or leave it blank to use themed artwork.");
  }
  const existingEvent = editingEventId ? events.find((item) => item.id === editingEventId) : null;
  if (editingEventId && !existingEvent) return showFormMessage(message, "This event no longer exists. Close the form and try again.");
  const updatedEvent = {
    ...(existingEvent || {}),
    id: existingEvent ? existingEvent.id : `event-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title,
    description,
    dateTime: date.toISOString(),
    venue,
    category,
    imageUrl,
    organizer
  };
  const nextEvents = existingEvent
    ? events.map((item) => item.id === existingEvent.id ? updatedEvent : item)
    : [updatedEvent, ...events];
  if (!writeStored(STORAGE.events, nextEvents)) {
    return showFormMessage(message, "The event could not be saved. Check browser storage and try again.");
  }
  events = nextEvents;
  $("#eventSearch").value = "";
  $("#eventCategory").value = "all";
  renderEvents();
  renderPersonalDashboard();
  closeModal($("#eventAdminModal"));
  editingEventId = null;
  toast(existingEvent ? "Event details have been updated." : "Your campus event has been created.");
});

$("#eventGrid").addEventListener("click", (event) => {
  const actionButton = event.target.closest("[data-event-action]");
  const eventId = actionButton ? actionButton.dataset.eventId : event.target.closest("[data-event-id]")?.dataset.eventId;
  const campusEvent = events.find((item) => item.id === eventId);
  if (!campusEvent) return;
  if (actionButton) {
    if (!requireStudent("register for an event")) return;
    const registeredIds = getRegisteredEventIds();
    if (actionButton.dataset.eventAction === "register" && registeredIds.includes(campusEvent.id)) {
      toast(`You're already registered for ${campusEvent.title}.`);
      return;
    }
    const updatedIds = [...registeredIds, campusEvent.id];
    if (!saveStudentEventRegistrations(updatedIds)) return;
    renderEvents();
    renderPersonalDashboard();
    toast(`You're registered for ${campusEvent.title}.`);
    return;
  }
  if (event.target.closest(".event-edit-button")) {
    if (!isEventAdmin()) return toast("Only an approved event administrator can manage events.");
    openEventAdminForm(campusEvent);
    return;
  }
  if (event.target.closest(".event-delete-button")) {
    if (!isEventAdmin()) return toast("Only an approved event administrator can manage events.");
    if (!window.confirm(`Delete "${campusEvent.title}"? This cannot be undone.`)) return;
    const nextEvents = events.filter((item) => item.id !== campusEvent.id);
    if (!writeStored(STORAGE.events, nextEvents)) return;
    events = nextEvents;
    renderEvents();
    renderPersonalDashboard();
    toast("The campus event has been deleted.");
  }
});

$("#myRegisteredEvents").addEventListener("click", (event) => {
  const button = event.target.closest(".registered-event-cancel");
  if (!button || !requireStudent("manage your registrations")) return;
  const eventId = button.dataset.eventId;
  const campusEvent = events.find((item) => item.id === eventId);
  if (!saveStudentEventRegistrations(getRegisteredEventIds().filter((id) => id !== eventId))) return;
  renderEvents();
  renderPersonalDashboard();
  if (campusEvent) toast(`Registration cancelled for ${campusEvent.title}.`);
});

// Alumni profiles are curated demo data; account registration remains student-only.
const alumniProfiles = [
  { id: "alumni-nina-kapoor", name: "Nina Kapoor", graduationYear: 2021, department: "Computer Science and Engineering (CSE)", company: "Figma", role: "Product Designer", skills: ["Product design", "Figma", "UX research"], bio: "I turn complex workflows into welcoming products. I enjoy helping students find their first design role and build a portfolio that tells a clear story.", initials: "NK", color: "lavender" },
  { id: "alumni-daniel-wu", name: "Daniel Wu", graduationYear: 2019, department: "Civil Engineering", company: "NOAA", role: "Climate Researcher", skills: ["Climate modeling", "Python", "Data analysis"], bio: "I work with climate data to support practical environmental decisions. Happy to share how research projects, coding, and fieldwork fit together.", initials: "DW", color: "peach" },
  { id: "alumni-ella-reyes", name: "Ella Reyes", graduationYear: 2022, department: "Electronics and Communication Engineering (ECE)", company: "Goodside Studio", role: "Founder & Creative Director", skills: ["Brand strategy", "Figma", "Creative direction"], bio: "I help thoughtful organizations find their voice. I’m glad to talk about starting small, building client relationships, and learning by doing.", initials: "ER", color: "mint" },
  { id: "alumni-amir-patel", name: "Amir Patel", graduationYear: 2020, department: "Artificial Intelligence and Machine Learning (CSE-AIML)", company: "Stripe", role: "Software Engineer", skills: ["JavaScript", "Distributed systems", "Mentoring"], bio: "I build reliable payment experiences and mentor early-career developers. Ask me about interview preparation, practical projects, or transitioning from campus to a product team.", initials: "AP", color: "blue" },
  { id: "alumni-sofia-martin", name: "Sofia Martin", graduationYear: 2018, department: "Data Science (CSE-DS)", company: "Deloitte", role: "Strategy Consultant", skills: ["Strategy", "Research", "Presentation"], bio: "I help teams work through ambiguous business problems. I’m always happy to share how to structure a case interview and communicate recommendations clearly.", initials: "SM", color: "yellow" },
  { id: "alumni-jordan-lee", name: "Jordan Lee", graduationYear: 2023, department: "Electrical and Electronics Engineering (EEE)", company: "Medtronic", role: "Biomedical Engineer", skills: ["Prototyping", "Design controls", "MATLAB"], bio: "I work on medical device development, from early prototypes to careful testing. I can offer perspective on interdisciplinary teams and finding your first engineering role.", initials: "JL", color: "rose" }
];
const alumniById = new Map(alumniProfiles.map((alumnus) => [alumnus.id, alumnus]));
const makeAlumniId = (prefix) => `${prefix}-${crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`}`;
const storedConnections = readStored(STORAGE.connections, []);
let connections = Array.isArray(storedConnections) ? storedConnections.filter((item) =>
  item && typeof item === "object" && alumniById.has(item.alumniId) && item.studentId && ["pending", "accepted", "rejected"].includes(item.status)
) : [];
if (!Array.isArray(storedConnections) && storedConnections && typeof storedConnections === "object") {
  Object.entries(storedConnections).forEach(([studentId, names]) => {
    if (!Array.isArray(names)) return;
    names.forEach((name) => {
      const alumnus = alumniProfiles.find((item) => item.name === name);
      if (alumnus && !connections.some((item) => item.studentId === studentId && item.alumniId === alumnus.id)) {
        const student = students.find((item) => String(item.id || item.email || "") === String(studentId));
        connections.push({ id: makeAlumniId("legacy"), alumniId: alumnus.id, studentId, studentName: student ? student.name : "", type: "connection", status: "pending" });
      }
    });
  });
  writeStored(STORAGE.connections, connections);
}
let mentorshipRequests = readStored(STORAGE.mentorship, []);
if (!Array.isArray(mentorshipRequests)) mentorshipRequests = [];
let selectedAlumniId = null;
let selectedDetailAlumniId = null;
let selectedConnectionAlumniId = null;

const seedCareerAdvice = [
  { id: "advice-portfolio", author: "Nina Kapoor", title: "Make your portfolio easy to understand", body: "Show the problem, your decisions, and what changed because of your work. A focused case study is more useful than a long list of polished screens.", createdAt: "2026-03-12T12:00:00.000Z" },
  { id: "advice-first-role", author: "Daniel Wu", title: "Small projects can tell a big story", body: "For my first research role, I talked about one project where I had to learn a tool, check my assumptions, and explain the results to someone outside my field.", createdAt: "2026-02-20T12:00:00.000Z" },
  { id: "advice-networking", author: "Ella Reyes", title: "Ask a specific, thoughtful question", body: "When you reach out to someone, share what interested you about their work and ask one question you genuinely want answered. It makes the conversation easier for both people.", createdAt: "2026-01-28T12:00:00.000Z" }
];
let careerAdvice = readStored(STORAGE.careerAdvice, seedCareerAdvice);
if (!Array.isArray(careerAdvice)) careerAdvice = seedCareerAdvice;

const getAlumniStudentId = () => currentStudent && String(currentStudent.id || currentStudent.email || "");
const getAlumniConnection = (alumniId) => connections.find((item) =>
  item.studentId === getAlumniStudentId() && item.alumniId === alumniId && item.type !== "mentorship"
);
const getPendingMentorship = (alumniId) => mentorshipRequests.find((item) =>
  item.studentId === getAlumniStudentId() && item.alumniId === alumniId && item.status === "pending"
);
const alumniStatusLabel = (request) => request.status === "accepted" ? "Accepted" : request.status === "rejected" ? "Rejected" : "Pending";
const formatAlumniRequestDate = (value) => Number.isFinite(Date.parse(value)) ? formatTimestamp(value) : "Date unavailable";
const saveAlumniConnections = (nextConnections) => {
  if (!writeStored(STORAGE.connections, nextConnections)) return false;
  connections = nextConnections;
  return true;
};
const saveMentorshipRequests = (nextRequests) => {
  if (!writeStored(STORAGE.mentorship, nextRequests)) return false;
  mentorshipRequests = nextRequests;
  return true;
};

const renderAlumniFilters = () => {
  const filters = [
    ["#alumniYearFilter", "graduationYear", "Class of"],
    ["#alumniDepartmentFilter", "department", null],
    ["#alumniCompanyFilter", "company", null]
  ];
  filters.forEach(([selector, key, prefix]) => {
    const select = $(selector);
    if (key === "department") {
      setDepartmentOptions(selector, "All departments", "all");
      return;
    }
    const currentValue = select.value;
    const values = [...new Set(alumniProfiles.map((alumnus) => String(alumnus[key])))].sort();
    select.innerHTML = `<option value="all">${key === "graduationYear" ? "All graduation years" : `All ${key === "department" ? "departments" : "companies"}`}</option>${values.map((value) => `<option value="${escapeHTML(value)}">${escapeHTML(prefix ? `${prefix} ${value}` : value)}</option>`).join("")}`;
    if (values.includes(currentValue)) select.value = currentValue;
  });
};

const renderAlumni = () => {
  const query = $("#alumniSearch").value.trim().toLowerCase();
  const graduationYear = $("#alumniYearFilter").value;
  const department = $("#alumniDepartmentFilter").value;
  const company = $("#alumniCompanyFilter").value;
  const matches = alumniProfiles.filter((alumnus) => {
    const searchable = `${alumnus.name} ${alumnus.department} ${alumnus.company} ${alumnus.role} ${alumnus.skills.join(" ")} ${alumnus.bio}`.toLowerCase();
    return (graduationYear === "all" || String(alumnus.graduationYear) === graduationYear)
      && (department === "all" || alumnus.department === department)
      && (company === "all" || alumnus.company === company)
      && searchable.includes(query);
  });
  $("#alumniStatus").textContent = `${matches.length} alumni profile${matches.length === 1 ? "" : "s"}`;
  $("#alumniEmpty").classList.toggle("hidden", matches.length > 0);
  $("#alumniGrid").innerHTML = matches.map((alumnus) => {
    const request = getAlumniConnection(alumnus.id);
    const mentorship = getPendingMentorship(alumnus.id);
    const actionLabel = request
      ? request.status === "pending" ? "Withdraw request" : alumniStatusLabel(request)
      : "Request connection";
    const actionDisabled = request && request.status !== "pending";
    const status = request ? `<span class="alumni-connection-status status-${escapeHTML(request.status)}">${escapeHTML(alumniStatusLabel(request))}</span>` : `<span class="alumni-connection-status status-available">Open to connect</span>`;
    return `
      <article class="alumni-card">
        <div class="alumni-card-top"><span class="alumni-card-avatar alumni-avatar-${escapeHTML(alumnus.color)}" aria-hidden="true">${escapeHTML(alumnus.initials)}</span><span class="alumni-graduation">CLASS OF ${escapeHTML(alumnus.graduationYear)}</span></div>
        <div class="alumni-card-main"><h3>${escapeHTML(alumnus.name)} <span class="verified" aria-label="Alumni profile">✦</span></h3><p class="alumni-card-role">${escapeHTML(alumnus.role)} <span>at</span> ${escapeHTML(alumnus.company)}</p><p class="alumni-card-department">${escapeHTML(alumnus.department)}</p></div>
        <div class="alumni-card-skills" aria-label="Skills and expertise">${alumnus.skills.map((skill) => `<span>${escapeHTML(skill)}</span>`).join("")}</div>
        <p class="alumni-card-bio">${escapeHTML(alumnus.bio)}</p>
        <div class="alumni-card-status">${status}${mentorship ? `<span class="alumni-mentorship-status">Mentorship requested</span>` : ""}</div>
        <div class="alumni-card-actions">
          <button class="button button-primary alumni-connect-action" type="button" data-alumni-action="connect" data-alumni-id="${escapeHTML(alumnus.id)}"${actionDisabled ? " disabled" : ""}>${escapeHTML(actionLabel)}</button>
          <button class="button button-outline alumni-mentorship-action" type="button" data-alumni-action="mentorship" data-alumni-id="${escapeHTML(alumnus.id)}"${mentorship ? " disabled" : ""}>${mentorship ? "Mentorship requested" : "Ask for mentorship"}</button>
          <button class="alumni-detail-link" type="button" data-alumni-action="details" data-alumni-id="${escapeHTML(alumnus.id)}">View full profile <span aria-hidden="true">→</span></button>
        </div>
      </article>`;
  }).join("");
  renderAlumniRequests();
};

const renderAlumniRequests = () => {
  const signedIn = Boolean(currentStudent);
  $("#alumniRequestSignIn").classList.toggle("hidden", signedIn);
  $("#adviceSignIn").classList.toggle("hidden", signedIn);
  $("#alumniAdviceForm").classList.toggle("alumni-form-disabled", !signedIn);
  const requests = [
    ...connections.filter((item) => item.studentId === getAlumniStudentId() && item.type !== "mentorship"),
    ...mentorshipRequests.filter((item) => item.studentId === getAlumniStudentId())
  ].sort((first, second) => (Date.parse(second.createdAt) || 0) - (Date.parse(first.createdAt) || 0));
  $("#alumniRequestList").innerHTML = requests.map((request) => {
    const alumnus = alumniById.get(request.alumniId);
    if (!alumnus) return "";
    const isMentorship = request.type === "mentorship";
    const label = isMentorship ? "Mentorship" : "Connection";
    const statusLabel = alumniStatusLabel(request);
    const message = typeof request.message === "string" && request.message.trim()
      ? `<small class="alumni-request-message">“${escapeHTML(request.message)}”</small>`
      : "";
    return `<article class="alumni-request-row"><span class="alumni-request-icon" aria-hidden="true">${isMentorship ? "✦" : "↗"}</span><div class="alumni-request-copy"><strong>${label} request · ${escapeHTML(alumnus.name)}</strong><small>${escapeHTML(statusLabel)} · Saved in this browser · ${escapeHTML(formatAlumniRequestDate(request.createdAt))}</small>${message}</div>${request.status === "pending" ? `<button class="alumni-withdraw-button" type="button" data-request-id="${escapeHTML(request.id)}" data-request-type="${isMentorship ? "mentorship" : "connection"}">Remove</button>` : ""}</article>`;
  }).join("");
  if (signedIn && !requests.length) {
    $("#alumniRequestList").innerHTML = `<p class="alumni-request-empty">Your requests will appear here, along with their status.</p>`;
  }
};

const renderCareerAdvice = () => {
  const entries = [...careerAdvice].sort((first, second) => new Date(second.createdAt) - new Date(first.createdAt));
  $("#careerAdviceList").innerHTML = entries.map((entry) => `
    <article class="career-advice-card">
      <div class="career-advice-byline"><span class="career-advice-avatar" aria-hidden="true">${escapeHTML(getStudentInitials(entry.author || "Campus member"))}</span><span><strong>${escapeHTML(entry.author || "Campus member")}</strong><small>${escapeHTML(formatTimestamp(entry.createdAt))}</small></span></div>
      <h4>${escapeHTML(entry.title)}</h4><p>${escapeHTML(entry.body)}</p>
    </article>`).join("");
};

const renderAlumniModule = () => {
  renderAlumni();
  renderCareerAdvice();
};

const openAlumniDetails = (alumnus) => {
  selectedDetailAlumniId = alumnus.id;
  $("#alumniDetailAvatar").textContent = alumnus.initials;
  $("#alumniDetailAvatar").className = `alumni-card-avatar alumni-avatar-${alumnus.color}`;
  $("#alumniDetailName").textContent = alumnus.name;
  $("#alumniDetailRole").textContent = alumnus.role;
  $("#alumniDetailGraduation").textContent = `Graduated ${alumnus.graduationYear}`;
  $("#alumniDetailDepartment").textContent = alumnus.department;
  $("#alumniDetailCompany").textContent = alumnus.company;
  $("#alumniDetailBio").textContent = alumnus.bio;
  $("#alumniDetailSkills").innerHTML = alumnus.skills.map((skill) => `<span>${escapeHTML(skill)}</span>`).join("");
  const request = getAlumniConnection(alumnus.id);
  $("#alumniDetailConnect").disabled = Boolean(request);
  $("#alumniDetailConnect").textContent = request ? alumniStatusLabel(request) : "Send connection request";
  $("#alumniDetailMentorship").disabled = Boolean(getPendingMentorship(alumnus.id));
  $("#alumniDetailMentorship").textContent = getPendingMentorship(alumnus.id) ? "Mentorship requested" : "Ask for mentorship";
  openModal($("#alumniDetailModal"));
};

const requestAlumniConnection = (alumniId) => {
  if (!requireStudent("send an alumni connection request")) return;
  if (currentStudent.role !== "student") {
    toast("Only student accounts can send student connection requests.");
    return;
  }
  const alumnus = alumniById.get(alumniId);
  if (!alumnus) return toast("This alumni profile is unavailable.");
  const existing = getAlumniConnection(alumniId);
  if (existing && existing.status === "pending") {
    if (!saveAlumniConnections(connections.filter((item) => item.id !== existing.id))) return;
    toast(`The local request for ${alumnus.name} was removed. It had not been delivered.`);
    renderAlumni();
    renderPersonalDashboard();
    return;
  }
  if (existing) return;
  selectedConnectionAlumniId = alumniId;
  $("#connectionRequestForm").reset();
  $("#connectionRequestStatus").textContent = "";
  $("#connectionRequestSubtitle").textContent = `Add an optional message for ${alumnus.name}. This request will stay in this browser.`;
  openModal($("#connectionRequestModal"));
};

const submitConnectionRequest = (message) => {
  const alumnus = alumniById.get(selectedConnectionAlumniId);
  if (!currentStudent || currentStudent.role !== "student") {
    return showFormMessage($("#connectionRequestStatus"), "Log in with a student account to save a request.");
  }
  if (!alumnus) {
    return showFormMessage($("#connectionRequestStatus"), "Choose a valid alumni profile and try again.");
  }
  if (message.length > 500) {
    return showFormMessage($("#connectionRequestStatus"), "Keep your message under 500 characters.");
  }
  if (getAlumniConnection(alumnus.id)) {
    return showFormMessage($("#connectionRequestStatus"), "A request for this alumnus already exists in this browser.");
  }
  const request = {
    id: makeAlumniId("connection"),
    alumniId: alumnus.id,
    studentId: getAlumniStudentId(),
    studentName: currentStudent.name,
    message,
    type: "connection",
    status: "pending",
    createdAt: new Date().toISOString()
  };
  if (!saveAlumniConnections([...connections, request])) {
    return showFormMessage($("#connectionRequestStatus"), "The request could not be saved in this browser. Try again.");
  }
  closeModal($("#connectionRequestModal"));
  renderAlumni();
  renderPersonalDashboard();
  toast(`Request saved for ${alumnus.name} in this browser only; it has not been delivered.`);
};

$("#connectionRequestForm").addEventListener("submit", (event) => {
  event.preventDefault();
  submitConnectionRequest($("#connectionRequestMessage").value.trim());
});

const openMentorshipRequest = (alumniId) => {
  if (!requireStudent("ask an alum for mentorship")) return;
  const alumnus = alumniById.get(alumniId);
  if (!alumnus) return toast("This alumni profile is unavailable.");
  if (getPendingMentorship(alumniId)) return toast("You already have a pending mentorship request for this alum.");
  selectedAlumniId = alumniId;
  $("#mentorshipForm").reset();
  $("#mentorshipMessageStatus").textContent = "";
  $("#mentorshipSubtitle").textContent = `Tell ${alumnus.name} what kind of guidance would help you most.`;
  openModal($("#mentorshipModal"));
};

$("#alumniSearch").addEventListener("input", renderAlumni);
["#alumniYearFilter", "#alumniDepartmentFilter", "#alumniCompanyFilter"].forEach((selector) => $(selector).addEventListener("change", renderAlumni));
$("#alumniGrid").addEventListener("click", (event) => {
  const button = event.target.closest("[data-alumni-action]");
  if (!button) return;
  const alumnus = alumniById.get(button.dataset.alumniId);
  if (!alumnus) return;
  if (button.dataset.alumniAction === "connect") requestAlumniConnection(alumnus.id);
  if (button.dataset.alumniAction === "mentorship") openMentorshipRequest(alumnus.id);
  if (button.dataset.alumniAction === "details") openAlumniDetails(alumnus);
});

$("#alumniRequestList").addEventListener("click", (event) => {
  const button = event.target.closest("[data-request-id]");
  if (!button || !requireStudent("manage your alumni requests")) return;
  const source = button.dataset.requestType === "mentorship" ? mentorshipRequests : connections;
  const request = source.find((item) => item.id === button.dataset.requestId && item.studentId === getAlumniStudentId());
  if (!request || request.status !== "pending") return;
  if (button.dataset.requestType === "mentorship") {
    if (!saveMentorshipRequests(mentorshipRequests.filter((item) => item.id !== request.id))) return;
  } else if (!saveAlumniConnections(connections.filter((item) => item.id !== request.id))) return;
  renderAlumni();
  renderPersonalDashboard();
  toast("Your pending request was withdrawn.");
});

$("#alumniDetailConnect").addEventListener("click", () => {
  if (!selectedDetailAlumniId) return;
  closeModal($("#alumniDetailModal"));
  requestAlumniConnection(selectedDetailAlumniId);
});
$("#alumniDetailMentorship").addEventListener("click", () => {
  if (!selectedDetailAlumniId) return;
  closeModal($("#alumniDetailModal"));
  openMentorshipRequest(selectedDetailAlumniId);
});

$("#mentorshipForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const message = $("#mentorshipMessage").value.trim();
  const status = $("#mentorshipMessageStatus");
  if (!requireStudent("send a mentorship request")) return;
  if (!selectedAlumniId || !alumniById.has(selectedAlumniId)) return showFormMessage(status, "Choose an alumni profile and try again.");
  if (message.length < 20) return showFormMessage(status, "Add at least 20 characters so the alum can understand what guidance you need.");
  if (message.length > 500) return showFormMessage(status, "Keep your request under 500 characters.");
  if (getPendingMentorship(selectedAlumniId)) return showFormMessage(status, "You already have a pending mentorship request for this alum.");
  const alumnus = alumniById.get(selectedAlumniId);
  const request = { id: makeAlumniId("mentorship"), alumniId: selectedAlumniId, studentId: getAlumniStudentId(), studentName: currentStudent.name, message, type: "mentorship", status: "pending", createdAt: new Date().toISOString() };
  if (!saveMentorshipRequests([...mentorshipRequests, request])) return showFormMessage(status, "Your mentorship request could not be saved. Check browser storage and try again.");
  closeModal($("#mentorshipModal"));
  renderAlumni();
  renderPersonalDashboard();
  toast(`Mentorship request saved for ${alumnus.name} in this browser only; it has not been delivered.`);
});

$("#alumniAdviceForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const message = $("#adviceMessage");
  if (!requireStudent("share career advice")) return;
  const title = $("#adviceTitle").value.trim();
  const body = $("#adviceBody").value.trim();
  if (title.length < 5 || body.length < 20) return showFormMessage(message, "Add a title of at least 5 characters and advice of at least 20 characters.");
  if (title.length > 100 || body.length > 1000) return showFormMessage(message, "Keep the title under 100 characters and the advice under 1,000 characters.");
  const entry = { id: makeAlumniId("advice"), author: currentStudent.name, title, body, createdAt: new Date().toISOString() };
  const nextAdvice = [entry, ...careerAdvice];
  if (!writeStored(STORAGE.careerAdvice, nextAdvice)) return showFormMessage(message, "Your advice could not be saved. Check browser storage and try again.");
  careerAdvice = nextAdvice;
  $("#alumniAdviceForm").reset();
  showFormMessage(message, "Your experience has been shared with the campus community.", "success");
  renderCareerAdvice();
});

// Project preview buttons are not alumni requests.
document.addEventListener("click", (event) => {
  const button = event.target.closest(".connect-button");
  if (button && !button.dataset.person) {
    showInfo("Project details", "This is a student-shared project preview.", "MAKE A CONNECTION");
  }
});

const renderPersonalDashboard = () => {
  if (!currentStudent) return;
  const upcomingEvents = getUpcomingEvents();
  const studentId = String(getStudentId() || "");
  const sameStudent = (id) => String(id || "").toLowerCase() === studentId.toLowerCase();
  const activity = [];
  const addActivity = (kind, title, value, href, icon) => {
    const timestamp = Date.parse(value);
    if (!value || !Number.isFinite(timestamp)) return;
    activity.push({ kind, title, timestamp, date: new Date(timestamp).toISOString(), href, icon });
  };

  $("#dashboardDiscussionCount").textContent = String(discussions.length);
  $("#dashboardProjectCount").textContent = String(projects.length);
  $("#dashboardResourceCount").textContent = String(resources.length);
  $("#dashboardEventCount").textContent = String(upcomingEvents.length);

  discussions.forEach((post) => {
    if (sameStudent(post.authorId)) addActivity("Discussion posted", post.title, post.postedAt, "#community", "◉");
    (Array.isArray(post.comments) ? post.comments : [])
      .filter((comment) => sameStudent(comment.authorId))
      .forEach((comment) => addActivity("Comment added", post.title, comment.postedAt, "#community", "↩"));
  });

  projects.filter((project) => sameStudent(project.authorId)).forEach((project) => {
    const updateTime = Date.parse(project.updatedAt);
    const createTime = Date.parse(project.createdAt);
    const wasUpdated = Number.isFinite(updateTime) && (!Number.isFinite(createTime) || updateTime > createTime);
    addActivity(wasUpdated ? "Project updated" : "Project shared", project.title, wasUpdated ? project.updatedAt : project.createdAt, "#projects", "✳");
  });

  resources.filter((resource) => sameStudent(resource.authorId)).forEach((resource) => {
    addActivity("Study material shared", resource.title, resource.activityTimestamp, "#resources", "▤");
  });

  connections.filter((request) => sameStudent(request.studentId)
    && request.type !== "mentorship"
    && !String(request.id || "").startsWith("legacy-"))
    .forEach((request) => {
      const alumnus = alumniById.get(request.alumniId);
      if (alumnus) addActivity("Connection request sent", alumnus.name, request.createdAt, "#alumni", "↗");
    });

  mentorshipRequests.filter((request) => sameStudent(request.studentId))
    .forEach((request) => {
      const alumnus = alumniById.get(request.alumniId);
      if (alumnus) addActivity("Mentorship request sent", alumnus.name, request.createdAt, "#alumni", "✦");
    });

  activity.sort((first, second) => second.timestamp - first.timestamp);
  const recentActivity = activity.slice(0, 5);

  $("#dashboardActivity").innerHTML = recentActivity.length
    ? recentActivity.map((item) => `<a class="dashboard-activity-item" href="${item.href}"><span class="activity-icon" aria-hidden="true">${item.icon}</span><span class="activity-copy"><strong>${escapeHTML(item.kind)}: ${escapeHTML(item.title)}</strong><small>${escapeHTML(formatTimestamp(item.date))}</small></span><span class="feature-arrow" aria-hidden="true">↗</span></a>`).join("")
    : `<p class="dashboard-activity-empty">Your recent discussions, projects, study materials, and alumni requests will appear here.</p>`;

  const registeredIds = new Set(getRegisteredEventIds());
  $("#dashboardUpcomingEvents").innerHTML = upcomingEvents.slice(0, 3).map((campusEvent) => {
    const date = new Date(campusEvent.dateTime);
    const month = new Intl.DateTimeFormat(undefined, { month: "short" }).format(date);
    return `
      <a class="dashboard-upcoming-item" href="#events">
        <span class="dashboard-event-date"><strong>${escapeHTML(month)}</strong><b>${date.getDate()}</b></span>
        <span class="dashboard-upcoming-copy"><strong>${escapeHTML(campusEvent.title)}</strong><small>${escapeHTML(formatEventDate(campusEvent.dateTime))} · ${escapeHTML(campusEvent.venue)}</small></span>
        ${registeredIds.has(campusEvent.id) ? `<span class="dashboard-event-registered">Registered</span>` : `<span class="feature-arrow" aria-hidden="true">↗</span>`}
      </a>`;
  }).join("");
  $("#dashboardUpcomingEmpty").classList.toggle("hidden", upcomingEvents.length > 0);
};

const adminEmptyRow = (columnCount, message) => `<tr><td class="admin-empty-cell" colspan="${columnCount}">${escapeHTML(message)}</td></tr>`;

const renderAdminDashboard = () => {
  $("#adminStudentCount").textContent = String(students.length);
  $("#adminDiscussionCount").textContent = String(discussions.length);
  $("#adminProjectCount").textContent = String(projects.length);
  $("#adminResourceCount").textContent = String(resources.length);

  const sortedStudents = [...students].sort((first, second) => String(first.name || "").localeCompare(String(second.name || "")));
  $("#adminStudentRows").innerHTML = sortedStudents.length ? sortedStudents.map((student) => `
    <tr>
      <td><strong>${escapeHTML(student.name || "Unnamed student")}</strong><small>${escapeHTML(student.role || "student")}</small></td>
      <td>${escapeHTML(student.email || "Not provided")}</td>
      <td>${escapeHTML(student.department || "Not provided")}</td>
      <td>${escapeHTML(student.year || "Not provided")}</td>
    </tr>`).join("") : adminEmptyRow(4, "No locally registered students yet.");

  const sortedDiscussions = [...discussions].sort((first, second) => new Date(second.postedAt) - new Date(first.postedAt));
  $("#adminDiscussionRows").innerHTML = sortedDiscussions.length ? sortedDiscussions.map((post) => `
    <tr>
      <td><strong>${escapeHTML(post.title)}</strong><small>${escapeHTML(post.description)}</small></td>
      <td>${escapeHTML(post.name || "Campus student")}</td>
      <td>${escapeHTML(post.category || "General")}</td>
      <td>${post.comments.length} comments · ${post.likes} likes</td>
      <td>${escapeHTML(formatTimestamp(post.postedAt))}</td>
      <td><button class="admin-action-button admin-danger-button" type="button" data-admin-action="delete-discussion" data-admin-id="${escapeHTML(post.id)}">Remove</button></td>
    </tr>`).join("") : adminEmptyRow(6, "No discussions to review.");

  $("#adminProjectRows").innerHTML = projects.length ? projects.map((project) => `
    <tr>
      <td><strong>${escapeHTML(project.title)}</strong><small>${escapeHTML(project.description)}</small></td>
      <td>${escapeHTML(project.author || "Campus student")}</td>
      <td>${escapeHTML(project.department || "Not specified")}</td>
      <td>${escapeHTML(project.technologies || "Not specified")}</td>
      <td><div class="admin-row-actions"><button class="admin-action-button" type="button" data-admin-action="edit-project" data-admin-id="${escapeHTML(project.id)}">Edit</button><button class="admin-action-button admin-danger-button" type="button" data-admin-action="delete-project" data-admin-id="${escapeHTML(project.id)}">Remove</button></div></td>
    </tr>`).join("") : adminEmptyRow(5, "No shared projects to review.");

  $("#adminResourceRows").innerHTML = resources.length ? resources.map((resource) => `
    <tr>
      <td><strong>${escapeHTML(resource.title)}</strong><small>${escapeHTML(resource.fileName || "No file attached")}</small></td>
      <td>${escapeHTML([resource.subject, resource.topic].filter(Boolean).join(" · ") || "Not specified")}</td>
      <td>${escapeHTML(resource.department || "Not specified")}</td>
      <td>${escapeHTML(resource.semester || "Not specified")}</td>
      <td>${escapeHTML(resource.author || "Campus student")}</td>
    </tr>`).join("") : adminEmptyRow(5, "No study materials have been shared.");

  const registrations = [];
  const seenRegistrations = new Set();
  Object.entries(rsvps).forEach(([studentKey, registeredIds]) => {
    if (!Array.isArray(registeredIds)) return;
    registeredIds.forEach((registeredId) => {
      const event = events.find((item) => item.id === registeredId || item.title === registeredId);
      if (!event) return;
      const student = students.find((item) => [item.id, item.email]
        .some((value) => String(value || "").toLowerCase() === studentKey.toLowerCase()));
      const registrationKey = `${student ? student.id || student.email : studentKey}:${event.id}`;
      if (seenRegistrations.has(registrationKey)) return;
      seenRegistrations.add(registrationKey);
      registrations.push({ event, student });
    });
  });
  $("#adminEventRows").innerHTML = registrations.length ? registrations.map(({ event, student }) => `
    <tr>
      <td><strong>${escapeHTML(event.title)}</strong><small>${escapeHTML(formatEventDate(event.dateTime))} · ${escapeHTML(event.venue)}</small></td>
      <td>${escapeHTML(student ? student.name : "Student record unavailable")}</td>
      <td>${escapeHTML(student ? student.email : "Not available")}</td>
      <td>${escapeHTML(student ? student.department : "Not available")}</td>
      <td><span class="admin-status-pill">Registered</span></td>
    </tr>`).join("") : adminEmptyRow(5, "No event registrations are stored in this browser.");

  const alumniRequests = [
    ...connections.filter((request) => request.type !== "mentorship").map((request) => ({ ...request, requestType: "Connection" })),
    ...mentorshipRequests.map((request) => ({ ...request, requestType: "Mentorship" }))
  ].filter((request) => alumniById.has(request.alumniId))
    .sort((first, second) => new Date(second.createdAt) - new Date(first.createdAt));
  $("#adminAlumniRows").innerHTML = alumniRequests.length ? alumniRequests.map((request) => {
    const alumnus = alumniById.get(request.alumniId);
    const student = students.find((item) => String(item.id || item.email || "") === String(request.studentId || ""));
    return `
      <tr>
        <td><strong>${request.requestType} request</strong><small>${request.requestType === "Mentorship" ? "Mentorship" : "Connection"}</small></td>
        <td>${escapeHTML(request.studentName || (student && student.name) || "Campus student")}</td>
        <td><strong>${escapeHTML(alumnus.name)}</strong><small>${escapeHTML(alumnus.role)} · ${escapeHTML(alumnus.company)}</small></td>
        <td>${escapeHTML(request.message || "No message included")}</td>
        <td><span class="admin-status-pill">${escapeHTML(alumniStatusLabel(request))}</span></td>
        <td>${escapeHTML(formatAlumniRequestDate(request.createdAt))}</td>
      </tr>`;
  }).join("") : adminEmptyRow(6, "No alumni connection or mentorship requests are stored in this browser.");
};

$$("[data-admin-tab]").forEach((button) => {
  button.addEventListener("click", () => {
    $$("[data-admin-tab]").forEach((tab) => {
      const active = tab === button;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-current", String(active));
    });
    $$(".admin-panel").forEach((panel) => panel.classList.toggle("hidden", panel.id !== button.dataset.adminTab));
  });
});

$("#adminDiscussionRows").addEventListener("click", (event) => {
  const button = event.target.closest('[data-admin-action="delete-discussion"]');
  if (!button) return;
  const post = discussions.find((item) => item.id === button.dataset.adminId);
  if (!post || !window.confirm(`Remove the discussion "${post.title}" from this browser?`)) return;
  const nextDiscussions = discussions.filter((item) => item.id !== post.id);
  if (!writeStored(STORAGE.posts, nextDiscussions)) return;
  discussions = nextDiscussions;
  renderDiscussions();
  renderAdminDashboard();
  renderPersonalDashboard();
});

$("#adminProjectRows").addEventListener("click", (event) => {
  const button = event.target.closest("[data-admin-action]");
  if (!button) return;
  const project = projects.find((item) => item.id === button.dataset.adminId);
  if (!project) return;
  if (button.dataset.adminAction === "edit-project") {
    openProjectForm(project, true);
    return;
  }
  if (button.dataset.adminAction !== "delete-project" || !window.confirm(`Remove "${project.title}" from this browser?`)) return;
  const nextProjects = projects.filter((item) => item.id !== project.id);
  if (!writeStored(STORAGE.projects, nextProjects)) return;
  projects = nextProjects;
  renderProjects();
  renderAdminDashboard();
  renderPersonalDashboard();
});

$("#quickCreateDiscussion").addEventListener("click", () => {
  navigateToPage("community");
  window.setTimeout(() => $("#postTitle").focus(), 450);
});

const renderAll = () => {
  renderStudentSession();
  renderProjects();
  renderResources();
  renderEvents();
  renderAlumniFilters();
  renderAlumniModule();
  renderAdminDashboard();
};

// Chat history stays in this browser and is separated by the signed-in student.
const chatPanel = $("#chatPanel");
const CHAT_MAX_MESSAGES = 100;
const CHAT_CONTEXT_MESSAGES = 12;
const CHAT_MAX_HISTORY_TEXT = 4000;
const getChatScope = () => currentStudent
  ? `student:${String(currentStudent.id || currentStudent.email || "unknown")}`
  : "guest";
const normalizeChatConversations = (items) => Array.isArray(items) ? items
  .filter((item) => item && typeof item === "object" && typeof item.id === "string" && Array.isArray(item.messages))
  .map((item) => ({
    id: item.id.slice(0, 100),
    title: String(item.title || "New conversation").slice(0, 80),
    updatedAt: String(item.updatedAt || ""),
    messages: item.messages
      .filter((message) => message && ["user", "assistant", "error"].includes(message.role) && typeof message.text === "string")
      .slice(-CHAT_MAX_MESSAGES)
      .map((message) => ({ role: message.role, text: message.text.slice(0, CHAT_MAX_HISTORY_TEXT), createdAt: String(message.createdAt || "") }))
  })) : [];
let activeChatScope = getChatScope();
let chatConversations = [];
let activeChatId = null;
let pendingChatRequest = false;

const readChatStore = () => {
  const stored = readStored(STORAGE.assistantChats, {});
  return stored && typeof stored === "object" && !Array.isArray(stored) ? stored : {};
};
const saveChatScope = (scope, conversations) => {
  const nextStore = readChatStore();
  nextStore[scope] = normalizeChatConversations(conversations);
  return writeStored(STORAGE.assistantChats, nextStore);
};
const activeChat = () => chatConversations.find((conversation) => conversation.id === activeChatId) || null;

const renderChatSidebar = () => {
  const ordered = [...chatConversations].sort((first, second) => new Date(second.updatedAt) - new Date(first.updatedAt));
  $("#chatHistoryList").innerHTML = ordered.length ? ordered.map((conversation) => `
    <div class="chat-history-row${conversation.id === activeChatId ? " is-active" : ""}">
      <button class="chat-history-select" type="button" data-chat-id="${escapeHTML(conversation.id)}" aria-current="${conversation.id === activeChatId ? "page" : "false"}">
        <strong>${escapeHTML(conversation.title)}</strong><small>${conversation.messages.length} message${conversation.messages.length === 1 ? "" : "s"}</small>
      </button>
      <button class="chat-history-delete" type="button" data-delete-chat-id="${escapeHTML(conversation.id)}" aria-label="Delete ${escapeHTML(conversation.title)}">×</button>
    </div>`).join("") : `<p class="chat-history-empty">Your conversations will appear here.</p>`;
};

const formatChatTime = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(date);
};

const renderChatConversation = () => {
  const conversation = activeChat();
  $("#chatConversationTitle").textContent = conversation ? conversation.title : "New conversation";
  $("#chatWelcome").classList.toggle("hidden", Boolean(conversation && conversation.messages.length));
  $("#chatMessages").innerHTML = conversation ? conversation.messages.map((message) => {
    const roleLabel = message.role === "user" ? "You" : message.role === "error" ? "Service notice" : "Student Assistant";
    const bubbleClass = message.role === "user" ? "user-message" : message.role === "error" ? "chat-error-message" : "assistant-message";
    const safeText = escapeHTML(message.text).replace(/\r?\n/g, "<br>");
    return `<article class="chat-message ${bubbleClass}"><strong class="chat-message-author">${roleLabel}</strong><p>${safeText}</p><time>${escapeHTML(formatChatTime(message.createdAt))}</time></article>`;
  }).join("") : "";
  $("#chatMessages").scrollTop = $("#chatMessages").scrollHeight;
  const isPending = pendingChatRequest && conversation && conversation.id === pendingChatRequest.conversationId && activeChatScope === pendingChatRequest.scope;
  $("#chatTypingIndicator").classList.toggle("hidden", !isPending);
  $("#chatSendButton").disabled = pendingChatRequest || !$("#chatInput").value.trim();
  renderChatSidebar();
};

const renderChatForCurrentUser = () => {
  const nextScope = getChatScope();
  if (nextScope === activeChatScope && chatConversations.length) {
    renderChatSidebar();
    renderChatConversation();
    return;
  }
  activeChatScope = nextScope;
  chatConversations = normalizeChatConversations(readChatStore()[activeChatScope]);
  activeChatId = null;
  renderChatSidebar();
  renderChatConversation();
};

const openChat = () => {
  chatPanel.classList.add("open");
  chatPanel.setAttribute("aria-hidden", "false");
  $("#chatLauncher").setAttribute("aria-expanded", "true");
  $("#chatInput").focus();
};
function closeChat() {
  chatPanel.classList.remove("open");
  chatPanel.setAttribute("aria-hidden", "true");
  $("#chatLauncher").setAttribute("aria-expanded", "false");
}
$("#chatLauncher").addEventListener("click", openChat);
$("#chatClose").addEventListener("click", closeChat);

const startNewChat = () => {
  activeChatId = null;
  $("#chatInput").value = "";
  renderChatConversation();
  $("#chatInput").focus();
};
const addChatMessage = (conversation, role, text) => {
  const message = { role, text, createdAt: new Date().toISOString() };
  conversation.messages.push(message);
  conversation.updatedAt = message.createdAt;
  if (conversation.messages.filter((item) => item.role !== "error").length === 1 && role === "user") {
    conversation.title = text.trim().replace(/\s+/g, " ").slice(0, 54) || "New conversation";
  }
  if (conversation.messages.length > CHAT_MAX_MESSAGES) conversation.messages.splice(0, conversation.messages.length - CHAT_MAX_MESSAGES);
  return message;
};

const appendAssistantResponse = (scope, conversationId, role, text) => {
  const stored = readChatStore();
  const scopedConversations = scope === activeChatScope
    ? chatConversations
    : normalizeChatConversations(stored[scope]);
  const conversation = scopedConversations.find((item) => item.id === conversationId);
  if (!conversation) return;
  addChatMessage(conversation, role, text);
  if (!saveChatScope(scope, scopedConversations)) return;
  if (scope === activeChatScope) {
    chatConversations = scopedConversations;
    renderChatConversation();
  }
};

const sendChatMessage = async (value) => {
  const message = value.trim();
  if (!message || pendingChatRequest) return;
  const scope = activeChatScope;
  let conversation = activeChat();
  if (!conversation) {
    conversation = { id: makeAlumniId("chat"), title: "New conversation", updatedAt: new Date().toISOString(), messages: [] };
    chatConversations.unshift(conversation);
    activeChatId = conversation.id;
  }
  addChatMessage(conversation, "user", message);
  $("#chatInput").value = "";
  if (!saveChatScope(scope, chatConversations)) {
    addChatMessage(conversation, "error", "This message could not be saved. Check browser storage and try again.");
    renderChatConversation();
    return;
  }

  const conversationId = conversation.id;
  const history = conversation.messages
    .filter((item) => item.role === "user" || item.role === "assistant")
    .slice(0, -1)
    .slice(-CHAT_CONTEXT_MESSAGES)
    .map((item) => ({ role: item.role, text: item.text }));
  pendingChatRequest = { scope, conversationId };
  renderChatConversation();
  try {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 50000);
    let response;
    try {
      response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, history }),
        signal: controller.signal
      });
    } finally {
      window.clearTimeout(timeoutId);
    }
    let result;
    try {
      result = await response.json();
    } catch {
      throw new Error("The server returned an unexpected response. Open the app at http://127.0.0.1:3000 and restart node server.js if needed.");
    }
    if (!response.ok) throw new Error(result.error || "The AI service is unavailable. Please try again.");
    if (typeof result.reply !== "string" || !result.reply.trim()) throw new Error("The AI service returned an empty answer. Please try again.");
    appendAssistantResponse(scope, conversationId, "assistant", result.reply.trim());
  } catch (error) {
    const errorText = error.name === "AbortError"
      ? "The request took too long. Check your connection and try again."
      : error.message.includes("Failed to fetch") || error instanceof TypeError
        ? "The AI service is unavailable. Start the Campus Connect server and check your Gemini setup, then try again."
        : error.message;
    appendAssistantResponse(scope, conversationId, "error", errorText);
  } finally {
    pendingChatRequest = false;
    renderChatConversation();
  }
};

$("#chatForm").addEventListener("submit", (event) => {
  event.preventDefault();
  void sendChatMessage($("#chatInput").value);
});
$("#chatInput").addEventListener("input", renderChatConversation);
$("#chatInput").addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    $("#chatForm").requestSubmit();
  }
});
$("#newChatButton").addEventListener("click", startNewChat);
$("#clearChatButton").addEventListener("click", () => {
  const conversation = activeChat();
  if (!conversation) return;
  chatConversations = chatConversations.filter((item) => item.id !== conversation.id);
  activeChatId = null;
  if (saveChatScope(activeChatScope, chatConversations)) {
    renderChatConversation();
    toast("The current conversation was cleared.");
  }
});
$("#clearHistoryButton").addEventListener("click", () => {
  if (!chatConversations.length) return;
  if (!window.confirm("Clear all saved Student Assistant conversations for this account?")) return;
  chatConversations = [];
  activeChatId = null;
  if (saveChatScope(activeChatScope, chatConversations)) {
    renderChatConversation();
    toast("All Student Assistant history was cleared.");
  }
});
$("#chatHistoryList").addEventListener("click", (event) => {
  const deleteButton = event.target.closest("[data-delete-chat-id]");
  if (deleteButton) {
    chatConversations = chatConversations.filter((item) => item.id !== deleteButton.dataset.deleteChatId);
    if (activeChatId === deleteButton.dataset.deleteChatId) activeChatId = null;
    if (saveChatScope(activeChatScope, chatConversations)) renderChatConversation();
    return;
  }
  const selectButton = event.target.closest("[data-chat-id]");
  if (!selectButton) return;
  activeChatId = selectButton.dataset.chatId;
  renderChatConversation();
});
$$("[data-chat-prompt]").forEach((button) => button.addEventListener("click", () => sendChatMessage(button.dataset.chatPrompt)));

const checkChatService = async () => {
  try {
    const response = await fetch("/api/status");
    if (!response.ok) throw new Error("The local server is not available.");
    const status = await response.json();
    if (status.mode === "gemini") {
      $("#chatMode").textContent = "GEMINI AI";
      $("#chatStatusText").textContent = "Gemini is connected. Don’t include passwords or private information in your questions.";
      $("#chatStatusBanner").classList.remove("is-demo");
      $("#chatOpenLocalApp").classList.add("hidden");
    } else {
      $("#chatMode").textContent = "DEMO MODE";
      $("#chatStatusText").textContent = status.message || "Demo mode: add GEMINI_API_KEY to .env and restart the server to enable AI answers.";
      $("#chatStatusBanner").classList.add("is-demo");
      $("#chatOpenLocalApp").classList.add("hidden");
    }
  } catch {
    $("#chatMode").textContent = "DEMO MODE";
    $("#chatStatusText").textContent = "The browser cannot reach the local AI service. Open the server version below; if it is unavailable, run node server.js.";
    $("#chatStatusBanner").classList.add("is-demo");
    $("#chatOpenLocalApp").classList.remove("hidden");
  }
};
void checkChatService();

const pageRoutes = {
  home: ["home", "dashboard", "closingCta"],
  studentDashboard: ["studentDashboard"],
  community: ["community"],
  projects: ["projects"],
  resources: ["resources"],
  events: ["events"],
  alumni: ["alumni"],
  adminDashboard: ["adminDashboard"]
};
const pageTitles = {
  home: "Campus Connect — Your campus, connected",
  studentDashboard: "Dashboard — Campus Connect",
  community: "Discussion Forum — Campus Connect",
  projects: "Projects — Campus Connect",
  resources: "Notes & Resources — Campus Connect",
  events: "Events — Campus Connect",
  alumni: "Alumni — Campus Connect",
  adminDashboard: "Admin preview — Campus Connect"
};

function renderRoute() {
  const requestedPage = window.location.hash.slice(1);
  let page = Object.prototype.hasOwnProperty.call(pageRoutes, requestedPage)
    ? requestedPage
    : currentStudent ? "studentDashboard" : "home";
  if (page === "studentDashboard" && !currentStudent) page = "home";

  if (requestedPage !== page) history.replaceState(null, "", `#${page}`);

  const visibleSections = new Set(pageRoutes[page]);
  Array.from($("#pageContent").children).forEach((section) => {
    section.classList.toggle("hidden", !visibleSections.has(section.id));
  });

  const showSidebar = Boolean((currentStudent && page !== "home") || page === "adminDashboard");
  $("#dashboardSidebar").classList.toggle("hidden", !showSidebar);
  $("#pageLayout").classList.toggle("has-sidebar", showSidebar);

  $$(".nav-link, .dashboard-side-link").forEach((link) => {
    const active = link.getAttribute("href") === `#${page}`;
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  document.title = pageTitles[page];
  if (page === "adminDashboard") renderAdminDashboard();
}

function navigateToPage(page) {
  if (!Object.prototype.hasOwnProperty.call(pageRoutes, page)) return;
  const nextHash = `#${page}`;
  if (window.location.hash !== nextHash) history.pushState(null, "", nextHash);
  renderRoute();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.addEventListener("click", (event) => {
  const link = event.target.closest('a[href^="#"]');
  if (!link) return;
  const page = link.getAttribute("href").slice(1);
  if (!Object.prototype.hasOwnProperty.call(pageRoutes, page)) return;
  event.preventDefault();
  navigateToPage(page);
});
window.addEventListener("popstate", renderRoute);
window.addEventListener("hashchange", renderRoute);

renderAll();
void migrateLegacyResourceFiles();
renderRoute();
