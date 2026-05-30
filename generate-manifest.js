const fs = require("fs");
const path = require("path");

const SUBJECTS_DIR = path.join(__dirname, "subjects");
const OUTPUT_FILE = path.join(__dirname, "subjects.json");

function toSlug(name) {
  return name.trim().toLowerCase().replace(/\s+/g, "-");
}

function toTitleCase(value) {
  return value
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .map((word) => (word ? word[0].toUpperCase() + word.slice(1).toLowerCase() : ""))
    .join(" ");
}

async function generateManifest() {
  const entries = await fs.promises.readdir(SUBJECTS_DIR, { withFileTypes: true });

  const subjects = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;

    const subjectName = entry.name;
    const subjectDir = path.join(SUBJECTS_DIR, subjectName);
    const files = await fs.promises.readdir(subjectDir, { withFileTypes: true });

    const quizzes = files
      .filter((file) => file.isFile() && file.name.toLowerCase().endsWith(".csv"))
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((file) => ({
        file: file.name,
        name: toTitleCase(path.basename(file.name, ".csv")),
      }));

    subjects.push({
      name: subjectName,
      slug: toSlug(subjectName),
      quizzes,
    });
  }

  subjects.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));

  const manifest = { subjects };
  await fs.promises.writeFile(
    OUTPUT_FILE,
    `${JSON.stringify(manifest, null, 2)}\n`,
    "utf8"
  );

  console.log(`Manifest written to ${OUTPUT_FILE}.`);
}

generateManifest().catch((error) => {
  console.error("Failed to generate subjects.json.");
  console.error(error);
  process.exit(1);
});
