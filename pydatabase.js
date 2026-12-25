function escapeHtml(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

class PYdatabase {
    constructor() {
        this.fileList = []; // stores uploaded files
        this.lastUploaded = null; // last uploaded file
        this.defaultFileName = "save.txt"; // default file name
        this.defaultContent = "example"; // default content
        this.storageKey = "KeteyIDEPYdatabase.files";
        this.files = new Map();
        this.loadFiles();
    }

    loadFiles() {
        try {
            if (typeof localStorage === "undefined") return;

            const saved = JSON.parse(localStorage.getItem(this.storageKey));
            if (!saved || typeof saved !== "object") return;

            this.fileList = Array.isArray(saved.fileList) ? saved.fileList : [];
            this.lastUploaded = saved.lastUploaded || null;
            this.files = new Map(
                Array.isArray(saved.files)
                    ? saved.files.filter((entry) =>
                        Array.isArray(entry) &&
                        entry.length === 2 &&
                        typeof entry[0] === "string")
                    : []
            );

            this.fileList = this.fileList.filter((name) =>
                typeof name === "string" && this.files.has(name));
        } catch (err) {
            console.warn("Could not load saved database:", err);
        }
    }

    saveFiles() {
        try {
            if (typeof localStorage === "undefined") return;

            localStorage.setItem(this.storageKey, JSON.stringify({
                fileList: this.fileList,
                lastUploaded: this.lastUploaded,
                files: Array.from(this.files.entries())
            }));
        } catch (err) {
            console.error("Could not save database:", err);
        }
    }

    getInfo() {
        const tealColor = "#1e90ff";

        return {
            id: "KeteyIDEPYdatabase",
            name: "File Manager",
            color1: tealColor,
            color2: tealColor,
            color3: tealColor,
            blocks: [
                {
                    opcode: "setFileContent",
                    blockType: Scratch.BlockType.COMMAND,
                    text: "Set [FILE] content to [CONTENT]",
                    arguments: {
                        FILE: {
                            type: Scratch.ArgumentType.STRING,
                            defaultValue: this.defaultFileName
                        },
                        CONTENT: {
                            type: Scratch.ArgumentType.STRING,
                            defaultValue: "Hello, Python!"
                        }
                    },
                    color: tealColor
                },
                {
                    opcode: "uploadFile",
                    blockType: Scratch.BlockType.COMMAND,
                    text: "Upload file [FILE]",
                    arguments: {
                        FILE: {
                            type: Scratch.ArgumentType.STRING,
                            defaultValue: this.defaultFileName
                        }
                    },
                    color: tealColor,
                    async: true
                },
                {
                    opcode: "openDatabase",
                    blockType: Scratch.BlockType.COMMAND,
                    text: "Open database in browser",
                    color: tealColor
                },
                {
                    opcode: "getFiles",
                    blockType: Scratch.BlockType.REPORTER,
                    text: "Get uploaded files",
                    color: tealColor
                },
                {
                    opcode: "getLastFile",
                    blockType: Scratch.BlockType.REPORTER,
                    text: "Last uploaded file",
                    color: tealColor
                },

                // 🔽 NEW REPORTER BLOCK
                {
                    opcode: "getSpecificFile",
                    blockType: Scratch.BlockType.REPORTER,
                    text: "Get file [FILE]",
                    arguments: {
                        FILE: {
                            type: Scratch.ArgumentType.STRING,
                            defaultValue: this.defaultFileName
                        }
                    },
                    color: tealColor
                },

                // 🔽 NEW BOOLEAN BLOCK
                {
                    opcode: "fileExists",
                    blockType: Scratch.BlockType.BOOLEAN,
                    text: "file [FILE] exists?",
                    arguments: {
                        FILE: {
                            type: Scratch.ArgumentType.STRING,
                            defaultValue: this.defaultFileName
                        }
                    },
                    color: tealColor
                }
            ]
        };
    }

    // Sets the content for a file
    setFileContent(args) {
        const fileName = args.FILE;
        const content = args.CONTENT;
        if (!fileName) return;

        this.defaultFileName = fileName;
        this.defaultContent = content;
        this.files.set(fileName, content);
        if (!this.fileList.includes(fileName)) {
            this.fileList.push(fileName);
        }
        this.saveFiles();
        console.log(`Set content for ${fileName}: ${content}`);
    }

    // Saves the file locally; no external server is required.
    async uploadFile(args) {
        const fileName = args.FILE || this.defaultFileName;
        const content = this.defaultContent || "Empty file";

        try {
            this.files.set(fileName, content);
            this.lastUploaded = fileName;
            if (!this.fileList.includes(fileName)) {
                this.fileList.push(fileName);
            }
            this.saveFiles();
            console.log(`Uploaded file: ${fileName}`);
        } catch (err) {
            console.error("Error saving file:", err);
        }
    }

    // Opens a read-only database view in a new tab.
    openDatabase() {
        const rows = this.fileList.map((fileName) => {
            const content = this.files.get(fileName) || "";
            return `<tr><td>${escapeHtml(fileName)}</td><td><pre>${escapeHtml(content)}</pre></td></tr>`;
        }).join("");

        const html = `<!doctype html><html><head><meta charset="utf-8"><title>PYDatabase</title>
            <style>body{font-family:sans-serif;margin:2rem}table{border-collapse:collapse;width:100%}
            th,td{border:1px solid #ccc;padding:.5rem;text-align:left;vertical-align:top}
            pre{white-space:pre-wrap;margin:0}</style></head><body>
            <h1>PYDatabase</h1><table><thead><tr><th>File</th><th>Content</th></tr></thead>
            <tbody>${rows || "<tr><td colspan=\"2\">No files saved</td></tr>"}</tbody></table></body></html>`;

        const url = "data:text/html;charset=utf-8," + encodeURIComponent(html);
        if (typeof window !== "undefined" && typeof window.open === "function") {
            window.open(url, "_blank");
        }
    }

    // Returns a comma-separated list of uploaded files
    getFiles() {
        return this.fileList.length
            ? this.fileList.join(", ")
            : "No files uploaded";
    }

    // Returns the last uploaded file
    getLastFile() {
        return this.lastUploaded || "No file uploaded yet";
    }

    // Returns a specific file's contents if it exists.
    getSpecificFile(args) {
        const fileName = args.FILE;
        if (!fileName) return "No file specified";

        return this.files.has(fileName)
            ? this.files.get(fileName)
            : "File not found";
    }

    // Boolean check for file existence.
    fileExists(args) {
        const fileName = args.FILE;
        return typeof fileName === "string" && this.files.has(fileName);
    }
}

// Register the extension with Scratch
if (typeof Scratch !== "undefined" && Scratch.extensions) {
    Scratch.extensions.register(new PYdatabase());
}

if (typeof module !== "undefined" && module.exports) {
    module.exports = PYdatabase;
}
