import { readFileSync, writeFileSync } from "node:fs";
import Parser from "rss-parser";

const README_PATH = "README.md";
const parser = new Parser();

function replaceSection(content, start, end, body) {
  const regex = new RegExp(`${start}[\\s\\S]*?${end}`, "m");
  if (!regex.test(content)) {
    throw new Error(`Section markers not found: ${start}`);
  }
  return content.replace(regex, `${start}\n${body}\n${end}`);
}

// 🔹 Velog는 프록시를 통해 fetch
async function fetchVelogPosts() {
  const url =
    "https://api.rss2json.com/v1/api.json?rss_url=https://velog.io/rss/@yujin_jeong";

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Velog RSS proxy failed: ${res.status}`);
  }

  const data = await res.json();
  if (!data.items || data.items.length === 0) {
    throw new Error("Velog RSS returned empty items");
  }

  return data.items.slice(0, 5).map(({ title, link }) => ({ title, link }));
}

(async () => {
  try {
    console.log("=== README Update Script Start ===");

    const readme = readFileSync(README_PATH, "utf8");

    // ---- Tistory (직접 RSS) ----
    const tistoryFeed = await parser.parseURL(
      "https://realalpaca01.tistory.com/rss"
    );

    if (!tistoryFeed.items.length) {
      throw new Error("Tistory RSS returned empty items");
    }

    // ---- Velog (프록시) ----
    const velogPosts = await fetchVelogPosts();

    let tistorySection = "### Tistory Latest Blog Posts\n\n";
    tistoryFeed.items.slice(0, 5).forEach(({ title, link }) => {
      tistorySection += `- [${title}](${link})\n`;
    });

    let velogSection = "### Velog Latest Blog Posts\n\n";
    velogPosts.forEach(({ title, link }) => {
      velogSection += `- [${title}](${link})\n`;
    });

    let updated = readme;
    updated = replaceSection(
      updated,
      "<!-- TISTORY:START -->",
      "<!-- TISTORY:END -->",
      tistorySection.trim()
    );

    updated = replaceSection(
      updated,
      "<!-- VELOG:START -->",
      "<!-- VELOG:END -->",
      velogSection.trim()
    );

    if (updated === readme) {
      console.log("No README changes detected.");
      process.exit(0);
    }

    writeFileSync(README_PATH, updated, "utf8");
    console.log("README.md updated successfully.");
    process.exit(0);
  } catch (err) {
    console.error("README update failed:", err.message);
    process.exit(1);
  }
})();
