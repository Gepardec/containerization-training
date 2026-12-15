document.addEventListener("DOMContentLoaded", function () {
  function extractCommands(code) {
    var lines = code.textContent.split(/\r?\n/);
    var commands = [];
    var collectingContinuation = false;
    var collectingConditional = false;

    lines.forEach(function (line) {
      var prompt = line.match(/^\s*(?:\[[^\]]+\])?[$#]\s?(.*)$/);

      if (prompt) {
        var command = prompt[1];
        commands.push(command);
        collectingContinuation = /\\\s*$/.test(command);
        collectingConditional = /\bif\b.*\bthen\s*$/.test(command);
        return;
      }

      if (collectingContinuation || collectingConditional) {
        var continuedLine = line.trim();

        if (continuedLine) {
          commands.push(line.trimStart());
        }

        collectingContinuation = /\\\s*$/.test(line);
        if (collectingConditional && /^\s*fi\s*;?\s*$/.test(line)) {
          collectingConditional = false;
        }
      }
    });

    return commands.join("\n").trim();
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }

    return new Promise(function (resolve, reject) {
      var textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();

      try {
        if (!document.execCommand("copy")) {
          throw new Error("The browser rejected the copy command.");
        }
        resolve();
      } catch (error) {
        reject(error);
      } finally {
        textarea.remove();
      }
    });
  }

  document.querySelectorAll(".listingblock pre > code").forEach(function (code) {
    var commands = extractCommands(code);

    if (!commands) {
      return;
    }

    var content = code.closest(".content");
    var button = document.createElement("button");
    button.className = "copy-button";
    button.type = "button";
    button.setAttribute("aria-label", "Copy commands to clipboard");
    button.title = "Copy commands";
    button.innerHTML =
      '<svg class="copy-icon" viewBox="0 0 24 24" aria-hidden="true">' +
      '<rect x="8" y="8" width="11" height="11" rx="2"></rect>' +
      '<path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"></path>' +
      "</svg>";

    button.addEventListener("click", function () {
      copyText(commands)
        .then(function () {
          button.classList.add("is-copied");
          button.setAttribute("aria-label", "Commands copied");
          button.title = "Copied";
          window.setTimeout(function () {
            button.classList.remove("is-copied");
            button.setAttribute("aria-label", "Copy commands to clipboard");
            button.title = "Copy commands";
          }, 1600);
        })
        .catch(function (error) {
          console.error("Could not copy commands to the clipboard.", error);
          button.classList.add("is-error");
          button.setAttribute("aria-label", "Could not copy commands");
          button.title = "Copy failed";
          window.setTimeout(function () {
            button.classList.remove("is-error");
            button.setAttribute("aria-label", "Copy commands to clipboard");
            button.title = "Copy commands";
          }, 2000);
        });
    });

    content.classList.add("has-copy-button");
    content.prepend(button);
  });

  var chapters = document.querySelectorAll("#content > .sect1");

  chapters.forEach(function (chapter, index) {
    var heading = chapter.querySelector(":scope > h2");
    var body = chapter.querySelector(":scope > .sectionbody");

    if (!heading || !body) {
      return;
    }

    var panelId = body.id || "chapter-panel-" + (index + 1);
    body.id = panelId;

    heading.classList.add("chapter-toggle");
    heading.setAttribute("role", "button");
    heading.setAttribute("tabindex", "0");
    heading.setAttribute("aria-controls", panelId);
    heading.setAttribute("aria-expanded", "true");

    var toggleChapter = function () {
      var collapsed = chapter.classList.toggle("is-collapsed");
      heading.setAttribute("aria-expanded", collapsed ? "false" : "true");
      body.hidden = collapsed;
    };

    heading.addEventListener("click", toggleChapter);
    heading.addEventListener("keydown", function (event) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        toggleChapter();
      }
    });
  });
});
