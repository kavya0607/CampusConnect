const API_URL = "http://localhost:3000";

// ===============================
// HTML ELEMENTS
// ===============================

const backendStatus = document.getElementById("backendStatus");
const searchInput = document.getElementById("searchInput");
const noResults = document.getElementById("noResults");
const subjectFilter = document.getElementById("subjectFilter");
const sortFilter = document.getElementById("sortFilter");

const uploadSubject = document.getElementById("uploadSubject");
const fileInput = document.getElementById("fileInput");
const uploadBtn = document.getElementById("uploadBtn");
const uploadMessage = document.getElementById("uploadMessage");
const uploadedFiles = document.getElementById("uploadedFiles");

const resourceDetails = document.getElementById("resourceDetails");
const resourceTitle = document.getElementById("resourceTitle");
const resourceList = document.getElementById("resourceList");
const closeResources = document.getElementById("closeResources");

// AUTHENTICATION
const authSection = document.getElementById("authSection");
const authTitle = document.getElementById("authTitle");
const signupNameGroup = document.getElementById("signupNameGroup");
const signupName = document.getElementById("signupName");
const authEmail = document.getElementById("authEmail");
const authPassword = document.getElementById("authPassword");
const authSubmitBtn = document.getElementById("authSubmitBtn");
const authSwitchBtn = document.getElementById("authSwitchBtn");
const authSwitchText = document.getElementById("authSwitchText");
const authMessage = document.getElementById("authMessage");
const authNavLink = document.getElementById("authNavLink");
const userGreeting = document.getElementById("userGreeting");
const logoutBtn = document.getElementById("logoutBtn");

// MY UPLOADS
const myUploadsSection = document.getElementById("myUploadsSection");
const myUploadsNavLink = document.getElementById("myUploadsNavLink");
const myUploadsList = document.getElementById("myUploadsList");
const myUploadsMessage = document.getElementById("myUploadsMessage");
const refreshMyUploadsBtn = document.getElementById("refreshMyUploadsBtn");

// MY BOOKMARKS
const myBookmarksSection = document.getElementById("myBookmarksSection");
const myBookmarksNavLink = document.getElementById("myBookmarksNavLink");
const myBookmarksList = document.getElementById("myBookmarksList");
const myBookmarksMessage = document.getElementById("myBookmarksMessage");
const refreshMyBookmarksBtn = document.getElementById("refreshMyBookmarksBtn");

// ===============================
// GLOBAL VARIABLES
// ===============================

let isSignupMode = false;
let bookmarkedIds = new Set();
let allSavedResources = [];
const ratingCache = new Map();
let filterRenderId = 0;


// ===============================
// USER SESSION FUNCTIONS
// ===============================

function getToken() {
    return sessionStorage.getItem("campusToken");
}

function getCurrentUser() {
    try {
        return JSON.parse(sessionStorage.getItem("campusUser"));
    } catch (error) {
        return null;
    }
}

function getUserId() {
    const user = getCurrentUser();
    return user ? (user.id || user._id) : null;
}


// ===============================
// CHECK BACKEND
// ===============================

async function checkBackend() {
    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Backend connection failed");
        }

        backendStatus.textContent =
            "Connected to CampusConnect Backend!";

        backendStatus.style.color = "green";

    } catch (error) {
        backendStatus.textContent =
            "Backend not connected. Please start the server.";

        backendStatus.style.color = "red";

        console.error("Backend error:", error);
    }
}


// ===============================
// LOGIN / SIGNUP MODE
// ===============================

function updateAuthMode() {
    authMessage.textContent = "";

    if (isSignupMode) {
        authTitle.textContent = "Create Your Account";
        signupNameGroup.hidden = false;
        authSubmitBtn.textContent = "Sign Up";

        authSwitchText.firstChild.textContent =
            "Already have an account? ";

        authSwitchBtn.textContent = "Login";

    } else {
        authTitle.textContent = "Login to Your Account";
        signupNameGroup.hidden = true;
        authSubmitBtn.textContent = "Login";

        authSwitchText.firstChild.textContent =
            "Don't have an account? ";

        authSwitchBtn.textContent = "Sign Up";
    }
}

authSwitchBtn.addEventListener("click", function () {
    isSignupMode = !isSignupMode;
    updateAuthMode();
});


// ===============================
// UPDATE USER INTERFACE
// ===============================

function updateUserInterface() {
    const user = getCurrentUser();
    const loggedIn = Boolean(user && getToken());

    if (loggedIn) {
        userGreeting.textContent = `Hi, ${user.name} 👋`;

        logoutBtn.hidden = false;
        authNavLink.textContent = "My Account";

        myUploadsNavLink.hidden = false;
        myBookmarksNavLink.hidden = false;

        authTitle.textContent = "You're logged in!";
        authMessage.textContent = "Welcome to CampusConnect 💜";
        authMessage.style.color = "green";

        authSubmitBtn.hidden = true;
        authSwitchText.hidden = true;
        signupNameGroup.hidden = true;
        authEmail.hidden = true;
        authPassword.hidden = true;

        loadMyUploads();
        loadMyBookmarks();

    } else {
        userGreeting.textContent = "";
        logoutBtn.hidden = true;
        authNavLink.textContent = "Login / Sign Up";

        myUploadsNavLink.hidden = true;
        myBookmarksNavLink.hidden = true;

        myUploadsSection.hidden = true;
        myBookmarksSection.hidden = true;

        myUploadsList.replaceChildren();
        myBookmarksList.replaceChildren();

        myUploadsMessage.textContent = "";
        myBookmarksMessage.textContent = "";

        bookmarkedIds.clear();

        authSubmitBtn.hidden = false;
        authSwitchText.hidden = false;
        authEmail.hidden = false;
        authPassword.hidden = false;

        updateAuthMode();
    }

    loadSavedFiles();
}


// ===============================
// LOGIN / SIGNUP API
// ===============================

authSubmitBtn.addEventListener("click", async function () {
    const email = authEmail.value.trim();
    const password = authPassword.value;
    const name = signupName.value.trim();

    if (!email || !password || (isSignupMode && !name)) {
        authMessage.textContent = "Please fill all the fields!";
        authMessage.style.color = "red";
        return;
    }

    if (isSignupMode && password.length < 6) {
        authMessage.textContent =
            "Password must be at least 6 characters!";

        authMessage.style.color = "red";
        return;
    }

    const endpoint = isSignupMode
        ? "/api/auth/signup"
        : "/api/auth/login";

    const requestData = isSignupMode
        ? { name, email, password }
        : { email, password };

    authSubmitBtn.disabled = true;
    authMessage.textContent = "Please wait...";
    authMessage.style.color = "#9333ea";

    try {
        const response = await fetch(`${API_URL}${endpoint}`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(requestData)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.message || "Authentication failed!"
            );
        }

        sessionStorage.setItem("campusToken", result.token);

        sessionStorage.setItem(
            "campusUser",
            JSON.stringify(result.user)
        );

        authEmail.value = "";
        authPassword.value = "";
        signupName.value = "";

        updateUserInterface();

    } catch (error) {
        authMessage.textContent = error.message;
        authMessage.style.color = "red";

        console.error("Authentication error:", error);

    } finally {
        authSubmitBtn.disabled = false;
    }
});


// ===============================
// LOGOUT
// ===============================

logoutBtn.addEventListener("click", function () {
    sessionStorage.removeItem("campusToken");
    sessionStorage.removeItem("campusUser");

    updateUserInterface();

    authMessage.textContent =
        "You have logged out successfully!";

    authMessage.style.color = "green";

    authSection.scrollIntoView({
        behavior: "smooth"
    });
});


// ===============================
// SEARCH AND FILTER
// ===============================

function updateSubjectCards() {
    const searchText =
        searchInput.value.trim().toLowerCase();

    const selectedSubject =
        subjectFilter ? subjectFilter.value : "all";

    const cards =
        document.querySelectorAll(".resource-card");

    let visibleCards = 0;

    cards.forEach(card => {
        const cardSubject =
            card.querySelector(".view-btn")?.dataset.subject || "";

        const matchesSearch =
            card.textContent.toLowerCase().includes(searchText);

        const matchesSubject =
            selectedSubject === "all" ||
            cardSubject === selectedSubject;

        const visible = matchesSearch && matchesSubject;

        card.style.display = visible ? "" : "none";

        if (visible) {
            visibleCards++;
        }
    });

    return visibleCards;
}


async function renderSavedResources() {
    const currentRender = ++filterRenderId;

    const searchText =
        searchInput.value.trim().toLowerCase();

    const selectedSubject =
        subjectFilter ? subjectFilter.value : "all";

    const selectedSort =
        sortFilter ? sortFilter.value : "newest";

    let filteredFiles = allSavedResources.filter(file => {
        const searchableText = [
            file.fileName || "",
            file.subject || "",
            file.uploadedBy?.name || ""
        ].join(" ").toLowerCase();

        const matchesSearch =
            searchableText.includes(searchText);

        const matchesSubject =
            selectedSubject === "all" ||
            file.subject === selectedSubject;

        return matchesSearch && matchesSubject;
    });

    // HIGHEST RATED SORTING
    if (selectedSort === "highestRated") {
        await Promise.all(
            filteredFiles.map(async file => {
                const id = file._id.toString();

                if (!ratingCache.has(id)) {
                    const data = await loadRatingData(file._id);
                    ratingCache.set(id, data);
                }
            })
        );

        if (currentRender !== filterRenderId) return;

        filteredFiles.sort((a, b) => {
            const ratingA =
                ratingCache.get(a._id.toString())?.averageRating || 0;

            const ratingB =
                ratingCache.get(b._id.toString())?.averageRating || 0;

            return ratingB - ratingA;
        });

    } else {
        filteredFiles.sort((a, b) => {
            const dateA =
                new Date(a.uploadedAt || 0).getTime();

            const dateB =
                new Date(b.uploadedAt || 0).getTime();

            return selectedSort === "oldest"
                ? dateA - dateB
                : dateB - dateA;
        });
    }

    if (currentRender !== filterRenderId) return;

    uploadedFiles.replaceChildren();

    if (!filteredFiles.length) {
        uploadedFiles.textContent = allSavedResources.length
            ? "No matching PDF resources found."
            : "No files uploaded yet.";

    } else {
        filteredFiles.forEach(file => {
            const uploaderId =
                file.uploadedBy &&
                typeof file.uploadedBy === "object"
                    ? file.uploadedBy._id
                    : file.uploadedBy;

            const userId = getUserId();

            const isOwner = Boolean(
                userId &&
                uploaderId &&
                uploaderId.toString() === userId.toString()
            );

            const isBookmarked =
                bookmarkedIds.has(file._id.toString());

            uploadedFiles.appendChild(
                createFileCard(
                    file,
                    isOwner,
                    true,
                    isBookmarked
                )
            );
        });
    }

    const visibleSubjectCards = updateSubjectCards();

    noResults.hidden =
        visibleSubjectCards > 0 || filteredFiles.length > 0;
}


function applyResourceFilters() {
    updateSubjectCards();
    renderSavedResources();
}

searchInput.addEventListener("input", applyResourceFilters);

if (subjectFilter) {
    subjectFilter.addEventListener(
        "change",
        applyResourceFilters
    );
}

if (sortFilter) {
    sortFilter.addEventListener(
        "change",
        renderSavedResources
    );
}


// ===============================
// RATING SECTION
// ===============================

function createRatingSection(file, ratingData = null) {
    const container = document.createElement("div");
    container.className = "rating-section";

    const heading = document.createElement("p");
    heading.className = "rating-heading";
    heading.textContent = "Rate this PDF";

    const summary = document.createElement("p");
    summary.className = "rating-summary";

    const average = ratingData?.averageRating || 0;
    const total = ratingData?.totalRatings || 0;
    const yourRating = ratingData?.yourRating || 0;

    summary.textContent = total > 0
        ? `⭐ ${average}/5 (${total} ratings)`
        : "No ratings yet";

    const stars = document.createElement("div");
    stars.className = "rating-stars";

    for (let i = 1; i <= 5; i++) {
        const star = document.createElement("button");

        star.type = "button";
        star.className = "rating-star";
        star.textContent = i <= yourRating ? "★" : "☆";

        star.setAttribute(
            "aria-label",
            `Rate ${i} out of 5`
        );

        star.addEventListener("click", function () {
            submitRating(file._id, i, container);
        });

        stars.appendChild(star);
    }

    const message = document.createElement("p");
    message.className = "rating-message";

    message.textContent = getToken()
        ? (
            yourRating
                ? `Your rating: ${yourRating}/5. Click to update.`
                : "Click a star to rate this PDF."
        )
        : "Login to submit a rating.";

    container.append(
        heading,
        summary,
        stars,
        message
    );

    return container;
}


async function loadRatingData(id) {
    try {
        const headers = {};

        if (getToken()) {
            headers.Authorization = `Bearer ${getToken()}`;
        }

        const response = await fetch(
            `${API_URL}/api/resources/${id}/ratings`,
            { headers }
        );

        if (!response.ok) {
            throw new Error("Could not load ratings");
        }

        return await response.json();

    } catch (error) {
        console.error("Rating loading error:", error);

        return {
            averageRating: 0,
            totalRatings: 0,
            yourRating: 0
        };
    }
}


async function submitRating(id, rating, container) {
    const token = getToken();

    if (!token) {
        alert("Please login to rate this PDF!");

        authSection.scrollIntoView({
            behavior: "smooth"
        });

        return;
    }

    const buttons =
        container.querySelectorAll(".rating-star");

    buttons.forEach(button => {
        button.disabled = true;
    });

    try {
        const response = await fetch(
            `${API_URL}/api/resources/${id}/rate`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({ rating })
            }
        );

        const result = await response.json();

        if (response.status === 401) {
            handleExpiredSession();
            return;
        }

        if (!response.ok) {
            throw new Error(
                result.message || "Could not submit rating."
            );
        }

        const updatedData = await loadRatingData(id);

        ratingCache.set(id.toString(), updatedData);

        const updatedSection = createRatingSection(
            { _id: id },
            updatedData
        );

        container.replaceWith(updatedSection);

        if (sortFilter?.value === "highestRated") {
            renderSavedResources();
        }

    } catch (error) {
        alert(error.message);
        console.error(error);

        buttons.forEach(button => {
            button.disabled = false;
        });
    }
}
// ===============================
// REVIEWS SECTION
// ===============================

function createReviewSection(file) {
    const container = document.createElement("div");
    container.className = "review-section";

    const heading = document.createElement("h3");
    heading.textContent = "Comments & Reviews";

    const textarea = document.createElement("textarea");
    textarea.className = "review-textarea";
    textarea.placeholder = "Write your review...";
    textarea.maxLength = 500;

    const submitButton = document.createElement("button");
    submitButton.type = "button";
    submitButton.className = "review-submit-btn";
    submitButton.textContent = "Submit Review";

    const reviewList = document.createElement("div");
    reviewList.className = "review-list";

    submitButton.addEventListener("click", async function () {
        const token = getToken();
        const comment = textarea.value.trim();

        if (!token) {
            alert("Please login to write a review!");
            authSection.scrollIntoView({ behavior: "smooth" });
            return;
        }

        if (!comment) {
            alert("Please write something first!");
            return;
        }

        submitButton.disabled = true;

        try {
            const response = await fetch(
                `${API_URL}/api/resources/${file._id}/reviews`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token}`
                    },
                    body: JSON.stringify({ comment })
                }
            );

            const result = await response.json();

            if (response.status === 401) {
                handleExpiredSession();
                return;
            }

            if (!response.ok) {
                throw new Error(
                    result.message || "Could not submit review."
                );
            }

            textarea.value = "";
            await loadReviews(file._id, reviewList);

        } catch (error) {
            alert(error.message);
            console.error(error);

        } finally {
            submitButton.disabled = false;
        }
    });

    container.append(
        heading,
        textarea,
        submitButton,
        reviewList
    );

    loadReviews(file._id, reviewList);

    return container;
}


// LOAD REVIEWS
async function loadReviews(id, reviewList) {
    try {
        const response = await fetch(
            `${API_URL}/api/resources/${id}/reviews`
        );

        if (!response.ok) {
            throw new Error("Could not load reviews");
        }

        const reviews = await response.json();

        if (!reviewList.isConnected) return;

        reviewList.replaceChildren();

        if (!reviews.length) {
            reviewList.textContent =
                "No reviews yet. Be the first!";
            return;
        }

        reviews.forEach(review => {
            const card = document.createElement("div");
            card.className = "review-card";

            const name = document.createElement("strong");
            name.textContent = review.user?.name || "Student";

            const comment = document.createElement("p");
            comment.textContent = review.comment;

            const date = document.createElement("small");
            date.textContent = new Date(
                review.createdAt
            ).toLocaleDateString("en-IN");

            card.append(name, comment, date);

            const currentUserId = getUserId();
            const reviewUserId = review.user?._id;

            if (
                currentUserId &&
                reviewUserId &&
                currentUserId.toString() === reviewUserId.toString()
            ) {
                // EDIT REVIEW
                const editButton = document.createElement("button");
                editButton.type = "button";
                editButton.textContent = "Edit";

                editButton.addEventListener("click", async function () {
                    const updatedComment = prompt(
                        "Edit your review:",
                        review.comment
                    );

                    if (
                        updatedComment === null ||
                        !updatedComment.trim()
                    ) {
                        return;
                    }

                    try {
                        const result = await fetch(
                            `${API_URL}/api/resources/${id}/reviews/${review._id}`,
                            {
                                method: "PUT",
                                headers: {
                                    "Content-Type": "application/json",
                                    "Authorization": `Bearer ${getToken()}`
                                },
                                body: JSON.stringify({
                                    comment: updatedComment.trim()
                                })
                            }
                        );

                        const data = await result.json();

                        if (result.status === 401) {
                            handleExpiredSession();
                            return;
                        }

                        if (!result.ok) {
                            throw new Error(
                                data.message || "Could not update review."
                            );
                        }

                        await loadReviews(id, reviewList);

                    } catch (error) {
                        alert(error.message);
                    }
                });

                // DELETE REVIEW
                const deleteButton = document.createElement("button");
                deleteButton.type = "button";
                deleteButton.textContent = "Delete";

                deleteButton.addEventListener("click", async function () {
                    if (!confirm("Delete your review?")) return;

                    try {
                        const result = await fetch(
                            `${API_URL}/api/resources/${id}/reviews/${review._id}`,
                            {
                                method: "DELETE",
                                headers: {
                                    "Authorization": `Bearer ${getToken()}`
                                }
                            }
                        );

                        const data = await result.json();

                        if (result.status === 401) {
                            handleExpiredSession();
                            return;
                        }

                        if (!result.ok) {
                            throw new Error(
                                data.message || "Could not delete review."
                            );
                        }

                        await loadReviews(id, reviewList);

                    } catch (error) {
                        alert(error.message);
                    }
                });

                const actions = document.createElement("div");
                actions.className = "review-actions";
                actions.append(editButton, deleteButton);

                card.appendChild(actions);
            }

            reviewList.appendChild(card);
        });

    } catch (error) {
        console.error("Review loading error:", error);
        reviewList.textContent = "Unable to load reviews.";
    }
}


// ===============================
// CREATE PDF CARD
// ===============================

function createFileCard(
    file,
    showDelete = false,
    showBookmark = false,
    isBookmarked = false
) {
    const fileDiv = document.createElement("div");
    fileDiv.className = "uploaded-file";

    const fileName = document.createElement("p");
    fileName.textContent = `📄 ${file.fileName}`;

    const subject = document.createElement("p");
    subject.textContent = `Subject: ${file.subject}`;

    const uploader = document.createElement("p");

    const uploaderName =
        file.uploadedBy &&
        typeof file.uploadedBy === "object"
            ? file.uploadedBy.name
            : null;

    uploader.textContent = uploaderName
        ? `Uploaded by: ${uploaderName}`
        : "Uploaded by: Information unavailable";

    const date = document.createElement("p");

    date.textContent = file.uploadedAt
        ? `Uploaded on: ${new Date(file.uploadedAt)
            .toLocaleDateString("en-IN")}`
        : "Upload date unavailable";

    const downloadLink = document.createElement("a");
    downloadLink.textContent = "Download PDF";
    downloadLink.href = file.filePath;
    downloadLink.target = "_blank";
    downloadLink.rel = "noopener noreferrer";

    fileDiv.append(
        fileName,
        subject,
        uploader,
        date,
        downloadLink
    );

    // RATING
    const ratingContainer = createRatingSection(file);
    fileDiv.appendChild(ratingContainer);

    loadRatingData(file._id).then(data => {
        if (!ratingContainer.isConnected) return;

        ratingCache.set(file._id.toString(), data);

        const updated = createRatingSection(file, data);
        ratingContainer.replaceWith(updated);
    });

    // REVIEWS
    fileDiv.appendChild(createReviewSection(file));

    // BOOKMARK
    if (showBookmark) {
        const bookmarkButton = document.createElement("button");

        bookmarkButton.textContent = isBookmarked
            ? "✓ Bookmarked"
            : "🔖 Bookmark";

        bookmarkButton.className = "bookmark-btn";

        bookmarkButton.addEventListener("click", async function () {
            await toggleBookmark(file._id);
        });

        fileDiv.appendChild(bookmarkButton);
    }

    // DELETE
    if (showDelete) {
        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-btn";

        deleteButton.addEventListener("click", function () {
            deleteFile(file._id);
        });

        fileDiv.appendChild(deleteButton);
    }

    return fileDiv;
}
// ===============================
// LOAD BOOKMARK IDS
// ===============================

async function loadBookmarkIds() {
    bookmarkedIds.clear();

    if (!getToken()) return;

    try {
        const response = await fetch(
            `${API_URL}/api/bookmarks`,
            {
                headers: {
                    "Authorization": `Bearer ${getToken()}`
                }
            }
        );

        if (response.status === 401) {
            handleExpiredSession();
            return;
        }

        if (!response.ok) {
            throw new Error("Could not load bookmarks");
        }

        const bookmarks = await response.json();

        bookmarks.forEach(file => {
            if (file?._id) {
                bookmarkedIds.add(file._id.toString());
            }
        });

    } catch (error) {
        console.error("Bookmark loading error:", error);
    }
}


// ===============================
// LOAD ALL SAVED PDFS
// ===============================

async function loadSavedFiles() {
    try {
        await loadBookmarkIds();

        const response = await fetch(
            `${API_URL}/api/saved-resources`
        );

        if (!response.ok) {
            throw new Error("Could not load files");
        }

        allSavedResources = await response.json();

        renderSavedResources();

    } catch (error) {
        uploadedFiles.textContent =
            "Unable to load uploaded files.";

        console.error(error);
    }
}


// ===============================
// TOGGLE BOOKMARK
// ===============================

async function toggleBookmark(id) {
    const token = getToken();

    if (!token) {
        alert("Please login to bookmark resources!");
        authSection.scrollIntoView({ behavior: "smooth" });
        return;
    }

    try {
        const response = await fetch(
            `${API_URL}/api/bookmarks/${id}`,
            {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const result = await response.json();

        if (response.status === 401) {
            handleExpiredSession();
            return;
        }

        if (!response.ok) {
            throw new Error(
                result.message || "Could not update bookmark."
            );
        }

        await loadSavedFiles();
        await loadMyBookmarks();

    } catch (error) {
        alert(error.message);
        console.error(error);
    }
}


// ===============================
// MY BOOKMARKS
// ===============================

async function loadMyBookmarks() {
    if (!getToken()) return;

    myBookmarksList.replaceChildren();
    myBookmarksMessage.textContent = "Loading your bookmarks...";

    try {
        const response = await fetch(
            `${API_URL}/api/bookmarks`,
            {
                headers: {
                    "Authorization": `Bearer ${getToken()}`
                }
            }
        );

        const result = await response.json();

        if (response.status === 401) {
            handleExpiredSession();
            return;
        }

        if (!response.ok) {
            throw new Error(
                result.message || "Could not load bookmarks."
            );
        }

        bookmarkedIds = new Set(
            result
                .filter(file => file?._id)
                .map(file => file._id.toString())
        );

        myBookmarksList.replaceChildren();

        if (!result.length) {
            myBookmarksMessage.textContent =
                "You haven't bookmarked any resources yet.";
            return;
        }

        myBookmarksMessage.textContent =
            `You have ${result.length} bookmarked resource(s).`;

        result.forEach(file => {
            myBookmarksList.appendChild(
                createFileCard(file, false, true, true)
            );
        });

    } catch (error) {
        myBookmarksMessage.textContent = error.message;
        console.error(error);
    }
}


// REFRESH BOOKMARKS
refreshMyBookmarksBtn.addEventListener(
    "click",
    loadMyBookmarks
);


// BOOKMARK NAVIGATION
myBookmarksNavLink.addEventListener("click", function () {
    if (!getToken()) {
        authSection.scrollIntoView({ behavior: "smooth" });
        return;
    }

    myBookmarksSection.hidden = false;
    loadMyBookmarks();

    myBookmarksSection.scrollIntoView({
        behavior: "smooth"
    });
});


// ===============================
// MY UPLOADS
// ===============================

async function loadMyUploads() {
    if (!getToken()) return;

    myUploadsList.replaceChildren();
    myUploadsMessage.textContent = "Loading your uploads...";

    try {
        const response = await fetch(
            `${API_URL}/api/my-uploads`,
            {
                headers: {
                    "Authorization": `Bearer ${getToken()}`
                }
            }
        );

        const result = await response.json();

        if (response.status === 401) {
            handleExpiredSession();
            return;
        }

        if (!response.ok) {
            throw new Error(
                result.message || "Could not load your uploads."
            );
        }

        myUploadsList.replaceChildren();

        if (!result.length) {
            myUploadsMessage.textContent =
                "You haven't uploaded any PDFs yet.";
            return;
        }

        myUploadsMessage.textContent =
            `You have uploaded ${result.length} PDF(s).`;

        result.forEach(file => {
            myUploadsList.appendChild(
                createFileCard(file, true, false)
            );
        });

    } catch (error) {
        myUploadsMessage.textContent = error.message;
        console.error(error);
    }
}


// REFRESH UPLOADS
refreshMyUploadsBtn.addEventListener(
    "click",
    loadMyUploads
);


// UPLOAD NAVIGATION
myUploadsNavLink.addEventListener("click", function () {
    if (!getToken()) {
        authSection.scrollIntoView({ behavior: "smooth" });
        return;
    }

    myUploadsSection.hidden = false;
    loadMyUploads();

    myUploadsSection.scrollIntoView({
        behavior: "smooth"
    });
});


// ===============================
// EXPIRED SESSION
// ===============================

function handleExpiredSession() {
    sessionStorage.removeItem("campusToken");
    sessionStorage.removeItem("campusUser");

    updateUserInterface();

    authMessage.textContent =
        "Session expired. Please login again!";

    authMessage.style.color = "red";
}


// ===============================
// UPLOAD PDF
// ===============================

uploadBtn.addEventListener("click", async function () {
    const token = getToken();

    if (!token) {
        uploadMessage.textContent =
            "Please login before uploading!";

        authSection.scrollIntoView({ behavior: "smooth" });
        return;
    }

    const subject = uploadSubject.value;
    const file = fileInput.files[0];

    if (!subject) {
        uploadMessage.textContent = "Please select a subject!";
        return;
    }

    if (!file) {
        uploadMessage.textContent = "Please select a PDF file!";
        return;
    }

    if (
        file.type !== "application/pdf" &&
        !file.name.toLowerCase().endsWith(".pdf")
    ) {
        uploadMessage.textContent =
            "Only PDF files are allowed!";
        return;
    }

    if (file.size > 10 * 1024 * 1024) {
        uploadMessage.textContent =
            "File size must be below 10 MB!";
        return;
    }

    const formData = new FormData();

    formData.append("pdf", file);
    formData.append("subject", subject);

    uploadBtn.disabled = true;
    uploadMessage.textContent =
        "Uploading PDF to Cloudinary...";

    try {
        const response = await fetch(
            `${API_URL}/api/upload`,
            {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${token}`
                },
                body: formData
            }
        );

        const result = await response.json();

        if (response.status === 401) {
            handleExpiredSession();
            throw new Error("Session expired. Please login again!");
        }

        if (!response.ok) {
            throw new Error(result.message || "Upload failed");
        }

        uploadMessage.textContent =
            "PDF uploaded successfully! ❤️";

        fileInput.value = "";
        uploadSubject.value = "";

        await loadSavedFiles();
        await loadMyUploads();

    } catch (error) {
        uploadMessage.textContent =
            error.message || "Something went wrong!";

        console.error(error);

    } finally {
        uploadBtn.disabled = false;
    }
});


// ===============================
// DELETE PDF
// ===============================

async function deleteFile(id) {
    const token = getToken();

    if (!token) {
        uploadMessage.textContent =
            "Please login before deleting!";

        authSection.scrollIntoView({ behavior: "smooth" });
        return;
    }

    if (!confirm("Are you sure you want to delete this PDF?")) {
        return;
    }

    try {
        const response = await fetch(
            `${API_URL}/api/resources/${id}`,
            {
                method: "DELETE",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const result = await response.json();

        if (response.status === 401) {
            handleExpiredSession();
            return;
        }

        if (!response.ok) {
            throw new Error(result.message || "Delete failed");
        }

        uploadMessage.textContent =
            "PDF deleted successfully!";

        ratingCache.delete(id.toString());

        await loadSavedFiles();
        await loadMyUploads();
        await loadMyBookmarks();

    } catch (error) {
        uploadMessage.textContent = error.message;
        console.error(error);
    }
}


// ===============================
// VIEW SUBJECT RESOURCES
// ===============================

document.querySelectorAll(".view-btn").forEach(button => {
    button.addEventListener("click", async function () {
        const subject = this.dataset.subject;

        resourceTitle.textContent =
            subject + " Resources";

        resourceList.textContent = "Loading resources...";
        resourceDetails.hidden = false;

        resourceDetails.scrollIntoView({
            behavior: "smooth"
        });

        try {
            await loadBookmarkIds();

            const response = await fetch(
                `${API_URL}/api/saved-resources`
            );

            if (!response.ok) {
                throw new Error("Could not load resources");
            }

            const files = await response.json();

            const subjectFiles = files.filter(
                file => file.subject === subject
            );

            resourceList.replaceChildren();

            if (!subjectFiles.length) {
                resourceList.textContent =
                    "No resources available for this subject yet.";
                return;
            }

            subjectFiles.forEach(file => {
                resourceList.appendChild(
                    createFileCard(
                        file,
                        false,
                        true,
                        bookmarkedIds.has(file._id.toString())
                    )
                );
            });

        } catch (error) {
            resourceList.textContent =
                "Unable to load resources.";

            console.error(error);
        }
    });
});


// ===============================
// CLOSE RESOURCE DETAILS
// ===============================

closeResources.addEventListener("click", function () {
    resourceDetails.hidden = true;
});


// ===============================
// START APPLICATION
// ===============================

checkBackend();
loadSavedFiles();
updateUserInterface();