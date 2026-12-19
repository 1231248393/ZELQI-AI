const statusElement = document.getElementById("status");

async function checkPlatform() {
    try {
        const response = await fetch("http://127.0.0.1:8000/api/health");
        if (!response.ok) throw new Error("API unavailable");

        const data = await response.json();
        statusElement.textContent = "ZELQI API: " + data.status;
    } catch (error) {
        statusElement.textContent = "Backend not connected. Start the API first.";
    }
}

document.getElementById("check").addEventListener("click", checkPlatform);

checkPlatform();
