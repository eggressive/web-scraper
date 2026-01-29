#!/usr/bin/env node
/**
 * Universal Web Scraper
 * 
 * A Puppeteer-based web scraper that handles JavaScript-heavy sites,
 * consent walls, and dynamic content.
 * 
 * Usage: ./scrape.mjs <url> [options]
 * 
 * Options:
 *   --json               Output as JSON
 *   --full               Get full page text (not just headlines)
 *   --screenshot <path>  Save screenshot to file
 *   --wait <ms>          Extra wait time for dynamic content (default: 2000)
 *   --timeout <ms>       Page load timeout (default: 30000)
 *   --html               Output raw HTML instead of parsed content
 * 
 * Examples:
 *   ./scrape.mjs https://news.bg/
 *   ./scrape.mjs https://nos.nl/ --json
 *   ./scrape.mjs https://nu.nl --screenshot shot.png
 *   ./scrape.mjs https://example.com --full --wait 5000
 * 
 * @author eggressive
 * @license MIT
 */

import puppeteer from 'puppeteer';

// Parse command line arguments
const args = process.argv.slice(2);
const url = args.find(a => a.startsWith('http'));
const getArg = (flag) => args.includes(flag) ? args[args.indexOf(flag) + 1] : null;
const hasFlag = (flag) => args.includes(flag);

const screenshot = getArg('--screenshot');
const jsonOutput = hasFlag('--json');
const fullText = hasFlag('--full');
const htmlOutput = hasFlag('--html');
const waitTime = parseInt(getArg('--wait')) || 2000;
const timeout = parseInt(getArg('--timeout')) || 30000;

// Show help
if (!url || hasFlag('--help') || hasFlag('-h')) {
  console.log(`
🕷️  Universal Web Scraper

Scrapes JavaScript-heavy websites using a headless browser.
Handles consent walls, dynamic content, and cookie popups.

Usage: 
  ./scrape.mjs <url> [options]
  npx web-scraper <url> [options]

Options:
  --json               Output as JSON
  --full               Get full page text (not just headlines)
  --screenshot <path>  Save screenshot to file
  --wait <ms>          Extra wait time for dynamic content (default: 2000)
  --timeout <ms>       Page load timeout (default: 30000)
  --html               Output raw HTML
  --help, -h           Show this help

Examples:
  ./scrape.mjs https://news.bg/
  ./scrape.mjs https://nos.nl/ --json
  ./scrape.mjs https://nu.nl --screenshot shot.png
  ./scrape.mjs https://bbc.com --full --wait 5000

Supported sites:
  ✓ News sites (BBC, NOS, NU.nl, News.bg, etc.)
  ✓ Sites with GDPR consent walls (DPG Media, etc.)
  ✓ JavaScript-rendered SPAs
  ✓ Any site with dynamic content
`);
  process.exit(url ? 0 : 1);
}

console.error(`🔍 Fetching: ${url}`);

// Detect Chrome/Chromium executable
const findChrome = () => {
  const paths = [
    '/usr/bin/chromium-browser',
    '/usr/bin/chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'
  ];
  
  // Return first existing path or let Puppeteer find it
  for (const p of paths) {
    try {
      const fs = await import('fs');
      if (fs.existsSync(p)) return p;
    } catch (e) {}
  }
  return undefined; // Puppeteer will use bundled Chromium
};

const browser = await puppeteer.launch({
  headless: 'new',
  executablePath: process.env.CHROME_PATH || await findChrome(),
  args: [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-gpu',
    '--disable-dev-shm-usage',
    '--disable-web-security',
    '--lang=en-US,en,nl,bg,de,fr'
  ]
});

try {
  // Use incognito context to bypass most consent walls
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  
  // Set viewport and user agent
  await page.setViewport({ width: 1280, height: 900 });
  await page.setUserAgent(
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
    '(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  );
  
  // Navigate to URL
  await page.goto(url, { 
    waitUntil: 'networkidle0', 
    timeout 
  });
  
  // Extra wait for dynamic content
  await new Promise(r => setTimeout(r, waitTime));
  
  // Try to handle consent popups (fallback if incognito doesn't bypass)
  await page.evaluate(() => {
    const selectors = [
      '#onetrust-accept-btn-handler',
      '.cc-btn.cc-allow',
      '.cc-accept',
      'button[data-cookiefirst-action="accept"]',
      '[class*="consent"] button[class*="accept"]',
      'button[title="Akkoord"]',
      'button[title="Accept"]',
      'button[title="Agree"]'
    ];
    
    for (const sel of selectors) {
      try {
        const btn = document.querySelector(sel);
        if (btn && btn.offsetParent !== null) {
          btn.click();
          break;
        }
      } catch (e) {}
    }
    
    // Text-based button matching
    document.querySelectorAll('button').forEach(b => {
      const text = b.textContent?.trim().toLowerCase();
      if (/^(accept|akkoord|agree|accepteer|toestaan|accept all)$/.test(text)) {
        b.click();
      }
    });
  });
  
  // Take screenshot if requested
  if (screenshot) {
    await page.screenshot({ path: screenshot, fullPage: false });
    console.error(`📸 Screenshot saved: ${screenshot}`);
  }
  
  // Output raw HTML if requested
  if (htmlOutput) {
    const html = await page.content();
    console.log(html);
    await browser.close();
    process.exit(0);
  }
  
  // Extract content
  const result = await page.evaluate((fullText) => {
    const data = {
      title: document.title,
      url: window.location.href,
      timestamp: new Date().toISOString(),
      headlines: [],
      content: ''
    };
    
    const seen = new Set();
    
    // Selectors for finding article links and headlines
    const selectors = [
      // Article links
      'a[href*="/artikel/"]',
      'a[href*="/article/"]', 
      'a[href*="/news/"]',
      'a[href*="/nieuws/"]',
      'a[href*="/video/"]',
      'a[href*=".html"]',
      'a[href*="/story/"]',
      'a[href*="/post/"]',
      // Article containers
      'article a',
      '.article a',
      '.news-item a',
      '.story a',
      '.post a',
      // Headlines
      'h1', 'h2', 'h3',
      '.title',
      '.headline',
      '[class*="title"]',
      '[class*="headline"]'
    ];
    
    for (const sel of selectors) {
      document.querySelectorAll(sel).forEach(el => {
        let text = el.textContent?.trim()
          .replace(/\s+/g, ' ')
          .replace(/^\d+:\d+\s*(Video\s*\|?)?/i, '') // Remove video duration prefix
          .trim();
        
        if (text && text.length > 15 && text.length < 300 && !seen.has(text)) {
          seen.add(text);
          data.headlines.push({
            text,
            href: el.href || el.closest('a')?.href || null
          });
        }
      });
    }
    
    // Dedupe and limit
    data.headlines = data.headlines.slice(0, 50);
    
    // Get full page text if requested
    if (fullText) {
      const main = document.querySelector('main, article, .content, #content, .main-content') 
                   || document.body;
      data.content = main.innerText?.trim().substring(0, 20000) || '';
    }
    
    return data;
  }, fullText);
  
  // Output results
  if (jsonOutput) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`\n📰 ${result.title}`);
    console.log('═'.repeat(Math.min(result.title.length + 3, 60)));
    console.log();
    
    if (result.headlines.length > 0) {
      result.headlines.forEach((h, i) => {
        console.log(`${i + 1}. ${h.text}`);
        if (h.href) {
          console.log(`   🔗 ${h.href}`);
        }
      });
    } else {
      console.log('(No headlines found)');
    }
    
    if (result.content) {
      console.log();
      console.log('─'.repeat(50));
      console.log('📄 Content:');
      console.log(result.content.substring(0, 3000));
      if (result.content.length > 3000) console.log('...(truncated)');
    }
    
    console.log();
    console.log(`⏱️  Fetched: ${result.timestamp}`);
  }
  
} catch (err) {
  console.error(`❌ Error: ${err.message}`);
  process.exit(1);
} finally {
  await browser.close();
}
