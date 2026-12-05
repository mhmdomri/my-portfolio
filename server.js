const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");

const host = "127.0.0.1";
const port = 3000;
const maxBodyBytes = 16 * 1024;
const submissionsDirectory = path.join(__dirname, "submissions");
const submissionsFile = path.join(submissionsDirectory, "messages.jsonl");
const fieldLimits = {
    name: 120,
    email: 254,
    subject: 200,
    message: 5000
};
const publicFiles = {
    "/": ["index.html", "text/html; charset=utf-8"],
    "/index.html": ["index.html", "text/html; charset=utf-8"],
    "/styles.css": ["styles.css", "text/css; charset=utf-8"],
    "/script.js": ["script.js", "text/javascript; charset=utf-8"]
};

function sendText(response, statusCode, message) {
    response.writeHead(statusCode, {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store"
    });
    response.end(message);
}

async function readRequestBody(request) {
    const chunks = [];
    let totalBytes = 0;

    for await (const chunk of request) {
        totalBytes += chunk.length;
        if (totalBytes > maxBodyBytes) {
            const error = new Error("The submission is too large.");
            error.statusCode = 413;
            throw error;
        }
        chunks.push(chunk);
    }

    return Buffer.concat(chunks).toString("utf8");
}

function parseSubmission(formData) {
    const submission = {};

    for (const fieldName of Object.keys(fieldLimits)) {
        submission[fieldName] = (formData.get(fieldName) || "").trim();

        if (!submission[fieldName]) {
            return { error: "Please complete all contact form fields." };
        }
        if (submission[fieldName].length > fieldLimits[fieldName]) {
            return { error: "One or more fields exceed the allowed length." };
        }
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(submission.email)) {
        return { error: "Please enter a valid email address." };
    }

    submission.receivedAt = new Date().toISOString();
    return { submission };
}

async function serveFile(response, fileName, contentType) {
    try {
        const content = await fs.readFile(path.join(__dirname, fileName));
        response.writeHead(200, {
            "Content-Type": contentType,
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "no-store"
        });
        response.end(content);
    } catch (error) {
        console.error("Failed to serve a portfolio file:", error);
        sendText(response, 500, "The page could not be loaded.");
    }
}

const server = http.createServer(async function (request, response) {
    const pathname = new URL(request.url, "http://" + host + ":" + port).pathname;

    if (request.method === "GET" && Object.prototype.hasOwnProperty.call(publicFiles, pathname)) {
        const [fileName, contentType] = publicFiles[pathname];
        await serveFile(response, fileName, contentType);
        return;
    }

    if (request.method !== "POST" || pathname !== "/submit") {
        sendText(response, 404, "Not found.");
        return;
    }

    const contentType = (request.headers["content-type"] || "").split(";")[0];
    if (contentType !== "application/x-www-form-urlencoded") {
        request.resume();
        sendText(response, 415, "Unsupported form submission format.");
        return;
    }

    try {
        const body = await readRequestBody(request);
        const { submission, error } = parseSubmission(new URLSearchParams(body));
        if (error) {
            sendText(response, 400, error);
            return;
        }

        await fs.mkdir(submissionsDirectory, { recursive: true });
        await fs.appendFile(submissionsFile, JSON.stringify(submission) + "\n", "utf8");
        response.writeHead(303, {
            Location: "/?sent=1#contact",
            "Cache-Control": "no-store"
        });
        response.end();
    } catch (error) {
        if (error.statusCode === 413) {
            sendText(response, 413, error.message);
            return;
        }

        console.error("Failed to save contact submission:", error);
        sendText(response, 500, "Your message could not be saved. Check the server and try again.");
    }
});

server.listen(port, host, function () {
    console.log("Portfolio available at http://" + host + ":" + port);
});
