/* Shiori theme: accent color and light/dark mode chosen by the visitor.
 * Kept in the browser (localStorage). Loaded in the document head, so the colors are set before the first paint. */
(function () {
    "use strict";

    var KEY_ACCENT = "shiori.accent";
    var KEY_MODE = "shiori.mode";
    var MODES = ["auto", "light", "dark"];
    var PRESETS = [
        ["#d9577e", "桜 sakura"],
        ["#d9482b", "朱 shu"],
        ["#c98a00", "山吹 yamabuki"],
        ["#3f9f77", "若竹 wakatake"],
        ["#1f9fb0", "浅葱 asagi"],
        ["#3f6fd8", "瑠璃 ruri"],
        ["#8a6fd1", "藤 fuji"],
        ["#5c6070", "墨 sumi"]
    ];
    var root = document.documentElement;

    function read(key) {
        try {
            return window.localStorage.getItem(key);
        } catch (e) {
            return null;
        }
    }

    function write(key, value) {
        try {
            if (value === null) {
                window.localStorage.removeItem(key);
            } else {
                window.localStorage.setItem(key, value);
            }
        } catch (e) {
            // storage not available: the choice only lasts for this page
        }
    }

    function validColor(color) {
        return /^#[0-9a-f]{6}$/i.test(color || "");
    }

    // text color with the better contrast on the given background (WCAG relative luminance)
    function inkFor(color) {
        var channels = [1, 3, 5].map(function (i) {
            var c = parseInt(color.substr(i, 2), 16) / 255;
            return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
        });
        var luminance = 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
        return (luminance + 0.05) / 0.05 > 1.05 / (luminance + 0.05) ? "#1a1b26" : "#ffffff";
    }

    function currentAccent() {
        var color = read(KEY_ACCENT);
        return validColor(color) ? color.toLowerCase() : null;
    }

    function currentMode() {
        var mode = read(KEY_MODE);
        return MODES.indexOf(mode) > 0 ? mode : "auto";
    }

    function apply() {
        var accent = currentAccent();
        var mode = currentMode();
        if (accent) {
            root.style.setProperty("--sh-user-accent", accent);
            root.style.setProperty("--sh-user-accent-ink", inkFor(accent));
        } else {
            root.style.removeProperty("--sh-user-accent");
            root.style.removeProperty("--sh-user-accent-ink");
        }
        if (mode === "auto") {
            root.removeAttribute("data-sh-mode");
        } else {
            root.setAttribute("data-sh-mode", mode);
        }
    }

    function initMenu() {
        var swatches = document.getElementById("color-swatches");
        var custom = document.getElementById("color-custom");
        var modes = document.getElementById("color-modes");
        var reset = document.getElementById("color-reset");
        if (!swatches || !custom || !modes || !reset) {
            return;
        }

        function refresh() {
            var accent = currentAccent() || PRESETS[0][0];
            var mode = currentMode();
            var preset = false;
            Array.prototype.forEach.call(swatches.querySelectorAll("button"), function (button) {
                var active = button.getAttribute("data-color") === accent;
                preset = preset || active;
                button.classList.toggle("active", active);
                button.setAttribute("aria-pressed", active ? "true" : "false");
            });
            custom.value = accent;
            custom.parentNode.classList.toggle("active", !preset);
            custom.parentNode.style.setProperty("--swatch", preset ? "" : accent);
            Array.prototype.forEach.call(modes.querySelectorAll("button"), function (button) {
                button.classList.toggle("active", button.getAttribute("data-mode") === mode);
            });
        }

        PRESETS.forEach(function (preset) {
            var button = document.createElement("button");
            button.type = "button";
            button.className = "color-swatch";
            button.title = preset[1];
            button.setAttribute("aria-label", preset[1]);
            button.setAttribute("data-color", preset[0]);
            button.style.setProperty("--swatch", preset[0]);
            button.addEventListener("click", function () {
                write(KEY_ACCENT, preset[0]);
                apply();
                refresh();
            });
            swatches.insertBefore(button, custom.parentNode);
        });

        custom.addEventListener("input", function () {
            if (validColor(custom.value)) {
                write(KEY_ACCENT, custom.value);
                apply();
                refresh();
            }
        });

        Array.prototype.forEach.call(modes.querySelectorAll("button"), function (button) {
            button.addEventListener("click", function () {
                write(KEY_MODE, button.getAttribute("data-mode"));
                apply();
                refresh();
            });
        });

        reset.addEventListener("click", function () {
            write(KEY_ACCENT, null);
            write(KEY_MODE, null);
            apply();
            refresh();
        });

        refresh();
    }

    apply();
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initMenu);
    } else {
        initMenu();
    }
    // keep several open tabs in step
    window.addEventListener("storage", function (event) {
        if (event.key === KEY_ACCENT || event.key === KEY_MODE) {
            apply();
        }
    });
})();
