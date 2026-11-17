export function renderHexMap() {
  const map = document.getElementById("hex-map");
  const instruction = document.getElementById("instruction");
  const message = document.getElementById("message");

  const changeButton = document.getElementById("change-occupy");
  const skipButton = document.getElementById("skip-attack");
  const submitButton = document.getElementById("submit-move");

  const size = 18;
  const radius = 10;

  // Player's current selections
  let occupyHex = null;
  let attackHex = null;
  let step = "occupy";
  // TODO: Load today's existing move from the backend
  let submitted = false;

  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");

  svg.setAttribute("viewBox", "0 0 700 650");
  svg.setAttribute("width", "700");
  svg.setAttribute("height", "650");

  // Update colors and buttons
  function updatePage() {
    const hexes = document.querySelectorAll(".hex");

    hexes.forEach(function (hex) {
      const q = Number(hex.getAttribute("data-q"));
      const r = Number(hex.getAttribute("data-r"));

      hex.classList.remove("occupied", "attacked");

      if (occupyHex !== null && q === occupyHex.q && r === occupyHex.r) {
        hex.classList.add("occupied");
      }

      if (attackHex !== null && q === attackHex.q && r === attackHex.r) {
        hex.classList.add("attacked");
      }
    });

    changeButton.disabled = occupyHex === null || submitted;
    skipButton.disabled = step !== "attack" || submitted;
    submitButton.disabled = occupyHex === null || submitted;

    if (submitted) {
      instruction.textContent = "Move submitted!";
    }else if (step === "occupy") {
      instruction.textContent = "Select a hex to occupy.";
    }else {
      instruction.textContent ="Select a hex to attack, or skip attacking.";
    }
  }

  // Handle hex clicks
  function handleHexClick(q, r) {
    if (submitted){
      return;
    }

    message.textContent = "";

    if (step === "occupy") {
      occupyHex = { q: q, r: r };
      attackHex = null;
      step = "attack";
    } else {
      // Do not allow attacking the occupied hex
      if (q === occupyHex.q && r === occupyHex.r) {
        return;
      }

      attackHex = { q: q, r: r };
    }

    updatePage();
  }

  // Generate hexagonal board
  for (let q = -radius; q <= radius; q++) {
    for (let r = -radius; r <= radius; r++) {
      if (Math.abs(q + r) > radius) {
        continue;
      }

      const x = 350 + size * Math.sqrt(3) * (q + r / 2);
      const y = 325 + size * 1.5 * r;

      const points = [];

      for (let i = 0; i < 6; i++) {
        const angle = Math.PI / 180 * (60 * i - 30);
        const px = x + size * Math.cos(angle);
        const py = y + size * Math.sin(angle);

        points.push(`${px},${py}`);
      }

      const hex = document.createElementNS("http://www.w3.org/2000/svg", "polygon");

      hex.setAttribute("points", points.join(" "));
      hex.setAttribute("class", "hex");
      hex.setAttribute("data-q", q);
      hex.setAttribute("data-r", r);

      hex.addEventListener("click", function () {
        handleHexClick(q, r);
      });

      svg.appendChild(hex);
    }
  }

  map.appendChild(svg);

  // Change occupied hex
  changeButton.addEventListener("click", function () {
    occupyHex = null;
    attackHex = null;
    step = "occupy";
    message.textContent = "";
    updatePage();
  });

  // Skip attacking
  skipButton.addEventListener("click", function () {
    attackHex = null;
    message.textContent = "You chose not to attack.";
    updatePage();
  });

  // Submit move (frontend demo only)
  submitButton.addEventListener("click", function () {
    if (occupyHex === null || submitted) {
      return;
    }

    const move = {occupyHex: occupyHex, attackHex: attackHex};
    // TODO: Replace with a backend API request.
    // TODO: Confirm the request format with the backend developer.
    console.log("Submitted move:", move);

    // TODO: Only mark the move as submitted after the
    // backend confirms that it was saved successfully.
    submitted = true;
    message.textContent = "Your move has been submitted!";
    updatePage();
  });

  updatePage();
}
