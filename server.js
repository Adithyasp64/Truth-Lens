const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = 3000;

const server = http.createServer(async (req, res) => {
    // Basic static file server
    if (req.method === "GET") {
        let filePath = "." + (req.url === "/" ? "/index.html" : req.url);
        const extname = path.extname(filePath);
        let contentType = "text/html";

        switch (extname) {
            case ".js": contentType = "text/javascript"; break;
            case ".css": contentType = "text/css"; break;
            case ".json": contentType = "application/json"; break;
            case ".png": contentType = "image/png"; break;
            case ".jpg": contentType = "image/jpg"; break;
        }

        fs.readFile(filePath, (err, data) => {
            if (err) {
                res.writeHead(404);
                res.end("File not found");
            } else {
                res.writeHead(200, { "Content-Type": contentType });
                res.end(data);
            }
        });
        return;
    }

    // Proxy endpoint for Hugging Face (router API - chat completions)
    if (req.method === "POST" && req.url === "/analyze") {
        let body = "";

        req.on("data", chunk => {
            body += chunk;
        });

        req.on("end", async () => {
            try {
                const payload = JSON.parse(body);
                const { model, messages, max_tokens, temperature, token } = payload;

                // Use the v1/chat/completions endpoint for maximum model compatibility
                const hfUrl = "https://router.huggingface.co/v1/chat/completions";

                const hfResponse = await fetch(
                    hfUrl,
                    {
                        method: "POST",
                        headers: {
                            "Authorization": `Bearer ${token}`,
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            model: model, // Pass the model ID here
                            messages: messages,
                            max_tokens: max_tokens || 512,
                            temperature: temperature || 0.7
                        })
                    }
                );

                const data = await hfResponse.json();

                res.writeHead(hfResponse.status, { "Content-Type": "application/json" });
                res.end(JSON.stringify(data));
            } catch (error) {
                console.error("Proxy Error:", error);
                res.writeHead(500, { "Content-Type": "application/json" });
                res.end(JSON.stringify({ error: "Internal Server Error", details: error.message }));
            }
        });
        return;
    }

    // Default 404
    res.writeHead(404);
    res.end("Not Found");
});

server.listen(PORT, () => {
    console.log(`ExamMind Lab running at http://localhost:${PORT}`);
});
