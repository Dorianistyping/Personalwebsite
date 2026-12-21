
const galleries = [];

const lightbox = document.getElementById("lightbox");
const lightboxImage = document.getElementById("lightbox-image");
const lightboxVideo = document.getElementById("lightbox-video");
const lightboxCaption = document.getElementById("lightbox-caption");

let currentGallery = 0;
let currentIndex = 0;

async function loadPortfolio() {
    try {
        const response = await fetch("./portfolio.json");

        if (!response.ok) {
            throw new Error(`portfolio.json returned ${response.status}`);
        }

        const data = await response.json();
        return data.files || [];
    } catch (error) {
        console.error("Could not load portfolio.json:", error);

        document.querySelectorAll("[data-gallery]").forEach(element => {
            element.innerHTML =
                '<p class="empty-folder">Could not load portfolio.json. Run the Python generator and use a local web server.</p>';
        });

        return [];
    }
}

function generateGallery(element, allFiles) {
    const folder = element.dataset.folder;

    // Include files directly inside this folder and in its subfolders.
    const files = allFiles.filter(file =>
        file.folder === folder ||
        file.folder.startsWith(folder + "/")
    );

    const gallery = [];
    const galleryIndex = galleries.length;

    galleries.push(gallery);
    element.replaceChildren();

    files.forEach(file => {
        const itemIndex = gallery.length;

        const item = {
            path: file.path,
            type: file.type,
            caption: file.name
        };

        gallery.push(item);

        const figure = document.createElement("figure");
        figure.className = "embed-card";

        const button = document.createElement("button");
        button.className = "artwork-button";
        button.type = "button";
        button.setAttribute("aria-label", `View ${file.name}`);

        if (file.type === "video") {
            const video = document.createElement("video");

            video.src = file.path;
            video.preload = "metadata";
            video.muted = true;
            video.playsInline = true;
            video.setAttribute("aria-label", file.name);

            // Prevent the preview from intercepting the gallery button click.
            video.style.pointerEvents = "none";

            video.addEventListener("error", () => {
                console.error("Could not load video preview:", file.path);
            });

            button.appendChild(video);
        } else {
            const image = document.createElement("img");

            image.src = file.path;
            image.alt = file.name;
            image.loading = "lazy";
            image.decoding = "async";

            image.addEventListener("error", () => {
                console.error("Could not load image:", file.path);
                image.alt = `Could not load ${file.name}`;
            });

            button.appendChild(image);
        }

        button.addEventListener("click", () => {
            openViewer(galleryIndex, itemIndex);
        });

        const caption = document.createElement("figcaption");
        caption.className = "caption";
        caption.textContent = file.name;

        figure.appendChild(button);
        figure.appendChild(caption);
        element.appendChild(figure);
    });

    if (files.length === 0) {
        const message = document.createElement("p");
        message.className = "empty-folder";
        message.textContent = "No files found in this folder yet.";
        element.appendChild(message);
    }
}

function openViewer(galleryIndex, itemIndex) {
    currentGallery = galleryIndex;
    currentIndex = itemIndex;

    showItem();

    lightbox.classList.add("active");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
}

function showItem() {
    const gallery = galleries[currentGallery];
    const item = gallery[currentIndex];

    // Reset both media elements before showing the selected item.
    lightboxImage.classList.remove("visible");
    lightboxVideo.classList.remove("visible");

    lightboxImage.removeAttribute("src");
    lightboxVideo.pause();
    lightboxVideo.removeAttribute("src");
    lightboxVideo.load();

    lightboxCaption.textContent = item.caption;

    if (item.type === "video") {
        lightboxVideo.src = item.path;
        lightboxVideo.controls = true;
        lightboxVideo.playsInline = true;
        lightboxVideo.preload = "auto";

        lightboxVideo.classList.add("visible");
        lightboxVideo.load();

        lightboxVideo.onerror = () => {
            console.error("Could not load video:", item.path);
            lightboxCaption.textContent =
                `${item.caption} — Video could not be loaded. Check the file path and video format.`;
        };
    } else {
        lightboxImage.src = item.path;
        lightboxImage.alt = item.caption;
        lightboxImage.classList.add("visible");
    }
}

function closeViewer() {
    lightbox.classList.remove("active");
    lightbox.setAttribute("aria-hidden", "true");

    document.body.style.overflow = "";

    lightboxVideo.pause();
    lightboxVideo.removeAttribute("src");
    lightboxVideo.load();
}

function nextItem() {
    const gallery = galleries[currentGallery];

    if (!gallery || gallery.length === 0) return;

    currentIndex = (currentIndex + 1) % gallery.length;
    showItem();
}

function previousItem() {
    const gallery = galleries[currentGallery];

    if (!gallery || gallery.length === 0) return;

    currentIndex = (currentIndex - 1 + gallery.length) % gallery.length;
    showItem();
}

// Viewer controls
document.querySelector(".lightbox-close").addEventListener("click", closeViewer);
document.querySelector(".lightbox-next").addEventListener("click", nextItem);
document.querySelector(".lightbox-prev").addEventListener("click", previousItem);

// Clicking the dark background closes the viewer.
lightbox.addEventListener("click", event => {
    if (event.target === lightbox) {
        closeViewer();
    }
});

// Keyboard controls
document.addEventListener("keydown", event => {
    if (!lightbox.classList.contains("active")) return;

    if (event.key === "Escape") closeViewer();
    if (event.key === "ArrowRight") nextItem();
    if (event.key === "ArrowLeft") previousItem();
});

// Load all galleries after reading the manifest.
async function initializePortfolio() {
    const files = await loadPortfolio();

    document.querySelectorAll("[data-gallery]").forEach(element => {
        generateGallery(element, files);
    });
}

initializePortfolio();
