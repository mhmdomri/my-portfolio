document.documentElement.classList.add("js");

const menuToggle = document.querySelector(".menu-toggle");
const menuToggleLabel = menuToggle.querySelector(".visually-hidden");
const primaryNavigation = document.querySelector("#primary-navigation");
const mobileViewport = window.matchMedia("(max-width: 768px)");

const setMenuOpen = function (isOpen) {
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggleLabel.textContent = isOpen ? "Close navigation menu" : "Open navigation menu";
    primaryNavigation.classList.toggle("is-open", isOpen);
};

function toggleMenu() {
    const expanded = menuToggle.getAttribute("aria-expanded") === "true";
    setMenuOpen(!expanded);
}

menuToggle.addEventListener("click", toggleMenu);

primaryNavigation.addEventListener("click", function (event) {
    if (event.target.closest("a") && mobileViewport.matches) {
        setMenuOpen(false);
    }
});

const resetMobileMenu = function () {
    setMenuOpen(false);
};

if (typeof mobileViewport.addEventListener === "function") {
    mobileViewport.addEventListener("change", resetMobileMenu);
} else {
    mobileViewport.addListener(resetMobileMenu);
}

const projectFilters = document.querySelector(".project-filters");
const projectCards = document.querySelectorAll(".project-card");

function filterProjects(category) {
    projectCards.forEach(function (project) {
        project.hidden = category !== "all" && project.dataset.category !== category;
    });

    projectFilters.querySelectorAll("button").forEach(function (button) {
        button.setAttribute("aria-pressed", String(button.dataset.category === category));
    });
}

projectFilters.addEventListener("click", function (event) {
    const filterButton = event.target.closest("button[data-category]");
    if (filterButton) {
        filterProjects(filterButton.dataset.category);
    }
});

const projectLightbox = document.querySelector(".lightbox");
const lightboxImage = projectLightbox.querySelector(".lightbox-image");
const lightboxCaption = projectLightbox.querySelector(".lightbox-caption");
const lightboxClose = projectLightbox.querySelector(".lightbox-close");

function showLightbox(image) {
    lightboxImage.src = image.currentSrc || image.src;
    lightboxImage.alt = image.alt;
    lightboxCaption.textContent = image.closest("figure").querySelector("figcaption").textContent;
    projectLightbox.showModal();
}

document.querySelector("#projects").addEventListener("click", function (event) {
    const trigger = event.target.closest(".lightbox-trigger");
    if (trigger) {
        showLightbox(trigger.querySelector("img"));
    }
});

lightboxClose.addEventListener("click", function () {
    projectLightbox.close();
});

projectLightbox.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
        event.preventDefault();
        projectLightbox.close();
    }
});

projectLightbox.addEventListener("click", function (event) {
    if (event.target === projectLightbox) {
        projectLightbox.close();
    }
});

const contactForm = document.querySelector(".contact form");
const contactStatus = document.querySelector("#contact-status");

if (new URLSearchParams(window.location.search).get("sent") === "1") {
    contactStatus.textContent = "Your message was saved to submissions/messages.jsonl on this computer.";
}

function validateContactField(field) {
    field.setCustomValidity("");

    const fieldName = field.labels[0].textContent.trim().toLowerCase();
    let errorMessage = "";
    if (!field.value.trim()) {
        errorMessage = "Please enter your " + fieldName + ".";
    } else if (field.type === "email" && field.validity.typeMismatch) {
        errorMessage = "Please enter a valid email address.";
    }

    field.setCustomValidity(errorMessage);
    field.parentElement.querySelector(".field-error").textContent = errorMessage;
    if (errorMessage) {
        field.setAttribute("aria-invalid", "true");
    } else {
        field.removeAttribute("aria-invalid");
    }

    return errorMessage === "";
}

function validateContactForm() {
    contactForm.querySelectorAll("[required]").forEach(function (field) {
        validateContactField(field);
    });

    return contactForm.reportValidity();
}

contactForm.addEventListener("input", function (event) {
    if (event.target.matches("[required]")) {
        validateContactField(event.target);
    }
});

contactForm.addEventListener("focusout", function (event) {
    if (event.target.matches("[required]")) {
        validateContactField(event.target);
    }
});

contactForm.addEventListener("invalid", function (event) {
    if (event.target.matches("[required]")) {
        validateContactField(event.target);
    }
}, true);

contactForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    contactStatus.textContent = "";
    contactStatus.classList.remove("is-error");

    if (!validateContactForm()) {
        return;
    }

    try {
        const response = await fetch(contactForm.action, {
            method: "POST",
            body: new URLSearchParams(new FormData(contactForm))
        });

        if (!response.ok) {
            const errorMessage = (await response.text()).trim();
            throw new Error(errorMessage || "Your message could not be saved.");
        }

        contactForm.reset();
        contactStatus.textContent = "Your message was saved to submissions/messages.jsonl on this computer.";
    } catch (error) {
        contactStatus.classList.add("is-error");
        contactStatus.textContent = error.message || "Could not save your message. Check that the local server is running.";
    }
});