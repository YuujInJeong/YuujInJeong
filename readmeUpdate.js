import { readFileSync, writeFileSync } from "node:fs";
import Parser from "rss-parser";

const README_PATH = "README.md";

const parser = new Parser({
  headers: {
    "User-Agent":
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome Safari",
    Accept: "application/rss+xml, application/xml, text/xml",
  },
});

function replaceSection(content, start, end, body) {
  const regex = new RegExp(`${start}[\\s\\S]*?${end}`, "m");
  if (!regex.test(content)) {
    throw new Error(`Section markers not found: ${start} ~ ${end}`);
  }
  return content.replace(
    regex,
    `${start}\n${body}\n${end}`
  );
}

(async () => {
  try {
    console.log("=== README Update Script Start ===");

    const readmeContent = readFileSync(README_PATH, "utf8");

    const tistoryFeed = await parser.parseURL(
      "https://realalpaca01.tistory.com/rss"
    );
    const velogFeed = await parser.parseURL(
      "https://velog.io/rss/@yujin_jeong"
    );

    if (!tistoryFeed.items.length && !velogFeed.items.length) {
      throw new Error("No blog posts fetched from both feeds");
    }

    // ---- Tistory ----
    let tistorySection = "### Tistory Latest Blog Posts\n\n";
    tistoryFeed.items.slice(0, 5).forEach(({ title, link }) => {
      tistorySection += `- [${title}](${link})\n`;
    });

    // ---- Velog ----
    let velogSection = "### Velog Latest Blog Posts\n\n";
    velogFeed.items.slice(0, 5).forEach(({ title, link }) => {
      velogSection += `- [${title}](${link})\n`;
    });

    let updatedReadme = readmeContent;
    updatedReadme = replaceSection(
      updatedReadme,
      "<!-- TISTORY:START -->",
      "<!-- TISTORY:END -->",
      tistorySection.trim()
    );

    updatedReadme = replaceSection(
      updatedReadme,
      "<!-- VELOG:START -->",
      "<!-- VELOG:END -->",
      velogSection.trim()
    );

    if (updatedReadme === readmeContent) {
      console.log("No changes detected in README.");
      process.exit(0);
    }

    writeFileSync(README_PATH, updatedReadme, "utf8");
    console.log("README.md updated successfully.");
    process.exit(0);
  } catch (err) {
    console.error("README update failed:", err.message);
    console.error(err.stack);
    process.exit(1);
  }
})();
