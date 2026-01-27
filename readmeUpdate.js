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

// 🔹 Velog: HTML 직접 파싱 (CI 차단 없음)
async function fetchVelogPosts() {
  const res = await fetch("https://velog.io/@yujin_jeong", {
    headers: {
      "User-Agent": "Mozilla/5.0",
    },
  });

  if (!res.ok) {
    throw new Error(`Velog HTML fetch failed: ${res.status}`);
  }

  const html = await res.text();

  // Velog 글 링크 패턴
  const regex = /href="(\/@yujin_jeong\/[^"]+)".*?<h2[^>]*>(.*?)<\/h2>/gs;

  const posts = [];
  let match;

  while ((match = regex.exec(html)) !== null && posts.length < 5) {
    const link = `https://velog.io${match[1]}`;
    const title = match[2].replace(/<[^>]+>/g, "").trim();
    posts.push({ title, link });
  }

  if (posts.length === 0) {
    throw new Error("Velog HTML parsing returned empty posts");
  }

  return posts;
}

(async () => {
  try {
    console.log("=== README Update Script Start ===");

    const readme = readFileSync(README_PATH, "utf8");

    // ---- Tistory (RSS) ----
    const tistoryFeed = await parser.parseURL(
      "https://realalpaca01.tistory.com/rss"
    );

    if (!tistoryFeed.items.length) {
      throw new Error("Tistory RSS returned empty items");
    }

    // ---- Velog (HTML) ----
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
